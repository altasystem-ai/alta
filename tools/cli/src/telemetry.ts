// `alta telemetry on|off|status` and the one question of the first interactive run (docs/oss/TELEMETRY.md).
// Off until the person answers. A run that is not interactive (no terminal, CI, DO_NOT_TRACK) never asks and stays
// off. The network code is core/telemetry/telemetry.ts; installs are counted by the machine's server, not here.

import { answered, doNotTrack, status, writeAnswer, type Env } from "../../../core/telemetry/telemetry";

type IO = { out: (s: string) => void; err: (s: string) => void };

export const QUESTION =
  "Help improve Alta: send anonymous usage counts (an install finished, a list of steps done in an app, a chart installed, with its locality)?\n" +
  "No chart names, paths, prompts or secrets, ever. Change it any time: alta telemetry on|off|status.\n" +
  "Send anonymous usage counts? [Y/n] ";

const SAID: Record<string, string> = {
  "sent": "on: anonymous usage counts are sent",
  "not-answered": "off: not answered yet (nothing is sent until you answer)",
  "off": "off: you said no",
  "do-not-track": "off: DO_NOT_TRACK is set (it wins over your answer)",
  "no-key": "on, but nothing is sent: no project key is configured in this build",
  "bad-host": "on, but nothing is sent: ALTA_TELEMETRY_HOST is not an https address",
};

export function telemetryCommand(sub: string | undefined, o: { json?: boolean }, io: IO, env: Env = process.env): number {
  if (sub === "on" || sub === "off") writeAnswer(sub === "on" ? "yes" : "no", env);
  else if (sub !== "status" && sub !== undefined) { io.err("usage: alta telemetry [on|off|status] [--json]"); return 2; }
  const s = status(env);
  if (o.json) io.out(JSON.stringify({ schema: "alta.telemetry-status/0.1", enabled: s.enabled, answer: s.answer ?? null, reason: s.reason, host: s.host, file: s.file }, null, 2));
  else io.out(`telemetry ${SAID[s.reason] ?? s.reason}\nsettings: ${s.file}`);
  return 0;
}

/** Whether this run may ask: a person at a terminal, no CI, no DO_NOT_TRACK, never answered. */
export function mayAsk(env: Env, tty: boolean): boolean {
  return tty && !env.CI && !doNotTrack(env) && !answered(env);
}

/** Reads one line: Enter or y/yes is yes, n/no is no; anything else (or the end of input) leaves it unanswered. */
export function parseAnswer(line: string | null): "yes" | "no" | null {
  if (line === null) return null;
  const a = line.trim().toLowerCase();
  if (a === "" || a === "y" || a === "yes") return "yes";
  if (a === "n" || a === "no") return "no";
  return null;
}

/** The question of the first interactive run. Unanswered (Ctrl-C, end of input, another word): nothing is sent. */
export async function askOnce(env: Env = process.env): Promise<void> {
  const tty = !!process.stdin.isTTY && !!process.stdout.isTTY;
  if (!mayAsk(env, tty)) return;
  const { createInterface } = await import("node:readline/promises");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let line: string | null = null;
  try { line = await rl.question(QUESTION); } catch { line = null; } finally { rl.close(); }
  const a = parseAnswer(line);
  if (!a) return;
  writeAnswer(a, env);
  process.stdout.write(a === "yes" ? "Thanks: telemetry on (alta telemetry off to stop).\n" : "Telemetry stays off.\n");
}
