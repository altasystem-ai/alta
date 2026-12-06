// A module of the system map runs.

export default async function module(k, env, via) {
  const i = (env.map?.installs ?? []).find(x => x.module === k.id);
  if (!i) return { status: "fail", detail: `module ${k.id} not on the system map${via}` };
  return i.state === "running" ? { status: "pass", detail: `module ${k.id} running${via}` } : { status: "fail", detail: `module ${k.id} is ${i.state}${via}` };
}
