// database { provider, feature?, name? }: the database a need of the kind `database` is bound to answers and lets Alta
// in (docs/standards/alta-chart-extensions-0.2.md §4a, RFC 0015).
//
//   database { provider: "postgres-own" }                      Alta's own Postgres answers, on the loopback only
//   database { provider: "postgres-existing" }                 the Postgres already on the machine lets Alta in
//   database { provider: …, feature: "vector" }                and the extension `vector` can be created there
//   database { provider: …, name: "gbrain" }                   and it holds that database
//   database { provider: …, answers: true }                    and only that: it answers, whatever it lets Alta do
//
// The Engine command `alta-database` answers (the program of the sign-in tool `postgres`, core/runs/signin.ts): it
// reads the address file, never a password aloud. `alta-database check <own|existing> [--feature F] [--name N]`:
// exit 0 it holds, else one line on standard output says which part does not: a word of REASONS, or `no-answer` when
// the Postgres does not answer at all. Alta runs its own (`postgres-own`): one that does not answer is down, it fails and its
// service is restarted. The owner's (`postgres-existing`) may be stopped on purpose, and whether the rest holds cannot be
// told then: unverifiable. Asked only whether it answers (`answers`), the reading is told as it is, for both: `fail`.
// Read only: one command, 10 s. The password is never read, printed or returned; of the command's output only a known
// word is kept.

import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { run } from "./run.mjs";

const Q = await core("steps/checks.ts");
const N = await core("charts/needs.ts");

/** What `alta-database check` may say when it fails, and the sentence of each. */
export const REASONS = {
  "other-provider": "the owner's database is another one",
  "no-access": "it does not let Alta in (a password is needed, or the one kept is refused)",
  "not-loopback": "it listens beyond this machine",
  "no-database": "the database is not there",
  "no-feature": "the extension is not available there",
};

export default async function database(k, env, via = "") {
  const row = N.provider(String(k.provider));
  if (!row || row.kind !== "database" || !Q.DATABASE_PROVIDERS.includes(row.id)) return { status: "unverifiable", detail: `database: provider ${Q.DATABASE_PROVIDERS.join(", ")}` };
  const p = bin("alta-database");
  if (!p.includes("/")) return { status: "fail", reason: "not-installed", detail: `the alta-database command is not installed, so the database cannot be read${via}` };
  const argv = ["check", row.word];
  if (k.feature !== undefined) { if (!Q.DATABASE_FEATURES.includes(k.feature)) return { status: "unverifiable", detail: `database: feature ${Q.DATABASE_FEATURES.join(", ")}` }; argv.push("--feature", String(k.feature)); }
  if (k.name !== undefined) { if (!Q.DATABASE_NAME.test(String(k.name))) return { status: "unverifiable", detail: "database: name is a database name" }; argv.push("--name", String(k.name)); }
  const r = await run(p, argv, 10000);
  const what = `${row.label.en}${k.name !== undefined ? `, database ${k.name}` : ""}${k.feature !== undefined ? `, with ${k.feature}` : ""}`;
  if (r.ok) return { status: "pass", detail: `${what}: it answers${via}` };
  const words = String(r.out ?? "").split("\n").map(l => l.trim());
  if (words.includes("no-answer")) return { status: row.id === "postgres-own" || k.answers === true ? "fail" : "unverifiable", detail: `${what}: Postgres does not answer${via}` };
  if (k.answers === true && words.some(l => l !== "other-provider" && Object.hasOwn(REASONS, l))) return { status: "pass", detail: `${what}: it answers${via}` };
  const word = words.find(l => Object.hasOwn(REASONS, l));
  return { status: "fail", detail: `${what}: ${word ? REASONS[word] : "it does not hold"}${via}` };
}
