// @altasystem/sdk/node: what needs Node's file system. Reads a folder into files and packs it (see pack.ts).
import { closeSync, lstatSync, openSync, readdirSync, readFileSync, readSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, sep } from "node:path";
import { env } from "node:process";
import { CHART_SCHEMA, fromShort, readChartJson, shortFolderOf } from "../../../core/charts/short";
import { withPlugins } from "../../../core/plugins/expand";
import { pluginsIn } from "../../../core/plugins/files";
import { HEAD_BYTES, runs } from "../../../core/plugins/plugin";
import { excluded, pack, treeDigest, type PackFile, type Packed } from "./pack";

/** What a path is, its links followed; undefined when they lead nowhere, or to themselves. */
export const statOf = (p: string) => { try { return statSync(p); } catch { return undefined; } };
/** Entering the folder `p` from those already open: the folders open then, or undefined when `p` is a link to one of
 *  them, a loop that is not followed. */
export const enter = (p: string, open: readonly string[] = []): string[] | undefined => { const at = realpathSync(p); return open.includes(at) ? undefined : [...open, at]; };

/** Every file under `dir`, with posix paths relative to it, without what `pack` leaves out. */
export function readTree(dir: string): PackFile[] {
  const out: PackFile[] = [];
  const walk = (d: string, open: readonly string[]) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const rel = relative(dir, p).split(sep).join("/");
      if (excluded(rel)) continue;
      const st = statOf(p);
      if (!st) continue;
      if (st.isDirectory()) { const inside = enter(p, open); if (inside) walk(p, inside); }
      else if (st.isFile()) out.push({ path: rel, bytes: new Uint8Array(readFileSync(p)) });
    }
  };
  walk(dir, enter(dir)!);
  return out;
}

const TEXT_EXT = /\.(md|json|txt|toml|ya?ml|sh|py|js|mjs|ts)$/i;
/** The first bytes of a file. */
function headOf(path: string): Uint8Array {
  const fd = openSync(path, "r");
  try { const b = new Uint8Array(HEAD_BYTES); return b.subarray(0, readSync(fd, b, 0, HEAD_BYTES, 0)); } finally { closeSync(fd); }
}

/**
 * The files of a chart folder as `checkChart` takes them (core/charts/chart.ts): size, the text of text files, and
 * whether a link leaves the folder. The chart itself is never run.
 */
export function readChartFolder(dir: string): Record<string, { size: number; text?: string; escapes?: boolean; runs?: boolean }> {
  const out: Record<string, { size: number; text?: string; escapes?: boolean; runs?: boolean }> = {};
  const root = realpathSync(dir);
  const walk = (d: string, open: readonly string[]) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const rel = relative(dir, p).split(sep).join("/");
      if (excluded(rel)) continue;
      const ls = lstatSync(p, { throwIfNoEntry: false });
      if (!ls) continue;
      let escapes = false;
      if (ls.isSymbolicLink()) {
        let target = "";
        try { target = realpathSync(p); } catch { escapes = true; }
        if (target && !(target === root || target.startsWith(root + sep))) escapes = true;
      }
      const st = statOf(p);
      if (!st) { out[rel] = { size: 0, escapes: true }; continue; }
      if (st.isDirectory()) { const inside = escapes ? undefined : enter(p, open); if (inside) walk(p, inside); else out[rel] = { size: 0, escapes }; }
      else if (st.isFile()) out[rel] = { size: st.size, ...(TEXT_EXT.test(name) && st.size <= 1024 * 1024 ? { text: readFileSync(p, "utf8") } : {}), ...(escapes ? { escapes } : {}), ...(rel.startsWith("plugins/") && !escapes && runs(rel, headOf(p)) ? { runs: true } : {}) };
    }
  };
  walk(dir, [root]);
  return out;
}

/** A chart with what its plugins bring (alta-chart §10b), from the files of its folder or its archive. */
export function chartWithPlugins<T>(chart: T, files: PackFile[]): T {
  const text = (b: Uint8Array) => (b.length <= 1024 * 1024 && !b.includes(0) ? { text: new TextDecoder().decode(b) } : {});
  const c = (chart as { schema?: unknown })?.schema === CHART_SCHEMA ? (fromShort(chart as Record<string, unknown>, shortFolderOf(Object.fromEntries(files.map(f => [f.path, text(f.bytes)])))) as T) : chart;
  return withPlugins(c, pluginsIn(Object.fromEntries(files.filter(f => f.path.startsWith("plugins/")).map(f => [f.path, { size: f.bytes.length, ...text(f.bytes), ...(runs(f.path, f.bytes.subarray(0, HEAD_BYTES)) ? { runs: true } : {}) }]))));
}
/** The chart of a folder, with what its plugins bring; undefined when its chart.json cannot be read. */
export function readChart(dir: string): Record<string, unknown> | undefined {
  let c;
  try { c = JSON.parse(readFileSync(join(dir, "chart.json"), "utf8")); } catch { return undefined; }
  c = readChartJson(c, () => shortFolderOf(readChartFolder(dir)));
  return c ? (c.plugins ? chartWithPlugins(c, readTree(dir)) : c) : undefined;
}

/** The digest (alta.tree/1) of each plugin folder of a chart (`plugins/<name>/`), by name. */
export function pluginDigests(dir: string): Record<string, string> {
  const at = join(dir, "plugins");
  if (!statSync(at, { throwIfNoEntry: false })?.isDirectory()) return {};
  return Object.fromEntries(readdirSync(at).filter((n: string) => statSync(join(at, n), { throwIfNoEntry: false })?.isDirectory()).map((n: string) => [n, treeDigest(readTree(join(at, n)))]));
}

/** Packs a folder: deterministic archive, its sha256 and the tree digest (alta.tree/1). */
export function packDir(dir: string): Packed {
  return pack(readTree(dir));
}

// ---- say an event from a program of a chart (alta-event-0.1 §6). The program talks to the server
// of the owner's machine, which checks the event (the chart declares it, with these facts), keeps it in the journal
// and gives it to the flows engine. Nothing of Inngest is needed here: no key, no client.
//
//   import { emit } from "@altasystem/sdk/node";
//   await emit("draft.ready", { draft: "fire-safety", words: 612 }, { chart: "studio" });
//
// Where the server is: `ALTA_SERVER` and `ALTA_TOKEN` when the environment gives them, else the server this machine
// runs now, found in ~/.local/share/alta/server.json (a file only this user reads). The token goes in a header to that
// loopback address only, never in the URL, and is never returned or written.

export type EventFact = string | number | boolean;
export interface SaidEvent { schema: "alta.event/0.1"; id: string; name: string; at: string; source: string; space?: string; data: Record<string, EventFact> }
export interface EmitOptions {
  /** The chart that declares the event: `emit("draft.ready", …, { chart: "studio" })` says `chart.studio.draft.ready`. */
  chart?: string;
  /** Give one when the same fact may be said twice (a retry): it then counts once. */
  id?: string;
  /** Who says it; by default the chart's id. */
  source?: string;
  /**
   * The space it happened in (RFC 0020 §7): a space id; by default `ALTA_SPACE` of the environment (a script step of a
   * run of a space gets it), else none (the machine scope).
   */
  space?: string;
  /** For tests: another fetch, another home. */
  fetch?: typeof fetch;
  home?: string;
}
export type EmitResult =
  | { ok: true; event: SaidEvent; sent: boolean | null }
  | { ok: false; error: string; problems?: string[]; status?: number };

const LOOPBACK = /^http:\/\/127\.0\.0\.1:\d{1,5}$/;

function machineServer(home: string): { url: string; token: string } | string {
  const token = env.ALTA_TOKEN, url = env.ALTA_SERVER;
  if (token && url) {
    try { const u = new URL(url); if (u.protocol === "http:" || u.protocol === "https:") return { url: u.origin, token }; } catch { /* below */ }
    return "ALTA_SERVER is not an http or https address";
  }
  try {
    const j = JSON.parse(readFileSync(join(home, ".local/share/alta/server.json"), "utf8")) as { schema?: unknown; url?: unknown; token?: unknown };
    if (j.schema === "alta.server/0.1" && typeof j.url === "string" && LOOPBACK.test(j.url) && typeof j.token === "string" && j.token) return { url: j.url, token: j.token };
  } catch { /* below */ }
  return "no server of this machine is running: open the app that runs it, or set ALTA_SERVER and ALTA_TOKEN";
}

/**
 * Says an event on the owner's machine. Never throws: `{ ok: false, error }` says why nothing was said (no server, a
 * name the chart does not declare, a fact it does not list), so that the work that tells of itself is never stopped.
 * Facts are short values (an id, a count, a path): never the words of a message, the content of a file or a secret.
 */
export async function emit(name: string, data: Record<string, EventFact> = {}, opts: EmitOptions = {}): Promise<EmitResult> {
  const full = opts.chart && !name.startsWith("chart.") ? `chart.${opts.chart}.${name}` : name;
  const server = machineServer(opts.home ?? env.ALTA_USER_HOME ?? homedir());
  if (typeof server === "string") return { ok: false, error: server };
  const source = opts.source ?? opts.chart;
  const space = opts.space ?? (env.ALTA_SPACE || undefined);
  try {
    const r = await (opts.fetch ?? fetch)(`${server.url}/api/events`, {
      method: "POST",
      headers: { "X-Alta-Token": server.token, Origin: server.url, "Content-Type": "application/json" },
      body: JSON.stringify({ name: full, data, ...(opts.id ? { id: opts.id } : {}), ...(source ? { source } : {}), ...(space ? { space } : {}) }),
    });
    let body: { event?: SaidEvent; sent?: boolean | null; error?: string; problems?: string[] } = {};
    try { body = await r.json() as typeof body; } catch { /* no body */ }
    if (r.status === 201 && body.event) return { ok: true, event: body.event, sent: body.sent ?? null };
    return { ok: false, error: body.error ?? `the server answered ${r.status}`, status: r.status, ...(body.problems ? { problems: body.problems } : {}) };
  } catch (e) {
    return { ok: false, error: `the server of this machine does not answer: ${(e as Error).message}` };
  }
}
