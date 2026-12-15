// `alta diagnose`: what went wrong on this machine, read from the server's error journal (runs-routes-checks.md, "The
// error journal"): every answer 500 and every failed run of an executor, one JSON line each, in
// `<save dir>/logs/errors.jsonl` (and errors.1.jsonl, the one before). Read only, no network, no server needed: it
// works when the server does not start. The journal holds no secret (the server filters every line before it writes
// it), so the output can be attached to a bug report as it is.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { altaHome } from "./repos";

type IO = { out: (s: string) => void; err: (s: string) => void };

/** One line of the journal, as the server writes it (server/lib/errors.mjs). */
export interface ErrorLine {
  at: string; kind: "http" | "run" | "process";
  method?: string; route?: string; status?: number; executor?: string; run?: string; state?: string;
  name: string; message: string; code?: string; stack?: string[];
}

/** The folder of the server's save (ALTA_SAVE_DIR, as the server reads it), and its error journal. */
export const saveDir = (env: Record<string, string | undefined> = process.env): string =>
  env.ALTA_SAVE_DIR ?? join(altaHome(), ".local", "share", "alta", "world");
export const errorsFile = (env: Record<string, string | undefined> = process.env): string => join(saveDir(env), "logs", "errors.jsonl");

const KINDS = new Set(["http", "run", "process"]);

/** The lines of the journal, oldest first (the file before, then the current one); a line that is not one is skipped. */
export function readErrors(file: string): { lines: ErrorLine[]; skipped: number } {
  const lines: ErrorLine[] = [];
  let skipped = 0;
  for (const f of [file.replace(/\.jsonl$/, ".1.jsonl"), file]) {
    if (!existsSync(f)) continue;
    for (const raw of readFileSync(f, "utf8").split("\n")) {
      if (!raw.trim()) continue;
      try {
        const l = JSON.parse(raw);
        if (l && typeof l.at === "string" && KINDS.has(l.kind) && typeof l.message === "string") lines.push(l);
        else skipped++;
      } catch { skipped++; }
    }
  }
  lines.sort((a, b) => a.at.localeCompare(b.at));
  return { lines, skipped };
}

/** Where an error happened, in a few words: the route and its status, or the executor and its run. */
export const whereOf = (l: ErrorLine): string =>
  l.kind === "http" ? `${l.method ?? ""} ${l.route ?? ""} → ${l.status ?? 500}`.trim()
  : l.kind === "run" ? `run of ${l.executor ?? "?"}${l.run ? ` (${l.run})` : ""}${l.state === "undo-failed" ? ", its undo" : ""}`
  : "the server stopped on an error nothing caught";

/** The first line of the stack that is not Node's own: where in Alta it broke. */
export const placeOf = (l: ErrorLine): string | undefined =>
  (l.stack ?? []).find(s => !/\(node:|^\s*at node:/.test(s)) ?? l.stack?.[0];

/** The report: totals over the last 24 hours and in all, then the last `last` errors, newest first. */
export function diagnoseLines(file: string, lines: ErrorLine[], o: { last: number; skipped?: number; now?: number }): string[] {
  const now = o.now ?? Date.now();
  const day = lines.filter(l => now - Date.parse(l.at) <= 24 * 3600 * 1000);
  const count = (xs: ErrorLine[], k: string) => xs.filter(l => l.kind === k).length;
  const out = [`error journal: ${file}`];
  if (!lines.length) {
    out.push(existsSync(file) ? "no error written." : "no error written yet (the journal starts with the first one).");
    return out;
  }
  out.push(`last 24 hours: ${day.length} (server answers 500: ${count(day, "http")}, failed runs: ${count(day, "run")}, server stops: ${count(day, "process")})`);
  out.push(`in all: ${lines.length}, from ${lines[0].at} to ${lines.at(-1)!.at}${o.skipped ? ` (${o.skipped} unreadable line${o.skipped > 1 ? "s" : ""} skipped)` : ""}`);
  const shown = lines.slice(-o.last).reverse();
  out.push("", `the last ${shown.length}, newest first:`);
  for (const l of shown) {
    out.push(`- ${l.at}  ${whereOf(l)}`);
    out.push(`    ${l.name !== "Error" && l.name !== "none" && l.name !== "string" ? `${l.name}: ` : ""}${l.message}${l.code ? ` [${l.code}]` : ""}`);
    const at = placeOf(l);
    if (at) out.push(`    ${at.trim()}`);
  }
  out.push("", "The journal holds no secret: this output can be attached to a bug report as it is (--json for the whole lines).");
  return out;
}

export function diagnose(o: { json?: boolean; last?: number }, io: IO, env: Record<string, string | undefined> = process.env): number {
  const file = errorsFile(env);
  let read: { lines: ErrorLine[]; skipped: number };
  try { read = readErrors(file); } catch (e) { io.err(`${file}: cannot be read (${(e as Error).message})`); return 1; }
  const last = o.last ?? 10;
  if (o.json) {
    io.out(JSON.stringify({ schema: "alta.diagnose/0.1", file, total: read.lines.length, skipped: read.skipped, errors: read.lines.slice(-last).reverse() }, null, 2));
    return 0;
  }
  io.out(diagnoseLines(file, read.lines, { last, skipped: read.skipped }).join("\n"));
  return 0;
}
