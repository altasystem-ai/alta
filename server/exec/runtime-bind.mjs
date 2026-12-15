// Executor runtime.bind { kind, provider, primary? }: binds a provider into the runtime, through the bound runtime's verb
// `bind { kind, provider, primary }` (alta-runtime §3, §4). Today a mind (Claude, ChatGPT, Gemini, a model on this
// machine): the runtime can then think with it; with `primary` (a system chart only, RFC 0028 §4) it becomes the
// runtime's default model. The adapter opens its own login where it needs one (a Terminal window); the card, the
// argv and the texts are the adapter's. Capability `setup`, plan card, agreement. Proof: the `model` check, read only.
// A chart generates it for each mind need bound to such a provider (core/charts/bindings.ts, `bind-need-<id>`).

import { routed } from "../runtimes/route.mjs";

// `primary` (RFC 0028 §4): the runtime's default model becomes the provider's too; only a system chart's mind need
// passes it. Absent or false: the runtime can think with the provider, its default model unchanged.
export default routed("runtime.bind", "bind", a => ({ kind: a.kind, provider: a.provider, ...(a.primary === true ? { primary: true } : {}) }));
