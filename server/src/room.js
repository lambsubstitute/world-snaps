// The race: who is here, who is ready, who has which selfie, and who won.
// The server's side of the rules, with no networking or storage in it, so tests
// play it in Node. Time is passed in (ms). Nothing runs between messages: tick()
// catches up, so the server can sleep when nobody is playing.
import { PLAYERS } from "../../js/players.js";
import { STOPS } from "../../js/stops.js";
import { CELEB_AT, COUNTDOWN_MS, SNAP_R, TOTAL, pickStarts, startAt } from "../../js/race.js";

export const RULES = {
	silentMs: 25000, // no word for this long: the phone has gone
	graceMs: 180000, // keep a lost player's place this long
	allGoneMs: 45000, // call it off when nobody still running has been heard from for this long
	afterFirstMs: 120000, // the others get this long to finish once somebody has won
	longestMs: 900000, // no race lasts longer than this
	slack: 6, // extra metres allowed for network delay
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nobody = () => ({
	status: "out", key: "", ready: false, racing: false, start: 0, shots: [], time: null,
	x: 0, z: 0, h: 0, seen: 0, lostAt: 0,
});

/** @param {{ saved?: any, now?: number, rand?: () => number, rules?: object }} [options] */
export function makeRoom({ saved = null, now = 0, rand = Math.random, rules = {} } = {}) {
	const R = { ...RULES, ...rules };
	// phase: lobby (no race yet), race, done (results on show; ready again to go again)
	const S = saved || {
		phase: "lobby", go: 0, races: 0, pair: -1, winner: -1, lastTick: now,
		people: PLAYERS.map(nobody), wins: PLAYERS.map(() => 0), best: PLAYERS.map(() => null),
	};
	const { people } = S;
	let dirty = !saved, changed = false;
	const touch = () => { dirty = changed = true; };
	const racers = () => people.filter((p) => p.racing);

	function setStatus(who, status, t) {
		const p = people[who];
		if (p.status === status) return;
		p.status = status;
		if (status !== "in") p.ready = false;
		if (status === "lost") p.lostAt = t;
		if (status === "out") p.key = "";
		touch();
	}

	// ---------- the race ----------
	function begin(t) {
		const going = people.map((p, i) => (p.status === "in" ? i : -1)).filter((i) => i >= 0);
		const { pair, starts } = pickStarts(going.length, S.pair, rand);
		people.forEach((p) => Object.assign(p, { ready: false, racing: false, shots: [], time: null }));
		going.forEach((who, n) => {
			const p = people[who];
			Object.assign(p, { racing: true, start: starts[n] }, startAt(starts[n], who));
		});
		Object.assign(S, { phase: "race", go: t + COUNTDOWN_MS, pair, winner: -1, races: S.races + 1 });
		touch();
	}
	// Everybody here has to be ready. Somebody whose signal has gone doesn't hold it up.
	function maybeBegin(t) {
		const here = people.filter((p) => p.status === "in");
		if (S.phase !== "race" && here.length && here.every((p) => p.ready)) begin(t);
	}
	function maybeEnd(t) {
		if (S.phase !== "race") return;
		const all = racers(), times = all.filter((p) => p.time !== null).map((p) => p.time);
		const first = times.length ? Math.min(...times) : null;
		const over = all.every((p) => p.time !== null || p.status === "out" || (p.status === "lost" && t - p.lostAt > R.allGoneMs))
			|| (first !== null && t > S.go + first + R.afterFirstMs) || t > S.go + R.longestMs;
		if (!over) return;
		S.phase = first === null ? "lobby" : "done";
		touch();
	}
	/** Somebody got a selfie. The first to reach every stop wins. */
	function snap(who, id, x, z, t) {
		const p = people[who], n = STOPS.findIndex((s) => s.id === id);
		if (S.phase !== "race" || !p?.racing || p.time !== null || n < 0 || t < S.go || p.shots.includes(id)) return false;
		if (!Number.isFinite(x) || !Number.isFinite(z) || dist({ x, z }, CELEB_AT[n]) > SNAP_R + R.slack) return false;
		p.shots.push(id);
		if (p.shots.length === TOTAL) {
			p.time = t - S.go;
			if (S.best[who] === null || p.time < S.best[who]) S.best[who] = p.time;
			if (S.winner < 0) {
				S.winner = who;
				if (racers().length > 1) S.wins[who]++; // beating nobody isn't a win
			}
		}
		touch();
		maybeEnd(t);
		return true;
	}

	// ---------- coming and going ----------
	/** Can this device play this character? 'taken' means someone else is, right now. */
	function join(who, key, t, force = false) {
		const p = people[who];
		if (!p) return { ok: false };
		tick(t);
		if (p.status === "in" && p.key !== key && !force) return { ok: false, taken: true };
		p.key = key;
		p.seen = t;
		setStatus(who, "in", t);
		return { ok: true };
	}
	function lost(who, t) {
		if (people[who]?.status !== "in") return;
		setStatus(who, "lost", t);
		maybeBegin(t);
	}
	function leave(who, t) {
		if (!people[who]) return;
		setStatus(who, "out", t);
		maybeEnd(t);
		maybeBegin(t);
	}
	function ready(who, on, t) {
		const p = people[who];
		if (p?.status !== "in" || p.ready === on) return;
		if (S.phase === "race") {
			// somebody practising alone gives way when another player wants a race
			if (!on || p.racing || racers().length > 1) return;
			S.phase = "lobby";
		}
		p.ready = on;
		touch();
		maybeBegin(t);
	}
	function move(who, x, z, h, t) {
		const p = people[who];
		if (p?.status !== "in") return false;
		p.seen = t;
		if (![x, z, h].every(Number.isFinite) || Math.abs(x) > 600 || Math.abs(z) > 600) return false;
		if (S.phase === "race" && t < S.go) return false; // still on the start line
		Object.assign(p, { x, z, h });
		return true;
	}
	function tick(t) {
		S.lastTick = t;
		people.forEach((p, i) => {
			if (p.status === "in" && t - p.seen > R.silentMs) {
				lost(i, t);
				p.lostAt = p.seen; // gone since we last heard, not since we noticed
			}
			if (p.status === "lost" && t - p.lostAt > R.graceMs) leave(i, t);
		});
		maybeEnd(t);
	}

	return {
		R, people, tick, join, lost, leave, ready, move, snap,
		get phase() { return S.phase; },
		/** What everybody sees. Device keys stay here. */
		view: () => ({
			phase: S.phase, go: S.go, race: S.races, winner: S.winner, wins: S.wins, best: S.best,
			people: people.map((p) => ({ s: p.status, ready: p.ready, racing: p.racing, start: p.start, shots: p.shots, time: p.time, x: p.x, z: p.z, h: p.h })),
		}),
		/** True once after anything people need to be told about. */
		news() { const c = changed; changed = false; return c; },
		/** The state to store, or null if nothing has changed since last time. */
		toSave() { if (!dirty) return null; dirty = false; return S; },
		/** After a sleep or a restart: who still has a line open? */
		woke(connected, t) {
			people.forEach((p, i) => { if (p.status === "in") { if (connected.has(i)) p.seen = t; else lost(i, t); } });
		},
	};
}
