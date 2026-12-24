# The race server

One small Cloudflare Worker (`world-snaps-race`) with one Durable Object, which holds the race. Free plan. It uses the `cf` CLI, not Wrangler. The rules are in `src/room.js`; how it plays is in `../README.md` under "The online race".

## On this Mac

Once: `npm install` in this folder, and make `server/.dev.vars` (not in git) holding `RACE_CODE=test-snaps`.

```
npm run dev
```

Serve the game from the folder above (`python3 -m http.server 8811`) and open http://localhost:8811/#k=test-snaps. Race against practice racers with `npm run bots` in the folder above. `npm test` there tests the rules; `npm run check` here checks types.

To try real phones on the same Wi-Fi, use `npm run lan` instead and open `http://<this Mac's address>:8811/#k=test-snaps` on each phone.

## Going live

1. `npm run deploy`. The address is `https://world-snaps-race.falmouth-cats-server.workers.dev`, which is `LIVE` in `../js/race-link.js`.
2. `npm run stamp` in the folder above, commit and push.

To set or change the code: `cf workers secrets update RACE_CODE --worker world-snaps-race --type secret_text`, and type a code of letters, numbers and dashes. Keep it out of the repo. The private link is `https://lambsubstitute.github.io/world-snaps/#k=<code>`. Changing the code stops the old link working.

Deploy the server before pushing the game when both change.

## Starting the wins and best times at zero

Change `RACE_NAME` in `cloudflare.config.ts` and deploy. Do this after testing, before giving out the link.
