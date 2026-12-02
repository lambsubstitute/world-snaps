// Street buildings. Every building in a cell is baked into a few merged meshes
// (walls, trim, window atlas, glowing signs), so a whole cell costs only a
// handful of draw calls. Colours are vertex colours; textures are shared.
import * as THREE from 'three';
import { mat, texMat, canvasTex, FONT } from './kit.js';

const PI = Math.PI;

// ---------- geometry baker ----------
const colCache = new Map();
function rgb(hex) {
  if (hex && hex.isColor) return hex;
  if (!colCache.has(hex)) colCache.set(hex, new THREE.Color(hex));
  return colCache.get(hex);
}
export function shade(hex, k) {
  const c = new THREE.Color(hex);
  if (k <= 1) c.multiplyScalar(k); else c.lerp(new THREE.Color('#ffffff'), k - 1);
  return '#' + c.getHexString();
}

const unitCache = new Map();
function unit(key, make) {
  if (!unitCache.has(key)) unitCache.set(key, make());
  return unitCache.get(key);
}
const uBox = () => unit('box', () => new THREE.BoxGeometry(1, 1, 1));
export const uCyl = (k = 1, seg = 8) => unit(`cyl${k},${seg}`, () => new THREE.CylinderGeometry(k, 1, 1, seg).translate(0, 0.5, 0));
export const uCone = (seg = 8) => unit('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg).translate(0, 0.5, 0));
export const uSph = (d = 2) => unit('sph' + d, () => new THREE.IcosahedronGeometry(1, d));
export const uDome = (seg = 12) => unit('dome' + seg, () => new THREE.SphereGeometry(1, seg, Math.ceil(seg / 3), 0, PI * 2, 0, PI / 2));
export const uOnion = () => unit('onion', () => new THREE.LatheGeometry(
  [[0.8, 0], [1, 0.22], [1.02, 0.42], [0.85, 0.66], [0.5, 0.86], [0.18, 1.02], [0.06, 1.25], [0.001, 1.5]].map(([x, y]) => new THREE.Vector2(x, y)), 12));
export const uTorus = (t = 0.12) => unit('tor' + t, () => new THREE.TorusGeometry(1, t, 6, 18));

const v3 = new THREE.Vector3(), nm = new THREE.Matrix3(), lm = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), sc3 = new THREE.Vector3(), ps3 = new THREE.Vector3();
const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();

export class Baker {
  constructor() { this.buckets = new Map(); this.m = new THREE.Matrix4(); }
  at(x, z, rotY = 0, y = 0) { this.m.makeRotationY(rotY).setPosition(x, y, z); return this; }
  // While `fine` is set, trim goes into a mesh the world hides when it is far away.
  bucket(key) {
    if (this.fine && key === 'trim') key = 'F:trim';
    let b = this.buckets.get(key);
    if (!b) { b = { p: [], n: [], c: [], u: [], i: [] }; this.buckets.set(key, b); }
    return b;
  }
  // Four corners, anticlockwise seen from the front. col: hex or [bottom, top].
  quad(key, a, b, c, d, col = '#ffffff', uv = null) {
    const k = this.bucket(key), base = k.p.length / 3;
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    e2.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    if (e2.lengthSq() < 1e-9) e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    e1.cross(e2).normalize().transformDirection(this.m);
    const bot = rgb(Array.isArray(col) ? col[0] : col), top = rgb(Array.isArray(col) ? col[1] : col);
    const pts = [a, b, c, d];
    for (let j = 0; j < 4; j++) {
      v3.set(pts[j][0], pts[j][1], pts[j][2]).applyMatrix4(this.m);
      k.p.push(v3.x, v3.y, v3.z); k.n.push(e1.x, e1.y, e1.z);
      const cc = j < 2 ? bot : top; k.c.push(cc.r, cc.g, cc.b);
      if (uv) k.u.push(j === 0 || j === 3 ? uv[0] : uv[2], j < 2 ? uv[1] : uv[3]);
      else k.u.push(0, 0);
    }
    k.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // Same quad seen from both sides.
  quad2(key, a, b, c, d, col, uv) {
    this.quad(key, a, b, c, d, col, uv);
    this.quad(key, b, a, d, c, col, uv ? [uv[2], uv[1], uv[0], uv[3]] : null);
  }
  tri(key, a, b, c, col) { this.quad(key, a, b, c, c, col); }
  // Box by its corners. faces: f +z, b -z, l -x, r +x, t top, u underside.
  box(key, x0, y0, z0, x1, y1, z1, col, faces = 'flrtu') {
    const T = 3; // wall textures repeat every 3 m
    const U = (a, b) => key[0] === 'w' ? [a / T, y0 / T, b / T, y1 / T] : null;
    for (const f of faces) {
      if (f === 'f') this.quad(key, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, U(x0, x1));
      else if (f === 'b') this.quad(key, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, U(-x1, -x0));
      else if (f === 'l') this.quad(key, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, U(z0, z1));
      else if (f === 'r') this.quad(key, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, U(-z1, -z0));
      else if (f === 't') this.quad(key, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], Array.isArray(col) ? col[1] : col, key[0] === 'w' ? [x0 / T, -z1 / T, x1 / T, -z0 / T] : null);
      else if (f === 'u') this.quad(key, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], Array.isArray(col) ? col[0] : col);
    }
  }
  // Any geometry, scaled, rotated and moved. col: hex or [bottom, top] (by local height).
  geo(key, g, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) {
    const k = this.bucket(key), base = k.p.length / 3;
    lm.compose(ps3.set(x, y, z), q4.setFromEuler(eu.set(rx, ry, rz)), sc3.set(sx, sy, sz)).premultiply(this.m);
    nm.getNormalMatrix(lm);
    const P = g.attributes.position, N = g.attributes.normal;
    const bot = rgb(Array.isArray(col) ? col[0] : col), top = rgb(Array.isArray(col) ? col[1] : col);
    if (!g.boundingBox) g.computeBoundingBox();
    const lo = g.boundingBox.min.y, hi = Math.max(1e-6, g.boundingBox.max.y - lo);
    for (let j = 0; j < P.count; j++) {
      const f = (P.getY(j) - lo) / hi;
      k.c.push(bot.r + (top.r - bot.r) * f, bot.g + (top.g - bot.g) * f, bot.b + (top.b - bot.b) * f);
      v3.fromBufferAttribute(P, j).applyMatrix4(lm); k.p.push(v3.x, v3.y, v3.z);
      v3.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); k.n.push(v3.x, v3.y, v3.z);
      k.u.push(0, 0);
    }
    if (g.index) for (let j = 0; j < g.index.count; j++) k.i.push(base + g.index.getX(j));
    else for (let j = 0; j < P.count; j++) k.i.push(base + j);
  }
  // A rotated box (centre, size).
  rbox(key, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) { this.geo(key, uBox(), x, y, z, w, h, d, col, rx, ry, rz); }
  cyl(key, x, y, z, r, h, col, k = 1, seg = 8) { this.geo(key, uCyl(k, seg), x, y, z, r, h, r, col); }
  // A bar between two points.
  bar(key, a, b, t, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
    v3.set(dx / len, dy / len, dz / len);
    eu.setFromQuaternion(q4.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3));
    this.geo(key, uBox(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, t, len, t, col, eu.x, eu.y, eu.z);
  }
  // Gable roof. Ridge along z (triangle faces the street) or along x.
  gable(key, x0, x1, y, hgt, z0, z1, col, ridge = 'z', end = col) {
    if (ridge === 'z') {
      const mx = (x0 + x1) / 2, uv = [0, 0, Math.abs(z1 - z0) / 3, Math.hypot(hgt, mx - x0) / 3];
      this.quad(key, [x0, y, z0], [x0, y, z1], [mx, y + hgt, z1], [mx, y + hgt, z0], col, uv);
      this.quad(key, [x1, y, z1], [x1, y, z0], [mx, y + hgt, z0], [mx, y + hgt, z1], col, uv);
      this.tri('trim', [x0, y, z1], [x1, y, z1], [mx, y + hgt, z1], end);
      this.tri('trim', [x1, y, z0], [x0, y, z0], [mx, y + hgt, z0], end);
    } else {
      const mz = (z0 + z1) / 2, uv = [0, 0, (x1 - x0) / 3, Math.hypot(hgt, mz - z0) / 3];
      this.quad(key, [x0, y, z1], [x1, y, z1], [x1, y + hgt, mz], [x0, y + hgt, mz], col, uv);
      this.quad(key, [x1, y, z0], [x0, y, z0], [x0, y + hgt, mz], [x1, y + hgt, mz], col, uv);
      this.tri('trim', [x1, y, z1], [x1, y, z0], [x1, y + hgt, mz], end);
      this.tri('trim', [x0, y, z0], [x0, y, z1], [x0, y + hgt, mz], end);
    }
  }
  // Sloped-sided roof with a flat top.
  hip(key, x0, x1, y, hgt, z0, z1, inX, inZ, col, top) {
    const a0 = x0 + inX, a1 = x1 - inX, b0 = z0 + inZ, b1 = z1 - inZ, Y = y + hgt;
    const uv = (l) => [0, 0, l / 3, hgt / 3 * 1.1];
    this.quad(key, [x0, y, z1], [x1, y, z1], [a1, Y, b1], [a0, Y, b1], col, uv(x1 - x0));
    this.quad(key, [x1, y, z0], [x0, y, z0], [a0, Y, b0], [a1, Y, b0], col, uv(x1 - x0));
    this.quad(key, [x0, y, z0], [x0, y, z1], [a0, Y, b1], [a0, Y, b0], col, uv(z1 - z0));
    this.quad(key, [x1, y, z1], [x1, y, z0], [a1, Y, b0], [a1, Y, b1], col, uv(z1 - z0));
    this.quad('trim', [a0, Y, b1], [a1, Y, b1], [a1, Y, b0], [a0, Y, b0], top || col);
  }
  geometries() {
    const out = [];
    for (const [key, k] of this.buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(k.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(k.c, 3));
      if (!key.endsWith('trim') && key !== 'lit') g.setAttribute('uv', new THREE.Float32BufferAttribute(k.u, 2));
      g.setIndex(k.i);
      g.computeBoundingSphere();
      out.push([key, g]);
    }
    return out;
  }
  flush(parent) {
    const list = this.geometries().map(([key, g]) => {
      const m = bakedMesh(key, g);
      parent.add(m);
      return m;
    });
    this.buckets.clear();
    return list;
  }
}

export function bakedMesh(key, g) {
  const fine = key.startsWith('F:');
  if (fine) key = key.slice(2);
  const m = new THREE.Mesh(g, material(key));
  m.userData.fine = fine;
  m.castShadow = key === 'trim' || key[0] === 'w';
  m.receiveShadow = key !== 'lit' && key !== 'neon';
  return m;
}

// ---------- shared materials ----------
const matCache = new Map();
function material(key) {
  if (!matCache.has(key)) matCache.set(key, makeMaterial(key));
  return matCache.get(key);
}
function makeMaterial(key) {
  if (key === 'trim') return mat('#ffffff', { vertexColors: true });
  if (key === 'lit') return new THREE.MeshBasicMaterial({ vertexColors: true });
  if (key === 'neon') return new THREE.MeshBasicMaterial({ map: neonTex(), vertexColors: true });
  if (key === 'psign') return texMat(propSignTex(), { vertexColors: true });
  if (key.startsWith('w:')) return texMat(WALLS[key.slice(2)](), { vertexColors: true });
  return texMat(atlasTex(key.slice(2)), { vertexColors: true, alphaTest: 0.5 }); // 'a:style'
}

// Light, tintable wall textures, 3 m per repeat.
const WALLS = {
  stucco: () => wallTex((c, w) => {
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? 'rgba(90,60,30,0.035)' : 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse((i * 137) % w, (i * 211) % w, 6 + (i * 7) % 22, 4 + (i * 5) % 12, i, 0, 7); c.fill(); }
  }),
  brick: () => wallTex((c, w) => {
    c.fillStyle = '#e9dccb'; c.fillRect(0, 0, w, w);
    const rows = 24, rh = w / rows, bw = w / 8;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 8; x++) {
      c.fillStyle = ['#ffffff', '#f0e4de', '#e6d5cd', '#fbf0ea', '#dccbc4'][(x * 3 + y * 7 + 60) % 5];
      c.fillRect(x * bw + (y % 2) * bw / 2 + 1.5, y * rh + 1.5, bw - 3, rh - 3);
    }
  }),
  stone: () => wallTex((c, w) => {
    const rows = 6, rh = w / rows, bw = w / 3;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 3; x++) {
      const X = x * bw + (y % 2) * bw / 2, Y = y * rh;
      c.fillStyle = ['#ffffff', '#f6f2ea', '#efe9df'][(x + y * 2 + 9) % 3]; c.fillRect(X, Y, bw, rh);
      c.fillStyle = 'rgba(80,60,40,0.28)'; c.fillRect(X, Y, bw, 5); c.fillRect(X, Y, 5, rh);
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(X + 5, Y + 5, bw - 5, 4);
    }
  }),
  roof: () => wallTex((c, w) => {
    const rows = 12, rh = w / rows, n = 10, bw = w / n;
    for (let y = 0; y < rows; y++) for (let x = -1; x < n + 1; x++) {
      c.fillStyle = ['#ffffff', '#ebe6e2', '#f6f3f0', '#dfd8d3'][(x * 5 + y * 3 + 40) % 4];
      c.fillRect(x * bw + (y % 2) * bw / 2, y * rh, bw - 2, rh);
      c.fillStyle = 'rgba(40,20,10,0.32)'; c.fillRect(x * bw + (y % 2) * bw / 2, y * rh + rh - 4, bw, 4);
    }
  }),
};
function wallTex(draw) {
  const t = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); draw(c, w); });
  t.anisotropy = 8;
  return t;
}

// ---------- window, door and sign atlas (one per style) ----------
// 1024 px square. Row 0: four windows. Row 1: top window, special, door, railing.
// Row 2: two shopfronts. Row 3: eight shop signs.
const cell = (px, py, w, h, i = 2) => [(px + i) / 1024, 1 - (py + h - i) / 1024, (px + w - i) / 1024, 1 - (py + i) / 1024];
export const UV = {
  win: (i) => cell((i % 4) * 256, 0, 256, 256),
  top: cell(0, 256, 256, 256), special: cell(256, 256, 256, 256), door: cell(512, 256, 256, 256), rail: cell(768, 256, 256, 256, 8),
  shop: (i) => cell((i % 2) * 512, 512, 512, 256),
  sign: (i) => cell((i % 2) * 512, 768 + (Math.floor(i / 2) % 4) * 64, 512, 64),
  neonH: (i) => cell((i % 2) * 512, (Math.floor(i / 2) % 4) * 160, 512, 160),
  neonV: (i) => cell((i % 8) * 128, 640, 128, 384),
};

function path(c, shape, x, y, w, h) {
  c.beginPath();
  if (shape === 'arch') { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, PI, 0); c.lineTo(x + w, y + h); }
  else if (shape === 'ogee') { c.moveTo(x, y + h); c.lineTo(x, y + h * 0.36); c.bezierCurveTo(x, y + h * 0.16, x + w * 0.36, y + h * 0.16, x + w / 2, y); c.bezierCurveTo(x + w * 0.64, y + h * 0.16, x + w, y + h * 0.16, x + w, y + h * 0.36); c.lineTo(x + w, y + h); }
  else if (shape === 'segment') { c.moveTo(x, y + h); c.lineTo(x, y + h * 0.12); c.quadraticCurveTo(x + w / 2, y - h * 0.08, x + w, y + h * 0.12); c.lineTo(x + w, y + h); }
  else if (shape === 'oval') c.roundRect(x, y, w, h, Math.min(w, h) * 0.46);
  else c.rect(x, y, w, h);
  c.closePath();
}

function paintWindow(c, X, Y, o, v = 0) {
  const s = 256, t = o.surround ?? 22, shape = o.shape || 'rect';
  c.save();
  c.beginPath(); c.rect(X, Y, s, s); c.clip();
  if (t) {
    path(c, shape, X + 5, Y + 5, s - 10, s - 6); c.fillStyle = o.frame2 || o.frame; c.fill();
    c.strokeStyle = 'rgba(40,25,10,0.28)'; c.lineWidth = 5; c.stroke();
  }
  const x = X + 5 + t, y = Y + 5 + t, w = s - 10 - t * 2, h = s - 6 - t * (o.sillGap ?? 1.3);
  path(c, shape, x, y, w, h); c.fillStyle = o.frame; c.fill();
  const f = o.sash ?? 9;
  c.save();
  path(c, shape, x + f, y + f, w - f * 2, h - f * 2); c.clip();
  const gx = x + f, gy = y + f, gw = w - f * 2, gh = h - f * 2;
  c.fillStyle = v === 3 && o.lit !== false ? '#ffd98a' : o.glass; c.fillRect(gx, gy, gw, gh);
  if (!(v === 3 && o.lit !== false)) { c.fillStyle = shade(o.glass, 1.16); c.fillRect(gx, gy + gh * 0.5, gw, gh * 0.5); }
  if (!o.screen) { // sky reflection
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.beginPath(); c.moveTo(gx + gw * 0.08, gy + gh); c.lineTo(gx + gw * 0.5, gy); c.lineTo(gx + gw * 0.72, gy); c.lineTo(gx + gw * 0.3, gy + gh); c.fill();
    c.beginPath(); c.moveTo(gx + gw * 0.42, gy + gh); c.lineTo(gx + gw * 0.84, gy); c.lineTo(gx + gw * 0.92, gy); c.lineTo(gx + gw * 0.5, gy + gh); c.fill();
  }
  if (o.curtains !== false && (v === 1 || v === 3)) { // curtains
    c.fillStyle = o.curtain?.[v === 1 ? 0 : 1] || (v === 1 ? '#f6ead2' : '#e87a6a');
    for (const m of [0, 1]) {
      c.beginPath(); const ex = m ? gx + gw : gx, dr = m ? -1 : 1;
      c.moveTo(ex, gy); c.lineTo(ex + dr * gw * 0.46, gy); c.quadraticCurveTo(ex + dr * gw * 0.36, gy + gh * 0.5, ex + dr * gw * 0.12, gy + gh * 0.72); c.lineTo(ex + dr * gw * 0.18, gy + gh); c.lineTo(ex, gy + gh); c.fill();
    }
  }
  if (o.curtains !== false && v === 2) { c.fillStyle = '#f3ecdc'; c.fillRect(gx, gy, gw, gh * 0.38); c.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 1; i < 5; i++) c.fillRect(gx, gy + gh * 0.38 * i / 5, gw, 3); }
  if (o.screen) { // carved wooden lattice
    c.strokeStyle = o.screen; c.lineWidth = 7;
    for (let i = -8; i < 16; i++) { c.beginPath(); c.moveTo(gx + i * 26, gy); c.lineTo(gx + i * 26 + gh, gy + gh); c.moveTo(gx + i * 26 + gh, gy); c.lineTo(gx + i * 26, gy + gh); c.stroke(); }
  }
  c.fillStyle = 'rgba(10,15,40,0.32)'; c.fillRect(gx, gy, gw, 13); c.fillRect(gx, gy, 8, gh); // recess shadow
  const [nx, ny] = o.panes || [2, 2];
  c.fillStyle = o.bars || o.frame;
  for (let i = 1; i < nx; i++) c.fillRect(gx + gw * i / nx - 4, gy, 8, gh);
  for (let i = 1; i < ny; i++) c.fillRect(gx, gy + gh * i / ny - 4, gw, 8);
  if (o.thickMid) c.fillRect(gx, gy + gh / 2 - 8, gw, 16);
  c.restore();
  if (o.keystone) {
    c.fillStyle = o.keystone; c.beginPath(); c.moveTo(X + 108, Y + 4); c.lineTo(X + 148, Y + 4); c.lineTo(X + 141, Y + 46); c.lineTo(X + 115, Y + 46); c.fill();
    c.strokeStyle = 'rgba(40,25,10,0.3)'; c.lineWidth = 3; c.stroke();
  }
  c.restore();
}

function paintDoor(c, X, Y, S) {
  const o = S.door, s = 256;
  path(c, o.shape || 'rect', X + 4, Y + 4, s - 8, s - 4); c.fillStyle = o.frame; c.fill();
  c.strokeStyle = 'rgba(30,20,10,0.35)'; c.lineWidth = 5; c.stroke();
  c.save(); path(c, o.shape || 'rect', X + 32, Y + 32, s - 64, s - 32); c.clip();
  c.fillStyle = o.color; c.fillRect(X, Y, s, s);
  c.fillStyle = S.glass ? '#bfe6ff' : '#ffdf9a'; c.fillRect(X, Y, s, 82);
  c.strokeStyle = o.frame; c.lineWidth = 6; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(X + 128, Y + 84); c.lineTo(X + 128 + i * 44, Y + 20); c.stroke(); }
  c.fillStyle = o.frame; c.fillRect(X, Y + 80, s, 8);
  c.fillStyle = shade(o.color, 1.22);
  for (const px of [42, 136]) for (const [py, ph] of [[98, 62], [170, 76]]) c.fillRect(X + px, Y + py, 78, ph);
  c.fillStyle = shade(o.color, 0.72);
  for (const px of [50, 144]) for (const [py, ph] of [[106, 46], [178, 60]]) c.fillRect(X + px, Y + py, 62, ph);
  c.fillStyle = shade(o.color, 0.5); c.fillRect(X + 126, Y + 88, 5, 168);
  c.fillStyle = '#f5c944'; for (const px of [116, 141]) { c.beginPath(); c.arc(X + px, Y + 176, 7, 0, 7); c.fill(); }
  c.restore();
}

function paintShop(c, X, Y, S, v) {
  const o = S.shop, W = 512, Hh = 256;
  c.fillStyle = v ? (o.frame2 || o.frame) : o.frame; c.fillRect(X, Y, W, Hh);
  const fr = v ? (o.frame2 || o.frame) : o.frame;
  const win = (x, y, w, h) => {
    const sh = o.shape || 'rect';
    path(c, sh, X + x - 5, Y + y - 5, w + 10, h + 5); c.fillStyle = shade(fr, 1.35); c.fill();
    c.save(); path(c, sh, X + x, Y + y, w, h); c.clip();
    c.fillStyle = '#39465e'; c.fillRect(X + x, Y + y, w, h);
    c.fillStyle = '#ffe7b0'; c.fillRect(X + x, Y + y + h * 0.2, w, h * 0.8); // warm inside
    c.fillStyle = '#e8b877'; for (const k of [0.44, 0.7]) c.fillRect(X + x, Y + y + h * k, w, 6);
    const cols = o.goods || ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#da77f2'];
    for (let r = 0; r < 3; r++) for (let i = 0; i * 25 < w - 14; i++) {
      c.fillStyle = cols[(i * 3 + r * 2 + v) % cols.length];
      const bx = X + x + 8 + i * 25, by = Y + y + h * [0.44, 0.7, 1][r], bh = 14 + ((i * 7 + r * 5) % 3) * 9;
      if ((i + r + v) % 3 === 0) { c.beginPath(); c.arc(bx + 9, by - 10, 10, 0, 7); c.fill(); } else c.fillRect(bx, by - bh, 18, bh);
    }
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.moveTo(X + x + w * 0.1, Y + y + h); c.lineTo(X + x + w * 0.5, Y + y); c.lineTo(X + x + w * 0.72, Y + y); c.lineTo(X + x + w * 0.32, Y + y + h); c.fill();
    c.fillStyle = 'rgba(10,10,30,0.35)'; c.fillRect(X + x, Y + y, w, 12);
    c.restore();
  };
  const door = (x, w) => {
    c.fillStyle = shade(fr, 1.3); c.fillRect(X + x - 5, Y + 22, w + 10, Hh - 22);
    c.fillStyle = shade(fr, 0.7); c.fillRect(X + x, Y + 28, w, Hh);
    c.fillStyle = '#ffd88a'; c.fillRect(X + x + 13, Y + 42, w - 26, 130);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(X + x + 18, Y + 168); c.lineTo(X + x + w * 0.5, Y + 44); c.lineTo(X + x + w * 0.7, Y + 44); c.lineTo(X + x + 46, Y + 168); c.fill();
    c.fillStyle = '#fff'; c.fillRect(X + x + w / 2 - 22, Y + 96, 44, 24);
    c.fillStyle = '#d6336c'; c.font = `800 16px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('OPEN', X + x + w / 2, Y + 109);
    c.fillStyle = '#f5c944'; c.fillRect(X + x + w - 13, Y + 120, 7, 48);
  };
  if (v === 0) { win(20, 24, 180, 178); door(216, 86); win(318, 24, 176, 178); } else { win(20, 24, 354, 168); door(396, 94); }
  c.fillStyle = shade(fr, 0.72); c.fillRect(X, Y + Hh - 14, W, 14);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(X, Y, W, 10);
}

const atlasCache = new Map();
function atlasTex(style) {
  if (atlasCache.has(style)) return atlasCache.get(style);
  const S = STYLES[style];
  const t = canvasTex(1024, 1024, (c) => {
    for (let i = 0; i < 4; i++) paintWindow(c, i * 256, 0, S.win, i);
    paintWindow(c, 0, 256, { ...S.win, ...S.topWin }, 0);
    paintWindow(c, 256, 256, { ...S.win, ...S.special }, 1);
    paintDoor(c, 512, 256, S);
    // railing: white, tinted later
    c.save(); c.beginPath(); c.rect(768, 256, 256, 256); c.clip();
    c.fillStyle = '#ffffff'; c.fillRect(768, 262, 256, 22); c.fillRect(768, 484, 256, 22);
    for (let i = 0; i < 8; i++) c.fillRect(768 + 10 + i * 32, 262, 12, 244);
    if (S.railFancy) { c.strokeStyle = '#ffffff'; c.lineWidth = 12; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(768 + 32 + i * 64, 384, 25, 0, 7); c.stroke(); } }
    c.restore();
    paintShop(c, 0, 512, S, 0); paintShop(c, 512, 512, S, 1);
    const bg = S.signBg || ['#234e70', '#8d2b3a', '#2f6b4a', '#f4ead2', '#5b3a7a', '#1f1f28', '#c2562d', '#f7c948'];
    S.words.forEach((word, i) => {
      const x = (i % 2) * 512, y = 768 + Math.floor(i / 2) * 64;
      c.fillStyle = bg[i]; c.fillRect(x, y, 512, 64);
      const light = new THREE.Color(bg[i]).getHSL({}).l > 0.55;
      c.strokeStyle = light ? '#7a3b2a' : '#ffd97a'; c.lineWidth = 4; c.strokeRect(x + 7, y + 7, 498, 50);
      c.fillStyle = light ? '#4a2430' : '#fff4d6'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 42px ${S.font || FONT}`; c.fillText(word, x + 256, y + 35, 460);
    });
  });
  t.anisotropy = 8;
  atlasCache.set(style, t);
  return t;
}

const NEON = ['#ff3d7f', '#3df2ff', '#ffe03d', '#7dff3d', '#ff8a3d', '#b46bff', '#ff5de0', '#4d8dff'];
const NEON_H = ['SHOWTIME', 'KARAOKE', 'WOW!', 'ラーメン', 'DANCE!', 'SMILE', 'ゲーム', 'TICKETS'];
const NEON_V = ['カラオケ', 'HOTEL', 'ラーメン', 'GAMES', 'おもちゃ', 'PIZZA', 'カフェ', 'SNAP!'];
let _neon;
function neonTex() {
  if (_neon) return _neon;
  _neon = canvasTex(1024, 1024, (c) => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    NEON_H.forEach((w, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 160, col = NEON[i], bright = i % 3 === 2;
      c.fillStyle = bright ? col : '#1a1430'; c.fillRect(x, y, 512, 160);
      if (bright) { c.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k < 12; k++) { c.beginPath(); c.moveTo(x + 256, y + 80); c.arc(x + 256, y + 80, 320, k * PI / 6, k * PI / 6 + PI / 12); c.fill(); } }
      c.strokeStyle = bright ? '#fff' : col; c.lineWidth = 9; c.strokeRect(x + 12, y + 12, 488, 136);
      c.fillStyle = bright ? '#2b1442' : '#fff'; c.font = `800 88px ${FONT}`;
      if (!bright) { c.shadowColor = col; c.shadowBlur = 22; }
      c.fillText(w, x + 256, y + 86, 440); c.shadowBlur = 0;
      c.fillStyle = bright ? '#fff' : col; for (const px of [40, 472]) { c.beginPath(); c.arc(x + px, y + 80, 11, 0, 7); c.fill(); }
    });
    NEON_V.forEach((w, i) => {
      const x = i * 128, y = 640, col = NEON[(i + 3) % 8], solid = i % 2;
      c.fillStyle = solid ? col : '#fffdf2'; c.fillRect(x, y, 128, 384);
      c.strokeStyle = solid ? '#fffdf2' : col; c.lineWidth = 9; c.strokeRect(x + 10, y + 10, 108, 364);
      c.fillStyle = solid ? '#22143a' : '#c2185b';
      const L = [...w], st = 340 / L.length; c.font = `800 ${Math.min(76, st * 0.95)}px ${FONT}`;
      L.forEach((ch, k) => c.fillText(ch === 'ー' ? '｜' : ch, x + 64, y + 26 + st * (k + 0.5)));
    });
  });
  _neon.anisotropy = 8;
  return _neon;
}

let _psign;
function propSignTex() {
  if (_psign) return _psign;
  _psign = canvasTex(256, 256, (c) => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    [['#1c1c22', '#ffd43b', '25  SNAP STREET'], ['#fff8dc', '#1c1c22', 'TAXI'], ['#fffdf2', '#22222a', 'TELEPHONE'], ['#ffffff', '#1c3faa', 'SNAP 26']].forEach(([b, f, t], i) => {
      c.fillStyle = b; c.fillRect(0, i * 64, 256, 64); c.fillStyle = f; c.font = `800 40px ${FONT}`; c.fillText(t, 128, i * 64 + 35, 236);
    });
  });
  return _psign;
}
export const psignUV = (i) => [0.01, 1 - (i + 1) / 4 + 0.01, 0.99, 1 - i / 4 - 0.01];

// ---------- styles ----------
const WARM = ['#e9455a', '#2a9d8f', '#f4a52a', '#3a6fd8', '#8f4bd1', '#2f8f4a'];
export const STYLES = {
  classic: {
    pal: ['#f5d98f', '#f2c48a', '#cfe0b8', '#f6e3cf', '#e9b7a5', '#bcd3df'], trim: '#fff6e2', roofC: '#5f7a86', h: [13, 19], w: [8, 13],
    gf: 4.5, fh: 4, bay: 2.9, wall: 'stucco', gfWall: 'stone', ww: 1.6, wh: 2.5,
    win: { shape: 'rect', glass: '#3f5878', frame: '#fffaf0', frame2: '#fff2d8', panes: [2, 3], surround: 24 },
    topWin: { shape: 'arch', panes: [2, 3] }, special: { shape: 'arch', keystone: '#f0dcb4' },
    door: { shape: 'arch', color: '#6b3f2a', frame: '#fff2d8' }, shop: { frame: '#4a3527', frame2: '#27483f' }, railFancy: true, rail: '#2a2a30',
    words: ['KÁVÉHÁZ', 'CUKRÁSZDA', 'KÖNYVEK', 'VIRÁG', 'PÉKSÉG', 'ÓRÁS', 'GULYÁS', 'JÁTÉK'],
  },
  colonial: {
    pal: ['#e0583f', '#f2a73b', '#f08fa6', '#4aa3a8', '#f7dc6f', '#b5483a', '#7c6fc0'], trim: '#fff6e4', roofC: '#b8593a', h: [9, 13], w: [8, 12],
    gf: 4.4, fh: 3.8, bay: 3, wall: 'stucco', gfWall: 'stucco', ww: 1.7, wh: 2.5,
    win: { shape: 'segment', glass: '#334a63', frame: '#6b4326', frame2: '#fff6e4', panes: [2, 3], surround: 28, curtain: ['#ffd9e2', '#ffd43b'] },
    special: { shape: 'arch' }, door: { shape: 'arch', color: '#8a4b23', frame: '#fff6e4' }, shop: { frame: '#f6e8cf', frame2: '#f0d7b0', shape: 'arch', goods: ['#ff4f81', '#ffd43b', '#37b6c9', '#8bd450', '#ff8a3d'] }, railFancy: true, rail: '#23232b',
    words: ['PANADERÍA', 'TACOS LUPITA', 'DULCES', 'LIBROS', 'FLORES', 'CAFÉ LUNA', 'TALAVERA', 'PIÑATAS'],
  },
  haussmann: {
    pal: ['#f4ead0', '#efe1c2', '#f8f0de', '#ead9ba'], trim: '#fffaec', roofC: '#6b8296', h: [15, 19], w: [9, 13],
    gf: 4.5, fh: 3.7, bay: 2.5, wall: 'stone', gfWall: 'stone', ww: 1.45, wh: 2.6,
    win: { shape: 'rect', glass: '#4a6480', frame: '#ffffff', frame2: '#fffaec', panes: [2, 4], surround: 20, keystone: '#f1e3c4' },
    topWin: { shape: 'segment', panes: [2, 3] }, special: { shape: 'arch' }, door: { shape: 'arch', color: '#245a7a', frame: '#fffaec' }, shop: { frame: '#7a1f2e', frame2: '#1f4a38' }, railFancy: true, rail: '#20222a',
    words: ['BOULANGERIE', 'CAFÉ DU COIN', 'FROMAGERIE', 'LIBRAIRIE', 'FLEURS', 'PÂTISSERIE', 'BISTRO ZOÉ', 'PARFUMS'],
  },
  georgian: {
    pal: ['#b3543f', '#9c4636', '#c57a52', '#c9a66b', '#a85a48'], trim: '#ffffff', roofC: '#56606e', h: [11, 16], w: [7, 11],
    gf: 4.2, fh: 3.6, bay: 2.5, wall: 'brick', gfWall: 'stucco', ww: 1.4, wh: 2.35,
    win: { shape: 'rect', glass: '#2f4259', frame: '#ffffff', frame2: '#f7efe0', panes: [3, 4], surround: 16, thickMid: true },
    topWin: { panes: [3, 2] }, special: { shape: 'arch', panes: [3, 4] }, door: { shape: 'arch', color: '#1f3f7a', frame: '#ffffff' }, shop: { frame: '#173a2c', frame2: '#8a1f2b' }, rail: '#1c1c22',
    words: ['THE RED FOX', 'TEA ROOMS', 'BOOKS & MAPS', 'HATS', 'SWEET SHOP', 'FISH & CHIPS', 'TAILOR', 'UMBRELLAS'],
  },
  skyscraper: {
    pal: ['#8fb0d0', '#c98f6a', '#b9c8d6', '#d9c6a0', '#93b5aa', '#a86a55'], trim: '#f2ead8', roofC: '#6a6f7a', h: [34, 58], w: [10, 15],
    gf: 5, fh: 3.8, bay: 2.7, wall: 'stone', gfWall: 'stone', ww: 2.1, wh: 3.0,
    win: { shape: 'rect', glass: '#5aa6e0', frame: '#e8eef5', frame2: '#4c6079', panes: [2, 1], surround: 8, curtains: false },
    topWin: { shape: 'segment' }, special: { shape: 'arch' }, door: { color: '#b98a2e', frame: '#f5d98a' }, shop: { frame: '#2a2f3f', frame2: '#b3202e' }, rail: '#25282f', glass: true,
    words: ['BAGEL BARN', 'PIZZA SLICE', 'DELI', 'TICKETS', 'SNEAKERS', 'COFFEE', 'TOYS GALORE', 'SOUVENIRS'],
  },
  roman: {
    pal: ['#efa95a', '#e48656', '#f2c879', '#d9694a', '#f6dba3', '#e9a08a'], trim: '#fbeccc', roofC: '#cf6a45', h: [11, 15], w: [8, 12],
    gf: 4.2, fh: 3.7, bay: 3, wall: 'stucco', gfWall: 'stone', ww: 1.35, wh: 2.2, shutters: ['#3f8a52', '#2f6b7a', '#7a4a2a'],
    win: { shape: 'rect', glass: '#3a4450', frame: '#6b4a30', frame2: '#fbeccc', panes: [2, 3], surround: 20 },
    topWin: { shape: 'arch' }, special: { shape: 'arch', keystone: '#f0d9a8' }, door: { shape: 'arch', color: '#6a4022', frame: '#fbeccc' }, shop: { frame: '#e9d2a4', frame2: '#d9b988', shape: 'arch' }, rail: '#2a2a2a', railFancy: true,
    words: ['GELATERIA', 'TRATTORIA', 'PANIFICIO', 'ALIMENTARI', 'CAFFÈ', 'FIORI', 'PIZZERIA', 'LIBRERIA'],
  },
  modernista: {
    pal: ['#f6dfb4', '#bfe0d4', '#f7c9b4', '#cfd9f0', '#f3cf7a', '#e7b7cf'], trim: '#fff5e2', roofC: '#c9744f', h: [13, 18], w: [8, 12],
    gf: 4.5, fh: 4, bay: 3, wall: 'stucco', gfWall: 'stone', ww: 1.7, wh: 2.6,
    win: { shape: 'oval', glass: '#3d6079', frame: '#7a5236', frame2: '#fff5e2', panes: [3, 2], surround: 20, curtain: ['#c9f0e4', '#ffd98a'] },
    topWin: { shape: 'arch', panes: [3, 2] }, special: { shape: 'oval', panes: [3, 3], glass: '#4f9ab0' }, door: { shape: 'arch', color: '#2f6f6a', frame: '#fff5e2' }, shop: { frame: '#e8cf9f', frame2: '#8fc4b6', shape: 'arch' }, railFancy: true, rail: '#33363f',
    words: ['FORN DE PA', 'XOCOLATA', 'FLORS', 'LLIBRES', 'TAPAS', 'CAFÈ MARINA', 'MOSAICS', 'JOGUINES'],
  },
  neon: {
    pal: ['#ffffff', '#ffd6e4', '#cfe6ff', '#fff0c4', '#d4f2e6', '#e2d8ff'], trim: '#f6f7fa', roofC: '#8a8f9a', h: [20, 34], w: [8, 12],
    gf: 4, fh: 3.4, bay: 2.7, wall: 'stucco', gfWall: 'stucco', ww: 2.2, wh: 1.9,
    win: { shape: 'rect', glass: '#3f6a94', frame: '#8a93a3', frame2: '#f3f5f8', panes: [2, 1], surround: 10, curtain: ['#ffffff', '#ffb7d0'] },
    special: { panes: [4, 1] }, door: { color: '#5a6372', frame: '#e8ebf0' }, shop: { frame: '#f3f5f8', frame2: '#1f2a4a', goods: ['#ff3d7f', '#3df2ff', '#ffe03d', '#7dff3d', '#b46bff'] }, rail: '#8a93a3', glass: true,
    words: ['ラーメン', 'カフェ', '寿司', '本屋', 'ゲーム', 'たこ焼き', 'カラオケ', 'おもちゃ'],
    signBg: ['#d62839', '#2a6f4a', '#1f2a5a', '#f4ead2', '#7b2cbf', '#ff7b00', '#e5277f', '#ffd43b'],
  },
  canal: {
    pal: ['#8f4a36', '#5f4234', '#33584a', '#a85a3f', '#44464f', '#d9d0bd', '#6f3f48'], trim: '#ffffff', roofC: '#a9543a', h: [13, 17], w: [5, 7],
    gf: 3.9, fh: 3.4, bay: 1.9, wall: 'brick', gfWall: 'brick', ww: 1.4, wh: 2.6,
    win: { shape: 'rect', glass: '#26384a', frame: '#ffffff', frame2: '#f4efe2', panes: [2, 4], surround: 14, thickMid: true },
    topWin: { shape: 'arch', panes: [2, 2], frame2: '#ffffff' }, special: { shape: 'oval' }, door: { color: '#1f5a3f', frame: '#ffffff' }, shop: { frame: '#f6f1e4', frame2: '#1f3f35' }, rail: '#1c1c22',
    words: ['BLOEMEN', 'KAASWINKEL', 'FIETSEN', 'BAKKERIJ', 'BOEKEN', 'KOFFIE', 'TULPEN', 'STROOPWAFELS'],
  },
  hollywood: {
    pal: ['#ffc2ad', '#a6e4d6', '#fff0a0', '#ffb3c8', '#fffaf0', '#b5d8f7'], trim: '#ffffff', roofC: '#e0ab72', h: [6, 10], w: [10, 14],
    gf: 3.9, fh: 3.4, bay: 3, wall: 'stucco', gfWall: 'stucco', ww: 2.1, wh: 1.8,
    win: { shape: 'rect', glass: '#3f6f8f', frame: '#ffffff', frame2: '#fffaf0', panes: [3, 2], surround: 14 },
    special: { shape: 'oval', panes: [3, 3] }, door: { color: '#e0527a', frame: '#ffffff' }, shop: { frame: '#f9f4ea', frame2: '#35c0b0' }, rail: '#ffffff',
    words: ['DINER', 'MILKSHAKES', 'RECORDS', 'DONUTS', 'SURF SHOP', 'COSTUMES', 'JUICE BAR', 'POPCORN'],
  },
  desert: {
    pal: ['#ecc98a', '#e0b273', '#f3dcab', '#d79f62', '#f0cfa0'], trim: '#f8e8c4', roofC: '#d9b27a', h: [4, 8], w: [8, 12],
    gf: 3.7, fh: 3, bay: 2.8, wall: 'stucco', gfWall: 'stucco', ww: 1.2, wh: 1.6,
    win: { shape: 'arch', glass: '#4a3222', frame: '#6b4526', frame2: '#f8e8c4', surround: 18, panes: [1, 1], screen: '#a8713c', lit: false, curtains: false },
    special: { shape: 'ogee' }, door: { shape: 'arch', color: '#2a7a8a', frame: '#f8e8c4' }, shop: { frame: '#dcb577', frame2: '#cfa15f', shape: 'arch', goods: ['#e85d3a', '#f2b632', '#2aa3a8', '#8f3f8a', '#3a6fd8'] }, rail: '#7a4f2a',
    words: ['SPICES', 'TEA HOUSE', 'CARPETS', 'LAMPS', 'DATES', 'PAPYRUS', 'CAMEL RIDES', 'POTTERY'],
  },
  mughal: {
    pal: ['#cc5f44', '#bb4f38', '#d97f5c', '#c46b55'], trim: '#fff3e4', roofC: '#fbf5ea', h: [8, 12], w: [10, 14],
    gf: 4.4, fh: 3.6, bay: 2.9, wall: 'stone', gfWall: 'stone', ww: 1.7, wh: 2.4,
    win: { shape: 'ogee', glass: '#4a231c', frame: '#8a3828', frame2: '#fff3e4', panes: [1, 1], surround: 22, screen: '#b5604a', lit: false, curtains: false },
    special: { shape: 'ogee', glass: '#2f7f8a' }, door: { shape: 'ogee', color: '#2f6b5a', frame: '#fff3e4' }, shop: { frame: '#b54c36', frame2: '#f1dcc4', shape: 'ogee', goods: ['#ff8a3d', '#ffd43b', '#d6336c', '#37b6c9', '#8f4bd1'] }, rail: '#fff3e4', railFancy: true,
    words: ['CHAI', 'SWEETS', 'SILKS', 'MARBLE ART', 'SPICES', 'BANGLES', 'KITES', 'JUICE'],
  },
  harbour: {
    pal: ['#9fd0ea', '#d9b98a', '#c3e0ea', '#e8c9a0', '#8fc0c8', '#f2f0ea'], trim: '#ffffff', roofC: '#7a8c9a', h: [18, 30], w: [10, 14],
    gf: 4.6, fh: 3.7, bay: 2.8, wall: 'stone', gfWall: 'stone', ww: 2.3, wh: 2.7,
    win: { shape: 'rect', glass: '#6bbce6', frame: '#ffffff', frame2: '#4f7f9c', panes: [2, 1], surround: 8, curtains: false },
    special: { shape: 'arch', glass: '#3f6a86' }, topWin: { shape: 'arch', surround: 20, frame2: '#fff3da', glass: '#3f6a86', panes: [2, 3] }, door: { color: '#1f5f7a', frame: '#ffffff' }, shop: { frame: '#1f4f6a', frame2: '#f6f1e6' }, rail: '#ffffff', glass: true,
    words: ['FLAT WHITE', 'FISH CAFÉ', 'SURF CO', 'BAKERY', 'FERRIES', 'GELATO', 'BOOKS', 'PIES'],
  },
};

// ---------- one building ----------
// Local axes: x along the street (0 = middle), y up, +z towards the street.
// The front wall is at z = 0; the body runs back to z = -d.
// o: { low, quay (no pavement in front), nl, nr (neighbour heights), seed }
export function makeBuilding(B, styleName, w, d, h, R, o = {}) {
  const S = STYLES[styleName];
  const pick = (a) => a[Math.floor(R() * a.length) % a.length];
  const x0 = -w / 2 + 0.06, x1 = w / 2 - 0.06;
  const gf = Math.min(S.gf, Math.max(3, h - 0.5));
  let nf = Math.max(0, Math.round((h - gf) / S.fh)); if (h - gf < 2.4) nf = 0;
  const top = h - (nf ? 0.45 : 0.1);
  const fh = nf ? (top - gf) / nf : 0;
  const nb = Math.max(1, Math.round((w - 0.6) / S.bay));
  const bw = (x1 - x0 - 0.5) / nb;
  let color = pick(S.pal);
  if (color === B.lastColor) color = S.pal[(S.pal.indexOf(color) + 1) % S.pal.length];
  B.lastColor = color;
  const v = (B.lastV = ((B.lastV ?? 0) + 1 + Math.floor(R() * 3)) % 4), v2 = Math.floor(R() * 4);
  const b = {
    B, S, R, pick, w, d, h, x0, x1, gf, nf, fh, nb, bw, color, v, v2, o, A: 'a:' + styleName, name: styleName,
    W: 'w:' + S.wall, trim: S.trim, acc: pick(WARM), dark: shade(color, 0.72),
    bx: (i) => x0 + 0.25 + bw * (i + 0.5), fy: (k) => gf + fh * k,
  };
  if (D[styleName]) D[styleName](b); else D.classic(b);
}

// --- shared parts ---
function walls(b, x0, x1, y0, y1, z0, z1, col = b.color, tex = b.W) {
  b.B.box(tex, x0, y0, z0, x1, y1, z1, [shade(col, 0.88), col], 'fblr');
}
function body(b, h = b.h) {
  walls(b, b.x0, b.x1, -0.12, h, -b.d, 0);
  roofTop(b, h);
}
function roofTop(b, h = b.h, z0 = -b.d, z1 = 0, x0 = b.x0, x1 = b.x1) {
  b.B.quad('trim', [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], b.S.roofC);
}
function parapet(b, hh, col = b.trim, y = b.h, t = 0.3) {
  const B = b.B, { x0, x1, d } = b, o = 0.04;
  B.box('trim', x0 + o, y, -t - o, x1 - o, y + hh, -o, col, 'fblrt');
  B.box('trim', x0 + o, y, -d + o, x1 - o, y + hh, -d + t + o, col, 'fblrt');
  B.box('trim', x0 + o, y, -d + t + o, x0 + t, y + hh - 0.06, -t - o, col, 'lrt');
  B.box('trim', x1 - t, y, -d + t + o, x1 - o, y + hh - 0.06, -t - o, col, 'lrt');
}
function cornice(b, y, proud = 0.4, col = b.trim, steps = 2, dent = true) {
  const B = b.B;
  for (let i = 0; i < steps; i++) B.box('trim', b.x0, y - 0.28 * (i + 1), 0, b.x1, y - 0.28 * i, proud * (1 - i * 0.45), col);
  if (dent) { const n = Math.floor(b.w / 0.8); for (let i = 0; i < n; i++) { const x = b.x0 + (b.x1 - b.x0) * (i + 0.5) / n; B.box('trim', x - 0.14, y - 0.28 * steps - 0.3, 0, x + 0.14, y - 0.28 * steps, proud * 0.5, col, 'flru'); } }
}
function string(b, y, t = 0.22, proud = 0.16, col = b.trim, x0 = b.x0, x1 = b.x1) { b.B.box('trim', x0, y - t / 2, 0, x1, y + t / 2, proud, col); }
function win(b, u, y, ww, wh, uv, o = {}) {
  const B = b.B, z = (o.z || 0) + 0.06, tr = o.trim || b.trim;
  B.quad(b.A, [u - ww / 2, y, z], [u + ww / 2, y, z], [u + ww / 2, y + wh, z], [u - ww / 2, y + wh, z], '#ffffff', uv);
  const zb = o.z || 0;
  if (o.sill !== false) B.box('trim', u - ww / 2 - 0.1, y - 0.16, zb, u + ww / 2 + 0.1, y + 0.02, zb + 0.24, tr);
  if (o.lintel === 'flat') B.box('trim', u - ww / 2 - 0.14, y + wh + 0.02, zb, u + ww / 2 + 0.14, y + wh + 0.24, zb + 0.26, tr);
  if (o.lintel === 'tri') {
    const a = u - ww / 2 - 0.2, c = u + ww / 2 + 0.2, Y = y + wh + 0.04, z1 = zb + 0.3;
    B.tri('trim', [a, Y, z1], [c, Y, z1], [u, Y + 0.6, z1], tr);
    B.quad('trim', [a, Y, zb], [a, Y, z1], [u, Y + 0.6, z1], [u, Y + 0.6, zb], tr);
    B.quad('trim', [c, Y, z1], [c, Y, zb], [u, Y + 0.6, zb], [u, Y + 0.6, z1], tr);
    B.quad('trim', [a, Y, zb], [c, Y, zb], [c, Y, z1], [a, Y, z1], tr);
  }
  if (o.shutters) for (const s of [-1, 1]) {
    const cx = u + s * (ww / 2 + 0.3);
    B.box('trim', cx - 0.27, y + 0.04, zb, cx + 0.27, y + wh - 0.05, zb + 0.1, o.shutters, 'flrt');
    for (const k of [0.2, 0.5, 0.8]) B.box('trim', cx - 0.2, y + wh * k - 0.16, zb + 0.1, cx + 0.2, y + wh * k + 0.16, zb + 0.16, shade(o.shutters, 1.2), 'flrtu');
  }
  if (o.flowers) flowerBox(b, u, y - 0.1, ww, zb);
}
function flowerBox(b, u, y, ww, z = 0) {
  const B = b.B;
  B.box('trim', u - ww / 2, y, z + 0.1, u + ww / 2, y + 0.26, z + 0.48, '#8a5a36');
  const cols = ['#ff5c8a', '#ffd43b', '#ff7a3d', '#e64980', '#ffffff'];
  const n = Math.max(3, Math.round(ww / 0.4));
  for (let i = 0; i < n; i++) B.geo('trim', uSph(0), u - ww / 2 + ww * (i + 0.5) / n, y + 0.34, z + 0.3, 0.2, 0.17, 0.2, i % 2 ? '#4fae4a' : cols[(i + b.v) % 5]);
}
function railing(b, x0, x1, y, hh, z, sides = 0, col = b.S.rail) {
  const B = b.B, n = Math.max(1, Math.round((x1 - x0) / 1.3));
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; B.quad2('F:' + b.A, [a, y, z], [c, y, z], [c, y + hh, z], [a, y + hh, z], col, UV.rail); }
  if (sides) for (const x of [x0, x1]) B.quad2('F:' + b.A, [x, y, z - sides], [x, y, z], [x, y + hh, z], [x, y + hh, z - sides], col, UV.rail);
  B.box('trim', x0 - 0.03, y + hh, z - 0.05, x1 + 0.03, y + hh + 0.07, z + 0.05, col, 'fbtlru');
}
function balcony(b, x0, x1, y, proj = 0.75, slab = b.trim, rail = b.S.rail, brackets = true) {
  const B = b.B;
  B.box('trim', x0, y - 0.2, 0, x1, y, proj, slab);
  railing(b, x0 + 0.06, x1 - 0.06, y, 0.95, proj - 0.07, proj - 0.1, rail);
  if (brackets) { const n = Math.max(2, Math.round((x1 - x0) / 1.6)); for (let i = 0; i < n; i++) { const x = x0 + 0.25 + (x1 - x0 - 0.5) * i / (n - 1); B.box('trim', x - 0.1, y - 0.52, 0, x + 0.1, y - 0.2, proj * 0.6, slab, 'flru'); } }
}
function pilaster(b, x, y0, y1, wd = 0.45, proud = 0.2, col = b.trim, cap = true) {
  const B = b.B;
  B.box('trim', x - wd / 2, y0, 0, x + wd / 2, y1, proud, col, 'flr');
  if (cap) { B.box('trim', x - wd / 2 - 0.1, y1 - 0.4, 0, x + wd / 2 + 0.1, y1 - 0.08, proud + 0.1, col); B.box('trim', x - wd / 2 - 0.08, y0, 0, x + wd / 2 + 0.08, y0 + 0.4, proud + 0.08, col, 'flrt'); }
}
function quoins(b, y0, y1, col = b.trim) {
  for (const s of [-1, 1]) { const n = Math.floor((y1 - y0) / 0.62); for (let i = 0; i < n; i++) { const L = i % 2 ? 0.75 : 0.48, xe = s < 0 ? b.x0 : b.x1; b.B.box('trim', Math.min(xe, xe - s * L), y0 + i * 0.62, 0, Math.max(xe, xe - s * L), y0 + i * 0.62 + 0.52, 0.05, col, 'flrt'); } }
}
// Striped shop blind.
function awning(b, x0, x1, y, proj = 0.9, c1 = b.acc, c2 = '#fffaf0', z = 0.2) {
  const B = b.B, n = Math.max(3, Math.round((x1 - x0) / 0.55)) | 1, Y = y - 0.45, z1 = z + proj;
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, col = i % 2 ? c2 : c1, sc = shade(col, 0.6);
    B.quad('trim', [a, Y, z1], [c, Y, z1], [c, y, z], [a, y, z], col);
    B.quad('trim', [c, Y - 0.02, z1], [a, Y - 0.02, z1], [a, y - 0.06, z], [c, y - 0.06, z], sc);
    B.quad('trim', [a, Y - 0.28, z1], [c, Y - 0.28, z1], [c, Y, z1], [a, Y, z1], col);
    B.tri('trim', [a, Y - 0.28, z1], [(a + c) / 2, Y - 0.42, z1], [c, Y - 0.28, z1], col);
  }
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const p = [[x, Y, z1], [x, y, z], [x, Y, z]]; B.tri('trim', ...(s > 0 ? [p[0], p[2], p[1]] : p), c1); B.tri('trim', ...(s > 0 ? p : [p[0], p[2], p[1]]), c1); }
}
// Shops, a house door and a sign band. o: { awn: chance, pil, gfCol, round }
function groundFloor(b, o = {}) {
  const { B, S, x0, x1, gf, R } = b, P = 0.12;
  const gcol = o.col || shade(b.color, 0.94);
  B.box('w:' + S.gfWall, x0 + 0.08, -0.12, 0, x1 - 0.08, gf - 0.2, P, gcol, 'flrt');
  B.box('trim', x0 + 0.02, -0.12, 0, x1 - 0.02, 0.42, P + 0.1, shade(gcol, 0.75), 'flrt');
  const doorW = 1.7, hasDoor = b.w > 5.6 && !o.noDoor, left = R() < 0.5;
  const dx = left ? x0 + 1.25 : x1 - 1.25;
  if (hasDoor) houseDoor(b, dx, o.doorW || doorW, Math.min(3.1, gf - 0.7), P);
  const a = x0 + 0.35 + (hasDoor && left ? 2.1 : 0), c = x1 - 0.35 - (hasDoor && !left ? 2.1 : 0);
  const n = Math.max(1, Math.round((c - a) / 4.6)), uw = (c - a) / n;
  const sh = Math.min(2.75, gf - 1.15), signY = 0.22 + sh + 0.12;
  let si = Math.floor(R() * 8);
  for (let i = 0; i < n; i++) {
    const cx = a + uw * (i + 0.5), hw = Math.min(uw / 2 - 0.22, 2.6), z = P + 0.16;
    B.quad(b.A, [cx - hw, 0.22, z], [cx + hw, 0.22, z], [cx + hw, 0.22 + sh, z], [cx - hw, 0.22 + sh, z], '#ffffff', UV.shop(Math.floor(R() * 2)));
    // frame round the shopfront
    const fc = o.frame || b.trim;
    B.box('trim', cx - hw - 0.18, 0, P, cx - hw, 0.22 + sh + 0.06, P + 0.24, fc, 'flrt');
    B.box('trim', cx + hw, 0, P, cx + hw + 0.18, 0.22 + sh + 0.06, P + 0.24, fc, 'flrt');
    B.box('trim', cx - hw, 0, P, cx + hw, 0.22, P + 0.22, shade(fc, 0.8), 'flrt');
    // sign board
    const bh = Math.min(0.62, gf - 0.35 - signY), bwid = Math.min(hw * 2, bh * 7.6);
    if (bh > 0.3) {
      B.box('trim', cx - hw - 0.12, signY, P, cx + hw + 0.12, signY + bh, P + 0.2, fc, 'flrtu');
      const sz = P + 0.26;
      B.quad(b.A, [cx - bwid / 2, signY + 0.05, sz], [cx + bwid / 2, signY + 0.05, sz], [cx + bwid / 2, signY + bh - 0.05, sz], [cx - bwid / 2, signY + bh - 0.05, sz], '#ffffff', UV.sign(si++));
    }
    if (!b.o.quay && R() < (o.awn ?? 0.6)) awning(b, cx - hw - 0.05, cx + hw + 0.05, signY - 0.02, 0.85, b.pick(WARM), '#fffaf0', P + 0.22);
    else if (R() < 0.5 && !b.o.quay) hangSign(b, cx + hw + 0.1, signY + 0.35, si);
  }
  if (o.band !== false) string(b, gf - 0.06, 0.34, 0.34, b.trim);
  // planters either side of the house door
  if (hasDoor && R() < 0.6 && !b.o.quay) for (const s of [-1, 1]) planter(b, dx + s * 1.02, P + 0.28);
}
function planter(b, x, z) {
  b.B.cyl('trim', x, 0, z, 0.2, 0.45, '#b5603a', 1.25, 8);
  b.B.geo('trim', uSph(1), x, 0.78, z, 0.33, 0.4, 0.33, ['#2f7a3a', '#63bb52']);
}
function houseDoor(b, x, dw, dh, P) {
  b.B.quad(b.A, [x - dw / 2, 0.14, P + 0.16], [x + dw / 2, 0.14, P + 0.16], [x + dw / 2, 0.14 + dh, P + 0.16], [x - dw / 2, 0.14 + dh, P + 0.16], '#ffffff', UV.door);
  b.B.box('trim', x - dw / 2 - 0.1, 0, P, x + dw / 2 + 0.1, 0.14, P + 0.36, '#d9d2c4', 'flrt');
}
function hangSign(b, x, y, i) {
  const B = b.B;
  B.box('trim', x - 0.04, y, 0.2, x + 0.04, y + 0.08, 1.0, '#25252b', 'flrtu');
  B.box('trim', x - 0.06, y - 0.72, 0.38, x + 0.06, y - 0.06, 0.96, b.pick(WARM), 'fblrtu');
  for (const s of [-1, 1]) B.geo('trim', uSph(0), x + s * 0.1, y - 0.39, 0.67, 0.04, 0.16, 0.16, '#fff6da');
}
// Windows on the sides and back, only where the neighbour does not hide them.
function sideWindows(b, o = {}) {
  const { B, S, d, x0, x1 } = b, ww = S.ww * 0.95, wh = Math.min(S.wh, b.fh * 0.78);
  const n = Math.max(1, Math.floor((d - 1.2) / (S.bay * 1.15)));
  for (let k = 0; k < b.nf; k++) {
    const y = b.fy(k) + (b.fh - wh) * 0.45;
    for (let i = 0; i < n; i++) {
      const zc = -0.6 - (d - 1.2) * (i + 0.5) / n, uv = UV.win((k * 3 + i * 5 + b.v) % 4), e = 0.06;
      if (y + wh > (b.o.nr || 0)) B.quad(b.A, [x1 + e, y, zc + ww / 2], [x1 + e, y, zc - ww / 2], [x1 + e, y + wh, zc - ww / 2], [x1 + e, y + wh, zc + ww / 2], '#e6e6ee', uv);
      if (y + wh > (b.o.nl || 0)) B.quad(b.A, [x0 - e, y, zc - ww / 2], [x0 - e, y, zc + ww / 2], [x0 - e, y + wh, zc + ww / 2], [x0 - e, y + wh, zc - ww / 2], '#e6e6ee', uv);
    }
    if (o.back !== false) for (let i = 0; i < b.nb; i++) {
      const x = b.bx(i), z = -d - 0.06;
      B.quad(b.A, [x + ww / 2, y, z], [x - ww / 2, y, z], [x - ww / 2, y + wh, z], [x + ww / 2, y + wh, z], '#e6e6ee', UV.win((k + i * 3 + b.v) % 4));
    }
  }
}
function eachBay(b, f) { for (let k = 0; k < b.nf; k++) for (let i = 0; i < b.nb; i++) f(k, i, b.bx(i), b.fy(k)); }
const wv = (b, k, i) => UV.win((k * 7 + i * 5 + b.v * 3 + (i * k) % 3) % 4);

function mansard(b, hgt = 2.9, clear = 0) {
  const { B, x0, x1, d, h } = b, inset = 0.95;
  B.hip('w:roof', x0 + 0.05, x1 - 0.05, h + 0.02, hgt, -d + 0.05, -0.12, inset, inset, b.S.roofC, shade(b.S.roofC, 1.15));
  const n = Math.max(1, b.nb - (b.nb > 3 ? 1 : 0));
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; if (Math.abs(x) >= clear) dormer(b, x, h + 0.25, 0.02, 1.25, 1.7, i); }
  B.box('trim', x0 + inset + 0.1, h + hgt + 0.02, -1.22, x1 - inset - 0.1, h + hgt + 0.2, -1.04, shade(b.S.roofC, 0.8), 'fbtlr');
}
function dormer(b, x, y, z, ww, wh, i = 0, frame = b.trim) {
  const B = b.B, hw = ww / 2, zb = z - 1.5;
  B.box('trim', x - hw, y, zb, x + hw, y + wh, z, frame, 'flr');
  B.quad(b.A, [x - hw * 0.86, y + 0.06, z + 0.06], [x + hw * 0.86, y + 0.06, z + 0.06], [x + hw * 0.86, y + wh - 0.04, z + 0.06], [x - hw * 0.86, y + wh - 0.04, z + 0.06], '#ffffff', UV.top);
  if ((b.v + i) % 2) B.gable('trim', x - hw - 0.16, x + hw + 0.16, y + wh, 0.6, zb, z + 0.18, shade(b.S.roofC, 0.85), 'z', frame);
  else { B.geo('trim', uCyl(1, 12), x, y + wh - 0.02, z + 0.14, hw + 0.14, z - zb + 0.14, 0.42, shade(b.S.roofC, 0.85), -PI / 2); }
}
function chimney(b, x, y, z, hh = 1.6, col = '#b3654a', pots = 2) {
  const B = b.B, wd = 0.5 + pots * 0.32;
  B.box('w:brick', x - wd / 2, y, z - 0.4, x + wd / 2, y + hh, z + 0.4, col, 'fblr');
  B.box('trim', x - wd / 2 - 0.1, y + hh, z - 0.5, x + wd / 2 + 0.1, y + hh + 0.2, z + 0.5, shade(col, 0.8), 'fblrtu');
  for (let i = 0; i < pots; i++) B.cyl('trim', x - (pots - 1) * 0.2 + i * 0.4, y + hh + 0.2, z, 0.14, 0.5, '#e08a5a', 0.8, 7);
}
function turret(b, x, y, z, r, hh, domeC, onion = true) {
  const B = b.B;
  B.cyl('trim', x, y, z, r, hh, b.trim, 1, 10);
  B.cyl('trim', x, y + hh, z, r + 0.18, 0.22, shade(b.trim, 0.92), 1, 10);
  B.geo('trim', onion ? uOnion() : uDome(10), x, y + hh + 0.2, z, r, r * 1.05, r, domeC);
  B.cyl('trim', x, y + hh + r * 1.5, z, 0.06, 1, '#e8c34a', 0.3, 5);
}
function tank(b, x, y, z) {
  const B = b.B;
  for (const [a, c] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) B.box('trim', x + a - 0.07, y, z + c - 0.07, x + a + 0.07, y + 1.6, z + c + 0.07, '#4a4a52', 'fblr');
  B.cyl('trim', x, y + 1.5, z, 1.25, 2.2, ['#8a5a38', '#b57a4a'], 0.96, 12);
  B.geo('trim', uCone(12), x, y + 3.7, z, 1.45, 1, 1.45, '#6a4a36');
}
function acUnit(b, x, y, z) {
  b.B.box('trim', x - 0.4, y, z, x + 0.4, y + 0.6, z + 0.35, '#eef0f2', 'fblrtu');
  b.B.geo('trim', uCyl(1, 10), x, y + 0.3, z + 0.35, 0.22, 0.06, 0.22, '#7a828e', PI / 2);
}
function roofClutter(b, y, n = 3) {
  const B = b.B;
  for (let i = 0; i < n; i++) {
    const x = b.x0 + 1.4 + (b.x1 - b.x0 - 2.8) * b.R(), z = -b.d * (0.3 + 0.16 * i);
    if (i === 0) { B.box('trim', x - 1, y, z - 0.8, x + 1, y + 1.9, z + 0.8, shade(b.color, 0.85), 'fblrt'); } else if (i === 1) acUnit(b, x, y, z); else { B.cyl('trim', x, y, z, 0.05, 2.6, '#555', 1, 5); B.box('trim', x - 0.6, y + 2.2, z - 0.03, x + 0.6, y + 2.26, z + 0.03, '#555', 'fblrtu'); }
  }
}
function neonH(b, x, y, sw, z, i) {
  const B = b.B, sh = sw * 0.3125;
  B.box('trim', x - sw / 2 - 0.12, y - 0.12, 0, x + sw / 2 + 0.12, y + sh + 0.12, z, '#262233', 'fblrtu');
  B.quad('neon', [x - sw / 2, y, z + 0.06], [x + sw / 2, y, z + 0.06], [x + sw / 2, y + sh, z + 0.06], [x - sw / 2, y + sh, z + 0.06], '#ffffff', UV.neonH(i));
}
// A sign sticking out from the wall.
function neonV(b, x, y, sh, i, sw = sh / 3) {
  const B = b.B, za = 0.2, zb = za + sw;
  B.box('trim', x - 0.16, y - 0.1, za - 0.06, x + 0.16, y + sh + 0.1, zb + 0.06, '#2a2638', 'fbtu');
  for (const s of [-1, 1]) {
    const X = x + s * 0.22;
    if (s > 0) B.quad('neon', [X, y, zb], [X, y, za], [X, y + sh, za], [X, y + sh, zb], '#ffffff', UV.neonV(i));
    else B.quad('neon', [X, y, za], [X, y, zb], [X, y + sh, zb], [X, y + sh, za], '#ffffff', UV.neonV(i));
  }
  for (const yy of [y + 0.3, y + sh - 0.3]) B.box('trim', x - 0.05, yy, 0, x + 0.05, yy + 0.1, za - 0.06, '#555', 'lrtu');
}
// Square bay window with angled cheeks.
function bayWindow(b, x, ww, y0, y1, proj = 0.65, col = b.trim, floors = 1, roofC = b.S.roofC) {
  const B = b.B, hw = ww / 2, iw = hw - proj * 0.6;
  const faces = [[[-iw, proj], [iw, proj]], [[-hw, 0], [-iw, proj]], [[iw, proj], [hw, 0]]];
  for (const [p, q] of faces) B.quad('trim', [x + p[0], y0, p[1]], [x + q[0], y0, q[1]], [x + q[0], y1, q[1]], [x + p[0], y1, p[1]], col);
  const fh = (y1 - y0) / floors;
  for (let f = 0; f < floors; f++) faces.forEach(([p, q], i) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / -L, nz = (q[0] - p[0]) / L, e = 0.06;
    const n = i ? 1 : Math.max(1, Math.round(L / 1.5));
    for (let j = 0; j < n; j++) {
      const A = (t) => [x + p[0] + (q[0] - p[0]) * t + nx * e, p[1] + (q[1] - p[1]) * t + nz * e];
      const s = A((j + 0.06) / n), t = A((j + 0.94) / n), ya = y0 + fh * f + 0.5, yb = y0 + fh * (f + 1) - 0.3;
      B.quad(b.A, [s[0], ya, s[1]], [t[0], ya, t[1]], [t[0], yb, t[1]], [s[0], yb, s[1]], '#ffffff', UV.win((f + j + i + b.v) % 4));
    }
  });
  B.quad('trim', [x - hw, y0, 0], [x + hw, y0, 0], [x + iw, y0, proj], [x - iw, y0, proj], shade(col, 0.7)); // underside
  B.quad('trim', [x - iw - 0.05, y1, proj + 0.05], [x + iw + 0.05, y1, proj + 0.05], [x + hw - 0.3, y1 + 0.55, 0], [x - hw + 0.3, y1 + 0.55, 0], roofC);
  B.tri('trim', [x - hw - 0.05, y1, 0], [x - iw - 0.05, y1, proj + 0.05], [x - hw + 0.3, y1 + 0.55, 0], roofC);
  B.tri('trim', [x + iw + 0.05, y1, proj + 0.05], [x + hw + 0.05, y1, 0], [x + hw - 0.3, y1 + 0.55, 0], roofC);
}
function crenels(b, y, col, kind = 'block', z = -0.1) {
  const n = Math.max(3, Math.round(b.w / 1)), s = (b.x1 - b.x0) / n;
  for (let i = 0; i < n; i++) {
    const x = b.x0 + s * (i + 0.5);
    if (kind === 'tri') { b.B.tri('trim', [x - s * 0.42, y, z], [x + s * 0.42, y, z], [x, y + 0.8, z], col); b.B.tri('trim', [x + s * 0.42, y, z], [x - s * 0.42, y, z], [x, y + 0.8, z], col); }
    else b.B.box('trim', x - s * 0.28, y, z - 0.3, x + s * 0.28, y + 0.6, z, col, 'fblrt');
  }
}

// Small details: the world hides these in cells the player is not near.
const fine = (f) => (b, ...a) => { const was = b.B.fine; b.B.fine = true; f(b, ...a); b.B.fine = was; };
/* eslint-disable no-func-assign */
win = fine(win); flowerBox = fine(flowerBox); railing = fine(railing); balcony = fine(balcony); quoins = fine(quoins);
awning = fine(awning); groundFloor = fine(groundFloor); cornice = fine(cornice); acUnit = fine(acUnit); string = fine(string); pilaster = fine(pilaster);

// ---------- style recipes ----------
const D = {
  // Budapest: pastel stucco, stone base, pediments, tall pilasters, mansard, corner domes.
  classic(b) {
    const { B, S, x0, x1, h, nf, nb, v, color } = b;
    body(b); groundFloor(b, { awn: 0.45 });
    const bal = Math.floor(nb / 2);
    eachBay(b, (k, i, x, y) => {
      const first = k === 0, last = k === nf - 1 && nf > 1;
      win(b, x, y + 0.62, S.ww, Math.min(S.wh, b.fh - 1.1), last && v % 2 ? UV.top : wv(b, k, i), { lintel: first ? ((i + v) % 2 ? 'tri' : 'flat') : last ? null : 'flat', flowers: !first && (i + k + b.v2) % 5 === 0 });
      if (first && i === bal) balcony(b, x - 1.25, x + 1.25, y + 0.08, 0.8);
    });
    for (let k = 1; k < nf; k++) string(b, b.fy(k) + 0.02, 0.2, 0.12);
    for (let i = 0; i <= nb; i += v > 1 ? nb : 1) pilaster(b, Math.max(x0 + 0.24, Math.min(x1 - 0.24, x0 + 0.25 + b.bw * i)), b.gf + 0.14, h - 0.75, 0.4, 0.2);
    cornice(b, h, 0.45);
    sideWindows(b); mansard(b, 2.6, v === 1 ? 2.7 : 0);
    if (v === 0 || v === 3) turret(b, v ? x0 + 1.4 : x1 - 1.4, h, -1.5, 1.15, 3.1, '#4fa58e');
    if (v !== 0) chimney(b, 0.6, h + 2.4, -b.d * 0.6, 1.2);
    if (v === 1) { const y = h - 0.02; B.box('trim', -1.5, y, -0.3, 1.5, y + 1.3, 0.05, b.trim, 'fblrt'); B.gable('trim', -1.8, 1.8, y + 1.3, 0.9, -0.34, 0.15, shade(color, 0.95), 'z', b.trim); B.geo('trim', uSph(1), 0, y + 0.68, 0.05, 0.42, 0.42, 0.14, '#e8c34a'); }
  },

  // Mexico City: bright walls, white surrounds, iron balconies, shaped parapets, tiles.
  colonial(b) {
    const { B, S, x0, x1, h, nf, nb, v } = b;
    body(b); groundFloor(b, { awn: 0.35, col: v % 2 ? '#9c4a3a' : shade(b.color, 0.86), frame: '#fff0d6' });
    eachBay(b, (k, i, x, y) => {
      const bal = (i + v) % 2 === 0;
      win(b, x, y + (bal ? 0.25 : 0.75), S.ww, Math.min(S.wh, b.fh - 0.95), bal ? UV.special : wv(b, k, i), { lintel: 'flat', sill: !bal });
      if (bal) { balcony(b, x - 1.1, x + 1.1, y + 0.2, 0.65); if ((i + k) % 2) flowerBox(b, x, y + 0.24, 1.2, 0); }
    });
    for (let k = 1; k < nf; k++) string(b, b.fy(k) - 0.02, 0.18, 0.12);
    quoins(b, b.gf + 0.2, h - 0.7);
    // tile frieze
    const n = Math.round(b.w / 0.5);
    for (let i = 0; i < n; i++) { const x = x0 + 0.1 + (x1 - x0 - 0.2) * (i + 0.5) / n; B.box('trim', x - 0.16, h - 0.5, 0, x + 0.16, h - 0.18, 0.08, i % 2 ? '#2f6fd0' : '#ffd43b', 'flrtu'); }
    string(b, h + 0.02, 0.24, 0.34);
    sideWindows(b);
    parapet(b, 0.75, b.color, h);
    if (v < 2) { // curved espadaña top
      B.box('trim', -1.9, h + 0.7, -0.4, 1.9, h + 1.7, -0.12, b.color, 'fblr');
      B.geo('trim', uCyl(1, 20), 0, h + 1.65, -0.34, 1.84, 0.16, 1.2, b.color, PI / 2);
      B.geo('trim', uCyl(1, 16), 0, h + 1.6, -0.12, 0.62, 0.1, 0.62, '#fff6e4', PI / 2); B.geo('trim', uCyl(1, 12), 0, h + 1.6, 0.0, 0.4, 0.06, 0.4, '#2f6fd0', PI / 2);
    }
    for (const x of v === 2 ? [x0 + 0.4, 0, x1 - 0.4] : [x0 + 0.4, x1 - 0.4]) { B.cyl('trim', x, h + 0.75, -0.2, 0.2, 0.5, b.trim, 0.6, 8); B.geo('trim', uSph(1), x, h + 1.45, -0.2, 0.28, 0.28, 0.28, b.trim); }
    if (v === 3) { B.cyl('trim', x1 - 2.2, h, -3.4, 1.4, 1.3, b.trim, 1, 10); B.geo('trim', uDome(12), x1 - 2.2, h + 1.3, -3.4, 1.4, 1.3, 1.4, '#f2b632'); }
    roofClutter(b, h, 1);
  },

  // Paris: cream stone, tall French windows, running iron balconies, zinc mansard.
  haussmann(b) {
    const { B, S, x0, x1, h, nf, nb, v } = b;
    body(b); groundFloor(b, { awn: 0.85, frame: v % 2 ? '#7a1f2e' : '#1f4a38' });
    eachBay(b, (k, i, x, y) => {
      const run = k === 0 || (k === nf - 1 && nf > 2);
      win(b, x, y + 0.14, S.ww, Math.min(S.wh, b.fh - 0.6), k === nf - 1 ? UV.top : wv(b, k, i), { sill: false, lintel: run ? null : 'flat' });
      if (!run) { railing(b, x - 0.75, x + 0.75, y + 0.12, 0.8, 0.22, 0.2); }
    });
    for (let k = 0; k < nf; k++) if (k === 0 || (k === nf - 1 && nf > 2)) balcony(b, x0 + 0.2, x1 - 0.2, b.fy(k) + 0.14, 0.7);
    if (v > 1) for (const i of [0, nb]) pilaster(b, i ? x1 - 0.22 : x0 + 0.22, b.fy(1) + 0.1, b.fy(nf - 1) - 0.4, 0.36, 0.16);
    cornice(b, h, 0.42);
    sideWindows(b); mansard(b, 3);
    chimney(b, x0 + 0.75, h + 0.6, -b.d * 0.5, 3.4, '#e2cfae', 3);
    if (v % 2) chimney(b, x1 - 0.75, h + 0.6, -b.d * 0.35, 3.3, '#d9a98a', 2);
    if (v === 0) { B.geo('w:roof', uDome(14), 0, h + 1.2, -1.9, 2.1, 3.4, 1.8, b.S.roofC); B.cyl('trim', 0, h + 4.4, -1.9, 0.3, 1.1, '#8aa0b0', 0.2, 8); }
  },

  // London: brick, white ground floor, sash windows that shrink as they rise, bays, pots.
  georgian(b) {
    const { B, S, x0, x1, h, nf, nb, v } = b;
    const stucco = v === 3;
    if (stucco) { b.color = '#faf3e4'; b.W = 'w:stucco'; }
    body(b);
    groundFloor(b, { awn: 0.25, col: stucco ? '#f2e7d0' : '#f6efe0' });
    const bay = v % 2 === 0 && nb > 2 ? Math.floor(nb / 2) : -1;
    eachBay(b, (k, i, x, y) => {
      if (bay === i && k < Math.max(1, nf - 1)) return;
      if (bay >= 0 && Math.abs(i - bay) === 1 && k < Math.max(1, nf - 1) && b.bw < 2.2) return;
      const wh = Math.min(S.wh, b.fh - 0.9) * (1 - 0.14 * Math.min(k, 2));
      win(b, x, y + 0.5, S.ww, wh, k === nf - 1 ? UV.top : wv(b, k, i), { lintel: k === 0 ? (stucco ? 'tri' : 'flat') : stucco ? 'flat' : null, flowers: k === 0 && (i + b.v2) % 2 === 0 });
    });
    if (bay >= 0) bayWindow(b, b.bx(bay), 2.5, b.gf + 0.15, b.fy(Math.max(1, nf - 1)) - 0.5, 0.65, '#ffffff', Math.max(1, nf - 1));
    string(b, b.fy(Math.max(1, nf - 1)), 0.2, 0.14);
    if (v === 1) { // railed balcony over the shop
      balcony(b, x0 + 0.3, x1 - 0.3, b.gf + 0.18, 0.7, '#ffffff', '#1c1c22', false);
    }
    cornice(b, h, 0.35, '#ffffff', 2, v !== 2);
    sideWindows(b);
    if (v === 2) { // Dutch-style gable
      B.box(b.W, -2, h, -0.55, 2, h + 1.6, -0.06, b.color, 'fblr'); B.geo(b.W, uCyl(1, 16), 0, h + 1.55, -0.5, 1.94, 0.37, 1.3, b.color, PI / 2); win(b, 0, h + 0.35, 1.2, 1.5, UV.top, { z: -0.06 });
    } else parapet(b, 0.6, stucco ? '#fffaf0' : shade(b.color, 1.1), h);
    B.hip('w:roof', x0 + 0.45, x1 - 0.45, h + 0.05, 1.9, -b.d + 0.45, -0.75, 1.8, 2.2, b.S.roofC);
    chimney(b, x0 + 0.95, h, -b.d * 0.4, 2.9, '#a85a42', 3); chimney(b, x1 - 0.95, h, -b.d * 0.6, 2.9, '#a85a42', 3);
  },

  // New York: set-back towers, Art Deco crowns, water tanks, screens, fire escapes.
  skyscraper(b) {
    const { B, S, d, h, v, R } = b, kind = v; // 0 deco stone, 1 glass, 2 brick walk-up style, 3 stepped glass
    const glass = kind === 1 || kind === 3;
    if (glass) b.color = b.pick(['#8fb8dc', '#7fc0c8', '#a4b4e0']); else b.color = kind === 2 ? b.pick(['#b56448', '#a85a50', '#c98a5a']) : b.pick(['#ead9b4', '#d9c39a', '#e2cdb8']);
    b.W = kind === 2 ? 'w:brick' : glass ? 'w:stucco' : 'w:stone';
    const tiers = kind === 1 ? [[0, 1, 0]] : [[0, 0.58, 0], [0.58, 0.84, 1.3], [0.84, 1, 2.5]];
    tiers.forEach(([a, c, ins], ti) => {
      const X0 = b.x0 + ins, X1 = b.x1 - ins, Z1 = -ins, Z0 = -d + ins * 0.8, y0 = ti ? h * a : -0.12, y1 = h * c;
      walls(b, X0, X1, y0, y1, Z0, Z1);
      B.quad('trim', [X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0], S.roofC);
      const ys = ti ? y0 + 0.3 : b.gf + 0.3, nfl = Math.max(1, Math.round((y1 - 0.7 - ys) / S.fh)), fh = (y1 - 0.7 - ys) / nfl;
      const n = Math.max(1, Math.round((X1 - X0 - 0.4) / S.bay)), bw = (X1 - X0 - 0.4) / n, ww = glass ? bw * 0.94 : bw * 0.7, wh = glass ? fh * 0.9 : fh * 0.66;
      const m = Math.max(1, Math.round((Z1 - Z0 - 0.4) / S.bay)), mw = (Z1 - Z0 - 0.4) / m, sw = glass ? mw * 0.94 : mw * 0.7;
      for (let k = 0; k < nfl; k++) {
        const y = ys + fh * k + (fh - wh) / 2;
        for (let i = 0; i < n; i++) {
          const x = X0 + 0.2 + bw * (i + 0.5), uv = UV.win((k * 5 + i * 3 + b.v2) % 4), z = Z1 + 0.06;
          B.quad(b.A, [x - ww / 2, y, z], [x + ww / 2, y, z], [x + ww / 2, y + wh, z], [x - ww / 2, y + wh, z], '#ffffff', uv);
          if (k % 2 === 0) B.quad(b.A, [x + ww / 2, y, Z0 - 0.06], [x - ww / 2, y, Z0 - 0.06], [x - ww / 2, y + wh, Z0 - 0.06], [x + ww / 2, y + wh, Z0 - 0.06], '#dfe6f0', uv);
        }
        for (let i = 0; i < m; i++) {
          const z = Z1 - 0.2 - mw * (i + 0.5), uv = UV.win((k * 3 + i + b.v2) % 4), e = 0.06;
          if (y + wh > (b.o.nr || 0)) B.quad(b.A, [X1 + e, y, z + sw / 2], [X1 + e, y, z - sw / 2], [X1 + e, y + wh, z - sw / 2], [X1 + e, y + wh, z + sw / 2], '#e6ecf4', uv);
          if (y + wh > (b.o.nl || 0)) B.quad(b.A, [X0 - e, y, z - sw / 2], [X0 - e, y, z + sw / 2], [X0 - e, y + wh, z + sw / 2], [X0 - e, y + wh, z - sw / 2], '#e6ecf4', uv);
        }
      }
      if (!glass) for (let i = 0; i <= n; i++) { const x = Math.min(X1 - 0.2, Math.max(X0 + 0.2, X0 + 0.2 + bw * i)); B.box('trim', x - 0.17, ti ? y0 : b.gf + 0.1, Z1, x + 0.17, y1 + (ti === 2 ? 0.9 : 0.3), Z1 + 0.22, kind === 2 ? shade(b.color, 0.85) : b.trim, 'flrt'); }
      else for (let i = 0; i <= n; i++) { const x = Math.min(X1 - 0.08, Math.max(X0 + 0.08, X0 + 0.2 + bw * i)); B.box('trim', x - 0.06, ti ? y0 : b.gf + 0.1, Z1, x + 0.06, y1, Z1 + 0.16, '#f4f7fb', 'flr'); }
      B.box('trim', X0 + 0.05, y1 - 0.5, Z1, X1 - 0.05, y1 + 0.08, Z1 + 0.3, kind === 2 ? '#e8d3a8' : b.trim, 'flrtu');
      B.box('trim', X0 + 0.3, y1, Z1 - 0.5, X1 - 0.3, y1 + 0.5, Z1 - 0.2, b.trim, 'fblrt');
    });
    const last = tiers[tiers.length - 1], ti = last[2];
    if (kind === 0) { // deco crown
      const zc = -d / 2;
      B.box('trim', -2.2, h, zc - 1.8, 2.2, h + 1.6, zc + 1.8, b.trim, 'fblrt'); B.box('trim', -1.4, h + 1.6, zc - 1.1, 1.4, h + 3, zc + 1.1, '#f2c94c', 'fblrt'); B.geo('trim', uCone(4), 0, h + 3, zc, 1.1, 5.5, 1.1, '#4fb0a0', 0, PI / 4);
    } else if (kind === 2) { tank(b, 0.6, h, -d / 2); }
    else if (kind === 1) { tank(b, b.x1 - 2.6, h, -d * 0.6); roofClutter(b, h, 2); }
    else { B.cyl('trim', 0, h, -d / 2, 0.25, 8, '#c9d2dc', 0.2, 6); B.geo('lit', uSph(1), 0, h + 8, -d / 2, 0.3, 0.3, 0.3, '#ff5a5a'); }
    groundFloor(b, { awn: 0.3, noDoor: b.w < 9, frame: '#2a2f3f' });
    if (kind === 2) { // fire escape on the lower floors
      const x = b.v2 % 2 ? b.x0 + 1.8 : b.x1 - 1.8;
      for (let k = 0; k < 4; k++) {
        const y = b.gf + 0.6 + k * 3.6; B.box('trim', x - 1.2, y, 0.02, x + 1.2, y + 0.1, 0.9, '#33333b', 'flrtub');
        railing(b, x - 1.18, x + 1.18, y + 0.1, 0.85, 0.85, 0.8, '#33333b');
        if (k < 3) B.bar('trim', [x - 0.9, y + 0.1, 0.5], [x + 0.9, y + 3.6, 0.5], 0.14, '#33333b');
      }
    }
    const ns = 2 + Math.floor(R() * 2); let y = 7 + R() * 2;
    for (let i = 0; i < ns; i++) {
      const sw = Math.min(b.w * 0.82, 7 + R() * 4) * (kind === 2 ? 0.55 : 1), x = kind === 2 ? (b.v2 % 2 ? b.x1 - sw / 2 - 0.5 : b.x0 + sw / 2 + 0.5) : (R() - 0.5) * (b.w - sw - 0.8);
      if (y + sw * 0.3125 < h * 0.56) neonH(b, x, y, sw, 0.36, [0, 1, 2, 4, 5, 7][(B.sign = (B.sign ?? 0) + 1) % 6]);
      y += sw * 0.3125 + 2 + R() * 2;
    }
    if (R() < 0.6) neonV(b, R() < 0.5 ? b.x0 + 0.7 : b.x1 - 0.7, 6.5 + R() * 4, 3.3, [1, 3, 5, 7][b.v2], 1.1);
  },

  // Rome: warm stucco, green shutters, tiled roofs with deep eaves, roof terraces.
  roman(b) {
    const { B, S, x0, x1, d, h, nf, v } = b, sc = S.shutters[b.v2 % 3];
    body(b); groundFloor(b, { awn: 0.5, col: '#ecd2a0', frame: '#fbeccc' });
    eachBay(b, (k, i, x, y) => {
      const last = k === nf - 1;
      win(b, x, y + 0.7, S.ww, Math.min(S.wh, b.fh - 1.1), last && v === 1 ? UV.top : wv(b, k, i), { shutters: (i + k * 2 + v) % 7 ? sc : null, lintel: k === 0 ? (v % 2 ? 'tri' : 'flat') : null, flowers: (i * 2 + k + v) % 3 === 0 });
    });
    if (v === 2 && nf) { const x = b.bx(Math.floor(b.nb / 2)); balcony(b, x - 1.5, x + 1.5, b.gf + 0.3, 0.75); }
    string(b, b.fy(nf - 1 > 0 ? nf - 1 : 0) + 0.04, 0.16, 0.12);
    quoins(b, b.gf + 0.2, h - 0.5);
    cornice(b, h + 0.04, 0.5, '#fbeccc', 1, true);
    sideWindows(b);
    if (v === 3) { // roof terrace with plants
      parapet(b, 0.8, '#fbeccc', h);
      for (const x of [x0 + 0.8, x1 - 0.8]) B.box('trim', x - 0.1, h, -2.6, x + 0.1, h + 2.5, -2.4, '#8a5a36', 'fblr');
      B.box('trim', x0 + 0.6, h + 2.5, -d * 0.5, x1 - 0.6, h + 2.62, -2.2, '#8a5a36', 'fblrtu');
      for (let i = 0; i < 5; i++) B.geo('trim', uSph(1), x0 + 1 + (x1 - x0 - 2) * i / 4, h + 0.95, -0.55, 0.5, 0.45, 0.4, ['#2f7a3a', i % 2 ? '#ff7aa8' : '#6cc25a']);
    } else {
      const ov = 0.6; // eaves
      B.gable('w:roof', x0 - 0.02, x1 + 0.02, h + 0.12, 2.1 + v * 0.2, -d + 0.1, ov, S.roofC, 'x', b.color);
      B.quad('trim', [x0, h + 0.06, 0], [x1, h + 0.06, 0], [x1, h + 0.06, ov], [x0, h + 0.06, ov], '#8a5a36');
      chimney(b, b.v2 % 2 ? x0 + 1.8 : x1 - 1.8, h + 0.7, -d * 0.35, 1.8, '#d98a5a', 1);
    }
    if (v === 0) { B.box('trim', -1.6, h + 0.4, -d * 0.8, 1.6, h + 3.6, -d * 0.45, b.color, 'fblr'); B.hip('w:roof', -1.9, 1.9, h + 3.6, 0.9, -d * 0.8 - 0.3, -d * 0.45 + 0.3, 1.6, 1.2, S.roofC); win(b, 0, h + 1.9, 1.2, 1.4, UV.top, { z: -d * 0.45 }); }
  },

  // Barcelona: wavy balconies and roofline, mosaic dots, glazed gallery, candy chimneys.
  modernista(b) {
    const { B, S, x0, x1, h, nf, nb, v, d, R } = b, MO = ['#2a9df4', '#f4c430', '#e8527a', '#3fbf7f', '#ff8a3d'];
    body(b); groundFloor(b, { awn: 0.4, frame: '#fff0d4' });
    const gal = v % 2 === 0 && nb > 2 ? Math.floor(nb / 2) : -1;
    eachBay(b, (k, i, x, y) => {
      if (gal === i && k < nf - 1) return;
      win(b, x, y + 0.35, S.ww, Math.min(S.wh, b.fh - 0.7), k === nf - 1 ? UV.top : wv(b, k, i), { sill: false });
      if (k < nf - 1 || v === 1) { // rounded mask balcony
        const bal = v === 3 ? '#f6f0e4' : b.trim;
        B.geo('trim', uDome(12), x, y + 0.36, 0.02, 1.2, 0.55, 0.75, bal, PI, 0, 0);
        railing(b, x - 0.9, x + 0.9, y + 0.36, 0.8, 0.55, 0.5);
        B.box('trim', x - 1.15, y + 0.3, 0, x + 1.15, y + 0.42, 0.7, bal);
      }
    });
    if (gal >= 0) bayWindow(b, b.bx(gal), 2.7, b.gf + 0.2, b.fy(Math.max(1, nf - 1)) - 0.45, 0.7, '#e9d3a8', Math.max(1, nf - 1), '#4fa58e');
    // mosaic dots
    for (let j = 0; j < 26; j++) { const x = x0 + 0.4 + (x1 - x0 - 0.8) * R(), y = b.gf + 0.4 + (h - b.gf - 1.2) * R(); B.geo('trim', uCyl(1, 6), x, y, 0, 0.15, 0.04, 0.15, MO[j % 5], PI / 2); }
    // wavy roofline
    const n = 14, f = (t) => 0.7 + 0.55 * Math.sin(t * PI * (v === 1 ? 2 : 4) + (v === 1 ? -PI / 2 : 0)) + (v === 1 ? 0.6 : 0);
    for (let i = 0; i < n; i++) {
      const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, ya = h + f(i / n), yc = h + f((i + 1) / n);
      B.quad('trim', [a, h - 0.3, 0.16], [c, h - 0.3, 0.16], [c, yc, 0.16], [a, ya, 0.16], b.trim);
      B.quad('trim', [c, h, -0.3], [a, h, -0.3], [a, ya, -0.3], [c, yc, -0.3], b.trim);
      B.quad('trim', [a, ya, 0.22], [c, yc, 0.22], [c, yc, -0.34], [a, ya, -0.34], MO[(i >> 1) % 5]);
      B.quad('trim', [a, ya - 0.2, 0.22], [c, yc - 0.2, 0.22], [c, yc, 0.22], [a, ya, 0.22], MO[(i >> 1) % 5]);
    }
    sideWindows(b);
    for (let j = 0; j < 2; j++) { // twisted chimneys
      const x = (j ? 0.28 : -0.28) * b.w, z = -d * (0.35 + j * 0.2);
      B.cyl('trim', x, h, z, 0.55, 1.9, [MO[(v + j) % 5], '#fff5e2'], 0.6, 6); B.geo('trim', uSph(1), x, h + 2.1, z, 0.62, 0.5, 0.62, MO[(v + j + 2) % 5]); B.geo('trim', uCone(8), x, h + 2.4, z, 0.4, 0.9, 0.4, '#fff5e2');
    }
    if (v === 2) turret(b, x1 - 1.5, h, -1.7, 1.1, 2.2, '#3fbf9f');
  },

  // Tokyo: slim blocks stacked with signs, AC units, strip balconies, roof hoardings.
  neon(b) {
    const { B, S, x0, x1, h, nf, nb, v, R, o } = b, next = () => (B.sign = (B.sign ?? 0) + 3) % 8;
    body(b); groundFloor(b, { awn: 0.3, noDoor: true, frame: v % 2 ? '#d62839' : '#2a3a6a', band: nf > 0 });
    const signBay = v % 2 ? 0 : nb - 1;
    eachBay(b, (k, i, x, y) => {
      win(b, x, y + 0.75, S.ww, Math.min(S.wh, b.fh - 1), k % 4 === 1 && v === 2 ? UV.special : wv(b, k, i), { sill: v !== 1 });
      if (v !== 1 && (k * 3 + i * 2 + v) % 7 === 0) acUnit(b, x + 0.5, y + 0.12, 0.02);
    });
    if (v === 1) for (let k = 0; k < nf; k++) { // strip balconies
      const y = b.fy(k) + 0.02; B.box('trim', x0 + 0.1, y - 0.16, 0, x1 - 0.1, y + 0.6, 0.6, k % 2 ? '#f6f7fa' : shade(b.color, 1.2), 'flrtu');
    } else if (v === 3) for (let i = 0; i <= nb; i++) { const x = Math.max(x0 + 0.15, Math.min(x1 - 0.15, x0 + 0.25 + b.bw * i)); B.box('trim', x - 0.13, b.gf, 0, x + 0.13, h + 0.1, 0.28, b.acc, 'flrt'); }
    else for (let k = 0; k < nf; k++) string(b, b.fy(k) + 0.05, 0.3, 0.16, k % 3 ? b.trim : b.acc);
    sideWindows(b);
    if (o.low) { parapet(b, 0.35, b.trim, h); if (h > 5.4 && nf) neonH(b, 0, b.gf + 0.25, Math.min(3.2, b.w * 0.5), 0.3, next()); return; }
    parapet(b, 0.9, b.trim, h);
    const base = b.gf + 0.6, room = h - base - 1;
    const cnt = Math.min(3, Math.floor(room / 5)), sx = signBay ? x1 - 0.55 : x0 + 0.55;
    for (let j = 0; j < cnt; j++) neonV(b, sx, base + j * 4.6, 3.9, next(), 1.1);
    if (R() < 0.8) neonH(b, signBay ? -0.6 : 0.6, b.gf + 0.4 + (v === 1 ? 0.6 : 0), Math.min(b.w * 0.62, 5.2), v === 1 ? 0.72 : 0.46, next());
    if (R() < 0.7) neonH(b, signBay ? -0.6 : 0.6, b.fy(Math.min(nf - 1, 3)) + 0.4, Math.min(b.w * 0.6, 4.8), v === 1 ? 0.72 : 0.46, next());
    if (v < 3) { // roof hoarding
      const sw = b.w * 0.74, sh = sw * 0.3125, y = h + 1.6, z = -0.7, i = next();
      for (const s of [-1, 0, 1]) B.box('trim', s * sw * 0.42 - 0.09, h, z - 0.3, s * sw * 0.42 + 0.09, y + sh, z - 0.14, '#4a4f5a', 'fblr');
      B.box('trim', -sw / 2 - 0.12, y - 0.12, z - 0.12, sw / 2 + 0.12, y + sh + 0.12, z, '#262233', 'fblrtu');
      B.quad('neon', [-sw / 2, y, z + 0.06], [sw / 2, y, z + 0.06], [sw / 2, y + sh, z + 0.06], [-sw / 2, y + sh, z + 0.06], '#ffffff', UV.neonH(i));
    }
    roofClutter(b, h, 3);
    if (v === 3) { B.cyl('trim', 0, h, -b.d / 2, 0.3, 6, '#ff5a3c', 0.3, 6); B.geo('lit', uSph(1), 0, h + 6.1, -b.d / 2, 0.28, 0.28, 0.28, '#ff5a5a'); }
  },

  // Amsterdam: narrow brick, big white sashes, step/neck/bell gables, hoist beams.
  canal(b) {
    const { B, S, x0, x1, d, h, nf, nb, v } = b, w = x1 - x0;
    body(b);
    if (!b.o.quay && b.v2 < 2) groundFloor(b, { awn: 0.5, frame: '#ffffff' });
    else { // house: tall door, steps, big windows
      const P = 0, left = b.v2 % 2, dx = left ? x0 + 1 : x1 - 1;
      B.box('trim', x0 + 0.05, -0.12, 0, x1 - 0.05, 0.6, 0.14, '#8d8a86', 'flrt');
      B.quad(b.A, [dx - 0.65, 0.66, 0.06], [dx + 0.65, 0.66, 0.06], [dx + 0.65, 3.4, 0.06], [dx - 0.65, 3.4, 0.06], '#ffffff', UV.door);
      for (let i = 0; i < 2; i++) B.box('trim', dx - 0.8, 0, 0.14, dx + 0.8, 0.5 - i * 0.22, 0.3 + i * 0.16, '#b5b0a8', 'flrt');
      const a = left ? x0 + 2 : x0 + 0.3, c = left ? x1 - 0.3 : x1 - 2, n = Math.max(1, Math.round((c - a) / 1.7));
      for (let i = 0; i < n; i++) win(b, a + (c - a) * (i + 0.5) / n, 0.95, Math.min(1.45, (c - a) / n * 0.86), 2.4, UV.win(i + b.v), { flowers: true });
      string(b, b.gf - 0.1, 0.24, 0.2);
    }
    eachBay(b, (k, i, x, y) => win(b, x, y + 0.3, Math.min(S.ww, b.bw * 0.82), Math.min(S.wh, b.fh - 0.55) * (1 - k * 0.04), wv(b, k, i), { lintel: k === 0 ? 'flat' : null }));
    sideWindows(b, { back: true });
    B.gable('w:roof', x0 + 0.05, x1 - 0.05, h + 0.01, 3.6, -d + 0.05, -0.5, S.roofC, 'z', shade(b.color, 0.9));
    const z0 = -0.5, gw = b.W, gc = b.color;
    const gbox = (hw, y0, y1) => B.box(gw, -hw, y0, z0, hw, y1, 0.02, gc, 'fblr');
    const cap = (hw, y) => B.box('trim', -hw - 0.1, y, z0 - 0.06, hw + 0.1, y + 0.2, 0.16, '#ffffff', 'fblrtu');
    if (v === 0) { // step gable
      const n = 4; for (let i = 0; i < n; i++) { const hw = w / 2 * (1 - i * 0.23) - 0.02, y = h + i * 1.05; gbox(hw, y, y + 1.05); for (const s of [-1, 1]) { const ow = hw, iw = i < n - 1 ? w / 2 * (1 - (i + 1) * 0.23) - 0.02 : 0; B.box('trim', s > 0 ? iw : -ow - 0.06, y + 1.05, z0 - 0.04, s > 0 ? ow + 0.06 : -iw, y + 1.19, 0.12, '#ffffff', 'fblrtu'); } }
    } else if (v === 1) { // neck gable
      const nw = w * 0.24; gbox(w / 2 - 0.02, h, h + 0.5); cap(w / 2 - 0.1, h + 0.5); gbox(nw, h + 0.7, h + 4);
      for (const s of [-1, 1]) { B.geo('trim', uCyl(1, 16), s * (nw + 0.55), h + 1.3, -0.3, 0.6, 0.36, 0.6, '#ffffff', PI / 2); B.geo('trim', uCyl(1, 12), s * (nw + 0.3), h + 2.2, -0.3, 0.38, 0.36, 0.38, '#ffffff', PI / 2); }
      B.gable('trim', -nw - 0.25, nw + 0.25, h + 4, 1, z0 - 0.06, 0.2, '#ffffff', 'z', '#ffffff');
    } else if (v === 2) { // bell gable
      const prof = [[1, 0], [0.98, 0.5], [0.78, 1.1], [0.58, 1.9], [0.5, 2.7], [0.46, 3.4]];
      for (let i = 0; i < prof.length - 1; i++) {
        const [a, y] = prof[i], [c, y2] = prof[i + 1], A = a * (w / 2 - 0.02), C = c * (w / 2 - 0.02);
        B.quad(gw, [-A, h + y, 0.02], [A, h + y, 0.02], [C, h + y2, 0.02], [-C, h + y2, 0.02], gc, [0, 0, w / 3, 0.25]);
        B.quad(gw, [A, h + y, z0], [-A, h + y, z0], [-C, h + y2, z0], [C, h + y2, z0], gc, [0, 0, w / 3, 0.25]);
        B.quad('trim', [A + 0.1, h + y, 0.12], [A + 0.1, h + y, z0 - 0.05], [C + 0.1, h + y2, z0 - 0.05], [C + 0.1, h + y2, 0.12], '#ffffff');
        B.quad('trim', [-A - 0.1, h + y, z0 - 0.05], [-A - 0.1, h + y, 0.12], [-C - 0.1, h + y2, 0.12], [-C - 0.1, h + y2, z0 - 0.05], '#ffffff');
        B.quad('trim', [A - 0.14, h + y, 0.12], [A + 0.1, h + y, 0.12], [C + 0.1, h + y2, 0.12], [C - 0.14, h + y2, 0.12], '#ffffff');
        B.quad('trim', [-A - 0.1, h + y, 0.12], [-A + 0.14, h + y, 0.12], [-C + 0.14, h + y2, 0.12], [-C - 0.1, h + y2, 0.12], '#ffffff');
      }
      B.geo('trim', uCyl(1, 16), 0, h + 3.4, z0 - 0.08, w * 0.23 + 0.1, -z0 + 0.24, 0.75, '#ffffff', PI / 2);
    } else { // straight cornice with a raised middle
      cornice(b, h + 0.3, 0.45, '#ffffff', 2, true); B.box(gw, x0 + 0.05, h, z0, x1 - 0.05, h + 1, 0.02, gc, 'fblrt');
      B.box('trim', -1.3, h + 0.3, z0 - 0.06, 1.3, h + 2.1, 0.1, '#ffffff', 'fblr'); B.gable('trim', -1.5, 1.5, h + 2.1, 0.8, z0 - 0.1, 0.2, '#ffffff', 'z', '#ffffff');
    }
    win(b, 0, h + (v === 1 ? 1 : 0.35), 1.15, 1.6, UV.top, { z: v === 3 ? 0.1 : 0.02, sill: true });
    const hy = h + (v === 0 ? 2.4 : 2.55);
    B.box('trim', -0.1, hy, 0, 0.1, hy + 0.2, 1.1, '#4a3426', 'flrtu'); B.box('trim', -0.04, hy - 0.5, 0.92, 0.04, hy, 1.0, '#222', 'fblru');
    if (b.v2 > 1) chimney(b, 0.9, h + 2, -d * 0.6, 2, '#8a4a36', 1);
  },

  // Hollywood: pastel Art Deco, fins, stripes, stepped parapets, roof letters.
  hollywood(b) {
    const { B, S, x0, x1, h, nf, nb, v, R } = b, pop = b.pick(['#ff5c8a', '#2ac0b0', '#ff9a3d', '#5a8df0']);
    body(b); groundFloor(b, { awn: 0.4, frame: pop });
    eachBay(b, (k, i, x, y) => {
      if (Math.abs(x) < 1.1 && v !== 2) return;
      win(b, x, y + 0.6, Math.min(S.ww, b.bw * 0.8), Math.min(S.wh, b.fh - 0.9), v === 1 ? UV.special : wv(b, k, i), { lintel: 'flat', trim: pop });
    });
    // curved canopy
    B.box('trim', x0 + 0.1, b.gf - 0.2, 0.02, x1 - 0.1, b.gf + 0.2, 0.55, '#ffffff', 'flrtu'); B.box('trim', x0 + 0.06, b.gf - 0.06, 0.02, x1 - 0.06, b.gf + 0.06, 0.62, pop, 'flrtu');
    for (let s = 0; s < 2; s++) string(b, h - 0.5 - s * 0.35, 0.14, 0.14, pop);
    sideWindows(b);
    parapet(b, 0.6, b.color, h);
    if (v !== 2) { // stepped centre with fins
      const y = h;
      B.box('trim', -2.2, y + 0.6, -0.5, 2.2, y + 1.2, -0.08, b.color, 'fblrt'); B.box('trim', -1.3, y + 1.2, -0.56, 1.3, y + 2, -0.02, shade(b.color, 1.3), 'fblrt');
      for (const s of [-0.55, 0, 0.55]) B.box('trim', s - 0.14, b.gf + 0.35, 0, s + 0.14, y + (s ? 2.3 : 3), 0.34, s ? '#ffffff' : pop, 'flrtb');
      B.geo('trim', uSph(1), 0, y + 3.2, 0.15, 0.28, 0.28, 0.28, '#ffd43b');
    } else { // roof sign
      const sw = Math.min(5.6, b.w * 0.6), sh = sw * 0.3125, y = h + 1.2;
      for (const s of [-1, 1]) B.box('trim', s * sw * 0.36 - 0.08, h, -1.0, s * sw * 0.36 + 0.08, y + sh * 0.5, -0.86, '#555a66', 'fblr');
      B.box('trim', -sw / 2 - 0.12, y - 0.12, -0.82, sw / 2 + 0.12, y + sh + 0.12, -0.68, '#262233', 'fblrtu');
      B.quad('neon', [-sw / 2, y, -0.62], [sw / 2, y, -0.62], [sw / 2, y + sh, -0.62], [-sw / 2, y + sh, -0.62], '#ffffff', UV.neonH([0, 2, 4, 5, 7][Math.floor(R() * 5)]));
    }
    for (const s of [-1, 1]) B.box('trim', s * (b.w / 2 - 0.5) - 0.2, b.gf + 0.3, 0, s * (b.w / 2 - 0.5) + 0.2, h + 0.85, 0.2, shade(b.color, 1.35), 'flrt');
    if (v === 3) for (let i = 0; i < 4; i++) B.geo('trim', uSph(1), x0 + 1.5 + (x1 - x0 - 3) * i / 3, h + 0.5, -1.4, 0.7, 0.8, 0.6, ['#2f8a4a', '#7cd06a']);
    else roofClutter(b, h, 2);
  },

  // Giza: mud brick, beam ends, lattice windows, domes, outside stairs, cloth shades.
  desert(b) {
    const { B, S, x0, x1, d, h, nf, v } = b;
    walls(b, x0, x1, -0.12, h, -d, 0); roofTop(b, h - 0.02);
    groundFloor(b, { awn: 0.75, band: false, frame: '#b98a4e' });
    eachBay(b, (k, i, x, y) => {
      if (v === 1 && i % 2 === 0) { // wooden mashrabiya box
        B.box('trim', x - 0.8, y + 0.25, 0, x + 0.8, y + 2, 0.55, '#8a5a30'); B.quad(b.A, [x - 0.7, y + 0.35, 0.61], [x + 0.7, y + 0.35, 0.61], [x + 0.7, y + 1.9, 0.61], [x - 0.7, y + 1.9, 0.61], '#ffffff', UV.win(0)); B.box('trim', x - 0.95, y + 2, 0, x + 0.95, y + 2.14, 0.72, '#6b4526');
      } else win(b, x, y + 0.45, S.ww, Math.min(S.wh, b.fh - 0.8), wv(b, k, i), { sill: true });
    });
    const n = Math.floor(b.w / 0.9);
    for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; B.geo('trim', uCyl(1, 6), x, h - 0.55, 0, 0.11, 0.45, 0.11, '#7a4f2a', PI / 2); }
    sideWindows(b);
    parapet(b, 0.45, b.color, h);
    if (v % 2 === 0) crenels(b, h + 0.45, shade(b.color, 1.1), 'block', -0.06);
    for (const s of [-1, 1]) { const x = s * (b.w / 2 - 0.65); B.geo('trim', uCyl(0.7, 6), x, -0.1, -0.02, 0.5, h + 0.9, 0.42, [shade(b.color, 0.85), shade(b.color, 1.06)]); }
    if (v === 0) { B.box('trim', -1.7, h, -d * 0.7, 1.7, h + 1.1, -d * 0.7 + 3.4, shade(b.color, 1.1), 'fblrt'); B.geo('trim', uDome(14), 0, h + 1.1, -d * 0.7 + 1.7, 1.5, 1.6, 1.5, '#fff0cf'); B.cyl('trim', 0, h + 2.6, -d * 0.7 + 1.7, 0.06, 0.7, '#e0b23a', 0.5, 5); }
    if (v === 2) { B.box(b.W, x0 + 0.6, h, -d * 0.8, x0 + 4, h + 2.4, -d * 0.3, shade(b.color, 1.06), 'fblrt'); for (let i = 0; i < 5; i++) B.box('trim', x0 + 4 + i * 0.5, h, -d * 0.5, x0 + 4.5 + i * 0.5, h + 2 - i * 0.4, -d * 0.4, b.color, 'fblrt'); }
    if (v === 3) { // shade cloth and pigeon loft
      for (const [px, pz] of [[-2, -1.2], [2, -1.2], [-2, -4], [2, -4]]) B.box('trim', px - 0.07, h, pz - 0.07, px + 0.07, h + 2, pz + 0.07, '#7a4f2a', 'fblr');
      for (let i = 0; i < 6; i++) { const a = -2.3 + 4.6 * i / 6; B.quad2('trim', [a, h + 1.9, -0.9], [a + 4.6 / 6, h + 1.9, -0.9], [a + 4.6 / 6, h + 2.15, -4.3], [a, h + 2.15, -4.3], i % 2 ? '#fff0cf' : b.acc); }
      B.geo('trim', uCyl(0.55, 8), x1 - 1.5, h, -d * 0.75, 1, 3.4, 1, '#fbeccb');
    }
  },

  // Agra: red sandstone, white-edged arches, deep eaves, jharokha boxes, chhatris.
  mughal(b) {
    const { B, S, x0, x1, d, h, nf, nb, v } = b;
    body(b); groundFloor(b, { awn: 0.3, frame: '#fff3e4', col: shade(b.color, 0.96) });
    const jh = Math.floor(nb / 2);
    eachBay(b, (k, i, x, y) => {
      if (i === jh && k === 0 && v !== 1) { // jharokha
        const p = 0.85, y0 = y + 0.2; B.box('trim', x - 1.2, y0, 0, x + 1.2, y0 + 0.75, p, '#fff3e4'); B.box('trim', x - 0.8, y0 - 0.35, 0, x + 0.8, y0, p * 0.6, '#e9d3bd');
        for (const s of [-1, 1]) B.box('trim', x + s * 1.05 - 0.1, y0 + 0.75, p - 0.25, x + s * 1.05 + 0.1, y0 + 2.2, p - 0.05, '#fff3e4', 'fblr');
        win(b, x, y0 + 0.7, 1.5, 1.6, UV.special, { sill: false });
        B.box('trim', x - 1.35, y0 + 2.2, 0, x + 1.35, y0 + 2.36, p + 0.2, '#fff3e4'); B.geo('trim', uDome(12), x, y0 + 2.36, 0.4, 1.1, 0.75, 0.6, '#fbf5ea');
        return;
      }
      win(b, x, y + 0.5, S.ww, Math.min(S.wh, b.fh - 0.95), (i + k) % 3 ? wv(b, k, i) : UV.special);
    });
    for (let i = 0; i <= nb; i++) pilaster(b, Math.max(x0 + 0.2, Math.min(x1 - 0.2, x0 + 0.25 + b.bw * i)), b.gf + 0.2, h - 0.5, 0.2, 0.12, '#fff3e4', false);
    for (let k = 1; k < nf; k++) string(b, b.fy(k) + 0.04, 0.24, 0.16, '#fff3e4');
    // chhajja eave
    B.quad('trim', [x0, h - 0.55, 0.85], [x1, h - 0.55, 0.85], [x1, h - 0.1, 0], [x0, h - 0.1, 0], '#e8c9a8');
    B.quad('trim', [x1, h - 0.6, 0.85], [x0, h - 0.6, 0.85], [x0, h - 0.3, 0], [x1, h - 0.3, 0], '#9c5a42');
    B.quad('trim', [x0, h - 0.62, 0.86], [x1, h - 0.62, 0.86], [x1, h - 0.52, 0.86], [x0, h - 0.52, 0.86], '#fff3e4');
    const n = Math.floor(b.w / 1.2); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; B.box('trim', x - 0.09, h - 1, 0, x + 0.09, h - 0.62, 0.42, '#e8c9a8', 'flru'); }
    sideWindows(b);
    parapet(b, 0.5, b.color, h); crenels(b, h + 0.5, '#fff3e4', 'tri', -0.2);
    const chhatri = (x, z, s) => { for (const [px, pz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) B.cyl('trim', x + px * s, h, z + pz * s, 0.14 * s, 2 * s, '#fbf5ea', 0.9, 6); B.box('trim', x - 1.25 * s, h + 2 * s, z - 1.25 * s, x + 1.25 * s, h + 2.2 * s, z + 1.25 * s, '#fff3e4', 'fblrtu'); B.geo('trim', uOnion(), x, h + 2.2 * s, z, 0.98 * s, 1.15 * s, 0.98 * s, v === 2 ? '#e58a6a' : '#fdfaf2'); B.geo('trim', uSph(0), x, h + 4 * s, z, 0.14 * s, 0.24 * s, 0.14 * s, '#e8b93a'); };
    if (v === 1 || v === 3) { chhatri(x0 + 1.7, -1.8, 1); chhatri(x1 - 1.7, -1.8, 1); }
    if (v === 0 || v === 2) { B.cyl('trim', 0, h, -d * 0.5, 2.1, 1.2, '#fbf5ea', 1, 14); B.geo('trim', uOnion(), 0, h + 1.2, -d * 0.5, 2, 2.4, 2, '#fdfaf2'); B.cyl('trim', 0, h + 4.5, -d * 0.5, 0.08, 1.2, '#e8b93a', 0.3, 5); }
    if (v === 2) { chhatri(x0 + 1.4, -1.5, 0.75); chhatri(x1 - 1.4, -1.5, 0.75); }
  },

  // Sydney: bright glass towers with sail-like tops beside sandstone warehouses.
  harbour(b) {
    const { B, S, x0, x1, d, h, nf, nb, v } = b;
    const stone = v === 1 || v === 3;
    b.color = stone ? b.pick(['#e3b876', '#d9a868', '#eecb90']) : b.pick(['#9fd4ee', '#b9e2ea', '#8fc6e0', '#d6ecf2']);
    b.W = stone ? 'w:stone' : 'w:stucco';
    body(b);
    groundFloor(b, { awn: stone ? 0.2 : 0.4, frame: stone ? '#1f5f5a' : '#ffffff' });
    const L = x1 - x0;
    eachBay(b, (k, i, x, y) => {
      if (stone) win(b, x, y + 0.55, 1.5, Math.min(2.5, b.fh - 0.9), k % 2 || (i + v) % 2 ? UV.top : UV.special, {});
      else B.quad(b.A, [x - b.bw * 0.47, y + 0.35, 0.06], [x + b.bw * 0.47, y + 0.35, 0.06], [x + b.bw * 0.47, y + b.fh - 0.1, 0.06], [x - b.bw * 0.47, y + b.fh - 0.1, 0.06], '#ffffff', wv(b, k, i));
    });
    if (stone) { // iron-lace verandah
      for (let k = 1; k < nf; k += 1) string(b, b.fy(k) + 0.06, 0.2, 0.14, '#fbe8c4');
      if (nf) balcony(b, x0 + 0.3, x1 - 0.3, b.gf + 0.2, 0.95, '#f6ead2', '#ffffff');
      quoins(b, b.fy(1) + 0.2, h - 0.8, '#fbe8c4'); cornice(b, h, 0.4, '#fbe8c4');
      sideWindows(b); parapet(b, 0.8, '#fbe8c4', h);
      B.gable('trim', -2.4, 2.4, h + 0.78, 1.5, -0.36, 0.06, '#fbe8c4', 'z', '#e9c68a'); chimney(b, x1 - 1.2, h, -d * 0.5, 2.2, '#b5703f', 2); tank(b, x0 + 2.4, h, -d * 0.6);
    } else {
      for (let k = 0; k <= nf; k++) string(b, b.fy(k) + 0.14, 0.26, 0.5 - (k === nf ? 0.2 : 0), '#ffffff', x0 + 0.1, x1 - 0.1); // sun-shade ledges
      for (const i of [0, nb]) B.box('trim', (i ? x1 - 0.4 : x0), b.gf, 0, (i ? x1 : x0 + 0.4), h + 0.2, 0.4, '#eef6fa', 'flrt');
      sideWindows(b);
      if (v === 0) { // sail crown
        for (let j = 0; j < 3; j++) { const a = x0 + L * j / 3 + 0.1, c = x0 + L * (j + 1) / 3 - 0.1, z0 = -d * 0.85; const N = 6; for (let i = 0; i < N; i++) { const f = (t) => [(-0.5 + (z0 + 0.5) * t), h + 3.6 * Math.sin(t * PI / 2 + 0.0) ]; const p = f(i / N), q = f((i + 1) / N); B.quad('trim', [a, p[1], p[0]], [c, p[1], p[0]], [c, q[1], q[0]], [a, q[1], q[0]], '#fffdf6'); B.quad('trim', [c, p[1] - 0.1, p[0]], [a, p[1] - 0.1, p[0]], [a, q[1] - 0.1, q[0]], [c, q[1] - 0.1, q[0]], '#dfe8ec'); B.quad2('trim', [a, h, p[0]], [a, h, q[0]], [a, q[1], q[0]], [a, p[1], p[0]], '#eef3f2'); B.quad2('trim', [c, h, p[0]], [c, h, q[0]], [c, q[1], q[0]], [c, p[1], p[0]], '#eef3f2'); } B.quad('trim', [c, h, z0], [a, h, z0], [a, h + 3.6, z0], [c, h + 3.6, z0], '#eef3f2'); }
      } else { parapet(b, 0.7, '#ffffff', h); B.box('trim', x0 + 2, h, -d * 0.75, x1 - 2, h + 2, -d * 0.3, '#dcebf2', 'fblrt'); B.cyl('trim', 0, h + 2, -d * 0.5, 0.2, 6, '#e8eef2', 0.2, 6); roofClutter(b, h, 1); for (let i = 0; i < 4; i++) B.geo('trim', uSph(1), x0 + 1.4 + (L - 2.8) * i / 3, h + 0.6, -0.9, 0.7, 0.7, 0.5, ['#2f8a4a', '#7cd06a']); }
    }
  },
};
