// The adapter hermes (docs/standards/alta-runtime-0.1.md §3): Hermes Agent by Nous Research, the second runtime. It
// answers through the same dispatcher as openclaw (server/runtimes/index.mjs), JSON in and JSON out.
//
//   verb              does                                                                 file
//   describe          the manifest                                                         runtime.json
//   detect            the version from the install stamp, the gateway from its state file  lib/install.mjs
//   runtime.install   Hermes' own installer (pinned, checked) as a job, then its gateway   lib/install.mjs
//   agent.render      a RenderInput → a Hermes profile (files, tools, model, skills, jobs) lib/agent.mjs
//   agent.remove      the profile's folder → the archive                                   lib/agent.mjs
//   locate            the profile's home (SOUL.md) and its working folder (the rest)       lib/agent.mjs
//   bind              mind (claude, codex, local), channel (telegram), browser             lib/ops.mjs
//   automation.set    cron resume, pause, run                                              lib/ops.mjs
//   repair            gateway restart (service.restart, runtime.recover), automation.rerun lib/ops.mjs
//                     runtime.link: Alta's plugin, put back                                lib/link.mjs
//   check             runtime, agent, skill, automation, channel, model                    lib/*.mjs
//   send              the text on hermes' standard input (`chat -Q --query-file -`)        here
//   events            what Alta's plugin wrote down                                        lib/link.mjs
//   limits.set        the caps the plugin holds between agents                             lib/link.mjs
//   skill.learned     the skills an agent wrote itself                                     lib/link.mjs
//   observe           profiles, jobs.json, skills/ and the owner labels: files only        lib/observe.mjs
//   runtime.update, config.set, read: { ok: false, error: "not yet" }
//
// What Hermes cannot do the way the interface asks, and what the adapter does instead: runtimes/hermes/README.md.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as A from "./lib/agent.mjs";
import * as O from "./lib/ops.mjs";
import { detect, gatewayState, make, runtimeCheck } from "./lib/install.mjs";
import * as L from "./lib/link.mjs";
import { observe } from "./lib/observe.mjs";
import { agentHome, hermesHome, hm, pflag, program, say } from "./lib/hm.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const manifest = JSON.parse(readFileSync(join(HERE, "runtime.json"), "utf8"));

const notYet = () => ({ ok: false, error: "not yet" });
/** A writing verb this adapter does not do yet: every mode answers, none writes. */
const later = what => ({
  validate: () => [],
  probe: () => null,
  plan: () => ({ summary: `${what}: not yet on Hermes`, title: say(`${what}: not yet on Hermes`, `${what} : pas encore sur Hermes`), command: "", writes: [],
    blocked: say("Hermes' adapter does not do this yet.", "L'adaptateur de Hermes ne fait pas encore ça.") }),
  apply: notYet, undo: notYet, check: notYet,
});

/** The fields a verb reads: its abstract input, or the step's arguments when the server sends a step. */
const fieldsOf = i => ({ ...(i?.step?.args ?? {}), ...Object.fromEntries(Object.entries(i ?? {}).filter(([k]) => k !== "step" && k !== "probe" && k !== "planIntegrity")) });
const probed = async (i, probe) => (Object.hasOwn(i ?? {}, "probe") ? i.probe : await probe(fieldsOf(i)));

const install = make(manifest, false);
const installVerb = {
  validate: i => install.validate(Object.fromEntries(Object.entries(fieldsOf(i)).filter(([k]) => k !== "version"))),
  probe: () => install.probe(),
  plan: async i => install.plan(fieldsOf(i), Object.hasOwn(i ?? {}, "probe") ? i.probe : await install.probe()),
  apply: (i, ctx) => install.run(fieldsOf(i), ctx),
  check: async () => install.verify(),
  undo: notYet,
};

const render = {
  validate: i => A.validate(fieldsOf(i)),
  probe: i => A.probe(fieldsOf(i), manifest),
  plan: async i => { const f = fieldsOf(i); const p = A.validate(f); return A.plan(f, p.length ? { error: p.join("; ") } : await probed(i, x => A.probe(x, manifest))); },
  apply: (i, ctx) => A.render(fieldsOf(i), manifest, ctx),
  undo: (i, ctx) => A.remove(fieldsOf(i), ctx),
  check: i => A.renderCheck(fieldsOf(i), manifest),
};

const remove = {
  validate: i => { const f = fieldsOf(i); return A.AGENT.test(String(f.agent ?? "")) && f.agent !== "main" ? [] : ["agent: a lowercase id, not main"]; },
  probe: i => ({ present: existsSync(agentHome(fieldsOf(i).agent)) }),
  plan: async i => A.removePlan(fieldsOf(i), (await probed(i, f => ({ present: existsSync(agentHome(f.agent)) }))).present),
  apply: (i, ctx) => A.remove(fieldsOf(i), ctx),
  check: i => ({ ok: A.agentCheck({ id: fieldsOf(i).agent }).status === "fail" }),
  undo: notYet,
};

const bind = {
  validate: i => O.bindValidate(fieldsOf(i), manifest),
  probe: () => null,
  plan: i => { const f = fieldsOf(i); const p = O.bindValidate(f, manifest); return p.length ? { summary: "bind", title: say("Connect", "Connecter"), command: "", writes: [], blocked: say(p.join("; "), p.join(" ; ")) } : O.bindPlan(f); },
  apply: (i, ctx) => { const f = fieldsOf(i); const p = O.bindValidate(f, manifest); return p.length ? { ok: false, error: p.join("; ") } : O.bindApply(f, ctx); },
  check: i => O.bindCheck(fieldsOf(i)),
  undo: notYet,
};

const automation = {
  validate: i => O.autoValidate(fieldsOf(i)),
  probe: i => O.autoProbe(fieldsOf(i)),
  plan: async i => O.autoPlan(fieldsOf(i), await probed(i, O.autoProbe)),
  apply: (i, ctx) => O.autoApply(fieldsOf(i), ctx),
  check: i => O.autoCheck(fieldsOf(i)),
  undo: (i, ctx) => { const f = fieldsOf(i); return f.state === "once" ? notYet() : O.autoApply({ ...f, state: f.state === "on" ? "off" : "on" }, ctx); },
};

const linking = i => fieldsOf(i).kind === "runtime.link";
const repair = {
  validate: i => O.repairValidate(fieldsOf(i), manifest),
  probe: i => (linking(i) ? L.repair.probe() : O.repairProbe(fieldsOf(i))),
  plan: async i => { const p = await probed(i, () => repair.probe(i)); return linking(i) ? L.repair.plan(p) : O.repairPlan(fieldsOf(i), p); },
  apply: (i, ctx) => { const f = fieldsOf(i); const p = O.repairValidate(f, manifest); return p.length ? { ok: false, error: p.join("; ") } : linking(i) ? L.repair.run(ctx) : O.repairApply(f, ctx); },
  check: i => (linking(i) ? { ok: L.linkState() === "linked" } : O.repairCheck(fieldsOf(i))),
  undo: notYet,
};

/**
 * send: one turn of an agent, the text on standard input (`hermes -p <agent> chat -Q --query-file -`), never in argv.
 * `session`: the title of the conversation the turn goes on with (`--continue <title> --create-if-missing`); absent, a new
 * one. It costs a model call. The answer is the agent's last words, cut to 8000 characters.
 */
const SESSION = /^[a-z0-9][a-z0-9:._-]{0,199}$/;
const sendArgs = f => [...pflag(f.agent), "chat", "-Q", ...(f.session ? ["--continue", f.session, "--create-if-missing"] : []), "--query-file", "-"];
const send = {
  validate: i => {
    const f = fieldsOf(i), p = [];
    if (typeof f.agent !== "string" || !A.AGENT.test(f.agent)) p.push("agent: an agent id");
    if (typeof f.text !== "string" || !f.text.trim()) p.push("text: the message");
    if (f.session !== undefined && (typeof f.session !== "string" || !SESSION.test(f.session))) p.push("session: a key in lower case");
    return p;
  },
  probe: () => null,
  plan: i => {
    const f = fieldsOf(i);
    return { summary: `Write to ${f.agent} on Hermes`, title: say(`Write to ${f.agent}`, `Écrire à ${f.agent}`),
      command: ["hermes", ...sendArgs(f)].join(" "), writes: ["one session of the agent"], spends: "model",
      undo: { how: "none", text: say("A message once sent stays in the agent's sessions.", "Un message envoyé reste dans les sessions de l'agent.") } };
  },
  /** @param {any} i @param {import("../lib/home.mjs").RunCtx} [ctx] */
  apply: async (i, { signal } = {}) => {
    const f = fieldsOf(i);
    const p = send.validate(i);
    if (p.length) return { ok: false, error: p.join("; ") };
    if (!existsSync(join(agentHome(f.agent), "config.yaml"))) return { ok: false, error: `the agent ${f.agent} is not on Hermes` };
    const timeout = Number.isFinite(f.timeoutMs) && f.timeoutMs > 0 ? Math.min(f.timeoutMs, 48 * 3600000) : 3 * 60000;
    const r = await hm(sendArgs(f), { stdin: f.text, signal, timeout });
    if (!r.ok) return { ok: false, error: (r.out.trim() || r.err.trim()).split("\n").pop()?.slice(0, 200) || "hermes did not answer" };
    return { ok: true, reply: r.out.trim().slice(0, 8000) };
  },
  check: () => ({ ok: true }),
  undo: notYet,
};

/** The read-only checks Hermes answers (§4); any other type is unverifiable, never pass. None runs a model. */
async function check(i) {
  const { via = "", ...k } = i ?? {};
  if (k.type === "runtime") {
    if (k.id !== undefined && k.id !== manifest.id) return { status: "unverifiable", detail: `runtime: ${String(k.id)} is not this runtime${via}` };
    return k.state === "linked" ? L.linkCheck(via) : runtimeCheck(k, manifest, via);
  }
  if (k.type === "agent") return A.agentCheck(k, via);
  if (k.type === "skill") return A.skillCheck(k, via);
  if (k.type === "automation") return A.automationCheck(k, via);
  if (k.type === "channel") return O.channelCheck(k, via);
  if (k.type === "model") return O.modelCheck(k, via);
  return { status: "unverifiable", detail: `the runtime ${manifest.id} does not answer the check ${String(k.type)}${via}` };
}

const verbs = {
  describe: () => manifest,
  detect: () => detect(manifest),
  "runtime.install": installVerb,
  "runtime.update": later("Update Hermes Agent"),
  "agent.render": render,
  "agent.remove": remove,
  locate: A.locate,
  bind,
  "automation.set": automation,
  repair,
  send,
  "config.set": later("Change a setting"),
  read: later("Read"),
  check,
  observe: () => observe(),
  events: L.events,
  "limits.set": L.setLimits,
  "skill.learned": L.learned,
};

/** In-process helpers the server reads beside the verbs (server/runtimes/index.mjs `helpers`). */
const helpers = {
  /** Cheap and read only: Hermes' checkout and its install stamp are on this machine. */
  installed: () => existsSync(join(hermesHome(), "hermes-agent", "install-stamp.json")),
  /** Where an agent's text files live: its working folder (SOUL.md sits in the profile's home, see `locate`). */
  workspace: agent => A.workOf(agent),
  app: null,
  program,
  gatewayState,
  toolsFor: tools => A.toolsFor(tools, manifest),
};

export default { manifest, verbs, helpers };
