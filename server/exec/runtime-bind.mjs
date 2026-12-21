// Executor runtime.bind { kind, provider, primary? }: binds a provider into the runtime, through the bound runtime's verb
// `bind { kind, provider, primary }` (alta-runtime §3, §4).
//
// - A mind (Claude, ChatGPT, Gemini, a model on this machine): the runtime can then think with it; with `primary` (a
//   system chart only, RFC 0028 §4) it becomes the runtime's default model. The adapter opens its own login where it
//   needs one (a Terminal window). Proof: the `model` check.
// - A channel, always with `primary` (a system chart's channel need, RFC 0041): the runtime sends the messages no
//   conversation asked for (automations, alerts) to the person paired on that channel. Alta kept that person's address
//   at the pairing (lib/paired.mjs) and adds it to the step's arguments (`to`) for the adapter; with none kept, the
//   adapter refuses and says to pair first. Proof: the `channel { id, state: "default" }` check.
//
// The card, the argv and the texts are the adapter's. Capability `setup`, plan card, agreement. A chart generates it for
// each mind need bound to such a provider, and for a system chart's channel need (core/charts/bindings.ts, `bind-need-<id>`).

import { routed } from "../runtimes/route.mjs";
import { whoOn } from "../lib/paired.mjs";

/** The step's arguments with who is paired on the channel, as Alta kept it (never the step's own `to`). */
export function resolved(a) {
  if (a?.kind !== "channel") return a;
  const { to: _given, ...rest } = a;
  const to = whoOn(a.provider);
  return to ? { ...rest, to } : rest;
}

const r = routed("runtime.bind", "bind", a => ({ kind: a.kind, provider: a.provider, ...(a.primary === true ? { primary: true } : {}), ...(a.kind === "channel" && a.to ? { args: { to: a.to } } : {}) }));
export default {
  ...r,
  validate: a => r.validate(resolved(a)),
  probe: (a, env) => r.probe(resolved(a), env),
  plan: (a, probe, env) => r.plan(resolved(a), probe, env),
  run: (a, ctx) => r.run(resolved(a), ctx),
  verify: a => r.verify(resolved(a)),
};
