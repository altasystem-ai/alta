// Every API route of the server, in one closed, declarative table (PLAN-V2 §3.2, §3.3): one file per area, with the
// paths it serves and the capability it needs. The whole table is declared now; a lot only adds its file. A file not
// on disk answers 404 "not in this version". Nothing downloaded can add to this list.
//
// A route file exports `default` as a list of routes, or as `(ctx) => list`; a route is
// { method, path, prefix?, cap?, handler(req, res, url, params) }. A route's `cap` defaults to its area's.

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { send } from "../http.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

/** The table: file, the paths it owns (for the 404 when absent), the capability of its routes, the lot that owns it. */
export const TABLE = [
  { file: "world.mjs", paths: ["/api/world"], lot: "P0" },
  { file: "game.mjs", paths: ["/api/game"], lot: "P0" },
  { file: "save.mjs", paths: ["/api/save", "/api/save/changes"], lot: "P0" },
  { file: "ask.mjs", paths: ["/api/ask"], cap: "ask", lot: "P0" },
  { file: "runs.mjs", paths: ["/api/runs/"], lot: "P0" },               // capability: the executor's, checked by the engine
  { file: "missions.mjs", paths: ["/api/missions"], cap: "ask", lot: "M" },
  { file: "tasks.mjs", paths: ["/api/tasks"], lot: "Q2" },
  { file: "store.mjs", paths: ["/api/store"], lot: "S1" },
  { file: "license.mjs", paths: ["/api/store/license"], cap: "pay", lot: "S3" },
  { file: "universes.mjs", paths: ["/api/universes"], lot: "W" },
  { file: "forge.mjs", paths: ["/api/forge"], cap: "forge", lot: "W" },
  { file: "setup.mjs", paths: ["/api/setup"], lot: "D1" },
  { file: "host.mjs", paths: ["/api/host", "/api/host/events", "/api/host/plans", "/api/host/checkout"], lot: "H1" },
  { file: "media.mjs", paths: ["/api/media"], lot: "C" },
  { file: "capture.mjs", paths: ["/api/capture"], lot: "V" },
  { file: "charts.mjs", paths: ["/api/charts"], lot: "C" },           // Agent Charts: install writes a release record only
  { file: "repairs.mjs", paths: ["/api/repairs"], lot: "C" },          // the owner's standing grants; the guard runs them with --allow-repair
  { file: "market.mjs", paths: ["/api/market"], lot: "C" },            // the repositories added: cached indexes, pulled charts; read only
  { file: "telemetry.mjs", paths: ["/api/telemetry"], lot: "D10" },     // the owner's telemetry answer: off until answered
  { file: "system.mjs", paths: ["/api/system"], lot: "C" },            // this machine's alta.system/1 document; read only
  { file: "flows.mjs", paths: ["/api/flows"], lot: "C" },              // flows and their runs; actions need --allow-flows (cap per route)
  { file: "events.mjs", paths: ["/api/events"], lot: "C" },            // the machine's events: read, and say one a chart declares
  { file: "spaces.mjs", paths: ["/api/spaces"], lot: "C" },            // the spaces of the machine (RFC 0020): make, rename, remove
  { file: "decisions.mjs", paths: ["/api/decisions", "/api/agreements"], lot: "C" },  // the owner's queue of decisions and standing agreements
  { file: "alerts.mjs", paths: ["/api/alerts"], lot: "C" },            // the owner's alert modes, and why each message alerted or not (rfcs/0095)
  { file: "skills.mjs", paths: ["/api/skills"], lot: "C" },            // the skills made on this machine (alta-skill-0.1); read only
  { file: "agents.mjs", paths: ["/api/agents"], lot: "C" },            // an agent made by talking (alta-agent-draft-0.1): its draft, what it may name, its creation
  { file: "apps.mjs", paths: ["/api/apps"], lot: "C" },                // the apps for Alta OS of this server (rfcs/0017); read only
  { file: "backup.mjs", paths: ["/api/backup"], lot: "C" },            // the backup of this Mac: its disk, its age, its night; read only
  { file: "restart.mjs", paths: ["/api/restart"], lot: "C" },          // what the Mac does by itself after a power cut: read; the app opened at login
  { file: "update.mjs", paths: ["/api/update"], lot: "C" },            // the Mac app's own updates: off outside the built app
  { file: "knowledge.mjs", paths: ["/api/spaces/"], lot: "C" },       // what a space knows: its profile and documents (rfcs/0021)
  { file: "threads.mjs", paths: ["/api/threads"], lot: "C" },
  { file: "activity.mjs", paths: ["/api/activity"], lot: "C" },        // what the agents of a space did on a day, and the cap of their messages (rfcs/0034)          // threads between agents of a space (rfcs/0023): read, stop, pause
  { file: "sessions.mjs", paths: ["/api/sessions"], lot: "C" },        // the sessions of the machine's agents (alta-runtime §3.5): read, start, follow, answer; words to an agent need --allow-ask (cap per route)
  { file: "dashboards.mjs", paths: ["/api/dashboards"], lot: "C" },    // the dashboards the agents of a space made (alta-dashboard-0.1): read only
  { file: "automations.mjs", paths: ["/api/automations"], lot: "C" },  // what the agents do on their own, and when (alta-runtime §3.6): read, make, change, run, remove; words to an agent need --allow-ask (cap per route)
  { file: "devices.mjs", paths: ["/api/devices"], lot: "C" },          // the paired devices (alta-devices-0.1): read, open a pairing, withdraw one
  { file: "memory.mjs", paths: ["/api/memory"], lot: "C" },          // the memory a chart keeps for its owner (alta-memory-0.2): read only
];

async function load(entry, ctx) {
  const path = join(HERE, entry.file);
  if (!existsSync(path)) return null;
  const mod = (await import(pathToFileURL(path).href)).default;
  const list = typeof mod === "function" ? await mod(ctx) : mod;
  return (list ?? []).map(r => ({ cap: entry.cap, ...r }));
}

/** The routes of this build, in table order; absent areas answer 404 "not in this version". */
export async function buildRoutes(ctx = {}) {
  const out = [];
  const absent = [];
  for (const entry of TABLE) {
    const list = await load(entry, ctx);
    if (list) out.push(...list);
    else absent.push(entry);
  }
  // Quest runs that write to the runtime go through /api/runs (plan, agreement, run); the old path stays refused.
  out.push({ method: "POST", path: "/api/quests/", prefix: true, handler: async (req, res) => send(res, 403, { error: "writes are turned off in this build" }) });
  for (const entry of absent) for (const p of entry.paths) for (const method of ["GET", "POST"])
    out.push({ method, path: p, prefix: true, handler: async (req, res) => send(res, 404, { error: "not in this version", area: entry.file.replace(/\.mjs$/, "") }) });
  return out;
}

export const routes = await buildRoutes();
