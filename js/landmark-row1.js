// Rome, Barcelona, Tokyo, Amsterdam, Los Angeles. See landmarks.js for the ctx contract.
import * as THREE from 'three';
import { plane, canvasTex, texMat, water, FONT } from './kit.js';
import { PROPS } from './world.js';
import { Build, PI, VC_NOFOG, archWall, archSlab, bayTex, boat } from './landmark-build.js';

// ------------------------------------------------------------------ Rome
function rome({ g, far, farOwn, obstacle }) {
  plane(far, 110, 89, '#e3c99b', 85, -0.12, 14.5);
  plane(farOwn, 110, 50, '#e3c99b', 85, -0.16, -56);
  const b = new Build();
  const T = '#f0d9a8', TD = '#d9b981', TL = '#fae9c4', IN = '#a98556', DK = '#6b5338';
  b.at(64, 0, 0, 0, () => {
    const N = 40, R = 24, cw = 2 * R * Math.sin(PI / N) + 0.12, tiers = [0.3, 6.1, 11.6], th = [5.8, 5.5, 5.2];
    const bay = th.map((h) => archWall(cw, h, 1.3, [[0, 0.5, 2.3, h - 1.3, 'round']], 3));
    b.cyl(25.4, 25.8, 0.4, '#d2b98d', 0, -0.1, 0, 48);
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * PI * 2, d = Math.atan2(Math.sin(a), Math.cos(a));
      // full height on the north-west, stepping down to two tiers in the south
      const broken = d > -0.75 && d < 1.95; // the south side, on the right from the stop
      const step = d > -1.1 && d <= -0.75 ? 2 : 0;
      const n = broken ? 2 : 3;
      b.at(Math.sin(a) * R, 0, Math.cos(a) * R, a, () => {
        for (let k = 0; k < n; k++) {
          b.add(bay[k], (i + k) % 5 ? T : '#e8cd98', 0, tiers[k], 0);
          b.box(cw + 0.15, 0.4, 0.8, TL, 0, tiers[k] + th[k] - 0.35, 0.1);
          b.cyl(0.3, 0.34, th[k] - 0.9, TL, -cw / 2, tiers[k] + 0.4, 0.1, 6); b.box(0.85, 0.35, 0.75, TL, -cw / 2, tiers[k], 0.1);
          if (k < 2) b.box(cw, th[k], 0.2, k ? IN : DK, 0, tiers[k], -3.6);
        }
        if (!broken && !step) {
          b.box(cw, 5.6, 1.2, T, 0, 16.8, -0.65); b.box(0.5, 5, 0.3, TL, -cw / 2, 17.1, 0.05); b.box(cw + 0.15, 0.6, 1.7, TL, 0, 22.4, -0.5);
          if (i % 2) b.box(0.9, 1.2, 0.2, DK, 0, 19.2, 0.04); else b.box(1.3, 0.4, 0.5, TD, 0, 20.8, 0.15);
          b.box(0.4, 0.6, 0.4, TL, 0, 23, -0.4);
        } else if (broken) { const h = 0.4 + ((i * 7) % 5) * 0.4; b.box(cw * 0.55, h, 1, TD, ((i % 3) - 1) * 0.6, 11.55, -0.7); }
      });
    }
    // sloping brick buttresses that hold up the broken ends
    for (const [a, dir] of [[-1.1, 1], [1.95, 1]]) for (let s = 0; s < 6; s++) { const q = a + dir * (s + 0.5) * 0.085; b.at(Math.sin(q) * R, 0, Math.cos(q) * R, q, () => b.box(2.15, 22.4 - s * 1.9 - 11.6, 1.8, s % 2 ? '#d89a66' : '#cf8d5a', 0, 11.6, -0.75)); }
    // inner ring: two arcades and the seating bowl
    const M = 32, r2 = 20.2, w2 = 2 * r2 * Math.sin(PI / M) + 0.1, ib = archWall(w2, 6.6, 0.8, [[0, 0.4, 2.2, 5, 'round']], 3);
    for (let i = 0; i < M; i++) { const a = (i + 0.5) / M * PI * 2; b.at(Math.sin(a) * r2, 0, Math.cos(a) * r2, a, () => { b.add(ib, TD, 0, 6.8, 0); b.box(w2, 0.5, 1.1, TL, 0, 13.2 , -0.3); if (i % 4) b.box(w2 * 0.8, 0.5 + (i % 3) * 0.6, 0.8, TD, 0, 13.7, -0.4); }); }
    const seats = [[12, 1.2]]; for (let i = 0; i < 8; i++) { seats.push([12 + i * 0.9, 2.4 + i * 1.3], [12.9 + i * 0.9, 2.4 + i * 1.3]); } seats.push([19.4, 12.6]);
    b.lathe(seats, '!' + TD, 0, 0, 0, 32);
    b.cyl(11.9, 11.9, 0.3, '#e6c98f', 0, 0.9, 0, 32); for (let i = -4; i <= 4; i++) b.box(Math.sqrt(140 - i * i * 4) * 1.7, 1.2, 0.5, '#b9925c', 0, 1.1, i * 2.1);
  }, [1, 1, 1.25]);
  // Arch of Constantine, columns and umbrella pines
  b.at(38, 0, 24, -PI / 2 - 0.3, () => { b.add(archWall(9, 8, 3, [[0, 0, 2.6, 6, 'round'], [-3, 0, 1.5, 3.8, 'round'], [3, 0, 1.5, 3.8, 'round']]), TL, 0, 0, 1.5); b.box(9.8, 0.6, 3.8, T, 0, 6.6, 0); b.box(9, 2, 3, TL, 0, 8, 0); b.box(4, 1.2, 0.3, TD, 0, 8.4, 1.55); b.box(9.6, 0.5, 3.6, T, 0, 10, 0); for (const x of [-4.2, -1.8, 1.8, 4.2]) b.cyl(0.3, 0.34, 6.4, '#e8b98a', x, 0.2, 1.95, 8); });
  for (const [x, z, h] of [[34, -22, 7], [36.6, -24, 7], [39, -26, 4.2], [33, 34, 5.4]]) { b.box(1.8, 0.5, 1.8, TL, x, -0.1, z); b.cyl(0.6, 0.7, h, TL, x, 0.4, z, 10); b.box(1.8, 0.5, 1.8, TL, x, h + 0.4, z); if (h > 6) b.box(0.1, 0.1, 0.1, TL, x, h + 0.9, z); }
  b.box(5, 0.7, 2, TL, 35.3, 7.95, -23, 0.64);
  for (const [x, z, s] of [[34, -30, 1.2], [44, 38, 1.2], [96, -26, 1.3], [104, 30, 1.2], [30, 46, 1.1]]) { b.cyl(0.3 * s, 0.42 * s, 8 * s, '#8a6242', x, -0.2, z, 7); for (const [u, v, w] of [[0, 0, 3.6], [1.8, 1, 2.4], [-1.9, -0.6, 2.3]]) b.sph(w * s, u ? '#4f9545' : '#3f8340', x + u * s, (8 + (u ? 0.5 : 0)) * s, z + v * s, 1, 0.42, 1, 10, 6); }
  b.flush(far, { shadow: false });
  const p = new Build();
  p.props(g, (t) => { PROPS.tree(t, -14, 15, 'pine', 0.9); PROPS.tree(t, 8, 15, 'pine', 0.9); });
  obstacle(-14, 15, 0.6); obstacle(8, 15, 0.6);
  // fountain with jets
  p.lathe([[2.3, 0], [2.3, 0.2], [2.05, 0.3], [2.05, 0.7], [2.25, 0.85], [1.9, 0.85], [1.85, 0.5]], TL, -6, 0.02, -12, 20); obstacle(-6, -12, 2.4);
  p.cyl(1.9, 1.9, 0.1, '#58c4f0', -6, 0.6, -12, 20); p.lathe([[0.5, 0], [0.3, 0.4], [0.28, 1.4], [0.9, 1.8], [1, 2], [0.2, 1.9]], T, -6, 0.6, -12, 14); p.cyl(0.85, 0.85, 0.06, '#7fd6f7', -6, 2.46, -12, 14);
  p.cyl(0.16, 0.22, 1, T, -6, 2.4, -12, 8); p.sph(0.3, T, -6, 3.5, -12, 1, 1, 1, 8, 6);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4, pt = []; for (let k = 0; k <= 4; k++) { const u = k / 4; pt.push([-6 + Math.cos(a) * (0.8 + u * 0.8), 2.5 + u * 0.7 - u * u * 2.5, -12 + Math.sin(a) * (0.8 + u * 0.8)]); } p.path(pt, 0.07, '#d6f3ff'); }
  // gelato cart
  p.at(10, 0, -16.5, 0, () => { p.box(2.4, 1.1, 1.2, '#ffd9e6', 0, 0.4, 0); p.box(2.5, 0.12, 1.3, '#ffffff', 0, 1.5, 0); for (const [x, c] of [[-0.7, '#f7b6cf'], [0, '#fff2c4'], [0.7, '#a9e5c0']]) p.sph(0.3, c, x, 1.62, 0, 1, 0.8, 1, 8, 6); for (const x of [-1.1, 1.1]) p.cyl(0.05, 0.05, 1.5, '#fff', x, 1.5, 0, 6); p.prism(1.8, 0.7, 2.8, '#e63946', 0, 2.9, 0, PI / 2); for (const x of [-0.8, 0.8]) p.cyl(0.35, 0.35, 1.3, '#444', x, -0.3, 0, 10, PI / 2); });
  obstacle(10, -16.5, 1.5);
  p.flush(g);
}

// ------------------------------------------------------------------ Barcelona
function barcelona({ g, obstacle }) {
  const S = '#dcb985', SD = '#b98f58', LT = '#f0d8ac', DK = '#5b432c';
  const louvre = texMat(canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = S; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) { const x = i * 128; c.fillStyle = LT; c.fillRect(x + 4, 0, 18, h); c.fillStyle = 'rgba(80,45,10,.22)'; c.fillRect(x + 22, 0, 6, h); for (let y = 0; y < 4; y++) { c.fillStyle = DK; c.beginPath(); c.roundRect(x + 46, y * 64 + 14, 62, 34, 14); c.fill(); c.fillStyle = SD; c.fillRect(x + 42, y * 64 + 48, 70, 7); c.fillStyle = LT; c.fillRect(x + 42, y * 64 + 55, 70, 4); } }
  }, 1, 1));
  const wall = bayTex({ base: S, dark: '#4a6a9a', trim: LT, glass: 'rgba(255,190,80,0.7)' });
  const b = new Build();
  b.at(0, 0, 25, 0, () => {
    b.tbox(21.6, 14, 7.4, wall, 3.6, 7, 0, 0, -1.2); b.prism(8, 4, 21.6, SD, 0, 14, -1, PI / 2);
    for (let i = -3; i <= 3; i++) { if (Math.abs(i) < 1) continue; b.prism(2.6, 2.6, 1, LT, i * 3, 14, -4.6); b.sph(0.4, i % 2 ? '#e63946' : '#f4c430', i * 3, 17, -4.6, 1, 1.2, 1, 8, 6); }
    const spire = (x, z, h, r, tip) => {
      const g0 = new THREE.CylinderGeometry(1, 1, 1, 12, 11, true), q = g0.attributes.position, R = (t) => Math.max(0.16, r * Math.pow(1 - t, 0.62) * (1 + 0.16 * t) + 0.12);
      for (let i = 0; i < q.count; i++) { const t = q.getY(i) + 0.5, a = Math.atan2(q.getZ(i), q.getX(i)); q.setXYZ(i, Math.cos(a) * R(t), t * h, Math.sin(a) * R(t)); }
      const u = g0.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 4, u.getY(i) * h / 6);
      g0.computeVertexNormals(); b.add(g0, louvre, x, 0, z);
      for (let i = 0; i < 8; i++) { const a = i * PI / 4, pt = []; for (let k = 0; k <= 5; k++) { const t = k / 5; pt.push([x + Math.cos(a) * R(t), t * h, z + Math.sin(a) * R(t)]); } b.path(pt, r * 0.13, LT); }
      for (const t of [0.35, 0.6, 0.8]) b.torus(R(t), r * 0.1, LT, x, t * h, z, PI / 2, 0, 0, 10, PI * 2, 3);
      // ceramic finial
      b.cone(r * 0.28, 2, tip, x, h - 0.6, z, 6); b.sph(r * 0.34, tip, x, h + 1.4, z, 1, 1, 0.5, 10, 7); b.torus(r * 0.4, r * 0.11, '#ffffff', x, h + 1.4, z, 0, 0, 0, 10, PI * 2, 4);
      for (let k = 0; k < 8; k++) { const a = k * PI / 4; b.sph(r * 0.13, k % 2 ? '#ffffff' : tip, x + Math.cos(a) * r * 0.46, h + 1.4 + Math.sin(a) * r * 0.46, z, 1, 1, 1, 5, 3); }
    };
    spire(-7, -3, 33, 1.9, '#e63946'); spire(-2.5, -3, 38, 1.9, '#f4c430'); spire(2.5, -3, 38, 1.9, '#2a9df4'); spire(7, -3, 33, 1.9, '#3fbf5f');
    spire(-5.6, 1.2, 42, 2.1, '#f4c430'); spire(5.6, 1.2, 42, 2.1, '#e63946');
    // tallest tower with its four-armed cross
    spire(0, 0.2, 49.5, 2.8, '#f4c430');
    b.box(0.7, 4, 0.7, '#ffffff', 0, 50.6, 0.2); b.box(3.2, 0.8, 0.8, '#ffffff', 0, 52, 0.2); b.box(0.8, 0.8, 3.2, '#ffffff', 0, 52, 0.2); b.sph(0.45, '*#fff2a8', 0, 52.4, -1.5, 1, 1, 1, 8, 6);
    // the three deep doorways of the Nativity front
    for (const [x, w, h] of [[-6.2, 5, 10.4], [6.2, 5, 10.4], [0, 7.6, 15]]) {
      for (let k = 0; k < 4; k++) b.add(archWall(w - k * 0.7 + 0.9, h - k * 1 + 0.6, 0.7, [[0, 0, w - 1.6 - k * 0.8, h - 1.7 - k * 1.1, 'point']], 5), [LT, S, SD, S][k], x, 0, -7.1 + k * 0.6 - (x ? 0 : 0.8), 0, PI, 0, 1, 1, 1);
      b.add(archSlab(w - 1.4, h - 2, 0.3, 'point'), '#4a3424', x, 0, -4.75, 0, PI); for (const s of [-1, 1]) b.box(w * 0.2, h * 0.36, 0.2, '#2f7a5a', x + s * w * 0.12, 0, -5.1);
      const zf = x ? -7.3 : -8.1;
      b.at(x, h * 0.62, zf, 0, () => { b.cyl(w * 0.14, w * 0.14, 0.4, LT, 0, -0.2, 0.95 , 14, PI / 2); });
      // steep gable dripping with stone
      b.add(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.6, 0); s.lineTo(w / 2 + 0.6, 0); s.quadraticCurveTo(w * 0.16, h * 0.22, 0, h * 0.5); s.quadraticCurveTo(-w * 0.16, h * 0.22, -w / 2 - 0.6, 0); return s; })(), { depth: 1.1, bevelEnabled: false, curveSegments: 6 }), S, x, h + 0.5, zf + 0.3);
      for (let i = 0; i < 11; i++) { const t = i / 10, s = t * 2 - 1; b.sph(0.34 + (i % 3) * 0.08, i % 2 ? LT : SD, x + s * (w / 2 + 0.3), h + 0.6 + h * 0.42 * Math.pow(1 - Math.abs(s), 1.5), zf + 0.2, 1, 1.35, 1, 6, 5); b.cone(0.22, 1.1, SD, x + s * (w / 2 + 0.2), h - 0.5, zf + 0.45, 5); }
    }
    b.cyl(1.2, 1.2, 0.3, '#3b76c4', 0, 12.1, -8.15, 16, PI / 2); b.torus(1.25, 0.2, LT, 0, 12.25, -8.3, 0, 0, 0, 16); for (let i = 0; i < 6; i++) b.sph(0.3, ['#e63946', '#f4c430', '#3fbf5f'][i % 3], Math.cos(i * PI / 3) * 0.75, 12.25 + Math.sin(i * PI / 3) * 0.75, -8.3, 1, 1, 0.4, 7, 5);
    b.sph(0.6, '*#ffe27a', 0, 17, -8.2, 1, 1, 0.5, 8, 6); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + PI / 2; b.beam([0, 17, -8.2], [Math.cos(a) * 1.3, 17 + Math.sin(a) * 1.3, -8.2], 0.28, '*#ffe27a'); }
    // green tree of life between the middle towers
    b.cone(1.35, 4.6, '#2f8f55', 0, 22, -5.2, 9); b.cone(1, 3, '#3fa866', 0, 24.4, -5.2, 9); for (let i = 0; i < 9; i++) b.sph(0.22, '#ffffff', Math.cos(i * 2.4) * 1.0, 22.8 + i * 0.35, -5.2 + Math.sin(i * 2.4) * 1.0, 1.4, 0.8, 1, 6, 4); b.box(0.2, 1.4, 0.2, '#e63946', 0, 27.2, -5.2);
    b.box(3.2, 0.9, 1.2, LT, 0, 21.2, -4.6);
    // columns and steps
    for (const x of [-3.6, 3.6, -9, 9]) { b.cyl(0.4, 0.5, 8.6, LT, x, 0, -7.6, 9); b.sph(0.6, LT, x, 8.8, -7.6, 1, 0.7, 1, 8, 5); b.sph(0.7, SD, x, 0.4, -7.6, 1.1, 0.6, 1.1, 8, 5); }
    for (const x of [-9.6, 9.6]) { b.cyl(1.1, 1.4, 17, S, x, 0, -3.2, 10); b.cone(1.3, 4, '#9b5de5', x, 17, -3.2, 10); b.sph(0.45, '#ff7ab8', x, 21.2, -3.2, 1, 1, 1, 8, 6); }
  });
  b.flush(g);
  obstacle(0, 21, 4); obstacle(-7, 21, 4); obstacle(7, 21, 4);
  // La Rambla: plane trees, flower stalls
  const p = new Build();
  p.props(g, (t) => {
    for (let x = -26; x <= 26; x += 8) {
      PROPS.tree(t, x, -12, 'round', 0.9); obstacle(x, -12, 0.5);
      if (Math.abs(x) > 8) { PROPS.tree(t, x, 13, 'round', 0.9); obstacle(x, 13, 0.5); }
    }
  });
  for (const [x, c] of [[-16, '#ff7ab8'], [16, '#ffd23a']]) {
    p.box(3, 1, 2, '#2f7a52', x, 0, 0); p.box(3.2, 0.12, 2.2, '#e9d3a0', x, 1, 0); for (const [u, v] of [[-1.4, -0.9], [1.4, -0.9], [-1.4, 0.9], [1.4, 0.9]]) p.box(0.1, 1.7, 0.1, '#2f7a52', x + u, 1.1, v);
    for (let i = 0; i < 8; i++) p.box(0.46, 0.14, 2.9, i % 2 ? '#ffffff' : '#e63946', x - 1.61 + i * 0.46, 2.75, 0); p.prism(2.6, 0.8, 3.4, '#2f7a52', x, 2.95, 0, PI / 2);
    for (let i = 0; i < 18; i++) { const u = x - 1.2 + (i % 6) * 0.48, v = -0.6 + Math.floor(i / 6) * 0.6; p.cyl(0.12, 0.09, 0.3, '#c9603c', u, 1.12, v, 6); p.sph(0.22, i % 3 ? c : '#ffffff', u, 1.55, v, 1, 0.9, 1, 7, 5); }
    for (const v of [-1.35, 1.35]) for (let i = 0; i < 5; i++) { p.cyl(0.2, 0.16, 0.35, '#8a8f98', x - 1 + i * 0.5, 0, v, 7); p.sph(0.26, ['#ff7ab8', '#ffd23a', '#b46bff', '#ff8a3d', '#ffffff'][i], x - 1 + i * 0.5, 0.5, v, 1, 0.9, 1, 7, 5); }
    obstacle(x, 0, 1.8);
  }
  p.flush(g);
  // Miró mosaic in the pavement
  const m = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), texMat(canvasTex(512, 512, (c, w, h) => {
    c.scale(8, 8); c.fillStyle = '#f7f0dc'; c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#e63946'; c.beginPath(); c.arc(22, 26, 12, 0, PI * 2); c.fill(); c.fillStyle = '#2a6fdb'; c.fillRect(34, 30, 18, 18); c.fillStyle = '#f4c430'; c.beginPath(); c.arc(44, 18, 7, 0, PI * 2); c.fill();
    c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.moveTo(8, 50); c.quadraticCurveTo(30, 40, 56, 56); c.stroke(); c.beginPath(); c.arc(32, 32, 29.5, 0, PI * 2); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(22, 26, 12, 0, PI * 2); c.stroke();
    c.globalAlpha = 0.25; c.lineWidth = 0.4; c.strokeStyle = '#fff'; for (let i = 0; i < 64; i += 3) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.moveTo(0, i); c.lineTo(64, i); c.stroke(); }
  })));
  m.rotation.x = -PI / 2; m.position.set(10, 0.08, -2); m.receiveShadow = true; g.add(m);
}

// ------------------------------------------------------------------ Tokyo
function tokyo({ g, farOwn, obstacle }) {
  // Mount Fuji, far to the south, only from this stop
  const f = new Build();
  f.at(0, -2, 640, 0, () => {
    const H = 415, shape = (v) => 370 * (1 - v) * (0.62 + 0.38 * (1 - v)) + 34 * v;
    const rid = (a) => Math.sin(a * 9) * 0.5 + Math.sin(a * 17 + 1) * 0.3 + Math.sin(a * 31) * 0.2;
    const SNOW = new THREE.Color('#ffffff'), SH = new THREE.Color('#dbe8fb'), LO = new THREE.Color('#5f86b8'), HI = new THREE.Color('#8ba3d6'), tmp = new THREE.Color();
    f.surf((u, v) => { const a = u * PI * 2, r = shape(v) * (1 + rid(a) * 0.035 * (0.4 + v)); return [Math.cos(a) * r, v * H + (v > 0.98 ? Math.sin(a * 5) * 5 : 0), Math.sin(a) * r]; }, 96, 34, VC_NOFOG, (x, y, z) => {
      const a = Math.atan2(z, x), t = y / H, line = 0.6 + rid(a) * 0.085 + Math.sin(a * 23) * 0.025;
      if (t > line) return tmp.copy(rid(a) > -0.1 ? SNOW : SH); return tmp.copy(LO).lerp(HI, t / 0.6);
    });
  });
  f.flush(farOwn, { shadow: false });
  // Hachikō
  const b = new Build();
  const BR = '#8a7148', BL = '#a58a5c', BD = '#5f4d30', GR = '#a4a6ad';
  b.at(-12, 0, 16, PI, () => {
    b.box(4.2, 0.25, 4.2, '#c9c4ba', 0, 0, 0); b.box(3, 0.35, 3, '#85878e', 0, 0.25, 0); b.box(2.6, 1.2, 2.6, GR, 0, 0.5, 0); b.box(2.9, 0.25, 2.9, '#85878e', 0, 1.6, 0);
    b.box(1.9, 0.75, 0.12, '#5c4522', 0, 0.75, 1.33); b.box(1.7, 0.55, 0.12, '#c9a14a', 0, 0.85, 1.37);
    for (let i = 0; i < 4; i++) b.box(0.22, 0.3, 0.08, '#4a3618', -0.5 + i * 0.34, 0.97, 1.42);
    b.at(0, 1.85, -0.1, 0, () => {
      b.sph(0.72, BR, 0, 0.72, -0.3, 0.9, 1, 1.05, 16, 12); b.sph(0.6, BR, 0, 1.05, 0.05, 0.88, 1.15, 0.85, 16, 12); b.sph(0.46, BL, 0, 1.1, 0.3, 0.92, 1.25, 0.75, 14, 10);
      for (const s of [-1, 1]) {
        b.rod([s * 0.27, 0.95, 0.32], [s * 0.24, 0.1, 0.52], 0.22, 0.13, BR, 10); b.sph(0.18, BL, s * 0.24, 0.1, 0.62, 1, 0.6, 1.3, 10, 7);
        for (const k of [-1, 0, 1]) b.box(0.025, 0.1, 0.06, BD, s * 0.24 + k * 0.08, 0.06, 0.84);
        b.sph(0.44, BR, s * 0.5, 0.42, -0.25, 0.65, 0.95, 1.2, 12, 9); b.sph(0.2, BL, s * 0.52, 0.1, 0.12, 1, 0.55, 1.6, 10, 7);
      }
      b.rod([0, 1.35, 0.1], [0, 1.8, 0.28], 0.46, 0.36, BR, 12); b.torus(0.42, 0.06, '#6d5330', 0, 1.5, 0.2, PI / 2 - 0.35, 0, 0, 16);
      b.sph(0.47, BR, 0, 1.95, 0.38, 1.02, 0.95, 0.98, 16, 12); for (const s of [-1, 1]) b.sph(0.25, BL, s * 0.26, 1.83, 0.55, 1, 1, 1, 10, 8);
      b.rod([0, 1.84, 0.6], [0, 1.78, 1.02], 0.28, 0.18, BL, 10); b.sph(0.18, BL, 0, 1.79, 1.02, 1, 0.85, 0.7, 10, 8); b.sph(0.1, '#221b12', 0, 1.88, 1.14, 1.2, 0.8, 0.7, 8, 6); b.box(0.22, 0.03, 0.1, BD, 0, 1.68, 1.08);
      for (const s of [-1, 1]) { b.sph(0.065, '#221b12', s * 0.19, 2.04, 0.8, 1.1, 0.8, 0.6, 8, 6); b.sph(0.02, '*#ffffff', s * 0.17, 2.07, 0.85, 1, 1, 1, 5, 4); b.box(0.16, 0.04, 0.06, BD, s * 0.2, 2.13, 0.77, 0, 0, s * -0.3); }
      b.add(new THREE.ConeGeometry(0.19, 0.46, 4), BR, -0.3, 2.42, 0.3, 0, 0.5, 0.18); b.add(new THREE.ConeGeometry(0.12, 0.3, 4), BD, -0.3, 2.38, 0.4, 0, 0.5, 0.18);
      b.add(new THREE.ConeGeometry(0.19, 0.4, 4), BR, 0.4, 2.3, 0.36, 0.5, 0.5, -1.0); // the famous droopy ear
      b.torus(0.26, 0.12, BR, 0, 0.75, -1.05, 0, PI / 2, 0, 14, PI * 1.6, 7);
    }, 1.45);
    // flower bed round the plinth
    for (let i = 0; i < 22; i++) { const s = i / 22 * 8.2, k = Math.floor(s / 2.05), t = (s % 2.05) / 2.05 * 4 - 2, q = [[t, 2], [2, -t], [-t, -2], [-2, t]][k]; b.sph(0.26, '#4f9e48', q[0], 0.3, q[1], 1, 0.8, 1, 7, 5); b.sph(0.13, ['#ff7ab8', '#ffd23a', '#ffffff'][i % 3], q[0], 0.52, q[1], 1, 1, 1, 6, 4); }
  });
  obstacle(-12, 16, 2.3);
  // vending machines
  for (const [x, c1] of [[8, '#ff3d5a'], [10, '#3db8ff'], [12, '#ffd23a']]) {
    b.box(1.8, 2.2, 1, '#f7f7f7', x, 0, 18.5); b.box(1.7, 0.4, 0.12, '*' + c1, x, 1.75, 17.95); b.box(1.3, 1, 0.1, '#dff3ff', x - 0.15, 0.7, 17.96); b.box(0.22, 0.6, 0.14, '#333', x + 0.68, 0.9, 17.95); b.box(1.3, 0.28, 0.14, '#2b2b33', x - 0.1, 0.2, 17.95);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) b.cyl(0.09, 0.09, 0.32, ['#e63946', '#2a9df4', '#3fbf5f', '#ffd23a', '#ff8a3d'][(i + r * 2) % 5], x - 0.65 + i * 0.25, 0.78 + r * 0.48, 17.88, 7);
    obstacle(x, 18.5, 1);
  }
  b.props(g, (t) => { for (const [x, z] of [[-24, -14], [24, 14]]) { PROPS.tree(t, x, z, 'blossom', 0.8); obstacle(x, z, 0.5); } });
  // paper lanterns on the north pavement and a crossing signal
  for (let i = 0; i < 12; i++) { const x = -22 + i * 4; b.sph(0.4, i % 2 ? '#e63946' : '#fff4e0', x, 4.4, -19.2, 1, 1.25, 1, 10, 7); b.cyl(0.16, 0.16, 0.12, '#222', x, 4.86, -19.2, 7); b.cyl(0.16, 0.16, 0.1, '#222', x, 3.86, -19.2, 7); }
  b.box(48, 0.06, 0.06, '#333', -1, 5, -19.2);
  for (const x of [-20, 20]) { b.cyl(0.1, 0.14, 4, '#e8e8ec', x, 0, 17.6, 7); b.box(0.6, 1.2, 0.4, '#30343c', x, 2.9, 17.5); b.sph(0.18, '*#ff4a4a', x, 3.75, 17.25, 1, 1, 0.5, 8, 6); b.sph(0.18, '*#4dff88', x, 3.25, 17.25, 1, 1, 0.5, 8, 6); obstacle(x, 17.6, 0.4); }
  b.flush(g);
}

// ------------------------------------------------------------------ Amsterdam
function amsterdam({ g, obstacle }) {
  water(g, 60, 9.2, 0, 0.07, -15, '#3f9ab8');
  const b = new Build();
  const BR = '#b4573c', BD = '#94432f', ST = '#e9dfcb';
  for (const z of [-10.2, -19.75]) { b.box(60, 0.35, 0.6, '#c9c2b6', 0, 0, z); for (let i = 0; i < 30; i++) b.box(1.8, 0.1, 0.7, i % 2 ? '#d9d2c5' : '#bfb7aa', -29 + i * 2, 0.35, z); }
  for (let x = -26; x <= 26; x += 4) if (Math.abs(x + 18) > 4) { b.cyl(0.14, 0.18, 0.6, '#30343c', x, 0.4, -10.2, 7); b.sph(0.17, '#30343c', x, 1.05, -10.2, 1, 1, 1, 7, 5); }
  // humped brick bridge, one big arch and two small
  b.at(-18, 0, -15, PI / 2, () => {
    const s = new THREE.Shape(), top = (x) => 0.75 + 2 * Math.cos(x / 5.4 * PI / 2);
    s.moveTo(-5.4, 0); for (let i = 0; i <= 14; i++) { const x = -5.4 + i / 14 * 10.8; s.lineTo(x, top(x)); } s.lineTo(5.4, 0);
    s.lineTo(4.6, 0); for (let i = 0; i <= 6; i++) { const a = i / 6 * PI; s.lineTo(3.85 + Math.cos(a) * 0.75, 0.05 + Math.sin(a) * 0.75); }
    s.lineTo(2.6, 0); for (let i = 0; i <= 10; i++) { const a = i / 10 * PI; s.lineTo(Math.cos(a) * 2.4, 0.05 + Math.sin(a) * 1.9); }
    s.lineTo(-3.1, 0); for (let i = 0; i <= 6; i++) { const a = i / 6 * PI; s.lineTo(-3.85 + Math.cos(a) * 0.75, 0.05 + Math.sin(a) * 0.75); } s.lineTo(-5.4, 0);
    b.add(new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false }), BR, 0, 0, -2.5);
    for (const z of [-2.6, 2.6]) {
      for (let i = 0; i < 14; i++) { const x = -5.4 + (i + 0.5) / 14 * 10.8; b.beam([x - 0.42, top(x - 0.386), z], [x + 0.42, top(x + 0.386), z], 0.26, ST); b.box(0.07, 0.9, 0.07, '#26433a', x, top(x), z); b.beam([x - 0.4, top(x - 0.386) + 0.95, z], [x + 0.4, top(x + 0.386) + 0.95, z], 0.1, '#26433a'); }
      for (let i = 0; i < 11; i++) { const a = (i + 0.5) / 11 * PI; b.add(new THREE.BoxGeometry(0.4, 0.42, 0.3), i % 2 ? ST : BD, Math.cos(a) * 2.6, 0.05 + Math.sin(a) * 2.1, z * 0.985, 0, 0, a - PI / 2); }
      for (const x of [-3, 3]) { b.cyl(0.08, 0.1, 2.4, '#26433a', x, top(x), z, 6); b.sph(0.24, '*#fff2b0', x, top(x) + 2.5, z, 1, 1.2, 1, 8, 6); b.cone(0.28, 0.25, '#26433a', x, top(x) + 2.75, z, 6); }
      for (const x of [-4, 4]) b.box(1.2, 0.4, 0.4, '#7a5a3a', x, top(x) + 0.5, z * 1.08); for (const x of [-4, 4]) for (let i = 0; i < 4; i++) b.sph(0.17, ['#ff7ab8', '#ffffff', '#e63946', '#ffd23a'][i], x - 0.45 + i * 0.3, top(x) + 1, z * 1.08, 1, 1, 1, 6, 5);
    }
  });
  // houseboat
  b.at(10, 0, -15, 0, () => {
    for (const s of [-1, 1]) b.surf((u, v) => [(u - 0.5) * (11.2 + v * 0.8), v * 1.1 + 0.02 + Math.pow(Math.abs(u - 0.5) * 2, 4) * v * 0.5, s * (1.55 + v * 0.35) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.5) * 2, 6)), 0.5)], 18, 2, '!#2a6b4a');
    b.surf((u, v) => [(u - 0.5) * 11.4, 0.95, (v - 0.5) * 3.6 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - 0.5) * 2, 6)), 0.5)], 18, 1, '!#c99a63');
    b.box(6.4, 1.7, 2.7, '#fff3d6', -0.9, 0.95, 0); b.box(6.8, 0.2, 3.1, '#c9503a', -0.9, 2.65, 0); b.box(6.2, 0.2, 2.5, '#d9674f', -0.9, 2.85, 0);
    for (const x of [-3.2, -1.7, -0.2]) for (const s of [-1, 1]) { b.box(1, 0.9, 0.12, '#2a6b4a', x, 1.3, s * 1.36); b.box(0.8, 0.7, 0.12, '#a9dcf2', x, 1.4, s * 1.42); b.box(0.07, 0.7, 0.12, '#ffffff', x, 1.4, s * 1.46); }
    for (const s of [-1, 1]) b.box(0.8, 1.4, 0.12, '#e63946', 1.4, 1, s * 1.36);
    b.cyl(0.16, 0.16, 1, '#444', -3, 3, 0.5, 8); b.cyl(0.24, 0.24, 0.12, '#444', -3, 4, 0.5, 8); b.box(1.1, 0.5, 0.8, '#e8c24a', 3.4, 1, 0); b.box(0.1, 0.8, 0.8, '#e8c24a', 3.9, 1.4, 0);
    for (let i = 0; i < 9; i++) { b.cyl(0.17, 0.13, 0.28, '#c9603c', -3.6 + i * 0.66, 2.95 + 0.1, 1.05, 7); b.sph(0.22, ['#e63946', '#ffd23a', '#ff7ab8', '#ffffff'][i % 4], -3.6 + i * 0.66, 3.45, 1.05, 1, 0.9, 1, 7, 5); }
    b.torus(0.32, 0.11, '#ff8a3d', 2.4, 1.6, 1.38, 0, 0, 0, 14);
    for (let i = 0; i < 4; i++) b.box(0.5, 0.45, 0.05, ['#3db8ff', '#ffffff', '#ff7ab8', '#ffd23a'][i], 2.3 + i * 0.65, 2.2, 0); b.beam([2.2, 2.7, 0], [5, 2.7, 0], 0.04, '#fff'); b.cyl(0.05, 0.05, 1.8, '#7a5a3a', 5, 0.95, 0, 5);
  });
  // rowing boat, ducks
  b.at(-4, 0, -17, 0.2, () => { for (const s of [-1, 1]) b.surf((u, v) => [(u - 0.5) * 3.8, 0.02 + v * 0.6 + Math.abs(u - 0.5) * 0.4 * v, s * 0.8 * Math.pow(Math.sin(u * PI) + 1e-6, 0.5) * (0.6 + 0.4 * v)], 10, 2, '!#3a7ad0'); for (const x of [-0.8, 0.5]) b.box(0.35, 0.08, 1.2, '#d9a86a', x, 0.4, 0); });
  for (const [x, z] of [[2, -12.4], [3.2, -13], [-9, -12.8], [24, -14]]) { b.sph(0.28, '#ffffff', x, 0.2, z, 1.4, 0.8, 0.9, 8, 6); b.sph(0.16, '#2f8f55', x + 0.36, 0.5, z, 1, 1, 1, 8, 6); b.box(0.16, 0.06, 0.12, '#ff9a2a', x + 0.54, 0.44, z); }
  // bikes in a rack
  b.props(g, (t) => { for (let x = -22; x <= 22; x += 3.2) { if (Math.abs(x) < 4) continue; PROPS.bike(t, x, 17.8, 0, ['#2a6fdb', '#e63946', '#2b2b2b', '#3fbf5f'][Math.abs(Math.round(x)) % 4]); } PROPS.bike(t, -13.4, -9.3, PI / 2, '#ffd23a'); PROPS.bike(t, 14.6, -9.3, PI / 2, '#e63946'); });
  obstacle(-14, 17.8, 2.5); obstacle(14, 17.8, 2.5);
  for (const x of [-12, 12]) for (let i = -5; i <= 5; i++) b.torus(0.3, 0.03, '#8a9099', x + i * 1.6, 0.2, 18.5, 0, PI / 2, 0, 8, PI, 4);
  for (const x of [-26, -8, 8, 26]) {
    b.box(3, 0.6, 1.2, '#8a6440', x, 0, -8.8); b.box(3.1, 0.12, 1.3, '#a97c50', x, 0.55, -8.8);
    for (let i = 0; i < 21; i++) { const X = x - 1.32 + (i % 7) * 0.44, Z = -9.15 + Math.floor(i / 7) * 0.35, col = ['#e63946', '#ffd23a', '#ff7ab8', '#f77f00', '#ffffff'][(i + Math.floor(i / 7)) % 5]; b.cyl(0.03, 0.03, 0.5, '#3f8a3a', X, 0.66, Z, 4); b.lathe([[0.02, 0], [0.13, 0.08], [0.14, 0.2], [0.07, 0.32]], '!' + col, X, 1.12, Z, 6); b.add(new THREE.BoxGeometry(0.05, 0.4, 0.14), '#57b85a', X + 0.06, 0.86, Z, 0.3); }
  }
  b.flush(g);
}

// ------------------------------------------------------------------ Los Angeles
const LETTERS = { // strokes on a 9 x 11 sign letter: outer outline, then holes
  H: [[[0, 0], [2.6, 0], [2.6, 4.2], [5.4, 4.2], [5.4, 0], [8, 0], [8, 11], [5.4, 11], [5.4, 6.8], [2.6, 6.8], [2.6, 11], [0, 11]]],
  O: [[[2, 0], [6, 0], [8, 2], [8, 9], [6, 11], [2, 11], [0, 9], [0, 2]], [[3.2, 2.5], [2.6, 3.2], [2.6, 7.8], [3.2, 8.5], [4.8, 8.5], [5.4, 7.8], [5.4, 3.2], [4.8, 2.5]]],
  L: [[[0, 0], [7.4, 0], [7.4, 2.6], [2.6, 2.6], [2.6, 11], [0, 11]]],
  Y: [[[2.7, 0], [5.3, 0], [5.3, 4.4], [8, 11], [5.3, 11], [4, 7.4], [2.7, 11], [0, 11], [2.7, 4.4]]],
  W: [[[1.3, 0], [3.5, 0], [4.25, 4.6], [5, 0], [7.2, 0], [8.5, 11], [6.2, 11], [5.6, 4.6], [4.9, 9], [3.6, 9], [2.9, 4.6], [2.3, 11], [0, 11]]],
  D: [[[0, 0], [5, 0], [8, 2.8], [8, 8.2], [5, 11], [0, 11]], [[2.6, 2.5], [2.6, 8.5], [4.2, 8.5], [5.4, 7.2], [5.4, 3.8], [4.2, 2.5]]],
};
function la({ g, far, farOwn, obstacle }) {
  plane(far, 175, 99, '#cbbd86', -117.5, -0.12, -20.5);
  plane(farOwn, 175, 60, '#cbbd86', -117.5, -0.16, 59);
  const b = new Build();
  const hills = [[-182, 0, 46, 50], [-205, -62, 42, 40], [-196, 60, 40, 34], [-245, 8, 60, 64], [-150, 0, 34, 12], [-128, -58, 24, 12], [-128, 44, 20, 9], [-236, -90, 50, 46]];
  const Y = (x, z) => { let y = 0; for (const [hx, hz, r, h] of hills) { const d = ((x - hx) ** 2 + ((z - hz) * 0.85) ** 2) / (r * r); y += h * Math.exp(-d * 1.1); } y += (Math.sin(x * 0.21 + z * 0.13) + Math.sin(z * 0.31 - x * 0.1)) * 0.9 * Math.min(1, y / 12); const e = Math.min(1, Math.max(0, (-92 - x) / 34)); return y * e * e * (3 - 2 * e); };
  // terraced bench for the letters
  const YB = (x, z) => { let y = Y(x, z); const k = Math.max(0, 1 - Math.max(0, Math.abs(z) - 44) / 12); const t = Math.min(1, Math.max(0, (-112 - x) / 37)); if (k > 0) { const ramp = 34.6 * t * t * (3 - 2 * t) ; if (x < -112) y = y * (1 - k) + (x > -151 ? ramp : Math.max(34.6, 34.6 + (y - 34.6) * Math.min(1, (-151 - x) / 22))) * k; } return y; };
  const c1 = new THREE.Color('#b7a65a'), c2 = new THREE.Color('#8fa650'), c3 = new THREE.Color('#d3bd7c'), tmp = new THREE.Color();
  b.surf((u, v) => { const x = -92 - v * 230, z = -150 + u * 290; return [x, Math.max(-0.2, YB(x, z)) - (v === 0 ? 0.3 : 0), z]; }, 46, 46, '#b7a65a', (x, y, z) => { const n = Math.sin(x * 0.11 + Math.sin(z * 0.07) * 3) + Math.sin(z * 0.13 + x * 0.05); return n > 0.5 ? tmp.copy(c2) : n < -0.8 ? tmp.copy(c3) : tmp.copy(c1); });
  // scrub and a few paths of palms
  for (let i = 0; i < 90; i++) { const x = -100 - ((i * 61) % 97), z = -90 + ((i * 37) % 178); const y = YB(x, z); if (x < -138 && x > -160 && Math.abs(z) < 50) continue; b.sph(1.2 + (i % 4) * 0.5, ['#6f9440', '#5f8a3f', '#86a14a'][i % 3], x, y + 0.3, z, 1.2, 0.75, 1.2, 6, 4); }
  // solid letters on a steel frame
  'HOLLYWOOD'.split('').forEach((L, i) => {
    const [o, ...hs] = LETTERS[L], s = new THREE.Shape(o.map(([x, y]) => new THREE.Vector2(x, y))); for (const h of hs) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
    const ge = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false }); ge.translate(-4, 0, 0);
    const z = (4 - i) * 9.6, y = 35.5 + Math.sin(i * 1.3), x = -150 + Math.abs(i - 4) * 0.6;
    b.add(ge, '#ffffff', x, y, z, 0, PI / 2, Math.sin(i * 2.1) * 0.02);
    const back = ge.clone(); b.add(back, '#b9bcc4', x - 0.75, y + 0.25, z + 0.25, 0, PI / 2, 0);
    for (const d of [-3, 0, 3]) { b.beam([x - 1.1, y - 4, z + d], [x - 1.1, y + 10, z + d], 0.35, '#7a7f88'); b.beam([x - 1.1, y + 8, z + d], [x - 8, y - 2, z + d], 0.3, '#7a7f88'); }
  });
  // radio mast and the observatory
  const my = YB(-206, -8); b.path([[-206, my - 2, -8], [-206, my + 20, -8]], 0.6, '#e63946'); for (let i = 0; i < 4; i++) b.box(0.9, 2, 0.9, '#ffffff', -206, my + 3 + i * 4.6, -8);
  const oy = YB(-150, -72); b.at(-150, oy - 1, -72, PI / 2, () => { b.box(22, 5, 9, '#fff6e6', 0, 0, 0); b.box(22.6, 0.6, 9.6, '#e8d9bd', 0, 4.8, 0); b.cyl(4.2, 4.2, 4, '#fff6e6', 0, 4, 2, 16); b.sph(4.2, '#4fa58f', 0, 8, 2, 1, 0.9, 1, 16, 10); for (const s of [-1, 1]) { b.cyl(2.4, 2.4, 2.6, '#fff6e6', s * 9, 5, 0, 12); b.sph(2.4, '#4fa58f', s * 9, 7.6, 0, 1, 0.9, 1, 12, 8); } for (let i = -4; i <= 4; i++) b.box(0.9, 3, 0.3, '#51657d', i * 2.3, 1, 4.55); });
  // villas at the foot of the hill
  for (let i = 0; i < 11; i++) { const x = -70 - (i % 3) * 9, z = -62 + i * 8, y = -0.12; if (Math.abs(z) < 14) continue; b.box(6, 3.4, 5.4, ['#f6d3c2', '#bfe3d8', '#f7e7a6', '#f2b8c6', '#ffffff'][i % 5], x, y, z); b.prism(6.2, 1.8, 6.8, '#d9744a', x, 3.3, z, PI / 2); b.box(0.5, 1.4, 1.2, '#4a6580', x + 3, 1, z - 1); b.box(0.5, 2, 1, '#7a4a2a', x + 3, 0, z + 1.3); }
  b.flush(far, { shadow: false });
  const p = new Build();
  p.props(g, (t) => {
    for (const z of [-26, -17, -9, 9, 17, 26]) { PROPS.tree(t, -24, z, 'palm', 0.9); obstacle(-24, z, 0.5); }
    for (let x = -24; x <= 26; x += 12) { if (x > -20) { PROPS.tree(t, x, -17, 'palm', 0.9); obstacle(x, -17, 0.5); } }
  });
  // cinema marquee that sticks out over the pavement
  p.at(10, 6, -19.5, 0, () => {
    p.box(12.6, 3.4, 1.2, '#7a1f3a', 0, 0, 0); p.box(13, 0.3, 1.5, '#f2c23a', 0, 3.4, 0); p.box(13, 0.3, 1.5, '#f2c23a', 0, -0.3, 0);
    for (let i = 0; i < 20; i++) for (const y of [-0.15, 3.55]) p.sph(0.14, '*#fff0a0', -6.2 + i * 0.65, y, 0.82, 1, 1, 1, 6, 4);
    p.box(2.2, 6, 0.9, '#b8264f', 0, 3.7, -0.1); p.box(2.6, 0.3, 1.1, '#f2c23a', 0, 9.7, -0.1); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + PI / 2; p.beam([0, 11, 0], [Math.cos(a) * 1.2, 11 + Math.sin(a) * 1.2, 0], 0.4, '*#ffe03d'); }
  });
  p.flush(g);
  const sign = (w, h, t, px, x, y, z, bg, fg) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvasTex(512, Math.round(512 * h / w), (c, W, Hh) => { c.fillStyle = bg; c.fillRect(0, 0, W, Hh); c.fillStyle = fg; c.font = `800 ${px}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; t.forEach((s, i) => c.fillText(s, W / 2, Hh * (i + 0.5) / t.length + 3)); }) })); m.position.set(x, y, z); g.add(m); };
  sign(11.8, 2.9, ['PREMIERE TONIGHT', '★ ANYA ★'], 52, 10, 7.7, -18.82, '#fff8e0', '#c2163f');
  // red carpet with gold posts along the north pavement
  const q = new Build();
  q.box(4, 0.1, 2.4, '#d3193f', 10, 0.02, -17.6);
  for (const x of [8, 12]) for (const z of [-18.6, -16.6]) { q.cyl(0.18, 0.2, 0.08, '#f2c23a', x, 0.12, z, 8); q.cyl(0.05, 0.05, 1, '#f2c23a', x, 0.15, z, 6); q.sph(0.11, '#f2c23a', x, 1.2, z, 1, 1, 1, 7, 5); }
  for (const x of [8, 12]) q.path([[x, 1.05, -18.6], [x, 0.75, -17.6], [x, 1.05, -16.6]], 0.08, '#d3193f');
  q.flush(g);
}

export const ROW1 = { rome, barcelona, tokyo, amsterdam, la };
