// The 14 celebrities, as friendly caricatures, keyed by stop id.
// Each builder dresses a figure from figure.js and returns the finished character.
import * as THREE from 'three';
import { mat, canvasTex, texMat } from './kit.js';
import { makeFigure, lock, ball, cylinder, ring, lathe, folds, at, V, PI, mix, dark, pale } from './figure.js';

// Same numbers every time, so hair looks the same on every visit.
const jig = (i, k = 1) => (Math.sin(i * 12.9898 * k + 4.1) * 43758.5453 % 1 + 1) % 1 - 0.5;
const RAD = 180 / PI;

// n points spread evenly over the scalp, as [azimuth, elevation, index]
function spread(n, keep) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 1.55, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    const az = Math.atan2(Math.sin(a) * r, Math.cos(a) * r) * RAD, el = Math.asin(y) * RAD;
    if (keep(Math.abs(az), el, az)) out.push([az, el, i]);
  }
  return out;
}

// Short hair: locks combed back from the hairline and down the back.
function combedBack(f, c, { lift = 0.03, hairline = 34, part = 0, fat = 0.052, wave = 0, grey = null, sweep = 0 } = {}) {
  for (let i = 0; i < 17; i++) {
    const az = -86 + 172 * i / 16, k = Math.cos(az / 57.3), e = hairline + 5 * Math.abs(Math.sin((az - part) / 40)) - 28 * (Math.abs(az) / 86) ** 3;
    const col = grey && Math.abs(az) > 55 ? grey : [c, pale(c, 0.1), dark(c, 0.14)][i % 3];
    f.strand([[az, e, 0.385], [az + sweep * 0.5 + wave * jig(i), e + 18, 0.405 + lift * k], [az * 1.1 + sweep, e + 36, 0.405 + lift * 0.7], [az * 1.3 + sweep * 0.5, Math.min(84, e + 52), 0.405]], [fat * 0.55, fat, fat, fat * 0.7], col, 18);
  }
  backLocks(f, c, { grey });
}
function backLocks(f, c, { end = -32, fat = 0.05, grey = null, n = 14 } = {}) {
  for (let i = 0; i < n; i++) {
    const az = 98 + 164 * i / (n - 1), col = grey && (i < 2 || i > n - 3) ? grey : [c, dark(c, 0.12), pale(c, 0.08)][i % 3];
    f.strand([[az, 62, 0.4], [az, 22, 0.412], [az, end + 14, 0.405], [az, end, 0.385]], [fat * 0.6, fat, fat, fat * 0.3], col, 14);
  }
}
// Solid hair under the crown, so no gap shows between locks.
const crown = (f, c, up) => f.H(ball(0.385, 28, 18), c, 0, up, -0.06, null, [1, 1, 0.92]);
// Hair swept back over the temples, between the fringe and the ears.
function temples(f, c, light) {
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++)
    f.strand([[(62 + i * 5) * s, 36 - i * 9, 0.388], [(78 + i * 4) * s, 34 - i * 8, 0.412], [(100 + i * 2) * s, 26 - i * 8, 0.415]], [0.022, 0.04, 0.03], i % 2 ? light : c, 10);
}
const sideburns = (f, c, low = -8) => { for (const s of [-1, 1]) f.strand([[76 * s, 22, 0.385], [78 * s, 6, 0.385], [77 * s, low, 0.378]], [0.04, 0.036, 0.012], c, 10); };

function micProp(f, hand, vintage = false) {
  const h = f.hands[hand], g = new THREE.Group(); g.position.set(0, -0.03, 0.055); g.rotation.set(0, 0, PI / 2 - 0.2); h.add(g);
  const p = (geo, c, ...r) => f.part(g, geo, c, ...r);
  p(cylinder(0.024, 0.018, 0.24, 14), '#23232a', 0, -0.02, 0);
  if (vintage) {
    p(new THREE.CapsuleGeometry(0.052, 0.07, 6, 16), '#c8ccd2', 0, 0.17, 0);
    for (let i = 0; i < 4; i++) p(ring(0.054, 0.006, 20), '#70757e', 0, 0.13 + i * 0.026, 0, [PI / 2, 0, 0]);
  } else {
    p(ball(0.052, 16, 12), '#b9bec6', 0, 0.14, 0);
    p(ring(0.05, 0.009, 22), '#5d626b', 0, 0.135, 0, [PI / 2, 0, 0]);
    for (const a of [0, PI / 2]) p(ring(0.052, 0.003, 20), '#82878f', 0, 0.14, 0, [0, a, 0]);
  }
}
// A football with real pentagon patches.
function football(f, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0.17, z); f.body.add(g);
  f.part(g, ball(0.17, 28, 20), '#fafafa');
  const t = (1 + Math.sqrt(5)) / 2;
  for (const [a, b] of [[1, t], [1, -t], [-1, t], [-1, -t]]) for (const v of [V(0, a, b), V(a, b, 0), V(b, 0, a)]) {
    const n = v.normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n), e = new THREE.Euler().setFromQuaternion(q);
    f.flat(f.part(g, new THREE.SphereGeometry(0.172, 5, 3, 0, PI * 2, 0, 0.36), '#1b1b1f', 0, 0, 0, [e.x, e.y, e.z]));
  }
}
function printed(w, h, draw, rx = 1, ry = 1) { return texMat(canvasTex(w, h, draw, rx, ry)); }
// A flower facing outwards from the head
function flower(f, az, el, R, size, c, centre = '#f7c948') {
  const g = new THREE.Group(), p = at(az, el, R); g.position.copy(p); g.lookAt(p.clone().multiplyScalar(2)); f.head.add(g);
  for (let ringN = 0; ringN < 2; ringN++) for (let i = 0; i < 7 - ringN; i++) {
    const a = i / (7 - ringN) * PI * 2 + ringN * 0.4, r = size * (ringN ? 0.36 : 0.62);
    f.part(g, ball(size * (ringN ? 0.32 : 0.4), 10, 8), ringN ? pale(c, 0.16) : c, Math.cos(a) * r, Math.sin(a) * r, ringN * size * 0.22, [0, 0, a], [1.15, 0.8, 0.42]);
  }
  f.part(g, ball(size * 0.22, 10, 8), centre, 0, 0, size * 0.34);
}
const earDrops = (f, list, c) => { for (const s of [-1, 1]) for (const [y, r, col] of list) f.H(ball(r, 12, 10), col || c, 0.405 * s, y, 0.03); };

// ---------- 1 Budapest ----------
function houdini() {
  const f = makeFigure({ skin: '#f1c9a5', pose: 'fist', hands: ['fist', 'open'], jaw: 0.02, chin: 0.02, headWide: 0.98 });
  const black = '#22222c', hair = '#2c211c', steel = '#a4abb5';
  f.trousers(black); f.shoes('#15151a', 'slip');
  f.jacket(black, { open: 0.115, low: 0.8, lapel: '#111118', tails: true, hem: 0.56, buttons: '#4a4a58' });
  f.onTorso('#ffffff', -0.05, 0.05, () => 1.18, () => 0.88, 0.024);
  for (let i = 0; i < 3; i++) f.part(f.body, ball(0.011, 8, 6), '#2a2a33', 0, 1.1 - i * 0.075, f.front(0, 1.1 - i * 0.075) + 0.03);
  f.collar('#ffffff', { size: 0.055, spread: 0.7 });
  for (const s of [-1, 1]) f.part(f.body, ball(0.05, 12, 10), '#15151b', 0.05 * s, 1.2, f.front(0.05, 1.18) + 0.05, [0, 0, 0.1 * s], [1.15, 0.75, 0.5]);
  f.part(f.body, ball(0.022, 10, 8), '#15151b', 0, 1.2, f.front(0, 1.18) + 0.055);
  f.sleeves(black, { cuff: '#ffffff' });
  // chain links: alternate rings wound round the body
  const links = (n, y0, y1, turns, start) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = start + t * turns * PI * 2, y = y0 + (y1 - y0) * t, r = f.radius(y) + 0.045;
      f.part(f.body, ring(0.028, 0.0095, 12), i % 2 ? steel : dark(steel, 0.12), Math.sin(a) * r, y, Math.cos(a) * r * 0.94, [i % 2 ? PI / 2 : 0.2, a + PI / 2 * (i % 2), 0], [1.35, 1, 1]);
    }
  };
  links(66, 0.72, 1.1, 1.8, 0.4); links(40, 1.12, 0.86, -1.1, -0.5);
  f.part(f.body, new THREE.BoxGeometry(0.13, 0.11, 0.055), '#c9a43a', 0, 0.84, 0.31);
  f.part(f.body, ring(0.042, 0.013, 18), '#d8dce2', 0, 0.9, 0.31);
  f.flat(f.part(f.body, ball(0.014, 10, 8), '#2a2116', 0, 0.85, 0.337)); f.flat(f.part(f.body, new THREE.BoxGeometry(0.01, 0.03, 0.01), '#2a2116', 0, 0.83, 0.336));
  // an opened handcuff on the raised wrist
  f.part(f.fore[0], ring(0.076, 0.015, 24), '#d8dce2', 0, -0.215, 0, [PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) f.part(f.fore[0], ring(0.02, 0.007, 10), steel, -0.08, -0.24 - i * 0.03, 0, [0, i % 2 * PI / 2, 0]);
  f.face({ iris: '#6f8fa6', brow: hair, browW: 0.026, browArch: 0.012, browTilt: 0.006, nose: { w: 1.05, len: 1.25 }, mouth: 'smile', lid: 0.95, bags: 0.6, lines: 0.6, shadow: '#dba883' });
  f.scalp(hair, { hairline: 1.0, tilt: -0.5, back: 2.0 });
  // centre parting with wavy wings
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const e = 70 - i * 3, col = i > 4 ? '#8d8580' : [hair, pale(hair, 0.12), dark(hair, 0.2)][i % 3];
    f.strand([[2 * s, 48 + i * 7, 0.395], [26 * s, 50 + i * 4, 0.45 - i * 0.003], [52 * s, 34 + i * 6, 0.432], [74 * s + i * 6 * s, 18 + i * 3, 0.418], [88 * s + i * 7 * s, 2 + i, 0.39]], [0.028, 0.06, 0.062, 0.056, 0.02], col);
  }
  backLocks(f, hair, { grey: '#8d8580' }); sideburns(f, '#7d756f');
  return f.finish(0.96);
}

// ---------- 2 Mexico City ----------
function frida() {
  const f = makeFigure({ skin: '#d9a77c', woman: true, pose: 'wave', nails: '#b8323f', headWide: 0.98, jaw: 0.03, bust: 0.03 });
  const hair = '#1a1412', red = '#c9303c', teal = '#1f7f6a';
  f.bareLegs(); f.shoes('#4a2a1a', 'slip');
  const skirt = f.part(f.body, folds([[0.5, 0.1], [0.42, 0.34], [0.33, 0.6], [0.222, 0.86]], 16, 0.05), teal);
  f.double(skirt);
  for (const [y, r, c, t] of [[0.36, 0.437, '#f2c230', 0.013], [0.32, 0.45, '#d8343f', 0.013]]) f.part(f.body, ring(r, t, 64), c, 0, y, 0, [PI / 2, 0, 0]);
  f.double(f.part(f.body, folds([[0.535, 0.05], [0.5, 0.17], [0.475, 0.24]], 28, 0.07, 140), '#fdf6ea'));
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; f.flat(f.part(f.body, ball(0.024, 8, 6), ['#f2c230', '#e85a8a', '#ffffff'][i % 3], Math.sin(a) * 0.4, 0.42, Math.cos(a) * 0.4)); }
  f.torso(red, 0.014, 0.8);
  f.part(f.body, lathe([[0.25, 0.78], [0.218, 0.9]], 32), red, 0, 0, 0, null, [1, 1, 0.9]);
  f.sleeves(red, { short: true, cuff: '#f2c230', loose: 1.15 });
  // embroidered square yoke
  const yoke = printed(128, 96, (c, w, h) => {
    c.fillStyle = '#1c1a22'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#f2c230'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8);
    for (let i = 0; i < 10; i++) {
      const x = 18 + (i % 5) * 23, y = 28 + Math.floor(i / 5) * 40;
      for (let k = 0; k < 6; k++) { c.fillStyle = ['#e63946', '#ff7ab8', '#f4a12f', '#58b368'][i % 4]; c.beginPath(); c.arc(x + Math.cos(k * 1.05) * 6, y + Math.sin(k * 1.05) * 6, 4.5, 0, 7); c.fill(); }
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill();
    }
  });
  f.onTorso(yoke, -0.15, 0.15, () => 1.16, () => 0.93, 0.02);
  // fringed shawl over her arms
  for (const s of [-1, 1]) f.part(f.body, lock([V(0.1 * s, 1.24, -0.12), V(0.25 * s, 1.2, 0.02), V(0.24 * s, 1.0, 0.18), V(0.25 * s, 0.72, 0.3), V(0.24 * s, 0.5, 0.36)], [0.05, 0.055, 0.045, 0.05, 0.055], 24, 8), '#6b4a9e');
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) f.part(f.body, lock([V((0.2 + i * 0.02) * s, 0.5, 0.36), V((0.195 + i * 0.023) * s, 0.4, 0.385)], [0.01, 0.005], 5, 5), '#8d6cc2');
  f.beads(necklace2(f, 0.1), ['#2fa58e', '#e8d9b8', '#2fa58e'], 0.024); f.beads(necklace2(f, 0.04), '#d9a23a', 0.016);
  f.face({ iris: '#3a2418', brow: hair, browW: 0.024, browArch: 0.022, browY: 0.145, unibrow: true, lashes: true, lips: '#b8323f', mouth: 'full', mouthW: 0.1, nose: { w: 1.1, len: 1.1 }, blush: 0.45, lid: 1.05 });
  f.scalp(hair, { hairline: 1.22 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) f.strand([[1 * s, 42 + i * 11, 0.395], [34 * s, 40 + i * 9, 0.425], [66 * s, 22 + i * 10, 0.42], [100 * s + i * 8 * s, 16 + i * 10, 0.4]], [0.022, 0.05, 0.052, 0.04], [hair, '#2b211d', '#0f0b0a'][i % 3]);
  backLocks(f, hair, { end: -24 });
  // braid crown: two twisted ropes over the top
  for (const ph of [0, PI]) f.H(lock(Array.from({ length: 34 }, (_, i) => { const a = -100 + 200 * i / 33, w = i * 0.95 + ph, p = at(a, 0, 0.1); const u = (a + 100) / 200 * PI; return V(-Math.cos(u) * 0.395, 0.1 + Math.sin(u) * 0.33 + Math.sin(w) * 0.022, -0.04 + Math.cos(w) * 0.03); }), [0.04, 0.052, 0.052, 0.052, 0.04], 90, 8), ph ? '#2b211d' : hair);
  const cols = ['#e63946', '#ff7ab8', '#f4a12f', '#e63946', '#fff0f5', '#9b5de5', '#e63946'];
  for (let i = 0; i < 7; i++) { const u = (0.14 + 0.72 * i / 6) * PI, p = V(-Math.cos(u) * 0.39, 0.14 + Math.sin(u) * 0.33, 0.06); flower(f, Math.atan2(p.x, p.z) * RAD, Math.asin(p.y / p.length()) * RAD, p.length(), i % 2 ? 0.09 : 0.115, cols[i]); }
  for (let i = 0; i < 6; i++) { const u = (0.2 + 0.6 * i / 5) * PI; f.H(ball(0.05, 8, 6), '#3f9d5a', -Math.cos(u) * 0.4, 0.13 + Math.sin(u) * 0.32, 0.08, [0, 0, u], [1.5, 0.5, 0.35]); }
  earDrops(f, [[-0.1, 0.02], [-0.145, 0.032], [-0.2, 0.024]], '#e8b63a');
  return f.finish(0.95);
}
const necklace2 = (f, d, w = 0.13) => f.necklace(d, w, 19);

// ---------- 3 Paris ----------
function piaf() {
  const f = makeFigure({ skin: '#f6d9c6', woman: true, pose: 'sing', hands: ['grip', 'open'], nails: '#a8202f', headWide: 1.0, chin: -0.01, bust: 0.03 });
  const black = '#20202a', hair = '#4a2a1c';
  f.bareLegs('#c9a48e'); f.shoes('#15151a', 'heel');
  f.torso(black, 0.014, 0.72);
  f.double(f.part(f.body, folds([[0.36, 0.3], [0.33, 0.5], [0.27, 0.72], [0.214, 0.89]], 12, 0.06), black));
  f.part(f.body, ring(0.213, 0.018, 40), '#101016', 0, 0.89, 0, [PI / 2, 0, 0], [1, 0.9, 1]);
  f.onTorso(f.skin, -0.075, 0.075, () => 1.2, (x) => 1.09 + Math.abs(x) * 1.3, 0.02, 14, 8);
  for (let i = 0; i < 5; i++) f.part(f.body, ball(0.012, 8, 6), '#3d3d4a', 0, 1.05 - i * 0.045, f.front(0, 1.05 - i * 0.045) + 0.02);
  for (const s of [-1, 1]) f.cord([[0.11 * s, 0.94], [0.15 * s, 1.05], [0.14 * s, 1.14]], [0.006, 0.006], '#3a3a48', 0.016);
  f.sleeves(black, { cuff: '#101016' });
  f.beads(necklace2(f, 0.1, 0.1), '#e2b23c', 0.0075);
  f.part(f.body, new THREE.BoxGeometry(0.014, 0.075, 0.012), '#e2b23c', 0, 1.085, f.front(0, 1.085) + 0.03); f.part(f.body, new THREE.BoxGeometry(0.048, 0.014, 0.012), '#e2b23c', 0, 1.1, f.front(0, 1.1) + 0.03);
  micProp(f, 0, true);
  f.face({ iris: '#5b7a8c', eye: 1.08, brow: '#3a2016', browW: 0.0095, browArch: 0.055, browY: 0.165, browTilt: -0.012, lashes: true, lips: '#c22b3a', mouth: 'full', mouthW: 0.085, nose: { w: 0.9, len: 0.95 }, lid: 1.12, shadow: '#c99a90', blush: 0.4 });
  f.scalp(hair, { hairline: 1.02, tilt: -0.5 });
  for (const [a, e, i] of spread(120, (a, e) => (a > 58 ? e > -22 : e > 46))) f.curl(a, e, 0.405 + 0.02 * jig(i), 0.066 + 0.02 * jig(i, 2), [hair, pale(hair, 0.12), dark(hair, 0.2), '#6a3d27'][i % 4], 1.3);
  for (const [a, e] of [[-20, 42], [4, 46], [28, 43], [-44, 36], [50, 36]]) f.curl(a, e, 0.4, 0.06, '#6a3d27', 1.2);
  earDrops(f, [[-0.1, 0.022]], '#fdf8ee');
  return f.finish(0.88);
}

// ---------- 4 London ----------
function freddie() {
  const f = makeFigure({ skin: '#d6a57f', pose: 'champion', hands: ['grip', 'fist'], jaw: 0.07, chin: 0.02, trim: '#1f1f26', wide: 0.31 });
  const yellow = '#f7cf22', white = '#f8f8f5', hair = '#16130f';
  f.trousers(white, { crease: false }); f.shoes('#fbfbf8', 'trainer', '#e2e2de');
  f.eachLeg((p, s) => {
    for (const [dx, c] of [[-0.02, '#d8343f'], [0.02, '#e2b23c']]) f.flat(p(lock([V(0.122 * s, -0.04, dx), V(0.103 * s, -0.28, dx), V(0.094 * s, -0.54, dx)], [0.014, 0.014, 0.014], 12, 6), c));
  });
  f.part(f.body, ring(0.252, 0.022, 40), '#d8343f', 0, 0.7, 0, [PI / 2, 0, 0], [1, 0.86, 1.3]);
  f.jacket(yellow, { shirt: '#ffffff', open: 0.12, low: 0.74, lapel: '#f2c20c', hem: 0.66, flare: -0.02 });
  // the military straps and gold buckles
  for (let i = 0; i < 4; i++) {
    const y = 1.1 - i * 0.095;
    for (const s of [-1, 1]) {
      const x0 = 0.075 - i * 0.012;
      f.cord([[x0 * s, y - 0.012], [(x0 + 0.06) * s, y], [(x0 + 0.13) * s, y + 0.012]], [0.015, 0.015, 0.012], '#fffdf2', 0.036);
      f.part(f.body, new THREE.TorusGeometry(0.023, 0.007, 6, 4), '#e2a81f', (x0 + 0.05) * s, y - 0.003, f.front(x0 + 0.05, y) + 0.052, [0, 0.35 * s, PI / 4]);
    }
  }
  f.cord([[0, 1.0], [0, 0.78]], [0.005, 0.005], '#d8d8d2', 0.022);
  f.sleeves(yellow, { cuff: '#fffdf2', loose: 1.08 });
  f.arms.forEach((a, i) => { const s = i ? 1 : -1; for (const d of [-0.025, 0.025]) f.flat(f.part(a, lock([V(0.1 * s, -0.02, d), V(0.097 * s, -0.14, d), V(0.092 * s, -0.27, d)], [0.009, 0.009, 0.009], 10, 5), '#fffdf2')); });
  // half mic stand
  const h = f.hands[0], g = new THREE.Group(); g.position.set(0, -0.03, 0.05); g.rotation.z = PI / 2 - 0.5; h.add(g);
  f.part(g, cylinder(0.014, 0.014, 0.75, 12), '#c8ccd2', 0, -0.08, 0); f.part(g, cylinder(0.024, 0.02, 0.2, 12), '#23232a', 0, 0.34, 0); f.part(g, ball(0.05, 14, 10), '#b9bec6', 0, 0.46, 0); f.part(g, ring(0.049, 0.008, 20), '#5d626b', 0, 0.455, 0, [PI / 2, 0, 0]);
  f.face({ iris: '#2e1c12', brow: hair, browW: 0.027, browArch: 0.018, mouth: 'grin', mouthW: 0.115, mouthY: -0.165, nose: { w: 1.12, len: 1.3 }, lines: 0.7, lid: 0.98, shadow: '#bd8660', blush: 0.2 });
  f.moustache(hair, { w: 0.14, fat: 0.042, droop: 0.028, y: -0.112, bush: 1 });
  f.scalp(hair, { hairline: 1.02, tilt: -0.52, back: 2.0 });
  crown(f, hair, 0.03); combedBack(f, hair, { lift: 0.035, hairline: 45, fat: 0.056, wave: 8 }); temples(f, hair, '#241e19'); sideburns(f, hair, -14);
  return f.finish(0.99);
}

// ---------- 5 New York ----------
function sinatra() {
  const f = makeFigure({ skin: '#f1cfb0', pose: 'wave', jaw: -0.05, chin: 0.035, headWide: 0.96, chinDimple: true });
  const navy = '#2b3350', felt = '#565b6b', hair = '#5b4636';
  f.trousers(navy); f.shoes('#17171c', 'shoe');
  f.jacket(navy, { open: 0.1, low: 0.84, lapel: '#232a44', buttons: '#14182a', pocket: '#f08a3c' });
  f.collar('#ffffff'); f.tie('#e86a1e', { low: 0.85, loose: 0.02 });
  f.sleeves(navy, { cuff: '#ffffff' });
  f.part(f.hands[0], ring(0.024, 0.006, 14), '#e2b23c', 0.056, -0.075, 0, [PI / 2, 0, 0]);
  f.face({ iris: '#3f9bf0', eye: 1.06, brow: '#4a382b', browW: 0.018, browArch: 0.02, mouth: 'grin', mouthW: 0.115, lines: 0.8, nose: { w: 0.95, len: 1.15 }, lid: 0.95, dimples: true });
  f.scalp(hair, { hairline: 0.95, tilt: -0.45, back: 2.0 }); backLocks(f, hair, { end: -30, fat: 0.042 }); sideburns(f, hair, -2);
  for (let i = 0; i < 7; i++) f.strand([[-44 + i * 14, 34, 0.385], [-40 + i * 14, 44, 0.4], [-34 + i * 14, 54, 0.4]], [0.02, 0.04, 0.03], i % 2 ? hair : pale(hair, 0.12), 8);
  // fedora: dipped brim, pinched crown, ribbon with a bow
  const hat = new THREE.Group(); hat.position.set(0, 0.235, -0.015); hat.rotation.set(-0.14, 0, -0.1); f.head.add(hat);
  const brim = lathe([[0.3, 0], [0.42, -0.008], [0.53, 0.006], [0.575, 0.028], [0.57, 0.04], [0.42, 0.016], [0.3, 0.03]], 56), p = brim.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 0.32) p.setY(i, p.getY(i) + (r - 0.32) * (0.6 * (x / r) ** 2 - 0.28 * Math.max(0, z / r))); }
  brim.computeVertexNormals(); f.double(f.part(hat, brim, felt, 0, 0, 0, null, [0.98, 1, 1.02]));
  const crown = lathe([[0.395, -0.02], [0.392, 0.08], [0.37, 0.18], [0.325, 0.255], [0.24, 0.285], [0.1, 0.27], [0.001, 0.25]], 48), q = crown.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), t = THREE.MathUtils.smoothstep(y, 0.08, 0.27), fr = THREE.MathUtils.smoothstep(z, 0, 0.34); q.setX(i, x * (1 - 0.34 * t * fr)); q.setY(i, y - 0.06 * Math.exp(-((x / 0.07) ** 2)) * t + 0.02 * fr * t); }
  crown.computeVertexNormals(); f.part(hat, crown, felt);
  f.part(hat, cylinder(0.396, 0.4, 0.07, 48), '#1d2030', 0, 0.045, 0);
  f.part(hat, ball(0.04, 10, 8), '#1d2030', 0.39, 0.05, 0.05, null, [0.4, 1, 1.5]);
  return f.finish(0.97);
}

// ---------- 6 Rome ----------
function loren() {
  const f = makeFigure({ skin: '#e3b088', woman: true, pose: 'hip', nails: '#c22b3a', jaw: 0.05, chin: 0.01, bust: 0.06 });
  const gown = '#e8762e', hair = '#3a2016';
  f.bareLegs(); f.shoes('#b5521e', 'heel');
  f.torso(f.skin, 0.004, 1.0);
  f.torso(gown, 0.015, 0.62, 1.06);
  f.double(f.part(f.body, folds([[0.46, 0.05], [0.36, 0.2], [0.285, 0.42], [0.272, 0.66], [0.212, 0.89]], 14, 0.07), gown));
  f.onTorso(gown, -0.2, 0.2, (x) => 1.07 + 0.05 * Math.exp(-(((Math.abs(x) - 0.11) / 0.06) ** 2)), () => 1.0, 0.016, 26, 6);
  for (const s of [-1, 1]) { f.part(f.body, lock([V(0.13 * s, 1.1, f.front(0.13, 1.1) + 0.01), V(0.17 * s, 1.2, 0.09), V(0.16 * s, 1.22, -0.06), V(0.14 * s, 1.1, -0.17)], [0.03, 0.02, 0.02, 0.02], 18, 7), gown); }
  for (let i = 0; i < 4; i++) f.cord([[-0.18, 0.86 + i * 0.04], [0, 0.83 + i * 0.045], [0.17, 0.89 + i * 0.045]], [0.004, 0.009, 0.004], i % 2 ? dark(gown, 0.14) : pale(gown, 0.15), 0.016);
  f.part(f.body, ring(0.218, 0.02, 40), '#e2b23c', 0, 0.885, 0, [PI / 2, 0, 0], [1, 0.9, 1]);
  f.part(f.body, ball(0.036, 14, 10), '#2fa58e', 0.05, 0.885, 0.215, null, [1, 1, 0.5]);
  f.beads(necklace2(f, 0.075, 0.11), '#f7efe0', 0.017); f.beads([V(0, 1.125, f.front(0, 1.125) + 0.03)], '#2fa58e', 0.03);
  for (const i of [0, 1]) f.part(f.fore[i], ring(0.056, 0.014, 22), '#e2b23c', 0, -0.2, 0, [PI / 2, 0, 0]);
  f.face({ iris: '#7a6a3a', eye: 1.12, eyeX: 0.14, brow: '#2c1810', browW: 0.017, browArch: 0.035, browTilt: 0.012, browY: 0.16, lashes: true, liner: 'wing', lips: '#c23a3f', mouth: 'full', mouthW: 0.13, nose: { w: 1.0, len: 1.25 }, shadow: '#b98a72', lid: 1.08, blush: 0.5 });
  f.scalp(hair, { hairline: 1.16, tilt: -0.46 });
  // big swept bouffant
  f.H(ball(0.4, 28, 18), hair, 0, 0.09, -0.07, null, [1.04, 0.94, 0.95]);
  for (let i = 0; i < 15; i++) {
    const az = -84 + i * 12;
    f.strand([[az * 0.85, 38 - 14 * (Math.abs(az) / 84) ** 2, 0.39], [az, 52 - 12 * (Math.abs(az) / 84) ** 2, 0.465], [az * 1.2, 70 - 12 * (Math.abs(az) / 84) ** 2, 0.49], [az * 1.6, 82, 0.485], [az + 180, 66, 0.48]], [0.035, 0.06, 0.068, 0.068, 0.06], [hair, '#5a3320', dark(hair, 0.2), '#6f4128'][i % 4], 22);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const az = 66 + i * 17;
    f.strand([[az * s, 52, 0.43], [(az + 6) * s, 18, 0.46], [(az + 4) * s, -18, 0.465], [(az + 10) * s, -42, 0.51], [(az - 6) * s, -52, 0.52]], [0.05, 0.08, 0.08, 0.07, 0.016], [hair, '#5a3320', dark(hair, 0.18), '#6f4128'][i % 4], 20);
  }
  f.strand([[-24, 42, 0.4], [10, 46, 0.44], [46, 34, 0.45], [64, 8, 0.45], [60, -10, 0.46]], [0.03, 0.055, 0.06, 0.05, 0.015], '#6f4128', 20);
  earDrops(f, [[-0.1, 0.022, '#e2b23c'], [-0.16, 0.036, '#2fa58e'], [-0.215, 0.02, '#e2b23c']]);
  return f.finish(1.0);
}

// ---------- 7 Barcelona ----------
function shirtPrint(draw) { return printed(256, 256, draw); }
function messi() {
  const f = makeFigure({ skin: '#eec6a2', pose: 'wave', jaw: 0.03, chin: 0.0 });
  const hair = '#4a2e1c', sky = '#79bfec';
  const stripes = printed(256, 32, (c, w, h) => { c.fillStyle = '#fdfdfd'; c.fillRect(0, 0, w, h); c.fillStyle = sky; for (let i = 0; i < 8; i++) c.fillRect(i * 32 + 8, 0, 17, h); }, 1.5, 1);
  f.bareLegs(f.skin, { calf: 0.088 }); f.shoes('#f2c230', 'boot', '#2b2b33');
  kit(f, { shirt: stripes, shorts: '#1d2233', socks: '#fdfdfd', band: sky, trim: '#20345e', collarC: '#20345e', number: '#20345e' });
  f.sleeves(sky, { short: true, cuff: '#20345e', loose: 1.1 });
  // sleeve tattoo: a few soft shapes on his right forearm
  for (let i = 0; i < 6; i++) f.flat(f.part(f.fore[0], ball(0.02, 8, 6), '#8f7f86', Math.sin(i * 1.9) * 0.05, -0.04 - i * 0.03, Math.cos(i * 1.9) * 0.05, null, [1, 0.7, 1]));
  football(f, 0.36, 0.28);
  f.face({ iris: '#4a3220', brow: '#3d2616', browW: 0.022, browArch: 0.012, mouth: 'grin', mouthW: 0.1, mouthY: -0.145, nose: { w: 1.02, len: 1.2 }, lines: 0.4 });
  f.beard('#6b4128', { thick: 0.012, drop: 0.012, cheek: -0.13, tufts: 22, light: '#8a5734' }); f.moustache('#6b4128', { w: 0.1, fat: 0.02, droop: 0.04, y: -0.108 });
  f.scalp(dark(hair, 0.1), { hairline: 0.95, tilt: -0.42, back: 1.95 });
  // short sides, longer top swept to one side
  for (let i = 0; i < 12; i++) {
    const az = -54 + i * 9.5;
    f.strand([[az, 37 + 2 * jig(i) - 12 * (Math.abs(az) / 55) ** 3, 0.385], [az + 10, 52, 0.435], [az * 0.8 + 18, 72, 0.445], [az * 0.3 + 40, 84, 0.42]], [0.026, 0.05, 0.05, 0.03], [hair, pale(hair, 0.13), dark(hair, 0.15)][i % 3]);
  }
  crown(f, hair, 0.04); backLocks(f, hair, { end: -24, fat: 0.034 }); temples(f, hair, '#5a3622'); sideburns(f, '#5a3622', -18);
  return f.finish(0.94);
}
// Football shirt, shorts and socks over bare legs.
function kit(f, { shirt, shorts, socks, band, trim, collarC, number }) {
  const body = f.torso(shirt, 0.02, 0.62);
  f.part(f.body, lathe([[0.285, 0.58], [0.28, 0.66], [0.272, 0.78]], 40), shirt.isMaterial ? shirt : shirt, 0, 0, 0, null, [1, 1, f.deep]);
  f.part(f.body, ring(0.285, 0.008, 44), trim, 0, 0.582, 0, [PI / 2, 0, 0], [1, f.deep, 1]);
  f.part(f.body, lathe([[0.001, 0.5], [0.2, 0.5], [0.272, 0.6]], 30), shorts, 0, 0, 0, null, [1, 1, f.deep]);
  f.eachLeg((p, s) => {
    p(lathe([[0.138, -0.25], [0.134, -0.12], [0.132, 0.03]], 24), shorts);
    f.double(p(lathe([[0.12, -0.25], [0.138, -0.25]], 24), shorts));
    f.flat(p(lock([V(0.134 * s, -0.02, 0), V(0.137 * s, -0.24, 0)], [0.012, 0.012], 6, 6), trim));
    p(lathe([[0.064, -0.56], [0.07, -0.5], [0.094, -0.38], [0.084, -0.29]], 22), socks);
    p(ring(0.085, 0.013, 24), band, 0, -0.3, 0, [PI / 2, 0, 0]);
  });
  f.part(f.body, lock([V(0, 1.15, f.front(0, 1.15) + 0.018), V(0.085, 1.22, 0.11), V(0.1, 1.265, -0.01), V(0, 1.28, -0.1), V(-0.1, 1.265, -0.01), V(-0.085, 1.22, 0.11), V(0, 1.15, f.front(0, 1.15) + 0.018)], [0.018, 0.02, 0.022, 0.024, 0.022, 0.02, 0.018], 36, 8), collarC);
  f.onTorso(f.skin, -0.06, 0.06, () => 1.215, (x) => 1.155 + Math.abs(x) * 0.95, 0.02, 12, 6);
  const num = printed(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = number; c.font = "800 60px 'Baloo 2', 'Trebuchet MS', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('10', w / 2, h / 2 + 4); });
  num.transparent = true; num.alphaTest = 0.4;
  f.onTorso(num, -0.09, 0.09, () => 1.03, () => 0.84, 0.026);
  return body;
}

// ---------- 8 Tokyo ----------
function miyazaki() {
  const f = makeFigure({ skin: '#f0cfae', pose: 'wave', hands: ['open', 'grip'], jaw: 0.04, headWide: 1.02 });
  const white = '#f1f0ec', grey = '#c9c8c4';
  f.trousers('#5a5a62'); f.shoes('#4a3626', 'shoe');
  f.torso('#cfe0e6', 0.012); f.collar('#dcebf0', { spread: 0.55 });
  f.sleeves('#cfe0e6', { cuff: '#b7ccd4', loose: 1.04 });
  // canvas apron with straps, pocket, pencils and paint marks
  const apron = '#8f9a86';
  f.onTorso(apron, -0.17, 0.17, () => 1.06, () => 0.64, 0.03, 18, 14);
  f.double(f.part(f.body, new THREE.CylinderGeometry(0.285, 0.31, 0.4, 30, 4, true, -1.0, 2.0), apron, 0, 0.46, 0, null, [1, 1, 0.92]));
  for (const s of [-1, 1]) f.part(f.body, lock([V(0.15 * s, 1.05, f.front(0.15, 1.05) + 0.03), V(0.17 * s, 1.19, 0.13), V(0.15 * s, 1.25, -0.02), V(0.05 * s, 1.1, -0.22)], [0.022, 0.022, 0.022, 0.022], 20, 7), dark(apron, 0.15));
  f.onTorso(dark(apron, 0.1), -0.1, 0.1, () => 0.83, () => 0.7, 0.04, 12, 5);
  for (const [x, c] of [[-0.06, '#f4c430'], [-0.03, '#e2574c'], [0.02, '#4a90d9']]) { f.part(f.body, cylinder(0.01, 0.01, 0.14, 8), c, x, 0.86, f.front(x, 0.86) + 0.045, [0.08, 0, x]); f.part(f.body, new THREE.ConeGeometry(0.01, 0.03, 8), '#f2dcb8', x, 0.945, f.front(x, 0.9) + 0.04); }
  for (const [x, y, c] of [[0.11, 0.95, '#5fb3d9'], [-0.12, 0.92, '#79b865'], [0.07, 1.0, '#e8a0a8']]) f.flat(f.part(f.body, ball(0.018, 8, 6), c, x, y, f.front(x, y) + 0.033, null, [1.3, 0.9, 0.3]));
  // pencil in his other hand
  f.part(f.hands[1], cylinder(0.011, 0.011, 0.22, 8), '#f4c430', 0, -0.03, 0.06, [0.3, 0, 1.2]);
  f.face({ iris: '#2a1c14', eye: 0.92, brow: '#d9d8d4', browW: 0.034, browArch: 0.016, browY: 0.165, mouth: 'smile', mouthW: 0.085, mouthY: -0.165, nose: { w: 1.25, len: 1.05 }, lines: 0.6, bags: 0.9, lid: 1.15, blush: 0.4 });
  f.beard(white, { thick: 0.035, drop: 0.05, cheek: -0.1, tufts: 34, light: '#ffffff' }); f.moustache(white, { w: 0.13, fat: 0.036, droop: 0.04, y: -0.108, bush: 1 });
  f.glasses('#1d1b1e', { r: 0.1, t: 0.018, square: 0.88 });
  f.scalp(grey, { hairline: 1.0, tilt: -0.45, back: 2.0 });
  for (let i = 0; i < 14; i++) { const az = -72 + i * 11; f.strand([[az * 0.4 - 30, 72, 0.41], [az * 0.8 - 10, 62, 0.455], [az, 46, 0.448], [az + 8, 34 + 8 * jig(i) - 24 * (Math.abs(az) / 72) ** 3, 0.395]], [0.04, 0.062, 0.058, 0.014], [white, grey, '#ffffff', '#dad9d5'][i % 4]); }
  backLocks(f, grey, { end: -30, fat: 0.055 }); temples(f, grey, white); sideburns(f, white, -16);
  return f.finish(0.94);
}

// ---------- 9 Amsterdam ----------
function vanGogh() {
  const f = makeFigure({ skin: '#efc6a4', pose: 'paint', hands: ['grip', 'grip'], jaw: -0.08, chin: 0.02, headWide: 0.95 });
  const ginger = '#c8692a', blue = '#3564ad';
  f.trousers('#7a6a4a'); f.shoes('#4a3222', 'shoe');
  f.jacket(blue, { shirt: '#eee5cc', open: 0.07, low: 0.96, lapel: '#2b5494', hem: 0.46, flare: 0.04, buttons: '#e8c766' });
  for (let i = 0; i < 4; i++) f.part(f.body, ball(0.017, 10, 8), '#e8c766', 0.004, 0.9 - i * 0.085, f.front(0, 0.9 - i * 0.085) + 0.022, null, [1, 1, 0.5]);
  for (const s of [-1, 1]) f.onTorso('#2b5494', s < 0 ? -0.2 : 0.09, s < 0 ? -0.09 : 0.2, () => 0.75, () => 0.64, 0.022, 8, 5);
  f.sleeves(blue, { cuff: '#eee5cc', loose: 1.08 });
  f.part(f.body, lock([V(-0.07, 1.2, 0.15), V(0.0, 1.17, 0.2), V(0.07, 1.2, 0.15)], [0.02, 0.028, 0.02], 10, 8), '#d8c08a');
  // brush, and a loaded palette
  const g = new THREE.Group(); g.position.set(0, -0.03, 0.055); g.rotation.z = PI / 2 - 0.3; f.hands[0].add(g);
  f.part(g, cylinder(0.011, 0.008, 0.36, 10), '#8a5a2a', 0, 0.06, 0); f.part(g, cylinder(0.014, 0.012, 0.05, 10), '#c8ccd2', 0, 0.25, 0); f.part(g, ball(0.022, 10, 8), '#f4c430', 0, 0.3, 0, null, [0.8, 1.9, 0.8]);
  const pal = new THREE.Group(); pal.position.set(0.02, -0.06, 0.07); pal.rotation.set(2.35, 0.1, 0.2); f.hands[1].add(pal);
  f.part(pal, cylinder(0.2, 0.2, 0.018, 34), '#c99a5c', 0, 0, 0, null, [1.1, 1, 0.82]); f.flat(f.part(pal, cylinder(0.03, 0.03, 0.02, 16), '#7a5a30', 0.12, 0.001, 0.06));
  ['#f4c430', '#e8762e', '#2a6df4', '#3fbf5f', '#ffffff', '#1f3d8a', '#d8343f'].forEach((c, i) => { const a = 0.9 + i * 0.68; f.part(pal, ball(0.03, 10, 8), c, Math.cos(a) * 0.145, 0.014, Math.sin(a) * 0.11, null, [1.1, 0.5, 0.9]); });
  f.face({ iris: '#4f8a86', brow: '#a8521d', browW: 0.026, browArch: 0.008, browTilt: 0.006, mouth: 'smile', mouthW: 0.085, mouthY: -0.17, nose: { w: 0.95, len: 1.4, bridge: 1.2 }, bags: 0.8, lid: 1.0, lines: 0.4 });
  f.beard(ginger, { thick: 0.03, drop: 0.05, cheek: -0.07, tufts: 40, light: '#e28a42' }); f.moustache('#b85a20', { w: 0.125, fat: 0.036, droop: 0.05, y: -0.11, bush: 1 });
  f.scalp(ginger, { hairline: 0.95, tilt: -0.42, back: 2.1 }); backLocks(f, ginger, { end: -40, fat: 0.056 }); sideburns(f, ginger, -20);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.strand([[(58 + i * 12) * s, 34, 0.395], [(62 + i * 12) * s, 16, 0.42], [(58 + i * 14) * s, -2, 0.42]], [0.03, 0.04, 0.008], i % 2 ? '#e28a42' : ginger, 10);
  // straw hat with a woven texture
  const weave = printed(128, 64, (c, w, h) => { c.fillStyle = '#e9c964'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { c.fillStyle = (x + y) % 2 ? '#d9b24c' : '#f3da85'; c.fillRect(x * 8 + 1, y * 8 + 1, 6, 6); } }, 8, 2);
  const hat = new THREE.Group(); hat.position.set(0, 0.235, -0.02); hat.rotation.x = -0.16; f.head.add(hat);
  const brim = lathe([[0.3, 0.0], [0.45, -0.02], [0.6, 0.0], [0.63, 0.02], [0.6, 0.026], [0.45, 0.008], [0.3, 0.03]], 60), p = brim.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 0.34) p.setY(i, p.getY(i) + (r - 0.34) * 0.18 * Math.sin(Math.atan2(x, z) * 5)); }
  brim.computeVertexNormals(); f.double(f.part(hat, brim, weave.clone()));
  f.part(hat, lathe([[0.4, -0.02], [0.39, 0.1], [0.35, 0.2], [0.26, 0.245], [0.001, 0.26]], 44), weave);
  f.part(hat, cylinder(0.398, 0.404, 0.055, 44), '#274a8f', 0, 0.045, 0);
  // sunflower on the ribbon
  const sun = new THREE.Group(); sun.position.set(0.22, 0.06, 0.36); sun.rotation.y = 0.5; hat.add(sun);
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; f.part(sun, ball(0.04, 8, 6), i % 2 ? '#f7b718' : '#ffd23e', Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0, [0, 0, a], [1.2, 0.5, 0.35]); }
  f.part(sun, ball(0.045, 14, 10), '#5a3417', 0, 0, 0.012, null, [1, 1, 0.5]);
  return f.finish(0.95);
}

// ---------- 10 Los Angeles ----------
function marilyn() {
  const f = makeFigure({ skin: '#f6d8c4', woman: true, pose: 'glam', nails: '#d0243a', jaw: 0.02, bust: 0.06 });
  const white = '#fdfcf7', hair = '#f3e2ae';
  f.bareLegs(); f.shoes('#fbfbf6', 'heel');
  f.torso(f.skin, 0.004, 0.9);
  f.torso(white, 0.013, 0.62, 0.96);
  // pleated skirt with a little lift
  f.double(f.part(f.body, folds([[0.54, 0.3], [0.47, 0.42], [0.36, 0.64], [0.208, 0.89]], 24, 0.075, 144), white));
  f.part(f.body, lathe([[0.212, 0.84], [0.208, 0.9], [0.218, 0.95]], 40), '#f1efe6', 0, 0, 0, null, [1, 1, 0.9]);
  for (let i = 0; i < 4; i++) f.part(f.body, ring(0.213, 0.004, 40), '#dcd8cb', 0, 0.85 + i * 0.027, 0, [PI / 2, 0, 0], [1, 0.9, 1]);
  // halter: two gathered panels meeting behind her neck
  for (const s of [-1, 1]) {
    f.onTorso(white, s < 0 ? -0.19 : 0.012, s < 0 ? -0.012 : 0.19, (x) => 0.95 + 0.13 * Math.sin(Math.min(1, (0.2 - Math.abs(Math.abs(x) - 0.1) * 1.2) / 0.2) * PI / 2), () => 0.92, 0.014, 18, 10);
    for (let i = 0; i < 4; i++) f.part(f.body, lock([V((0.04 + i * 0.033) * s, 0.94, f.front(0.04 + i * 0.033, 0.94) + 0.016), V((0.07 + i * 0.022) * s, 1.06, f.front(0.07 + i * 0.022, 1.06) + 0.016), V((0.095 + i * 0.008) * s, 1.15, f.front(0.1, 1.15) + 0.014), V(0.1 * s, 1.24, 0.03), V(0.04 * s, 1.28, -0.09)], [0.012, 0.016, 0.013, 0.012, 0.012], 26, 7), i % 2 ? '#f1efe6' : white);
  }
  f.face({ iris: '#5f93b8', eye: 1.04, brow: '#7a5636', browW: 0.014, browArch: 0.042, browTilt: 0.004, browY: 0.162, lashes: true, liner: 'wing', lips: '#d0243a', mouth: 'grin', mouthW: 0.115, mouthY: -0.14, nose: { w: 0.88, len: 0.9, up: 0.004 }, lid: 1.2, shadow: '#ecc2b6', blush: 0.5 });
  f.F(ball(0.011, 10, 8), '#3a2016', 0.165, -0.125, 0.322);
  f.scalp(hair, { hairline: 1.1, tilt: -0.46 });
  // platinum waves: rolled curls round the face, smooth crown swept to the side
  for (let i = 0; i < 9; i++) { const az = -48 + i * 12; f.strand([[az * 0.4 - 20, 62, 0.4], [az * 0.8, 54, 0.46], [az + 14, 44 - Math.abs(az) * 0.1, 0.455], [az + 24, 40 - Math.abs(az) * 0.2, 0.43], [az + 14, 37 - Math.abs(az) * 0.2, 0.41]], [0.04, 0.068, 0.064, 0.05, 0.02], [hair, '#fff3cd', '#e3cb8c'][i % 3]); }
  for (const [a, e, i] of spread(95, (a, e) => (a > 60 ? e > -34 && e < 62 : e > 58))) f.curl(a, e, 0.43 + 0.02 * jig(i), 0.085 + 0.02 * jig(i, 2), [hair, '#fff3cd', '#e3cb8c', hair][i % 4], 1.15, 0.5);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.curl((72 + i * 4) * s, 34 - i * 18, 0.43, 0.085, i % 2 ? '#fff3cd' : hair, 1.3, 0.5);
  earDrops(f, [[-0.11, 0.024], [-0.16, 0.018], [-0.2, 0.026]], '#eaf6ff');
  return f.finish(0.97);
}

// ---------- 11 Rio ----------
function pele() {
  const f = makeFigure({ skin: '#6f4731', pose: 'champion', hands: ['open', 'fist'], jaw: 0.04 });
  const hair = '#17120f';
  f.bareLegs(f.skin, { calf: 0.09 }); f.shoes('#17171a', 'boot', '#3a3a40');
  kit(f, { shirt: mat('#f8d51c'), shorts: '#2a55b8', socks: '#fdfdfd', band: '#1f9a49', trim: '#1f9a49', collarC: '#1f9a49', number: '#1f9a49' });
  f.sleeves('#f8d51c', { short: true, cuff: '#1f9a49', loose: 1.1 });
  football(f, 0.36, 0.28);
  f.face({ iris: '#2a160c', brow: hair, browW: 0.02, browArch: 0.02, mouth: 'grin', mouthW: 0.13, mouthY: -0.145, lips: '#7d4238', nose: { w: 1.35, len: 1.05 }, lines: 0.5, shadow: '#5e3a28', blush: 0.2 });
  f.scalp(hair, { hairline: 1.05, tilt: -0.5, back: 1.95, R: 0.415 });
  for (const [a, e, i] of spread(230, (a, e) => (a > 66 ? e > -20 : e > 40 - a * 0.1))) f.H(ball(0.04 + 0.008 * jig(i), 7, 6), i % 3 ? hair : '#2b221d', ...at(a, e, 0.425 + 0.012 * Math.max(0, e / 90)).toArray());
  sideburns(f, hair, -8);
  return f.finish(0.96);
}

// ---------- 12 Giza ----------
function cleopatra() {
  const f = makeFigure({ skin: '#c99468', woman: true, pose: 'royal', nails: '#e0b23a', jaw: -0.02, bust: 0.045 });
  const gold = '#e6b83a', linen = '#fbf5e4', blue = '#2453a6', aqua = '#2bb0a3', hair = '#14110f';
  f.bareLegs(); f.shoes(gold, 'sandal');
  f.torso(f.skin, 0.004, 1.1); f.torso(linen, 0.013, 0.62, 1.14);
  f.double(f.part(f.body, folds([[0.4, 0.06], [0.33, 0.3], [0.285, 0.6], [0.212, 0.89]], 30, 0.045, 160), linen));
  // belt and hanging sash
  f.part(f.body, lathe([[0.244, 0.835], [0.232, 0.915]], 40), gold);
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; f.flat(f.part(f.body, ball(0.015, 8, 6), i % 2 ? blue : '#c8343f', Math.sin(a) * 0.24, 0.875, Math.cos(a) * 0.24)); }
  const sash = printed(64, 192, (c, w, h) => { c.fillStyle = '#e6b83a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = ['#2453a6', '#c8343f', '#2bb0a3'][i % 3]; c.fillRect(8, i * 24 + 5, w - 16, 13); } });
  f.double(f.part(f.body, new THREE.CylinderGeometry(0.244, 0.39, 0.68, 16, 6, true, -0.26, 0.52), sash, 0, 0.5, 0.012, null, [1, 1, 1]));
  // broad collar: rows of beads
  const rows = [['#e6b83a', 0.0], [blue, 0.032], [aqua, 0.062], ['#c8343f', 0.09], [gold, 0.118]];
  rows.forEach(([c, d], i) => { for (let n = 0; n < 34; n++) { const a = n / 34 * PI * 2, y = 1.225 - d * 0.95, r = f.radius(y) + 0.022 + d * 0.1, z = Math.cos(a); f.flat(f.part(f.body, ball(0.02 + i * 0.001, 8, 6), c, Math.sin(a) * r, y - (z > 0 ? 0.025 * z * (i / 3) : 0), z * r * 0.9 + (z > 0 ? 0.02 * z : 0), null, [1, 0.85, 0.8])); } });
  f.arms.forEach((a, i) => { f.part(a, cylinder(0.069, 0.067, 0.06, 22), gold, 0, -0.17, 0); f.part(a, ring(0.068, 0.009, 22), blue, 0, -0.17, 0, [PI / 2, 0, 0]); f.part(f.fore[i], cylinder(0.06, 0.055, 0.08, 22), gold, 0, -0.18, 0); f.part(f.fore[i], ring(0.059, 0.009, 22), aqua, 0, -0.18, 0, [PI / 2, 0, 0]); });
  f.face({ iris: '#3a2a16', eye: 1.08, brow: hair, browW: 0.017, browArch: 0.026, browTilt: 0.008, lashes: true, liner: 'long', lips: '#a82f3c', mouth: 'full', mouthW: 0.1, nose: { w: 0.95, len: 1.35, bridge: 1.2 }, shadow: '#2f8f96', lid: 1.1, blush: 0.35 });
  f.scalp(hair, { hairline: 1.2, tilt: -0.3, back: 2.2 });
  // straight bob in fine locks with gold bead tips, and a blunt fringe
  for (let i = 0; i < 33; i++) {
    const az = 50 + 260 * i / 32;
    f.strand([[az * 0.97 + 5, 76, 0.4], [az, 34, 0.432], [az, 0, 0.452], [az, -30, 0.52], [az, -46, 0.625]], [0.026, 0.046, 0.05, 0.052, 0.048], [hair, '#241e1b', '#0b0908'][i % 3], 16);
    const p = at(az, -46.5, 0.63); if (p.z > -0.36 || i % 2) f.H(cylinder(0.05, 0.05, 0.028, 10), gold, p.x, p.y, p.z);
  }
  for (let i = 0; i < 13; i++) { const az = -48 + i * 8; f.strand([[az * 0.8, 70, 0.4], [az, 46, 0.432], [az, 30, 0.432], [az, 24, 0.415]], [0.03, 0.036, 0.036, 0.034], i % 2 ? hair : '#241e1b', 10); }
  // diadem with a rearing cobra
  f.H(ring(0.432, 0.024, 60), gold, 0, 0.215, 0.0, [PI / 2 - 0.06, 0, 0], [0.96, 0.96, 1.2]);
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; f.F(ball(0.017, 8, 6), i % 2 ? aqua : '#c8343f', Math.sin(a) * 0.435, 0.215 + 0.026 * Math.cos(a), Math.cos(a) * 0.435); }
  f.H(lock([V(0, 0.22, 0.43), V(0, 0.28, 0.47), V(0, 0.35, 0.43), V(0, 0.41, 0.46), V(0, 0.42, 0.51)], [0.025, 0.03, 0.04, 0.03, 0.012], 18, 9), gold);
  f.H(ball(0.05, 12, 10), gold, 0, 0.35, 0.435, null, [1.15, 1.2, 0.35]); f.F(ball(0.02, 8, 6), aqua, 0, 0.35, 0.455);
  for (const s of [-1, 1]) f.F(ball(0.007, 6, 5), '#c8343f', 0.02 * s, 0.424, 0.49);
  earDrops(f, [[-0.11, 0.024, gold], [-0.16, 0.026, blue]]);
  return f.finish(0.97);
}

// ---------- 13 Agra ----------
function shahRukh() {
  const f = makeFigure({ skin: '#c79473', pose: 'open', jaw: -0.02, chin: 0.02, headWide: 0.97 });
  const suit = '#20202a', hair = '#1b1310';
  f.trousers(suit); f.shoes('#15151a', 'shoe');
  f.jacket(suit, { shirt: '#ffffff', open: 0.13, low: 0.8, lapel: '#14141b', buttons: '#4a4a56', pocket: '#ffffff', peak: 0.09 });
  f.onTorso(f.skin, -0.06, 0.06, () => 1.21, (x) => 1.0 + Math.abs(x) * 3.2, 0.024, 14, 8);
  f.collar('#ffffff', { x: 0.1, y: 1.2, spread: 0.3, size: 0.05 });
  for (let i = 0; i < 2; i++) f.part(f.body, ball(0.01, 8, 6), '#d8d8d8', 0, 0.95 - i * 0.07, f.front(0, 0.95 - i * 0.07) + 0.026);
  f.sleeves(suit, { cuff: '#ffffff' });
  f.part(f.fore[1], ring(0.054, 0.014, 22), '#c8ccd2', 0, -0.262, 0, [PI / 2, 0, 0]);
  f.face({ iris: '#4a2a16', brow: hair, browW: 0.025, browArch: 0.02, mouth: 'grin', mouthW: 0.115, mouthY: -0.15, nose: { w: 1.08, len: 1.35 }, lines: 0.5, dimples: true, shadow: '#b07c5c', blush: 0.2 });
  f.beard(mix(f.skin, '#2a1c16', 0.34), { thick: 0.0, drop: 0.0, cheek: -0.12 });
  f.scalp(hair, { hairline: 1.02, tilt: -0.5, back: 2.1 });
  // thick tousled hair, pushed back off the forehead
  for (let i = 0; i < 15; i++) { const az = -70 + i * 10, k = Math.cos(az / 57.3); f.strand([[az * 1.05, 48 + 5 * jig(i, 4) - 34 * (Math.abs(az) / 70) ** 3, 0.385], [az + 12 * jig(i), 54, 0.46 + 0.03 * k], [az * 1.1 + 24 * jig(i, 2), 66, 0.49], [az * 1.4 + 30 * jig(i, 3), 72 + 8 * jig(i), 0.46]], [0.032, 0.06, 0.062, 0.02], [hair, '#33241d', '#0e0a08', '#2a1c16'][i % 4]); }
  f.strand([[-14, 44, 0.4], [0, 48, 0.455], [16, 40, 0.45], [24, 26, 0.42]], [0.02, 0.034, 0.03, 0.006], '#33241d', 14);
  backLocks(f, hair, { end: -38, fat: 0.056 }); crown(f, hair, 0.07); temples(f, hair, '#33241d'); sideburns(f, hair, -14);
  return f.finish(0.97);
}

// ---------- 14 Sydney ----------
function kylie() {
  const f = makeFigure({ skin: '#f3d0b6', woman: true, pose: 'sing', hands: ['grip', 'open'], nails: '#f7e6b0', jaw: -0.06, chin: 0.005, headWide: 0.97, bust: 0.04 });
  const gold = '#e7c04a', hair = '#e9c873';
  const sequins = printed(128, 128, (c, w, h) => {
    c.fillStyle = '#c99a2c'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { c.fillStyle = ['#f7dd7a', '#e7c04a', '#fff6cf', '#d9ac36', '#f2cf5c'][(x * 7 + y * 5 + x * y) % 5]; c.beginPath(); c.arc(x * 10.67 + (y % 2) * 5 + 4, y * 10.67 + 5, 4.8, 0, 7); c.fill(); }
  }, 7, 4);
  f.bareLegs(); f.shoes(gold, 'heel', '#b98a2c');
  f.torso(f.skin, 0.004, 0.95); f.torso(sequins, 0.014, 0.62, 1.07);
  f.part(f.body, lathe([[0.001, 0.53], [0.2, 0.54], [0.268, 0.62], [0.265, 0.72]], 34), sequins, 0, 0, 0, null, [1, 1, 0.9]);
  f.eachLeg((p) => p(lathe([[0.126, -0.12], [0.128, -0.02], [0.12, 0.04]], 24), sequins));
  f.onTorso(sequins, -0.2, 0.2, (x) => 1.08 + 0.04 * Math.exp(-(((Math.abs(x) - 0.11) / 0.06) ** 2)), () => 1.02, 0.016, 26, 5);
  for (const s of [-1, 1]) f.part(f.body, lock([V(0.12 * s, 1.1, f.front(0.12, 1.1) + 0.01), V(0.15 * s, 1.2, 0.09), V(0.14 * s, 1.23, -0.05), V(0.13 * s, 1.08, -0.18)], [0.02, 0.013, 0.013, 0.013], 18, 7), gold);
  f.part(f.body, lathe([[0.214, 0.86], [0.212, 0.91]], 40), '#fff1b8', 0, 0, 0, null, [1, 1, 0.92]);
  for (let i = 0; i < 4; i++) f.part(f.fore[1], ring(0.054, 0.008, 22), i % 2 ? '#fff1b8' : gold, 0, -0.16 - i * 0.02, 0, [PI / 2, 0, 0]);
  micProp(f, 0);
  f.face({ iris: '#4a90b8', eye: 1.05, brow: '#a8793f', browW: 0.014, browArch: 0.028, lashes: true, liner: 'wing', lips: '#d8506f', mouth: 'grin', mouthW: 0.125, mouthY: -0.14, nose: { w: 0.85, len: 0.95, up: 0.004 }, shadow: '#e0b08c', blush: 0.5 });
  f.scalp(hair, { hairline: 1.15, tilt: -0.44, back: 2.1 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) f.strand([[-8 + 6 * s, 48 + i * 10, 0.395], [26 * s, 46 + i * 8, 0.44], [56 * s, 24 + i * 8, 0.445], [74 * s + 6 * i * s, 0, 0.44], [72 * s + 8 * i * s, -26, 0.47]], [0.028, 0.062, 0.066, 0.064, 0.05], [hair, '#f7e2a2', '#cda352', hair][i], 20);
    // loose waves over each shoulder
    for (let i = 0; i < 4; i++) {
      const x = 0.3 + i * 0.035, z = 0.16 - i * 0.07;
      f.H(lock([V(x * s, 0.06, z - 0.02), V((x + 0.09) * s, -0.16, z + 0.04), V((x + 0.0) * s, -0.36, z + 0.08), V((x + 0.07) * s, -0.54, z + 0.06), V((x - 0.04) * s, -0.74, z + 0.06)], [0.07, 0.085, 0.078, 0.066, 0.012], 26, 9), ['#f7e2a2', hair, '#cda352', hair][i]);
    }
  }
  for (let i = 0; i < 10; i++) { const az = 100 + 160 * i / 9, a = az / RAD, sway = 0.05 * Math.sin(i * 2.1), y = -0.78 - 0.06 * jig(i); f.H(lock([V(Math.sin(a) * 0.36, 0.1, Math.cos(a) * 0.36), V(Math.sin(a) * 0.43, -0.22, Math.cos(a) * 0.43), V(Math.sin(a) * 0.36 + sway, -0.46, Math.cos(a) * 0.38), V(Math.sin(a) * 0.38, y, Math.cos(a) * 0.38)], [0.08, 0.105, 0.095, 0.015], 20, 9), [hair, '#f7e2a2', '#cda352'][i % 3]); }
  for (const s of [-1, 1]) f.H(ring(0.055, 0.009, 26), gold, 0.42 * s, -0.15, 0.06, [0, PI / 2 - 0.5 * s, 0]);
  return f.finish(0.9);
}

const BUILDERS = {
  budapest: houdini, mexico: frida, paris: piaf, london: freddie, newyork: sinatra, rome: loren, barcelona: messi,
  tokyo: miyazaki, amsterdam: vanGogh, la: marilyn, rio: pele, giza: cleopatra, agra: shahRukh, sydney: kylie,
};
export function makeCeleb(id) { return BUILDERS[id](); }
