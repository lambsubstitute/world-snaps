// Practice racers for a running race server, using the real phone code. They get
// ready, run the best route from wherever they start, and print what happens.
//   node tools/fake_racers.mjs [who,who] [races] [speed m/s] [ws://localhost:8835] [code]
import { makeRaceNet } from '../js/racenet.js';
import { PLAYERS } from '../js/players.js';
import { STOPS } from '../js/stops.js';
import { CELEB_AT, TOTAL, clockText } from '../js/race.js';

const [who = '1,2', races = '1', speed = '10', url = 'ws://localhost:8835', code = 'test-snaps'] = process.argv.slice(2);
const V = Number(speed), ME = who.split(',').map(Number);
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
        const p = v.people[i], k = p.start, up = [], down = [];
        for (let n = k; n < TOTAL; n++) up.push(n);
        for (let n = k - 1; n >= 0; n--) down.push(n);
        b.todo = k < TOTAL / 2 ? [k, ...down, ...up.slice(1)] : [...up, ...down];
        Object.assign(b.net.me, { x: p.x, z: p.z }); b.wait = 0;
        console.log(PLAYERS[i].name, 'starts in', STOPS[k].city);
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
      const n = b.todo[0], to = CELEB_AT[n], dx = to.x - me.x, dz = to.z - me.z, d = Math.hypot(dx, dz);
      if (d < 3) { b.net.snap(STOPS[n].id); b.todo.shift(); b.wait = 1.25; }
      else { me.x += dx / d * V * DT; me.z += dz / d * V * DT; me.h = Math.atan2(dx, dz); }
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
