// The owner's choice to let their main agent read their WhatsApp messages (exec/whatsapp-read.mjs makes it), and what the
// reading needs from the Gateway: Alta's plugin and OpenClaw's WhatsApp plugin loaded in one go. A plugin put in, or
// replaced, while the Gateway runs works for everything else, but it does not see the connection the other one holds
// (seen on a real OpenClaw 2026.12.19: each load has its own `runtimeContexts`). So the Gateway restarts:
//
//   before the QR code, when access is given      the phone sends its recent past once, to who listens then
//   when Alta's plugin is replaced                the reading and the groups would stop without a word
//   when a phone is linked and the plugin says it does not see the connection

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { runtimeHome } from "../../lib/home.mjs";
import { linkState, loadedAt } from "./link.mjs";
import { manifest } from "./manifest.mjs";
import { oc } from "./oc.mjs";

/** The file that holds the choice, and the folder of what is kept, under <OpenClaw's home>/alta/. */
export const CHOICE = "whatsapp-read.json", FOLDER = "whatsapp";
export const at = f => join(runtimeHome(manifest).home, "alta", f);

export function choice() {
  try { const x = JSON.parse(readFileSync(at(CHOICE), "utf8")); return { on: x.on === true, except: Array.isArray(x.except) ? x.except.map(String) : [] }; } catch { return { on: false, except: [] }; }
}
export function choose(v) {
  mkdirSync(at("."), { recursive: true, mode: 0o700 });
  const tmp = `${at(CHOICE)}.alta-tmp`;
  writeFileSync(tmp, JSON.stringify(v) + "\n", { mode: 0o600 });
  renameSync(tmp, at(CHOICE));
}

/** Where the adapter keeps the addresses of the agents' groups (exec/whatsapp-groups.mjs). */
export const GROUPS = "alta-whatsapp-groups.json";
/** Something of Alta's uses the connection itself: the messages read, or the agents' groups. */
export const uses = () => choice().on || existsSync(join(runtimeHome(manifest).home, GROUPS));

const READY_MS = 90000;
/** The load of Alta's plugin that a restart asked here brought: the plugins loaded with it see each other. */
let joined = null;
/** OpenClaw's WhatsApp plugin was put in since. */
export const apart = () => { joined = null; };

/**
 * Restarts the Gateway so that the plugins are loaded in one go, unless this one already did, and waits for it.
 * @param {{ signal?: AbortSignal, log?: (m: string) => void }} [ctx]
 */
export async function together({ signal, log } = {}) {
  if (joined !== null && linkState() === "linked" && loadedAt() === joined) return { ok: true };
  log?.("restarting OpenClaw, so that its WhatsApp connection can be read");
  // The command may answer before anything restarted (a Gateway that is no service): a new load is the proof.
  const before = loadedAt();
  const r = await oc(["gateway", "restart"], { signal, timeout: 120000 });
  if (r.aborted) return { ok: false, error: "cancelled" };
  if (r.ok) for (const until = Date.now() + READY_MS; Date.now() < until && !signal?.aborted;) {
    if (loadedAt() !== before && linkState() === "linked" && (await oc(["gateway", "status", "--require-rpc"], { signal, timeout: 20000, quiet: true })).ok) { joined = loadedAt(); log?.("OpenClaw restarted"); return { ok: true }; }
    await sleep(500, undefined, { signal }).catch(() => {});
  }
  return { ok: false, error: signal?.aborted ? "cancelled" : "OpenClaw did not restart: start it, then try again" };
}
