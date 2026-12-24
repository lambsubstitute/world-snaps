// The three racers: Anja and her daughters. Shared by the game and the race
// server, so no drawing code in here (looks live in anja.js and sisters.js).
// `look` picks the model in sisters.js: swap the two values to swap the sisters over.
export const PLAYERS = [
  { id: 'anja', name: 'Anja', colour: '#ff4f8b' },
  { id: 'nina', name: 'Nina', colour: '#2f9e8f', look: 'jumper' },
  { id: 'laura', name: 'Laura', colour: '#3f74d1', look: 'blossom' },
];

// What a celebrity says to this player. The lines in stops.js are written to Anja.
const SPECIAL = {
  blossom: { amsterdam: "Hallo {name}! Wait… is that my almond blossom on your shirt? Selfie, now!" },
};
export function lineFor(stop, player) {
  const own = SPECIAL[player.look]?.[stop.id];
  return own ? own.replace('{name}', player.name) : stop.line.replaceAll('Anja', player.name);
}
