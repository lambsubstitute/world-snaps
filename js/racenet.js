// The race, seen from one phone. The server keeps the score and the clock; this
// side says where you are and what you've snapped, and smooths out where the
// others are. No drawing in here, so the tests and practice racers use it too.
import { PLAYERS } from './players.js';
import { STOPS } from './stops.js';
import { PROTO, BEAT_MS, SEND_MS } from './proto.js';

const QUIET_MS = 13000;      // nothing back from the server for this long: the line is dead
const LATE = SEND_MS + 60;   // draw the others this many ms behind, so their steps join up
const AT = Object.fromEntries(STOPS.map((s) => [s.id, true]));

// onState(view, before): anything but movement has changed. onLink: 'joining' | 'open' | 'lost' | 'refused' | 'old'
export function makeRaceNet({ connect, key, onState = () => {}, onLink = () => {}, onJoin = () => {}, onTaken = () => {}, onKicked = () => {}, clock = () => performance.now() }) {
  const others = PLAYERS.map((_, i) => ({ i, x: 0, z: 0, h: 0, speed: 0, trail: [], seenAt: null }));
  const me = { x: 0, z: 0, h: 0 };
  let who = -1, wanted = -1, view = null, link = 'joining', sock = null, tries = 0, retry = 0, stopped = false, hidden = false;
  let heardAt = 0, beatAt = -1e9, sentAt = -1e9, sent = { x: NaN, z: NaN }, still = true;
  let ahead = 0, bestTrip = Infinity;      // the server's clock minus ours, from the quickest reply so far
  let shots = [], shotsRace = 0;           // ours this race, kept until the server has them

  const setLink = (l) => { if (l !== link) { link = l; onLink(l); } };
  const send = (m) => { if (sock && sock.readyState === 1) sock.send(JSON.stringify(m)); };
  const ping = () => { send({ t: 'b', c: Math.round(clock()) }); beatAt = clock(); };

  function open() {
    if (stopped) return;
    clearTimeout(retry);
    const s = sock = connect();
    heardAt = clock();
    s.onopen = () => { if (s === sock) send({ t: 'hi', v: PROTO, key }); };
    s.onmessage = (e) => { if (s === sock) { heardAt = clock(); hear(JSON.parse(e.data)); } };
    s.onclose = s.onerror = (e) => {
      if (s !== sock) return;
      if (e?.code === 4003) { sock = null; stopped = true; setLink('refused'); return; }
      drop();
    };
  }
  // The line has gone: try again soon, waiting a little longer each time.
  function drop() {
    const s = sock; sock = null;
    try { s?.close(); } catch { /* never opened */ }
    if (stopped) return;
    setLink('lost');
    clearTimeout(retry);
    retry = setTimeout(open, Math.min(5000, 400 * 2 ** tries++));
  }

  function setView(m) {
    const before = view;
    view = { phase: m.phase, go: m.go, race: m.race, winner: m.winner, wins: m.wins, best: m.best, people: m.people };
    if (view.race !== shotsRace) { shots = []; shotsRace = view.race; }
    // a new race, or the first we've heard: everyone else jumps to where the server has them
    if (!before || before.race !== view.race) view.people.forEach((p, i) => place(others[i], p));
    onState(view, before);
  }
  const place = (o, p) => { o.trail.length = 0; o.x = p.x; o.z = p.z; o.h = p.h; o.speed = 0; };

  function hear(m) {
    if (m.t === 'b') {
      const trip = clock() - m.c;
      if (trip >= 0 && trip < bestTrip) { bestTrip = trip; ahead = m.now + trip / 2 - clock(); }
      return;
    }
    if (m.t === 'old') { stopped = true; setLink('old'); return; }
    if (m.t === 'hi') {
      tries = 0;
      if (bestTrip === Infinity) ahead = m.now - clock();
      setView(m);
      setLink('open');
      for (let i = 0; i < 3; i++) ping();
      if (wanted >= 0) send({ t: 'join', who: wanted });       // the line dropped mid-race: straight back in
      return;
    }
    if (m.t === 'taken') { const had = who; who = wanted = -1; if (had >= 0) onKicked(had); else onTaken(m.who); return; }
    if (m.t === 'kicked') { const had = who; who = wanted = -1; onKicked(had); return; }
    if (m.t === 'in') {
      const again = who === m.who;
      who = wanted = m.who;
      sentAt = -1e9; sent = { x: NaN, z: NaN };
      setView(m);
      // selfies taken while the line was down
      for (const s of shots) if (!view.people[who].shots.includes(s.id)) send(s);
      onJoin(who, again);
      return;
    }
    if (m.t === 'state') { setView(m); return; }
    if (m.t === 'p' && m.i !== who) step(others[m.i], m);
  }

  // ---------- where the others are ----------
  function step(o, m) {
    const now = clock(), last = o.trail.at(-1);
    if (Math.hypot(m.x - (last || o).x, m.z - (last || o).z) > 30) place(o, m);
    // after standing still, start the walk now rather than from when they stopped
    else if (!last || now - last.at > SEND_MS * 2) o.trail.push({ at: now - SEND_MS, x: (last || o).x, z: (last || o).z, h: (last || o).h });
    o.trail.push({ at: now, x: m.x, z: m.z, h: m.h });
  }
  function follow(o) {
    const now = clock(), at = now - LATE, dt = Math.min(1, (now - (o.seenAt ?? now)) / 1000), ox = o.x, oz = o.z, tr = o.trail;
    o.seenAt = now;
    while (tr.length > 1 && tr[1].at <= at) tr.shift();
    if (!tr.length) { o.speed = 0; return; }
    const [a, b] = tr;
    if (at >= a.at) {
      const k = b ? (at - a.at) / (b.at - a.at) : 0;
      o.x = a.x + ((b || a).x - a.x) * k; o.z = a.z + ((b || a).z - a.z) * k; o.h = (b || a).h;
    }
    const v = dt > 0 ? Math.hypot(o.x - ox, o.z - oz) / dt : 0;
    o.speed += (Math.min(v, 12) - o.speed) * Math.min(1, dt * 12);
    if (o.speed < 0.05) o.speed = 0;
  }

  const serverNow = () => clock() + ahead;
  function update() {
    for (const o of others) if (o.i !== who) follow(o);
    const now = clock();
    if (who < 0 || link !== 'open' || hidden || now - sentAt < SEND_MS) return;
    if (view.phase === 'race' && serverNow() < view.go) return;
    const moved = !(Math.hypot(me.x - sent.x, me.z - sent.z) < 0.05);
    // one last message as they stop, so everyone sees them in the right spot
    if (moved || !still) { send({ t: 'p', x: +me.x.toFixed(2), z: +me.z.toFixed(2), h: +me.h.toFixed(2) }); sentAt = now; sent = { x: me.x, z: me.z }; still = !moved; }
  }
  // Runs on a timer, not per frame, so it carries on behind a menu.
  function beat() {
    if (hidden || !sock) return;
    const now = clock();
    if (now - heardAt > QUIET_MS) { drop(); return; }
    if (link === 'open' && now - beatAt >= BEAT_MS - 50) ping();
  }

  return {
    me, others, update, beat, open, serverNow,
    stop() { stopped = true; clearTimeout(retry); const s = sock; sock = null; s?.close(); },
    join(i, force = false) { wanted = i; send({ t: 'join', who: i, force }); },
    leave() { send({ t: 'leave' }); who = wanted = -1; },
    ready(on) { send({ t: 'ready', on }); },
    snap(id) {
      if (!AT[id] || shots.some((s) => s.id === id)) return;
      const s = { t: 'snap', id, x: +me.x.toFixed(2), z: +me.z.toFixed(2) };
      shots.push(s); send(s);
    },
    // The tab went into the background, or came back.
    hide(h) {
      if (hidden === h) return;
      hidden = h;
      if (h) { if (who >= 0) send({ t: 'away' }); return; }
      heardAt = clock() - QUIET_MS + 3000;      // back again: find out quickly if the line died meanwhile
      if (!sock) { tries = 0; clearTimeout(retry); open(); } else { ping(); if (who >= 0) send({ t: 'join', who }); }
    },
    get who() { return who; }, get view() { return view; }, get link() { return link; },
  };
}
