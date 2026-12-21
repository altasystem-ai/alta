// A module of the system map runs. When it does not, the detail says why, as the map has it: its check's answer
// ("exit 1", "timeout") and when the map measured it, or what it still misses.

const why = i => {
  const ck = i.check && typeof i.check === "object" ? i.check : null;
  const parts = [];
  if (ck && ck.check && ck.check !== "ok") parts.push(`its check: ${ck.check}${typeof ck.detail === "string" && ck.detail ? ` (${ck.detail.slice(0, 80)})` : ""}`);
  const missing = (Array.isArray(i.missing) ? i.missing : []).filter(x => x && x.ok === false).map(x => `${x.kind} ${x.name}`).slice(0, 5);
  if (missing.length) parts.push(`missing: ${missing.join(", ")}`);
  if (ck && typeof ck.measured_at === "string") parts.push(`measured ${ck.measured_at}`);
  return parts.length ? `: ${parts.join("; ")}` : "";
};

export default async function module(k, env, via) {
  const i = (env.map?.installs ?? []).find(x => x.module === k.id);
  if (!i) return { status: "fail", detail: `module ${k.id} not on the system map${via}` };
  return i.state === "running" ? { status: "pass", detail: `module ${k.id} running${via}` } : { status: "fail", detail: `module ${k.id} is ${i.state}${via}${why(i)}` };
}
