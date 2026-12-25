// A channel that does not run, as OpenClaw 2026.12.20 says it: $ALTA_USER_HOME/.fake-openclaw-stopped.json holds, per
// channel, the fields of `channels status --json` that differ ({ whatsapp: { running: false, terminalDisconnect: true,
// healthState: "stopped" } }). `gateway call channels.start --params {"channel","accountId"} --json` starts it again
// ({ started: true, outcome: { status: "handed-off" } }) and forgets them; a channel with `stays: true` stops again.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = env => join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-openclaw-stopped.json");
const read = env => { try { return JSON.parse(readFileSync(file(env), "utf8")); } catch { return {}; } };

export const stopped = (env, id) => { const { stays: _s, ...fields } = read(env)[id] ?? {}; return fields; };

export function channelStart({ argv, env }) {
  const i = argv.indexOf("--params");
  let p;
  try { p = JSON.parse(argv[i + 1]); } catch { return { code: 1, stderr: "Error: --params must be valid JSON\n" }; }
  if (i < 0 || !p.channel || !p.accountId) return { code: 1, stderr: "Error: invalid channels.start params\n" };
  const s = read(env);
  if (s[p.channel] && !s[p.channel].stays) { delete s[p.channel]; writeFileSync(file(env), JSON.stringify(s)); }
  return { stdout: JSON.stringify({ channel: p.channel, accountId: p.accountId, started: true, outcome: { status: "handed-off" } }) + "\n" };
}
