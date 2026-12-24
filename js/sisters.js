// Anja's daughters as players, from family photos (the photos are not in this repo).
// Built on figure.js like the celebrities, with the same interface as makeAnja():
// root, head, update, setPose, setOutfit. Faces +z, feet at y=0, about 2 m tall.
import * as THREE from 'three';
import { makeFigure, lock, ball, cylinder, lathe, V, PI, dark, pale } from './figure.js';
import { canvasTex, texMat, glow } from './kit.js';

export const LOOKS = {
  // long, straight auburn hair with a centre parting, blue-grey eyes, rosy cheeks;
  // a big cream jumper with two black stripes, black leggings, sunglasses on top
  jumper: {
    skin: '#f8d9ca', hair: '#a5673f', roots: '#935833', iris: '#7f9aa6', brow: '#a8714c', lips: '#d2717a', blush: 0.42,
    mouth: 'smile', wave: 0, len: -0.98, size: 0.96,
    outfits: [['Cosy jumper', cosyJumper], ['Shades on', (f, L) => cosyJumper(f, L, true)]],
  },
  // long, loosely waved light brown hair going gold at the ends, a big smile;
  // a white T-shirt with an almond blossom print, jeans and a watch
  blossom: {
    skin: '#f7d3bd', hair: '#b07f4a', roots: '#94683d', tips: '#d9a862', iris: '#7890a0', brow: '#7d5636', lips: '#cf6470', blush: 0.32,
    mouth: 'grin', wave: 0.035, len: -0.94, size: 0.98,
    outfits: [['Blossom T-shirt', blossomTee], ['Cap and gown', capAndGown]],
  },
};

// ---------- hair: centre parting, falling past the shoulders ----------
function hair(f, L, { under = false } = {}) {
  const h = L.hair, hl = pale(h, 0.13), hd = dark(h, 0.14), end = L.tips || hl;
  f.scalp(L.roots, { hairline: 1.13, tilt: -0.42, back: 2.05 });
  // from the parting, down over the temples; flatter under a hat
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const R = under ? 0.408 : 0.43;
    f.strand([[2 * s, 82 - i * 3, 0.4], [30 * s, 63 - i * 5, R], [60 * s, 32 - i * 6, R + 0.012], [78 * s + 3 * i * s, -6, 0.44]],
      [0.026, 0.056, 0.062, 0.058], [L.roots, h, hl, h, hd][i], 18);
  }
  const wob = (j, k) => L.wave * Math.sin(j * 1.9 + k * 1.7);
  // in front of the shoulders
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = 0.2 - i * 0.07, x = (0.352 + i * 0.018) * s, low = L.len + 0.06 * (i % 2);
    const ys = [0.12, -0.12, -0.36, -0.6, -0.8, low];
    f.H(lock(ys.map((y, j) => V(x * (0.94 + 0.025 * j) + wob(j, i) * (j ? 1 : 0), y, z + (j > 1 ? 0.03 : 0) + wob(j + 1, i) * 0.5)),
      [0.046, 0.058, 0.062, 0.06, 0.048, 0.012], 22, 8), [hl, h, end, h, hd][i]);
  }
  // down the back
  for (let i = 0; i < 11; i++) {
    const a = PI * (0.56 + 0.88 * i / 10), sn = Math.sin(a), c = Math.cos(a), low = L.len - 0.08 * Math.sin(i / 10 * PI);
    const ys = [0.1, -0.14, -0.4, -0.66, low];
    f.H(lock(ys.map((y, j) => { const r = [0.36, 0.42, 0.405, 0.39, 0.37][j] + wob(j, i); return V(sn * r, y, c * r); }),
      [0.08, 0.105, 0.1, 0.08, 0.02], 18, 8), [h, hl, h, hd, end][i % 5]);
  }
}

// ---------- sunglasses: pushed up on the head, or on the face ----------
function sunglasses(f, worn) {
  const frame = '#4a2f24', glass = '#3a2624';
  const up = (x, y, z) => {
    if (worn) return V(x, y + 0.035, z);
    // tip them back over the hairline
    const a = -1.0, Y = y * Math.cos(a) - (z - 0.39) * Math.sin(a), Z = y * Math.sin(a) + (z - 0.39) * Math.cos(a);
    return V(x, Y + 0.375, Z + 0.255);
  };
  for (const s of [-1, 1]) {
    const rim = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14 * PI * 2, x = 0.14 + Math.cos(t) * 0.1, y = Math.sin(t) * 0.078;
      rim.push(up(x * s, y, 0.425 - (x - 0.04) * 0.3));
    }
    f.F(lock(rim, [0.016, 0.016], 30, 7), frame);
    const pos = [], idx = [], mid = up(0.14 * s, 0, 0.402);
    pos.push(mid.x, mid.y, mid.z);
    for (const p of rim) pos.push(p.x, p.y, p.z);
    for (let i = 1; i < rim.length; i++) idx.push(0, i, i + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    f.double(f.F(g, glass));
    f.H(lock([up(0.235 * s, 0.03, 0.365), up(0.38 * s, 0.03, 0.2), up(0.42 * s, 0.0, 0.0)], [0.015, 0.013, 0.012], 12, 7), frame);
  }
  f.H(lock([up(-0.05, 0.02, 0.42), up(0, 0.035, 0.43), up(0.05, 0.02, 0.42)], [0.014, 0.014, 0.014], 8, 7), frame);
}

const face = (f, L) => f.face({
  iris: L.iris, brow: L.brow, browW: 0.0145, lash: '#4a3429', lips: L.lips, blush: L.blush, mouth: L.mouth,
  mouthW: L.mouth === 'grin' ? 0.12 : 0.1, lid: 0.9, nose: { w: 0.92 },
});

// ---------- outfits ----------
function cosyJumper(f, L, worn = false) {
  const knit = '#efe6d3', rib = '#ddd2ba', black = '#26242a';
  f.trousers(black, { cuff: 0.076, knee: 0.086, top: 0.115, crease: false });
  f.shoes('#f4f0e8', 'trainer');
  f.torso(knit, 0.045, 0.62);
  // loose hem, two stripes round the bottom
  f.part(f.body, lathe([[0.31, 0.5], [0.325, 0.56], [0.318, 0.68], [0.29, 0.82]], 40), knit, 0, 0, 0, null, [1, 1, f.deep]).userData.double = true;
  for (const y of [0.565, 0.66]) f.part(f.body, lathe([[0.328, y], [0.327, y + 0.045]], 40), black, 0, 0, 0, null, [1, 1, f.deep]);
  f.part(f.body, lathe([[0.314, 0.48], [0.315, 0.515]], 40), rib, 0, 0, 0, null, [1, 1, f.deep]);
  f.part(f.body, lathe([[0.165, 1.2], [0.135, 1.26], [0.112, 1.295], [0.1, 1.29]], 30), rib, 0, 0, 0, null, [1, 1, f.deep]);
  f.sleeves(knit, { cuff: rib, loose: 1.28, shoulder: 1.2 });
  for (const a of f.fore) for (const y of [-0.13, -0.19]) f.part(a, cylinder(0.086, 0.084, 0.03, 20), black, 0, y, 0);
  face(f, L);
  hair(f, L);
  sunglasses(f, worn);
}

// White blossom on a bare branch against blue, after Van Gogh's "Almond Blossom" (1890).
const blossomTex = () => canvasTex(160, 128, (c, w, h) => {
  c.fillStyle = '#86a9c2'; c.fillRect(0, 0, w, h);
  c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    c.strokeStyle = ['#7a9fbb', '#96b6cb', '#6f95b3'][i % 3]; c.lineWidth = 3;
    const x = (i * 47) % w, y = (i * 31) % h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y + 3); c.stroke();
  }
  const twig = (pts, t) => { c.strokeStyle = '#5b5a3c'; c.lineWidth = t; c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.stroke(); };
  twig([[0, 34], [34, 30], [62, 44], [96, 36], [160, 58]], 6);
  twig([[34, 30], [48, 10], [70, 0]], 4); twig([[62, 44], [60, 74], [36, 100]], 4);
  twig([[96, 36], [112, 16], [140, 8]], 3.5); twig([[96, 36], [112, 70], [104, 112]], 4); twig([[112, 70], [146, 92]], 3);
  const flower = (x, y, r) => {
    for (let k = 0; k < 5; k++) { const a = k * 1.257 + x; c.fillStyle = k % 2 ? '#fffdf4' : '#f1efe2'; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, 0, 7); c.fill(); }
    c.fillStyle = '#d8b25a'; c.beginPath(); c.arc(x, y, r * 0.24, 0, 7); c.fill();
  };
  for (const [x, y, r] of [[20, 24, 9], [48, 12, 8], [72, 42, 10], [58, 72, 9], [36, 98, 11], [104, 30, 8], [138, 10, 9], [112, 68, 10], [146, 92, 10], [104, 110, 11], [142, 52, 8], [80, 104, 7], [18, 62, 8], [86, 12, 6]]) flower(x, y, r);
});

function blossomTee(f, L) {
  const white = '#fbf8f1', denim = '#47688f';
  f.trousers(denim, { cuff: 0.112, knee: 0.112, top: 0.132 });
  f.shoes('#f4f0e8', 'trainer');
  f.torso(white, 0.018, 0.62);
  f.part(f.body, lathe([[0.29, 0.56], [0.285, 0.66], [0.268, 0.78]], 40), white, 0, 0, 0, null, [1, 1, f.deep]).userData.double = true;
  f.onTorso(texMat(blossomTex()), -0.165, 0.165, () => 1.09, () => 0.8, 0.032, 18, 14);
  f.part(f.body, lathe([[0.17, 1.2], [0.135, 1.245], [0.125, 1.24]], 30), dark(white, 0.06), 0, 0, 0, null, [1, 1, f.deep]);
  f.sleeves(white, { short: true, loose: 1.2, shoulder: 1.1 });
  // a watch on the left wrist
  f.part(f.fore[1], cylinder(0.055, 0.055, 0.026, 18), '#d9c07a', 0, -0.205, 0);
  f.part(f.fore[1], cylinder(0.03, 0.03, 0.02, 16), '#fffdf4', 0, -0.205, 0.052, [PI / 2, 0, 0]);
  face(f, L);
  hair(f, L);
}

function capAndGown(f, L) {
  const black = '#26252d', lace = '#fbf8f3', hood = '#e6e3f3';
  f.bareLegs();
  f.shoes('#26252d', 'heel');
  // the white dress
  f.torso(lace, 0.008);
  f.part(f.body, lathe([[0.31, 0.3], [0.275, 0.5], [0.262, 0.68]], 40), lace, 0, 0, 0, null, [1, 1, f.deep]).userData.double = true;
  for (let i = 0; i < 7; i++) f.cord([[-0.1, 0.72 + i * 0.05], [0, 0.705 + i * 0.05], [0.1, 0.72 + i * 0.05]], 0.004, '#e6e0d6', 0.012);
  // the open gown
  const gap = 0.36, panel = (a, b, y0, y1) => f.part(f.body, new THREE.CylinderGeometry(a, b, y1 - y0, 40, 1, true, gap, PI * 2 - gap * 2), black, 0, (y0 + y1) / 2, 0, null, [1, 1, 0.98]).userData.double = true;
  panel(0.29, 0.4, 0.2, 0.95); panel(0.285, 0.29, 0.95, 1.1); panel(0.15, 0.285, 1.1, 1.24);
  f.sleeves(black, { loose: 1.3, shoulder: 1.2 });
  for (const a of f.fore) f.part(a, lathe([[0.15, -0.2], [0.115, -0.08], [0.09, 0.02]], 22), black).userData.double = true;
  // the hood: a pale band meeting in a V on the chest
  for (const s of [-1, 1]) f.part(f.body, lock([V(0, 0.99, f.front(0, 0.99) + 0.045), V(0.075 * s, 1.09, f.front(0.075, 1.09) + 0.04), V(0.14 * s, 1.21, 0.12), V(0.13 * s, 1.27, -0.05), V(0, 1.27, -0.16)], [0.03, 0.045, 0.045, 0.045, 0.05], 22, 9), hood);
  face(f, L);
  hair(f, { ...L, hair: '#cf9a54', roots: '#b27f45', tips: '#e2b56c' }, { under: true });
  // the mortarboard
  f.H(lathe([[0.425, 0.17], [0.435, 0.24], [0.4, 0.36], [0.3, 0.44], [0.001, 0.46]], 32), black, 0, 0, -0.03, [-0.12, 0, 0]);
  f.H(new THREE.BoxGeometry(0.78, 0.03, 0.78), black, 0, 0.475, -0.06, [-0.1, PI / 4, 0, 'YXZ']);
  f.H(ball(0.03, 10, 8), black, 0, 0.5, -0.06);
  f.H(lock([V(0, 0.5, -0.06), V(0.28, 0.5, 0.0), V(0.5, 0.47, 0.04), V(0.52, 0.3, 0.04)], [0.009, 0.009, 0.009, 0.009], 18, 6), dark(black, 0.2));
  f.H(lock([V(0.52, 0.31, 0.04), V(0.525, 0.16, 0.04)], [0.018, 0.034], 8, 9), dark(black, 0.2));
}

// ---------- the player ----------
export const outfitNames = (look) => LOOKS[look].outfits.map((o) => o[0]);

export function makeSister(look) {
  const L = LOOKS[look], root = new THREE.Group(), head = new THREE.Group();
  // Each outfit is a whole merged figure, built the first time it's worn.
  const made = [];
  function build(n) {
    const f = makeFigure({ skin: L.skin, woman: true, jaw: -0.05, bust: look === 'jumper' ? 0 : 0.03, trim: '#cfc8ba' });
    L.outfits[n][1](f, L);
    const phone = new THREE.Group(); phone.userData.pivot = true;
    phone.position.set(0, -0.09, 0.05); f.hands[1].add(phone);
    f.part(phone, new THREE.BoxGeometry(0.1, 0.19, 0.022), look === 'jumper' ? '#2f9e8f' : '#3f74d1');
    f.part(phone, new THREE.BoxGeometry(0.082, 0.16, 0.006), glow('#9fe3ff'), 0, 0, 0.016);
    const fig = f.finish(L.size);
    root.add(fig.root);
    return { f, fig, phone };
  }
  let outfit = 0;
  function setOutfit(n) {
    const total = L.outfits.length;
    outfit = ((Math.floor(n) || 0) % total + total) % total;
    made[outfit] ||= build(outfit);
    made.forEach((m, i) => { m.fig.root.visible = i === outfit; });
  }
  setOutfit(0);

  const st = { phase: 0, t: 0, pose: 'idle', variant: 0, lean: 0 };
  // upper arm x, z then forearm x, z: right arm, left arm
  const now = [0.05, -0.16, -0.28, 0.05, 0.05, 0.16, -0.28, -0.05];
  function update(dt, speed = 0) {
    const { f, fig, phone } = made[outfit];
    fig.update(dt);               // breathing, blinking and the head
    st.t += dt;
    const sw = Math.min(speed / 6, 1), selfie = st.pose === 'selfie';
    if (sw > 0.02) st.phase += dt * (4 + speed * 1.2);
    const s = Math.sin(st.phase) * 0.75 * sw;
    const stride = L.outfits[outfit][1] === capAndGown ? 0.6 : 1;
    f.legs[0].rotation.x = s * stride; f.legs[1].rotation.x = -s * stride;
    f.body.position.y = Math.abs(Math.cos(st.phase)) * 0.07 * sw + Math.sin(st.t * 2.2) * 0.01;
    let to = [-s * 0.8, -0.16, -0.28 - sw * 0.5, 0.05, s * 0.8, 0.16, -0.28 - sw * 0.5, -0.05], tilt = 0;
    if (selfie) {
      tilt = 0.08;
      const right = [
        [0.25, -1.35, -0.1, 0],                              // arm round their shoulders
        [-0.5, -0.45, -2.0, 0.25],                           // hand up by the face
        [-0.2, -2.4 + Math.sin(st.t * 9) * 0.2, 0, -0.2],    // big wave
      ][st.variant];
      to = [...right, -1.72, 0.22, 0, 0];                    // the left arm holds the phone out
      fig.openEyes();
    }
    phone.visible = !selfie;
    const k = 1 - Math.exp(-dt * 12);
    to.forEach((v, i) => { now[i] += (v - now[i]) * k; });
    [f.arms[0], f.fore[0], f.arms[1], f.fore[1]].forEach((j, i) => { j.rotation.x = now[i * 2]; j.rotation.z = now[i * 2 + 1]; });
    st.lean += (tilt - st.lean) * k;
    f.body.rotation.z = st.lean;
    f.head.rotation.z += st.lean * 0.6;
  }
  update(0);
  return {
    root, head, update, setOutfit,
    setPose(p, variant = 0) { st.pose = p; st.variant = variant; },
    get pose() { return st.pose; },
    get outfit() { return outfit; },
  };
}
