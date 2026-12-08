// all { of: [Check, …] }: every check of the list passes (alta.game §checks, alta-chart §12). Declared by an author, and
// what the game builds for the step of a chart's part (its first proof and those that name a need). Read only: each
// check runs as it would alone. Fails with the first entry that fails, its reason and its message; unverifiable when
// none fails but one cannot be read (that one, named the same way).

/** "of[1] model: <its message>": the entry, its type, then what it said. */
const named = (i, k, r) => `of[${i}] ${k?.type ?? "?"}: ${r?.detail ?? "no answer"}`;

export default async function all(k, env, via = "") {
  const of = Array.isArray(k?.of) ? k.of : [];
  if (!of.length) return { status: "unverifiable", detail: `all: a list of checks${via}` };
  const { runCheck } = await import("./index.mjs");
  const results = await Promise.all(of.map(c => (c?.type === "all" ? { status: "unverifiable", detail: "no all inside all" } : runCheck(c, env))));
  const i = results.findIndex(r => r?.status === "fail");
  if (i >= 0) return { status: "fail", detail: `${named(i, of[i], results[i])}${via}`, ...(results[i].reason ? { reason: results[i].reason } : {}) };
  const u = results.findIndex(r => r?.status !== "pass");
  if (u >= 0) return { status: "unverifiable", detail: `${named(u, of[u], results[u])}${via}`, ...(results[u]?.reason ? { reason: results[u].reason } : {}) };
  return { status: "pass", detail: `${results.map(r => r.detail).join("; ")}${via}` };
}
