// World Snaps: walk the stitched city, find the celebrities, take selfies.
import * as THREE from 'three';
import { STOPS, CELL, CELLS, LINKS, ENDING_MESSAGE } from './stops.js';
import { SNAP_R } from './race.js';
import { buildWorld } from './world.js';
import { makeAnja, OUTFITS } from './anja.js';
import { makeSister, outfitNames } from './sisters.js';
import { PLAYERS, lineFor } from './players.js';
import { RACING } from './race-link.js';
import { makeRaceMode } from './racemode.js';
import { mat } from './kit.js';

const $ = (id) => document.getElementById(id);
const TOTAL = STOPS.length;

// ---------- save ----------
const SAVE_KEY = 'worldSnaps.v1';
let save = { photos: {}, visited: [], endingSeen: false };
try {
  const s = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (s && typeof s === 'object') save = { ...save, ...s, photos: s.photos || {}, visited: s.visited || [] };
} catch { /* private mode or blocked storage: play without saving */ }
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage full or blocked */ }
}
// The online race, if this visitor has the private link. Race selfies are kept apart
// from the album, which is Anja's own tour.
let race = null;
const has = (id) => (race?.on ? race.got.has(id) : !!save.photos[id]);
const seenStop = (id) => !!race?.on || save.visited.includes(id);
const foundCount = () => STOPS.filter((s) => has(s.id)).length;

// ---------- renderer and scene ----------
const canvas = $('game');
const COARSE = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#8fd3ff');
scene.fog = new THREE.Fog('#cdeeff', 150, 560);

// near/far set the depth precision: keep near as high as the closest camera
// distance allows. Far covers the back of Mount Fuji's visible side and the clouds.
const NEAR = 0.5, FAR = 1400;
const camera = new THREE.PerspectiveCamera(60, 1, NEAR, FAR);
const selfieCam = new THREE.PerspectiveCamera(64, 1, NEAR, FAR);

// Sky gradient. The horizon is exactly the fog colour, so the fogged ground melts
// into it. It ignores camera position, so any camera can render it.
const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  uniforms: {
    horizon: { value: scene.fog.color },
    mid: { value: new THREE.Color('#8fd3ff') },
    top: { value: new THREE.Color('#62bdfb') },
  },
  vertexShader: `varying vec3 vDir;
    void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position.z = 0.0; }`,
  fragmentShader: `uniform vec3 horizon, mid, top; varying vec3 vDir;
    void main() {
      float h = normalize(vDir).y;
      vec3 c = mix(horizon, mid, smoothstep(0.0, 0.28, h));
      gl_FragColor = vec4(mix(c, top, smoothstep(0.25, 0.9, h)), 1.0);
      #include <colorspace_fragment>
    }`,
}));
sky.frustumCulled = false;
sky.renderOrder = -1000;
scene.add(sky);

// Shadow shader tweaks, patched before any material compiles:
// fade shadows out at the edge of the shadow area instead of a hard moving line,
// and leave faces turned away from the sun to toon shading (they are already dark,
// and self-shadowing them only adds crawling speckles).
function patchChunk(name, from, to) {
  const src = THREE.ShaderChunk[name];
  if (src.includes(from)) THREE.ShaderChunk[name] = src.replace(from, to);
  else console.warn(`shadow patch skipped: ${name}`);
}
patchChunk('shadowmap_pars_fragment', 'return shadow;',
  `vec2 edge = abs(shadowCoord.xy - 0.5);
  return mix(shadow, 1.0, smoothstep(0.42, 0.495, max(edge.x, edge.y)));`);
patchChunk('lights_fragment_begin',
  'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )',
  'mix( 1.0, getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ), smoothstep( 0.0, 0.12, dot( geometryNormal, directLight.direction ) ) )');

scene.add(new THREE.HemisphereLight('#e8f6ff', '#d9c9a2', 1.7));
const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
sun.castShadow = true;
// About 3.4 cm per shadow texel on desktop, 4.9 cm on phones.
const SHADOW_SIZE = Math.min(COARSE ? 2048 : 4096, renderer.capabilities.maxTextureSize);
const SHADOW_HALF = COARSE ? 50 : 70;
sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
Object.assign(sun.shadow.camera, { left: -SHADOW_HALF, right: SHADOW_HALF, top: SHADOW_HALF, bottom: -SHADOW_HALF, near: 1, far: 240 });
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target);

// Move the shadow area in whole texels along the light's own axes, so shadow edges
// stay put on the ground while the player walks. The light direction never changes.
const SUN_DIR = new THREE.Vector3(40, 75, 28).normalize();
const SUN_X = new THREE.Vector3(0, 1, 0).cross(SUN_DIR).normalize();
const SUN_Y = new THREE.Vector3().crossVectors(SUN_DIR, SUN_X);
const SHADOW_TEXEL = (SHADOW_HALF * 2) / SHADOW_SIZE;
const snapTo = (v, step) => Math.round(v / step) * step;
function aimSun(p) {
  const u = snapTo(p.dot(SUN_X), SHADOW_TEXEL), v = snapTo(p.dot(SUN_Y), SHADOW_TEXEL), w = snapTo(p.dot(SUN_DIR), 1);
  sun.target.position.set(0, 0, 0).addScaledVector(SUN_X, u).addScaledVector(SUN_Y, v).addScaledVector(SUN_DIR, w);
  sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 120);
}

// fluffy clouds
const cloudMat = mat('#ffffff', { fog: false });
for (let i = 0; i < 26; i++) {
  const g = new THREE.Group();
  const a = (i / 26) * Math.PI * 2, r = 260 + (i % 5) * 70;
  g.position.set(120 + Math.cos(a) * r, 110 + (i % 4) * 18, 60 + Math.sin(a) * r);
  for (let k = 0; k < 4; k++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(10 + (k % 2) * 5, 12, 8), cloudMat);
    m.position.set(k * 12 - 18, (k % 2) * 4, (k % 3) * 4);
    g.add(m);
  }
  g.scale.y = 0.6;
  scene.add(g);
}

let world, me;            // me: the model of whoever is playing
let player = PLAYERS[0];

// ---------- player ----------
const pos = new THREE.Vector3(6, 0, 6);
let yaw = 0.35, pitch = 0.3, camDist = 7.5;
let facing = Math.PI;
let speedNow = 0;
let state = 'title'; // title | play | snap | modal
let curCell = -1;

const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  keys.add(e.code);
  if (state === 'play') {
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); trySnap(); }
    if (e.code === 'KeyM') openMap();
    if (e.code === 'KeyO' && !e.repeat) nextOutfit();
    if (e.code === 'KeyB' || e.code === 'Tab') { e.preventDefault(); openAlbum(); }
  } else if (state === 'modal' && e.code === 'Escape') closeModals();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

// pointer: drag to look; on touch the left side is a joystick
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
const look = { id: null, lx: 0, ly: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'play') return;
  canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && joy.id === null) {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0;
    const base = $('joy'); base.style.display = 'block';
    base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px';
    $('knob').style.transform = 'translate(-50%,-50%)';
  } else if (look.id === null) {
    look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY;
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId === joy.id) {
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const m = Math.hypot(dx, dy), R = 55;
    if (m > R) { dx *= R / m; dy *= R / m; }
    joy.x = dx / R; joy.y = dy / R;
    $('knob').style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  } else if (e.pointerId === look.id) {
    const k = e.pointerType === 'touch' ? 0.008 : 0.005;
    yaw -= (e.clientX - look.lx) * k;
    pitch = THREE.MathUtils.clamp(pitch + (e.clientY - look.ly) * k * 0.6, 0.05, 1.0);
    look.lx = e.clientX; look.ly = e.clientY;
  }
});
const endPointer = (e) => {
  if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').style.display = 'none'; }
  if (e.pointerId === look.id) look.id = null;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', (e) => { camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.01, 4, 14); }, { passive: true });

// ---------- HUD ----------
function updateCounter() { $('count').textContent = `${foundCount()} / ${TOTAL}`; }
let bannerTimer = 0;
function toast(big, small, ms = 3200) {
  $('banner-street').textContent = big;
  $('banner-city').textContent = small;
  $('banner').classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => $('banner').classList.remove('show'), ms);
}
const showBanner = (s) => toast(s.street, s.city, race?.on ? 1400 : 3200);

// ---------- selfie ----------
let snap = null, polaroidTimer = 0;
function nearCeleb() {
  if (curCell < 0) return null;
  const r = world.stops[curCell];
  if (!r.celeb) return null;
  const d = Math.hypot(pos.x - r.celeb.root.position.x, pos.z - r.celeb.root.position.z);
  return { r, d };
}
function trySnap() {
  const n = nearCeleb();
  if (!n || n.d > SNAP_R || state !== 'play' || (race?.on && !race.canSnap(n.r.stop.id))) return;
  startSnap(n.r);
}
function startSnap(r) {
  state = 'snap';
  const dir = r.dir;
  const side = new THREE.Vector3(dir.z, 0, -dir.x);
  const faceCam = Math.atan2(-dir.x, -dir.z);
  // In a race the pause is short, and timed by the clock so a slow phone isn't held up for longer.
  snap = { r, t: 0, captured: false, prev: pos.clone(), prevFacing: facing, quick: !!race?.on, at: performance.now() };
  if (snap.quick) race.snap(r.stop.id);
  r.celeb.root.position.copy(r.spot).addScaledVector(side, 0.56);
  r.celeb.root.rotation.y = faceCam;
  me.root.position.copy(r.spot).addScaledVector(side, -0.56);
  me.root.rotation.y = faceCam;
  me.setPose('selfie', r.index % 3);
  r.celeb.setPose('signature');
  r.label.visible = false;
  // Frame it: heads sit in the lower part of the shot, and the field of view
  // widens (up to 90 degrees) until the top of the landmark fits.
  const D = 3.1;
  const camPos = r.spot.clone().addScaledVector(dir, -D); camPos.y = 1.5;
  const horiz = Math.hypot(r.look.x - camPos.x, r.look.z - camPos.z);
  const aLook = Math.atan2(r.look.y - camPos.y, horiz) + 0.06;
  const aHead = Math.atan2(1.7 - camPos.y, D);
  const K = 0.5; // heads sit halfway between the centre and the bottom edge
  let halfV = THREE.MathUtils.degToRad(31);
  if (aHead + (1 + K) * halfV < aLook) halfV = Math.min(THREE.MathUtils.degToRad(45), (aLook - aHead) / (1 + K));
  const up = aHead + K * halfV;
  selfieCam.fov = THREE.MathUtils.radToDeg(halfV * 2);
  selfieCam.updateProjectionMatrix();
  selfieCam.position.copy(camPos);
  selfieCam.lookAt(camPos.x + dir.x * Math.cos(up), camPos.y + Math.sin(up), camPos.z + dir.z * Math.cos(up));
  world.setFarVisibility(curCell, r.index);
  $('viewfinder').classList.add('show');
  hideBubble();
  $('snapbtn').classList.remove('show');
}
const PHOTO_W = 1400, PHOTO_H = 1050, POLAROID_K = 1.6;
const PHOTO_MAX_CHARS = 140000; // 14 of these fit well inside localStorage's limit
const photoCam = selfieCam.clone();
const photoPixels = new Uint8Array(PHOTO_W * PHOTO_H * 4);
const photoRT = new THREE.WebGLRenderTarget(PHOTO_W, PHOTO_H, { samples: 4, generateMipmaps: false, stencilBuffer: false });
// Three writes linear colour to ordinary render targets. This flag (three 0.160) makes
// it write sRGB as it does to the screen, so colours match and shaders don't recompile.
photoRT.isXRRenderTarget = true;
photoRT.texture.colorSpace = THREE.SRGBColorSpace;
photoRT.texture.internalFormat = 'RGBA8'; // must match the multisampled buffer or the copy fails
function capture(r) {
  r.celeb.openEyes();
  // Draw into an off-screen buffer at a fixed 4:3, so the visible canvas is never
  // touched and portrait phones don't crop the photo.
  photoCam.copy(selfieCam);
  photoCam.aspect = PHOTO_W / PHOTO_H; photoCam.updateProjectionMatrix();
  renderer.setRenderTarget(photoRT);
  renderer.render(scene, photoCam);
  renderer.readRenderTargetPixels(photoRT, 0, 0, PHOTO_W, PHOTO_H, photoPixels);
  renderer.setRenderTarget(null);
  // WebGL rows run bottom to top.
  const img = new ImageData(PHOTO_W, PHOTO_H);
  const out = img.data, row = PHOTO_W * 4;
  for (let y = 0; y < PHOTO_H; y++) out.set(photoPixels.subarray((PHOTO_H - 1 - y) * row, (PHOTO_H - y) * row), y * row);
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  const shot = document.createElement('canvas');
  shot.width = PHOTO_W; shot.height = PHOTO_H;
  shot.getContext('2d').putImageData(img, 0, 0);
  const pc = document.createElement('canvas');
  pc.width = 540 * POLAROID_K; pc.height = 650 * POLAROID_K;
  const c = pc.getContext('2d');
  c.scale(POLAROID_K, POLAROID_K);
  c.imageSmoothingQuality = 'high';
  c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 540, 650);
  if (photoPixels.some((v, i) => v && i % 4 !== 3)) c.drawImage(shot, 20, 20, 500, 375);
  else {
    // This GPU can't do the off-screen photo: crop one from the visible canvas instead.
    renderer.render(scene, selfieCam);
    const el = renderer.domElement, sw = Math.min(el.width, el.height * 4 / 3), sh = sw * 0.75;
    c.drawImage(el, (el.width - sw) / 2, (el.height - sh) / 2, sw, sh, 20, 20, 500, 375);
  }
  c.font = "700 22px 'Courier New', monospace"; c.fillStyle = '#ff8a3d';
  c.fillText("'26 12 25", 392, 380);
  c.textAlign = 'center'; c.fillStyle = '#2b2140';
  c.font = "700 50px Caveat, cursive"; c.fillText(`Me & ${r.stop.celeb}!`, 270, 462);
  c.font = "600 34px Caveat, cursive"; c.fillStyle = '#5a4a72';
  c.fillText(r.stop.landmark, 270, 516);
  c.fillText(r.stop.city, 270, 556);
  let url = '';
  for (const q of [0.9, 0.84, 0.78, 0.7, 0.6, 0.5, 0.4]) {
    url = pc.toDataURL('image/jpeg', q);
    if (url.length <= PHOTO_MAX_CHARS) break;
  }
  return url;
}
function endSnap() {
  const r = snap.r;
  r.celeb.root.position.copy(r.spot);
  r.label.visible = true;
  pos.copy(snap.prev);
  facing = snap.prevFacing;
  me.setPose('idle');
  world.setFarVisibility(curCell);
  $('viewfinder').classList.remove('show');
  $('flash').classList.remove('go');
  if (snap.quick) polaroidTimer = setTimeout(() => $('polaroid').classList.remove('show'), 900);
  else $('polaroid').classList.remove('show');
  snap = null;
  state = 'play';
  if (!race?.on && foundCount() === TOTAL && !save.endingSeen) setTimeout(showEnding, 400);
}

// ---------- speech bubble ----------
const tmpV = new THREE.Vector3();
function showBubble(r) {
  const b = $('bubble');
  tmpV.copy(r.celeb.root.position); tmpV.y = 2.9;
  tmpV.project(camera);
  if (tmpV.z > 1) { hideBubble(); return; }
  // Moved by transform on whole pixels: no layout each frame and no text shimmer.
  b.style.transform = `translate(${Math.round(((tmpV.x + 1) / 2) * innerWidth)}px, ${Math.round(((1 - tmpV.y) / 2) * innerHeight)}px) translate(-50%, -100%)`;
  if (b.dataset.id !== r.stop.id) {
    b.dataset.id = r.stop.id;
    b.innerHTML = `<b>${r.stop.celeb}</b>${!has(r.stop.id) ? lineFor(r.stop, player) : race?.on ? 'Got it! Run!' : 'Back for another one? Love it!'}`;
  }
  b.classList.add('show');
}
function hideBubble() { $('bubble').classList.remove('show'); $('bubble').dataset.id = ''; }

// ---------- map ----------
function drawMap(cv, big) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = cv.clientWidth, h = cv.clientHeight;
  const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
  if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const cols = 5, rows = 3;
  const cs = Math.min(w / cols, h / rows);
  const ox = (w - cs * cols) / 2, oy = (h - cs * rows) / 2;
  const P = (col, row) => [ox + (col + 0.5) * cs, oy + (row + 0.5) * cs];
  c.lineWidth = cs * 0.22; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.beginPath(); for (const l of LINKS) { const s = CELLS[l.a], o = CELLS[l.b]; c.moveTo(...P(s.col, s.row)); c.lineTo(...P(o.col, o.row)); } c.stroke();
  STOPS.forEach((s, i) => {
    const [x, y] = P(s.col, s.row);
    const got = has(s.id), seen = seenStop(s.id);
    c.fillStyle = got ? '#6fd08c' : seen ? '#ffd88a' : '#c9c3d6';
    c.beginPath(); c.roundRect(x - cs * 0.4, y - cs * 0.4, cs * 0.8, cs * 0.8, cs * 0.16); c.fill();
    if (i === curCell) { c.strokeStyle = '#ff4f8b'; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = '#2b2140'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (big) {
      c.font = `800 ${Math.max(10, cs * 0.13)}px 'Baloo 2', sans-serif`;
      c.fillText(seen || got ? s.city : '???', x, y - cs * 0.12, cs * 0.74);
      c.font = `600 ${Math.max(9, cs * 0.1)}px 'Baloo 2', sans-serif`;
      c.fillText(got ? '✓ ' + s.celeb : seen ? 'Find ' + s.celeb : '', x, y + cs * 0.12, cs * 0.74);
    } else if (got) {
      c.font = `800 ${cs * 0.4}px sans-serif`; c.fillText('✓', x, y);
    }
  });
  // the other racers, then you on top
  const arrow = (x, z, h, colour, k) => {
    c.save(); c.translate(ox + (x / CELL + 0.5) * cs, oy + (z / CELL + 0.5) * cs); c.rotate(-h + Math.PI);
    c.fillStyle = colour; c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -8 * k); c.lineTo(6 * k, 6 * k); c.lineTo(0, 3 * k); c.lineTo(-6 * k, 6 * k); c.closePath(); c.fill(); c.stroke();
    c.restore();
  };
  const k = big ? 1.6 : 1;
  for (const o of race?.rivals() || []) arrow(o.x, o.z, o.h, o.colour, k);
  arrow(pos.x, pos.z, facing, player.colour, k);
}

// ---------- modals ----------
function openModal(id) {
  if (state === 'snap' || $('results').classList.contains('show')) return;
  closeModals(true);
  $(id).classList.add('show');
  state = 'modal';
}
function closeModals(silent) {
  for (const m of document.querySelectorAll('.modal:not(#results)')) m.classList.remove('show');
  if (!silent && state === 'modal' && !$('results').classList.contains('show')) state = 'play';
}
function openMap() { openModal('mapmodal'); requestAnimationFrame(() => drawMap($('bigmap'), true)); }
function openAlbum() {
  const grid = $('albumgrid');
  grid.innerHTML = '';
  for (const s of STOPS) {
    const card = document.createElement('div');
    card.className = 'card';
    const src = (race?.on ? race.photos : save.photos)[s.id];
    if (src) {
      const img = new Image(); img.src = src; img.alt = `${player.name} and ${s.celeb} at ${s.landmark}`;
      card.appendChild(img);
      card.onclick = () => { $('lightimg').src = src; $('lightbox').classList.add('show'); };
    } else {
      const seen = seenStop(s.id);
      card.classList.add('empty');
      card.innerHTML = `<span class="q">?</span><span>${seen ? s.city : 'Somewhere…'}</span>`;
    }
    grid.appendChild(card);
  }
  $('albumtitle').textContent = `${player.name}'s ${race?.on ? 'race' : 'album'} · ${foundCount()} / ${TOTAL}`;
  openModal('albummodal');
}
function showEnding() {
  save.endingSeen = true; persist();
  $('end-title').textContent = ENDING_MESSAGE.title;
  $('end-body').textContent = ENDING_MESSAGE.body;
  $('end-sign').textContent = ENDING_MESSAGE.signoff;
  const g = $('end-grid'); g.innerHTML = '';
  for (const s of STOPS) if (save.photos[s.id]) { const i = new Image(); i.src = save.photos[s.id]; g.appendChild(i); }
  openModal('ending');
}

$('btn-map').onclick = openMap;
function nextOutfit() {
  if (state !== 'play') return;
  me.setOutfit(me.outfit + 1);
  if (!race?.on) { save.outfit = me.outfit; persist(); }
  toast((player.look ? outfitNames(player.look) : OUTFITS)[me.outfit], 'New outfit!', 1600);
}
$('btn-outfit').onclick = nextOutfit;
$('btn-album').onclick = openAlbum;
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => closeModals();
$('lightbox').onclick = () => $('lightbox').classList.remove('show');
$('snapbtn').onclick = trySnap;
$('btn-reset').onclick = () => {
  if (!confirm('Start over? This clears every selfie in the album.')) return;
  save = { photos: {}, visited: [], endingSeen: false, outfit: me.outfit }; persist(); updateCounter(); openAlbum();
};

// ---------- start ----------
function enterCity() {
  $('title').classList.add('hide');
  state = 'play';
  if (COARSE) document.body.classList.add('touch');
  setTimeout(() => $('hint').classList.add('fade'), 14000);
}
$('btn-start').onclick = () => {
  if (race) { race.stop(); race = null; pick(0); }      // Anja's own tour instead
  enterCity();
};

// ---------- the online race ----------
const models = [];
function pick(i) {
  player = PLAYERS[i];
  models.forEach((m, n) => { m.root.visible = n === i; });
  me = models[i];
  curCell = -1;
}
function startRacing() {
  for (const p of PLAYERS.slice(1)) { const m = makeSister(p.look); m.root.visible = false; scene.add(m.root); models.push(m); }
  race = makeRaceMode({
    models, world, pick, toast,
    shown: () => PLAYERS.indexOf(player),
    counter: updateCounter,
    snapping: () => (snap ? snap.r.index : -1),
    begin(x, z, stop) {
      if (snap) endSnap();
      closeModals(true);
      pos.set(x, 0, z);
      const c = world.stops[stop].spot;
      yaw = Math.atan2(x - c.x, z - c.z); facing = yaw + Math.PI; pitch = 0.3;
      camPosSmooth.set(0, 0, 0); curCell = -1; speedNow = 0;
      enterCity();
    },
    showResults() { closeModals(true); state = 'modal'; $('results').classList.add('show'); hideBubble(); $('snapbtn').classList.remove('show'); },
  });
}

// Resizing clears the canvas, so it only ever happens right before a render.
let needsResize = false;
let baseRatio = 1, quality = 1;
function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  // Sharp on retina and phones, without more pixels than the GPU can reasonably fill.
  baseRatio = Math.min(window.devicePixelRatio || 1, COARSE ? 2.5 : 2, Math.sqrt((COARSE ? 3.5e6 : 6.5e6) / Math.max(1, w * h)));
  renderer.setPixelRatio(baseRatio * quality);
  renderer.setSize(w, h, false);
  camera.aspect = selfieCam.aspect = w / h;
  camera.updateProjectionMatrix(); selfieCam.updateProjectionMatrix();
}
addEventListener('resize', () => { needsResize = true; });

// ---------- adaptive resolution ----------
// Steps down only after 6 slow seconds in a row. If a step down doesn't help (a 30 fps
// browser cap, or a busy CPU) it goes back up and stops trying. It never steps up
// otherwise, so it cannot oscillate.
const adapt = { time: 0, frames: 0, slow: 0, locked: false, before: 0, settle: 3 };
function adaptQuality(rawDt) {
  if (adapt.locked || state !== 'play' || document.hidden) return;
  if (rawDt > 0.25) { adapt.time = adapt.frames = adapt.slow = 0; return; } // tab switch or hitch
  if (adapt.settle > 0) { adapt.settle -= rawDt; return; }
  adapt.time += rawDt; adapt.frames++;
  if (adapt.time < 2) return;
  const fps = adapt.frames / adapt.time;
  adapt.time = adapt.frames = 0;
  if (adapt.before) {
    const helped = fps > adapt.before * 1.12;
    adapt.before = 0;
    if (!helped) { setQuality(quality / 0.8); adapt.locked = true; return; }
  }
  adapt.slow = fps < 40 ? adapt.slow + 1 : 0;
  if (adapt.slow < 3) return;
  adapt.slow = 0;
  if (baseRatio * quality * 0.8 < 0.75) { adapt.locked = true; return; }
  adapt.before = fps;
  setQuality(quality * 0.8);
}
function setQuality(q) { quality = q > 0.99 ? 1 : q; adapt.settle = 1; needsResize = true; }

// ---------- loop ----------
let lastNow = 0, t = 0;
let mapTimer = 0;
let bubbleOn = false;
let camD = camDist;
const camPosSmooth = new THREE.Vector3();
const camWant = new THREE.Vector3();
// How far back the camera can sit before leaving the walkable area. Bisecting makes
// this continuous, where fixed steps made the camera jump.
function clearDistance(dx, dz, max) {
  const MIN = 2.2;
  let ok = MIN;
  for (let k = MIN; ; k = Math.min(k + 0.4, max)) {
    if (!world.inRects(pos.x + dx * k, pos.z + dz * k)) {
      let lo = ok, hi = k;
      for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (world.inRects(pos.x + dx * m, pos.z + dz * m)) lo = m; else hi = m; }
      return lo;
    }
    ok = k;
    if (k >= max) return max;
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  // The frame timestamp is steadier than reading the clock mid-frame.
  const rawDt = Math.max(0, (now - lastNow) / 1000);
  lastNow = now;
  const dt = Math.min(rawDt, 0.05);
  t += dt;
  adaptQuality(rawDt);
  if (needsResize) { needsResize = false; resize(); }
  world.update(dt, t);
  if (race) {
    race.move(pos.x, pos.z, facing);
    race.update(dt);
  }

  if (state === 'play' || state === 'title') {
    let f = 0, r = 0;
    if (state === 'play' && race?.held()) joy.x = joy.y = 0;
    else if (state === 'play') {
      if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) r -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) r += 1;
      if (keys.has('KeyQ')) yaw += dt * 2;
      if (keys.has('KeyE')) yaw -= dt * 2;
      f -= joy.y; r += joy.x;
    }
    const len = Math.hypot(f, r);
    if (len > 1) { f /= len; r /= len; }
    const running = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(joy.x, joy.y) > 0.92;
    // racers always run flat out, so phones and keyboards are equal
    const target = len > 0.05 ? (race?.on ? 10 : (running ? 10 : 6.5) * Math.min(1, len)) : 0;
    speedNow += (target - speedNow) * (1 - Math.exp(-dt * 10));
    if (len > 0.05) {
      const sy = Math.sin(yaw), cy = Math.cos(yaw);
      const mx = (-sy * f + cy * r), mz = (-cy * f - sy * r);
      const ml = Math.hypot(mx, mz) || 1;
      const step = speedNow * dt;
      const nx = pos.x + (mx / ml) * step, nz = pos.z + (mz / ml) * step;
      if (world.isWalkable(nx, nz)) { pos.x = nx; pos.z = nz; }
      else if (world.isWalkable(nx, pos.z)) pos.x = nx;
      else if (world.isWalkable(pos.x, nz)) pos.z = nz;
      const want = Math.atan2(mx, mz);
      let d = want - facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      facing += d * (1 - Math.exp(-dt * 12));
      if (f > 0.2 && look.id === null) {
        let dy = Math.atan2(-mx, -mz) - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        yaw += dy * dt * 1.2;
      }
    }
    if (state === 'title') yaw += dt * 0.12;
    me.root.position.copy(pos);
    me.root.rotation.y = facing;
    me.update(dt, speedNow);

    // which stop are we in?
    const c = world.cellAt(pos.x, pos.z);
    // (step 1.5 m past the border before switching, so landmarks don't blink on it)
    const home = curCell >= 0 ? world.stops[curCell].center : null;
    const past = !home || Math.max(Math.abs(pos.x - home.x), Math.abs(pos.z - home.z)) > CELL / 2 + 1.5;
    if (c !== curCell && c >= 0 && past) {
      curCell = c;
      world.setFarVisibility(c);
      const s = CELLS[c];
      if (state === 'play' && !race?.held()) showBanner(s);
      if (s.celeb && !race?.on && !save.visited.includes(s.id)) { save.visited.push(s.id); persist(); }
    }

    // celebrity nearby?
    const n = state === 'play' ? nearCeleb() : null;
    bubbleOn = !!n && !race?.held() && n.d < (bubbleOn ? 10.6 : 10);
    if (bubbleOn) {
      const cr = n.r.celeb.root;
      const want = Math.atan2(pos.x - cr.position.x, pos.z - cr.position.z);
      let d = want - cr.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      cr.rotation.y += d * (1 - Math.exp(-dt * 5));
    } else hideBubble();
    const can = n && n.d < SNAP_R && (!race?.on || race.canSnap(n.r.stop.id));
    $('snapbtn').classList.toggle('show', !!can);
    if (can) $('snaplabel').textContent = has(n.r.stop.id) ? 'Retake selfie' : 'Take selfie!';

    // camera follow
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const clear = clearDistance(Math.sin(yaw) * cp, Math.cos(yaw) * cp, camDist);
    camD += (clear - camD) * (1 - Math.exp(-dt * (clear < camD ? 14 : 4))); // in fast, out gently
    camWant.set(pos.x + Math.sin(yaw) * cp * camD, 1.7 + sp * camD, pos.z + Math.cos(yaw) * cp * camD);
    // snap on the first frame and after teleports rather than sweeping through buildings
    if (camPosSmooth.lengthSq() === 0 || camPosSmooth.distanceToSquared(camWant) > 400) { camD = clear; camPosSmooth.copy(camWant); }
    camPosSmooth.lerp(camWant, 1 - Math.exp(-dt * 10));
    camera.position.copy(camPosSmooth);
    camera.lookAt(pos.x, 1.45, pos.z);

    camera.updateMatrixWorld();
    if (bubbleOn) showBubble(n.r); // after the camera moves, so it doesn't trail a frame behind
    aimSun(pos);
    renderer.render(scene, camera);

    mapTimer -= dt;
    if (mapTimer <= 0 && state === 'play') { mapTimer = 0.25; drawMap($('minimap'), false); }
  } else if (state === 'snap') {
    snap.t = snap.quick ? (performance.now() - snap.at) / 1000 : snap.t + dt;
    me.update(dt, 0);
    aimSun(snap.r.spot);
    renderer.render(scene, selfieCam);
    if (!snap.captured && snap.t > (snap.quick ? 0.3 : 0.45)) {
      snap.captured = true;
      const url = capture(snap.r);
      if (snap.quick) race.photos[snap.r.stop.id] = url;
      else { save.photos[snap.r.stop.id] = url; persist(); }
      updateCounter();
      clearTimeout(polaroidTimer);
      $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');
      $('polaroid-img').src = url;
      setTimeout(() => { if (snap) $('polaroid').classList.add('show'); }, snap.quick ? 60 : 250);
    }
    if (snap.t > (snap.quick ? 1.25 : 3.4)) endSnap();
  } else {
    renderer.render(scene, camera);
    // the map keeps up with everyone while it's open
    mapTimer -= dt;
    if (race?.on && mapTimer <= 0 && $('mapmodal').classList.contains('show')) { mapTimer = 0.25; drawMap($('bigmap'), true); }
  }
}

// Debug helpers for testing in the browser console.
window.__snaps = {
  goto(i) { const r = world.stops[i]; pos.set(r.spot.x - r.dir.x * 3, 0, r.spot.z - r.dir.z * 3); yaw = Math.atan2(-r.dir.x, -r.dir.z); },
  snap() { trySnap(); },
  // stand at (x, z) in world metres, looking the way (dx, dz) points
  stand(x, z, dx, dz) { pos.set(x, 0, z); yaw = Math.atan2(-dx, -dz); facing = yaw + Math.PI; camPosSmooth.set(0, 0, 0); },
  get state() { return state; },
  get cell() { return curCell; },
  get quality() { return { ratio: renderer.getPixelRatio(), calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
  get race() { return race; },
  get pos() { return pos; },
  walkable: (x, z) => world.isWalkable(x, z),
};

async function boot() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load("800 40px 'Baloo 2'"), document.fonts.load("700 40px Caveat")]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch { /* fonts are optional */ }
  world = buildWorld(scene);
  me = makeAnja();
  me.setOutfit(save.outfit);
  scene.add(me.root);
  models.push(me);
  if (RACING) startRacing();
  resize();
  updateCounter();
  $('btn-start').textContent = race ? "Anja's solo tour" : foundCount() ? 'Keep exploring' : 'Start the tour';
  $('btn-start').disabled = false;
  requestAnimationFrame((now) => { lastNow = now; frame(now); });
}
boot();
