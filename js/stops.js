// The 14 stops. Each is one 60 m cell on a 5x3 grid, walked in order
// (snake: row 0 west->east, row 1 east->west, row 2 west->east). The rows are also
// joined at both ends: see LINKS below.
// Local coords: x east, z south, origin = cell centre. Sides: n=-z s=+z e=+x w=-x.
//   inset:  how far the walkable area reaches towards a CLOSED side (default 20)
//   front:  where that side's building fronts sit (default = inset)
//   roadEnd: a side the road runs up to although it is closed
//   bands:  what lines a closed side: 'buildings' (default) | 'low' | 'rail' | 'none'
//   spot:   where the celebrity waits; look: the landmark point the selfie frames

export const CELL = 60;

export const STOPS = [
  {
    id: 'budapest', street: 'Andrássy Avenue', city: 'Budapest', landmark: 'Hungarian Parliament',
    celeb: 'Harry Houdini', col: 0, row: 0, style: 'classic', ground: 'cobble', road: true, roadEnd: 'w',
    inset: { n: 22 }, bands: { n: 'rail' },
    spot: [0, -15], look: [0, 16, -95],
    line: "Szia, Anja! I escaped from a locked trunk to be here. Selfie?",
  },
  {
    id: 'mexico', street: 'The Zócalo', city: 'Mexico City', landmark: 'Metropolitan Cathedral',
    celeb: 'Frida Kahlo', col: 1, row: 0, style: 'colonial', ground: 'plaza', road: false,
    inset: { n: 26 }, bands: { n: 'none' },
    spot: [7, -8], look: [0, 48, -44],
    line: "¡Hola, Anja! Paint me smiling — or just take a selfie!",
  },
  {
    id: 'paris', street: 'Champs-Élysées', city: 'Paris', landmark: 'Eiffel Tower',
    celeb: 'Édith Piaf', col: 2, row: 0, style: 'haussmann', ground: 'cobble', road: true,
    inset: { n: 22 }, bands: { n: 'rail' },
    spot: [0, -15], look: [0, 36, -85],
    line: "Bonjour, Anja! Non, je ne regrette rien… except no selfie!",
  },
  {
    id: 'london', street: 'Whitehall', city: 'London', landmark: 'Big Ben',
    celeb: 'Freddie Mercury', col: 3, row: 0, style: 'georgian', ground: 'asphalt', road: true,
    inset: { n: 22 }, bands: { n: 'rail' },
    spot: [15, -14], look: [10, 70, -48],
    line: "Anja, darling! Is this the real life? Quick — selfie!",
  },
  {
    id: 'newyork', street: 'Times Square', city: 'New York', landmark: 'Statue of Liberty',
    celeb: 'Frank Sinatra', col: 4, row: 0, style: 'skyscraper', ground: 'asphalt', road: true,
    inset: { e: 22 }, bands: { e: 'rail' },
    spot: [15, 2], look: [90, 30, -10],
    line: "Back in Times Square, Anja? Start spreading the news — selfie with me!",
  },
  {
    id: 'rome', street: 'Via dei Fori Imperiali', city: 'Rome', landmark: 'Colosseum',
    celeb: 'Sophia Loren', col: 4, row: 1, style: 'roman', ground: 'cobble', road: true,
    inset: { e: 22 }, bands: { e: 'rail' },
    spot: [15, 0], look: [62, 12, 0],
    line: "Ciao bella Anja! The Colosseum is old — but we look fabulous.",
  },
  {
    id: 'barcelona', street: 'La Rambla', city: 'Barcelona', landmark: 'Sagrada Família',
    celeb: 'Lionel Messi', col: 3, row: 1, style: 'modernista', ground: 'rambla', road: false,
    gaps: { s: [[-11, 11]] },
    spot: [0, 0], look: [0, 56, 24],
    line: "Hola Anja! I score goals… you score selfies.",
  },
  {
    id: 'tokyo', street: 'Shibuya Crossing', city: 'Tokyo', landmark: 'Hachikō and Mount Fuji',
    celeb: 'Hayao Miyazaki', col: 2, row: 1, style: 'neon', ground: 'scramble', road: false,
    bands: { s: 'low' }, lowMul: 0.2,
    spot: [-12, 6], look: [-12, 14, 16],
    line: "Konnichiwa, Anja. Good dog, good mountain, good selfie.",
  },
  {
    id: 'amsterdam', street: 'Prinsengracht', city: 'Amsterdam', landmark: 'The canal houses',
    celeb: 'Vincent van Gogh', col: 1, row: 1, style: 'canal', ground: 'brick', road: false,
    inset: { n: 10 }, front: { n: 20 },
    spot: [0, -5], look: [0, 16, -25],
    line: "Hallo Anja! The light here is perfect. Starry selfie?",
  },
  {
    id: 'la', street: 'Hollywood Boulevard', city: 'Los Angeles', landmark: 'The Hollywood Sign',
    celeb: 'Marilyn Monroe', col: 0, row: 1, style: 'hollywood', ground: 'stars', road: true,
    inset: { w: 22 }, bands: { w: 'rail' },
    spot: [-12, 0], look: [-170, 46, 0],
    line: "Hi Anja! Diamonds are a girl's best friend — but selfies are close.",
  },
  {
    id: 'rio', street: 'Copacabana', city: 'Rio de Janeiro', landmark: 'Christ the Redeemer',
    celeb: 'Pelé', col: 0, row: 2, style: 'hollywood', ground: 'wave', road: false,
    inset: { w: 22, s: 27 }, bands: { w: 'rail', s: 'none' },
    spot: [-8, 16], look: [-140, 110, 40],
    line: "Olá, Anja! The beautiful game… and the beautiful selfie!",
  },
  {
    id: 'giza', street: 'The Desert Road', city: 'Giza', landmark: 'The Pyramids and the Sphinx',
    celeb: 'Cleopatra', col: 1, row: 2, style: 'desert', ground: 'sand', road: false,
    inset: { s: 27 }, bands: { s: 'none' },
    spot: [0, 17], look: [0, 26, 100],
    line: "Greetings, Anja. Even a queen needs a selfie with the pyramids.",
  },
  {
    id: 'agra', street: 'The Riverside Walk', city: 'Agra', landmark: 'Taj Mahal',
    celeb: 'Shah Rukh Khan', col: 2, row: 2, style: 'mughal', ground: 'plaza', road: false,
    inset: { s: 25 }, bands: { s: 'rail' },
    spot: [0, 19], look: [0, 30, 100],
    line: "Anja-ji! Arms wide open — it's selfie time!",
  },
  {
    id: 'sydney', street: 'Circular Quay', city: 'Sydney', landmark: 'Sydney Opera House',
    celeb: 'Kylie Minogue', col: 3, row: 2, style: 'harbour', ground: 'plaza', road: false,
    inset: { s: 22 }, bands: { s: 'rail' },
    spot: [6, 15], look: [18, 12, 62],
    line: "G'day Anja! I should be so lucky — a selfie with you!",
  },
];

// The empty corner of the grid: a harbour square with no celebrity, joining Rome to Sydney.
export const CORNER = {
  id: 'corner', street: 'The Rocks', city: 'Sydney', col: 4, row: 2, style: 'harbour', ground: 'plaza', road: false,
  inset: { e: 22, s: 22 }, bands: { e: 'rail', s: 'rail' },
};
// Every 60 m cell: the 14 stops, then the corner.
export const CELLS = [...STOPS, CORNER];

// Which cells join up. Most joins are the full width of the street; a lane is a side
// road cut through the buildings, LANE metres either side of the middle.
export const LANE = 7;
const cellNo = (id) => CELLS.findIndex((s) => s.id === id);
export const LINKS = [
  ...STOPS.slice(1).map((_, i) => ({ a: i, b: i + 1, lane: false })),
  { a: cellNo('budapest'), b: cellNo('la'), lane: true },
  { a: cellNo('rome'), b: cellNo('corner'), lane: true },
  { a: cellNo('sydney'), b: cellNo('corner'), lane: false },
];
// The sides of cell i you can leave by: { open: full width, lanes: side roads }.
export function waysOut(i) {
  const s = CELLS[i], open = new Set(), lanes = new Set();
  for (const l of LINKS) {
    if (l.a !== i && l.b !== i) continue;
    const o = CELLS[l.a === i ? l.b : l.a];
    (l.lane ? lanes : open).add(o.col > s.col ? 'e' : o.col < s.col ? 'w' : o.row > s.row ? 's' : 'n');
  }
  return { open, lanes };
}
// The ground you can walk on in cell i, in world metres (street furniture not counted).
export function walkRects(i) {
  const s = CELLS[i], { open, lanes } = waysOut(i), H = CELL / 2, x = s.col * CELL, z = s.row * CELL;
  const r = (side) => (open.has(side) ? H : s.inset?.[side] ?? 20);
  const rects = [{ x0: x - r('w'), x1: x + r('e'), z0: z - r('n'), z1: z + r('s') }];
  // side roads run north and south
  if (lanes.has('n')) rects.push({ x0: x - LANE, x1: x + LANE, z0: z - H, z1: z });
  if (lanes.has('s')) rects.push({ x0: x - LANE, x1: x + LANE, z0: z, z1: z + H });
  return rects;
}

// Shown when the album is full. The family should rewrite this.
export const ENDING_MESSAGE = {
  title: 'Album complete!',
  body: "Merry Christmas, Anja! You've been pretty much everywhere — and now you've got the selfies to prove it.",
  signoff: 'Love from all of us x',
};
