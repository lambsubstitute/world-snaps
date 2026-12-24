// Rio, Giza, Agra, Sydney. See landmarks.js for the ctx contract.
import * as THREE from 'three';
import { plane, canvasTex, texMat, water } from './kit.js';
import { PROPS } from './world.js';
import { Build, PI, archWall, archSlab, boat, farTree } from './landmark-build.js';

// ------------------------------------------------------------------ Rio
function rio({ g, far, farOwn, obstacle }) {
  plane(g, 60, 16, '#f7e2ac', 0, 0.07, 22); // sand, inside the cell
  plane(far, 180, 60, '#6fb558', -120, -0.12, 0);
  water(far, 240, 88, -90, -0.2, 74, '#2fb5d8');
  water(farOwn, 240, 130, -90, -0.2, 183, '#2fb5d8'); water(farOwn, 120, 218, 90, -0.2, 139, '#2fb5d8');
  const b = new Build();
  // surf line
  for (let i = 0; i < 24; i++) b.sph(2.4, '#ffffff', -55 + i * 4, -0.16, 31.6 + (i % 3) * 0.4, 1, 0.06, 0.28, 10, 5);
  for (let i = 0; i < 16; i++) b.sph(3, '#d9f4fb', -55 + i * 6 + (i % 2), -0.17, 36 + (i % 4) * 2, 1, 0.04, 0.14, 8, 4);
  // Corcovado: green flanks and a bare granite peak
  const col = [new THREE.Color('#3f9a4a'), new THREE.Color('#57b05a'), new THREE.Color('#8d948a'), new THREE.Color('#a7aaa0')], tmp = new THREE.Color();
  const nz = (a, v) => Math.sin(a * 3 + v * 4) * 0.5 + Math.sin(a * 7 - v * 9) * 0.3 + Math.sin(a * 13 + v * 17) * 0.2;
  const mount = (X, Z, R, H, top, pw, sz, rock) => b.at(X, -1, Z, 0, () => b.surf((u, v) => { const a = u * PI * 2, r = (top + (R - top) * Math.pow(1 - v, pw)) * (1 + nz(a, v) * 0.13 * (1 - v * 0.8)); return [Math.cos(a) * r, v * H, Math.sin(a) * r * sz]; }, 40, 22, '#4f9a4f', (x, y, z) => { const n = nz(Math.atan2(z, x), y / H); return y / H + n * 0.13 > rock ? tmp.copy(col[n > 0 ? 2 : 3]) : tmp.copy(col[n > 0.1 ? 1 : 0]); }));
  mount(-140, 40, 52, 77, 4.6, 1.35, 0.85, 0.78); mount(-172, 2, 48, 46, 3, 1.1, 1, 0.95); mount(-176, 78, 40, 36, 3, 1.1, 1, 0.95); mount(-112, 6, 26, 20, 2, 1, 1, 1.4);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 40 + (i % 6) * 5; const x = -140 + Math.cos(a) * d, z = 10 + Math.sin(a) * d * 0.4; if (z < 29 && x < -40) b.sph(2.4 + (i % 3), i % 2 ? '#3f8f43' : '#57ab4c', x, 1, z, 1, 0.8, 1, 7, 5); }
  // the summit terrace and the statue
  b.cyl(5.4, 6, 1.6, '#c9c2b2', -140, 74.6, 40, 20); b.torus(5.2, 0.14, '#e8e2d2', -140, 77, 40, PI / 2, 0, 0, 24, PI * 2, 4);
  b.at(-140, 76, 40, PI / 2, () => {
    const W = '#f6f2e8', WS = '#dcd6c8', WD = '#bdb6a6';
    b.box(3.2, 0.6, 3.2, '#8f8a80', 0, 0, 0); b.box(2.5, 3, 2.5, '#6f6b66', 0, 0.6, 0); b.box(2.9, 0.4, 2.9, '#8f8a80', 0, 3.6, 0); b.add(archSlab(1, 1.9, 0.2, 'round'), '#3d3a38', 0, 0.6, 1.4);
    b.surf((u, v) => { const a = u * PI * 2, fold = Math.max(0, 1 - v * 0.9); let r = 1.85 - 0.75 * Math.pow(v, 0.7) + (v > 0.72 ? (v - 0.72) * 1.3 : 0); r *= 1 + 0.11 * fold * Math.sin(a * 9) ; const fl = v < 0.1 ? (0.1 - v) * 1.2 : 0; return [Math.cos(a) * (r + fl), 4 + v * 9.3, Math.sin(a) * (r + fl) * 0.8]; }, 54, 10, W);
    b.torus(1.2, 0.14, WS, 0, 9.6, 0, PI / 2, 0, 0, 24, PI * 2, 5);
    // outstretched arms with hanging sleeves
    for (const s of [-1, 1]) {
      b.rod([s * 0.6, 12.6, 0], [s * 3.4, 12.75, 0], 0.95, 0.8, W, 12); b.rod([s * 3.2, 12.75, 0], [s * 5.9, 12.85, 0.05], 0.8, 0.66, W, 12);
      b.surf((u, v) => { const x = 0.9 + u * 5.1, drop = (2.9 * Math.pow(1 - u, 1.1) + 0.95 + Math.sin(u * 22) * 0.1) * v; const w = 0.55 * (1 - v * 0.55); return [s * x, 12.7 - drop, w * (0.9 + 0.2 * Math.sin(u * 16))]; }, 18, 4, '!' + W);
      b.surf((u, v) => { const x = 0.9 + u * 5.1, drop = (2.9 * Math.pow(1 - u, 1.1) + 0.95 + Math.sin(u * 22) * 0.1) * v; const w = 0.55 * (1 - v * 0.55); return [s * x, 12.7 - drop, -w * (0.9 + 0.2 * Math.sin(u * 16))]; }, 18, 4, '!' + WS);
      b.torus(0.68, 0.12, WS, s * 5.85, 12.85, 0.05, 0, PI / 2, 0, 12, PI * 2, 5);
      b.rod([s * 5.8, 12.85, 0.05], [s * 6.9, 12.9, 0.1], 0.42, 0.36, W, 8); b.sph(0.5, W, s * 7.2, 12.9, 0.12, 1.1, 0.75, 0.6, 10, 7); for (let i = 0; i < 4; i++) b.rod([s * 7.5, 12.65 + i * 0.17, 0.12], [s * 8.05, 12.62 + i * 0.2, 0.14], 0.1, 0.07, W, 5); b.rod([s * 7.1, 13.1, 0.14], [s * 7.45, 13.5, 0.2], 0.12, 0.08, W, 5);
    }
    b.sph(1.15, W, 0, 12.9, 0, 1.1, 0.75, 0.85, 14, 9); b.cyl(0.48, 0.56, 1, W, 0, 13.4, 0.05, 10);
    b.sph(0.88, W, 0, 14.9, 0.14, 0.86, 1.12, 0.95, 16, 12); b.sph(0.94, WS, 0, 15.1, -0.14, 1, 1.08, 0.92, 14, 10); b.sph(0.6, WS, 0, 14.1, -0.45, 1.25, 1.2, 0.7, 12, 8);
    b.cone(0.16, 0.5, W, 0, 14.7, 0.98, 4); b.sph(0.45, WS, 0, 14.2, 0.55, 1, 0.8, 0.7, 10, 7); b.box(0.36, 0.08, 0.1, WD, 0, 14.45, 0.9); for (const s of [-1, 1]) { b.sph(0.13, WD, s * 0.3, 15.02, 0.85, 1.3, 0.6, 0.5, 8, 5); b.box(0.4, 0.09, 0.18, WS, s * 0.3, 15.2, 0.9); b.sph(0.4, WS, s * 0.72, 14.5, 0.05, 0.6, 1.5, 0.9, 8, 6); }
  }, 1.6);
  // Sugarloaf and its cable car
  mount(-60, 120, 17, 40, 4, 0.62, 0.75, 0.5); mount(-32, 134, 15, 18, 3, 0.8, 0.9, 0.95);
  b.beam([-60, 39, 120], [-32, 17.5, 134], 0.18, '#333'); b.box(2.4, 1.8, 2, '#ffd23a', -46, 25.6, 127); b.box(2.5, 0.8, 2.1, '#4a6580', -46, 26.3, 127); b.box(3, 1.4, 2.4, '#ffffff', -60, 38.4, 120);
  boat(b, 14, 50, 0.4, '#ffffff', '#fff3d8', 0.8); for (const [x, z] of [[40, 62], [-18, 74]]) { b.box(3, 0.6, 1.1, '#fff', x, -0.3, z); b.cone(1.6, 5.5, '#ff8a3d', x, 0.5, z, 3, 0.4); }
  b.flush(far, { shadow: false });
  // beach umbrellas, towels, palms, a kiosk
  const p = new Build();
  for (const [x, c] of [[-20, '#ff3d5a'], [-6, '#ffd23a'], [8, '#3db8ff'], [20, '#7ddb4a']]) {
    p.cyl(0.06, 0.06, 2.8, '#f2f2f2', x, 0, 24, 6); obstacle(x, 24, 0.3);
    for (let i = 0; i < 10; i++) p.add(new THREE.ConeGeometry(1.8, 0.8, 1, 1, true, i / 10 * PI * 2, PI / 5), '!' + (i % 2 ? '#ffffff' : c), x, 2.8, 24);
    p.sph(0.1, c, x, 3.25, 24, 1, 1, 1, 6, 5);
    const tc = ['#ff7ab8', '#3db8ff'][Math.abs(x / 2) % 2]; p.box(1, 0.05, 2, tc, x + 1.3, 0.09, 25, 0.3); for (const u of [-0.6, 0, 0.6]) p.box(0.98, 0.05, 0.18, '#ffffff', x + 1.3 + Math.sin(0.3) * u, 0.12, 25 + Math.cos(0.3) * u, 0.3);
    p.sph(0.28, '#ffffff', x + 2.6, 0.35, 25.4, 1, 1, 1, 12, 8); p.sph(0.285, c, x + 2.6, 0.36, 25.4, 1, 0.35, 1, 12, 6);
  }
  for (const [x, c] of [[3, '#ff8a3d'], [14.5, '#b46bff']]) p.add(new THREE.SphereGeometry(1, 10, 8), c, x, 1.1, 26.2, 0.15, 0, 0.06, 0.32, 1.2, 0.08); // surfboards
  p.props(g, (t) => { for (let x = -20; x <= 26; x += 10) { PROPS.tree(t, x, 12.5, 'palm', 1); obstacle(x, 12.5, 0.5); } });
  p.at(20, 0, -8, 0, () => {
    p.cyl(2, 2, 1.1, '#ffd23a', 0, 0, 0, 12); p.cyl(2.3, 2.3, 0.14, '#ffffff', 0, 1.1, 0, 12); p.cyl(1.2, 1.2, 3, '#f7f3ea', 0, 0.2, 0, 10); for (let i = 0; i < 6; i++) p.cyl(0.07, 0.07, 1.9, '#8a6440', Math.cos(i * 1.047) * 2, 1.2, Math.sin(i * 1.047) * 2, 5);
    p.cone(3.1, 1.5, '#d9b25a', 0, 3, 0, 14); p.cone(2.1, 1.1, '#c99c45', 0, 3.75, 0, 14); for (let i = 0; i < 7; i++) p.sph(0.28, '#57a845', Math.cos(i * 0.9) * 1.8, 1.5, Math.sin(i * 0.9) * 1.8, 1, 1, 1, 8, 6);
    p.box(2.2, 0.5, 0.14, '#1f9a49', 0, 2.5, 2.2);
  });
  obstacle(20, -8, 2.4);
  p.flush(g);
}

// ------------------------------------------------------------------ Giza
function giza({ g, far, farOwn, obstacle }) {
  plane(far, 60, 260, '#ecd19a', 0, -0.12, 160);
  for (const s of [-1, 1]) plane(farOwn, 150, 260, '#ecd19a', s * 105, -0.16, 160);
  const own = new Build();
  for (const [x, z, r] of [[-66, 66, 22], [74, 66, 26], [-96, 200, 40], [104, 220, 40]]) own.sph(r, '#e9cb90', x, -0.3, z, 1.4, 0.16, 0.8, 20, 8);
  own.flush(farOwn, { shadow: false });
  const b = new Build();
  const cs = ['#eccb85', '#e2bd74', '#f2d594', '#dcb468'], tmp = new THREE.Color();
  const block = texMat(canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#e8c680'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const X = x * 64 + y * 32; c.fillStyle = ['#f3d898', '#dfb96e', '#ebcb88', '#d9b165'][(x * 3 + y) % 4]; c.beginPath(); c.roundRect(X + 2, y * 64 + 2, 60, 58, 8); c.fill(); if (X + 64 > w) { c.beginPath(); c.roundRect(X + 2 - w, y * 64 + 2, 60, 58, 8); c.fill(); } }
    c.fillStyle = 'rgba(110,70,20,.35)'; c.fillRect(0, 60, w, 4); c.fillRect(0, 124, w, 4);
  }));
  const pyr = (x, z, side, h, n, cap) => {
    for (let k = 0; k < n; k++) { // each course is a real step; the block texture gives the joints
      const t = k / n, s = side * (1 - t), hh = h / n; if (cap && t > 0.76) break;
      const g0 = new THREE.BoxGeometry(s, hh + 0.1, s), u = g0.attributes.uv; for (let i = 0; i < 24; i++) u.setXY(i, u.getX(i) * Math.max(1, Math.round(s / 5)), u.getY(i) * 1);
      b.add(g0, block, x, hh * (k + 0.5) - 0.05, z);
    }
    if (cap) b.frustum(side * 0.27, side * 0.27, h * 0.25, 0.01, '#fff0cf', x, h * 0.755, z);
    else b.frustum(side * 0.05, side * 0.05, h * 0.05, 0.02, '#f9e6b4', x, h * 0.965, z);
  };
  pyr(-3, 105, 66, 52, 30, false); pyr(-58, 150, 60, 46, 26, true); pyr(44, 160, 32, 24, 16, false);
  for (const x of [26, 33, 40]) pyr(x - 2, 78 , 6.4, 5, 7, false);
  b.box(3, 3, 1.2, '#a87b42', -3, 4.4, 72.6); b.prism(4, 2, 2, '#f2d594', -3, 7.2, 73);
  // Sphinx facing the street
  b.at(-26, -0.2, 52, PI, () => {
    const C = '#e3b969', D = '#c99a4c', L = '#f1cf86';
    b.box(11, 0.8, 27, '#cfa65e', 0, 0, 0);
    b.surf((u, v) => { const a = u * PI * 2, zz = -12 + v * 15, e = Math.pow(Math.sin(Math.min(1, v * 1.15 + 0.12) * PI * 0.62), 0.5); return [Math.cos(a) * 3.3 * e, 3.2 + Math.sin(a) * 2.9 * e, zz]; }, 18, 10, '!' + C);
    b.box(5.6, 3, 13, C, 0, 0.4, -4); for (const y of [1.2, 2.2, 3.2, 4.2]) b.box(6.3 - y * 0.12, 0.3, 13, D, 0, y, -4.2);
    for (const s of [-1, 1]) {
      b.sph(2.4, C, s * 2.5, 2.3, -9, 0.72, 1.05, 1.35, 14, 9); b.box(1.7, 1.4, 6, L, s * 3.3, 0.4, -8.2); // haunch, back paw
      b.box(1.9, 1.7, 9.6, C, s * 2.2, 0.4, 7.6); b.sph(1.15, L, s * 2.2, 1.1, 12.6, 0.95, 0.85, 0.9, 12, 8); for (const k of [-0.5, 0, 0.5]) b.box(0.12, 1, 0.3, '#a87b42', s * 2.2 + k, 0.7, 13.4);
    }
    b.sph(2.7, C, 0, 4.2, 3, 0.98, 1.15, 0.8, 16, 10); b.box(1.6, 2.6, 0.3, '#f6dfa4', 0, 0.9, 4.95);
    b.cyl(1.6, 2.1, 2.2, C, 0, 5.4, 3.6, 12);
    b.sph(1.95, L, 0, 8.6, 4, 0.92, 1.12, 0.95, 18, 14); // face
    for (const s of [-1, 1]) { b.sph(0.34, '#fff3d0', s * 0.72, 8.95, 5.62, 1.4, 0.75, 0.6, 10, 7); b.sph(0.18, '#5a3d1c', s * 0.72, 8.95, 5.82, 1, 1, 0.6, 8, 6); b.box(1, 0.16, 0.3, '#a87b42', s * 0.74, 9.35, 5.6, 0, 0, s * -0.1); b.sph(0.35, C, s * 1.78, 8.6, 4.3, 0.5, 1.2, 0.8, 8, 6); }
    b.box(0.5, 0.7, 0.35, D, 0, 8.2, 5.72); b.box(1.1, 0.18, 0.3, '#a8642f', 0, 7.65, 5.55); b.box(0.9, 0.12, 0.3, L, 0, 7.42, 5.5);
    // striped nemes headdress
    for (let i = 0; i < 9; i++) { const a = -1.75 + i * 0.4375; const c = i % 2 ? '#4f86c6' : '#f2c85a'; b.surf((u, v) => { const q = a + (u - 0.5) * 0.46, r = 2.15; return [Math.sin(q) * r * (1 + 0.1 * v), 9 + Math.cos(q * 0.86) * 1.9 + 0.2, 5.1 - v * 4.4]; }, 2, 4, '!' + c); }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.box(0.5, 0.62, 2.8 - i * 0.14, i % 2 ? '#4f86c6' : '#f2c85a', s * (2.2 + i * 0.1 - (i > 5 ? (i - 5) * 0.15 : 0)), 8.9 - i * 0.58, 3.4);
    b.box(3.9, 4.2, 1.2, '#f2c85a', 0, 5.4, 1.7); for (let i = 0; i < 4; i++) b.box(4, 0.4, 1.3, '#4f86c6', 0, 5.6 + i, 1.7);
    b.box(3.8, 0.5, 0.5, '#f2c85a', 0, 10.1, 5.05); b.cone(0.28, 1, '#f2c85a', 0, 10.4, 5.3, 6);
  });
  // little mud-brick ruins and far palms
  for (const [x, z, w] of [[26, 46, 5], [31, 53, 3.4], [22, 56, 3]]) { b.box(w, 1.4, 0.8, '#d4ab62', x, -0.2, z); b.box(0.8, 2.2, w * 0.7, '#c99f58', x - w / 2, -0.2, z + w * 0.3); }
  for (const [x, z] of [[21, 40], [25, 38], [-40, 36]]) { b.path([[x, -0.2, z], [x + 0.4, 3, z], [x + 1, 6, z]], 0.5, '#a3793f'); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.beam([x + 1, 6, z], [x + 1 + Math.cos(a) * 1.8, 6.4, z + Math.sin(a) * 1.8], 0.5, '#57a845', 0.14); b.beam([x + 1 + Math.cos(a) * 1.8, 6.4, z + Math.sin(a) * 1.8], [x + 1 + Math.cos(a) * 3, 5.2, z + Math.sin(a) * 3], 0.4, '#3f9143', 0.12); } }
  b.flush(far, { shadow: false });
  // camel with a saddle rug
  const p = new Build();
  p.at(14, 0, 9, -0.6, () => {
    const C = '#d9a864', D = '#b98748', L = '#eec48a';
    p.sph(1.1, C, 0, 2.2, 0, 0.8, 0.75, 1.45, 16, 11); p.sph(0.75, C, 0, 2.95, -0.1, 0.8, 1, 0.9, 12, 9); p.sph(0.55, L, 0, 1.95, 0.95, 0.9, 1, 0.8, 10, 8);
    p.rod([0, 2.2, 1.2], [0, 2.1, 1.9], 0.5, 0.36, C, 10); p.rod([0, 2, 1.8], [0, 3.6, 2.3], 0.36, 0.25, C, 10); p.sph(0.38, C, 0, 3.8, 2.4, 0.85, 0.85, 1, 12, 9); p.sph(0.28, L, 0, 3.66, 2.8, 0.85, 0.75, 1.25, 10, 8);
    for (const s of [-1, 1]) { p.sph(0.1, '#ffffff', s * 0.27, 3.95, 2.58, 1, 1, 1, 8, 6); p.sph(0.06, '#221b12', s * 0.32, 3.95, 2.64, 1, 1, 1, 6, 5); p.cone(0.1, 0.26, C, s * 0.25, 4.02, 2.2, 6); p.sph(0.04, '#5f4526', s * 0.1, 3.72, 3.12, 1, 1, 1, 5, 4); }
    p.box(0.3, 0.04, 0.1, '#5f4526', 0, 3.53, 3.02);
    for (const [x, z] of [[-0.5, -1], [0.5, -1], [-0.5, 1], [0.5, 1]]) { p.rod([x, 1.9, z], [x, 1, z + 0.08], 0.28, 0.16, C, 8); p.sph(0.17, D, x, 1, z + 0.08, 1, 1, 1, 8, 6); p.rod([x, 1, z + 0.08], [x, 0.1, z], 0.14, 0.12, C, 8); p.sph(0.2, D, x, 0.1, z + 0.05, 1, 0.6, 1.3, 8, 6); }
    p.rod([0, 2.3, -1.5], [0, 1.4, -1.8], 0.08, 0.05, D, 6); p.sph(0.12, D, 0, 1.35, -1.82, 1, 1.4, 1, 6, 5);
    p.surf((u, v) => { const a = -1.5 + u * 3; return [Math.sin(a) * 1.02, 2.25 + Math.cos(a) * 0.95, -0.9 + v * 1.5]; }, 12, 2, '!#d3193f'); for (const z of [-0.9, 0.6]) p.surf((u, v) => { const a = -1.5 + u * 3; return [Math.sin(a) * 1.07, 2.25 + Math.cos(a) * 1.0, z - 0.12 + v * 0.24]; }, 12, 1, '!#f2c23a');
    p.box(0.7, 0.35, 1.1, '#8a5a2e', 0, 3.1, -0.1); p.box(0.3, 0.5, 0.15, '#f2c23a', 0, 3.4, 0.45); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.sph(0.09, ['#f2c23a', '#3db8ff', '#ff7ab8'][i % 3], s * 1.04, 2.1, -0.8 + i * 0.32, 1, 1.5, 1, 6, 4);
    p.torus(0.3, 0.04, '#d3193f', 0, 3.7, 2.75, 0, 0, 0, 12);
  });
  obstacle(14, 9, 2);
  p.props(g, (t) => { for (const [x, z] of [[-22, -10], [24, -12], [-14, 24]]) { PROPS.tree(t, x, z, 'palm', 0.9); obstacle(x, z, 0.5); } });
  // market rugs and pots by the north wall
  for (const [x, c] of [[-10, '#d3193f'], [-6, '#2a6fdb'], [10, '#8f3fb0']]) { p.box(2.6, 0.05, 1.6, c, x, 0.07, -18.2); p.box(2.2, 0.05, 0.2, '#f2c23a', x, 0.1, -18.2); p.box(2.2, 0.05, 0.16, '#ffffff', x, 0.1, -17.8); for (let i = 0; i < 3; i++) p.lathe([[0.14, 0], [0.3, 0.2], [0.32, 0.4], [0.14, 0.62], [0.2, 0.75]], ['#c9603c', '#2f9fa8', '#e9b94a'][i], x - 0.8 + i * 0.8, 0.13, -18.7, 10); }
  p.flush(g);
}

// ------------------------------------------------------------------ Agra
function agra({ g, far, farOwn, obstacle }) {
  plane(far, 60, 108, '#7fc96a', 0, -0.12, 84);
  for (const s of [-1, 1]) plane(farOwn, 90, 150, '#7fc96a', s * 75, -0.16, 105);
  plane(farOwn, 60, 70, '#7fc96a', 0, -0.16, 173);
  for (const s of [-1, 1]) plane(far, 4.6, 46, '#f0dcc0', s * 6.6, -0.06, 53.5);
  water(far, 8, 46, 0, -0.06, 53.5, '#5fc0ea');
  const b = new Build();
  const W = '#fffaf0', WS = '#ece4d6', WD = '#d6cbbb', SH = '#a99f96', GOLD = '#f2c23a', RD = '#c9603c', IN = '#e39a3a';
  for (const s of [-1, 1]) { b.box(0.5, 0.35, 46, W, s * 4.15, -0.15, 53.5); for (let z = 33; z <= 74; z += 6) { b.sph(1, '#2f7a3f', s * 11, 3.2, z, 1, 3.3, 1, 7, 6); b.cyl(0.2, 0.25, 1, '#6a4a2a', s * 11, -0.2, z, 5); b.sph(0.9, '#4f9e48', s * 15, 0.5, z + 3, 1.2, 0.8, 1.2, 6, 4); b.sph(0.45, z % 4 ? '#ff7ab8' : '#ffd23a', s * 15, 1.1, z + 3, 1.2, 0.6, 1.2, 5, 4); } }
  for (let i = 0; i < 6; i++) { b.cyl(0.05, 0.05, 1.2, '#dff4ff', 0, -0.05, 36 + i * 7, 5); b.sph(0.4, '#dff4ff', 0, 1.2, 36 + i * 7, 1, 0.5, 1, 7, 5); }
  for (let z = 80; z <= 130; z += 10) for (const s of [-1, 1]) farTree(b, s * 34, z, 1.2, '#4f9e48');
  const onion = (x, y, z, r, h, seg) => { const big = r > 5; b.lathe([[r * 0.86, 0], [r * 0.98, h * 0.1], [r * 1.04, h * 0.22], [r * 1.0, h * 0.36], [r * 0.84, h * 0.52], [r * 0.56, h * 0.69], [r * 0.28, h * 0.83], [r * 0.1, h * 0.94], [0.01, h]], W, x, y, z, seg); b.cyl(r * 0.9, r * 0.9, h * 0.03, WD, x, y - 0.02, z, seg); if (r > 5) for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; b.sph(r * 0.17, WS, x + Math.cos(a) * r * 0.16, y + h * 0.86, z + Math.sin(a) * r * 0.16, 0.6, 1, 0.6, 5, 4); } b.cyl(r * 0.015, r * 0.03, h * 0.28, GOLD, x, y + h * 0.95, z, 6); b.sph(r * 0.085, GOLD, x, y + h * 1.04, z, 1, 1, 1, big ? 8 : 5, big ? 6 : 3); if (big) b.sph(r * 0.055, GOLD, x, y + h * 1.13, z, 1, 1, 1, 6, 5); };
  const chhatri = (x, y, z, r, n = 6) => { b.cyl(r * 1.12, r * 1.12, r * 0.22, W, x, y, z, n); for (let i = 0; i < n; i++) { const a = i / n * PI * 2; b.cyl(r * 0.11, r * 0.12, r * 1.2, WS, x + Math.cos(a) * r * 0.86, y + r * 0.2, z + Math.sin(a) * r * 0.86, 4); } b.cyl(r * 0.5, r * 0.5, r * 1.2, SH, x, y + r * 0.2, z, n); b.cyl(r * 1.35, r * 1.35, r * 0.16, WD, x, y + r * 1.36, z, n); b.cyl(r * 0.95, r * 0.95, r * 0.2, W, x, y + r * 1.5, z, n); onion(x, y + r * 1.68, z, r * 1.0, r * 1.75, 10); };
  b.at(0, 0, 104, 0, () => {
    b.box(56, 4, 56, W, 0, -0.1, 0); b.box(56.6, 0.4, 56.6, WS, 0, 3.6, 0); b.box(57, 0.8, 57, WD, 0, -0.2, 0);
    for (let k = 1; k < 4; k++) b.at(0, 0, 0, k * PI / 2, () => { for (let i = -6; i <= 6; i += 1) if ((i || k % 2) && (k === 2 || i % 2 === 0)) b.add(archSlab(2.6, 2.4, 0.2, 'keel', 2), WD, i * 4.1, 0.8, 28.1); });
    b.box(6, 3.6, 1.2, WS, 0, 0, -28.2); for (let i = 0; i < 8; i++) b.box(5, 0.5, 0.6, i % 2 ? W : WD, 0, 0.1 + i * 0.5, -32.2 + i * 0.6);
    // octagonal main block: four big faces with iwans, four chamfers
    const H = 21.5, half = 15, ch = 6;
    const fs = new THREE.Shape(); const pts = [[half, half - ch], [half - ch, half], [-half + ch, half], [-half, half - ch], [-half, -half + ch], [-half + ch, -half], [half - ch, -half], [half, -half + ch]]; pts.forEach(([x, y], i) => fs[i ? 'lineTo' : 'moveTo'](x, y));
    b.add(new THREE.ExtrudeGeometry(fs, { depth: H, bevelEnabled: false }), W, 0, 3.9, 0, -PI / 2);
    b.add(new THREE.ExtrudeGeometry(fs, { depth: 1, bevelEnabled: false }), WS, 0, 3.9 + H, 0, -PI / 2, 0, 0, 1.025, 1.025, 1);
    const niche = (x, y, z, w, h, d) => { b.add(archWall(w + 1.2, h + 1.4, 0.7, [[0, 0.2, w, h, 'keel']], 3), W, x, y, z + 0.95); b.add(archSlab(w + 0.3, h + 0.2, 0.15, 'keel', 3), SH, x, y, z + 0.47); b.box(w * 0.5, h * 0.5, 0.2, '#8a8078', x, y + 0.2, z + 0.6); b.box(w + 1.5, 0.25, 0.9, WD, x, y + h + 1.3, z + 0.45); for (const s of [-1, 1]) b.box(0.5, 0.4, 0.5, IN, x + s * w * 0.4, y + h * 0.92, z + 0.95); };
    for (let k = 1; k < 4; k++) { // the south face is never seen, so it stays plain
      b.at(0, 4, 0, k * PI / 2, () => {
        // pishtaq
        b.add(archWall(12.4, 24.4, 2, [[0, 0.2, 8, 18.6, 'keel']], 5), W, 0, 0, 16.9); b.add(archSlab(8.8, 19.2, 0.2, 'keel', 5), WD, 0, 0, 15.3);
        // the recess: half dome above, door and lattice window below
        b.add(archSlab(4.6, 8, 0.2, 'keel', 5), SH, 0, 0, 15.6); b.add(archSlab(3.8, 7.2, 0.2, 'keel', 5), '#7d736c', 0, 0, 15.9); b.add(archSlab(4.4, 6, 0.2, 'keel', 5), SH, 0, 9.4, 15.6); b.box(8.4, 0.4, 0.5, W, 0, 8.6, 15.6);
        for (const s of [-1, 1]) { b.box(0.16, 20, 0.5, '#8f8278', s * 4.7, 0.6, 16.9); b.box(0.16, 23, 0.5, '#8f8278', s * 5.7, 0.4, 16.94); for (const [px, py] of [[3.1, 17.2], [3.6, 18.6], [2.3, 18.9]]) b.sph(0.42, px > 3 ? IN : '#3f9a78', s * px, py, 16.95, 1.3, 1, 0.5, 6, 4); for (let i = 0; i < 7; i++) b.box(0.36, 0.5, 0.5, i % 2 ? '#c9473a' : '#3f9a78', s * 5.2, 2 + i * 2.4, 16.94); b.cyl(0.4, 0.45, 25, WS, s * 6.3, 0, 16.6, 8); b.cone(0.5, 2, W, s * 6.3, 25.6, 16.6, 8); b.sph(0.35, GOLD, s * 6.3, 27.6, 16.6, 1, 1.3, 1, 6, 5); b.sph(0.6, W, s * 6.3, 25.4, 16.6, 1, 1, 1, 8, 6); }
        b.box(11.4, 0.16, 0.5, '#8f8278', 0, 23.2, 16.94); b.box(12, 0.5, 2.3, WD, 0, 24.3, 15.9); for (let i = -7; i <= 7; i++) b.cone(0.35, 0.8, W, i * 0.8, 24.8, 16.6, 3);
        for (const s of [-1, 1]) for (const y of [0.6, 11]) niche(s * 8.1 , y, 14.75, 2.4, 7.6);
        if (k < 3) b.at(0, 0, 0, PI / 4, () => { for (const y of [0.6, 11]) niche(0, y, (half * 2 - ch) * Math.SQRT1_2 - 0.25, 3.6, 7.8); });
      });
      const a = k * PI / 2 + PI / 4; b.cyl(0.4, 0.45, 23.6, WS, Math.sin(a + 0.24) * 17.6, 4, Math.cos(a + 0.24) * 17.6, 6);
    }
        b.cyl(9.2, 9.6, 5.4, W, 0, 26, 0, 24); b.cyl(9.9, 9.9, 0.5, WD, 0, 30.2, 0, 24); for (let i = 0; i < 16; i++) b.at(0, 27, 0, i / 16 * PI * 2, () => b.add(archSlab(1.6, 2.5, 0.2, 'keel', 3), WD, 0, 0, 9.55));
    onion(0, 31, 0, 10.4, 19, 28);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      chhatri(x * 9.8, 26, z * 9.8, 2.6);
      b.at(x * 25, 3.9, z * 25, 0, () => { b.cyl(2.5, 2.7, 1.4, WS, 0, 0, 0, 8); b.cyl(1.35, 1.95, 33, W, 0, 1, 0, 12); for (const y of [10, 20, 30]) { b.cyl(2.35, 1.6, 0.8, WS, 0, y, 0, 10); b.cyl(2.45, 2.45, 0.3, WD, 0, y + 0.8, 0, 10); b.torus(2.3, 0.1, W, 0, y + 1.6, 0, PI / 2, 0, 0, 10, PI * 2, 3); } for (const y of [5, 15, 25]) b.cyl(1.9 - y * 0.013, 1.9 - y * 0.013, 0.25, WD, 0, y, 0, 10); chhatri(0, 34, 0, 1.55); });
    }
  });
  // red sandstone mosque and guest house either side, only from this stop
  b.flush(far, { shadow: false });
  const o = new Build();
  for (const s of [-1, 1]) o.at(s * 52, 0, 104, -s * PI / 2, () => { o.box(34, 13, 12, RD, 0, -0.2, 0); o.box(34.6, 0.7, 12.6, '#f3dfc8', 0, 12.4, 0); o.add(archWall(11, 16, 1.4, [[0, 0, 6.4, 11.6, 'keel']], 6), '#d9744a', 0, 0, 7.6); o.box(11.4, 0.6, 1.8, '#f3dfc8', 0, 15.8, 7); o.add(archSlab(6.8, 12, 0.2, 'keel', 6), '#7d2f20', 0, 0, 6.4); for (const x of [-11, 11]) { o.add(archSlab(5, 8, 0.4, 'keel', 5), '#7d2f20', x, 0, 6.5); o.torus(0.1, 0.1, W, x, 9, 6.6); } for (const x of [-10, 0, 10]) { const r = x ? 3.4 : 4.6; o.lathe([[r * 0.9, 0], [r * 1.04, r * 0.4], [r * 0.9, r], [r * 0.3, r * 1.55], [0.01, r * 1.8]], W, x, 13, 0, 12); } });
  o.flush(farOwn, { shadow: false });
  // sandstone gateway wall at the edge of the walk
  const p = new Build();
  for (const s of [-1, 1]) {
    p.box(18, 3, 2, '#c25c43', s * 21, 0, 27); p.box(18.2, 0.35, 2.3, '#f3dfc8', s * 21, 3, 27); p.box(18.2, 0.4, 2.3, '#9c3f2e', s * 21, 0, 27);
    for (let i = 0; i < 6; i++) { p.add(archSlab(1.7, 2, 0.15, 'keel', 4), '#8f3527', s * 21 - 7.2 + i * 2.9, 0.6, 25.95, 0, PI); p.add(archSlab(1.9, 2.2, 0.15, 'keel', 4), '#f3dfc8', s * 21 - 7.2 + i * 2.9, 0.5, 26, 0, PI); }
    for (let i = 0; i < 13; i++) p.cone(0.35, 0.7, '#f3dfc8', s * 21 - 8.4 + i * 1.4, 3.35, 27, 4, PI / 4);
    p.cyl(0.95, 1.05, 5, '#c25c43', s * 11.5, 0, 27, 8); p.cyl(1.25, 1.25, 0.3, '#f3dfc8', s * 11.5, 5, 27, 8); for (let i = 0; i < 8; i++) p.cyl(0.09, 0.1, 1.1, '#f3dfc8', s * 11.5 + Math.cos(i * PI / 4) * 0.85, 5.3, 27 + Math.sin(i * PI / 4) * 0.85, 5); p.cyl(1.4, 1.4, 0.16, '#f3dfc8', s * 11.5, 6.4, 27, 8); p.lathe([[0.95, 0], [1.1, 0.4], [0.9, 1], [0.3, 1.6], [0.01, 2]], '#fffaf0', s * 11.5, 6.55, 27, 14); p.sph(0.14, GOLD, s * 11.5, 8.6, 27, 1, 1.3, 1, 6, 5);
  }
  p.props(g, (t) => { for (const [x, z] of [[-24, -10], [24, -10], [-24, 10], [24, 10]]) { PROPS.tree(t, x, z, 'round', 0.8); obstacle(x, z, 0.5); } });
  // marigold garlands and rickshaw
  for (const x of [-16, 16]) { p.box(2.4, 0.8, 1, '#8a5a2e', x, 0, -18); p.box(2.6, 0.1, 1.2, '#f3dfc8', x, 0.8, -18); for (let i = 0; i < 12; i++) p.sph(0.22, ['#ff9a2a', '#ffd23a', '#ff6a2a'][i % 3], x - 1 + (i % 6) * 0.4, 1.05, -18.2 + Math.floor(i / 6) * 0.4, 1, 0.8, 1, 6, 5); }
  p.at(17, 0, 2, -0.5, () => { p.box(1.5, 0.7, 2.6, '#2f9a55', 0, 0.45, 0); p.box(1.4, 0.8, 0.14, '#2f9a55', 0, 1, 0.9); p.box(1.3, 0.6, 0.1, '#bfe6f5', 0, 1.65, 0.95); p.box(1.6, 0.16, 2.2, '#ffd23a', 0, 2.3, -0.2); for (const [x, z] of [[-0.7, -1.1], [0.7, -1.1], [-0.7, 0.8], [0.7, 0.8]]) p.box(0.1, 1.4, 0.1, '#ffd23a', x, 1, z); p.box(1.2, 0.5, 0.5, '#333', 0, 1, -0.8); for (const [x, z] of [[-0.75, -0.8], [0.75, -0.8], [0, 1.1]]) p.cyl(0.36, 0.36, 0.22, '#222', x, 0.25, z, 12, 0, 0, PI / 2); p.sph(0.16, '*#fff2b0', 0, 0.95, 1.4, 1, 1, 0.5, 8, 6); });
  obstacle(17, 2, 1.5);
  p.flush(g);
}

// ------------------------------------------------------------------ Sydney
function sydney({ g, far, farOwn, obstacle }) {
  water(far, 250, 260, 95, -0.2, 160, '#2f9fd8'); water(far, 260, 59, 160, -0.2, 0.5, '#2f9fd8');
  water(farOwn, 130, 260, -95, -0.2, 160, '#2f9fd8');
  const b = new Build();
  const TILE = texMat(canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9d2c2'; c.lineWidth = 3;
    for (let i = -8; i < 16; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 128, 256); c.moveTo(i * 32 + 128, 0); c.lineTo(i * 32, 256); c.globalAlpha = 0.45; c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = '#e6dfcf'; c.fillRect(0, 0, 10, h); c.fillRect(128, 0, 10, h);
  }), { side: THREE.DoubleSide });
  const GL = '#6d4a32', GS = '#8fc3d9';
  b.at(18, 0, 64, 0, () => {
    // podium with steps and a glass colonnade
    b.box(42, 1.6, 27, '#c9a67e', 0, -0.8, 0); b.box(40, 2.4, 25, '#e3bf98', 0, 0.7, 0); b.box(40.6, 0.4, 25.6, '#f2d9b8', 0, 3, 0);
    for (let i = 0; i < 24; i++) { b.box(1, 1, 0.2, '#6a4a38', -18.4 + i * 1.6, 1.5, -12.55); }
    for (let i = 0; i < 7; i++) b.box(0.9, 3 - i * 0.42, 20, i % 2 ? '#efd2ae' : '#e0bb92', -20.4 - i * 0.9, -0.1, 0);
    // One shell: two curved triangles that meet on a ridge. Opens towards +x at the tip.
    const shell = (x, z, L, Ht, Wd, dir, y = 3.4) => {
      const R = (t) => [(-0.55 + 1.1 * Math.pow(t, 0.9)) * L + 0.12 * L * t * t, Ht * Math.pow(Math.sin(t * PI / 2 * 0.97), 0.82)];
      for (const s of [-1, 1]) {
        b.at(x, y, z, 0, () => b.surf((u, v) => {
          const [rx, ry] = R(v), px = 0.02 * L, k = u, bul = Math.sin(k * PI);
          const X = px + (rx - px) * Math.pow(k, 0.9), Y = ry * Math.pow(k, 0.82), Z = s * Wd * (1 - k) + s * bul * Wd * 0.26;
          return [dir * X - dir * bul * L * 0.05 * (1 - v), Y + bul * 0.35, Z];
        }, 12, 14, TILE));
        // rim of the open mouth
        const pt = []; for (let i = 0; i <= 10; i++) { const k = i / 10, [rx, ry] = R(1), px = 0.02 * L, bul = Math.sin(k * PI); pt.push([x + dir * (px + (rx - px) * Math.pow(k, 0.9)), y + ry * Math.pow(k, 0.82) + bul * 0.35, z + s * (Wd * (1 - k) + bul * Wd * 0.26)]); }
        b.path(pt, 0.32, '#f2e9d6');
        // glass wall tucked inside, with bronze mullions
        b.at(x, y, z, 0, () => b.surf((u, v) => { const [rx, ry] = R(0.93), px = 0.02 * L, k = u * 0.94, bul = Math.sin(k * PI); const Z = s * (Wd * (1 - k) + bul * Wd * 0.24) * v; return [dir * (px + (rx - px) * Math.pow(k, 0.9) - 0.5 + (1 - v) * 0.9), Math.max(0, ry * Math.pow(k, 0.82)), Z]; }, 8, 3, '!' + GS));
        for (let i = 1; i <= 4; i++) { const f = i / 5, [rx, ry] = R(0.93), px = 0.02 * L; const P = (k) => { const bul = Math.sin(k * PI); return [x + dir * (px + (rx - px) * Math.pow(k, 0.9) - 0.4 + (1 - f) * 0.9), y + ry * Math.pow(k, 0.82), z + s * (Wd * (1 - k) + bul * Wd * 0.24) * f]; }; b.beam(P(0.01), P(0.45), 0.14, GL); b.beam(P(0.45), P(0.88), 0.14, GL); }
      }
      const ridge = []; for (let i = 0; i <= 12; i++) { const [rx, ry] = R(i / 12); ridge.push([x + dir * rx, y + ry, z]); } b.path(ridge, 0.4, '#f2e9d6');
    };
    for (const [z, k, dx] of [[-5.6, 1, 0], [6, 0.86, -1.5]]) {
      shell(-12.6 + dx, z, 10 * k, 10.2 * k, 4.6 * k, -1);
      shell(-5.5 + dx, z, 13 * k, 16.4 * k, 5.9 * k, 1);
      shell(4.4 + dx, z, 11.5 * k, 13 * k, 5.2 * k, 1);
      shell(12.6 + dx, z, 9.5 * k, 9 * k, 4.3 * k, 1);
    }
    shell(-17.2, 11 * 0.0 - 11 + 22.2, 5, 5.2, 2.2, -1); shell(-13.8, 11.2, 5, 4.6, 2, 1);
  });
  // Harbour Bridge: two lattice arches, deck, hangers, stone pylons. Far enough south
  // to stay clear of the Colosseum, which shows from the corner too.
  b.at(120, 0, 55, 0, () => {
    const S = '#8793a1', SD = '#6b7784', ST = '#dcc8a0', n = 26, half = 46;
    const lo = (z) => 34.5 * (1 - Math.pow(z / half, 2)) + 1.5, up = (z) => lo(z) + 3.4 + 4.6 * Math.pow(Math.abs(z) / half, 2) * 0.9;
    for (const x of [-5, 5]) for (let i = 0; i < n; i++) {
      const z0 = -half + i / n * 2 * half, z1 = -half + (i + 1) / n * 2 * half;
      b.beam([x, lo(z0), z0], [x, lo(z1), z1], 1, S); b.beam([x, up(z0), z0], [x, up(z1), z1], 1, S); b.beam([x, lo(z0), z0], [x, up(z0), z0], 0.5, SD);
      if (i < n / 2) b.beam([x, up(z0), z0], [x, lo(z1), z1], 0.45, SD); else b.beam([x, lo(z0), z0], [x, up(z1), z1], 0.45, SD);
      if (lo(z0) > 14) b.beam([x, 12.6, z0], [x, lo(z0), z0], 0.3, SD);
      if (x < 0 && i % 2 === 0) { b.beam([-5, up(z0), z0], [5, up(z0), z0], 0.4, SD); b.beam([-5, up(z0), z0], [5, up(z1), z1], 0.3, SD); }
    }
    b.box(11.6, 1.5, 150, '#5f6b78', 0, 11.4, 0); for (const x of [-5.9, 5.9]) { b.box(0.3, 1.2, 150, S, x, 12.8, 0); b.box(0.8, 0.5, 150, SD, x, 10.9, 0); }
    for (const s of [-1, 1]) {
      for (const x of [-7.4, 7.4]) { b.frustum(6.4, 9.4, 27, 0.8, ST, x, -0.5, s * 51); b.box(6, 0.8, 8.4, '#efe0bd', x, 26.2, s * 51); b.frustum(4.8, 6.8, 2.6, 0.7, ST, x, 27, s * 51); b.box(7.2, 1, 10.2, '#c7b188', x, -0.5, s * 51); for (const y of [15, 20]) b.box(0.3, 3, 1.4, '#8f7f60', x - 3.0, y, s * 51); }
      b.box(13, 11.4, 5, ST, 0, -0.5, s * 66);
    }
    for (const [i, c] of [[-30, '#e63946'], [-8, '#ffd23a'], [22, '#3db8ff']]) b.box(1.8, 1.4, 4, c, -2.5, 12.9, i);
    b.cyl(0.1, 0.1, 5, '#eee', 0, up(0), 0, 5); b.box(0.12, 1.6, 2.8, '#24408f', 0, up(0) + 3.2, 1.5); b.box(0.2, 0.6, 0.9, '#e63946', 0, up(0) + 4, 0.6);
  });
  boat(b, -30, 40, 0.4, '#2f8a4a', '#fff0b8', 1.25); boat(b, 52, 44, 2.6, '#2f8a4a', '#fff0b8', 1.1);
  for (const [x, z, c] of [[98, 12, '#ffffff'], [104, 34, '#ff8a3d'], [-24, 70, '#ffffff'], [70, 84, '#3db8ff']]) { b.box(3.4, 0.7, 1.2, '#ffffff', x, -0.3, z); b.cone(1.8, 6.4, c, x, 0.6, z, 3, 0.5); b.cyl(0.07, 0.07, 7, '#7a5a3a', x, 0, z, 5); }
  // far shore
  for (let i = 0; i < 12; i++) { const x = -60 + i * 22; b.sph(13, i % 2 ? '#5f9f58' : '#6fae62', x, -2, 205 + (i % 3) * 6, 1.4, 0.5, 0.6, 10, 6); b.box(5, 8 + (i % 4) * 3, 4, ['#f2e6d6', '#dfe8ee', '#f6d3c2'][i % 3], x + 8, -0.2, 190); }
  b.flush(far, { shadow: false });
  const p = new Build();
  p.props(g, (t) => {
    for (const x of [-20, -10]) { PROPS.bench(t, x, 18, PI); obstacle(x, 18, 1.1); }
    for (const [x, z] of [[-24, -10], [24, -14], [-24, 10]]) { PROPS.tree(t, x, z, 'palm', 0.8); obstacle(x, z, 0.5); }
  });
  // ferry wharf sign, mooring posts, a life ring
  p.at(-16, 0, 25, 0, () => { p.box(9, 0.3, 5, '#a97c50', 0, 0.1, 0); for (const x of [-4, 4]) for (const z of [-2, 2]) p.cyl(0.14, 0.14, 3.2, '#2f8a4a', x, 0.4, z, 7); p.box(9.6, 0.3, 5.6, '#2f8a4a', 0, 3.5, 0); p.prism(5.6, 1.2, 9.6, '#3fa35a', 0, 3.8, 0, PI / 2); p.box(3.4, 0.7, 0.14, '#fff0b8', 0, 3, -2.75); });
  for (let x = -26; x <= 20; x += 5) { p.cyl(0.18, 0.22, 0.7, '#30343c', x, 0, 22.6, 8); p.sph(0.24, '#30343c', x, 0.75, 22.6, 1, 0.7, 1, 8, 5); }
  for (let i = 0; i < 8; i++) p.torus(0.45, 0.12, i % 2 ? '#e63946' : '#ffffff', 12, 1, 21.6, 0, 0, i * PI / 4, 4, PI / 4, 6);
  p.flush(g);
}

// ------------------------------------------------------------------ the corner: The Rocks
// A harbour square between Rome and Sydney, with a view of the bridge.
function corner({ g, obstacle }) {
  const p = new Build();
  p.props(g, (t) => {
    PROPS.tree(t, 14, 13, 'xmas', 1.15); obstacle(14, 13, 2.6);
    for (const [x, z] of [[-24, -14], [-13, -15], [13, -15], [20, -4]]) { PROPS.tree(t, x, z, 'palm', 0.85); obstacle(x, z, 0.5); }
    for (const x of [-16, -6]) { PROPS.bench(t, x, 19, PI); obstacle(x, 19, 1.1); }
  });
  for (let x = -26; x <= 20; x += 5) { p.cyl(0.18, 0.22, 0.7, '#30343c', x, 0, 22.6, 8); p.sph(0.24, '#30343c', x, 0.75, 22.6, 1, 0.7, 1, 8, 5); }
  p.flush(g);
}

export const ROW2 = { rio, giza, agra, sydney, corner };
