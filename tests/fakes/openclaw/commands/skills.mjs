// Fake `openclaw skills …`:
//   skills list --json     the skills of FAKE_OPENCLAW_SKILLS (comma list), and those the tests installed. As the
//                          real one with several agents (the fake has five), it refuses without --agent.
//   skills install <ref>   a ClawHub skill (@owner/slug): its slug is kept in $ALTA_USER_HOME/.fake-openclaw-skills.json
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-skills.json") : null);
const installed = env => { const f = file(env); return f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : []; };

export default async ({ argv, env }) => {
  if (argv[0] === "list") {
    if (!argv.includes("--agent")) return { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message: "Multiple agents are configured, but the skills command has no explicit owner. Pass --agent <id>." } }) + "\n" };
    const names = [...new Set([...String(env.FAKE_OPENCLAW_SKILLS ?? "").split(",").filter(Boolean), ...installed(env)])];
    return { stdout: JSON.stringify({ skills: names.map(name => ({ name, enabled: true })) }) + "\n" };
  }
  if (argv[0] === "install") {
    const m = /^@[a-z0-9][a-z0-9-]*\/([a-z0-9][a-z0-9-]*)$/.exec(argv[1] ?? "");
    if (!m) return { code: 1, stderr: "fake openclaw: only ClawHub refs (@owner/slug) are faked\n" };
    const f = file(env);
    if (f) writeFileSync(f, JSON.stringify([...new Set([...installed(env), m[1]])]));
    return { stdout: `Installed ${m[1]}\n` };
  }
  return { code: 2, stderr: "only `skills list|install` is faked\n" };
};
