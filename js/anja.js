// Anja: the player character, with three outfits.
// Same interface as the celebrities: root, head, update, setPose.
// Faces +z, feet at y=0, about 2 m tall.
import * as THREE from 'three';
import { mat, glow, canvasTex, texMat } from './kit.js';
import { lock, facePatch } from './figure.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const C = {
  skin: '#f6cfb6', blush: '#f2a49b', lips: '#cf4f6b', teeth: '#fffdf7',
  hair: '#e2b768', light: '#f3d794', low: '#bd8f50', brow: '#a9804d',
  iris: '#6f93a8', pearl: '#fdf8ee', gold: '#e2b23c',
  cream: '#e9dfcb', white: '#ffffff', denim: '#41618f', shades: '#6b3a22',
};

export const OUTFITS = ['City break', 'Sunny day', 'Dressed up', 'Times Square'];

function quiltTex() {
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = C.cream; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#cdbfa4'; c.lineWidth = 3;
    for (let i = -4; i <= 8; i++) {
      c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + h, h); c.stroke();
      c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 - h, h); c.stroke();
    }
  }, 4, 2);
}

// Green, navy and white diamonds, like tumbling blocks.
function dressTex(rx, ry) {
  return canvasTex(64, 64, (c, w, h) => {
    c.fillStyle = '#1f2f4a'; c.fillRect(0, 0, w, h);
    const diamond = (x, y) => {
      c.fillStyle = '#f6faf6';
      c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 14, y); c.lineTo(x, y + 14); c.lineTo(x - 14, y); c.fill();
      c.fillStyle = '#2fa08c';
      c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 14, y); c.lineTo(x, y + 14); c.lineTo(x - 1, y); c.fill();
    };
    for (const [x, y] of [[16, 16], [48, 48], [48, 16], [16, 48]]) diamond(x, y);
  }, rx, ry);
}

// Navy and white shirt stripes, running down.
const stripeTex = (rx) => canvasTex(64, 64, (c, w, h) => {
  c.fillStyle = '#fbfaf7'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#3f5688'; for (let x = 4; x < w; x += 16) c.fillRect(x, 0, 6.5, h);
}, rx, 1);

export function makeAnja() {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const part = (g, c, x, y, z, parent = body) => {
    const m = new THREE.Mesh(g, mat(c));
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const flat = (m) => { m.castShadow = false; m.receiveShadow = false; return m; };
  // wear[n] collects the parts that show only with outfit n
  const wear = [[], [], [], []];
  const on = (n, m) => { wear[n].push(m); return m; };
  const cylinder = (a, b, h, s = 18) => new THREE.CylinderGeometry(a, b, h, s);
  const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);

  const quilt = texMat(quiltTex());
  const pattern = texMat(dressTex(6, 2)), skirtPattern = texMat(dressTex(9, 5)), sleevePattern = texMat(dressTex(3, 2));

  // ---------- legs ----------
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(0.12 * sx, 0.62, 0); body.add(hip);
    for (const n of [0, 1, 3]) on(n, part(cylinder(0.125, 0.095, 0.54), n === 1 ? C.white : C.denim, 0, -0.27, 0, hip));
    on(2, part(cylinder(0.1, 0.07, 0.54), C.skin, 0, -0.27, 0, hip));
    const shoe = part(new THREE.SphereGeometry(0.115, 14, 10, 0, PI * 2, 0, PI / 2), '#f7f1e6', 0, -0.6, 0.04, hip);
    shoe.scale.set(0.95, 0.95, 1.5);
    const sole = part(cylinder(0.112, 0.112, 0.03), '#c9b99c', 0, -0.602, 0.04, hip);
    sole.scale.set(0.97, 1, 1.5);
    legs.push(hip);
  }

  // ---------- torso ----------
  for (const n of [0, 1]) {
    on(n, part(new THREE.LatheGeometry([[0.001, 0.62], [0.27, 0.63], [0.26, 0.8], [0.235, 0.92], [0.265, 1.06], [0.23, 1.17], [0.11, 1.25]].map(([r, y]) => new THREE.Vector2(r, y)), 24), C.white, 0, 0, 0));
    on(n, part(cylinder(0.275, 0.285, 0.14), n ? C.white : C.denim, 0, 0.655, 0));
  }
  // City break: open quilted jacket with a collar, frilly top
  const coat = on(0, part(new THREE.CylinderGeometry(0.27, 0.35, 0.6, 28, 1, true, 0.42, PI * 2 - 0.84), quilt, 0, 0.9, 0));
  coat.material = texMat(quilt.map, { side: THREE.DoubleSide });
  const yoke = on(0, part(new THREE.CylinderGeometry(0.15, 0.275, 0.1, 28, 1, true, 0.42, PI * 2 - 0.84), quilt, 0, 1.235, 0));
  yoke.material = coat.material;
  for (const sx of [-1, 1]) {
    on(0, part(lock([V(0.12 * sx, 1.18, 0.23), V(0.19 * sx, 1.28, 0.1), V(0.15 * sx, 1.33, -0.1), V(0, 1.34, -0.17)], [0.035, 0.06, 0.06, 0.055]), C.cream, 0, 0, 0));
    on(0, part(lock([V(0.12 * sx, 1.2, 0.25), V(0.125 * sx, 0.9, 0.295), V(0.14 * sx, 0.61, 0.325)], [0.028, 0.026, 0.026]), '#f4ecdc', 0, 0, 0));
    on(0, part(ball(0.022), '#b9a27c', 0.15 * sx, 0.86, 0.31));
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * PI * 2;
    on(0, part(ball(0.035, 8, 6), '#fffaf2', Math.sin(a) * 0.125, 1.255, Math.cos(a) * 0.125));
  }
  // Sunny day: white top with a crossbody bag
  on(1, part(lock([V(0.2, 1.2, 0.06), V(0.07, 1.05, 0.275), V(-0.13, 0.86, 0.23), V(-0.3, 0.7, 0.08)], [0.02, 0.02, 0.02, 0.02]), '#a9adb3', 0, 0, 0));
  const bag = on(1, part(new THREE.BoxGeometry(0.12, 0.2, 0.22), '#a9adb3', -0.35, 0.62, 0.04));
  bag.rotation.z = -0.08;
  // Dressed up: belted shirt dress
  on(2, part(new THREE.LatheGeometry([[0.2, 0.86], [0.235, 0.94], [0.265, 1.06], [0.23, 1.17], [0.115, 1.25]].map(([r, y]) => new THREE.Vector2(r, y)), 24), pattern, 0, 0, 0));
  const skirt = on(2, part(new THREE.CylinderGeometry(0.215, 0.5, 0.74, 32, 1, true), skirtPattern, 0, 0.49, 0));
  skirt.material = texMat(skirtPattern.map, { side: THREE.DoubleSide });
  on(2, part(cylinder(0.245, 0.245, 0.075, 24), sleevePattern, 0, 0.86, 0));
  on(2, part(lock([V(0.06, 0.86, 0.25), V(0.08, 0.72, 0.33), V(0.1, 0.5, 0.4)], [0.035, 0.03, 0.035]), sleevePattern, 0, 0, 0));
  on(2, part(lock([V(0.05, 0.86, 0.25), V(0.03, 0.74, 0.33), V(0.02, 0.6, 0.37)], [0.035, 0.03, 0.035]), sleevePattern, 0, 0, 0));
  for (const sx of [-1, 1]) {
    const col = on(2, part(new THREE.ConeGeometry(0.06, 0.13, 4), sleevePattern, 0.085 * sx, 1.2, 0.2));
    col.rotation.set(-0.5, 0, PI + 0.5 * sx); col.scale.z = 0.35;
  }
  const chain = on(2, part(new THREE.TorusGeometry(0.135, 0.012, 8, 28), C.gold, 0, 1.23, 0.035));
  chain.rotation.x = PI / 2 + 0.3;

  // Times Square: a striped shirt, open at the neck, and two fine gold necklaces
  const stripe = texMat(stripeTex(9)), sleeveStripe = texMat(stripeTex(4)), white = '#fbfaf7';
  on(3, part(new THREE.LatheGeometry([[0.3, 0.52], [0.29, 0.63], [0.272, 0.8], [0.262, 0.92], [0.275, 1.06], [0.235, 1.17], [0.12, 1.245]].map(([r, y]) => new THREE.Vector2(r, y)), 32), stripe, 0, 0, 0)).material = texMat(stripe.map, { side: THREE.DoubleSide });
  const vee = new THREE.Shape(); vee.moveTo(-0.085, 0); vee.lineTo(0.085, 0); vee.lineTo(0, -0.2);
  const neck = on(3, flat(part(new THREE.ShapeGeometry(vee), C.skin, 0, 1.225, 0.168))); neck.rotation.x = -0.5;
  for (const sx of [-1, 1]) {
    on(3, part(lock([V(0.005 * sx, 1.03, 0.284), V(0.07 * sx, 1.15, 0.235), V(0.115 * sx, 1.25, 0.12), V(0.1 * sx, 1.3, -0.04), V(0, 1.31, -0.13)], [0.014, 0.034, 0.042, 0.042, 0.042]), white, 0, 0, 0));
  }
  on(3, part(lock([V(0, 1.03, 0.286), V(0, 0.8, 0.285), V(0, 0.55, 0.3)], [0.012, 0.012, 0.012]), white, 0, 0, 0));
  for (let i = 0; i < 4; i++) on(3, part(ball(0.013, 8, 6), '#e8e4da', 0, 0.96 - i * 0.12, 0.296));
  for (const d of [0.075, 0.125]) on(3, part(lock([V(-0.09, 1.235, 0.14), V(-0.05, 1.225 - d * 0.7, 0.232), V(0, 1.225 - d, 0.25), V(0.05, 1.225 - d * 0.7, 0.232), V(0.09, 1.235, 0.14)], [0.006, 0.006, 0.006, 0.006, 0.006]), C.gold, 0, 0, 0));

  // ---------- arms: arms[0] is on Anja's right (x < 0) ----------
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(0.3 * sx, 1.14, 0); body.add(sh);
    part(cylinder(0.062, 0.052, 0.48), C.skin, 0, -0.26, 0, sh);
    const hand = part(ball(0.078), C.skin, 0, -0.53, 0, sh); hand.scale.set(0.85, 1.1, 0.7);
    const thumb = part(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8), C.skin, -0.06 * sx, -0.52, 0.03, sh); thumb.rotation.z = 0.5 * sx;
    on(0, part(cylinder(0.105, 0.088, 0.46), quilt, 0, -0.22, 0, sh));
    on(0, part(ball(0.107), quilt, 0, 0, 0, sh));
    on(0, part(cylinder(0.094, 0.094, 0.05), '#f4ecdc', 0, -0.44, 0, sh));
    on(1, part(cylinder(0.098, 0.094, 0.2), C.white, 0, -0.1, 0, sh));
    on(1, part(ball(0.098), C.white, 0, 0, 0, sh));
    on(2, part(cylinder(0.1, 0.085, 0.36), sleevePattern, 0, -0.17, 0, sh));
    on(2, part(ball(0.1), sleevePattern, 0, 0, 0, sh));
    on(3, part(cylinder(0.102, 0.088, 0.36), sleeveStripe, 0, -0.17, 0, sh));
    on(3, part(ball(0.103), sleeveStripe, 0, 0, 0, sh));
    on(3, part(cylinder(0.096, 0.096, 0.055), white, 0, -0.355, 0, sh));
    arms.push(sh);
  }
  const phone = new THREE.Group();
  phone.position.set(0, -0.58, 0.06); arms[1].add(phone);
  part(new THREE.BoxGeometry(0.1, 0.19, 0.022), '#ff4f8b', 0, 0, 0, phone);
  part(new THREE.BoxGeometry(0.082, 0.16, 0.006), '#9fe3ff', 0, 0, 0.016, phone).material = glow('#9fe3ff');
  // Two fingers for the peace sign
  const peace = new THREE.Group();
  peace.position.y = -0.6; arms[0].add(peace);
  for (const s of [-1, 1]) { const f = part(new THREE.CapsuleGeometry(0.02, 0.1, 4, 8), C.skin, s * 0.03, -0.04, 0, peace); f.rotation.z = s * 0.3; }

  // ---------- head ----------
  const head = new THREE.Group();
  head.position.y = 1.64; body.add(head);
  part(cylinder(0.085, 0.1, 0.2), C.skin, 0, -0.39, -0.01, head);
  part(ball(0.38, 32, 24), C.skin, 0, 0, 0, head);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(0.135 * sx, 0.035, 0.34); eye.rotation.y = 0.36 * sx; head.add(eye); eyes.push(eye);
    flat(part(ball(0.062, 18, 14), '#ffffff', 0, 0, 0, eye)).scale.set(1.0, 0.86, 0.45);
    flat(part(ball(0.042, 16, 12), C.iris, -0.008 * sx, 0, 0.018, eye)).scale.set(1, 1.1, 0.4);
    flat(part(ball(0.023, 12, 10), '#1b2430', -0.008 * sx, 0, 0.031, eye)).scale.set(1, 1.15, 0.4);
    flat(part(ball(0.012, 8, 6), '#ffffff', 0.008, 0.02, 0.042, eye)).material = glow('#ffffff');
    const lash = flat(part(new THREE.TorusGeometry(0.06, 0.012, 6, 16, PI * 0.86), '#4a3327', 0, 0.002, 0.016, eye));
    lash.rotation.z = PI * 0.07; lash.scale.y = 0.86;
    const lid = flat(part(new THREE.TorusGeometry(0.06, 0.008, 6, 16, PI * 0.7), '#e0a892', 0, -0.002, 0.014, eye));
    lid.rotation.z = PI * 1.15; lid.scale.y = 0.86;
    const brow = flat(part(new THREE.CapsuleGeometry(0.014, 0.095, 4, 8), C.brow, 0.135 * sx, 0.155, 0.322, head));
    brow.rotation.set(0, 0.36 * sx, PI / 2 - 0.1 * sx);
    flat(part(ball(0.062), C.blush, 0.225 * sx, -0.085, 0.283, head)).scale.set(1, 0.75, 0.3);
    part(ball(0.06), C.skin, 0.375 * sx, -0.02, 0, head);
    part(ball(0.034), C.pearl, 0.395 * sx, -0.1, 0.03, head);
  }
  part(ball(0.042), '#f3c4aa', 0, -0.035, 0.378, head).scale.set(0.95, 0.85, 0.9);
  // Big open smile: lips, then teeth on top
  const arc = (w, y, d) => (x) => y - d * (1 - (x / w) ** 2);
  flat(part(facePatch(-0.135, 0.135, arc(0.135, -0.1, 0.025), arc(0.135, -0.1, 0.125), 0.008), C.lips, 0, 0, 0, head));
  flat(part(facePatch(-0.11, 0.11, arc(0.11, -0.114, 0.025), arc(0.11, -0.114, 0.085), 0.015), C.teeth, 0, 0, 0, head));

  // ---------- hair: parted on one side, swept over her left shoulder ----------
  const shell = (r, start, len, theta, c) => part(new THREE.SphereGeometry(r, 32, 20, start, len, 0, theta), c, 0, 0, 0, head);
  const cap = shell(0.408, 0, PI * 2, 1.2, C.hair); cap.rotation.x = -0.42;
  shell(0.415, PI, PI, 2.15, C.hair);
  const L = (pts, r, c) => part(lock(pts, r), c, 0, 0, 0, head);
  // the fringe sweeps away from the parting
  L([V(-0.09, 0.385, 0.16), V(0.1, 0.35, 0.265), V(0.3, 0.2, 0.22), V(0.395, -0.06, 0.1), V(0.37, -0.3, 0.1)], [0.05, 0.085, 0.085, 0.09, 0.08], C.hair);
  L([V(-0.07, 0.41, 0.1), V(0.14, 0.38, 0.2), V(0.34, 0.2, 0.14), V(0.43, -0.08, 0.02)], [0.04, 0.07, 0.075, 0.07], C.light);
  L([V(-0.09, 0.385, 0.16), V(-0.25, 0.27, 0.22), V(-0.37, 0.06, 0.12), V(-0.39, -0.2, 0.05), V(-0.34, -0.4, 0.0)], [0.05, 0.075, 0.08, 0.085, 0.06], C.hair);
  L([V(-0.07, 0.41, 0.08), V(-0.27, 0.31, 0.12), V(-0.41, 0.05, 0.03), V(-0.41, -0.2, -0.04)], [0.04, 0.06, 0.07, 0.06], C.light);
  L([V(-0.085, 0.395, 0.17), V(-0.075, 0.425, 0.02), V(-0.06, 0.4, -0.14)], [0.016, 0.02, 0.012], C.low);
  // long front lock over her left shoulder
  L([V(0.34, 0.1, 0.02), V(0.42, -0.2, 0.06), V(0.36, -0.5, 0.2), V(0.26, -0.76, 0.3), V(0.22, -1.0, 0.29)], [0.1, 0.13, 0.125, 0.1, 0.02], C.hair);
  L([V(0.38, -0.1, 0.1), V(0.4, -0.35, 0.2), V(0.3, -0.64, 0.33), V(0.24, -0.9, 0.34)], [0.05, 0.065, 0.06, 0.015], C.light);
  L([V(0.3, -0.2, 0.12), V(0.3, -0.45, 0.24), V(0.2, -0.7, 0.34), V(0.19, -0.9, 0.33)], [0.04, 0.05, 0.05, 0.012], C.low);
  // the rest hangs down her back
  for (let i = 0; i < 9; i++) {
    const t = i / 8, a = PI * (0.6 + 0.85 * t), sway = 0.03 * Math.sin(i * 2.3), end = -0.72 - 0.1 * Math.sin(t * PI);
    L([V(Math.sin(a) * 0.36, 0.06, Math.cos(a) * 0.36), V(Math.sin(a) * 0.42, -0.25, Math.cos(a) * 0.42), V(Math.sin(a) * 0.4 + sway, -0.5, Math.cos(a) * 0.4), V(Math.sin(a) * 0.36 + sway, end, Math.cos(a) * 0.36)],
      [0.09, 0.12, 0.11, 0.02], [C.hair, C.light, C.hair, C.low][i % 4]);
  }

  // ---------- cat-eye sunglasses: on her head, or on her face ----------
  const shades = new THREE.Group(); head.add(shades);
  for (const sx of [-1, 1]) {
    const lens = new THREE.Shape();
    lens.moveTo(0.015 * sx, 0.06);
    lens.quadraticCurveTo(0.15 * sx, 0.09, 0.235 * sx, 0.125);
    lens.quadraticCurveTo(0.245 * sx, -0.07, 0.125 * sx, -0.095);
    lens.quadraticCurveTo(0.03 * sx, -0.08, 0.015 * sx, 0.06);
    const frame = part(new THREE.ExtrudeGeometry(lens, { depth: 0.018, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 12 }), C.shades, 0, 0, 0, shades);
    const glass = flat(part(new THREE.ShapeGeometry(lens, 12), '#2f1c1a', 0, 0, 0.036, shades));
    glass.scale.set(0.97, 0.94, 1);
    glass.material = mat('#2f1c1a', { side: THREE.DoubleSide });
    frame.rotation.y = glass.rotation.y = 0.3 * sx;
    glass.position.x = 0.006 * sx;
    const armBar = part(new THREE.BoxGeometry(0.022, 0.03, 0.36), C.shades, 0.3 * sx, 0.075, -0.2, shades);
    armBar.rotation.y = -0.42 * sx;
  }
  part(new THREE.CapsuleGeometry(0.014, 0.04, 4, 8), C.shades, 0, 0.045, 0.02, shades).rotation.z = PI / 2;

  // ---------- outfits ----------
  let outfit = 0;
  function setOutfit(n) {
    outfit = ((Math.floor(n) || 0) % wear.length + wear.length) % wear.length;
    wear.forEach((list, i) => list.forEach((m) => { m.visible = i === outfit; }));
    shades.visible = outfit < 2;
    if (outfit === 1) { shades.position.set(0, 0.03, 0.43); shades.rotation.x = 0; }
    else { shades.position.set(0, 0.425, 0.32); shades.rotation.x = -0.75; }
    for (const e of eyes) e.visible = outfit !== 1;
  }
  setOutfit(0);

  // ---------- animation ----------
  const st = { phase: 0, t: 0, pose: 'idle', variant: 0 };
  let lean = 0;
  function update(dt, speed = 0) {
    st.t += dt;
    const sw = Math.min(speed / 6, 1), selfie = st.pose === 'selfie';
    if (sw > 0.02) st.phase += dt * (4 + speed * 1.2);
    const s = Math.sin(st.phase) * 0.75 * sw, stride = outfit === 2 ? 0.5 : 1;
    legs[0].rotation.x = s * stride; legs[1].rotation.x = -s * stride;
    body.position.y = Math.abs(Math.cos(st.phase)) * 0.07 * sw + Math.sin(st.t * 2.2) * 0.012;
    let a0x = -s * 0.8, a0z = -0.14, a1x = s * 0.8, a1z = 0.14, tilt = 0, nod = 0;
    if (selfie) {
      // Her left arm holds the phone out, so the photo is seen from the phone.
      a1x = -1.72; a1z = 0.22; tilt = 0.09; nod = -0.06;
      if (st.variant === 0) { a0x = 0.25; a0z = -1.35; }                                // arm round their shoulders
      else if (st.variant === 1) { a0x = -2.5; a0z = 0.12; }                            // peace sign
      else { a0x = -0.2; a0z = -2.5 + Math.sin(st.t * 9) * 0.2; }                       // big wave
    }
    phone.visible = !selfie;
    peace.visible = selfie && st.variant === 1;
    const k = 1 - Math.exp(-dt * 12), ease = (o, p, to) => { o[p] += (to - o[p]) * k; };
    ease(arms[0].rotation, 'x', a0x); ease(arms[0].rotation, 'z', a0z);
    ease(arms[1].rotation, 'x', a1x); ease(arms[1].rotation, 'z', a1z);
    lean += (tilt - lean) * k;
    body.rotation.z = lean;
    head.rotation.z = lean * 1.4 + Math.sin(st.t * 1.3) * 0.02;
    ease(head.rotation, 'x', nod);
    // blink now and then, but never in a photo
    const blink = !selfie && st.t % 3.7 < 0.12 ? 0.12 : 1;
    for (const e of eyes) e.scale.y = blink;
  }
  return {
    root, head, update, setOutfit,
    setPose(p, variant = 0) { st.pose = p; st.variant = variant; },
    get pose() { return st.pose; },
    get outfit() { return outfit; },
  };
}
