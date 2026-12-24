# World Snaps

Anja's Christmas 2026 game. A third-person selfie hunt through one cartoon city stitched together from famous streets around the world. At each of the 14 stops a celebrity waits beside a landmark: walk up, take a selfie, and it goes into her album as a polaroid. A full album shows a Christmas message.

## Play locally

```bash
python3 -m http.server 8811 -d world-snaps
```

Then open http://localhost:8811. The page has no build step. Three.js 0.160 loads from jsDelivr and the fonts (Baloo 2, Caveat) from Google Fonts.

Controls: WASD or the arrow keys to walk, Shift to run, drag to look, Q/E to turn the camera, mouse wheel to zoom, Space for a selfie, M for the map, B for the album, O (or the Outfit button) to change outfit. On a phone, the left thumb is a joystick, dragging on the right side turns the camera, and a camera button appears near each celebrity.

## The online race

With the private link (`#k=<code>`), the title screen becomes a lobby for Anja, Nina and Laura. When everyone there is ready, they race to take all 14 selfies.

- **Fair starts:** the three streets join at both ends (Budapest to Los Angeles, and Rome round The Rocks to Sydney), so there is a choice of ways round. Each race picks one of three trios of stops whose shortest routes to all 14 selfies are within about 11 m of each other, and everyone gets a start of their own. See `TRIOS` in `js/race.js`; `node tools/routes.mjs` measures the routes.
- Everyone runs at full speed and selfies take 1.25 seconds. A selfie counts when you press the button.
- First to 14 wins. The others get two more minutes, then the results show. Racing alone is a time trial: it sets a best time but isn't a win, and it stops if somebody else turns up and taps ready.
- Losing signal or reloading keeps your place and selfies.
- Race selfies are not saved in Anja's album. Without the link, the game is her solo tour, as before.

Which sister gets which look is `look` in `js/players.js`. See every player side by side at `/tools/looks.html`.

## Tests

`npm test`. Run `npm run stamp` before every commit that goes live: it stamps a version on every module URL so phones don't run old cached code, and shows the version on the title screen.

## Files

| File | What's in it |
|---|---|
| `index.html` | Page, HUD, title screen, album, map, ending, all CSS |
| `js/stops.js` | **The content.** The 14 stops (street, city, landmark, celebrity, what they say, where they stand) and the ending message |
| `js/world.js` | Builds the city: grid cells, ground textures, roads, building rows by style, props, collision |
| `js/buildings.js` | The 13 local building styles: facades, shopfronts, roofs, trim |
| `js/landmarks.js` | Joins the landmark builders, one per stop |
| `js/landmark-row0.js`, `-row1.js`, `-row2.js` | The landmarks and their surroundings, by map row |
| `js/landmark-build.js` | Merges landmark shapes into a few meshes |
| `js/anja.js` | Anja's model, three outfits and selfie poses, based on family photos (the photos are not in this repo) |
| `js/players.js` | Who can race, their colours and looks, and celebrity lines written for them |
| `js/sisters.js` | Nina and Laura's models and outfits, based on family photos (not in this repo) |
| `js/race.js` | The race course, fair starts and the clock |
| `js/racemode.js` | Lobby, rivals, scores, countdown and results |
| `js/racenet.js`, `js/race-link.js`, `js/proto.js` | The connection to the race server, and the private link |
| `server/` | The race server (Cloudflare Worker). Has its own README |
| `js/figure.js` | The shared figure builder for celebrities: body, face, hair, clothes, poses |
| `js/celebs.js` | The 14 celebrities, one builder per stop `id` |
| `js/kit.js` | Toon materials, primitive helpers, canvas textures, water |
| `js/main.js` | Game loop, controls, camera, selfie framing and capture, save, HUD |

## How the city fits together

Each stop is a 60 m cell on a 5 by 3 grid, walked in a snake: Budapest to New York along the top row, back from Rome to Los Angeles, then Rio to Sydney. The rows also join at both ends: a side road from Budapest to Los Angeles, and another from Rome to The Rocks, a square with no celebrity that leads on to Sydney. `LINKS` in `js/stops.js` says what joins what. The other sides are lined with buildings, a railing (where a landmark sits beyond it) or nothing. Big landmarks sit outside the grid. They only show when you're at that stop or one it joins, so the pyramids never photobomb the Taj Mahal.

To swap a stop, edit its entry in `js/stops.js`, its landmark in `js/landmark-row*.js` and its celebrity in `js/celebs.js` (both keyed by `id`). `spot` is where the celebrity stands. `look` is the point the selfie camera frames; it widens its view until that point fits.

## Things to change before Christmas

- **Ending message:** `ENDING_MESSAGE` in `js/stops.js` is a placeholder for the family to rewrite.

## Save data

The album is saved in the browser's `localStorage` under `worldSnaps.v1` (the photos are JPEG data URLs, about 95 to 136 KB each). "Start over" in the album clears it.

## Testing helpers

`window.__snaps` in the browser console: `goto(i)` jumps to stop `i`, `snap()` takes a selfie when close enough, and `walkable(x, z)` checks collision.
