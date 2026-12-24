// Shared by the game and the race server (server/). Bump PROTO whenever the
// messages or the streets change, so a page left open on an old version is told to refresh.
export const PROTO = 2;
export const BEAT_MS = 5000;      // a still player says "still here" this often
export const SEND_MS = 200;       // a moving player sends where they are this often
