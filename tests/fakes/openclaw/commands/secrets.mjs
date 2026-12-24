// Fake `openclaw secrets store …` (OpenClaw 2026.12.2, docs/cli/secrets.md). The fake keeps only the name, the kind and
// the size of an entry in $ALTA_USER_HOME/.fake-openclaw-secrets.json: never the value, so a test can search every file of
// its home for the secret and find it nowhere.
//   secrets store set <NAME> --kind secret --value-file -    the value on standard input (refused: --value for a secret)
//   secrets store list --json                                an array of names and kinds, never values (2026.12.19)
//   secrets store rm <NAME>... --yes
// FAKE_OPENCLAW_SECRETS_ECHO=1: a badly behaved program that prints what it read on its output (the executor must not
// let it through).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const file = env => (env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-secrets.json") : null);
const read = env => { const f = file(env); return f && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}; };
const save = (env, s) => { const f = file(env); if (f) writeFileSync(f, JSON.stringify(s)); };
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const NAME = /^[A-Z][A-Z0-9_]{0,127}$/;

export default async ({ argv, stdin, env }) => {
  if (argv[0] !== "store") return { code: 2, stderr: "only `secrets store` is faked\n" };
  const s = read(env);
  if (argv[1] === "list") return { stdout: JSON.stringify(Object.entries(s).map(([name, e]) => ({ name, kind: e.kind }))) + "\n" };
  if (argv[1] === "rm") {
    for (const n of argv.slice(2).filter(a => NAME.test(a))) delete s[n];
    save(env, s);
    return { stdout: "Removed\n" };
  }
  if (argv[1] !== "set" || !NAME.test(argv[2] ?? "")) return { code: 2, stderr: "fake openclaw: secrets store set <NAME>\n" };
  const kind = opt(argv, "--kind") ?? (/(_TOKEN|_KEY|_PASSWORD|_SECRET)$/.test(argv[2]) ? "secret" : "env");
  if (kind === "secret" && opt(argv, "--value") !== undefined) return { code: 2, stderr: "--value is refused for secret entries\n" };
  if (opt(argv, "--value-file") !== "-") return { code: 2, stderr: "fake openclaw: only --value-file - is faked\n" };
  if (!stdin.length) return { code: 2, stderr: "a secret entry may not be empty\n" };
  s[argv[2]] = { kind, bytes: Buffer.byteLength(stdin) };
  save(env, s);
  const echo = env.FAKE_OPENCLAW_SECRETS_ECHO === "1" ? `read: ${stdin}\n` : "";
  return { stdout: `${echo}Saved ${argv[2]}\n`, stderr: echo };
};
