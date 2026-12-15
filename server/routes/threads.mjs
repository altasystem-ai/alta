// The threads between agents of a space, for the owner (RFC 0023 §9, alta-thread-0.1 §8): read, stop one, pause a
// space. Behind the server's token and its Host and Origin checks, like every route. The state is the engine's
// (server/threads/); a page lists and shows it, and computes nothing. Reading, stopping and pausing need no
// capability: they never send a word to an agent (moving a thread needs `ask`, held by the relay).
//
//   GET  /api/threads?space=<id>&state=waiting|closed&n=1…200   { threads, counts: { waiting, today, stopped, paused } }
//   GET  /api/threads/<id>                                      { thread, turns: [{ n, by, at, text }] }
//   POST /api/threads/<id>/stop                                 { thread }: closed as `stopped`
//   POST /api/threads/pause { space, paused }                   { space, paused }
//
// In demo (`--demo`), the reads answer from content/demo/threads.demo.json (the threads of the example space `bakery`)
// and stopping or pausing answers 403: a demo moves, stops and pauses nothing.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { ROOT } from "../lib/paths.mjs";
import { threads } from "../threads/index.mjs";

export const DEMO_THREADS = join(ROOT, "content/demo/threads.demo.json");

/**
 * The demo's relay: the threads of content/demo/threads.demo.json, listed and counted as the engine lists them
 * (`today` and `stopped` against the day the demo is read), never moved. Stopping or pausing is refused (403).
 */
export function demoRelay(file = DEMO_THREADS, now = () => new Date()) {
  const read = () => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return { threads: [], turns: {} }; } };
  const refuse = () => { throw Object.assign(new Error("turned off"), { status: 403 }); };
  return {
    demo: true,
    /** @param {{ space?: string, state?: string, n?: number }} [q] */
    list({ space = "default", state, n = 50 } = {}) {
      const all = (read().threads ?? []).filter(t => t.space === space);
      const today = now().toISOString().slice(0, 10);
      const counts = {
        waiting: all.filter(t => t.state === "waiting").length,
        today: all.filter(t => t.opened.startsWith(today)).length,
        stopped: all.filter(t => t.result?.state === "stopped" && t.closed?.startsWith(today)).length,
        paused: false,
      };
      return { threads: all.filter(t => !state || t.state === state).slice(0, n), counts };
    },
    get(id) {
      const d = read();
      const thread = (d.threads ?? []).find(t => t.id === id);
      return thread ? { thread, turns: d.turns?.[id] ?? [] } : null;
    },
    stop: refuse,
    pause: refuse,
  };
}

const SPACE = /^[a-z][a-z0-9-]{1,31}$/;
const ID = /^th-[a-z0-9]{12}$/;

export function threadRoutes(relay = threads) {
  return [
    { method: "GET", path: "/api/threads", handler: (req, res, url) => {
      const space = url.searchParams.get("space") ?? "default";
      const state = url.searchParams.get("state") ?? undefined;
      const n = url.searchParams.has("n") ? Number(url.searchParams.get("n")) : 50;
      if (!SPACE.test(space) || (state !== undefined && state !== "waiting" && state !== "closed") || !Number.isInteger(n) || n < 1 || n > 200) return send(res, 400, { error: "bad request" });
      return send(res, 200, relay.list({ space, state, n }));
    } },
    { method: "POST", path: "/api/threads/pause", handler: async (req, res) => {
      const b = await readBody(req, 4 * 1024);
      if (!SPACE.test(String(b?.space ?? "")) || typeof b?.paused !== "boolean") return send(res, 400, { error: "bad request" });
      if (relay.demo) return send(res, 403, { error: "turned off", demo: true });
      return send(res, 200, relay.pause(b.space, b.paused));
    } },
    { method: "GET", path: "/api/threads/:id", handler: (req, res, url, p) => {
      const got = ID.test(p.id) ? relay.get(p.id) : null;
      return got ? send(res, 200, got) : send(res, 404, { error: "unknown thread" });
    } },
    { method: "POST", path: "/api/threads/:id/stop", handler: async (req, res, url, p) => {
      if (!ID.test(p.id)) return send(res, 404, { error: "unknown thread" });
      try { return send(res, 200, { thread: await relay.stop(p.id) }); } catch (e) { return send(res, e.status ?? 500, { error: e.status ? e.message : "server error" }); }
    } },
  ];
}

export default threadRoutes(DEMO ? demoRelay() : threads);
