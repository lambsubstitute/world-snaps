// Merged geometry for landmarks. Every plain-coloured part added to a Build ends
// up in one mesh with vertex colours; textured parts get one mesh per material.
// Colours: '#rrggbb' = toon, '!#rrggbb' = toon double-sided, '*#rrggbb' = unlit.
import * as THREE from 'three';
import { mat, canvasTex, texMat } from './kit.js';

export const PI = Math.PI;
const VC = mat('#ffffff', { vertexColors: true });
const VCD = mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
const VCB = new THREE.MeshBasicMaterial({ vertexColors: true });
export const VC_NOFOG = mat('#ffffff', { vertexColors: true, fog: false });

const UP = new THREE.Vector3(0, 1, 0);
const tv = new THREE.Vector3(), tn = new THREE.Vector3(), tc = new THREE.Color();
const geoCache = new Map();
const cached = (k, f) => { if (!geoCache.has(k)) geoCache.set(k, f()); return geoCache.get(k); };

// Arch outline as a closed path. kind: round | point | keel (Mughal) | rect
export function archPath(P, x, y, w, h, kind = 'round') {
  const p = new P(), r = w / 2;
  p.moveTo(x - r, y); p.lineTo(x + r, y);
  if (kind === 'rect') { p.lineTo(x + r, y + h); p.lineTo(x - r, y + h); }
  else if (kind === 'round') {
    for (let i = 0; i <= 8; i++) { const a = i / 8 * PI; p.lineTo(x + Math.cos(a) * r, y + h - r + Math.sin(a) * r); }
  } else if (kind === 'point') {
    const s = Math.max(y + h * 0.3, y + h - w * 0.9);
    p.lineTo(x + r, s); p.quadraticCurveTo(x + r, s + (y + h - s) * 0.6, x, y + h); p.quadraticCurveTo(x - r, s + (y + h - s) * 0.6, x - r, s);
  } else {
    const s = y + h - w * 0.6;
    p.lineTo(x + r, s); p.bezierCurveTo(x + r, s + w * 0.34, x + r * 0.45, y + h - w * 0.12, x, y + h); p.bezierCurveTo(x - r * 0.45, y + h - w * 0.12, x - r, s + w * 0.34, x - r, s);
  }
  p.lineTo(x - r, y);
  return p;
}
// Solid wall w x h x d, bottom at y=0, front face at z=0, with arch holes [x, y, w, h, kind].
export function archWall(w, h, d, holes, seg = 5) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  for (const o of holes) s.holes.push(archPath(THREE.Path, ...o));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -d);
  return g;
}
// Solid arch-shaped slab, front face at z=0.
export function archSlab(w, h, d, kind = 'round', seg = 6) {
  const g = new THREE.ExtrudeGeometry(archPath(THREE.Shape, 0, 0, w, h, kind), { depth: d, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -d);
  return g;
}

export class Build {
  constructor() { this.b = new Map(); this.m = new THREE.Matrix4(); this.st = []; this.mirror = false; }
  at(x, y, z, ry, fn, s = 1) {
    this.st.push(this.m.clone());
    const q = new THREE.Quaternion().setFromAxisAngle(UP, ry || 0);
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
    fn(); this.m = this.st.pop(); return this;
  }
  mesh(g0, c, mx, colFn) {
    const M = this.m.clone(); if (mx) M.multiply(mx);
    const N = new THREE.Matrix3().getNormalMatrix(M);
    const flip = M.determinant() < 0;
    let mt = c, col = null;
    if (!c.isMaterial) {
      const k = c[0]; col = k === '!' || k === '*' ? c.slice(1) : c; mt = k === '!' ? VCD : k === '*' ? VCB : VC;
      tc.set(col); col = [tc.r, tc.g, tc.b];
    } else if (mt.vertexColors) col = [1, 1, 1];
    const CA = c.isMaterial && mt.vertexColors && !colFn ? g0.attributes.color : null;
    const key = mt;
    if (!this.b.has(key)) this.b.set(key, { p: [], n: [], c: [], u: [], col: !!col });
    const o = this.b.get(key), P = g0.attributes.position, NA = g0.attributes.normal, U = g0.attributes.uv, I = g0.index;
    const n = I ? I.count : P.count;
    for (let k = 0; k < n; k++) {
      let j = k; if (flip) j = k % 3 === 1 ? k + 1 : k % 3 === 2 ? k - 1 : k;
      const i = I ? I.getX(j) : j;
      tv.fromBufferAttribute(P, i);
      if (colFn) { tc.set(colFn(tv.x, tv.y, tv.z)); col = [tc.r, tc.g, tc.b]; }
      tv.applyMatrix4(M); o.p.push(tv.x, tv.y, tv.z);
      tn.fromBufferAttribute(NA, i).applyMatrix3(N).normalize(); o.n.push(tn.x, tn.y, tn.z);
      if (CA) o.c.push(CA.getX(i), CA.getY(i), CA.getZ(i)); else if (o.col) o.c.push(col[0], col[1], col[2]); else o.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    return this;
  }
  add(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    return this.mesh(g, c, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  }
  // y is the bottom, like kit.js. tile = metres per texture repeat [x, y] for textured boxes.
  box(w, h, d, c, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { return this.add(cached('b', () => new THREE.BoxGeometry(1, 1, 1)), c, x, y + h / 2, z, rx, ry, rz, w, h, d); }
  tbox(w, h, d, m, tx, ty, x = 0, y = 0, z = 0, ry = 0) {
    const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv;
    for (let i = 0; i < 24; i++) {
      const f = Math.floor(i / 4), across = f < 2 ? d : w, up = f === 2 || f === 3 ? d : h;
      if (f === 2 || f === 3) u.setXY(i, 0.02, 0.98);
      else u.setXY(i, u.getX(i) * Math.max(1, Math.round(across / tx)), u.getY(i) * Math.max(1, Math.round(up / ty)));
    }
    return this.add(g, m, x, y + h / 2, z, 0, ry, 0);
  }
  cyl(rt, rb, h, c, x = 0, y = 0, z = 0, seg = 12, rx = 0, ry = 0, rz = 0) { return this.add(cached(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), c, x, y + h / 2, z, rx, ry, rz); }
  cone(r, h, c, x = 0, y = 0, z = 0, seg = 8, ry = 0) { return this.add(cached('k' + seg, () => new THREE.ConeGeometry(1, 1, seg)), c, x, y + h / 2, z, 0, ry, 0, r, h, r); }
  sph(r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ws = 12, hs = 8, rx = 0, ry = 0, rz = 0) { return this.add(cached(`s${ws},${hs}`, () => new THREE.SphereGeometry(1, ws, hs)), c, x, y, z, rx, ry, rz, r * sx, r * sy, r * sz); }
  torus(r, t, c, x, y, z, rx = 0, ry = 0, rz = 0, seg = 24, arc = PI * 2, ts = 6) { return this.add(new THREE.TorusGeometry(r, t, ts, seg, arc), c, x, y, z, rx, ry, rz); }
  lathe(pts, c, x = 0, y = 0, z = 0, seg = 20) { return this.add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), c, x, y, z); }
  frustum(w, d, h, k, c, x = 0, y = 0, z = 0, ry = 0) {
    const g = cached('f' + k, () => { const q = new THREE.CylinderGeometry(Math.SQRT1_2 * k, Math.SQRT1_2, 1, 4, 1).toNonIndexed(); q.rotateY(PI / 4); q.computeVertexNormals(); return q; });
    return this.add(g, c, x, y + h / 2, z, 0, ry, 0, w, h, d);
  }
  prism(w, h, d, c, x = 0, y = 0, z = 0, ry = 0) {
    const g = cached('p', () => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0); const q = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); q.translate(0, 0, -0.5); return q; });
    return this.add(g, c, x, y, z, 0, ry, 0, w, h, d);
  }
  beam(a, b, t, c, t2 = t) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A), L = d.length();
    const M = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(t, L, t2));
    return this.mesh(cached('b', () => new THREE.BoxGeometry(1, 1, 1)), c, M);
  }
  rod(a, b, ra, rb, c, seg = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A), L = d.length();
    const M = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1));
    return this.mesh(new THREE.CylinderGeometry(rb, ra, L, seg), c, M);
  }
  path(pts, t, c) { for (let i = 1; i < pts.length; i++) this.beam(pts[i - 1], pts[i], t, c); return this; }
  // Parametric surface. fn(u, v) -> [x, y, z]; outward when u runs x->z around +y and v goes up.
  surf(fn, nu, nv, c, colFn) {
    const p = [], idx = [], uv = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1; idx.push(a, d, b, b, d, d + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const N = g.attributes.normal;
    for (let j = 0; j <= nv; j++) { // close the seam
      const a = j * (nu + 1), b = a + nu;
      if (Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]) < 1e-4) {
        tn.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
        N.setXYZ(a, tn.x, tn.y, tn.z); N.setXYZ(b, tn.x, tn.y, tn.z);
      }
    }
    return this.mesh(g, c, null, colFn);
  }
  // Build props with the shared helpers, then fold their plain meshes into this batch.
  props(parent, fn) {
    const t = new THREE.Group(); fn(t); t.updateMatrixWorld(true);
    const base = THREE.Material.prototype.onBeforeCompile;
    const gone = [];
    t.traverse((m) => {
      const a = m.material;
      if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.children.length || !a || Array.isArray(a) || a.map || a.transparent || a.side !== THREE.FrontSide || a.onBeforeCompile !== base) return;
      if (!a.isMeshToonMaterial && !a.isMeshBasicMaterial) return;
      if (!m.geometry.attributes.normal) return;
      if (a.vertexColors) { if (!m.geometry.attributes.color) return; this.mesh(m.geometry, a, m.matrixWorld); } else this.mesh(m.geometry, (a.isMeshBasicMaterial ? '*#' : '#') + a.color.getHexString(), m.matrixWorld); gone.push(m);
    });
    for (const m of gone) m.removeFromParent();
    parent.add(t);
    return this;
  }
  flush(parent, { shadow = true, vc = null } = {}) {
    const out = [];
    for (const [k, o] of this.b) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
      if (o.col) g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); else g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
      const m = new THREE.Mesh(g, k === VC && vc ? vc : k);
      m.castShadow = shadow && k !== VCB; m.receiveShadow = shadow;
      parent.add(m); out.push(m);
    }
    this.b.clear();
    return out;
  }
}

// ---------- shared textures ----------
// One window bay per tile, repeated with tbox().
export function bayTex({ base, dark, trim, kind = 'point', lines = true, glass = null }) {
  return texMat(canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    if (lines) { c.fillStyle = 'rgba(90,60,20,0.10)'; for (let y = 0; y < 8; y++) { c.fillRect(0, y * 32, w, 2); for (let x = 0; x < 4; x++) c.fillRect(x * 64 + (y % 2) * 32, y * 32, 2, 32); } }
    const arch = (x, y, ww, hh) => {
      c.beginPath(); c.moveTo(x, y + hh);
      if (kind === 'point') { c.lineTo(x, y + ww * 0.7); c.quadraticCurveTo(x + ww * 0.08, y + ww * 0.25, x + ww / 2, y); c.quadraticCurveTo(x + ww * 0.92, y + ww * 0.25, x + ww, y + ww * 0.7); }
      else { c.lineTo(x, y + ww / 2); c.arc(x + ww / 2, y + ww / 2, ww / 2, PI, 0); }
      c.lineTo(x + ww, y + hh); c.closePath();
    };
    c.fillStyle = trim; arch(62, 26, 132, 200); c.fill(); c.fillRect(52, 214, 152, 18);
    c.fillStyle = dark; arch(78, 46, 100, 168); c.fill();
    c.save(); arch(78, 46, 100, 168); c.clip();
    if (glass) { c.fillStyle = glass; c.beginPath(); c.moveTo(70, 130); c.lineTo(180, 60); c.lineTo(180, 100); c.lineTo(70, 180); c.fill(); }
    c.fillStyle = trim; c.fillRect(124, 60, 8, 170); c.fillRect(70, 140, 120, 7); 
    if (kind === 'point') { c.strokeStyle = trim; c.lineWidth = 7; c.beginPath(); c.arc(128, 92, 18, 0, PI * 2); c.stroke(); for (const x of [103, 153]) { c.beginPath(); c.arc(x, 140, 25, PI, 0); c.stroke(); } }
    c.restore();
    c.fillStyle = trim; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 10, w, 10);
    c.fillStyle = 'rgba(70,45,10,0.22)'; c.fillRect(0, 14, w, 5); c.fillRect(62, 232, 142, 5);
  }));
}
export function stoneTex(base, a = 'rgba(80,50,10,0.16)', b = 'rgba(255,255,255,0.18)', n = 8) {
  return texMat(canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    const s = h / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n / 2; x++) {
      const X = x * s * 2 + (y % 2) * s, k = (x * 5 + y * 3) % 4;
      c.fillStyle = k === 0 ? a : k === 1 ? b : 'rgba(0,0,0,0)'; c.fillRect(X, y * s, s * 2, s);
      c.strokeStyle = a; c.lineWidth = 3; c.strokeRect(X, y * s, s * 2, s);
    }
  }));
}
// A little boat any harbour can use.
export function boat(b, x, z, ry, hull, cabin, s = 1) {
  b.at(x, -0.2, z, ry, () => {
    b.surf((u, v) => { const k = Math.sin(u * PI); return [(u - 0.5) * 12 * (0.85 + v * 0.15), v * 1.8 - 0.4 + Math.abs(u - 0.5) * v, (v < 0.5 ? -1 : 1) * 0 + (2.2 * Math.pow(k, 0.5)) * (0.6 + 0.4 * v)]; }, 10, 2, '!' + hull);
    b.surf((u, v) => { const k = Math.sin(u * PI); return [(u - 0.5) * 12 * (0.85 + v * 0.15), v * 1.8 - 0.4 + Math.abs(u - 0.5) * v, -(2.2 * Math.pow(k, 0.5)) * (0.6 + 0.4 * v)]; }, 10, 2, '!' + hull);
    b.surf((u, v) => [(u - 0.5) * 11, 1.0, (v - 0.5) * 4 * Math.pow(Math.max(0, Math.sin(u * PI)), 0.5)], 8, 1, '!#d8b27a');
    b.box(7, 1.7, 3, cabin, 0, 1, 0); b.box(7.1, 0.7, 3.1, '#37506b', 0, 1.6, 0); b.box(7.6, 0.25, 3.5, hull, 0, 2.7, 0);
    b.box(3, 1.2, 2.2, cabin, 1.2, 2.95, 0); b.box(3.1, 0.5, 2.3, '#37506b', 1.2, 3.3, 0);
    b.cyl(0.35, 0.4, 1.4, '#e63946', -1.8, 2.9, 0, 8);
  }, s);
}
export function farTree(b, x, z, s = 1, c = '#4f9e48', y = 0) {
  b.cyl(0.3, 0.4, 2.4, '#7a5a3a', x, y - 0.2, z, 5);
  b.sph(2 * s, c, x, y + 3.4, z, 1, 1, 1, 8, 6); b.sph(1.4 * s, '#66b558', x + 0.9 * s, y + 4.3, z + 0.5, 1, 1, 1, 7, 5);
}
export function pinnacle(b, x, y, z, s, c, tip = c, seg = 6) {
  b.box(0.8 * s, 2 * s, 0.8 * s, c, x, y, z); b.box(1.1 * s, 0.25 * s, 1.1 * s, c, x, y + 2 * s, z);
  b.cone(0.5 * s, 2.8 * s, tip, x, y + 2.2 * s, z, seg); b.sph(0.18 * s, tip, x, y + 5.05 * s, z, 1, 1, 1, 5, 4);
}
