// The race course: where the selfies are and which starting places are fair.
// Plain numbers only, so the server and the tests can use it too.
import { STOPS, CELL } from './stops.js';

export const TOTAL = STOPS.length;
export const SNAP_R = 4.5;        // how close you must be to a celebrity
export const COUNTDOWN_MS = 5000;

export const CELEB_AT = STOPS.map((s) => ({ x: s.col * CELL + s.spot[0], z: s.row * CELL + s.spot[1] }));
const CENTRE = STOPS.map((s) => ({ x: s.col * CELL, z: s.row * CELL }));

// Fair starts, three stops at a time: the shortest route to all 14 selfies is the same
// from each, to within about 11 m of a 900 m run (measured with trees and benches in
// the way). tools/routes.mjs works the routes out; measure again if the streets change.
export const TRIOS = [[1, 4, 7], [2, 4, 12], [3, 5, 11]];

// A start of their own for each racer: a random trio, other than last time's, shared
// out at random. Returns { trio, starts: [stop, ...] }.
export function pickStarts(n, last = -1, rand = Math.random) {
  const choices = TRIOS.map((_, i) => i).filter((i) => i !== last);
  const trio = choices[Math.floor(rand() * choices.length)], starts = [...TRIOS[trio]];
  for (let i = starts.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [starts[i], starts[j]] = [starts[j], starts[i]]; }
  return { trio, starts: starts.slice(0, n) };
}
// Where racer `who` stands: in the middle of the street, each on their own spot.
export const startAt = (k, who) => ({ x: CENTRE[k].x + (who - 1) * 2, z: CENTRE[k].z });

export const clockText = (ms) => {
  const t = Math.max(0, Math.floor(ms / 100)), m = Math.floor(t / 600), s = Math.floor(t / 10) % 60;
  return `${m}:${String(s).padStart(2, '0')}.${t % 10}`;
};
