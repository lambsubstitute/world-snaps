// Turns messages from phones into moves in the race, and tells everyone what
// happened. A conn is { data, send(text), keep() }; data must survive the server
// sleeping, so call keep() after changing it.
import { PROTO } from "../../js/proto.js";

export function makeHub(room, conns, clock = Date.now) {
	const send = (c, m) => { try { c.send(JSON.stringify(m)); } catch { /* it has gone */ } };
	const set = (c, data) => { c.data = { ...c.data, ...data }; c.keep?.(); };

	function flush() {
		if (!room.news()) return;
		const m = { t: "state", now: clock(), ...room.view() };
		for (const c of conns()) if (c.data.hi) send(c, m);
	}

	function message(c, text) {
		if (typeof text !== "string" || text.length > 400) return;
		let m;
		try { m = JSON.parse(text); } catch { return; }
		if (!m || typeof m !== "object") return;
		const now = clock();
		if (m.t === "hi") {
			if (m.v !== PROTO) { send(c, { t: "old" }); return; }
			room.tick(now);
			flush();
			set(c, { hi: true, who: -1, key: String(m.key || "").slice(0, 40) });
			send(c, { t: "hi", now, ...room.view() });
			return;
		}
		if (!c.data.hi) return;
		const who = c.data.who;
		if (m.t === "join") {
			const want = m.who;
			if (!Number.isInteger(want) || !room.people[want]) return;
			if (who >= 0 && who !== want) { room.leave(who, now); set(c, { who: -1 }); }
			const r = room.join(want, c.data.key, now, m.force === true);
			if (!r.ok) { flush(); send(c, { t: "taken", who: want }); return; }
			for (const o of conns()) if (o !== c && o.data.who === want) { set(o, { who: -1 }); send(o, { t: "kicked" }); }
			set(c, { who: want });
			flush();
			send(c, { t: "in", who: want, now: clock(), ...room.view() });
			return;
		}
		// c is the phone's own clock, sent back so it can work out the delay
		if (m.t === "b") send(c, { t: "b", now, c: m.c });
		if (who < 0) { room.tick(now); flush(); return; }
		if (m.t === "leave") { set(c, { who: -1 }); room.leave(who, now); flush(); return; }
		if (m.t === "away") { room.lost(who, now); flush(); return; }
		// dropped off for a bit, but the line held: carry on
		if (room.people[who].status !== "in") room.join(who, c.data.key, now);
		room.people[who].seen = now;
		if (m.t === "ready") room.ready(who, m.on === true, now);
		else if (m.t === "snap") room.snap(who, m.id, m.x, m.z, now);
		else if (m.t === "p" && room.move(who, m.x, m.z, m.h, now)) {
			const msg = { t: "p", i: who, x: m.x, z: m.z, h: m.h };
			for (const o of conns()) if (o !== c && o.data.who >= 0) send(o, msg);
		}
		room.tick(now);
		flush();
	}

	function close(c) {
		const who = c.data.who;
		set(c, { who: -1, hi: false });
		if (who >= 0) { room.lost(who, clock()); flush(); }
	}
	return { message, close, flush };
}
