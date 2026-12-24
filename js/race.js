// The race course: where the selfies are and which starting places are fair.
// Plain numbers only, so the server and the tests can use it too.
import { STOPS, CELL } from './stops.js';

export const TOTAL = STOPS.length;
export const SNAP_R = 4.5;        // how close you must be to a celebrity
export const COUNTDOWN_MS = 5000;

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const CELEB_AT = STOPS.map((s) => ({ x: s.col * CELL + s.spot[0], z: s.row * CELL + s.spot[1] }));
const CENTRE = STOPS.map((s) => ({ x: s.col * CELL, z: s.row * CELL }));

// The city is one long street, so the best route from stop k is out to one end,
// then back through to the other. `wrong` is what heading for the far end first costs.
const ALONG = CELEB_AT.reduce((out, p, i) => [...out, i ? out[i - 1] + dist(CELEB_AT[i - 1], p) : 0], []);
export function route(k) {
  const all = ALONG[TOTAL - 1], first = dist(CENTRE[k], CELEB_AT[k]), low = first + ALONG[k] + all, high = first + all - ALONG[k] + all;
  return { best: Math.min(low, high), wrong: Math.abs(low - high) };
}

// Mirror-image stops give near enough the same best route (within about 16 m of
// a 1.1 km run), and both need some doubling back.
export const PAIRS = [[3, 10], [4, 9], [5, 8]];

// A start for each racer: a random pair, other than last time's, with the racers
// shared out between its two ends. Returns { pair, starts: [stop, ...] }.
export function pickStarts(n, lastPair = -1, rand = Math.random) {
  const choices = PAIRS.map((_, i) => i).filter((i) => i !== lastPair);
  const pair = choices[Math.floor(rand() * choices.length)], flip = rand() < 0.5 ? 1 : 0;
  const starts = Array.from({ length: n }, (_, i) => PAIRS[pair][(i + flip) % 2]);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [starts[i], starts[j]] = [starts[j], starts[i]]; }
  return { pair, starts };
}
// Where racer `who` stands: side by side when two share a stop.
export const startAt = (k, who) => ({ x: CENTRE[k].x + (who - 1) * 2, z: CENTRE[k].z });

export const clockText = (ms) => {
  const t = Math.max(0, Math.floor(ms / 100)), m = Math.floor(t / 600), s = Math.floor(t / 10) % 60;
  return `${m}:${String(s).padStart(2, '0')}.${t % 10}`;
};
