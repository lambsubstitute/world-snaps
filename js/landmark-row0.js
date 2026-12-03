// Budapest, Mexico City, Paris, London, New York. See landmarks.js for the ctx contract.
import * as THREE from 'three';
import { plane, canvasTex, texMat, water } from './kit.js';
import { PROPS } from './world.js';
import { Build, PI, archWall, archSlab, bayTex, stoneTex, boat, farTree, pinnacle } from './landmark-build.js';

// ------------------------------------------------------------------ Budapest
function budapest({ g, far, farOwn, obstacle }) {
  plane(g, 60, 7.6, '#c9beb0', 0, 0.07, -26.2);
  water(far, 190, 52, -65, -0.2, -56); water(farOwn, 140, 52, 100, -0.2, -56);
  plane(far, 234, 60, '#8fc479', -43, -0.12, -112); plane(farOwn, 96, 60, '#8fc479', 122, -0.12, -112);
  const b = new Build();
  b.box(234, 1.6, 2, '#d5c8ae', -43, -0.8, -82); b.box(234, 0.3, 2.6, '#efe4cc', -43, 0.8, -82);
  const W = '#f7eed9', T = '#e6d4b0', RED = '#c9503a', RD = '#a83f2e', GOLD = '#f0c244';
  const wall = bayTex({ base: W, dark: '#5b6e8c', trim: '#d9c49a', glass: 'rgba(255,255,255,0.35)' });
  const spire = (x, y, z, w, h, c = RED) => { b.frustum(w, w, h, 0.04, c, x, y, z); b.sph(0.35, GOLD, x, y + h + 0.1, z, 1, 1, 1, 6, 5); };
  b.at(0, 0, -98, 0, () => {
    b.tbox(96, 13, 16, wall, 4, 6.5);
    b.box(97, 1.2, 17, T, 0, -0.1, 0); b.box(96.8, 0.6, 16.8, T, 0, 12.6, 0);
    b.prism(16.4, 7, 96, RED, 0, 13.2, 0, PI / 2); b.box(96, 0.4, 0.5, GOLD, 0, 20, 0);
    // river arcade
    const arc = archWall(4, 4.6, 0.8, [[0, 0, 2.6, 3.9, 'point']]);
    for (let i = -12; i < 12; i++) if (Math.abs(i + 0.5) > 3) { b.add(arc, '#efe2c4', i * 4 + 2, 0, 11.2); }
    for (const s of [-1, 1]) { b.box(36, 0.5, 3.6, T, s * 30, 4.6, 9.8); b.box(36, 4, 0.2, '#6b6a70', s * 30, 0.1, 8.5); }
    // buttresses, pinnacles, dormers, chimneys
    for (let i = -12; i <= 12; i++) {
      const x = i * 4; if (Math.abs(x) < 14) continue;
      b.box(0.8, 13.4, 1, T, x, 0, 8.4); pinnacle(b, x, 13.4, 8.4, 0.95, W, W, 5);
      b.box(0.5, 13.4, 0.8, T, x, 0, -8.4);
      if (i % 2) { const dx = x; b.box(1.6, 2, 2.4, W, dx, 14, 6.2); b.prism(2, 1.6, 2.8, RD, dx, 16, 6.2); b.box(0.8, 1, 0.5, '#4a5a78', dx, 14.5, 7.4); }
    }
    // end pavilions with corner towers, and the towers flanking the dome
    for (const s of [-1, 1]) {
      b.at(s * 43, 0, 0, 0, () => {
        b.tbox(11, 18, 19, wall, 3.7, 6); b.box(11.8, 0.7, 19.8, T, 0, 17.8, 0);
        b.frustum(11, 19, 6, 0.45, RED, 0, 18.5, 0); b.box(5, 0.5, 8.6, GOLD, 0, 24.3, 0);
        for (const x of [-5, 5]) { b.box(2.4, 21, 2.4, W, x, 0, 9.4); b.box(2.9, 0.6, 2.9, T, x, 21, 9.4); spire(x, 21.6, 9.4, 2.3, 7); for (const y of [4, 10, 16]) b.box(0.7, 3, 0.5, '#5b6e8c', x, y, 10.6); }
        pinnacle(b, 0, 18.5, 9.4, 1.1, W);
      });
      b.at(s * 22, 0, 4, 0, () => {
        for (const x of [-2.4, 2.4]) { b.tbox(3.6, 25, 5, wall, 3.6, 5, x, 0, 3); b.box(4.1, 0.6, 5.5, T, x, 25, 3); for (const [dx, dz] of [[-1.5, 1], [1.5, 1], [-1.5, 5], [1.5, 5]]) pinnacle(b, x + dx, 25.6, dz, 0.6, W, W, 4); spire(x, 25.6, 3, 2.8, 9); }
      });
    }
    // middle block
    b.tbox(26, 18, 20.4, wall, 4.3, 6); b.box(26.8, 0.8, 21.2, T, 0, 17.6, 0);
    for (let i = -3; i <= 3; i++) { if (i) b.box(0.8, 18.5, 1, T, i * 3.7, 0, 10.5); pinnacle(b, i * 3.7, 18.4, 10.2, 1, W, W, 5); }
    b.add(archWall(9, 11, 1, [[-2.8, 0, 2, 8, 'point'], [0, 0, 2.4, 9, 'point'], [2.8, 0, 2, 8, 'point']]), '#fff6e2', 0, 0, 11.9);
    b.prism(9.6, 4, 1.6, RED, 0, 11, 11.4); b.box(8.6, 9.6, 0.2, '#4a4658', 0, 0, 10.6);
    for (const x of [-12.6, 12.6]) { b.box(2, 22, 2, W, x, 0, 10); spire(x, 22, 10, 2, 7); }
    // drum and dome
    b.cyl(8.2, 8.6, 6.6, W, 0, 18.2, 0, 16); b.cyl(9, 9, 0.6, T, 0, 24.4, 0, 16); b.cyl(9, 9, 0.5, T, 0, 18.6, 0, 16);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * PI * 2 + PI / 16;
      b.at(0, 0, 0, a, () => { b.add(archSlab(1.6, 4.4, 0.3, 'point', 3), '#5b6e8c', 0, 19.4, 8.5); b.box(0.8, 6.5, 1.1, T, 1.68, 18.2, 8.5); });
      b.at(0, 0, 0, a + PI / 16, () => pinnacle(b, 0, 24.6, 8.6, 0.8, W, W, 5));
    }
    const prof = [[7.9, 0], [8.1, 2.5], [7.3, 6], [5.4, 9.2], [2.8, 11.6], [1.4, 12.6]];
    b.lathe(prof, RED, 0, 24.8, 0, 16);
    for (let i = 0; i < 16; i++) b.at(0, 24.8, 0, i / 16 * PI * 2, () => b.path(prof.map(([r, y]) => [r * 1.02, y, 0]), 0.35, '#f2dcae'));
    for (let i = 0; i < 8; i++) b.at(0, 27.6, 0, i / 8 * PI * 2, () => { b.box(1, 1.4, 1, W, 0, 0, 7.8); b.cone(0.75, 1.2, RD, 0, 1.4, 7.8, 4, PI / 4); });
    b.cyl(1.5, 1.7, 3, W, 0, 37.2, 0, 8); b.cyl(2, 2, 0.4, T, 0, 40.2, 0, 8); b.cone(1.5, 7, RED, 0, 40.6, 0, 8); b.sph(0.4, GOLD, 0, 47.4, 0); b.box(0.16, 1.8, 0.16, GOLD, 0, 47.6, 0);
    for (let x = -70; x <= 70; x += 7) if (Math.abs(x) > 52) farTree(b, x, 6 + (x % 3), 1.1);
  });
  b.flush(far, { shadow: false });
  const r = new Build();
  boat(r, -34, -52, 0.1, '#e8f1f5', '#ffffff', 1.1); boat(r, 23, -66, PI - 0.1, '#d9502e', '#fff6df', 0.8);
  r.flush(far, { shadow: false });

  // Andrássy: chestnut trees, the yellow tram, a Christmas tree where Anja starts
  const p = new Build();
  p.props(g, (t) => {
    for (let x = -26; x <= 26; x += 10) for (const z of [-9, 9]) { if (Math.abs(x) < 6 && z < 0) continue; PROPS.tree(t, x, z, 'round', 0.85); obstacle(x, z, 0.5); }
    PROPS.tree(t, 16, 14, 'xmas'); obstacle(16, 14, 2.2);
    for (const x of [-9, 9]) PROPS.bench(t, x, -19.4, 0);
  });
  p.at(-14, 0, 2, 0, () => {
    p.box(14, 1.5, 2.6, '#f7c81e', 0, 0.45, 0); p.box(14, 0.25, 2.7, '#ffffff', 0, 1.9, 0);
    p.box(13.8, 1.1, 2.4, '#2b4058', 0, 2.1, 0); p.box(14, 0.5, 2.6, '#f7c81e', 0, 3.2, 0); p.box(13.4, 0.35, 2.2, '#e7e2d6', 0, 3.7, 0);
    for (let i = -6; i <= 6; i++) p.box(0.3, 1.1, 2.6, '#f7c81e', i * 1.13, 2.1, 0);
    for (const x of [-4, 0.5, 4.5]) { p.box(1.5, 2.3, 2.72, '#d9a912', x, 0.55, 0); p.box(1.2, 1.1, 2.8, '#9fd0ea', x, 1.7, 0); }
    for (const s of [-1, 1]) { p.box(0.2, 0.9, 1.8, '#9fd0ea', s * 7, 2.2, 0); p.sph(0.2, '*#fff6c8', s * 7.05, 1.1, 0.7, 0.5, 1, 1, 8, 6); p.sph(0.2, '*#fff6c8', s * 7.05, 1.1, -0.7, 0.5, 1, 1, 8, 6); for (const x of [3.6, 5]) p.cyl(0.4, 0.4, 2.2, '#30343c', s * x, -0.75, 0, 10, PI / 2); }
    p.path([[-1.4, 4.05, 0], [0.6, 4.9, 0], [-1, 5.8, 0]], 0.1, '#333'); p.box(0.1, 0.1, 1.8, '#333', -1, 5.75, 0);
    p.box(3, 0.7, 2.9, '#ffffff', 0, 3.35, 0); p.box(2.7, 0.45, 3, '#c9361f', 0, 3.48, 0);
  });
  p.flush(g);
  for (const x of [-6, 0, 6]) obstacle(-14 + x, 2, 1.7);
}

// ------------------------------------------------------------------ Mexico City
function mexico({ g, obstacle, animated }) {
  plane(g, 60, 34, '#dccdb0', 0, -0.12, -47);
  const C = '#dcc89e', D = '#c6ad7e', LT = '#f0e2c0', DK = '#5e4a38', GOLD = '#e9b94a';
  const wall = bayTex({ base: C, dark: '#54433a', trim: LT, kind: 'round' }), blocks = stoneTex(C);
  const b = new Build();
  const cross = (x, y, z, s = 1) => { b.box(0.2 * s, 2 * s, 0.2 * s, '#4a3a2a', x, y, z); b.box(1.2 * s, 0.2 * s, 0.22 * s, '#4a3a2a', x, y + 1.3 * s, z); };
  const column = (x, y, z, h, r = 0.45, c = LT) => { b.cyl(r * 0.88, r, h - r * 1.6, c, x, y + r * 0.8, z, 8); b.box(r * 2.5, r * 0.8, r * 2.5, c, x, y, z); b.box(r * 2.6, r * 0.8, r * 2.6, c, x, y + h - r * 0.8, z); };
  b.at(0, 0, -44, 0, () => {
    b.box(42, 0.5, 8, '#cdb98f', 0, -0.1, 12); b.box(40, 0.5, 6.6, '#d9c69e', 0, 0.4, 11.6);
    b.tbox(39, 18, 22, blocks, 5, 5); b.box(40, 0.8, 22.8, LT, 0, 17.6, 0);
    for (let z = -9; z <= 5; z += 4.6) for (const s of [-1, 1]) { b.box(1.6, 15, 1.4, D, s * 20, 0, z); pinnacle(b, s * 20, 15, z, 0.9, C); }
    // facade: three portals in two storeys
    b.box(23.4, 19, 1, C, 0, 0, 11);
    for (const [x, w, h] of [[-7.4, 6, 14.6], [0, 8, 18.2], [7.4, 6, 14.6]]) {
      b.add(archWall(w, h, 1.2, [[0, 0.9, w * 0.5, 7.2, 'round'], [0, 10.6, w * 0.34, 3, 'round']]), x ? '#e6d3a8' : LT, x, 0, 12.9);
      b.box(w * 0.56, 8, 0.2, '#6b4226', x, 0.8, 11.65); for (const s of [-1, 1]) b.box(w * 0.02, 6.6, 0.12, '#3d2516', x + s * 0.12, 0.9, 11.85);
      b.box(w * 0.4, 3.4, 0.2, '#48556a', x, 10.4, 11.65); b.box(w + 0.6, 0.6, 1.7, '#fff3d6', x, 9, 12.8); b.box(w + 0.6, 0.7, 1.7, '#fff3d6', x, h, 12.8);
      for (const s of [-1, 1]) for (const q of [0.36, 0.47]) { column(x + s * w * q, 0.8, 13.2, 8.2, 0.34, '#fff3d6'); column(x + s * w * q, 9.6, 13.1, h - 9.6, 0.28, '#fff3d6'); }
      b.cyl(w * 0.15, w * 0.15, 0.3, '#f7e8c4', x, 8.1, 13, 12, PI / 2);
      for (const s of [-1, 1]) { b.cyl(0.3, 0.4, 1.4, '#fffaf0', x + s * w * 0.22, 10, 13.1, 6); b.sph(0.28, '#fffaf0', x + s * w * 0.22, 11.6, 13.1, 1, 1, 1, 6, 5); }
      if (x) b.prism(w, 2.4, 1.4, '#fff3d6', x, h + 0.7, 12.7);
    }
    // clock and the three Virtues
    b.box(7, 4.6, 1.6, LT, 0, 18.9, 11.8); b.box(5, 2, 1.6, LT, 0, 23.5, 11.8); b.cyl(1.7, 1.7, 0.4, '#fffaf0', 0, 19.4, 12.7, 20, PI / 2); b.torus(1.75, 0.2, GOLD, 0, 21.1, 13, 0, 0, 0, 20);
    b.cyl(1.7, 1.7, 0.5, '#fffaf0', 0, 20.85, 12.55, 20, PI / 2); b.beam([0, 21.1, 12.92], [0, 22.3, 12.92], 0.16, '#222'); b.beam([0, 21.1, 12.92], [0.8, 20.6, 12.92], 0.16, '#222');
    for (const [x, y] of [[-2.9, 23.5], [0, 25.5], [2.9, 23.5]]) { b.cyl(0.3, 0.6, 1.8, '#fffaf0', x, y, 11.8, 7); b.sph(0.36, '#fffaf0', x, y + 2.1, 11.8, 1, 1, 1, 7, 5); }
    for (let i = -11; i <= 11; i++) if (Math.abs(i) > 3) { b.cyl(0.18, 0.26, 1.2, '#fff3d6', i, 18.4, 11.2, 5); } b.box(23, 0.3, 0.6, '#fff3d6', 0, 19.6, 11.2);
    // bell towers
    for (const s of [-1, 1]) b.at(s * 16, 0, 6, 0, () => {
      b.tbox(9, 22, 9, blocks, 4.5, 5.5); for (const x of [-4.1, 4.1]) b.box(1.3, 22, 1, LT, x, 0, 4.4);
      b.box(1.8, 3.4, 0.4, DK, 0, 13, 4.6); b.box(2.6, 0.4, 0.9, LT, 0, 16.6, 4.6); b.cyl(1.3, 1.3, 0.4, DK, 0, 6, 4.5, 14, PI / 2); b.torus(1.4, 0.25, LT, 0, 6.2, 4.75, 0, 0, 0, 16);
      b.box(10, 0.9, 10, '#fff3d6', 0, 22, 0);
      const tier = (y, w, h, n) => {
        b.box(w * 0.5, h, w * 0.5, '#5b4a3a', 0, y, 0);
        const hs = n === 3 ? [[-w * 0.29, 0.6, w * 0.17, h - 1.6, 'round'], [0, 0.6, w * 0.2, h - 1.2, 'round'], [w * 0.29, 0.6, w * 0.17, h - 1.6, 'round']] : [[-w * 0.2, 0.6, w * 0.24, h - 1.4, 'round'], [w * 0.2, 0.6, w * 0.24, h - 1.4, 'round']];
        const gw = archWall(w, h, 0.7, hs, 4);
        for (let k = 0; k < 4; k++) b.at(0, y, 0, k * PI / 2, () => { b.add(gw, '#e9d7ad', 0, 0, w / 2 - (k % 2) * 0.06); for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) b.cyl(0.35, 0.35, h, '#fff3d6', x, 0, w / 2 - 0.1, 6); for (const x of hs) b.lathe([[0.5, 0], [0.42, 0.3], [0.3, 0.8], [0.01, 1]], GOLD, x[0], h * 0.5, w / 2 - 0.5, 6); });
        b.box(w + 1.2, 0.6, w + 1.2, '#fff3d6', 0, y + h, 0);
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.cyl(0.2, 0.4, 1, LT, x * w / 2, y + h + 0.6, z * w / 2, 6); b.sph(0.35, LT, x * w / 2, y + h + 1.8, z * w / 2, 1, 1.3, 1, 6, 5); }
      };
      tier(22.9, 8, 7, 3); tier(30.5, 6, 5.4, 2);
      // the famous bell-shaped caps
      b.lathe([[3.3, 0], [3.35, 0.6], [2.7, 1.6], [2.2, 3.4], [1.9, 4.6], [1.2, 5.6], [0.5, 6.1], [0.01, 6.2]], '#e8ddc2', 0, 36.5, 0, 16);
      for (let i = 0; i < 8; i++) b.at(0, 36.5, 0, i * PI / 4, () => b.path([[3.4, 0.5, 0], [2.75, 1.6, 0], [2.25, 3.4, 0], [1.95, 4.6, 0], [1.2, 5.65, 0]], 0.25, '#fffaf0'));
      b.sph(0.6, GOLD, 0, 43, 0, 1, 1, 1, 8, 6); cross(0, 43.5, 0, 1.2);
    });
    // main dome
    b.cyl(6, 6.4, 4, LT, 0, 18, -4, 8); for (let i = 0; i < 8; i++) b.at(0, 18.4, -4, i * PI / 4 + PI / 8, () => b.add(archSlab(1.8, 2.9, 0.4, 'round', 4), '#48556a', 0, 0, 5.95));
    b.cyl(6.8, 6.8, 0.6, '#fff3d6', 0, 22, -4, 16); b.lathe([[6.3, 0], [6.1, 2], [4.8, 4.6], [2.4, 6.6], [1.2, 7.2]], '#efb04a', 0, 22.6, -4, 16);
    for (let i = 0; i < 8; i++) b.at(0, 22.6, -4, i * PI / 4, () => b.path([[6.4, 0, 0], [6.2, 2, 0], [4.9, 4.6, 0], [2.5, 6.6, 0]], 0.4, '#fff3d6'));
    b.cyl(1.1, 1.2, 3.4, LT, 0, 29.6, -4, 8); b.sph(1.3, '#efb04a', 0, 33, -4, 1, 0.8, 1, 10, 6); cross(0, 34, -4);
    // Sagrario chapel next door
    b.at(26.5, 0, 3, 0, () => { b.box(11, 11, 14, '#b5563f', 0, 0, 0); b.box(5, 14, 1, '#f0e2c0', 0, 0, 7.2); b.frustum(5, 1, 3.4, 0.4, '#f0e2c0', 0, 14, 7.2); b.add(archSlab(2.4, 5, 0.4, 'round'), '#6b4226', 0, 0, 7.95); for (const x of [-2, -1.6, 1.6, 2]) b.cyl(0.18, 0.22, 11, '#fff3d6', x, 0, 7.9, 6); b.box(1.2, 1.6, 0.3, '#48556a', 0, 8, 7.75); for (const x of [-4, 4]) b.box(2, 3, 0.3, LT, x, 4, 7.05); b.lathe([[2.4, 0], [2.2, 1.2], [1.2, 2.4], [0.01, 2.8]], '#efb04a', 0, 11, 0, 12); });
  });
  b.flush(g);

  // Giant flag in the middle of the square
  const p = new Build();
  p.cyl(0.3, 0.45, 26, '#e6e6e6', 0, 0, 0, 12); p.sph(0.55, GOLD, 0, 26.2, 0); obstacle(0, 0, 1.4);
  p.cyl(2, 2, 0.4, '#cbb994', 0, 0, 0, 8); p.cyl(1.5, 1.7, 0.4, '#dccba6', 0, 0.4, 0, 8); p.cyl(0.8, 1, 0.5, '#b8452f', 0, 0.8, 0, 8);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 6, 20, 2), texMat(canvasTex(512, 300, (c, w, h) => {
    c.fillStyle = '#006847'; c.fillRect(0, 0, w / 3, h); c.fillStyle = '#ffffff'; c.fillRect(w / 3, 0, w / 3, h); c.fillStyle = '#ce1126'; c.fillRect(2 * w / 3, 0, w / 3, h);
    const X = w / 2, Y = h / 2;
    c.strokeStyle = '#3f8a3a'; c.lineWidth = 9; c.beginPath(); c.arc(X, Y, 56, 0.15 * PI, 0.85 * PI); c.stroke();
    for (let i = 0; i < 9; i++) { const a = (0.15 + i * 0.0875) * PI; c.fillStyle = i % 2 ? '#2f7a34' : '#5aa845'; c.beginPath(); c.ellipse(X + Math.cos(a) * 56, Y + Math.sin(a) * 56, 11, 5, a + 0.6, 0, PI * 2); c.fill(); }
    c.fillStyle = '#3f9a4a'; for (const [x, y, rx, ry] of [[0, 36, 11, 20], [-18, 30, 8, 14], [18, 30, 8, 14]]) { c.beginPath(); c.ellipse(X + x, Y + y, rx, ry, 0, 0, PI * 2); c.fill(); }
    c.fillStyle = '#7a4a22'; c.beginPath(); c.ellipse(X, Y - 2, 17, 26, 0.25, 0, PI * 2); c.fill();
    c.fillStyle = '#5e3618'; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(X + s * (20 + i * 6), Y - 22 + i * 10, 20 - i * 2, 7, s * (-0.9 + i * 0.35), 0, PI * 2); c.fill(); }
    c.fillStyle = '#8a5a2e'; c.beginPath(); c.arc(X + 6, Y - 32, 11, 0, PI * 2); c.fill(); c.fillStyle = '#f2b632'; c.beginPath(); c.moveTo(X + 14, Y - 36); c.lineTo(X + 30, Y - 29); c.lineTo(X + 14, Y - 25); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X + 9, Y - 35, 3, 0, PI * 2); c.fill();
    c.strokeStyle = '#4fae5a'; c.lineWidth = 6; c.beginPath(); c.moveTo(X + 26, Y - 28); c.bezierCurveTo(X + 50, Y - 10, X + 4, Y + 4, X + 34, Y + 22); c.stroke();
  }), { side: THREE.DoubleSide }));
  fl.position.set(5.3, 22.5, 0); g.add(fl);
  const base = fl.geometry.attributes.position.array.slice();
  animated.push((dt, t) => {
    const q = fl.geometry.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = base[i * 3]; q.array[i * 3 + 2] = Math.sin(x * 0.6 - t * 3) * 0.35 * (x + 5) / 10; }
    q.needsUpdate = true;
  });
  // Papel picado: cut-paper flags
  const cols = ['#ff3d7f', '#ffd23a', '#3db8ff', '#7ddb4a', '#ff8a3d', '#b46bff'];
  const s = new THREE.Shape(); s.moveTo(-0.7, 0.55); s.lineTo(0.7, 0.55); s.lineTo(0.7, -0.4);
  for (let i = 0; i < 5; i++) { s.lineTo(0.56 - i * 0.28, -0.6); s.lineTo(0.42 - i * 0.28, -0.4); } s.lineTo(-0.7, 0.55);
  for (const [x, y, r] of [[0, 0.06, 0.2], [-0.42, 0.24, 0.1], [0.42, 0.24, 0.1], [-0.42, -0.16, 0.1], [0.42, -0.16, 0.1]]) { const h = new THREE.Path(); for (let k = 0; k <= 4; k++) h[k ? 'lineTo' : 'moveTo'](x + Math.cos(k * PI / 2) * r, y + Math.sin(k * PI / 2) * r); s.holes.push(h); }
  const pg = new THREE.ShapeGeometry(s);
  for (const z of [8, 16]) {
    for (const sx of [-1, 1]) { p.cyl(0.12, 0.14, 8.3, '#7a5a3a', sx * 24, 0, z, 6); p.sph(0.3, '#ff3d7f', sx * 24, 8.4, z, 1, 1, 1, 8, 6); obstacle(sx * 24, z, 0.3); }
    const Y = (x) => 8.2 - Math.sin((x + 24) / 48 * PI) * 1.2;
    for (let i = 0; i < 24; i++) { const x = -23 + i * 2; p.beam([x - 1, Y(x - 1), z], [x + 1, Y(x + 1), z], 0.04, '#fff'); p.add(pg, '!' + cols[i % 6], x, Y(x) - 0.62, z, i % 2 ? 0.12 : -0.1); }
  }
  p.props(g, (t) => { for (const x of [-18, 18]) { PROPS.bench(t, x, -18, x < 0 ? PI / 2 : -PI / 2); } });
  for (const x of [-18, 18]) { // round planters beside the square
    p.cyl(1.5, 1.3, 0.7, '#c9603c', x * 1.22, 0, -18, 12); p.sph(1.3, '#4f9e48', x * 1.22, 0.9, -18, 1, 0.6, 1, 10, 6);
    for (let i = 0; i < 8; i++) p.sph(0.22, cols[i % 6], x * 1.22 + Math.cos(i * 0.8) * 1, 1.45, -18 + Math.sin(i * 0.8) * 1, 1, 1, 1, 6, 5);
  }
  p.flush(g);
}

// ------------------------------------------------------------------ Paris
function paris({ g, far, farOwn, obstacle }) {
  plane(far, 60, 120, '#86c96f', 0, -0.12, -90); plane(far, 12, 118, '#ead9b2', 0, -0.06, -90);
  for (const s of [-1, 1]) plane(farOwn, 60, 120, '#86c96f', s * 60, -0.16, -90);
  const b = new Build();
  const B = '#a9754a', BD = '#8d5f3b', BL = '#bd8a58';
  b.at(0, 0, -88, 0, () => {
    // outer half-width of the tower at height y, and width of one leg
    const O = (y) => y < 20 ? 17 - 7.6 * Math.pow(y / 20, 0.8) : y < 42 ? 9.4 - 4.9 * Math.pow((y - 20) / 22, 0.8) : 4.5 - 3.7 * Math.pow((y - 42) / 29, 0.62);
    const L = (y) => y < 20 ? 6.8 - 2.2 * y / 20 : 4.6 - 1.6 * (y - 20) / 22;
    const lv = [0, 4, 8, 12, 16, 20, 24, 28.5, 33, 37.5, 42];
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const cor = (y) => { const o = O(y), i = o - L(y); return [[o, o], [o, i], [i, i], [i, o]].map(([x, z]) => [sx * x, y, sz * z]); };
      for (let k = 0; k < lv.length - 1; k++) {
        const a = cor(lv[k]), c = cor(lv[k + 1]);
        for (let f = 0; f < 4; f++) { const n = (f + 1) % 4; b.beam(a[f], c[f], k < 5 ? 0.85 : 0.65, B); b.beam(a[f], c[n], 0.32, BD); b.beam(a[n], c[f], 0.32, BD); b.beam(c[f], c[n], 0.45, BL); }
      }
      const o = O(0) - L(0) / 2; b.box(9, 1.8, 9, '#d8c8a8', sx * o, -0.3, sz * o); b.box(8, 0.6, 8, '#eadfc6', sx * o, 1.5, sz * o);
    }
    // the arches between the legs
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, k * PI / 2, () => {
      const q = (r, a) => { const y = 5 + Math.sin(a) * r * 1.24; return [Math.cos(a) * r, y, O(Math.max(0, y)) - 0.25]; };
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI, c = (i + 1) / 16 * PI; b.beam(q(10.2, a), q(10.2, c), 0.6, BL); b.beam(q(11.3, a), q(11.3, c), 0.6, BL); b.beam(q(10.2, a), q(11.3, c), 0.24, BD); b.beam(q(11.3, a), q(10.2, c), 0.24, BD); }
    });
    const deck = (y, w, h, n) => {
      b.box(w, h, w, B, 0, y, 0); b.box(w + 1.6, 0.4, w + 1.6, BL, 0, y + h, 0); b.box(w + 1, 0.35, w + 1, BL, 0, y - 0.1, 0);
      for (let k = 0; k < 4; k++) b.at(0, y, 0, k * PI / 2, () => {
        for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w - w / 2; b.add(archSlab(w / n * 0.62, h * 0.72, 0.2, 'round', 3), '#6d472b', x, h * 0.12, w / 2 + 0.22); }
        const e = w / 2 + 0.7; b.beam([-e, h + 1.5, e], [e, h + 1.5, e], 0.14, BL); for (let i = 0; i <= n; i++) b.box(0.12, 1.2, 0.12, BL, -e + i / n * 2 * e, h + 0.4, e);
      });
    };
    deck(19.2, 20, 2, 12); deck(41.6, 10, 1.6, 7);
    b.box(6, 2, 6, '#8d5f3b', 0, 21.6, 0);
    // the upper spire
    const up = []; for (let i = 0; i <= 11; i++) up.push(43.6 + (70.4 - 43.6) * (1 - Math.pow(1 - i / 11, 1.25)));
    for (let k = 0; k < 11; k++) {
      const y0 = up[k], y1 = up[k + 1], o = O(y0), n = O(y1), a = [[o, o], [o, -o], [-o, -o], [-o, o]], c = [[n, n], [n, -n], [-n, -n], [-n, n]];
      for (let f = 0; f < 4; f++) { const h = (f + 1) % 4, A = [a[f][0], y0, a[f][1]], C = [c[f][0], y1, c[f][1]], A2 = [a[h][0], y0, a[h][1]], C2 = [c[h][0], y1, c[h][1]]; b.beam(A, C, 0.6, B); b.beam(A, C2, 0.3, BD); b.beam(A2, C, 0.3, BD); b.beam(C, C2, 0.3, BL); }
    }
    b.box(1, 26, 1, BD, 0, 43.4, 0);
    b.box(3.2, 0.6, 3.2, BL, 0, 70.2, 0); b.box(2.2, 1.8, 2.2, B, 0, 70.8, 0); b.box(2.8, 0.3, 2.8, BL, 0, 72.6, 0); b.sph(0.9, B, 0, 72.9, 0, 1, 0.9, 1, 10, 6); b.cyl(0.12, 0.3, 5.4, BD, 0, 73.5, 0, 6); b.sph(0.5, '*#fff2a8', 0, 73.9, 0, 1, 1, 1, 8, 6);
  });
  // Champ de Mars
  for (let z = -36; z >= -145; z -= 8) for (const s of [-1, 1]) { if (z < -66 && z > -112) continue; farTree(b, s * 12, z, 0.9, '#57ab4c'); b.box(4, 0.8, 5, '#4f9e48', s * 18, -0.1, z); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { b.cyl(1.5, 1.5, 0.5, '#3f8f43', s * 9, -0.1, -40 - i * 5, 10); b.sph(1.1, ['#ff7ab8', '#ffd23a', '#e63946'][i % 3], s * 9, 0.35, -40 - i * 5, 1, 0.5, 1, 8, 5); }
  b.flush(far, { shadow: false });
  const p = new Build();
  p.props(g, (t) => {
    for (let x = -26; x <= 26; x += 9) { if (Math.abs(x) < 5) continue; PROPS.tree(t, x, -11, 'round', 0.8); obstacle(x, -11, 0.5); }
    for (const [x, c] of [[-20, '#e63946'], [-12, '#2a6fdb'], [12, '#e63946'], [20, '#2a6fdb']]) { PROPS.umbrellaTable(t, x, 14, c); obstacle(x, 14, 1.3); }
    PROPS.bench(t, -8, -19.6); PROPS.bench(t, 9, -19.6);
  });
  for (const x of [-20, -12, 12, 20]) { p.cyl(0.1, 0.08, 0.14, '#fff', x + 0.2, 0.83, 14.1, 8); p.sph(0.16, '#d9a14a', x - 0.2, 0.9, 13.9, 1.6, 0.7, 0.8, 8, 5); }
  // Morris advertising column at the back of the pavement
  p.at(-26, 0, 17.3, 0, () => { p.cyl(0.9, 1, 0.5, '#1f4a38', 0, 0, 0, 14); p.cyl(0.85, 0.85, 2.6, '#2a6f52', 0, 0.5, 0, 14); p.cyl(1.1, 1.1, 0.3, '#1f4a38', 0, 3.1, 0, 14); p.lathe([[1.05, 0], [0.9, 0.5], [0.35, 0.9], [0.01, 1.3]], '#2a6f52', 0, 3.4, 0, 14); for (let k = 0; k < 4; k++) p.at(0, 0, 0, k * PI / 2, () => p.box(1, 1.8, 0.1, ['#e63946', '#ffd23a', '#3db8ff', '#ff8ad8'][k], 0, 0.9, 0.86)); });
  p.flush(g);
  obstacle(-26, 17.3, 1.1);
}

// ------------------------------------------------------------------ London
function bigClock() {
  return texMat(canvasTex(512, 512, (c, w) => {
    const R = w / 2; c.translate(R, R);
    c.fillStyle = '#1d3f7a'; c.fillRect(-R, -R, w, w);
    const disc = (r, f) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, r, 0, PI * 2); c.fill(); };
    disc(252, '#e7b93c'); disc(236, '#fffdf2'); disc(232, '#1d3f7a'); disc(226, '#fffdf2');
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i / 60 * PI * 2); c.fillStyle = '#1d3f7a'; c.fillRect(-2.5, -224, 5, i % 5 ? 10 : 22); c.restore(); }
    c.fillStyle = '#152c57'; c.font = "800 48px Georgia, serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { c.save(); c.rotate(i / 12 * PI * 2); c.fillText(n, 0, -176); c.restore(); });
    c.strokeStyle = '#c8a646'; c.lineWidth = 4; for (const r of [145, 100, 52]) { c.beginPath(); c.arc(0, 0, r, 0, PI * 2); c.stroke(); }
    for (let i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * PI * 2 + PI / 12); c.beginPath(); c.moveTo(0, -52); c.lineTo(0, -145); c.stroke(); c.restore(); }
    const hand = (a, l, t) => { c.save(); c.rotate(a); c.fillStyle = '#0f1d38'; c.beginPath(); c.moveTo(-t, 34); c.lineTo(-t * 0.6, -l * 0.7); c.lineTo(0, -l); c.lineTo(t * 0.6, -l * 0.7); c.lineTo(t, 34); c.fill(); c.restore(); };
    hand(PI * 2 * 0.17 * 5 * 0.2, 140, 15); hand(0.05, 212, 9); disc(18, '#0f1d38'); disc(8, '#e7b93c');
  }));
}
function london({ g, obstacle }) {
  plane(g, 60, 40, '#86c96f', 0, -0.12, -50);
  const b = new Build();
  const S = '#ecd294', SD = '#cfae68', SL = '#4a5b72', GOLD = '#f2c23a', LT = '#f8e7b8';
  const wall = bayTex({ base: S, dark: '#5a4e42', trim: LT, glass: 'rgba(160,200,230,0.5)' });
  const shaft = texMat(canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = S; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) { const x = i * 128; c.fillStyle = SD; c.fillRect(x + 14, 20, 100, 216); c.fillStyle = '#e4c683'; c.fillRect(x + 22, 34, 84, 202); c.fillStyle = '#6b5a44'; for (const q of [34, 72]) { c.beginPath(); c.moveTo(x + q, 220); c.lineTo(x + q, 84); c.quadraticCurveTo(x + q + 11, 46, x + q + 22, 84); c.lineTo(x + q + 22, 220); c.fill(); } c.fillStyle = LT; c.fillRect(x + 20, 146, 88, 8); }
    c.fillStyle = LT; c.fillRect(0, 0, w, 16); c.fillStyle = 'rgba(90,60,10,.3)'; c.fillRect(0, 16, w, 5);
  }));
  b.at(10, 0, -48, 0, () => {
    b.box(11, 2.4, 11, S, 0, -0.3, 0); b.box(10.4, 0.8, 10.4, LT, 0, 2.1, 0);
    b.tbox(8.6, 38, 8.6, shaft, 2.9, 4.7, 0, 2.5, 0);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.cyl(0.95, 0.95, 38, S, x * 4.3, 2.4, z * 4.3, 8); for (const y of [8, 16, 24, 32]) b.cyl(1.15, 1.15, 0.5, LT, x * 4.3, y, z * 4.3, 8); }
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, k * PI / 2, () => { for (const x of [-1.45, 0, 1.45]) b.box(0.4, 37.5, 0.5, LT, x, 2.6, 4.35); b.add(archSlab(2.2, 3.6, 0.5, 'point'), k === 0 ? '#6b4a2c' : '#6b5a44', 0, 2, 4.95); });
    for (const y of [12, 21, 30]) b.box(9.1, 0.5, 9.1, LT, 0, y, 0);
    // corbels under the clock stage
    b.box(9.8, 0.8, 9.8, LT, 0, 38.4, 0); b.box(10.4, 0.9, 10.4, S, 0, 39.1, 0);
    b.box(10.8, 9.2, 10.8, S, 0, 40, 0);
    const ct = bigClock(), face = new THREE.CircleGeometry(3.85, 40);
    for (let k = 0; k < 4; k++) b.at(0, 44.6, 0, k * PI / 2, () => {
      b.box(8.8, 8.4, 0.3, '#24508f', 0, -4.2, 5.45); b.add(face, ct, 0, 0, 5.8); b.torus(3.95, 0.28, GOLD, 0, 0, 5.75, 0, 0, 0, 36);
      for (const s of [-1, 1]) { b.box(0.5, 8.6, 0.6, GOLD, s * 4.4, -4.3, 5.5); b.box(9, 0.45, 0.6, GOLD, 0, s * 4.15 - 0.2, 5.5); for (const u of [-1, 1]) b.sph(0.6, GOLD, s * 3.5, u * 3.4, 5.6, 1, 1, 0.4, 8, 6); }
      for (let i = 0; i < 9; i++) b.box(0.6, 0.6, 0.3, i % 2 ? '#f7f2e0' : '#24508f', -4 + i, -5.1, 5.5);
    });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.cyl(0.9, 0.9, 10, S, x * 5.4, 39.5, z * 5.4, 8); pinnacle(b, x * 5.4, 49.4, z * 5.4, 1.1, LT, GOLD, 6); }
    b.box(11.8, 0.7, 11.8, LT, 0, 49, 0);
    // belfry
    const bel = archWall(9, 4.6, 0.6, [-3.5, -2.1, -0.7, 0.7, 2.1, 3.5].map((x) => [x, 0.5, 0.95, 3.6, 'point']), 3);
    b.box(7.4, 4.6, 7.4, '#3b3128', 0, 49.6, 0); for (let k = 0; k < 4; k++) b.at(0, 49.7, 0, k * PI / 2, () => b.add(bel, S, 0, 0, 4.5 - (k % 2) * 0.06));
    b.box(9.8, 0.6, 9.8, GOLD, 0, 54.2, 0);
    // roof: two stages with a gilded lantern
    b.frustum(9.2, 9.2, 5.6, 0.56, SL, 0, 54.8, 0);
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, k * PI / 2, () => {
      for (const [x, y] of [[-2, 55.4], [0, 55.4], [2, 55.4], [-1, 57.6], [1, 57.6]]) { const d = 4.35 - (y - 55) * 0.36; b.box(0.8, 1.2, 0.9, GOLD, x, y, d); b.box(0.45, 0.8, 0.2, '#22303f', x, y + 0.15, d + 0.45); b.prism(1, 0.7, 1, GOLD, x, y + 1.2, d); }
      b.beam([4.6, 54.9, 4.6], [2.6, 60.4, 2.6], 0.3, GOLD);
    });
    b.box(5.6, 0.5, 5.6, GOLD, 0, 60.3, 0); b.box(3, 2.4, 3, '#3b3128', 0, 60.8, 0);
    const lan = archWall(4.4, 2.4, 0.3, [-1.5, -0.5, 0.5, 1.5].map((x) => [x, 0.2, 0.66, 1.9, 'point']), 3);
    for (let k = 0; k < 4; k++) b.at(0, 60.8, 0, k * PI / 2, () => b.add(lan, GOLD, 0, 0, 2.2 - (k % 2) * 0.06));
    b.box(5, 0.4, 5, GOLD, 0, 63.2, 0); b.frustum(4.8, 4.8, 7, 0.07, SL, 0, 63.6, 0);
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, k * PI / 2, () => { b.beam([2.4, 63.6, 2.4], [0.2, 70.6, 0.2], 0.22, GOLD); b.box(0.7, 1, 0.6, GOLD, 0, 64.2, 2.05); });
    b.cyl(0.12, 0.25, 2, GOLD, 0, 70.4, 0, 6); b.sph(0.5, GOLD, 0, 71.2, 0, 1, 1, 1, 8, 6); b.box(0.14, 1.6, 0.14, GOLD, 0, 71.6, 0); b.box(1, 0.14, 0.14, GOLD, 0, 72.5, 0);
  });
  // Palace of Westminster
  b.at(-13.5, 0, -50, 0, () => {
    b.tbox(33, 15, 10, wall, 3.3, 5); b.box(33.6, 0.6, 10.6, LT, 0, 14.6, 0); b.box(33.6, 1, 10.6, SD, 0, -0.2, 0);
    b.prism(8, 4, 33, SL, 0, 15.2, 0, PI / 2);
    for (let i = 0; i <= 10; i++) { const x = -16.5 + i * 3.3; b.box(0.7, 15.6, 0.9, LT, x, 0, 5.2); pinnacle(b, x, 15.4, 5.2, i % 2 ? 0.8 : 1.1, LT, S, 5); if (i < 10) { b.box(1, 0.9, 0.4, S, x + 1.1, 15.2, 5.1); b.box(1, 0.9, 0.4, S, x + 2.3, 15.2, 5.1); } }
    for (const x of [-15, -5]) { b.box(4, 21, 4, S, x, 0, 2.6); b.box(4.6, 0.6, 4.6, LT, x, 21, 2.6); for (const [u, v] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) pinnacle(b, x + u, 21.4, 2.6 + v, 0.8, LT, GOLD, 5); b.frustum(3.6, 3.6, 4, 0.1, SL, x, 21.6, 2.6); for (const y of [7, 14]) b.add(archSlab(1.6, 4.4, 0.3, 'point'), '#5a4e42', x, y, 4.8); }
  });
  // New Palace Yard railings and hedges
  b.box(44, 0.9, 1, '#4f9e48', -8, -0.12, -39.5); for (let x = -28; x <= 14; x += 4) farTree(b, x - 2, -36.5, 0.55, '#57ab4c', -0.1);
  b.flush(g);
  const p = new Build();
  p.props(g, (t) => { PROPS.bus(t, -12, 2.5, PI / 2); PROPS.car(t, 16, -2.5, -PI / 2, '#1d1d1f', false); PROPS.phonebox(t, 12, 16); });
  for (const x of [-15, -12, -9]) obstacle(x, 2.5, 1.5);
  for (const x of [14.5, 17.5]) obstacle(x, -2.5, 1.2);
  obstacle(12, 16, 1);
  // pillar box and bunting
  p.cyl(0.42, 0.45, 1.5, '#d9262c', 9.6, 0, 17.4, 14); p.cyl(0.5, 0.5, 0.15, '#b81d22', 9.6, 1.5, 17.4, 14); p.sph(0.46, '#d9262c', 9.6, 1.62, 17.4, 1, 0.35, 1, 12, 6); p.box(0.5, 0.08, 0.1, '#1a1a1a', 9.6, 1.25, 16.98); obstacle(9.6, 17.4, 0.6);
  for (const x of [-24, 0, 24]) { p.cyl(0.1, 0.12, 9, '#30343c', x, 0, 18.9, 6); p.sph(0.2, GOLD, x, 9.1, 18.9, 1, 1, 1, 6, 5); }
  for (const x of [-12, 12]) for (let i = 0; i < 16; i++) { const u = (i + 0.5) / 16, X = x - 12 + u * 24, y = 8.6 - Math.sin(u * PI) * 1.4; p.cone(0.5, 0.9, ['#d9262c', '#ffffff', '#24508f'][i % 3], X, y - 0.9, 18.9, 3, i % 2); }
  p.flush(g);
}

// ------------------------------------------------------------------ New York
function newyork({ g, far, obstacle }) {
  water(far, 230, 189, 145, -0.2, -65.5);
  const b = new Build();
  const G = '#6cc7ab', GD = '#4fa88f', GL = '#86dcc1', ST = '#d3c5a4', SL = '#e8dcc0', SD = '#b3a582', GOLD = '#f2c23a';
  b.at(92, 0, -10, -PI / 2, () => {
    b.cyl(22, 23, 1.2, '#b9ab8c', 0, -0.9, 0, 32); b.cyl(21.4, 21.4, 0.3, '#7fca6a', 0, 0.3, 0, 32);
    for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; if (Math.abs(Math.sin(a / 1)) > 0.75 && Math.sin(a) > 0) continue; farTree(b, Math.cos(a) * 19.6, Math.sin(a) * 19.6, 0.65, i % 2 ? '#4f9e48' : '#5fb053', 0.5); }
    // eleven-point star fort
    const s = new THREE.Shape(); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2 + PI / 2, r = i % 2 ? 11 : 14.4; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    b.add(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }), '#bfb08c', 0, 0.2, 0, -PI / 2);
    b.add(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }), SL, 0, 3.2, 0, -PI / 2, 0, 0, 1.03, 1.03, 1);
    // pedestal
    b.frustum(11.4, 11.4, 2.4, 0.86, ST, 0, 3.4, 0); b.frustum(8.8, 8.8, 9, 0.88, ST, 0, 5.8, 0);
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, k * PI / 2, () => {
      b.box(5, 4.4, 0.5, '#6f6450', 0, 9.2, 4); for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) b.cyl(0.32, 0.36, 4.4, SL, x, 9.2, 4.35, 8);
      b.box(6.4, 0.6, 0.9, SL, 0, 13.6, 4.2); b.add(archSlab(1.6, 2.6, 0.4, 'round'), '#6f6450', 0, 5.8, 4.55); for (const x of [-3.9, 3.9]) for (const y of [6.4, 7.6]) b.cyl(0.55, 0.55, 0.3, SL, x * 0.8, y, 4.45, 10, PI / 2);
    });
    b.box(9.4, 0.8, 9.4, SL, 0, 14.4, 0); b.frustum(7.6, 7.6, 1.6, 0.88, ST, 0, 15.2, 0); b.box(6.6, 0.5, 6.6, SL, 0, 16.6, 0);
    // robe with real folds, leaning into the stride
    const N = 40;
    b.surf((u, v) => {
      const a = u * PI * 2, y = 17 + v * 12.6;
      let r = 3.0 - 1.0 * Math.pow(v, 0.8) + (v > 0.7 ? (v - 0.7) * 0.9 : 0);
      r *= 1 + (0.085 * (1 - v * 0.75)) * Math.sin(a * 11 + v * 2.2) + 0.03 * Math.sin(a * 5 - v * 5);
      if (v > 0.93) r *= 1 - (v - 0.93) * 2.5;
      return [Math.cos(a) * r * 1.02, y, Math.sin(a) * r * 0.88];
    }, N, 14, G);
    // stola draped over her left shoulder and across the waist
    for (let k = 0; k < 6; k++) b.surf((u, v) => { const t = u, a = -0.35 + t * PI * 1.05, r = 2.35 + 0.15 * k * 0.2 + Math.sin(v * PI) * 0.28; return [Math.cos(a) * r, 22 + k * 0.62 + (1 - t) * 3.2 + v * 0.75, Math.sin(a) * r * 0.9 + 0.1]; }, 12, 3, k % 2 ? '!' + GL : '!' + GD);
    b.surf((u, v) => [2.1 + Math.sin(u * 14) * 0.12, 28.5 - v * 9, (u - 0.5) * 2.4 + 0.5], 8, 4, '!' + GD);
    b.cyl(0.8, 1.05, 1.6, G, 0, 29, 0, 12); b.sph(2.1, G, 0, 28.6, 0, 1.12, 0.5, 0.8, 16, 8);
    // head
    b.sph(1.28, GL, 0, 31.4, 0.15, 0.92, 1.18, 1, 18, 14); b.sph(1.32, GD, 0, 31.7, -0.3, 1.05, 1.1, 0.95, 14, 10); b.sph(0.6, GD, 0, 31, -1.4, 1.1, 0.9, 0.8, 10, 7);
    b.cone(0.22, 0.75, GL, 0, 31.05, 1.42, 4); b.box(0.34, 0.6, 0.35, GL, 0, 31.2, 1.28); b.box(0.5, 0.13, 0.2, '#3c8d76', 0, 30.75, 1.3);
    for (const x of [-0.42, 0.42]) { b.sph(0.2, '#3c8d76', x, 31.6, 1.2, 1.3, 0.7, 0.5, 8, 6); b.box(0.62, 0.12, 0.3, GD, x, 31.85, 1.25, 0, 0, -x * 0.3); }
    for (const x of [-1, 1]) for (let i = 0; i < 4; i++) b.sph(0.36, GD, x * (1.12 + 0.02 * i), 32.1 - i * 0.5, 0.35 - i * 0.2, 1, 1, 1, 7, 5);
    // crown: diadem band with windows and seven long rays
    b.add(new THREE.CylinderGeometry(1.75, 1.45, 0.9, 20, 1, true, -PI / 2, PI), '!' + G, 0, 32.75, 0);
    for (let i = -4; i <= 4; i++) { const a = i * 0.33; b.box(0.28, 0.4, 0.4, '#2f6f5e', Math.sin(a) * 1.62, 32.6, Math.cos(a) * 1.62, a); }
    b.torus(1.8, 0.16, GL, 0, 33.2, 0, PI / 2, 0, 0, 20);
    for (let i = -3; i <= 3; i++) { const a = i / 3 * PI * 0.5, up = 0.8, d = [Math.sin(a) * Math.cos(up) , Math.sin(up) , Math.cos(a) * Math.cos(up) * 0.55]; const l = Math.hypot(...d), q = [Math.sin(a) * 1.55, 33.1, Math.cos(a) * 1.4]; b.rod(q, [q[0] + d[0] / l * 3.1, q[1] + d[1] / l * 3.1, q[2] + d[2] / l * 3.1], 0.3, 0.02, GL, 6); }
    // right arm with a draped sleeve, torch with gallery and flame
    b.rod([-1.7, 28.4, 0], [-2.7, 30.6, 0.2], 1.0, 1.05, G, 10); b.rod([-2.6, 30.2, 0.2], [-2.9, 33.4, 0.3], 1.05, 0.62, G, 10); b.rod([-2.85, 33, 0.3], [-3.1, 36.4, 0.4], 0.5, 0.36, GL, 10);
    for (let i = 0; i < 5; i++) b.torus(0.98 - i * 0.1, 0.16, i % 2 ? GD : GL, -2.58 - i * 0.07, 30.4 + i * 0.6, 0.22, PI / 2 - 0.1, 0.1, 0, 12, PI * 2, 5);
    b.surf((u, v) => [-1.6 - u * 1.2 + Math.sin(v * 9) * 0.06, 30.4 - v * (4.2 - u * 2.6), 0.2 + Math.sin(v * 7 + u * 3) * 0.12], 5, 6, '!' + GD);
    b.sph(0.46, GL, -3.15, 36.6, 0.42, 1, 1.1, 1, 10, 8);
    b.lathe([[0.16, -1.4], [0.22, 0], [0.5, 0.7], [0.62, 1.2], [1.15, 1.35], [1.15, 1.6], [0.6, 1.7]], G, -3.2, 36.9, 0.44, 14);
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; b.box(0.07, 0.5, 0.07, G, -3.2 + Math.cos(a) * 1.08, 38.5, 0.44 + Math.sin(a) * 1.08); } b.torus(1.08, 0.07, G, -3.2, 39, 0.44, PI / 2, 0, 0, 14, PI * 2, 4);
    b.lathe([[0.55, 0], [0.95, 0.6], [0.85, 1.2], [0.5, 1.9], [0.25, 2.5], [0.01, 3.2]], '*#ffc72e', -3.2, 38.6, 0.44, 10); b.lathe([[0.3, 0], [0.6, 0.6], [0.3, 1.4], [0.01, 2.2]], '*#fff2a0', -3.2, 38.8, 0.95, 8);
    // tablet on the left arm
    b.rod([1.7, 28.3, 0], [2.3, 25.8, 0.4], 1.0, 0.8, G, 10); b.rod([2.3, 25.9, 0.4], [1.9, 25.4, 2], 0.72, 0.45, GL, 10);
    b.add(new THREE.BoxGeometry(1.9, 3.4, 0.5), GL, 2.2, 26.8, 1.9, -0.15, -0.25, -0.28); b.add(new THREE.BoxGeometry(1.4, 0.16, 0.4), '#3c8d76', 2.12, 27, 2.24, -0.15, -0.25, -0.28); b.add(new THREE.BoxGeometry(1.1, 0.16, 0.4), '#3c8d76', 2.2, 26.5, 2.28, -0.15, -0.25, -0.28);
    b.sph(0.45, GL, 2.2, 25.2, 2.2, 1.2, 0.8, 0.9, 8, 6);
  });
  boat(b, 48, 8, 0.3 + PI / 2, '#f58a1f', '#fff3d8', 1.2); boat(b, 64, -58, 1.2, '#e8f1f5', '#ffffff', 1);
  for (const [x, z] of [[52, -30], [70, 22], [120, -40]]) { b.box(3.4, 0.7, 1.2, '#ffffff', x, -0.3, z); b.cone(1.8, 6, '#ffffff', x, 0.6, z, 3, 0.4); b.cyl(0.07, 0.07, 6.8, '#7a5a3a', x, 0, z, 5); }
  // far skyline on the Jersey shore
  for (let i = 0; i < 20; i++) { const z = -150 + i * 9, h = 8 + ((i * 37) % 17); b.box(8, h, 8, ['#a8bfd6', '#c2d0de', '#b8c4cf'][i % 3], 225 + (i % 3) * 5, -0.3, z); }
  b.flush(far, { shadow: false });
  const p = new Build();
  p.props(g, (t) => { PROPS.car(t, -14, -2.5, PI / 2); PROPS.car(t, 2.5, 16, 0); PROPS.car(t, -2.5, 24, PI, '#f5c518'); });
  obstacle(-15.5, -2.5, 1.2); obstacle(-12.5, -2.5, 1.2);
  obstacle(2.5, 14.5, 1.2); obstacle(2.5, 17.5, 1.2);
  obstacle(-2.5, 22.5, 1.2); obstacle(-2.5, 25.5, 1.2);
  // hot dog cart and a hydrant by the kerb
  p.at(12, 0, 17.5, 0, () => { p.box(2.4, 1, 1.2, '#e8e8ea', 0, 0.5, 0); p.box(2.5, 0.15, 1.3, '#c0c4cc', 0, 1.5, 0); p.box(2.2, 0.5, 0.1, '#e63946', 0, 0.75, -0.66); p.cyl(0.05, 0.05, 1.5, '#555', 0, 1.6, 0, 6); p.cone(1.6, 0.6, '#ffd23a', 0, 2.9, 0, 8); p.cone(1.15, 0.45, '#e63946', 0, 3.1, 0, 8); for (const x of [-0.8, 0.8]) p.cyl(0.35, 0.35, 1.3, '#222', x, -0.3, 0, 10, PI / 2); });
  obstacle(12, 17.5, 1.5);
  p.cyl(0.22, 0.26, 0.8, '#e63946', -12, 0, 17.4, 8); p.sph(0.24, '#e63946', -12, 0.85, 17.4, 1, 0.8, 1, 8, 6); p.box(0.75, 0.18, 0.18, '#e63946', -12, 0.5, 17.4); obstacle(-12, 17.4, 0.4);
  p.flush(g);
}

export const ROW0 = { budapest, mexico, paris, london, newyork };
