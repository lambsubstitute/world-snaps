// How far each start really has to run: the shortest way to all 14 selfies, worked out
// over the ground you can walk on. Used by the tests and the practice racers, and
//   node tools/routes.mjs
// prints every stop's shortest route, to choose fair starts from (see TRIOS in js/race.js).
import { pathToFileURL } from 'node:url';
import { CELL, CELLS, STOPS, walkRects } from '../js/stops.js';
import { CELEB_AT, SNAP_R, startAt } from '../js/race.js';

const STEP = 1.5, EDGE = 0.45, X0 = -CELL / 2, Z0 = -CELL / 2, W = 5 * CELL / STEP + 1, D = 3 * CELL / STEP + 1, N = STOPS.length;
const RECTS = CELLS.flatMap((_, i) => walkRects(i));
const inside = (x, z) => RECTS.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1);
export const onStreet = (x, z) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => inside(x + a * EDGE, z + b * EDGE));

/** walkable(x, z) defaults to the bare streets, without trees and benches. */
export function makeRoutes(walkable = onStreet) {
  const free = new Uint8Array(W * D);
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) free[j * W + i] = walkable(X0 + i * STEP, Z0 + j * STEP) ? 1 : 0;
  // 32 directions, so distances come out within about 1% of the real ones
  const moves = [], gcd = (a, b) => (b ? gcd(b, a % b) : a);
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (gcd(Math.abs(a), Math.abs(b)) === 1) {
    const n = Math.max(Math.abs(a), Math.abs(b)), via = [];
    for (let k = 1; k <= n; k++) via.push(Math.round(b * k / n) * W + Math.round(a * k / n));
    moves.push({ a, b, via, d: Math.hypot(a, b) * STEP });
  }
  const spot = ({ x, z }) => { // nearest free grid point
    let best = -1, bd = Infinity;
    for (let v = 0; v < free.length; v++) if (free[v]) { const d = Math.hypot(X0 + (v % W) * STEP - x, Z0 + Math.floor(v / W) * STEP - z); if (d < bd) { bd = d; best = v; } }
    return best;
  };
  function from(src) {
    const dist = new Float64Array(W * D).fill(Infinity), back = new Int32Array(W * D).fill(-1), queue = [[src]];
    dist[src] = 0;
    for (let q = 0; q < queue.length; q++) for (const u of queue[q] || []) {
      if (Math.floor(dist[u] * 2) < q) continue;
      const i = u % W, j = (u - i) / W;
      for (const m of moves) {
        const x = i + m.a, y = j + m.b;
        if (x < 0 || y < 0 || x >= W || y >= D || m.via.some((o) => !free[u + o])) continue;
        const v = y * W + x, d = dist[u] + m.d;
        if (d < dist[v] - 1e-9) { dist[v] = d; back[v] = u; (queue[Math.floor(d * 2)] ||= []).push(v); }
      }
    }
    return { dist, back };
  }
  // Eight places to take each selfie from, a little inside the range.
  const RING = 8, spots = CELEB_AT.flatMap((c) => Array.from({ length: RING }, (_, q) => spot({ x: c.x + Math.cos(q * Math.PI / 4) * (SNAP_R - 0.7), z: c.z + Math.sin(q * Math.PI / 4) * (SNAP_R - 0.7) })));
  const legs = spots.map(from), M = spots.length, FULL = (1 << N) - 1, whose = (p) => Math.floor(p / RING);
  const far = new Float64Array(M * M);
  for (let p = 0; p < M; p++) for (let q = 0; q < M; q++) far[p * M + q] = legs[p].dist[spots[q]];
  // left[p][done]: the shortest way to finish from place p with that set of selfies done
  const left = new Float64Array(M << N).fill(Infinity), next = new Int16Array(M << N).fill(-1);
  for (let done = FULL; done > 0; done--) for (let p = 0; p < M; p++) {
    if (!(done >> whose(p) & 1)) continue;
    const at = (p << N) + done;
    if (done === FULL) { left[at] = 0; continue; }
    for (let k = 0; k < N; k++) if (!(done >> k & 1)) {
      const then = done | 1 << k;
      for (let q = k * RING; q < (k + 1) * RING; q++) {
        const d = far[p * M + q] + left[(q << N) + then];
        if (d < left[at]) { left[at] = d; next[at] = q; }
      }
    }
  }
  /** Shortest route from a point: { length, order: [stop...], path(n): points to the nth selfie }. */
  function best(p) {
    const start = from(spot(p));
    let at = 0, length = Infinity;
    for (let q = 0; q < M; q++) { const d = start.dist[spots[q]] + left[(q << N) + (1 << whose(q))]; if (d < length) { length = d; at = q; } }
    const places = [at];
    for (let done = 1 << whose(at); done !== FULL;) { at = next[(at << N) + done]; done |= 1 << whose(at); places.push(at); }
    const path = (n) => {
      const { back } = n ? legs[places[n - 1]] : start, out = [];
      for (let v = spots[places[n]]; v >= 0; v = back[v]) out.unshift({ x: X0 + (v % W) * STEP, z: Z0 + Math.floor(v / W) * STEP });
      return out;
    };
    return { length, order: places.map(whose), path };
  }
  return { best };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const R = makeRoutes();
  STOPS.map((s, k) => ({ k, s, ...R.best(startAt(k, 1)) })).sort((a, b) => a.length - b.length)
    .forEach((r) => console.log(String(r.k).padStart(2), r.s.city.padEnd(15), `${r.length.toFixed(0)} m`, ' ', r.order.map((i) => STOPS[i].city.slice(0, 3)).join(' ')));
}
