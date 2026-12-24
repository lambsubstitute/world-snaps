// Where the race server lives, and whether this visitor has the private link.
// Without a code the game is Anja's one-player tour, exactly as before.

// The deployed server, e.g. 'wss://world-snaps-race.example.workers.dev'. Empty: one player only.
const LIVE = 'wss://world-snaps-race.falmouth-cats-server.workers.dev';

const LOCAL = /^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
export const RACE_URL = LOCAL ? `ws://${location.hostname}:8835` : LIVE;

// The private link ends in #k=code. Remembered, so a bookmark without it still works.
const CODE_KEY = 'worldSnaps.code', PHONE_KEY = 'worldSnaps.phone', WHO_KEY = 'worldSnaps.who';
const read = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* blocked storage: works until the page closes */ } };

const given = /[#&]k=([\w-]+)/.exec(location.hash)?.[1];
export const CODE = given || read(CODE_KEY);
export const RACING = !!(CODE && RACE_URL);
// Only once the server has accepted it, so a mistyped link can't replace a good one.
export const rememberCode = () => write(CODE_KEY, CODE);
export const rememberWho = (id) => write(WHO_KEY, id);
export const lastWho = () => read(WHO_KEY);

// Says "same phone as before" to the server, so you get your character back after a reload.
export const PHONE = read(PHONE_KEY) || Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
write(PHONE_KEY, PHONE);

export const connectRace = () => new WebSocket(RACE_URL, ['worldsnaps', CODE]);
