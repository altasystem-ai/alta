// all { of: [Check, …] }: every check of the list passes. The step the game generates for a chart's part whose proofs
// name a need (core/charts/quests.ts): its first proof and those (alta-chart §11). Read only: each
// check runs as it would alone. Fails as soon as one fails (its own detail); unverifiable when none fails but one cannot
// be read; never declared by an author (the server's table answers it for the generated steps).

export default async function all(k, env, via = "") {
  const of = Array.isArray(k?.of) ? k.of : [];
  if (of.length < 2) return { status: "unverifiable", detail: "all: a list of checks" };
  const { runCheck } = await import("./index.mjs");
  const results = await Promise.all(of.map(c => (c?.type === "all" ? { status: "unverifiable", detail: "all: not inside all" } : runCheck(c, env))));
  const failed = results.find(r => r?.status === "fail");
  if (failed) return { status: "fail", detail: `${failed.detail}${via}` };
  const unread = results.find(r => r?.status !== "pass");
  if (unread) return { status: "unverifiable", detail: `${unread?.detail ?? "a proof could not be read"}${via}` };
  return { status: "pass", detail: `${results.map(r => r.detail).join("; ")}${via}` };
}
