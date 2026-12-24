// Builds the stitched city: one cell per stop, joined end to end.
import * as THREE from 'three';
import { CELL, CELLS, LANE, LINKS, walkRects, waysOut } from './stops.js';
import { plane, canvasTex, texMat, textSprite, rng, waterTex } from './kit.js';
import { Baker, bakedMesh, makeBuilding, STYLES, shade, psignUV, uCone, uCyl, uDome, uSph, uTorus } from './buildings.js';
import { makeCeleb } from './celebs.js';
import { LANDMARKS } from './landmarks.js';

const H = CELL / 2;

// ---------- ground ----------
// Each texture is 512 px and covers `m` metres.
const speck = (c, w, n, cols, r = 3) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.beginPath(); c.arc((i * 197.3) % w, (i * 131.7 + i * i * 0.37) % w, r * (0.4 + (i % 5) / 5), 0, 7); c.fill(); } };
const GROUND = {
  cobble: { m: 4, draw(c, w) {
    c.fillStyle = '#a2968c'; c.fillRect(0, 0, w, w);
    const n = 10, s = w / n;
    for (let y = 0; y < n; y++) for (let x = -1; x < n; x++) {
      const X = x * s + (y % 2) * s / 2, Y = y * s, k = (((x + n) % n) * 7 + y * 3) % 5;
      c.fillStyle = ['#d8ccbe', '#c4b7a9', '#cdc1b3', '#e2d7ca', '#bbaea1'][k];
      c.beginPath(); c.roundRect(X + 3, Y + 3, s - 6, s - 6, 13); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.roundRect(X + 7, Y + 6, s - 18, 8, 4); c.fill();
      c.fillStyle = 'rgba(70,50,40,0.14)'; c.beginPath(); c.roundRect(X + 6, Y + s - 13, s - 12, 8, 4); c.fill();
    }
  } },
  plaza: { m: 6, draw(c, w) {
    const s = w / 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      c.fillStyle = ['#f0e4cd', '#e8dac0', '#f4ead7', '#ecdfc7'][(x * 3 + y * 5) % 4]; c.fillRect(x * s, y * s, s, s);
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x * s + 4, y * s + 4, s - 8, 4);
      c.fillStyle = '#cfbd9d'; c.fillRect(x * s, y * s, s, 3); c.fillRect(x * s, y * s, 3, s);
    }
    c.fillStyle = '#d99a6a'; for (const [x, y] of [[0, 0], [2, 2]]) { c.save(); c.translate(x * s + s, y * s + s); c.rotate(Math.PI / 4); c.fillRect(-20, -20, 40, 40); c.restore(); }
  } },
  asphalt: { m: 5, draw(c, w) { // paving slabs
    for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) {
      const bw = w / 3, bh = w / 4, X = x * bw + (y % 2) * bw / 2;
      c.fillStyle = ['#d6d2ca', '#cbc7bf', '#dedad2'][((x + 3) + y * 2) % 3]; c.fillRect(X, y * bh, bw, bh);
      c.strokeStyle = '#ada9a1'; c.lineWidth = 4; c.strokeRect(X, y * bh, bw, bh);
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(X + 4, y * bh + 4, bw - 8, 4);
    }
    speck(c, w, 160, ['rgba(90,90,90,0.18)', 'rgba(255,255,255,0.35)'], 2.4);
  } },
  brick: { m: 3, draw(c, w) { // herringbone-ish Dutch clinkers
    c.fillStyle = '#85493a'; c.fillRect(0, 0, w, w);
    const n = 8, s = w / n;
    for (let y = 0; y < n * 2; y++) for (let x = -1; x < n; x++) {
      c.fillStyle = ['#b86a50', '#a85c46', '#c47a5c', '#b06048', '#9c5644'][((x + n) % n * 3 + y * 7) % 5];
      c.beginPath(); c.roundRect(x * s + (y % 2) * s / 2 + 2, y * s / 2 + 2, s - 4, s / 2 - 4, 4); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(x * s + (y % 2) * s / 2 + 6, y * s / 2 + 4, s - 12, 4);
    }
  } },
  rambla: { m: 5, draw(c, w) {
    c.fillStyle = '#f2e4c6'; c.fillRect(0, 0, w, w);
    c.lineWidth = 26;
    for (let i = -1; i < 6; i++) { c.strokeStyle = i % 2 ? '#dcc293' : '#e6d0a6'; c.beginPath(); for (let x = -8; x <= w + 8; x += 8) c.lineTo(x, i * w / 4 + Math.sin(x / w * Math.PI * 4) * 34); c.stroke(); }
    c.strokeStyle = 'rgba(150,120,80,0.16)'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { c.strokeRect(i * 64, -2, 64, w + 4); c.strokeRect(-2, i * 64, w + 4, 64); }
  } },
  wave: { m: 7.5, draw(c, w) {
    c.fillStyle = '#fbf7ee'; c.fillRect(0, 0, w, w);
    c.fillStyle = '#2c2c30';
    const f = (x) => Math.sin(x / w * Math.PI * 2) * 34;
    for (let i = -1; i < 3; i++) {
      c.beginPath();
      for (let x = 0; x <= w; x += 4) c.lineTo(x, i * 256 + 70 + f(x));
      for (let x = w; x >= 0; x -= 4) c.lineTo(x, i * 256 + 70 + 100 + f(x + 60));
      c.fill();
    }
    c.strokeStyle = 'rgba(140,130,110,0.16)'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { c.strokeRect(i * 32, -2, 32, w + 4); c.strokeRect(-2, i * 32, w + 4, 32); }
  } },
  stars: { m: 6, draw(c, w) {
    c.fillStyle = '#413a44'; c.fillRect(0, 0, w, w);
    speck(c, w, 260, ['#58505c', '#332d37', '#6a6070', '#4b4450'], 4);
    c.fillStyle = '#e0b94e'; star(c, 256, 262, 168, 72);
    c.fillStyle = '#f08aa8'; star(c, 256, 262, 152, 64);
    c.fillStyle = 'rgba(255,255,255,0.25)'; star(c, 256, 250, 60, 26);
    c.fillStyle = '#e0b94e'; c.fillRect(0, 0, w, 10); c.fillRect(0, 0, 10, w);
  } },
  scramble: { m: 5, draw(c, w) {
    c.fillStyle = '#5b5f6b'; c.fillRect(0, 0, w, w);
    speck(c, w, 420, ['#676b77', '#51555f', '#6f7380', '#565a66'], 3);
  } },
  sand: { m: 6, draw(c, w) {
    c.fillStyle = '#efd5a0'; c.fillRect(0, 0, w, w);
    c.lineWidth = 9; c.lineCap = 'round';
    for (let i = 0; i < 16; i++) { c.strokeStyle = i % 2 ? '#e4c68a' : '#f8e3b6'; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, i * 32 + 10 + Math.sin(x / w * Math.PI * 4 + (i % 4)) * 9); c.stroke(); }
    speck(c, w, 130, ['#d9b878', '#fbeac4', '#cfa968'], 3.4);
  } },
};
function star(c, x, y, R, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.fill();
}
const groundMats = new Map();
function makeGround(g, s) {
  if (!groundMats.has(s.ground)) {
    const G = GROUND[s.ground], t = canvasTex(512, 512, (c, w) => G.draw(c, w), CELL / G.m, CELL / G.m);
    t.anisotropy = 8;
    groundMats.set(s.ground, texMat(t));
  }
  const m = new THREE.Mesh(groundGeo(), groundMats.get(s.ground));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  g.add(m);
}
let _gg;
const groundGeo = () => (_gg ||= new THREE.PlaneGeometry(CELL, CELL));
// Stone edge round the slab, so nothing floats where a cell meets water or grass.
function skirt(B) {
  const a = H, y0 = -0.5, c = '#a89c8c';
  B.quad('trim', [-a, y0, a], [a, y0, a], [a, 0, a], [-a, 0, a], c);
  B.quad('trim', [a, y0, -a], [-a, y0, -a], [-a, 0, -a], [a, 0, -a], c);
  B.quad('trim', [a, y0, a], [a, y0, -a], [a, 0, -a], [a, 0, a], c);
  B.quad('trim', [-a, y0, -a], [-a, y0, a], [-a, 0, a], [-a, 0, -a], c);
}

// ---------- roads ----------
// A flat rectangle, or a kerb, given in "road" axes: u along the arm, v across.
const ARM = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] };
const ROAD = '#565a66', ROAD2 = '#4c505b', RY = 0.04, DY = 0.085;
function makeRoad(B, open) {
  const arms = [...open];
  if (arms.length === 1) arms.push({ e: 'w', w: 'e', n: 's', s: 'n' }[arms[0]]);
  const has = new Set(arms);
  const P = (side, u, v, y) => { const [x, z] = ARM[side]; return [x * u - z * v, y, z * u + x * v]; };
  const flat = (side, u0, u1, v0, v1, y, col) => B.quad('trim', P(side, u0, v1, y), P(side, u1, v1, y), P(side, u1, v0, y), P(side, u0, v0, y), col);
  // Middle square, then one strip per arm: they meet edge to edge and never overlap.
  flat('e', -5, 5, -5, 5, RY, ROAD);
  for (const side of 'nsew') {
    if (has.has(side)) {
      flat(side, 5, H, -5, 5, RY, ROAD);
      for (const v of [-4.6, 4.6]) flat(side, 5, H - 6.4, v - 0.08, v + 0.08, DY, '#f4f4f0');
      for (let u = 7; u < H - 8; u += 3.2) flat(side, u, u + 1.9, -0.1, 0.1, DY, '#ffd23f');
      flat(side, H - 6.2, H - 5.8, -4.8, 4.8, DY, '#f4f4f0'); // stop line
      for (let k = 0; k < 8; k++) flat(side, H - 5.2, H - 1.6, -4.55 + k * 1.2, -4.55 + k * 1.2 + 0.68, DY, '#f7f7f3'); // zebra
      for (const u of [10, 21]) flat(side, u, u + 0.9, 3.2, 4.1, DY, ROAD2); // drain covers
      for (const v of [-1, 1]) kerb(B, P, side, 5.36, H, v);
    } else kerbAcross(B, P, side);
  }
  // Manhole in the middle.
  B.geo('trim', uCyl(1, 20), 1.8, DY, 2, 0.55, 0.02, 0.55, ROAD2);
}
const KERB = ['#b9b2a6', '#dcd6ca'], KH = 0.14, KW = 0.36;
function kerb(B, P, side, u0, u1, v) { // along an arm; ramps down at the zebra
  const seg = (a, b, h) => {
    const i = v * 5, o = v * (5 + KW), q = (x, y, z, w) => v > 0 ? B.quad('trim', x, y, z, w, KERB) : B.quad('trim', y, x, w, z, KERB);
    q(P(side, b, i, 0), P(side, a, i, 0), P(side, a, i, h), P(side, b, i, h));
    q(P(side, a, o, 0), P(side, b, o, 0), P(side, b, o, h), P(side, a, o, h));
    const T = [P(side, a, i, h), P(side, b, i, h), P(side, b, o, h), P(side, a, o, h)];
    if (v > 0) B.quad('trim', T[3], T[2], T[1], T[0], KERB[1]); else B.quad('trim', T[0], T[1], T[2], T[3], KERB[1]);
    for (const [e, s] of [[a, -1], [b, 1]]) { const E = [P(side, e, i, 0), P(side, e, o, 0), P(side, e, o, h), P(side, e, i, h)]; (s * v > 0) ? B.quad('trim', E[1], E[0], E[3], E[2], KERB) : B.quad('trim', E[0], E[1], E[2], E[3], KERB); }
  };
  seg(u0, u1 - 5.6, KH);
}
function kerbAcross(B, P, side) { // closes the open edge of the middle square
  const c = [P(side, 5, -5.36, 0), P(side, 5 + KW, 5.36, 0)];
  B.box('trim', Math.min(c[0][0], c[1][0]), 0, Math.min(c[0][2], c[1][2]), Math.max(c[0][0], c[1][0]), KH, Math.max(c[0][2], c[1][2]), KERB, 'fblrt');
}
// Shibuya: zebra crossings round the middle, an X through it, pale pavements in the corners.
function makeScramble(B) {
  const W = '#fafaf6', y = DY;
  const strip = (cx, cz, w, d, rot = 0) => B.geo('trim', stripGeo(), cx, y, cz, w, 1, d, W, 0, rot, 0);
  for (let k = -7; k <= 7; k++) for (const s of [-1, 1]) { strip(k * 1.5, s * 12.6, 0.8, 4); strip(s * 12.6, k * 1.5, 4, 0.8); }
  for (const r of [Math.PI / 4, -Math.PI / 4]) for (let k = -7; k <= 7; k++) {
    if (r < 0 && Math.abs(k) < 2) continue;
    const u = k * 1.55; strip(Math.cos(r) * u, -Math.sin(r) * u, 0.8, 4, r);
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x0 = sx > 0 ? 15.4 : -H, x1 = sx > 0 ? H : -15.4, z0 = sz > 0 ? 15.4 : -H, z1 = sz > 0 ? H : -15.4;
    B.quad('trim', [x0, RY, z1], [x1, RY, z1], [x1, RY, z0], [x0, RY, z0], '#d8dade');
    for (let i = 1; i < 10; i++) { const x = x0 + (x1 - x0) * i / 10; B.quad('trim', [x - 0.03, DY, z1 - 0.1], [x + 0.03, DY, z1 - 0.1], [x + 0.03, DY, z0 + 0.1], [x - 0.03, DY, z0 + 0.1], '#bfc2c8'); }
    const kx = sx * 15.4, kz = sz * 15.4;
    for (let i = 0; i < 12; i++) { const t = 15.4 + i * (H - 15.4) / 12 + 0.1; strip2(B, sx * (t + 0.55), kz + sz * 0.45, 0.9, 0.5); strip2(B, kx + sx * 0.45, sz * (t + 0.55), 0.5, 0.9); }
  }
}
const strip2 = (B, x, z, w, d) => B.geo('trim', stripGeo(), x, 0.14, z, w, 1, d, '#ffd23f');
let _sg;
const stripGeo = () => (_sg ||= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

// ---------- props ----------
// Each prop is baked once per kind (and colour), then shared by every copy.
const bakedProps = new Map();
function stamp(p, key, make, x, z, rotY = 0, s = 1) {
  if (!bakedProps.has(key)) { const B = new Baker(); make(B); bakedProps.set(key, B.geometries()); }
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(s);
  for (const [k, geo] of bakedProps.get(key)) g.add(bakedMesh(k, geo));
  p.add(g);
  return g;
}
const T = 'trim';

function leafyTree(B, blossom) {
  const lo = blossom ? '#e88fb4' : '#3f8f43', hi = blossom ? '#ffe0ec' : '#8fd45f';
  B.geo(T, uCyl(0.62, 9), 0, 0, 0, 0.38, 2.9, 0.38, ['#6b4a2e', '#8f6a45']);
  B.geo(T, uCone(9), 0, -0.02, 0, 0.62, 0.8, 0.62, '#6b4a2e');
  B.bar(T, [0, 2, 0], [1.0, 3.3, 0.3], 0.2, '#85603e'); B.bar(T, [0, 2.1, 0], [-0.9, 3.4, -0.3], 0.18, '#85603e');
  for (const [x, y, z, r] of [[0, 4.1, 0, 1.75], [1.2, 3.75, 0.5, 1.2], [-1.15, 3.85, -0.4, 1.25], [0.2, 3.7, -1.2, 1.15], [-0.3, 3.65, 1.2, 1.1], [0.35, 5.1, 0.2, 1.15]]) B.geo(T, uSph(r > 1.22 ? 2 : 1), x, y, z, r, r * 0.9, r, [lo, hi]);
  if (blossom) for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.4 + (i % 5) * 0.4; B.geo(T, uSph(0), Math.cos(a) * r, 0.1, Math.sin(a) * r, 0.1, 0.02, 0.1, '#ffc9dd'); }
}
function palmTree(B) {
  let px = 0, py = 0;
  for (let i = 0; i < 9; i++) { B.geo(T, uCyl(0.82, 8), px, py, 0, 0.38 - i * 0.012, 0.98, 0.38 - i * 0.012, i % 2 ? ['#8a6844', '#a9835a'] : ['#7c5c3b', '#9b7850'], 0, 0, -0.06 - i * 0.012); px += 0.1 + i * 0.008; py += 0.9; }
  B.geo(T, uSph(1), px, py + 0.05, 0, 0.42, 0.42, 0.42, '#7c5c3b');
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + (i % 2) * 0.15, len = i % 2 ? 2.9 : 3.4, droop = i % 2 ? 1.1 : 1.9, N = 5, ca = Math.cos(a), sa = Math.sin(a);
    const at = (t) => { const r = len * Math.sin(t * 1.35) / Math.sin(1.35); return [r, (i % 2 ? 0.9 : 0.45) * Math.sin(t * Math.PI * 0.8) - droop * t * t, 0.48 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * (1 - t * 0.25) + 0.05]; };
    for (let k = 0; k < N; k++) {
      const [r0, y0, w0] = at(k / N), [r1, y1, w1] = at((k + 1) / N), c = i % 2 ? ['#3f9b45', '#58b957'] : ['#2f8a40', '#4cab4e'];
      for (const s of [-1, 1]) {
        const L = (r, y, w) => [px + ca * r - sa * w * s, py + 0.15 + y - w * 0.45, sa * r + ca * w * s], M = (r, y) => [px + ca * r, py + 0.15 + y, sa * r];
        B.quad2(T, M(r0, y0), M(r1, y1), L(r1, y1, w1), L(r0, y0, w0), s > 0 ? c[0] : c[1]);
      }
    }
  }
  for (let i = 0; i < 4; i++) { const a = i * 1.6; B.geo(T, uSph(1), px + Math.cos(a) * 0.36, py - 0.28, Math.sin(a) * 0.36, 0.22, 0.25, 0.22, '#8a5a2e'); }
}
function pineTree(B) { // Roman umbrella pine
  B.geo(T, uCyl(0.6, 8), 0, 0, 0, 0.44, 7, 0.44, ['#6b4a30', '#966a48']);
  for (const [x, z] of [[2, 0.4], [-1.9, 0.7], [0.3, -2]]) B.bar(T, [0, 5.6, 0], [x, 7.2, z], 0.24, '#85603e');
  for (const [x, y, z, r] of [[0, 7.9, 0, 2.5], [2, 7.5, 0.5, 1.8], [-2, 7.55, 0.7, 1.8], [0.4, 7.5, -2.1, 1.7], [-0.4, 7.5, 2, 1.6]]) B.geo(T, uSph(2), x, y, z, r, r * 0.48, r, ['#2b6534', '#6fae4c']);
}
function cypressTree(B) {
  B.cyl(T, 0, 0, 0, 0.24, 1, '#6a4a2a', 0.8, 7);
  B.geo(T, uSph(2), 0, 4, 0, 1.05, 3.5, 1.05, ['#235c34', '#4f9a4c']);
  B.geo(T, uCone(8), 0, 5.6, 0, 0.7, 2.6, 0.7, ['#3a7d3e', '#5aa552']);
}
function xmasTree(B) {
  B.cyl(T, 0, 0, 0, 0.4, 1, '#6a4a2a', 0.85, 9);
  B.cyl(T, 0, 0, 0, 0.9, 0.6, '#d62839', 1.12, 12); B.cyl(T, 0, 0.5, 0, 1.06, 0.14, '#ffd23a', 1, 12);
  for (let i = 0; i < 4; i++) B.geo(T, uCone(14), 0, 0.95 + i * 1.2, 0, 2.5 - i * 0.52, 2.2, 2.5 - i * 0.52, ['#1f6f3a', '#3fae5c']);
  for (const r of [0, Math.PI / 2]) for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * Math.PI * 0.4; B.geo('lit', uCone(4), Math.cos(a) * 0.06 * (r ? 0 : 1), 6.75 + Math.sin(a) * 0.06, Math.cos(a) * 0.06 * (r ? 1 : 0), 0.17, 0.52, 0.17, '#ffd23a', 0, 0, 0); }
  B.geo('lit', uSph(0), 0, 6.75, 0, 0.36, 0.46, 0.36, '#ffd23a');
  const cols = ['#ff3d5a', '#3db8ff', '#ffd23a', '#ff8ad8', '#ffffff'];
  for (let i = 0; i < 40; i++) { const a = i * 1.1, t = i / 40, y = 1.25 + t * 4.4, r = 2.36 * (1 - t) + 0.22; B.geo(i % 3 ? 'lit' : T, uSph(1), Math.cos(a) * r, y, Math.sin(a) * r, 0.15, 0.15, 0.15, cols[i % 5]); }
  for (const [x, z, c, r] of [[1.5, 1.5, '#e64980', '#ffd43b'], [-1.6, 1.2, '#3a6fd8', '#ffffff'], [0.2, 1.9, '#2f9e5b', '#ff6b6b']]) { B.box(T, x - 0.4, 0, z - 0.4, x + 0.4, 0.6, z + 0.4, c, 'fblrt'); B.box(T, x - 0.08, 0, z - 0.46, x + 0.08, 0.66, z + 0.46, r, 'fbtlr'); B.box(T, x - 0.46, 0, z - 0.08, x + 0.46, 0.64, z + 0.08, r, 'lrfb'); }
}
const TREES = { round: (B) => leafyTree(B, false), blossom: (B) => leafyTree(B, true), palm: palmTree, pine: pineTree, cypress: cypressTree, xmas: xmasTree };

function lampInto(B, x, z, c = '#2b2f36') {
  B.cyl(T, x, 0, z, 0.24, 0.35, c, 0.85, 8); B.cyl(T, x, 0.35, z, 0.16, 0.35, c, 0.6, 8);
  B.cyl(T, x, 0.6, z, 0.09, 3.5, c, 0.75, 7);
  B.cyl(T, x, 1.15, z, 0.14, 0.1, c, 1, 8); B.cyl(T, x, 3.9, z, 0.16, 0.12, c, 1.2, 8);
  B.box(T, x - 0.45, 3.5, z - 0.035, x + 0.45, 3.57, z + 0.035, c, 'fblrtu');
  B.geo('lit', uCyl(1.5, 6), x, 4.02, z, 0.19, 0.5, 0.19, ['#ffd98a', '#fff6cf']);
  B.geo(T, uCone(6), x, 4.52, z, 0.38, 0.3, 0.38, c); B.geo(T, uSph(0), x, 4.86, z, 0.07, 0.1, 0.07, c);
}
function railInto(B, x0, z0, x1, z1, c = '#2f3540') {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 2.5)), dx = (x1 - x0) / len, dz = (z1 - z0) / len, ry = -Math.atan2(dz, dx);
  for (let i = 0; i <= n; i++) { const x = x0 + dx * len * i / n, z = z0 + dz * len * i / n; B.cyl(T, x, 0, z, 0.11, 1.08, c, 0.8, 7); B.geo(T, uSph(1), x, 1.2, z, 0.14, 0.14, 0.14, '#e0b64a'); }
  const m = Math.round(len / 0.5);
  for (let i = 0; i < m; i++) { const t = len * (i + 0.5) / m; B.rbox(T, x0 + dx * t, 0.55, z0 + dz * t, 0.045, 0.85, 0.045, c, 0, ry, 0); }
  for (const [y, hh, d] of [[1.02, 0.09, 0.14], [0.16, 0.07, 0.09]]) B.rbox(T, (x0 + x1) / 2, y, (z0 + z1) / 2, len, hh, d, c, 0, ry, 0);
}

const sideProfile = (pts) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath(); return s; };
// Extrudes a side view (z forward, y up) across x, with soft edges.
function slab(B, pts, width, col, bevel = 0.08) {
  const g = new THREE.ExtrudeGeometry(sideProfile(pts), { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2);
  B.geo(T, g, 0, 0, 0, 1, 1, 1, col);
}
function wheel(B, x, z, r) {
  const s = Math.sign(x);
  B.geo(T, uCyl(1, 16), x - s * 0.14, r, z, r, 0.28, r, '#1d1d22', 0, 0, -s * Math.PI / 2);
  B.geo(T, uCyl(0.9, 10), x + s * 0.14, r, z, r * 0.6, 0.06, r * 0.6, '#dfe3e8', 0, 0, -s * Math.PI / 2);
}
function carBody(B, color, taxi) {
  slab(B, [[-2.05, 0.5], [2.05, 0.5], [2.12, 0.85], [1.95, 1.15], [1.0, 1.28], [-1.95, 1.28], [-2.12, 1.0]], 1.92, color, 0.1);
  slab(B, [[-1.55, 1.25], [1.0, 1.25], [0.5, 1.95], [-1.2, 1.95]], 1.66, '#bfe6ff', 0.05);
  slab(B, [[-1.22, 1.96], [0.5, 1.96], [0.42, 2.08], [-1.14, 2.08]], 1.6, color, 0.06);
  for (const s of [-1, 1]) { // pillars
    B.bar(T, [s * 0.82, 1.3, 1.0], [s * 0.78, 2, 0.5], 0.13, color); B.bar(T, [s * 0.82, 1.3, -1.55], [s * 0.78, 2, -1.2], 0.13, color); B.box(T, s * 0.83 - 0.06, 1.3, -0.4, s * 0.83 + 0.06, 2, -0.28, color, 'fblr');
    for (const z of [-1.35, 1.35]) wheel(B, s * 0.92, z, 0.42);
    B.geo('lit', uSph(1), s * 0.66, 0.92, 2.2, 0.2, 0.16, 0.08, '#fff6cf'); B.geo('lit', uSph(1), s * 0.7, 0.98, -2.2, 0.18, 0.12, 0.07, '#ff4d4d');
    B.box(T, s * 0.97 - 0.03, 1.05, -0.05, s * 0.97 + 0.03, 1.11, 0.25, '#f4f4f4', 'fblrtu');
    B.geo(T, uSph(0), s * 1.06, 1.36, 0.75, 0.1, 0.1, 0.14, color);
    if (taxi) for (let i = 0; i < 12; i++) B.box(T, s * 0.965 - 0.05, 0.76 + (i % 2) * 0.1, -0.95 + i * 0.16, s * 0.965 + 0.05, 0.86 + (i % 2) * 0.1, -0.79 + i * 0.16, '#1d1d22', s > 0 ? 'r' : 'l');
  }
  for (const z of [-2.16, 2.16]) B.box(T, -0.92, 0.46, z - 0.14, 0.92, 0.66, z + 0.14, '#d7dbe0', 'fblrtu');
  B.box(T, -0.4, 0.74, 2.2, 0.4, 0.98, 2.28, '#3a3f48', 'flrtu');
  if (taxi) { B.box(T, -0.42, 2.1, -0.5, 0.42, 2.4, -0.18, '#fff8dc', 'fblrt'); B.quad('psign', [-0.4, 2.12, -0.12], [0.4, 2.12, -0.12], [0.4, 2.38, -0.12], [-0.4, 2.38, -0.12], '#ffffff', psignUV(1)); }
}
function busBody(B) {
  const RED = '#df2b35';
  slab(B, [[-4.4, 0.5], [4.35, 0.5], [4.45, 2.4], [4.3, 4.4], [4.0, 4.62], [-4.2, 4.62], [-4.4, 4.4]], 2.5, RED, 0.12);
  B.box(T, -1.31, 2.62, -4.3, 1.31, 2.86, 4.3, '#fff4e0', 'lr');
  for (const s of [-1, 1]) {
    for (const [y0, y1] of [[1.55, 2.5], [3.1, 4.05]]) for (let i = 0; i < 6; i++) { const z = -3.95 + i * 1.36; if (y0 < 2 && s < 0 && i === 0) continue; B.box(T, s * 1.25 - 0.06, y0, z, s * 1.25 + 0.06, y1, z + 1.14, ['#2f4a66', '#8fc4e6'], s > 0 ? 'fbrtu' : 'fbltu'); }
    for (const z of [-2.8, 2.8]) wheel(B, s * 1.2, z, 0.56);
    B.geo('lit', uSph(1), s * 0.85, 0.95, 4.56, 0.2, 0.2, 0.08, '#fff6cf'); B.geo('lit', uSph(1), s * 0.95, 1, -4.53, 0.14, 0.2, 0.06, '#ff4d4d');
  }
  for (const [y0, y1] of [[1.5, 2.45], [3.1, 4.0]]) { B.box(T, -1.05, y0, 4.3, 1.05, y1, 4.63, ['#2f4a66', '#8fc4e6'], 'flrtu'); B.box(T, -1.0, y0, -4.6, 1.0, y1, -4.3, ['#2f4a66', '#8fc4e6'], 'blrtu'); }
  B.box(T, -1.0, 2.5, 4.3, 1.0, 3.04, 4.66, '#1c1c22', 'flrtu');
  B.quad('psign', [-0.95, 2.54, 4.72], [0.95, 2.54, 4.72], [0.95, 3.0, 4.72], [-0.95, 3.0, 4.72], '#ffffff', psignUV(0));
  B.box(T, -0.8, 0.62, 4.4, 0.8, 0.8, 4.64, '#33363f', 'flrtu');
}
function bikeBody(B, c) {
  for (const z of [-0.56, 0.56]) { B.geo(T, uTorus(0.12), 0, 0.36, z, 0.32, 0.32, 0.32, '#26262c', 0, Math.PI / 2, 0); for (const r of [0, 1.05, 2.1]) B.rbox(T, 0, 0.36, z, 0.02, 0.6, 0.02, '#c9ccd2', r, 0, 0); }
  const b = (a, d, t = 0.06, col = c) => B.bar(T, a, d, t, col);
  b([0, 0.36, -0.56], [0, 0.4, -0.06]); b([0, 0.36, -0.56], [0, 0.85, -0.22]); b([0, 0.4, -0.06], [0, 0.92, -0.24]); b([0, 0.4, -0.06], [0, 0.85, 0.4]); b([0, 0.8, -0.2], [0, 0.88, 0.4]); b([0, 0.36, 0.56], [0, 1.08, 0.36]);
  B.box(T, -0.3, 1.06, 0.3, 0.3, 1.12, 0.37, '#26262c', 'fblrtu'); B.box(T, -0.1, 0.92, -0.42, 0.1, 1.0, -0.12, '#3a2a20', 'fblrtu');
  B.box(T, -0.2, 0.72, 0.5, 0.2, 1.0, 0.82, '#c99a52', 'fblrtu'); for (let i = 0; i < 3; i++) B.geo(T, uSph(0), -0.12 + i * 0.12, 1.05, 0.66, 0.1, 0.1, 0.1, ['#ff5c8a', '#ffd43b', '#ff8a3d'][i]);
}

export const PROPS = {
  tree(p, x, z, kind = 'round', s = 1) {
    const k = TREES[kind] ? kind : 'round';
    stamp(p, 'tree' + k, TREES[k], x, z, k === 'palm' || k === 'xmas' ? 0 : (x * 1.7 + z * 2.3) % 6.28, k === 'xmas' ? 1 : s);
  },
  lamp(p, x, z, c = '#2b2f36') { stamp(p, 'lamp' + c, (B) => lampInto(B, 0, 0, c), x, z); },
  car(p, x, z, rotY, color = '#f5c518', taxi = true) { return stamp(p, `car${color}${taxi}`, (B) => carBody(B, color, taxi), x, z, rotY); },
  bus(p, x, z, rotY) { return stamp(p, 'bus', busBody, x, z, rotY); },
  phonebox(p, x, z) {
    stamp(p, 'phonebox', (B) => {
      const R = '#dd2430';
      B.box(T, -0.64, 0, -0.64, 0.64, 0.22, 0.64, '#8f1a24', 'fblrt');
      B.box(T, -0.5, 0.2, -0.5, 0.5, 2.5, 0.5, ['#7fb6d6', '#d8f0fb'], 'fblr');
      for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(T, a * 0.5 - 0.1, 0.22, c * 0.5 - 0.1, a * 0.5 + 0.1, 2.5, c * 0.5 + 0.1, R, 'fblr');
      for (const y of [0.22, 0.66, 1.1, 1.54, 1.98]) B.box(T, -0.56, y, -0.56, 0.56, y + (y < 0.3 ? 0.3 : 0.07), 0.56, R, 'fblrtu');
      for (const u of [-0.14, 0.14]) { B.box(T, u - 0.03, 0.5, -0.565, u + 0.03, 2.4, 0.565, R, 'fblr'); B.box(T, -0.565, 0.5, u - 0.03, 0.565, 2.4, u + 0.03, R, 'lrfb'); }
      B.box(T, -0.66, 2.4, -0.66, 0.66, 2.8, 0.66, R, 'fblrtu');
      for (const r of [0, 1, 2, 3]) { const a = r * Math.PI / 2, S = Math.sin(a), C = Math.cos(a), P = (u, y) => [C * u + S * 0.72, y, -S * u + C * 0.72]; B.quad('psign', P(-0.5, 2.48), P(0.5, 2.48), P(0.5, 2.72), P(-0.5, 2.72), '#ffffff', psignUV(2)); }
      B.geo(T, uDome(12), 0, 2.8, 0, 0.78, 0.34, 0.78, R);
    }, x, z);
  },
  bike(p, x, z, rotY, c = '#2a6fdb') { stamp(p, 'bike' + c, (B) => bikeBody(B, c), x, z, rotY); },
  bench(p, x, z, rotY = 0) {
    stamp(p, 'bench', (B) => {
      for (let i = 0; i < 3; i++) B.box(T, -1, 0.44, -0.28 + i * 0.2, 1, 0.52, -0.12 + i * 0.2, ['#a9713f', '#c98d55'], 'fblrtu');
      for (let i = 0; i < 2; i++) B.box(T, -1, 0.68 + i * 0.24, -0.37 - i * 0.03, 1, 0.86 + i * 0.24, -0.29 - i * 0.03, ['#a9713f', '#c98d55'], 'fblrtu');
      for (const s of [-0.82, 0.82]) { B.box(T, s - 0.06, 0, -0.24, s + 0.06, 0.43, -0.14, '#2b3038', 'fblr'); B.box(T, s - 0.06, 0, 0.14, s + 0.06, 0.43, 0.24, '#2b3038', 'fblr'); B.box(T, s - 0.05, 0.44, -0.46, s + 0.05, 1.1, -0.41, '#2b3038', 'fblrt'); B.box(T, s - 0.07, 0.72, -0.36, s + 0.07, 0.79, 0.3, '#2b3038', 'fblrtu'); B.box(T, s - 0.05, 0.5, 0.2, s + 0.05, 0.72, 0.27, '#2b3038', 'fblr'); }
    }, x, z, rotY);
  },
  umbrellaTable(p, x, z, c = '#e63946') {
    stamp(p, 'umb' + c, (B) => {
      B.cyl(T, 0, 0, 0, 0.36, 0.08, '#4a4f58', 0.8, 12); B.cyl(T, 0, 0, 0, 0.05, 2.75, '#f2ead8', 1, 7);
      B.cyl(T, 0, 0.74, 0, 0.6, 0.07, '#fffaf0', 1, 18); B.cyl(T, 0.22, 0.81, 0.1, 0.07, 0.14, '#ffffff', 1.2, 8); B.cyl(T, -0.2, 0.81, -0.14, 0.07, 0.14, '#e8527a', 1.2, 8); B.geo(T, uSph(1), -0.1, 0.86, 0.26, 0.1, 0.06, 0.1, '#e0a04a');
      const n = 8, r = 1.65; // striped canopy with scalloped edge
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, d = (i + 1) / n * Math.PI * 2, P = (t, rr, y) => [Math.sin(t) * rr, y, Math.cos(t) * rr], col = i % 2 ? '#fffaf0' : c;
        B.tri(T, P(a, r, 2.25), P(d, r, 2.25), [0, 2.85, 0], col); B.tri(T, P(d, r, 2.22), P(a, r, 2.22), [0, 2.8, 0], shade(col, 0.65));
        B.quad2(T, P(a, r, 2.02), P(d, r, 2.02), P(d, r, 2.25), P(a, r, 2.25), col);
      }
      B.geo(T, uSph(1), 0, 2.9, 0, 0.09, 0.09, 0.09, '#f2c94c');
      for (const a of [0.3, 2.4, 4.5]) {
        B.at(Math.cos(a) * 1.0, Math.sin(a) * 1.0, -a - Math.PI / 2);
        B.box(T, -0.22, 0.42, -0.22, 0.22, 0.49, 0.22, '#e8c48a', 'fblrtu');
        for (const [u, v] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) B.box(T, u - 0.025, 0, v - 0.025, u + 0.025, 0.42, v + 0.025, '#5a3b26', 'fblr');
        B.box(T, -0.2, 0.62, -0.23, 0.2, 0.92, -0.18, c, 'fblrtu'); for (const u of [-0.17, 0.17]) B.box(T, u - 0.025, 0.49, -0.22, u + 0.025, 0.62, -0.19, '#5a3b26', 'fblr');
      }
      B.at(0, 0);
    }, x, z);
  },
  rail(p, x0, z0, x1, z1, c = '#2f3540') { const B = new Baker(); railInto(B, x0, z0, x1, z1, c); B.flush(p); },
};

// ---------- the world ----------
// True if a lamp at cell-local (x, z) would stand in the middle of the stop's selfie.
function blocksSelfie(s, x, z) {
  if (!s.look) return false;
  let dx = s.look[0] - s.spot[0], dz = s.look[2] - s.spot[1];
  const len = Math.hypot(dx, dz); dx /= len; dz /= len;
  const ax = x - s.spot[0], az = z - s.spot[1];
  const ahead = ax * dx + az * dz;
  return ahead > -4 && ahead < len && Math.abs(ax * dz - az * dx) < 6;
}

export function buildWorld(scene) {
  const rects = [];
  const obstacles = [];
  const animated = [];
  const runtime = [];

  // Far ground beneath everything
  plane(scene, 3000, 3000, '#9fd18b', 120, -0.30, 60);

  CELLS.forEach((s, i) => {
    const R = rng(1000 + i * 77);
    const cx = s.col * CELL, cz = s.row * CELL;
    const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const far = new THREE.Group(); far.position.set(cx, 0, cz); scene.add(far);
    const farOwn = new THREE.Group(); farOwn.position.set(cx, 0, cz); scene.add(farOwn);

    const { open, lanes } = waysOut(i);
    const inset = {}, front = {};
    for (const side of ['n', 's', 'e', 'w']) {
      inset[side] = open.has(side) ? H : (s.inset?.[side] ?? 20);
      front[side] = s.front?.[side] ?? inset[side];
    }
    rects.push(...walkRects(i));

    // Everything static in the cell is baked into a few merged meshes.
    const B = new Baker();
    makeGround(g, s);
    skirt(B);
    if (s.road) makeRoad(B, new Set([...open, ...lanes, ...(s.roadEnd || '')]));
    if (s.ground === 'scramble') makeScramble(B);

    // Closed sides
    const RB = rng(5000 + i * 131); // buildings have their own dice
    const built = (side) => !open.has(side) && (s.bands?.[side] ?? 'buildings') !== 'rail' && s.bands?.[side] !== 'none';
    for (const side of ['n', 's', 'e', 'w']) {
      if (open.has(side)) continue;
      const kind = s.bands?.[side] ?? 'buildings';
      const f = front[side];
      if (kind === 'rail') {
        const [a, b] = sideLine(side, f);
        railInto(B.at(0, 0), a[0], a[1], b[0], b[1]);
        continue;
      }
      if (kind === 'none') continue;
      const depth = H - f - 0.15;
      // North and south rows own the corners; east and west rows stop short of them.
      let u0 = -H, u1 = H;
      if (side === 'e' || side === 'w') { if (built('n')) u0 = -front.n + 0.1; if (built('s')) u1 = front.s - 0.1; }
      let segs = [[u0, u1]];
      for (const [a, b] of [...(s.gaps?.[side] || []), ...(lanes.has(side) ? [[-LANE, LANE]] : [])]) segs = segs.flatMap(([x, y]) => [[x, Math.min(y, a - 0.6)], [Math.max(x, b + 0.6), y]]).filter(([x, y]) => y - x > 3);
      const styleName = s.style, S = STYLES[styleName];
      for (const [a, b] of segs) {
        const row = [];
        let left = b - a;
        while (left > 0.01) {
          let w = S.w[0] + RB() * (S.w[1] - S.w[0]);
          if (left - w < S.w[0] * 0.75) w = left > S.w[1] * 1.15 ? left / 2 : left;
          let h = S.h[0] + RB() * (S.h[1] - S.h[0]);
          if (kind === 'low') h *= s.lowMul ?? 0.45;
          row.push({ mid: b - left + w / 2, w, h });
          left -= w;
        }
        const flip = side === 's' || side === 'w'; // local +x runs towards -u
        row.forEach((r, k) => {
          const hp = row[k - 1]?.h || 0, hn = row[k + 1]?.h || 0;
          const [x, z, rot] = onSide(side, r.mid, f);
          B.at(x, z, rot);
          makeBuilding(B, styleName, r.w, depth, r.h, RB, { low: kind === 'low', quay: front[side] !== inset[side], nl: flip ? hn : hp, nr: flip ? hp : hn });
        });
      }
    }
    B.at(0, 0);

    // Street furniture along the walkable edges
    const lampC = s.style === 'neon' ? '#888' : '#2b2f36';
    for (const side of ['n', 's']) {
      if (open.has(side) || s.bands?.[side] === 'none') continue;
      const z = (side === 'n' ? -1 : 1) * (inset[side] - 1.2);
      for (let x = -24; x <= 24; x += 16) { if (blocksSelfie(s, x, z)) continue; lampInto(B, x, z, lampC); obstacles.push({ x: cx + x, z: cz + z, r: 0.35 }); }
    }

    const fine = B.flush(g).filter((m) => m.userData.fine);

    const ctx = {
      stop: s, index: i, g, far, farOwn, R, cx, cz, animated, open, inset,
      obstacle: (x, z, r) => obstacles.push({ x: cx + x, z: cz + z, r }),
    };
    LANDMARKS[s.id]?.(ctx);

    const center = new THREE.Vector3(cx, 0, cz);
    if (!s.celeb) { runtime.push({ stop: s, index: i, g, far, farOwn, fine, center }); return; }

    // Celebrity
    const celeb = makeCeleb(s.id);
    const spot = new THREE.Vector3(cx + s.spot[0], 0, cz + s.spot[1]);
    const look = new THREE.Vector3(cx + s.look[0], s.look[1], cz + s.look[2]);
    celeb.root.position.copy(spot);
    const dir = new THREE.Vector3(look.x - spot.x, 0, look.z - spot.z).normalize();
    celeb.root.rotation.y = Math.atan2(-dir.x, -dir.z);
    celeb.setPose('signature');
    const label = textSprite(s.celeb, { size: 0.42 });
    label.position.y = 2.55;
    celeb.root.add(label);
    scene.add(celeb.root);
    obstacles.push({ x: spot.x, z: spot.z, r: 0.55, celeb: i });

    runtime.push({ stop: s, index: i, g, far, farOwn, fine, celeb, label, spot, look, dir, center });
  });

  function inRects(x, z) {
    for (const r of rects) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true;
    return false;
  }
  function isWalkable(x, z, rad = 0.45) {
    if (!inRects(x - rad, z - rad) || !inRects(x + rad, z - rad) || !inRects(x - rad, z + rad) || !inRects(x + rad, z + rad)) return false;
    for (const o of obstacles) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < (o.r + rad) ** 2) return false; }
    return true;
  }
  function cellAt(x, z) {
    const col = Math.round(x / CELL), row = Math.round(z / CELL);
    return CELLS.findIndex(s => s.col === col && s.row === row);
  }
  // Whose landmarks show from each cell: its own and those of the cells it joins. The
  // corner has none, so Rome and Sydney see each other's through it.
  const sees = CELLS.map((_, i) => new Set([i, ...LINKS.flatMap((l) => (l.a === i ? [l.b] : l.b === i ? [l.a] : []))]));
  const rome = CELLS.findIndex((s) => s.id === 'rome'), sydney = CELLS.findIndex((s) => s.id === 'sydney');
  sees[rome].add(sydney); sees[sydney].add(rome);
  function setFarVisibility(cur, selfieOnly = -1) {
    const here = runtime[cur]?.stop;
    for (const r of runtime) {
      // Sills, railings and other small trim: only this cell and the ones touching it.
      const close = !here || Math.max(Math.abs(r.stop.col - here.col), Math.abs(r.stop.row - here.row)) <= 1;
      for (const m of r.fine) m.visible = close;
      const near = selfieOnly >= 0 ? r.index === selfieOnly : !!sees[cur]?.has(r.index);
      r.far.visible = near;
      r.farOwn.visible = selfieOnly >= 0 ? r.index === selfieOnly : r.index === cur;
    }
  }
  function update(dt, t) {
    for (const w of waterTex) { w.offset.x += dt * 0.02; w.offset.y += dt * 0.012; }
    for (const a of animated) a(dt, t);
    for (const r of runtime) r.celeb?.update(dt, 0);
  }
  return { rects, obstacles, stops: runtime, isWalkable, inRects, cellAt, setFarVisibility, update };
}

function sideLine(side, f) {
  if (side === 'n') return [[-H, -f], [H, -f]];
  if (side === 's') return [[-H, f], [H, f]];
  if (side === 'e') return [[f, -H], [f, H]];
  return [[-f, -H], [-f, H]];
}
function onSide(side, u, f) {
  if (side === 'n') return [u, -f, 0];
  if (side === 's') return [u, f, Math.PI];
  if (side === 'e') return [f, u, -Math.PI / 2];
  return [-f, u, Math.PI / 2];
}
