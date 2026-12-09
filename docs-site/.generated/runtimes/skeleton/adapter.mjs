// The adapter my-runtime (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3), a skeleton of `alta runtime new`.
// describe and detect answer; every other verb answers "not yet" until it is written. A writing verb has three modes:
// plan (reads the live state, returns the plan card, writes nothing), apply (after the owner's yes), check (proofs).
// Inputs and outputs are JSON. Nothing is deleted (it moves to the archive), no secret in any answer.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const manifest = JSON.parse(readFileSync(new URL("./runtime.json", import.meta.url), "utf8"));
// Where the runtime keeps its state (§2.3): the manifest's home, ~/ expanded. ctx.profile, when the owner chose one and
// the manifest has a profile block, selects a named second install.
const home = (ctx = {}) => {
  const p = ctx.profile && manifest.profile ? manifest.profile.home.split("{profile}").join(ctx.profile) : manifest.home;
  return p.startsWith("~/") ? join(process.env.ALTA_USER_HOME ?? homedir(), p.slice(2)) : p;
};
const notYet = async () => ({ ok: false, error: "not yet" });
const writing = () => ({ plan: notYet, apply: notYet, check: notYet });

const verbs = {
  describe: () => manifest,
  // Read only: the runtime's version and whether it answers. Never a model call, never the network.
  detect: async () => ({ present: false, detail: "not yet: detect does not read the runtime yet" }),
  "runtime.install": writing(),
  "runtime.update": writing(),
  "agent.render": writing(),
  "agent.remove": writing(),
  // Read only, answered at once (no promise): where the runtime keeps its state and, for an agent, where its folders
  // and chart files are, absolute.
  locate: (i, ctx = {}) => ({ runtime: { home: home(ctx), ...(ctx.profile ? { profile: ctx.profile } : {}) }, ...(i?.agent ? { home: "", work: "", files: [] } : {}) }),
  bind: writing(),
  "automation.set": writing(),
  // A check this adapter does not answer is unverifiable, never pass.
  check: async () => ({ status: "unverifiable", detail: "not yet" }),
  repair: writing(),
  send: notYet,
};

export default { manifest, verbs };
