// Fake `openclaw pairing …` (OpenClaw 2026.12.2, docs/cli/pairing.md): pending DM pairing requests by channel, first
// from FAKE_OPENCLAW_PAIRING ("telegram:ABCD2345,whatsapp:…", with the sender's id after a second ":" when a test needs it), then kept in $ALTA_USER_HOME/.fake-openclaw-pairing.json.
//   pairing list <channel> --json        { channel, requests: [{ id, code, createdAt, lastSeenAt }] }
//   pairing approve <channel> <code>     approves a pending code; an unmatched code exits 1 with its reason on stderr
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-pairing.json") : null);
function pending(env) {
  const f = file(env);
  if (f && existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  const s = {};
  for (const pair of String(env.FAKE_OPENCLAW_PAIRING ?? "").split(",").filter(Boolean)) {
    const [channel, code, id] = pair.split(":");
    (s[channel] ??= []).push({ id: id ?? `req-${code.toLowerCase()}`, code, createdAt: "2026-12-05T08:00:00Z", lastSeenAt: "2026-12-05T08:00:00Z" });
  }
  return s;
}
const save = (env, s) => { const f = file(env); if (f) writeFileSync(f, JSON.stringify(s)); };
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

export default async ({ argv, env }) => {
  const s = pending(env);
  const rest = argv.slice(1).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--channel") && !all[i - 1]?.startsWith("--account"));
  const channel = opt(argv, "--channel") ?? rest[0];
  if (argv[0] === "list") return { stdout: JSON.stringify({ channel, requests: s[channel] ?? [] }) + "\n" };
  if (argv[0] === "approve") {
    const code = opt(argv, "--channel") ? rest[0] : rest[1];
    const i = (s[channel] ?? []).findIndex(r => r.code === code);
    if (i < 0) return { code: 1, stderr: `No pending pairing request for that code on ${channel}.\n` };
    s[channel].splice(i, 1);
    save(env, s);
    return { stdout: `Approved ${channel} sender.\n` };
  }
  return { code: 2, stderr: "only `pairing list|approve` is faked\n" };
};
