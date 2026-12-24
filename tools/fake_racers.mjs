// Practice racers for a running race server, using the real phone code. They get
// ready, run the shortest route from wherever they start, and print what happens.
//   node tools/fake_racers.mjs [who,who] [races] [speed m/s] [ws://localhost:8835] [code]
// The live code comes from the RACE_CODE environment variable, so it is never typed in the open.
import { makeRaceNet } from '../js/racenet.js';
import { PLAYERS } from '../js/players.js';
import { STOPS } from '../js/stops.js';
import { TOTAL, clockText } from '../js/race.js';
import { makeRoutes } from './routes.mjs';

const [who = '1,2', races = '1', speed = '10', url = 'ws://localhost:8835', code = process.env.RACE_CODE || 'test-snaps'] = process.argv.slice(2);
const V = Number(speed), ME = who.split(',').map(Number);
const routes = makeRoutes();
let over = 0, msgs = 0;
const bots = ME.map((i) => {
  const b = { i, todo: null, race: 0, wait: 0 };
  b.net = makeRaceNet({
    key: 'bot' + i,
    connect: () => { const ws = new WebSocket(url, ['worldsnaps', code]), send = ws.send.bind(ws); ws.send = (t) => { msgs++; send(t); }; return ws; },
    onLink(l) { console.log(PLAYERS[i].name, 'line', l); if (l === 'open') b.net.join(i); },
    onJoin: () => b.net.ready(true), onTaken: () => console.log(PLAYERS[i].name, 'is taken'),
    onState(v, before) {
      if (v.phase === 'race' && b.race !== v.race && v.people[i].racing) {
        b.race = v.race;
        const p = v.people[i], k = p.start, r = routes.best(p);
        b.todo = r.order.map((stop, n) => ({ stop, path: r.path(n) }));
        Object.assign(b.net.me, { x: p.x, z: p.z }); b.wait = 0;
        console.log(PLAYERS[i].name, 'starts in', STOPS[k].city, `(${Math.round(r.length)} m)`);
      }
      if (before?.phase === 'race' && v.phase !== 'race' && i === ME[0] && v.people[i].racing) {
        console.log('results', v.people.map((p, n) => (p.racing ? `${PLAYERS[n].name} ${p.time === null ? p.shots.length + '/' + TOTAL : clockText(p.time)}` : '')).filter(Boolean).join(', '), '| winner', PLAYERS[v.winner]?.name, '| wins', v.wins.join());
        if (++over >= Number(races)) finish(); else for (const o of bots) o.net.ready(true);
      }
    },
  });
  b.net.open();
  return b;
});
const DT = 1 / 30;
const loop = setInterval(() => {
  for (const b of bots) {
    const v = b.net.view, me = b.net.me;
    if (b.todo?.length && v.phase === 'race' && b.net.serverNow() > v.go && (b.wait -= DT) <= 0) {
      const { stop, path } = b.todo[0];
      for (let go = V * DT; go > 0 && path.length;) {
        const dx = path[0].x - me.x, dz = path[0].z - me.z, d = Math.hypot(dx, dz), step = Math.min(go, d);
        if (d > 0.01) { me.x += dx / d * step; me.z += dz / d * step; me.h = Math.atan2(dx, dz); }
        if (step >= d - 0.01) path.shift();
        go -= Math.max(step, 0.001);
      }
      if (!path.length) { b.net.snap(STOPS[stop].id); b.todo.shift(); b.wait = 1.25; }
    }
    b.net.update();
  }
}, DT * 1000);
const beats = setInterval(() => bots.forEach((b) => b.net.beat()), 1000);
function finish() {
  clearInterval(loop); clearInterval(beats);
  console.log(msgs, 'messages sent');
  for (const b of bots) b.net.leave();
  setTimeout(() => process.exit(), 300);
}
