import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "world-snaps-race",
		compatibilityDate: "2026-12-16",
		entrypoint,
		observability: { enabled: true, logs: { enabled: true } },
		env: {
			// The code in the private link. Set outside this repo: see README.md.
			RACE_CODE: bindings.secret(),
			// Change this and deploy to start again with no wins and no best times.
			RACE_NAME: bindings.text("family-1"),
		},
		exports: {
			Race: exports.durableObject({ storage: "sqlite" }),
		},
	},
});
