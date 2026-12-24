// The race server for World Snaps: one Durable Object holds the race.
// See server/README.md for running and deploying it.
import { DurableObject, env, exports } from "cloudflare:workers";
import { makeHub } from "./hub.js";
import { makeRoom } from "./room.js";

const PROTOCOL = "worldsnaps";

interface ConnData {
	who: number;
	hi?: boolean;
	key?: string;
}
interface Conn {
	data: ConnData;
	send(text: string): void;
	keep(): void;
}

function upgraded(client: WebSocket): Response {
	return new Response(null, {
		status: 101,
		webSocket: client,
		headers: { "Sec-WebSocket-Protocol": PROTOCOL },
	});
}

export default {
	async fetch(request): Promise<Response> {
		if (request.headers.get("Upgrade") !== "websocket")
			return new Response("The World Snaps race server.\n");
		// The family code comes as the second WebSocket sub-protocol, which keeps it out of URLs and logs.
		const [proto, code] = (request.headers.get("Sec-WebSocket-Protocol") ?? "")
			.split(",")
			.map((s) => s.trim());
		if (proto !== PROTOCOL || !env.RACE_CODE || code !== env.RACE_CODE) {
			const pair = new WebSocketPair();
			pair[1].accept();
			pair[1].close(4003, "wrong code");
			return upgraded(pair[0]);
		}
		return exports.Race.getByName(env.RACE_NAME).fetch(request);
	},
} satisfies ExportedHandler;

export class Race extends DurableObject {
	conns = new Map<WebSocket, Conn>();
	room!: ReturnType<typeof makeRoom>;
	hub!: ReturnType<typeof makeHub>;

	constructor(ctx: DurableObjectState, environment: typeof env) {
		super(ctx, environment);
		void ctx.blockConcurrencyWhile(async () => {
			const now = Date.now();
			this.room = makeRoom({ saved: await ctx.storage.get("race"), now });
			for (const ws of ctx.getWebSockets()) this.conn(ws);
			this.hub = makeHub(this.room, () => this.conns.values());
			const here = [...this.conns.values()].map((c) => c.data.who).filter((w) => w >= 0);
			this.room.woke(new Set(here), now);
			this.hub.flush();
			this.save();
		});
	}
	/** Who a socket belongs to is stored on the socket, so it survives the server sleeping. */
	conn(ws: WebSocket): Conn {
		let c = this.conns.get(ws);
		if (!c) {
			const made: Conn = {
				data: (ws.deserializeAttachment() as ConnData | null) ?? { who: -1 },
				send: (text) => ws.send(text),
				keep: () => {
					try {
						ws.serializeAttachment(made.data);
					} catch {
						/* closed */
					}
				},
			};
			c = made;
			this.conns.set(ws, c);
		}
		return c;
	}
	save(): void {
		const state = this.room.toSave();
		if (state) void this.ctx.storage.put("race", state);
	}

	fetch(): Response {
		const pair = new WebSocketPair();
		this.ctx.acceptWebSocket(pair[1]);
		this.conn(pair[1]);
		return upgraded(pair[0]);
	}
	webSocketMessage(ws: WebSocket, text: string | ArrayBuffer): void {
		this.hub.message(this.conn(ws), text);
		this.save();
	}
	webSocketClose(ws: WebSocket): void {
		this.gone(ws);
		try {
			ws.close();
		} catch {
			/* already closed */
		}
	}
	webSocketError(ws: WebSocket): void {
		this.gone(ws);
	}
	gone(ws: WebSocket): void {
		const c = this.conn(ws);
		this.conns.delete(ws);
		this.hub.close(c);
		this.save();
	}
}
