// The JSON Schema of alta.chart/0.1 (an Agent Chart's chart.json), with a description on every field. It checks the
// shape of one file; what needs the folder or the closed lists' details (a value's kind against an executor, a cycle,
// a capability) is checked by `checkChart` (core/charts/chart.ts), and `alta lint` is the reference.

import { CHART_KINDS, SIGNIN_EXECUTORS, HOOK_KINDS, CHART_CATEGORIES, CHART_FLOW, MAX_CHART_FLOWS, MAX_DOWNLOADS, SERVICE_PROTOCOLS } from "../../../core/charts/chart";
import { CHART_EVENT_NAME, EVENT_KEY, MAX_CHART_EVENTS } from "../../../core/events/events";
import { EXTERNAL_DATA_KINDS, LOCALITIES, MAX_HOSTS, MAX_SERVICES, SERVICE_ACCOUNTS, SERVICE_PHASES } from "../../../core/charts/external";
import { BLOCK_TYPES, DENSITIES, OUTPUT_ID, OUTPUT_LIMITS, PAGE_SIZES, RENDERINGS } from "../../../core/charts/output";
import { MAX_GROUPS, VALUE_KINDS } from "../../../core/charts/values";
import { CONNECTION_KINDS, DIRECTIONS, MAX_SITES, MIND_TIERS, NEED_FEATURES, NEED_KINDS, PROVIDER_IDS } from "../../../core/charts/needs";
import { REPAIR_KIND_IDS } from "../../../core/charts/repairs";
import { EXECUTOR_IDS } from "../../../core/runs/executors";
import { RUNTIME_ID } from "../../../core/runtimes/runtime";
import { MCP_TOOL, TOOL_IDS } from "../../../core/runtimes/tools";
import { MACHINE_KINDS, MAX_ROLES, MCP_SHARES, SCOPES, SPACE_ROLE } from "../../../core/spaces/spaces";
import { MAX_PLUGINS, PLUGIN_ID } from "../../../core/plugins/expand";
import { MAX_MCP, MAX_MCP_ARGS, MAX_MCP_SECRETS, MAX_MCP_TOOLS, MCP_SERVER, MCP_TOOL_NAME, MCP_TRANSPORTS } from "../../../core/charts/mcp";
import { AGENT_ROLES, ENTITY_KINDS } from "../../../core/platform/entities";
import { EXTENSION_ID, EXTENSION_MAX_BYTES, MAX_EXTENSIONS } from "../../../core/charts/extensions";
import { HOST_CONDS, OSES } from "../../../core/platform/platform";
import { FRESH, KNOWLEDGE_SCOPES, MAX_BLOCKS, MAX_READS, MAX_WRITES } from "../../../core/charts/knowledge";
import { BLOCK_ID, BLOCK_MAX } from "../../../core/knowledge/profile";
import { BODY_MAX, KIND_NAME } from "../../../core/knowledge/document";
import { ENGINE_LIMITS, PEER_ROLE, TASK_NAME, TASK_RESULTS, THREAD_AGENT, THREAD_DURATION, THREAD_LIMITS } from "../../../core/threads/thread";

type Schema = { [k: string]: unknown };
const ref = (name: string) => ({ $ref: `#/$defs/${name}` });
const d = (description: string, s: Schema): Schema => ({ ...s, description });
const obj = (properties: Record<string, Schema>, required: string[] = [], extra: Schema = {}): Schema => ({ type: "object", properties: { $comment: d("A note for people; ignored and never shown.", { type: "string" }), ...properties }, ...(required.length ? { required } : {}), additionalProperties: false, ...extra });
const arr = (items: Schema, extra: Schema = {}): Schema => ({ type: "array", items, ...extra });
const str = (extra: Schema = {}): Schema => ({ type: "string", ...extra });
/** An Alta tool (alta-runtime §6): one of the table, or an MCP tool `mcp.<server>.<tool>`. */
const ALTA_TOOL: Schema = { type: "string", anyOf: [{ enum: [...TOOL_IDS] }, { pattern: MCP_TOOL.source }] };
const text = (what: string) => d(`${what}, in English and French: { "en": …, "fr": … }.`, ref("text2"));

const ID = "^[a-z][a-z0-9-]{1,40}$", PART = "^[a-z][a-z0-9-]{0,31}$", KEY = "^[a-z0-9][a-z0-9._-]{0,63}$";
const SEMVER = "^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(-[0-9A-Za-z.-]+)?(\\+[0-9A-Za-z.-]+)?$";
const DURATION = "^\\d{1,4}(s|m|h|d)$";
const literal = { anyOf: [{ type: "string" }, { type: "number" }, { type: "boolean" }] };

// Written inline (not in $defs): the docs page of the standard has one section per definition.
const EXTERNAL_SERVICE: Schema = d("An online service the chart talks to: who, why, where, when, and what leaves the machine.", obj({
    id: d("The service id, unique in the chart.", str({ pattern: "^[a-z][a-z0-9-]{1,31}$" })),
    name: d("Its name, the brand (not translated), 1 to 60 characters.", str({ minLength: 1, maxLength: 60 })),
    purpose: text("Why the chart talks to it, one sentence"),
    homepage: d("Its web page, an `https://` address without credentials.", str({ pattern: "^https://" })),
    hosts: d(`The host names it reaches, lower case; one leading \"*.\" allowed; no IP, port or path (https is implied). 1 to ${MAX_HOSTS}.`, arr(str({ pattern: "^(\\*\\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$" }), { minItems: 1, maxItems: MAX_HOSTS })),
    phase: d(`When it is reached: ${SERVICE_PHASES.join(", ")} (install: a download once; run: while the chart works).`, arr({ enum: [...SERVICE_PHASES] }, { minItems: 1, uniqueItems: true })),
    required: d("False: an optional extra; the chart works without it. Default true.", { type: "boolean" }),
    account: d(`Does the owner need an account there: ${SERVICE_ACCOUNTS.join(", ")} (default none).`, { enum: [...SERVICE_ACCOUNTS] }),
    signin: d("The sign-in of this chart that connects this account.", str({ pattern: PART })),
    data: d(`What leaves the machine at run time: ${EXTERNAL_DATA_KINDS.join(", ")}.`, arr({ enum: [...EXTERNAL_DATA_KINDS] }, { uniqueItems: true })),
    when: d("Only when a value is one of a list.", ref("when")),
}, ["id", "name", "purpose", "hosts", "phase"]));
const PREVIEW_FILE = "^[^/].*\\.(png|webp|opus|mp3)$";
const PUBLISHER: Schema = d("Who publishes the chart; never an e-mail.", obj({
    id: d("The publisher id.", str({ pattern: "^[a-z0-9][a-z0-9-]{1,38}$" })),
    name: d("Its name, 1 to 60 characters.", str({ minLength: 1, maxLength: 60 })),
    url: d("Its web page, an `https://` address.", str({ pattern: "^https://" })),
}, ["id", "name"]));

export const CHART_DEFS: Record<string, Schema> = {
  text2: d("A text in English and French. It addresses nobody: no tu or vous in French, no you or your in English when an impersonal form exists (chart.texts-address).", { type: "object", properties: { en: d("The English text.", { type: "string", minLength: 1 }), fr: d("The French text.", { type: "string", minLength: 1 }) }, required: ["en", "fr"] }),
  check: d("A read-only check of the closed list, such as { \"type\": \"bin\", \"name\": \"ffmpeg\" }.", { type: "object", properties: { type: d("The check type.", str()) }, required: ["type"] }),
  when: d("A condition on one value, or on the provider a need is bound to: the item exists only when it is one of `is` (a need without `is`: when it is bound to any provider).", { anyOf: [
    obj({
      value: d("The id of a choice or boolean value.", str({ pattern: PART })),
      is: d("The choice ids (or true, false) for which it holds.", arr({ anyOf: [{ type: "string" }, { type: "boolean" }] }, { minItems: 1 })),
    }, ["value", "is"]),
    obj({
      need: d("The id of a need of the chart.", str({ pattern: PART })),
      is: d(`The providers for which it holds (${PROVIDER_IDS.join(", ")}). Absent: whenever the need is bound, to any provider.`, arr({ enum: [...PROVIDER_IDS] }, { minItems: 1 })),
    }, ["need"]),
  ] }),
  need: d("Something the chart needs (a mind, a channel, a browser, embeddings, a ranking, a database), bound by the owner to a provider. `{}` or `true`: any provider of its kind, the owner's own choice.", { anyOf: [{ const: true }, obj({
    kind: d(`The kind (${NEED_KINDS.join(", ")}). Only when the id does not say it: \"mind\", \"channel\", \"browser\", \"embeddings\", \"rerank\", \"database\", \"speech\", \"transcription\" and \"<kind>-<name>\" do.`, { enum: [...NEED_KINDS] }),
    why: text("Why it needs it, shown on the consent screen (absent: the default sentence of its kind)"),
    accept: d(`The providers allowed (absent: all of its kind): ${PROVIDER_IDS.join(", ")}.`, arr({ enum: [...PROVIDER_IDS] }, { minItems: 1 })),
    model: d("An exact model, provider/model (a mind only); excludes accept.", str({ pattern: "^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$" })),
    tier: d(`How strong a model the agent needs (a mind only; excludes model; absent: strong): ${MIND_TIERS.join(", ")}. The agent is given the model of that tier of the provider the need is bound to.`, { enum: [...MIND_TIERS] }),
    features: d(`What the provider must offer: a mind ${NEED_FEATURES.mind.join(", ")}; a channel ${NEED_FEATURES.channel.join(", ")}; a browser ${NEED_FEATURES.browser.join(", ")}.`, arr({ enum: [...new Set([...NEED_FEATURES.mind, ...NEED_FEATURES.channel, ...NEED_FEATURES.browser])] })),
    prefer: d("The recommendation order when the owner must choose.", arr({ enum: [...PROVIDER_IDS] }, { minItems: 1 })),
    default: d("A candidate bound with no question when the owner has no default of the kind (a provider of its kind, inside `accept`; never with `model`). `prefer` recommends (asked, preselected); `default` decides (bound, shown with \"change\").", { enum: [...PROVIDER_IDS] }),
    reuse: d("`ask`: always ask the owner. Absent: reuse the owner's own choice.", { enum: ["owner", "ask"] }),
    optional: d("True: the chart works without it.", { type: "boolean" }),
    apart: d("Another need of the chart, of the same kind: this need never goes with the provider that one goes with (a second mind from another provider). An optional need that has it is bound only when the owner picks its provider.", str({ pattern: "^[a-z][a-z0-9-]*$" })),
    from: d("A choice value of the chart asks this need, written `$<value>`: each of its answers is a provider of the kind, or `none` (RFC 0064). A channel, a voice, a transcription or embeddings only; no other key but `why` and `features`.", str({ pattern: "^\\$[a-z][a-z0-9-]*$" })),
    sites: d(`A browser only: the sites where the agent must be signed in, host names such as mail.google.com (1 to ${MAX_SITES}, no wildcard). Each one is a sign-in step and an online service.`, arr(str({ pattern: "^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$" }), { minItems: 1, maxItems: MAX_SITES, uniqueItems: true })),
  })] }),
  chartSource: d("Where a community chart comes from: a git repository pinned on a full commit, with the digest of the chart tree.", obj({
    git: d("The repository, an `https://` address without credentials.", str({ pattern: "^https://[a-zA-Z0-9.-]+(:\\d+)?/\\S+$" })),
    ref: d("The branch or tag it was read from.", str({ pattern: "^[A-Za-z0-9._/-]{1,100}$" })),
    commit: d("The full commit (40 hexadecimal characters).", str({ pattern: "^[0-9a-f]{40}$" })),
    sha256: d("The digest of the chart tree, printed by `alta package` (64 hexadecimal characters).", str({ pattern: "^[0-9a-f]{64}$" })),
  }, ["git", "commit", "sha256"])),
  value: d("Something the owner chooses at install; never a secret.", obj({
    kind: d(`The kind of the value: ${VALUE_KINDS.join(", ")}.`, { enum: [...VALUE_KINDS] }),
    label: text("The question the owner sees"),
    hint: text("One sentence under the question"),
    required: d("False: the owner may leave it empty. Default true.", { type: "boolean" }),
    default: d("The value when the owner changes nothing.", literal),
    from: d("Prefilled from the owner's answers or profile: `answers.<key>` or `owner.<key>` (`owner.mind`, `owner.channel`: the owner's default provider), or made from another text value, `values.<id>`. A list: the first that has an answer.", (f => ({ anyOf: [f, arr(f, { minItems: 1 })] }))(str({ pattern: "^((answers|owner)\\.[a-z_]+|values\\.[a-z][a-z0-9-]{0,31})$" }))),
    suggest: d("Text: what the field starts with; the question is still asked, and the owner keeps it or types another. `computer.first_name` or `computer.full_name` (the name of the account open on the computer), `answers.<key>` or `owner.<key>`. A list: the first that has an answer. Never with `default`.", (f => ({ anyOf: [f, arr(f, { minItems: 1 })] }))(str({ pattern: "^(computer\\.(first_name|full_name)|(answers|owner)\\.[a-z_]+)$" }))),
    ideas: d("Text: names of this machine proposed under the field; another one can still be typed (RFC 0060). `folders`: the folders of a tablet, `remarkable` or `ipad`, or of the one a choice value names (`$<id>`). `agents`: the names of its agents, `main` first.", { anyOf: [obj({ folders: str({ pattern: "^(remarkable|ipad|\\$[a-z][a-z0-9-]{0,31})$" }) }, ["folders"]), obj({ agents: { const: true } }, ["agents"])] }),
    min: d("Text: shortest length; number: lowest value.", { type: "number" }),
    max: d("Text: longest length; number: highest value.", { type: "number" }),
    pattern: d("Text: an anchored pattern (`^…$`), 200 characters at most.", str({ pattern: "^\\^.*\\$$", maxLength: 200 })),
    when: d("Asked only while another value has one of these answers; with another one, the chart runs as if it did not declare this value (RFC 0058).", { type: "object", required: ["value", "is"], properties: { value: str(), is: arr({ type: ["string", "boolean"] }, { minItems: 1 }) }, additionalProperties: false }),
    choices: d("A choice value: its choices, the shape of a choice step's.", arr({ type: "object", properties: { id: d("The choice id.", str()) }, required: ["id", "label"] }, { minItems: 1 })),
  }, ["kind", "label"])),
  signin: d("An account or a device the chart connects, proven by a read-only check.", obj({
    use: d(`The connection executor: ${SIGNIN_EXECUTORS.join(", ")}.`, { enum: [...SIGNIN_EXECUTORS] }),
    args: d("The executor's arguments, never a secret; a value is used as \"$<id>\".", { type: "object", additionalProperties: literal }),
    proof: d("The read-only check that proves it; `signin.cli` is proven by { \"type\": \"signin\", \"tool\": … }.", ref("check")),
    why: text("One sentence the consent screen shows"),
    optional: d("True: the owner may skip it.", { type: "boolean" }),
    when: d("Only when a value is one of a list.", ref("when")),
    requires: d("Another sign-in first, as \"signin:<id>\".", arr(str({ pattern: "^signin:[a-z][a-z0-9-]{0,31}$" }))),
  }, ["use", "proof", "why"])),
  agent: d("One agent the chart creates.", obj({
    id: d("The agent's id, unique in the chart.", str({ pattern: PART })),
    name: text("Its name"),
    summary: text("What it does, in one sentence"),
    emoji: d("Its emoji.", str({ maxLength: 8 })),
    role: d(`Its role: ${AGENT_ROLES.join(", ")}.`, { enum: [...AGENT_ROLES] }),
    domain: d("What it takes care of, in a few words.", str({ maxLength: 120 })),
    files: d("The text files given to the agent, under agents/<id>/ (SOUL.md, AGENTS.md…); never run.", arr(str(), { minItems: 1 })),
    model: d("Its mind: \"need:<id>\" (a mind need), or pinned: { \"from\": \"$<value>\" }, { \"decision\": \"<id>\" } or { \"id\": \"provider/model\" }.", { anyOf: [str({ pattern: "^need:[a-z][a-z0-9-]{0,31}$" }), { type: "object", properties: { from: d("A value reference.", str()), decision: d("A decision of the engine.", str()), id: d("A model id, provider/model.", str()) }, minProperties: 1, maxProperties: 1 }] }),
    fallbacks: d("Models tried when the first one fails, provider/model.", arr(str())),
    channel: d("Where it talks to the owner: \"need:<id>\" (a channel need), or pinned.", { anyOf: [str({ pattern: "^need:[a-z][a-z0-9-]{0,31}$" }), obj({ kind: d("`telegram`, `whatsapp` or `none`.", { enum: ["telegram", "whatsapp", "none"] }), session: d("The session it uses on that channel.", str()) }, ["kind"])] }),
    permissions: d("What it may do: tools allowed and denied (deny wins), programs, channels.", obj({
      tools: d("Tools it may and may not use: Alta tools (alta-runtime §6), the same for every runtime.", obj({ allow: d("Allowed tools: the agent gets these and nothing else.", arr(ALTA_TOOL)), deny: d("Denied tools; deny always wins.", arr(ALTA_TOOL)) }, ["allow", "deny"])),
      exec: d("Programs it may run: `deny` (default), or an allowlist of files of its own folder (Alta's charts only).", obj({ mode: d("`deny` or `allowlist`.", { enum: ["deny", "allowlist"] }), allow: d("The programs, each a file of the agent's folder.", arr(obj({ bin: d("The program's path in the agent's folder.", str()) }, ["bin"]))) }, ["mode"])),
      channels: d("Channels it may write to: \"need:<id>\" (a channel need), or pinned (telegram, whatsapp, slack, discord).", arr({ anyOf: [{ enum: ["telegram", "whatsapp", "slack", "discord"] }, str({ pattern: "^need:[a-z][a-z0-9-]{0,31}$" })] })),
    }, ["tools"])),
    wake: d("Keys of the chart's automations that wake it.", arr(str({ pattern: KEY }))),
    plugins: d("The chart's plugins it gets: names of `plugins`. Their skills are copied in its workspace, the tools of their servers allowed.", arr(str({ pattern: PLUGIN_ID.source }), { uniqueItems: true })),
    skills: d("The chart's own skills it gets in its workspace: slugs of `skills` entries { slug, path }.", arr(str({ pattern: "^[a-z0-9][a-z0-9-]{0,63}$" }), { uniqueItems: true })),
    watch: d("Alta's five-function wiring (Alta's charts only).", { type: "object" }),
    instance: d("Paths that are the owner's data, never shipped.", arr(str())),
    when: d("Only when a value is one of a list.", ref("when")),
    threads: d("Threads with agents of other charts of the same space (RFC 0023): whom it may ask, who may ask it, the work it takes. Both sides name each other, or no thread opens.", obj({
      open: d(`The agents it may open a thread with, 1 to ${ENGINE_LIMITS.peers}; needs the tool \`thread.open\`.`, arr(ref("threadPeer"), { minItems: 1, maxItems: ENGINE_LIMITS.peers })),
      answer: d(`The agents that may open a thread with it, 1 to ${ENGINE_LIMITS.peers}.`, arr(ref("threadPeer"), { minItems: 1, maxItems: ENGINE_LIMITS.peers })),
      tasks: d(`The work it takes from the agents it answers, 1 to ${ENGINE_LIMITS.tasks}; only with \`answer\`.`, arr(ref("threadTask"), { minItems: 1, maxItems: ENGINE_LIMITS.tasks })),
      limits: d("The limits of the threads it opens; only with `open`.", obj({
        turns: d(`Turns per thread: ${THREAD_LIMITS.turns.min} to ${THREAD_LIMITS.turns.max}, default ${THREAD_LIMITS.turns.default}.`, { type: "integer", minimum: THREAD_LIMITS.turns.min, maximum: THREAD_LIMITS.turns.max }),
        perDay: d(`Threads it opens per day: ${THREAD_LIMITS.perDay.min} to ${THREAD_LIMITS.perDay.max}, default ${THREAD_LIMITS.perDay.default}.`, { type: "integer", minimum: THREAD_LIMITS.perDay.min, maximum: THREAD_LIMITS.perDay.max }),
        timeout: d(`How long the other agent may take on one turn: 90s to 48h, default ${THREAD_LIMITS.timeout.default}.`, str({ pattern: THREAD_DURATION.source })),
      })),
    }, [], { minProperties: 1 })),
  }, ["id", "name", "files", "model", "permissions"])),
  threadPeer: d("An agent of the same space, in one of three forms: `{ \"role\" }` (the agent that holds this role of the space; `member`: any agent that is not the lead), `{ \"chart\" }` (the agents of that chart), `{ \"chart\", \"agent\" }` (one of them).", obj({
    role: d("`member`, `lead`, or a role word of the space.", str({ pattern: PEER_ROLE.source })),
    chart: d("A chart installed in the same space.", str({ pattern: ID })),
    agent: d("With `chart` only: one agent of that chart.", str({ pattern: THREAD_AGENT.source })),
  }, [], { anyOf: [{ required: ["role"], not: { anyOf: [{ required: ["chart"] }, { required: ["agent"] }] } }, { required: ["chart"], not: { required: ["role"] } }] })),
  threadTask: d("A piece of work the agent takes in a thread: its name, its words, what it delivers.", obj({
    name: d("Its name, unique in the chart: one or two words joined by a dot, such as `post.draft`.", str({ pattern: TASK_NAME.source })),
    title: text("What the work is, shown to the owner and to the agent that asks"),
    summary: text("What to give with the request, in one sentence"),
    result: d("`note` (a note of 500 characters) or `files` (files written in the thread's result folder).", { enum: [...TASK_RESULTS] }),
    timeout: d("How long it may take on one turn of this task: 90s to 48h; default the opener's.", str({ pattern: THREAD_DURATION.source })),
  }, ["name", "title", "result"])),
  automation: d("A scheduled message to an agent; always created off.", obj({
    key: d("Its key, unique on the machine.", str({ pattern: KEY })),
    title: text("Its name"),
    agent: d("The agent it wakes: an agent of the chart, or main; in a project chart, `role:<role>`, a role of `space.requires`.", str()),
    schedule: d("When: { cron, tz }, { daily: \"HH:MM\" } or { every: \"1h\" }. Required unless a runtime's block `x-<runtime>` starts it.", { type: "object", properties: { cron: d("Five cron fields.", str()), tz: d("`owner`, or an IANA time zone.", str()), daily: d("HH:MM, or a value reference.", str()), every: d("A duration of 5m or more.", str({ pattern: DURATION })) }, additionalProperties: false, minProperties: 1 }),
    message: d("The message file: automations/<key>.message.md.", str()),
    edition: d("The edition of the chart's `output` it makes: its message then says nothing of the layout.", str({ pattern: OUTPUT_ID.source })),
    spends: d("`none`, or `model`: a run may cost a model call.", { enum: ["none", "model"] }),
    optional: d("True: installed without it on a runtime that cannot schedule.", { const: true }),
    when: d("Only when a value is one of a list.", ref("when")),
  }, ["key", "title", "agent", "message", "spends"], { patternProperties: { "^x-[a-z][a-z0-9-]{1,31}$": d("What only that runtime does (`x-<runtime id>`): `trigger`, a file the runtime runs (Alta's charts only).", obj({ trigger: d("The file `automations/<key>.trigger.js`.", str()) })) } })),
  chartEvent: d("An event the chart's agents and programs say (alta-event-0.1); on the machine its name is `chart.<chart id>.<name>`.", obj({
    name: d("Its name inside the chart: one to three lower-case words joined by dots, such as `order.paid`.", str({ pattern: CHART_EVENT_NAME.source })),
    title: text("What happened"),
    needs: d("The facts every event of this name carries: short words (`order`, `total`).", arr(str({ pattern: EVENT_KEY.source }), { minItems: 1 })),
    may: d("The facts it may carry.", arr(str({ pattern: EVENT_KEY.source }), { minItems: 1 })),
  }, ["name", "title"])),
  service: d("A service the chart owns (one owner per service).", obj({
    id: d("The service id.", str({ pattern: "^[a-z][a-z0-9-]{1,31}$" })),
    label: d("The launchd label or the systemd unit, or one per system.", { anyOf: [str(), { type: "object", propertyNames: { enum: [...OSES] }, additionalProperties: str() }] }),
    port: d("Its port on 127.0.0.1.", { type: "integer", minimum: 1, maximum: 65535 }),
    protocol: d(`How it answers on its port: ${SERVICE_PROTOCOLS.join(", ")} (default http; tcp: a plain connection, for a service that does not speak HTTP). Only with a port.`, { enum: [...SERVICE_PROTOCOLS] }),
    health: d("How it is proven up; default { \"type\": \"service\", \"id\": … }.", ref("check")),
    when: d("Only when a value is one of a list.", ref("when")),
  }, ["id", "label"])),
  hook: d("A point where the owner plugs their own commands or text.", obj({
    kind: d(`Its kind: ${HOOK_KINDS.join(", ")}.`, { enum: [...HOOK_KINDS] }),
    contract: d("The contract version: 1.", { const: 1 }),
    doc: d("What the owner may put there.", str({ minLength: 1 })),
    args: d("Its arguments.", {}), pattern: d("A pattern the filler matches.", str()), default: d("Its default.", {}), target: d("What it fills.", str()),
    field: d("The field it fills.", str()), maxLines: d("At most this many lines.", { type: "integer" }), timeoutS: d("A command's time limit, in seconds.", { type: "integer" }),
  }, ["kind", "contract", "doc"])),
  part: d("One unit of work with plan, apply and check.", obj({
    id: d("The part id, unique in the chart.", str({ pattern: PART })),
    title: text("Its title on the plan card"),
    do: d("The executor, from the closed list.", { enum: [...EXECUTOR_IDS] }),
    args: d("Its arguments: literals, or \"$<value>\".", { type: "object", additionalProperties: literal }),
    requires: d("Parts, sign-ins (\"signin:<id>\") and needs (\"need:<id>\": its provider connected) that come first.", arr(str())),
    when: d("Only when a value is one of a list.", ref("when")),
    host: d("Where it exists: `local`, `hosted`, `hosted-free` or `hosted-paid`; elsewhere it counts as done for `requires`.", { enum: [...HOST_CONDS] }),
    resources: d("What it needs of the machine.", ref("resources")),
    downloads: d("What it downloads: files under `~/`, there once the download is whole. All of them there, the add says nothing is left to download.", arr(str({ pattern: "^~/" }), { minItems: 1, maxItems: MAX_DOWNLOADS })),
    undo: d("How it is undone: `auto`, `command`, `archive` or `none`.", { enum: ["auto", "command", "archive", "none"] }),
    repair: d("`ask`: what this part installed is always repaired after a yes, whatever the machine's policy. Absent: the machine's policy.", { enum: ["ask"] }),
    proof: d("The read-only checks that prove it.", arr(ref("check"))),
  }, ["id", "do", "proof"])),
  alive: d("A proof read on a period by the guard loop.", obj({
    id: d("The proof id.", str({ pattern: PART })),
    title: text("What it proves, in words (absent: the standard sentence of its check type)"),
    check: d("A cheap read-only check.", ref("check")),
    every: d("Its period, 5m at least (default 15m).", str({ pattern: DURATION })),
    grace: d("Failures in a row before it counts (default 2).", { type: "integer", minimum: 1, maximum: 20 }),
    when: d("Only when a value is one of a list.", ref("when")),
    repair: d("The repairs that may be tried, in order.", arr(str({ pattern: PART }))),
    part: d("The part of this chart the proof watches: a failure offers that part's step. Absent: the machine's policy applies.", str({ pattern: PART })),
  }, ["id", "check"])),
  repair: d("A named fix from the closed list of repair kinds.", obj({
    id: d("The repair id.", str({ pattern: PART })),
    kind: d(`Its kind: ${REPAIR_KIND_IDS.join(", ")}.`, { enum: [...REPAIR_KIND_IDS] }),
    args: d("Its arguments: literals only.", { type: "object", additionalProperties: literal }),
    title: text("Its title"),
    suggest: d("The author suggests allowing it; the box stays unticked.", { type: "boolean" }),
  }, ["id", "kind"])),
};

export const CHART_ROOT: Schema = {
  ...obj({
    schema: d("The standard: `alta.chart/0.1`.", { const: "alta.chart/0.1" }),
    id: d("The chart id, also the folder's name.", str({ pattern: ID })),
    version: d("Its version, semver.", str({ pattern: SEMVER })),
    kind: d(`What it installs: ${CHART_KINDS.join(", ")}.`, { enum: [...CHART_KINDS] }),
    status: d("`ready` (default), `draft` (listed, refused at install) or `soon` (announced: listed, never installable; needs an `icon`).", { enum: ["ready", "draft", "soon"] }),
    title: text("Its name"), summary: text("What it does, in a sentence"), why: text("Why someone would install it"),
    author: d("Who made it.", str({ minLength: 1 })), license: d("Its license, e.g. `MIT`.", str({ minLength: 1 })),
    price: d("`free` or `paid`; the amount lives in the catalog.", { enum: ["free", "paid"] }),
    origin: d("`alta` (made by Alta) or `community` (from any git repository).", { enum: ["alta", "community"] }),
    verified: d("Set by Alta's review only; never on a community chart.", { type: "boolean" }),
    privacy: d("`personal` (default: the owner's own, kept private, never published) or `shareable` (may be published: no secret, token, home path, e-mail or private keyword in it). Agent, team, module, package and skill charts only.", { enum: ["personal", "shareable"] }),
    source: d("Where a community chart comes from. Required on a community chart.", ref("chartSource")),
    locality: d(`What it needs of the network at run time: ${LOCALITIES.join(", ")}. local: works with the network off; local-first: works offline, some extras go online; cloud: needs the services listed. Absent: not declared. Never on a content chart.`, { enum: [...LOCALITIES] }),
    external: d("The online services it talks to, each with its hosts, phase, account and the data that leaves the machine.", obj({
      services: d(`The services, ${MAX_SERVICES} at most.`, arr(EXTERNAL_SERVICE, { maxItems: MAX_SERVICES })),
    }, ["services"])),
    publisher: PUBLISHER,
    homepage: d("Its web page, an `https://` address without credentials.", str({ pattern: "^https://" })),
    keywords: d("Words to find it, 8 at most.", arr(str({ pattern: "^[a-z0-9][a-z0-9-]{1,23}$" }), { maxItems: 8, uniqueItems: true })),
    categories: d(`Where it is listed, 1 to 3 of: ${CHART_CATEGORIES.join(", ")}.`, arr({ enum: [...CHART_CATEGORIES] }, { minItems: 1, maxItems: 3, uniqueItems: true })),
    icon: d("A .png or .webp file of the chart, 256 KB at most (never SVG).", str({ pattern: "^[^/].*\\.(png|webp)$" })),
    changes: text("What changed in this version, in plain words"),
    previews: d("What the chart makes, shown before it is added: 1 to 6 files of the chart, each a .png or .webp picture (512 KB at most) or an .opus or .mp3 sound (1 MB, about 30 seconds). Shown or played, never run.", arr(obj({
      file: d("A file of the chart folder: .png, .webp, .opus or .mp3 (never SVG or an address); or one per language, `{ \"en\": …, \"fr\": … }`, when it shows words.", { oneOf: [str({ pattern: PREVIEW_FILE }), obj({ en: str({ pattern: PREVIEW_FILE }), fr: str({ pattern: PREVIEW_FILE }) }, ["en", "fr"])] }),
      caption: text("What the preview shows"),
      when: d("Shown only while a value is one of a list, or a need is bound to one of its providers.", ref("when")),
    }, ["file", "caption"]), { minItems: 1, maxItems: 6 })),
    support: d("Where it runs: systems, hosted, needs.", ref("support")),
    resources: d("What it needs of the machine, like Kubernetes requests.", ref("resources")),
    requires: d("What must be there first.", obj({
      alta: d("The Alta OS version range.", str()),
      runtime: d("The version range of each runtime it works with, when that runtime is bound, by runtime id (`alta runtime list`).", { type: "object", propertyNames: { pattern: RUNTIME_ID.source }, additionalProperties: str() }),
      charts: d("Other charts, each with a version range.", arr(obj({ id: d("The chart id.", str({ pattern: ID })), version: d("A range: >=, >, <=, <, =, ^, ~.", str()), optional: d("True: installed only when the owner wants it.", { type: "boolean" }) }, ["id", "version"]))),
    })),
    capabilities: d("What the server must be allowed to do: exactly those of the executors the chart names.", arr({ enum: ["ask", "setup", "install"] })),
    needs: d("What it needs (a mind, a channel, a browser, embeddings, a ranking, a database, a voice, a transcription), by id; the kind comes from the id (`mind`, `channel`, `browser`, `embeddings`, `rerank`, `database`, `speech`, `transcription`, `<kind>-<name>`). `runtime` narrows the runtime it runs on.", { type: "object", propertyNames: { pattern: PART }, properties: { runtime: d("The runtimes it may run on (absent: any; the machine's runtime is reused).", obj({
      accept: d("The runtimes allowed, by id (`alta runtime list`).", arr(str({ pattern: RUNTIME_ID.source }), { minItems: 1 })),
      prefer: d("The order when the machine has no runtime yet, by id.", arr(str({ pattern: RUNTIME_ID.source }), { minItems: 1 })),
      why: text("Why it needs these runtimes"),
      reuse: d("`ask`: the owner confirms the runtime of the machine.", { const: "ask" }),
    })) }, additionalProperties: ref("need") }),
    values: d("What the owner chooses at install, by id.", { type: "object", propertyNames: { pattern: PART }, additionalProperties: ref("value") }),
    groups: d(`Values shown together, 1 to ${MAX_GROUPS} (RFC 0055): one screen when the chart is added (\`ask\`), one block of the chart's page, changed in one go.`, arr(obj({
      id: d("The group's id, used by no value.", str({ pattern: PART })), title: text("The title of the screen and of the block"), lead: text("A sentence under the title"),
      values: d("The ids of its values, in the order shown. A value is in one group at most.", arr(str({ pattern: PART }), { minItems: 1 })),
      ask: d("True: asked on one screen when the chart is added, each value with its default proposed.", { const: true }),
      advanced: d("True: kept apart on the chart's page, closed.", { const: true }),
    }, ["id", "title", "values"]), { minItems: 1, maxItems: MAX_GROUPS })),
    signins: d("The accounts and devices the chart connects, by id.", { type: "object", propertyNames: { pattern: PART }, additionalProperties: ref("signin") }),
    agents: d("The agents it creates.", arr(ref("agent"))),
    skills: d("Skills shipped with the chart ({ slug, path }) or pinned ({ ref, version, sha256 }).", arr(d("A skill: { slug, path } or { ref, version, sha256 }, and an optional title.", { type: "object", properties: { title: text("Its name (absent: the name written in its SKILL.md)"), when: d("A skill of its own ({ slug, path }) given to the agents only while a value holds (a mission turned on): otherwise not given and not wanted. Not on a pinned skill: its part skill.install has its own.", ref("when")) } }))),
    automations: d("Its automations, all created off.", arr(ref("automation"))),
    flows: d("The flows it ships, 1 to 8: folders of the chart, `flows/<flow id>`, each with a `flow.json` (alta.flow/0.1). A part `flow.add` adds each one to the machine, with the owner's approval of its files.", arr({ type: "string", pattern: CHART_FLOW.source }, { minItems: 1, maxItems: MAX_CHART_FLOWS, uniqueItems: true })),
    events: d("The events it says, 1 to 32: names and facts, never content. A flow may start on one (`on`).", arr(ref("chartEvent"), { minItems: 1, maxItems: MAX_CHART_EVENTS })),
    personalize: d("What an agent settles with the owner in a conversation once the chart is installed. What they want is checked and kept in one file, the chart's preferences, which its automations follow each time they run.", obj({
      about: d("A `.md` file of the chart, 4,000 characters at most, in English: what the chart does by default, what the agent should learn (no fixed question), and what it may offer to try.", str({ pattern: "^[^/].*\\.md$" })),
      agent: d("The agent of the chart that holds the conversation; its tools allow `fs.read` and `fs.write`. Absent: the machine's main agent.", str({ minLength: 1 })),
    }, ["about"])),
    output: d("What it makes (a brief, a digest, a report): named sections, each of a block type of Alta's. A model fills them with data; Alta checks, lays out, counts the pages and cuts. A chart that sends a plain message does not need it.", obj({
      renderings: d("What it can be made as: a printed `page` (PDF), a `message`, a `speech` (the text to say aloud).", arr({ enum: [...RENDERINGS] }, { minItems: 1, uniqueItems: true })),
      page: d("The page, when `page` is a rendering.", obj({
        size: d("The paper.", { enum: [...PAGE_SIZES] }),
        maxPages: d("The most pages. The owner may ask for fewer.", { type: "integer", minimum: 1, maximum: OUTPUT_LIMITS.pages }),
        theme: d("A `.css` file of the chart, put after Alta's own style. It loads nothing: a picture or a font is in it (`data:`).", str({ pattern: "^[^/].*\\.css$" })),
        density: d("The densities offered, the default first (absent: `comfortable`).", arr({ enum: [...DENSITIES] }, { minItems: 1, uniqueItems: true })),
      }, ["size", "maxPages"])),
      sections: d(`The sections it can hold, 1 to ${OUTPUT_LIMITS.sections}, by id.`, { type: "object", propertyNames: { pattern: OUTPUT_ID.source }, minProperties: 1, maxProperties: OUTPUT_LIMITS.sections, additionalProperties: obj({
        type: d("The block: `text` (paragraphs), `callout` (a framed sentence), `list`, `checklist` (boxes to tick), `timeline` (a time and a text), `facts` (a label and a value), `lines` (a question and a line to write on).", { enum: [...BLOCK_TYPES] }),
        title: text("Its title"),
        ask: d("What to write there, for the model, in English.", str({ minLength: 1, maxLength: OUTPUT_LIMITS.ask })),
        max: d("The most items (default 8), for a type that holds items.", { type: "integer", minimum: 1, maximum: OUTPUT_LIMITS.items }),
        maxChars: d("The most characters (default 1200), for `text` and `callout`.", { type: "integer", minimum: 20, maximum: OUTPUT_LIMITS.chars }),
        renderings: d("Where it is shown (absent: everywhere): sources on the page and not said aloud, `[\"page\", \"message\"]`.", arr({ enum: [...RENDERINGS] }, { minItems: 1, uniqueItems: true })),
      }, ["type", "title"]) }),
      editions: d(`The versions it makes, 1 to ${OUTPUT_LIMITS.editions}, by id (\`morning\`, \`evening\`).`, { type: "object", propertyNames: { pattern: OUTPUT_ID.source }, minProperties: 1, maxProperties: OUTPUT_LIMITS.editions, additionalProperties: obj({
        title: text("Its title"),
        sections: d("Its sections by default, in order: the id of each, or `{ id, page }` where a new page starts, `page` being true or the title of that page.", arr({ anyOf: [str(), obj({
          id: d("The id of the section.", str()),
          page: d("True, or the title at the top of that page.", { anyOf: [{ const: true }, text("The title of the page")] }),
        }, ["id", "page"])] }, { minItems: 1, uniqueItems: true })),
        required: d("Those the owner cannot leave out.", arr(str(), { minItems: 1, uniqueItems: true })),
        renderings: d("What this edition is made as by default (absent: all of them).", arr({ enum: [...RENDERINGS] }, { minItems: 1, uniqueItems: true })),
      }, ["title", "sections"]) }),
      cut: d("The sections that lose items when the page is too long, the first one first. A section not listed is never cut.", arr(str(), { minItems: 1, uniqueItems: true })),
      custom: d("The sections of the owner's own, which their agent adds. Absent: 3, of any type.", obj({
        max: d("How many; 0: none.", { type: "integer", minimum: 0, maximum: OUTPUT_LIMITS.custom }),
        types: d("Of which types (absent: all).", arr({ enum: [...BLOCK_TYPES] }, { minItems: 1, uniqueItems: true })),
        maxItems: d("The most items of each (default 8).", { type: "integer", minimum: 1, maximum: OUTPUT_LIMITS.items }),
      }, [])),
      renamed: d("The old id of a section, and its id now, so that what the owner chose follows.", { type: "object", propertyNames: { pattern: OUTPUT_ID.source }, additionalProperties: str() }),
    }, ["renderings", "sections", "editions"])),
    knowledge: d("The knowledge of its space (alta-knowledge-0.1): the blocks of the profile its agents may propose, the space blocks another chart declares that they read, and the kinds of documents they write. Only a chart installed per space (an agent or a team chart) declares it.", obj({
      blocks: d(`The blocks its agents may propose, 1 to ${MAX_BLOCKS}. Only the owner confirms a block.`, arr(obj({
        id: d("The block's id, a lower-case word; two charts meet on a block by its id.", str({ pattern: BLOCK_ID.source })),
        scope: d("`space`: the space's, read by every chart of the space that lists it; `chart`: this chart's only (`<chart id>/<id>` in the space).", { enum: [...KNOWLEDGE_SCOPES] }),
        title: text("The block's title, as the owner reads it"),
        hint: text("What the block holds, for the agent and for the owner"),
        ask: text("The question the owner sees for an empty block"),
        max: d(`The longest text, in characters, ${BLOCK_MAX.min} to ${BLOCK_MAX.max} (default ${BLOCK_MAX.default}). Two charts that declare one space block agree on it.`, { type: "integer", minimum: BLOCK_MAX.min, maximum: BLOCK_MAX.max }),
      }, ["id", "scope", "title"]), { minItems: 1, maxItems: MAX_BLOCKS })),
      reads: d(`Space blocks another chart declares, which its agents read, 1 to ${MAX_READS}.`, arr(str({ pattern: BLOCK_ID.source }), { minItems: 1, maxItems: MAX_READS, uniqueItems: true })),
      writes: d(`The kinds of documents its agents write, 1 to ${MAX_WRITES}. On the machine a kind is \`<chart id>.<kind>\`.`, arr(obj({
        kind: d("The kind, a lower-case word.", str({ pattern: KIND_NAME.source })),
        title: text("The kind's title, as the owner reads it"),
        max: d(`The largest text, in bytes, ${BODY_MAX.min} to ${BODY_MAX.max} (default ${BODY_MAX.default}).`, { type: "integer", minimum: BODY_MAX.min, maximum: BODY_MAX.max }),
        fresh: d("How long a document of this kind stays current, `1d` to `365d`; older, it is shown out of date.", str({ pattern: FRESH.source })),
      }, ["kind", "title"]), { minItems: 1, maxItems: MAX_WRITES })),
    })),
    services: d("Services it owns.", arr(ref("service"))),
    uses: d("Services another chart owns, as \"service:<id>\".", arr(str({ pattern: "^service:[a-z][a-z0-9-]{1,31}$" }))),
    models: d("Local models it pulls (the targets of its model.pull repairs).", arr(str())),
    hooks: d("The points where the owner plugs their own commands or text, by id.", { type: "object", additionalProperties: ref("hook") }),
    package: d("Where its files come from: `chart` (default), alta-module (Alta's own scripts), skill (pinned: ref, version, sha256), or data.", { type: "object", properties: { type: d("The package type.", { enum: ["chart", "alta-module", "skill", "data"] }) }, required: ["type"] }),
    mcp: d("The MCP servers it gives its agents (`mcp.<server>.<tool>`), 1 to 8, by server id: each is installed by a generated part `mcp-<server>` (executor `mcp.add`), proven by `mcp { server }`, and removed with the chart.", {
      type: "object", minProperties: 1, maxProperties: MAX_MCP, propertyNames: { pattern: MCP_SERVER.source },
      additionalProperties: obj({
        title: text("What the server gives, in words"),
        from: d("Where it comes from: a pinned npm or PyPI package the runtime starts, or an online address. Alta's own server is never declared: the engine registers it for each instance whose agents allow its tools.", { oneOf: [
          obj({ npm: str({ description: "An npm package name, such as @scope/name." }), version: str({ description: "An exact version: never a range." }) }, ["npm", "version"]),
          obj({ pypi: str({ description: "A PyPI project name." }), version: str({ description: "An exact version: never a range." }) }, ["pypi", "version"]),
          obj({ url: str({ description: "An https address (http only on 127.0.0.1)." }), transport: { enum: [...MCP_TRANSPORTS], description: "streamable-http (default) or sse." } }, ["url"]),
        ] }),
        args: d("A started server only: its arguments, literals or \"$<value>\"; never a secret.", arr(str({ maxLength: 500 }), { maxItems: MAX_MCP_ARGS })),
        env: d("A started server only: its environment, literals, \"$<value>\" or \"secret:<id>\".", { type: "object", propertyNames: { pattern: "^[A-Z][A-Z0-9_]{0,63}$" }, additionalProperties: str({ maxLength: 500 }), maxProperties: 16 }),
        headers: d("An online server only: the headers sent, literals, \"$<value>\" or \"secret:<id>\".", { type: "object", propertyNames: { pattern: "^[A-Za-z][A-Za-z0-9-]{0,63}$" }, additionalProperties: str({ maxLength: 500 }), maxProperties: 16 }),
        secrets: d("What the owner gives at install (a key, a token), 4 at most: typed at the server's step, kept in the runtime's secret store, never in the chart or a value.", { type: "object", maxProperties: MAX_MCP_SECRETS, propertyNames: { pattern: "^[a-z][a-z0-9-]{0,31}$" }, additionalProperties: obj({ label: text("What to paste"), hint: text("Where to find it") }, ["label"]) }),
        tools: d("The tools it gives: when written, an agent's `mcp.<server>.<tool>` must name one.", arr(str({ pattern: MCP_TOOL_NAME.source }), { minItems: 1, maxItems: MAX_MCP_TOOLS, uniqueItems: true })),
        when: d("Only when a value is one of a list.", ref("when")),
        share: d("`space`: registered once per space under `<space>--<server>`, its secrets asked once; another instance of the space uses it with `space.uses`. A chart of space scope only.", { enum: [...MCP_SHARES] }),
      }, ["from"]),
    }),
    plugins: d("The Agent Plugins it gives its agents (alta-chart §10b), 1 to 16, by name: the files of each are in the chart, in `plugins/<name>/`, unchanged. A chart with no agent gives them to the main agent.", {
      type: "object", minProperties: 1, maxProperties: MAX_PLUGINS, propertyNames: { pattern: PLUGIN_ID.source },
      additionalProperties: obj({
        from: d("Where the plugin was taken, when it comes from elsewhere.", obj({ git: str({ pattern: "^https://", description: "The repository's https address." }), commit: str({ pattern: "^[0-9a-f]{40}$", description: "The whole commit." }), path: str({ description: "Its folder in the repository." }), sha256: str({ pattern: "^[0-9a-f]{64}$", description: "The digest of its files (alta.tree/1)." }) }, ["git", "commit", "sha256"])),
        versions: d("The exact version of each package the plugin leaves open: `npm:<package>` or `pypi:<project>`.", { type: "object", propertyNames: { pattern: "^(npm|pypi):.+$" }, additionalProperties: str() }),
        share: d("`space`: its servers are registered once per space, their secrets asked once. A chart of space scope only.", { enum: ["space"] }),
        names: d("Another name here for a skill or a server of the plugin.", obj({ skills: d("By skill (its folder).", { type: "object", additionalProperties: str({ pattern: "^[a-z0-9][a-z0-9-]{0,63}$" }) }), servers: d("By server (its id).", { type: "object", additionalProperties: str({ pattern: MCP_SERVER.source }) }) })),
        asks: d("What to ask for its variables, in words, when the plugin does not say it (alta-plugin §6).", { type: "object", additionalProperties: obj({ label: text("What to give"), hint: text("Where to find it"), secret: { type: "boolean", description: "Kept in the runtime's secret store (default: read from its name)." }, optional: { type: "boolean", description: "It may be left empty." }, server: str({ description: "The plugin's server that takes it, when several could." }) }) }),
        when: d("Only when a value is one of a list.", ref("when")),
      }),
    }),
    space: d(`Installed per space or once per machine, and the roles its agents hold in their space (alta-chart §3b). A ${MACHINE_KINDS.join(", ")} chart is always of the machine scope.`, obj({
      scope: d("`space` (default for an agent or a team chart with no services and no hooks): one instance per space; `machine` (default otherwise): one install per machine; `project` (a module or content chart only): one instance per project of a space, its parts acting in the project's folder.", { enum: [...SCOPES] }),
      roles: d(`The role each of 1 to ${MAX_ROLES} of its agents holds in its space, by role: \`lead\` (the one agent that speaks for the space) or a word of the author's; never \`member\`.`, { type: "object", minProperties: 1, maxProperties: MAX_ROLES, propertyNames: { pattern: SPACE_ROLE.source }, additionalProperties: str({ pattern: "^[a-z][a-z0-9-]{0,31}$" }) }),
      requires: d("Roles another instance of the same space must hold before this one installs.", arr(str({ pattern: SPACE_ROLE.source }), { minItems: 1, maxItems: MAX_ROLES, uniqueItems: true })),
      uses: d("Shared MCP servers of the space that another instance declares (`share: \"space\"`): `mcp:<server>`.", arr(str({ pattern: "^mcp:[a-z][a-z0-9-]{0,27}$" }), { minItems: 1, maxItems: 8, uniqueItems: true })),
      main: d("A role of `roles`: where the machine's main agent holds that role in the space, the agent of the role is the main agent: the instance gives it its skills, automations, flows and Alta tools, and creates no agent.", str({ pattern: SPACE_ROLE.source })),
    }, [], { additionalProperties: false })),
    connects: d("A module chart only: it is a connector (alta-chart §3c). Installing it connects the machine to something of the owner's: a `channel` (read, talk), a `source` (read, send) or an `account` (no direction). A catalog never lists it as a card: it is set up with the machine's connections, and the charts that use it require it.", obj({
      kind: d("What it connects: `channel` (where the agents talk with the owner, or messages they read), `source` (mail, a calendar, a tablet, a drive), `account` (an online service the owner signs in to), `machine` (a part of the machine, what runs on it: a local voice, a local transcription).", { enum: [...CONNECTION_KINDS] }),
      directions: d("What it is used for, each once: a channel `read` and/or `talk`, a source `read` and/or `send`; an account has none (leave it out).", arr({ enum: [...DIRECTIONS] }, { minItems: 1, maxItems: 2, uniqueItems: true })),
    }, ["kind"], { additionalProperties: false })),
    runtime: d("A runtime chart only: the id of the runtime it installs (`alta runtime list`).", str({ pattern: RUNTIME_ID.source })),
    main: d("A system chart only: the runtime's own main agent, which the runtime already has; the chart never creates nor removes it.", obj({
      name: d("Its name: a reference \"$<id>\" to a text value, or a name in English and French.", { anyOf: [str({ pattern: "^\\$[a-z][a-z0-9-]{0,31}$" }), ref("text2")] }),
      requires: d("What its generated part `main` comes after, as a part's `requires`: ids of this chart's parts (the part that sets the main agent up), \"signin:<id>\", \"need:<id>\".", arr(str())),
      roles: d("The role the main agent holds in the space `default`: one entry, `{ \"default\": \"lead\" }`. A chart of `default` that requires that role is satisfied by the main agent.", { type: "object", minProperties: 1, maxProperties: 1, properties: { default: d("The role the main agent holds in `default`, such as `lead`.", str({ pattern: SPACE_ROLE.source })) }, additionalProperties: false }),
    })),
    parts: d("Its units of work, each with plan, apply and check.", arr(ref("part"))),
    proofs: d("How it is proven: installed, ready, alive.", obj({
      installed: d("The checks that say its files and programs are there.", arr(ref("check"))),
      ready: d("The checks that say it works once, end to end.", arr(ref("check"))),
      alive: d("The checks that say it still works, read by the guard loop.", arr(ref("alive"))),
    }, ["ready"])),
    repairs: d("How some failures can be fixed; each may be allowed by the owner.", arr(ref("repair"))),
    extensions: d(`Data for apps, by app id (dotted lower-case words such as \`example.notes\`), ${MAX_EXTENSIONS} at most, each a JSON object of ${EXTENSION_MAX_BYTES / 1024} KB at most: read by the app that knows it, never run, never widening what the chart does. A reader that does not know one leaves it out.`, {
      type: "object", propertyNames: { pattern: EXTENSION_ID.source }, maxProperties: MAX_EXTENSIONS, additionalProperties: { type: "object" },
    }),
    review: d("Alta's review notes.", { type: "object" }),
  }, ["schema", "id", "version", "kind", "title", "summary", "author", "license", "price", "origin", "support"]),
  allOf: [
    // A chart that is soon is only its card (RFC 0019): what it installs and proves comes with its first ready version.
    { if: { properties: { status: { const: "soon" } }, required: ["status"] }, else: { required: ["capabilities", "parts", "proofs"] } },
    { if: { properties: { origin: { const: "community" } }, required: ["origin"] }, then: { required: ["source"] } },
    { if: { properties: { kind: { const: "content" } }, required: ["kind"] }, then: { required: ["extensions"] } },
    { if: { required: ["main"] }, then: { properties: { kind: { const: "system" } } } },
  ],
};
