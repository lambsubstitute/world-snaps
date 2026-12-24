// The online race as you see it: the lobby on the title screen, the others
// running about, the clock and scores, the countdown and the results.
// The rules are the server's (server/src/room.js); main.js still does the
// walking and the selfies, and asks this file what the race allows.
import { STOPS, ENDING_MESSAGE } from './stops.js';
import { PLAYERS } from './players.js';
import { TOTAL, clockText } from './race.js';
import { makeRaceNet } from './racenet.js';
import { CODE, PHONE, connectRace, lastWho, rememberCode, rememberWho } from './race-link.js';
import { textSprite } from './kit.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const POSE_MS = 1300, HIDE_BEYOND = 140;
const PLACES = ['1st', '2nd', '3rd'];

// game: { models, world, state(), pick(i), begin(x, z, stop), showResults(), hideResults(), toast(big, small), counter(), snapping() }
export function makeRaceMode(game) {
  const got = new Set(), photos = {};
  let on = false, raceN = 0, resultsDue = false, cdText = '', hudTimer = 0, asking = -1, finished = false;

  const tags = PLAYERS.map((p, i) => {
    const t = textSprite(p.name, { size: 0.42, fg: '#ffffff', bg: p.colour });
    t.position.y = 2.6; game.models[i].root.add(t); return t;
  });
  const posing = PLAYERS.map(() => null);     // { stop, until } while a rival takes a selfie

  const net = makeRaceNet({
    connect: connectRace, key: PHONE,
    onLink() { if (net.link === 'open') { rememberCode(); if (net.who < 0) { const i = PLAYERS.findIndex((p) => p.id === lastWho()); if (i >= 0) net.join(i); } } draw(); },
    onState: (view, before) => { news(view, before); draw(); },
    onJoin(i) { asking = -1; rememberWho(PLAYERS[i].id); if (!on) game.pick(i); resume(); draw(); },
    onTaken(i) { asking = i; draw(); },
    onKicked(i) { if (on) { on = false; location.reload(); return; } asking = i; rememberWho(''); draw(); },
  });
  const mine = () => net.view?.people[net.who];
  const racers = () => (net.view?.people || []).map((p, i) => ({ ...p, i })).filter((p) => p.racing);
  // Somebody else is practising alone: being ready calls them back for a proper race.
  const practice = () => (net.view?.phase === 'race' && racers().length === 1 && !mine()?.racing ? PLAYERS[racers()[0].i] : null);
  // finished first, then by selfies
  const order = () => racers().sort((a, b) => (a.time ?? 1e12) - (b.time ?? 1e12) || b.shots.length - a.shots.length);
  const left = () => net.view.go - net.serverNow();

  // ---------- what the server tells us ----------
  function resume() {
    const v = net.view, p = mine();
    if (!p?.racing || v.phase !== 'race') return;
    if (on && raceN === v.race) return;          // only the line dropped: carry on from where we stand
    on = true; raceN = v.race; resultsDue = false; finished = p.time !== null; cdText = '';
    got.clear(); for (const k in photos) delete photos[k];
    for (const id of p.shots) got.add(id);
    posing.fill(null);
    $('results').classList.remove('show');
    document.body.classList.add('racing');
    game.begin(p.x, p.z, p.start);
    game.counter();
  }
  function news(v, before) {
    resume();
    if (!on || !before || before.race !== v.race) return;
    v.people.forEach((p, i) => {
      if (i === net.who || !p.racing) return;
      const old = before.people[i], id = p.shots.find((s) => !old.shots.includes(s));
      if (id) posing[i] = { stop: STOPS.findIndex((s) => s.id === id), until: performance.now() + POSE_MS };
      if (p.time !== null && old.time === null) game.toast(`${PLAYERS[i].name} has finished!`, clockText(p.time));
      else if (id && p.shots.length === TOTAL - 1) game.toast(`${PLAYERS[i].name} needs one more!`, '');
    });
    const p = v.people[net.who];
    if (p?.time !== null && !finished) {
      finished = true;
      const n = order().findIndex((q) => q.i === net.who), rest = racers().some((q) => q.time === null && q.s !== 'out');
      game.toast(n === 0 && racers().length > 1 ? 'You win!' : `Finished ${PLACES[n]}!`, clockText(p.time) + (rest ? ' · waiting for the others' : ''));
    }
    if (before.phase === 'race' && v.phase !== 'race') resultsDue = true;
  }

  // ---------- lobby ----------
  function readyLabel() {
    const v = net.view, here = v.people.filter((p) => p.s === 'in').length;
    if (mine()?.ready) return 'Ready! Waiting for the others…';
    return here > 1 ? "I'm ready!" : 'Race the clock on my own';
  }
  function note() {
    if (net.link === 'refused') return "That link isn't right. Check it's the whole link you were sent.";
    if (net.link === 'old') return 'There is a newer version of the game. Refresh this page.';
    if (net.link !== 'open') return 'Connecting…';
    if (asking >= 0 && net.who < 0) return `${PLAYERS[asking].name} is already playing on another phone. Tap again to play here instead.`;
    if (net.who < 0) return 'Who are you?';
    if (practice()) return `${practice().name} is practising. Tap ready to call them back for a race.`;
    if (net.view.phase === 'race') return `Race on now: ${racers().map((p) => `${PLAYERS[p.i].name} ${p.shots.length}/${TOTAL}`).join(', ')}. You're in the next one.`;
    return 'First to all 14 selfies wins. It starts when everyone here is ready.';
  }
  function draw() {
    const v = net.view, joined = net.who >= 0, open = net.link === 'open';
    document.querySelectorAll('#lobby-cards button').forEach((b, i) => {
      const p = v?.people[i], me = i === net.who;
      b.classList.toggle('me', me); b.classList.toggle('here', p?.s === 'in');
      b.disabled = !open || (v.phase === 'race' && joined && mine().racing);
      b.lastChild.textContent = !p ? '' : (me ? 'You' : p.s === 'in' ? 'Here' : p.s === 'lost' ? 'Lost signal' : 'Not here yet') + (p.ready ? ' · ready' : '') + (v.wins[i] ? ` · ${v.wins[i]} win${v.wins[i] > 1 ? 's' : ''}` : '');
    });
    $('lobby-note').textContent = note();
    for (const id of ['btn-ready', 'btn-again']) {
      const b = $(id);
      b.disabled = !joined || !open || (v.phase === 'race' && !practice());
      b.textContent = joined && open ? readyLabel() : 'Pick who you are';
      b.classList.toggle('waiting', !!mine()?.ready);
    }
    $('racelink').classList.toggle('show', on && !open);
    if ($('results').classList.contains('show')) drawWho();
    drawHud();
  }
  PLAYERS.forEach((p, i) => {
    const b = el('button');
    b.style.setProperty('--c', p.colour);
    b.append(el('b', '', p.name), el('span'));
    b.onclick = () => { if (net.who === i) return; const force = asking === i; asking = -1; net.join(i, force); };
    $('lobby-cards').append(b);
  });
  const toggle = () => net.ready(!mine()?.ready);
  $('btn-ready').onclick = toggle; $('btn-again').onclick = toggle;
  $('btn-leave').onclick = () => { net.leave(); net.stop(); location.reload(); };

  // ---------- clock and scores ----------
  function drawHud() {
    if (!on) return;
    const p = mine();
    $('raceclock').textContent = clockText(p?.time ?? Math.max(0, -left()));
    const rows = $('racerows');
    rows.replaceChildren(...order().map((q) => {
      const r = el('div', q.i === net.who ? 'me' : ''), n = q.i === net.who ? Math.max(got.size, q.shots.length) : q.shots.length;
      r.style.setProperty('--c', PLAYERS[q.i].colour);
      r.append(el('i'), el('b', '', PLAYERS[q.i].name), el('span', '', q.time !== null ? clockText(q.time) : q.s === 'in' || q.i === net.who ? `${n}/${TOTAL}` : q.s === 'lost' ? `${n}/${TOTAL} · no signal` : 'left'));
      const bar = el('u'); bar.style.width = `${n / TOTAL * 100}%`; r.append(bar);
      return r;
    }));
  }
  function countdown() {
    const ms = left();
    let t = '', sub = '';
    if (ms > 3000) { t = STOPS[mine().start].city; sub = 'You start here. Which end of the map first?'; }
    else if (ms > 0) t = String(Math.ceil(ms / 1000));
    else if (ms > -900) t = 'Go!';
    if (t === cdText) return;
    cdText = t;
    const c = $('countdown');
    c.firstElementChild.textContent = t; c.lastElementChild.textContent = sub;
    c.classList.toggle('show', !!t); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
  }

  // ---------- results ----------
  function drawWho() {
    const v = net.view;
    $('results-who').textContent = v.people.map((p, i) => (p.s === 'in' ? `${PLAYERS[i].name}${p.ready ? ' is ready' : ' is here'}` : '')).filter(Boolean).join(' · ');
  }
  function results() {
    resultsDue = false;
    const v = net.view, list = order(), top = list[0], solo = list.length === 1;
    const caller = v.people.findIndex((p, i) => p.ready && i !== net.who);
    $('results-title').textContent = !top || top.time === null ? (caller >= 0 ? `${PLAYERS[caller].name} wants a race!` : 'Race over') : solo ? `${clockText(top.time)}!` : top.i === net.who ? 'You win!' : `${PLAYERS[top.i].name} wins!`;
    $('results-table').replaceChildren(...list.map((q, n) => {
      const r = el('div'); r.style.setProperty('--c', PLAYERS[q.i].colour);
      const best = v.best[q.i], pb = q.time !== null && q.time === best;
      r.append(el('b', '', q.time !== null ? PLACES[n] : '–'), el('b', 'n', PLAYERS[q.i].name), el('span', '', q.time !== null ? clockText(q.time) : `${q.shots.length} of ${TOTAL}`),
        el('small', '', `${v.wins[q.i]} win${v.wins[q.i] === 1 ? '' : 's'} · ${pb ? 'best time yet!' : best ? 'best ' + clockText(best) : 'no time yet'}`));
      return r;
    }));
    $('results-grid').replaceChildren(...STOPS.filter((s) => photos[s.id]).map((s) => { const i = new Image(); i.src = photos[s.id]; i.alt = `${s.celeb}, ${s.city}`; i.onclick = () => { $('lightimg').src = i.src; $('lightbox').classList.add('show'); }; return i; }));
    $('results-sign').textContent = `Merry Christmas! ${ENDING_MESSAGE.signoff}`;
    drawWho();
    game.showResults();
  }

  // ---------- each frame ----------
  function update(dt) {
    net.update();
    const now = performance.now(), v = net.view;
    PLAYERS.forEach((_, i) => {
      const m = game.models[i];
      if (i === (net.who >= 0 ? net.who : game.shown())) { tags[i].visible = false; return; }
      const p = v?.people[i], o = net.others[i];
      let vis = on && !!p?.racing && p.s !== 'out', speed = o.speed;
      if (vis) {
        m.root.position.set(o.x, 0, o.z); m.root.rotation.y = o.h;
        const pose = posing[i];
        if (pose && now < pose.until) {
          // beside the celebrity, as on their own screen, unless that's where you are
          const r = game.world.stops[pose.stop];
          if (game.snapping() !== pose.stop) m.root.position.set(r.spot.x - r.dir.z * 0.56, 0, r.spot.z + r.dir.x * 0.56);
          m.root.rotation.y = Math.atan2(-r.dir.x, -r.dir.z);
          m.setPose('selfie', pose.stop % 3); speed = 0;
        } else if (pose) { posing[i] = null; m.setPose('idle'); }
        vis = Math.hypot(m.root.position.x - net.me.x, m.root.position.z - net.me.z) < HIDE_BEYOND;
      }
      m.root.visible = vis; tags[i].visible = vis;
      if (vis) m.update(dt, speed);
    });
    if (!on) return;
    if (v.phase === 'race') countdown();
    if (resultsDue && game.snapping() < 0) results();
    if ((hudTimer -= dt) <= 0) { hudTimer = 0.1; $('raceclock').textContent = clockText(mine()?.time ?? Math.max(0, -left())); }
  }

  setInterval(() => net.beat(), 1000);
  document.addEventListener('visibilitychange', () => net.hide(document.hidden));
  addEventListener('pagehide', () => net.hide(true));
  addEventListener('pageshow', () => net.hide(document.hidden));
  document.body.classList.add('lobby');
  $('title-made').textContent = `Made for ${PLAYERS[0].name}, ${PLAYERS[1].name} & ${PLAYERS[2].name} · Christmas 2026`;
  net.open();
  draw();

  return {
    net, got, photos, update,
    get on() { return on; },
    // Standing on the start line, or the race is over.
    held: () => on && (net.view.phase !== 'race' || left() > 0),
    // You've pressed the button: it counts from now, not from when the photo develops.
    snap(id) { got.add(id); net.snap(id); drawHud(); },
    canSnap: (id) => !got.has(id) && net.view.phase === 'race' && left() <= 0,
    move(x, z, h) { net.me.x = x; net.me.z = z; net.me.h = h; },
    // For the map.
    rivals: () => (on ? racers().filter((p) => p.i !== net.who && p.s !== 'out').map((p) => ({ x: net.others[p.i].x, z: net.others[p.i].z, h: net.others[p.i].h, name: PLAYERS[p.i].name, colour: PLAYERS[p.i].colour })) : []),
    stop() { if (net.who >= 0) net.leave(); net.stop(); document.body.classList.remove('lobby'); },
    code: CODE,
  };
}
