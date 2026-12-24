import test from 'node:test';
import assert from 'node:assert/strict';
import { STOPS } from '../js/stops.js';
import { PLAYERS, lineFor } from '../js/players.js';
import { CELEB_AT, COUNTDOWN_MS, TOTAL, TRIOS, clockText, pickStarts, startAt } from '../js/race.js';
import { CELLS, LINKS, waysOut } from '../js/stops.js';
import { makeRoutes, onStreet } from '../tools/routes.mjs';
import { makeRoom } from '../server/src/room.js';
import { makeHub } from '../server/src/hub.js';
import { PROTO } from '../js/proto.js';

const snapAll = (room, who, t, n = TOTAL) => { for (let i = 0; i < n; i++) room.snap(who, STOPS[i].id, CELEB_AT[i].x, CELEB_AT[i].z, t); };
function started(who = [0, 1, 2]) {
  const room = makeRoom({ now: 0 });
  for (const i of who) room.join(i, 'k' + i, 0);
  for (const i of who) room.ready(i, true, 0);
  return room;
}

test('the streets join up at both ends, and every selfie can be walked to', () => {
  const joined = (a, b) => LINKS.some((l) => [CELLS[l.a].id, CELLS[l.b].id].sort().join() === [a, b].sort().join());
  for (const [a, b] of [['budapest', 'la'], ['la', 'rio'], ['newyork', 'rome'], ['rome', 'corner'], ['corner', 'sydney']]) assert.ok(joined(a, b), `${a} to ${b}`);
  // both sides of a join agree about it, and you can stand on it
  const back = { n: 's', s: 'n', e: 'w', w: 'e' };
  for (const { a, b, lane } of LINKS) {
    const [A, B] = [CELLS[a], CELLS[b]], side = B.col > A.col ? 'e' : B.col < A.col ? 'w' : B.row > A.row ? 's' : 'n';
    for (const [i, s] of [[a, side], [b, back[side]]]) assert.ok(waysOut(i)[lane ? 'lanes' : 'open'].has(s));
    assert.ok(onStreet((A.col + B.col) * 30, (A.row + B.row) * 30), `${A.id} to ${B.id}`);
  }
});

test('three starts at a time are fair: the shortest routes match', () => {
  const routes = makeRoutes();
  for (const trio of TRIOS) {
    const m = trio.flatMap((k) => PLAYERS.map((_, who) => routes.best(startAt(k, who)).length));
    assert.ok(Math.max(...m) - Math.min(...m) < 15, `${trio}: ${m.map(Math.round)}`);
  }
});

test('everyone gets a start of their own, never the same trio twice running', () => {
  let last = -1; const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const { trio, starts } = pickStarts(3, last);
    assert.notEqual(trio, last);
    assert.deepEqual([...starts].sort(), [...TRIOS[trio]].sort());
    last = trio; seen.add(starts.join());
  }
  assert.equal(seen.size, 18);     // 3 trios, 6 ways round each
  const two = pickStarts(2).starts;
  assert.equal(new Set(two).size, 2);
});

test('the race starts only when everyone here is ready', () => {
  const room = makeRoom({ now: 0 });
  room.join(0, 'a', 0); room.join(1, 'b', 0);
  room.ready(0, true, 10); assert.equal(room.phase, 'lobby');
  room.join(2, 'c', 20); room.ready(1, true, 30); assert.equal(room.phase, 'lobby');
  room.ready(2, true, 40); assert.equal(room.phase, 'race');
  assert.equal(room.view().go, 40 + COUNTDOWN_MS);
});

test('somebody not ready who leaves or drops off stops holding it up', () => {
  for (const how of ['leave', 'lost']) {
    const room = makeRoom({ now: 0 });
    room.join(0, 'a', 0); room.join(1, 'b', 0); room.ready(0, true, 0);
    room[how](1, 5);
    assert.equal(room.phase, 'race');
    assert.deepEqual(room.people.map((p) => p.racing), [true, false, false]);
  }
});

test('selfies count once, near the celebrity, after the start', () => {
  const room = started(), go = room.view().go, [c] = CELEB_AT, id = STOPS[0].id;
  assert.equal(room.snap(0, id, c.x, c.z, go - 1), false);
  assert.equal(room.snap(0, id, c.x + 30, c.z, go + 1), false);
  assert.equal(room.snap(0, 'atlantis', c.x, c.z, go + 1), false);
  assert.equal(room.snap(0, id, NaN, c.z, go + 1), false);
  assert.equal(room.snap(0, id, c.x + 4, c.z, go + 1), true);
  assert.equal(room.snap(0, id, c.x, c.z, go + 2), false);
  assert.equal(room.people[0].shots.length, 1);
});

test('first to all 14 wins; the rest can finish; then results', () => {
  const room = started(), go = room.view().go;
  snapAll(room, 1, go + 100000);
  assert.equal(room.view().winner, 1); assert.equal(room.phase, 'race');
  snapAll(room, 0, go + 110000); snapAll(room, 2, go + 120000);
  assert.equal(room.phase, 'done');
  assert.deepEqual(room.view().wins, [0, 1, 0]);
  assert.deepEqual(room.view().best, [110000, 100000, 120000]);
  for (const i of [0, 1, 2]) room.ready(i, true, go + 130000);
  assert.equal(room.phase, 'race');
  assert.ok(room.people.every((p) => !p.shots.length && p.time === null));
});

test('a race ends two minutes after the winner, even if someone gives up', () => {
  const room = started([0, 1]), go = room.view().go;
  snapAll(room, 0, go + 60000);
  room.move(1, 5, 5, 0, go + 170000); room.move(0, 5, 5, 0, go + 170000);
  room.tick(go + 179000); assert.equal(room.phase, 'race');
  room.tick(go + 181000); assert.equal(room.phase, 'done');
});

test('alone it is a time trial: a best time but no win', () => {
  const room = started([2]);
  snapAll(room, 2, room.view().go + 90000);
  assert.equal(room.phase, 'done');
  assert.deepEqual(room.view().wins, [0, 0, 0]); assert.equal(room.view().best[2], 90000);
});

test('losing signal keeps your selfies; gone too long and you are out', () => {
  const room = started([0, 1]), go = room.view().go;
  snapAll(room, 1, go + 1000, 5);
  room.lost(1, go + 2000);
  room.move(0, 1, 1, 0, go + 29000);      // the other phone is still talking
  room.join(1, 'k1', go + 30000);
  assert.equal(room.people[1].shots.length, 5); assert.equal(room.people[1].racing, true);
  room.lost(1, go + 40000); room.move(0, 1, 1, 0, go + 230000); room.tick(go + 230000);
  assert.equal(room.people[1].status, 'out');
  snapAll(room, 0, go + 240000); assert.equal(room.phase, 'done');
});

test('everyone leaving mid-race goes back to the lobby', () => {
  const room = started([0, 1]);
  room.leave(0, 10); room.leave(1, 20);
  assert.equal(room.phase, 'lobby');
});

test('someone closing the page mid-race does not lock the others out for long', () => {
  const room = started([0]), go = room.view().go;
  room.lost(0, go + 1000); room.join(1, 'b', go + 40000);
  assert.equal(room.phase, 'race');
  room.tick(go + 47000); assert.equal(room.phase, 'lobby');
  room.ready(1, true, go + 48000); assert.equal(room.phase, 'race');
});

test('a race everyone walked away from is over by the time somebody next turns up', () => {
  const room = started([0, 1]);
  room.tick(room.view().go + 3600000);
  assert.equal(room.phase, 'lobby');
  assert.ok(room.people.every((p) => p.status === 'out'));
});

test('someone new being ready ends a solo practice, but never a real race', () => {
  const solo = started([0]);
  solo.join(1, 'b', 100); assert.equal(solo.phase, 'race');
  solo.ready(1, true, 200); assert.equal(solo.phase, 'lobby');
  solo.ready(0, true, 300); assert.equal(solo.phase, 'race'); assert.equal(solo.people[1].racing, true);
  const real = started([0, 1]);
  real.join(2, 'c', 100); real.ready(2, true, 200); assert.equal(real.phase, 'race');
});

test('joining mid-race means watching until the next one', () => {
  const room = started([0, 1]), go = room.view().go;
  room.join(2, 'c', go + 10);
  assert.equal(room.people[2].racing, false);
  assert.equal(room.snap(2, STOPS[0].id, CELEB_AT[0].x, CELEB_AT[0].z, go + 20), false);
});

test('one character, one phone, unless you insist', () => {
  const room = makeRoom({ now: 0 });
  room.join(0, 'a', 0);
  assert.equal(room.join(0, 'b', 1).taken, true);
  assert.equal(room.join(0, 'b', 1, true).ok, true);
});

test('a saved race survives a restart', () => {
  const room = started(), go = room.view().go;
  snapAll(room, 0, go + 5, 3);
  const again = makeRoom({ saved: JSON.parse(JSON.stringify(room.toSave())), now: go + 10 });
  again.woke(new Set([0]), go + 10);
  assert.equal(again.people[0].shots.length, 3);
  assert.deepEqual(again.people.map((p) => p.status), ['in', 'lost', 'lost']);
});

test('the hub: hello, join, race, and nobody sees device keys', () => {
  let now = 1000; const conns = [], room = makeRoom({ now });
  const hub = makeHub(room, () => conns, () => now);
  const phone = () => { const c = { data: { who: -1 }, got: [], send(t) { this.got.push(JSON.parse(t)); } }; conns.push(c); return c; };
  const say = (c, m) => hub.message(c, JSON.stringify(m));
  const [a, b] = [phone(), phone()];
  say(a, { t: 'join', who: 0 }); assert.equal(a.got.length, 0);      // no hello yet
  say(a, { t: 'hi', v: PROTO + 1 }); assert.equal(a.got.pop().t, 'old');
  say(a, { t: 'hi', v: PROTO, key: 'secret-a' }); say(b, { t: 'hi', v: PROTO, key: 'secret-b' });
  say(a, { t: 'join', who: 0 }); say(b, { t: 'join', who: 0 });
  assert.equal(b.got.at(-1).t, 'taken');
  say(b, { t: 'join', who: 1 }); say(a, { t: 'ready', on: true }); say(b, { t: 'ready', on: true });
  assert.equal(a.got.at(-1).phase, 'race');
  now += COUNTDOWN_MS + 10;
  say(a, { t: 'p', x: 10, z: 12, h: 1 });
  assert.deepEqual(b.got.at(-1), { t: 'p', i: 0, x: 10, z: 12, h: 1 });
  say(a, { t: 'snap', id: STOPS[0].id, ...CELEB_AT[0] });
  assert.deepEqual(b.got.at(-1).people[0].shots, [STOPS[0].id]);
  for (const junk of ['', '{', 'null', '[]', '{"t":"join","who":99}', '{"t":"p","x":"a"}']) hub.message(a, junk);
  hub.close(b); assert.equal(a.got.at(-1).people[1].s, 'lost');
  assert.ok(!JSON.stringify([...a.got, ...b.got]).includes('secret'));
});

test('celebrities use the right name', () => {
  for (const p of PLAYERS) for (const s of STOPS) {
    const line = lineFor(s, p);
    assert.ok(!line.includes('{'));
    if (p.id !== 'anja') assert.ok(!line.includes('Anja'), line);
  }
});

test('the clock', () => { assert.equal(clockText(125340), '2:05.3'); assert.equal(clockText(-5), '0:00.0'); });
