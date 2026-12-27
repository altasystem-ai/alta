// The adapter openclaw (docs/standards/alta-runtime-0.1.md §2.2, §3): its verbs (and `observe`, §3.2), called in the server's process
// through the dispatcher (server/runtimes/index.mjs), with JSON in and JSON out.
//
// Each writing verb is executor-shaped underneath: the files of exec/ are the executors OpenClaw has always had (their
// cards, texts, argv, undo and archive unchanged), and a verb picks the one its input asks for:
//
//   verb              step (input.step.do)                       file
//   runtime.install   runtime.install                            exec/runtime-install.mjs
//   runtime.update    runtime.update                             exec/runtime-install.mjs
//   agent.render      agent.create                               exec/agent-chart.mjs
//                     skill.install (skills only, agent main)    exec/skill-install.mjs
//                     skill.give (skills only, a folder each)    exec/skill-give.mjs
//                     agent.render-main (agent main, name)       exec/main-name.mjs
//   agent.remove      agent.archive                              exec/agent-chart.mjs
//   automation.set    automation.enable | .disable | .run        exec/automation-toggle.mjs, exec/automation-run.mjs
//   bind              channel.connect | channel.pair-approve     exec/channel-connect.mjs, exec/channel-pair.mjs
//                     channel.group (args.group: a space's group) exec/channel-group.mjs
//                     channel.topics (args.topics: the owner's group, a topic per agent) exec/channel-topics.mjs, and on
//                       WhatsApp (a community, a group per agent) exec/whatsapp-groups.mjs
//                     channel.rooms (args.rooms: one per agent)  exec/channel-rooms.mjs, exec/slack-rooms.mjs
//                     channel.read (args.read: the owner's messages, for the main agent) exec/whatsapp-read.mjs
//                     runtime.bind (kind "mind")                 exec/mind-bind.mjs
//                     runtime.bind (kind "channel", primary)     exec/channel-default.mjs (RFC 0041)
//                     transcription.connect                      exec/transcription-connect.mjs (kind "transcription")
//                     browser.signin (agent-chrome, args.site)   exec/browser-signin.mjs (kind "browser", RFC 0038)
//   repair            runtime.recover                            exec/recover.mjs
//                     runtime.link                               exec/link.mjs (the plugin of ../plugin, §3.7)
//                     runtime.rollback                           exec/rollback.mjs (the last version that worked, §3.9)
//                     runtime.settings                           exec/settings.mjs (the last settings that worked, §3.9)
//                     channel.reconnect                          exec/channel-reconnect.mjs (a channel that gave up, §3.9)
//   runtime.keep      {}                                         lib/restore-point.mjs (§3.9: a copy of its data while it works)
//   events            { after? }                                 lib/link.mjs (what the plugin wrote down, read only)
//   limits.set        { limits }                                 lib/link.mjs (the caps the plugin holds)
//   alerts, alerts.set  { after? }, { plan }                     lib/link.mjs (what left without a sound; the owner's modes)
//   alerts.ask, alerts.places  a message for a person; { owner } lib/link.mjs (its answers as buttons; where one can be asked)
//   skill.learned     { agent, skill } | {}                      lib/skills.mjs (§3.8: read only)
//   skill.find, skill.read   { words }, { ref }                  lib/hub.mjs (§3.10: read only)
//   send              agent.message                              exec/agent-message.mjs
//   config.set        runtime.config-set (a `settings` path)     exec/config-set.mjs
//   mcp.set           mcp.add | mcp.remove (an MCP server)       exec/mcp-set.mjs
//   read              runtime.read                               exec/read.mjs
//   account.set       account.add | .order | .remove              exec/account-set.mjs (RFC 0039 §4)
//   accounts          {}                                         lib/accounts.mjs (read only)
//   locate            { agent }                                  exec/agent-chart.mjs (one folder: home = work)
//   check             { type, … }                                checks/*.mjs
//   observe           {}                                         lib/owners.mjs (read only)
//   phones            {}                                         lib/phones.mjs (read only, §3.3)
//   phone.see         { node }                                   lib/phones.mjs (read only)
//   phone.act         { node, snapshotId, action }               lib/phones.mjs (one act on the phone, under a lease)
//   session.list      { cursor? }                                lib/sessions.mjs (§3.5: ACP over `openclaw acp`, read only)
//   session.new       { agent, cwd }                             lib/sessions.mjs (a session held open)
//   session.load      { session, cwd }                           lib/sessions.mjs (a session held open, its history as updates)
//   session.prompt    { session, text }                          lib/sessions.mjs (one turn; the text on standard input)
//   session.mode      { session, mode }                          lib/sessions.mjs
//   session.cancel    { session }                                lib/sessions.mjs
//   session.close     { session }                                lib/sessions.mjs
//   automation.list   {}                                         lib/automations.mjs (§3.6: read only)
//   automation.runs   { key, n? }                                lib/automations.mjs (read only)
//   automation.write  { key?, agent, title, when, text, deliver?, owner? }   lib/automations.mjs (no chart's, or `owner`'s own)
//   automation.remove { key, owner? }                            lib/automations.mjs (no chart's, or `owner`'s own)
//
// The owner label (alta-runtime §3.2): the `owner` { chart, revision } the server gives in agent.render (the agent, its
// automations, the skills it installs) and automation.set is kept by the adapter once the step went well, in its own
// file in OpenClaw's home (lib/owners.mjs, runtimes/openclaw/README.md), and returned by `observe`. agent.remove and the
// undo of agent.create take the agent's label away.
//
// `config.set` and `read` are the bind-free helpers of §4. A verb called without `step` reads its abstract fields
// (§3) and picks the same file. agent.create gets agent.render's RenderInput itself (the server resolved the chart);
// the others get their step's arguments, as before. Modes: validate, probe, plan, apply, undo, check (server/runtimes/index.mjs).

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import agentChart, { agentFolder, cronArgs, locate, workspace } from "./exec/agent-chart.mjs";
import { judge } from "./lib/judge.mjs";
import agentMessage from "./exec/agent-message.mjs";
import automationRun from "./exec/automation-run.mjs";
import toggle from "./exec/automation-toggle.mjs";
import channelConnect, { checkToken } from "./exec/channel-connect.mjs";
import channelGroup from "./exec/channel-group.mjs";
import channelTopics from "./exec/channel-topics.mjs";
import discordRooms from "./exec/channel-rooms.mjs";
import slackRooms from "./exec/slack-rooms.mjs";
import whatsappGroups from "./exec/whatsapp-groups.mjs";
import whatsappRead from "./exec/whatsapp-read.mjs";
import channelPair from "./exec/channel-pair.mjs";
import channelDefault from "./exec/channel-default.mjs";
import configSet from "./exec/config-set.mjs";
import link from "./exec/link.mjs";
import mainName from "./exec/main-name.mjs";
import mcpSet, { remove as mcpRemove } from "./exec/mcp-set.mjs";
import mindBind from "./exec/mind-bind.mjs";
import read from "./exec/read.mjs";
import recover from "./exec/recover.mjs";
import rollback from "./exec/rollback.mjs";
import settings from "./exec/settings.mjs";
import channelReconnect from "./exec/channel-reconnect.mjs";
import { detect, make as makeInstall, runtimeCheck } from "./exec/runtime-install.mjs";
import skillInstall from "./exec/skill-install.mjs";
import skillGive from "./exec/skill-give.mjs";
import transcriptionConnect from "./exec/transcription-connect.mjs";
import browserSignin from "./exec/browser-signin.mjs";
import { accountAdd, accountOrder, accountRemove } from "./exec/account-set.mjs";
import { accounts as readAccounts } from "./lib/accounts.mjs";
import agentCheck from "./checks/agent.mjs";
import channelCheck, { forget as forgetChannels } from "./checks/channel.mjs";
import configCheck from "./checks/config.mjs";
import identityCheck, { identityName } from "./checks/identity.mjs";
import mcpCheck from "./checks/mcp.mjs";
import modelCheck, { forget as forgetModels, lastModel, LOCAL_PROVIDERS, verdict } from "./checks/model.mjs";
import permissionCheck, { forget as forgetNodes, KEYS, macNode } from "./checks/permission.mjs";
import skillCheck, { forget as forgetSkills, skillLister } from "./checks/skill.mjs";
import transcriptionCheck from "./checks/transcription.mjs";
import browserCheck from "./checks/browser.mjs";
import * as identityMd from "./lib/identity-md.mjs";
import { controlUi, program } from "./lib/oc.mjs";
import { manifest } from "./lib/manifest.mjs";
import { transcriber } from "./lib/transcribe.mjs";
import { labelsFile, observe, ownerOf, label, unlabel } from "./lib/owners.mjs";
import * as phones from "./lib/phones.mjs";
import * as sessions from "./lib/sessions.mjs";
import { learned } from "./lib/skills.mjs";
import * as hub from "./lib/hub.mjs";
import { keep } from "./lib/restore-point.mjs";
import { events, linkState, askPerson, places, quietSent, setLimits, setPlan } from "./lib/link.mjs";
import * as automations from "./lib/automations.mjs";

export { manifest };

const install = makeInstall(manifest, false);
const update = makeInstall(manifest, true);

/**
 * runtime.bind: a mind (exec/mind-bind.mjs), or a channel as OpenClaw's default destination (exec/channel-default.mjs,
 * RFC 0041), by the arguments' `kind`. Each method is the picked module's; one it does not have answers as before.
 */
const runtimeBind = {
  id: "runtime.bind",
  validate: a => (a?.kind === "channel" ? channelDefault : mindBind).validate(a),
  probe: a => (a?.kind === "channel" ? channelDefault.probe(a) : mindBind.probe()),
  plan: (a, probe) => (a?.kind === "channel" ? channelDefault : mindBind).plan(a, probe),
  run: (a, ctx) => (a?.kind === "channel" ? channelDefault : mindBind).run(a, ctx),
  verify: a => (a?.kind === "channel" ? channelDefault.verify(a) : { ok: false, error: "no proof here" }),
};

/** channel.topics: a place per agent, as the channel has them. */
const placePerAgent = { id: "channel.topics", ...Object.fromEntries(["validate", "probe", "plan", "run", "verify", "undo"].map(m => [m, (a, ...more) => (a?.channel === "whatsapp" ? whatsappGroups : channelTopics)[m](a, ...more)])) };
/** The executor a step names, among those of this adapter. */
/** The channels of each service: one executor, a file per service. */
const roomsOf = a => (a?.channel === "slack" ? slackRooms : discordRooms);
const channelRooms = {
  id: "channel.rooms",
  validate: a => roomsOf(a).validate(a), probe: a => roomsOf(a).probe(a), plan: (a, probe) => roomsOf(a).plan(a, probe),
  run: (a, ctx) => roomsOf(a).run(a, ctx), verify: a => roomsOf(a).verify(a), undo: (a, ctx) => roomsOf(a).undo(a, ctx),
};
const EXECUTORS = {
  "runtime.install": install, "runtime.update": update,
  "agent.create": agentChart.byId["agent.create"], "agent.archive": agentChart.byId["agent.archive"],
  "skill.install": skillInstall, "skill.give": skillGive, "agent.render-main": mainName,
  "automation.enable": toggle.byId["automation.enable"], "automation.disable": toggle.byId["automation.disable"], "automation.run": automationRun,
  "channel.connect": channelConnect, "channel.pair-approve": channelPair, "channel.group": channelGroup, "channel.topics": placePerAgent, "channel.rooms": channelRooms, "channel.read": whatsappRead,
  // A mind, or (RFC 0041) the channel OpenClaw sends its automatic messages to.
  "runtime.bind": runtimeBind,
  "runtime.recover": recover, "runtime.link": link, "runtime.rollback": rollback, "runtime.settings": settings, "channel.reconnect": channelReconnect, "agent.message": agentMessage,
  "runtime.config-set": configSet, "runtime.read": read, "transcription.connect": transcriptionConnect, "browser.signin": browserSignin,
  "mcp.add": mcpSet, "mcp.remove": mcpRemove,
  "account.add": accountAdd, "account.order": accountOrder, "account.remove": accountRemove,
};

/** JSON with its object keys sorted, at every depth: one text for one value. */
const canonical = v => (Array.isArray(v) ? `[${v.map(canonical).join(",")}]`
  : v && typeof v === "object" ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`
    : JSON.stringify(v));
/** sha256 of the plan card and the probed state it was drawn from (alta-runtime §3, `planIntegrity`). */
export const planIntegrity = (card, probe) => createHash("sha256").update(canonical({ card, probe: probe ?? null })).digest("hex");

const fail = msg => { throw Object.assign(new Error(msg), { code: "RuntimeLacksVerb" }); };

/** The executors that take the verb's whole input (agent.render's RenderInput, mcp.set's McpInput), not only the step's arguments. */
const WHOLE = new Set(["agent.create", "skill.give", "mcp.add", "mcp.remove"]);
/** The executors that get the verb's `args` (who is paired, the agents' names: what the server adds), not the step's own. */
const BOUND = new Set(["channel.group", "channel.topics", "channel.read"]);
/** The fields of an input that are the dispatcher's envelope, not the verb's own. */
const ENVELOPE = ["step", "probe", "planIntegrity", "result", "kept"];

/**
 * A step of an instance of a space carries `space`, and a channel step of a space's group `talk` (RFC 0020 §5, §8): the
 * server's words for where the step acts, never an argument of OpenClaw's. What they mean for OpenClaw comes in the
 * verb's own input (RenderInput.agent and McpInput.name are runtime names, the bind of a group has `args.group`); the
 * executor gets the step's arguments without them, and agent.archive the runtime name `<space>--<agent>`. A channel step
 * of a group connects or pairs the one bot every group shares; the group itself is routed by channel.group.
 */
const SPACE = /^[a-z][a-z0-9-]{1,31}$/, TALK = /^[a-z][a-z0-9-]{0,31}$/;
const SPACED = new Set(["agent.create", "agent.archive", "skill.install", "mcp.add", "mcp.remove", "channel.connect", "channel.pair-approve", "browser.signin"]);
function spaced(id, args, i) {
  if (!SPACED.has(id) || !args || typeof args !== "object" || !("space" in args || "talk" in args || (id === "agent.archive" && (args.main === true || args.host !== undefined)))) return { picked: args, problems: [] };
  const { space, talk, ...picked } = args;
  const problems = [];
  if (space !== undefined && (typeof space !== "string" || !SPACE.test(space) || space.includes("--") || space.endsWith("-"))) problems.push("space: a space id");
  if (talk !== undefined) {
    if (!id.startsWith("channel.")) problems.push("unknown argument talk");
    else if (typeof talk !== "string" || !TALK.test(talk)) problems.push("talk: a channel group id of the space");
    else if (space === undefined) problems.push("talk: given with space");
  }
  if (id === "agent.archive" && picked.host !== undefined) {
    // A plugin installed alone (alta-plugin-0.1 §8): its work is taken back from the agent that has it.
    picked.agent = picked.host;
    if (typeof i.agent === "string" && i.agent !== picked.host) problems.push(`agent: ${i.agent} is not the agent that has it`);
  } else if (id === "agent.archive" && picked.main === true) {
    // The agent is the main agent (RFC 0032): its work is taken back from `main`, in whatever space.
    picked.agent = "main";
    if (typeof i.agent === "string" && i.agent !== "main") problems.push(`agent: ${i.agent} is not the main agent`);
  } else if (id === "agent.archive" && typeof picked.agent === "string" && typeof space === "string" && space !== "default") {
    picked.agent = `${space}--${picked.agent}`;
    if (typeof i.agent === "string" && i.agent !== picked.agent) problems.push(`agent: ${i.agent} is not the agent of ${space}`);
  }
  return { picked, problems };
}

/** RemoveInput.archive (alta-runtime §3): { dir (absolute), shown }, or null when the input has none well formed. */
function archiveOf(i) {
  const a = i?.archive;
  return a && typeof a.dir === "string" && isAbsolute(a.dir) && resolve(a.dir) === a.dir && typeof a.shown === "string" && a.shown.length <= 300 ? { dir: a.dir, shown: a.shown } : null;
}

/**
 * The owner labels a step writes once it went well (lib/owners.mjs): [kind, name][] for the verb's input and the
 * executor's arguments. agent.create labels the agent and each automation it created; skill.install the skill;
 * automation.set the job of its key. Nothing when the input has no well-formed `owner`.
 */
const LABELS = {
  // The main agent is never labelled as a chart's (RFC 0032): only the automations it was given are.
  "agent.create": (i, a) => [...(a.main === true || a.host !== undefined ? [] : [["agents", a.agent]]), ...(a.automations ?? []).filter(au => cronArgs(a.agent, au)).map(au => ["automations", au.key])],
  "skill.install": (i, a) => [["skills", String(a.ref ?? "").split("/")[1]]],
  "automation.enable": i => [["automations", i.key]], "automation.disable": i => [["automations", i.key]], "automation.run": i => [["automations", i.key]],
};
/** The labels a step takes away once it went well: the agent archived, or the agent created then undone. */
const UNLABELS = { "agent.archive": (i, a) => (a.main === true || a.host !== undefined ? keysOfBack(a).map(k => ["automations", k]) : [["agents", a.agent]]) };
const keysOfBack = a => (Array.isArray(a.automations) ? a.automations.filter(k => typeof k === "string") : []);

/** What a step's labels add to its plan card: the labels file, in `writes`. */
const labelled = (id, i, card) => (LABELS[id] && ownerOf(i?.owner) && Array.isArray(card?.writes) ? { ...card, writes: [...card.writes, `${labelsFile().shown} (the owner label)`] } : card);

/**
 * A verb over the executors: `pick(input)` → [executor id, its arguments] from the abstract fields, used when the
 * input names no step. `steps`: the executor ids this verb accepts. An executor of WHOLE gets the input itself (its
 * envelope aside) in every mode but `validate`, which checks the step's arguments.
 */
function verb(steps, pick) {
  const of = i => {
    const [id, given] = i?.step ? [i.step.do, BOUND.has(i.step.do) ? { channel: i.provider, ...(i.args ?? {}) } : i.step.args ?? {}] : (pick(i ?? {}) ?? []);
    if (!steps.includes(id) || !EXECUTORS[id]) fail(`openclaw: ${String(id)} is not a step of this verb`);
    const { picked, problems } = spaced(id, given, i ?? {});
    const whole = WHOLE.has(id) ? Object.fromEntries(Object.entries(i ?? {}).filter(([k]) => !ENVELOPE.includes(k))) : null;
    // agent.archive gets the folder of the archive the server names (RemoveInput.archive), beside the step's arguments.
    const archive = id === "agent.archive" ? archiveOf(i) : null;
    // agent.archive of the main agent's work (RFC 0032): the skills and automations RemoveInput names, to take back.
    const back = id === "agent.archive" && (picked?.main === true || picked?.host !== undefined) ? { ...(picked.host !== undefined ? { host: i?.host ?? {} } : {}), skills: Array.isArray(i?.skills) ? i.skills : [], automations: Array.isArray(i?.automations) ? i.automations : [] } : null;
    return { id, ex: EXECUTORS[id], args: whole ?? { ...picked, ...(archive ? { archive } : {}), ...(back ?? {}) }, checked: picked, problems };
  };
  const card = async (id, ex, args, probe, env, i) => labelled(id, i, await ex.plan(args, probe, env));
  return {
    validate: i => { const { ex, checked, problems } = of(i); return [...problems, ...(ex.validate(checked) ?? [])]; },
    probe: async (i, ctx = {}) => { const { ex, args } = of(i); return ex.probe ? (await ex.probe(args, ctx.env)) ?? null : null; },
    plan: async (i, ctx = {}) => {
      const { id, ex, args } = of(i);
      const probe = Object.hasOwn(i, "probe") ? i.probe : ex.probe ? (await ex.probe(args, ctx.env)) ?? null : null;
      const c = await card(id, ex, args, probe, ctx.env, i);
      return { ...c, planIntegrity: planIntegrity(c, probe) };
    },
    apply: async (i, ctx = {}) => {
      const { id, ex, args } = of(i);
      // Optional for now: an apply that names the plan it agreed to runs only while a fresh plan is the same.
      if (typeof i.planIntegrity === "string") {
        const probe = ex.probe ? (await ex.probe(args, ctx.env)) ?? null : null;
        if (planIntegrity(await card(id, ex, args, probe, ctx.env, i), probe) !== i.planIntegrity) return { ok: false, error: "the state changed since the plan; plan again" };
      }
      const r = await ex.run(args, ctx);
      // The step went well: its labels follow. A label not written does not undo the step (observe then lists the
      // object without it, and the next render writes it).
      if (r?.ok === true) try {
        const owner = ownerOf(i.owner);
        if (owner) for (const [kind, name] of LABELS[id]?.(i, args) ?? []) label(kind, name, owner);
        for (const [kind, name] of UNLABELS[id]?.(i, args) ?? []) unlabel(kind, name);
      } catch { ctx.log?.("the owner label was not written"); }
      return r;
    },
    undo: async (i, ctx = {}) => {
      const { id, ex, args } = of(i);
      if (typeof ex.undo !== "function") return { ok: false, error: "nothing to undo" };
      const r = await ex.undo(args, { ...ctx, result: i.result, state: i.kept });
      if (r?.ok === true && id === "agent.create") try {
        if (args.main === true) for (const au of args.automations ?? []) { if (typeof au?.key === "string") unlabel("automations", au.key); }
        else if (args.host === undefined) unlabel("agents", args.agent);
      } catch { ctx.log?.("the owner label was not taken away"); }
      return r;
    },
    check: async i => { const { ex, args } = of(i); return typeof ex.verify === "function" ? ex.verify(args) : { ok: false, error: "no proof here" }; },
  };
}

/** The read-only checks OpenClaw answers (alta-runtime §4): { type, … } → { status, detail }. */
const CHECKS = { agent: agentCheck, channel: channelCheck, config: configCheck, identity: identityCheck, mcp: mcpCheck, model: modelCheck, permission: permissionCheck, skill: skillCheck, transcription: transcriptionCheck, browser: browserCheck };
const defaultSkills = skillLister(program);

async function check(i, ctx = {}) {
  const { via = "", ...k } = i ?? {};
  // `env.openclaw`: the program a test names (else the one found here); `env.skills`: the server's cached list.
  const env = { ...(ctx.env ?? {}), openclaw: ctx.env?.openclaw ?? program() };
  if (typeof env.skills !== "function") env.skills = defaultSkills;
  if (k.type === "runtime") {
    if (k.id !== undefined && k.id !== manifest.id) return { status: "unverifiable", detail: `runtime: ${String(k.id)} is not this runtime${via}` };
    if (k.state === "linked") {
      const s = linkState(ctx.profile);
      return s === "linked" ? { status: "pass", detail: `OpenClaw tells Alta what happens${via}` }
        : s === "none" || s === "stopped" ? { status: "unverifiable", detail: `${s === "none" ? "OpenClaw is not set up yet" : "no running Gateway has Alta's plugin loaded"}${via}` }
        : s === "old" ? { status: "fail", reason: "outdated", detail: `Alta's plugin in OpenClaw is not the current one${via}` }
        : { status: "fail", detail: `Alta's plugin is not in OpenClaw${via}` };
    }
    return runtimeCheck(k, manifest, via);
  }
  const fn = CHECKS[k.type];
  if (!fn) return { status: "unverifiable", detail: `the runtime ${manifest.id} does not answer the check ${String(k.type)}${via}` };
  return fn(k, env, via);
}

const verbs = {
  describe: () => manifest,
  detect: () => detect(manifest),
  "runtime.install": verb(["runtime.install"], () => ["runtime.install", { runtime: manifest.id }]),
  "runtime.update": verb(["runtime.update"], () => ["runtime.update", { runtime: manifest.id }]),
  // RenderInput (§3): with `files`, an agent of a chart; `skills` alone, skills to install (a hub reference each);
  // the runtime's own main agent (`main`) and a name alone, its name.
  "agent.render": verb(["agent.create", "skill.install", "skill.give", "agent.render-main"], i =>
    Array.isArray(i.files) || i.error !== undefined ? ["agent.create", { ...(i.chart ? { chart: i.chart } : {}), agent: i.agent }]
      : Array.isArray(i.skills) && i.skills.length && typeof i.skills[0]?.dir === "string" ? ["skill.give", { agent: i.agent, skill: i.skills[0].id }]
      : Array.isArray(i.skills) && i.skills.length ? ["skill.install", { ...(i.chart ? { chart: i.chart } : {}), ref: i.skills[0]?.id }]
        : i.agent === "main" && typeof i.name === "string" ? ["agent.render-main", { name: i.name }] : null),
  "agent.remove": verb(["agent.archive"], i => ["agent.archive", { ...(i.chart ? { chart: i.chart } : {}), agent: i.agent, ...(i.main === true ? { main: true } : {}), ...(i.host !== undefined ? { host: i.agent } : {}) }]),
  // `agent` and `chart` name the automation's owner; OpenClaw finds its job by key alone.
  "automation.set": verb(["automation.enable", "automation.disable", "automation.run"], i =>
    [{ on: "automation.enable", off: "automation.disable", once: "automation.run" }[i.state], { key: i.key }]),
  // A space's group (`args.group`, its runtime name) routed to one agent (`args.agent`), the whole group or one topic;
  // `args.group` alone (channel.connect, channel.pair-approve of a group) acts on the one bot every group shares.
  bind: verb(["channel.connect", "channel.pair-approve", "channel.group", "channel.topics", "channel.rooms", "channel.read", "runtime.bind", "transcription.connect", "browser.signin"], i =>
    i.kind === "browser" ? (i.provider === "agent-chrome" && typeof i.args?.site === "string" ? ["browser.signin", { site: i.args.site }] : null)
      : i.kind === "mind" ? ["runtime.bind", { kind: "mind", provider: i.provider, ...(i.primary === true ? { primary: true } : {}) }]
      : i.kind === "transcription" ? (i.provider === "local" ? ["transcription.connect", { provider: "local", ...(i.args ?? {}) }] : null)
      : i.kind === "channel" && i.primary === true ? ["runtime.bind", { kind: "channel", provider: i.provider, primary: true, ...(typeof i.args?.to === "string" ? { to: i.args.to } : {}) }]
      : i.kind !== "channel" ? null : i.args?.read === true ? ["channel.read", { channel: i.provider, ...i.args }] : i.args?.rooms === true ? ["channel.rooms", (({ rooms: _r, ...rest }) => ({ channel: i.provider, ...rest }))(i.args)] : i.args?.topics === true ? ["channel.topics", { channel: i.provider, ...i.args }] : i.args?.agent !== undefined ? ["channel.group", { channel: i.provider, ...i.args }] : i.args?.code !== undefined ? ["channel.pair-approve", { channel: i.provider, code: i.args.code }] : ["channel.connect", { channel: i.provider, ...(i.args?.owner !== undefined ? { owner: i.args.owner } : {}) }]),
  repair: verb(["runtime.recover", "runtime.link", "runtime.rollback", "runtime.settings", "channel.reconnect"], i => [i.kind, i.args ?? {}]),
  // `session` (optional): the session key the turn goes to, scoped to the agent (`--session-key`); absent, its main session.
  send: verb(["agent.message"], i => ["agent.message", { agent: i.agent, text: i.text, ...(typeof i.session === "string" && i.session ? { session: i.session } : {}), ...(typeof i.dir === "string" ? { dir: i.dir } : {}), ...(Number.isFinite(i.timeoutMs) && i.timeoutMs > 0 ? { timeoutMs: i.timeoutMs } : {}) }]),
  // McpInput (§3): one MCP server of an installed chart, resolved by the server; its secrets only in ctx.secrets.
  "mcp.set": verb(["mcp.add", "mcp.remove"], i => [i.state === "off" ? "mcp.remove" : "mcp.add", { chart: i.chart, server: i.server }]),
  "config.set": verb(["runtime.config-set"], i => ["runtime.config-set", { path: i.path, value: i.value }]),
  read: verb(["runtime.read"], i => ["runtime.read", { what: i.what }]),
  // The logins of a mind (RFC 0039 §4): one more, their order, one less.
  "account.set": verb(["account.add", "account.order", "account.remove"], i =>
    i.state === "add" ? ["account.add", { provider: i.provider, ...(i.account ? { account: i.account } : {}) }] : i.state === "order" ? ["account.order", { provider: i.provider, order: i.order }] : ["account.remove", { provider: i.provider, account: i.account }]),
  // What OpenClaw keeps of each mind's logins (RFC 0039 §4): read only, never a secret.
  accounts: () => readAccounts(),
  // A copy of OpenClaw's data while it works, for runtime.rollback (§3.9): called by the guard only.
  "runtime.keep": (i, ctx) => keep(i, ctx),
  // What happens in OpenClaw, and Alta's caps held in it (§3.7): called by the server only.
  events,
  "limits.set": setLimits,
  alerts: quietSent,
  "alerts.set": setPlan,
  "alerts.ask": askPerson,
  "alerts.places": places,
  judge,
  "skill.learned": learned,
  // The public skills an agent could be given (§3.10): read only, nothing is installed.
  "skill.find": hub.find,
  "skill.read": hub.read,
  locate: (i, ctx) => locate(i, ctx),
  check,
  // What OpenClaw holds, each object with its owner label (alta-runtime §3.2): read only, no model call.
  observe,
  // Phones (§3.3, RFC 0036): called by the server only, never by a step; an act only under a step's lease.
  phones: phones.phones,
  "phone.see": phones.see,
  "phone.act": phones.act,
  // Sessions (§3.5): ACP through OpenClaw's own bridge; called by the server only, never by a step.
  "session.list": sessions.list,
  "session.new": sessions.create,
  "session.load": sessions.load,
  "session.prompt": sessions.prompt,
  "session.mode": sessions.mode,
  "session.cancel": sessions.cancel,
  "session.close": sessions.close,
  "automation.list": automations.list,
  "automation.runs": automations.runs,
  "automation.write": automations.write,
  "automation.remove": automations.remove,
};

/** In-process helpers the server reads beside the verbs (server/runtimes/index.mjs `helpers`). */
const helpers = {
  /** Where an agent's text files live (the verb `locate` says it for the server). */
  workspace,
  /** Where a module's installer copies its skills for the main agent ($ALTA_WORKSHOP_SKILLS overrides it). */
  workshopSkills: () => process.env.ALTA_WORKSHOP_SKILLS || join(agentFolder("main"), "agent/workshop-skills"),
  /** Is OpenClaw's program here (detect's `present`, read without running it): the dispatcher's choice of a default. */
  installed: () => { try { return existsSync(program()); } catch { return false; } },
  /** The runtime's own app on this Mac, for app.open { app: "runtime" }. */
  app: { name: "OpenClaw", bundle: "OpenClaw.app", id: "ai.openclaw.mac" },
  /** The runtime's own page to talk to the agent, for app.open { app: "chat" }: the argv that opens it in the browser. */
  chat: { name: "OpenClaw", argv: ["dashboard"] },
  /** The main agent's name shown in the game, read from the runtime's files. */
  identityName, identityMd,
  lastModel, verdict, LOCAL_PROVIDERS, skillLister, checkToken, macNode, KEYS,
  forget: { channel: forgetChannels, model: forgetModels, permission: forgetNodes, skill: forgetSkills },
  program,
  /** Transcription of a recording by the runtime (voice.hear): argv, command, providers(), transcribe(), leaves(). */
  transcriber,
  /** The command the player can run to turn one automation off (shown as an undo). */
  automationOff: "openclaw cron disable <automation>",
  /** The address of the runtime's own web page on the loopback (the game links to it), or null. */
  controlUi,
};

export default { manifest, verbs, helpers };
