// The rules of `alta lint`, for humans: every rule id that explain() can give, with the standard it belongs to, the
// space of the documentation it belongs to, what it means and how to fix it. The docs generate the errors page of each
// space from its rules (one anchor per id, never renamed), and the CLI prints the fix and the page under each problem.
//
// This file holds the rules of the protocol (charts, steps and checks, values, needs, the index, attestations,
// runtimes, flows, the state of a machine). An app adds its own rules with `registerRules` (the World app's are in
// world/rules.ts, registered by "@altasystem/sdk/world"), and says where its docs are with `registerSpace`. This file
// imports nothing: the docs scripts read it as it is.

/** The space of the documentation a rule belongs to: the protocol's (the global space), or an app's. */
export type Space = "protocol" | "world";
/** The standard a rule belongs to (its section on the errors page): `chart`, `steps`, `flow`… */
export type RuleStandard = string;
export interface RuleInfo {
  /** The id printed in brackets by `alta lint`, e.g. `step.kind`. */
  id: string;
  standard: RuleStandard;
  /** The space of the docs whose errors page explains it. */
  space: Space;
  /** What the rule says, in one sentence. */
  summary: string;
  /** What to write instead, in one sentence. */
  fix: string;
}

/** Where the docs are published; a protocol rule's page is `${DOCS_URL}/reference/errors#<id with dashes>`. */
export const DOCS_URL = "https://docs.altasystem.ai";
/** The address of each space of the docs; an app registers its own (`registerSpace`). */
const SPACE_URLS = new Map<Space, string>([["protocol", DOCS_URL]]);
/** The specifications each space publishes (by slug), when it is not the protocol's. */
const SPACE_SPECS = new Map<string, Space>();
/** Records where an app's space of the docs is, and the specifications it publishes (`docs/standards/<slug>.md`). */
export function registerSpace(space: Space, url: string, specs: readonly string[] = []): void {
  SPACE_URLS.set(space, url);
  for (const s of specs) SPACE_SPECS.set(s, space);
}
/** The address of a space of the docs (the protocol's when it is not registered). */
export const spaceUrl = (space: Space) => SPACE_URLS.get(space) ?? DOCS_URL;
/** The anchor of a rule on the errors page: `step.kind` → `step-kind`. */
export const ruleAnchor = (id: string) => id.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
/** The page that explains a rule: the errors page of its space. */
export const ruleUrl = (id: string) => `${spaceUrl(ruleInfo(id)?.space ?? "protocol")}/reference/errors#${ruleAnchor(id)}`;
/**
 * The published page of a specification named by its path in the repository (a problem's `guide`):
 * `docs/standards/alta-chart-0.2.md` → `${DOCS_URL}/reference/advanced/specs/alta-chart-0.2`; a specification an app's
 * space publishes is on that space (`<its address>/reference/specs/<slug>`). Any other path: the docs home.
 */
export const guideUrl = (path: string) => {
  const m = /^docs\/standards\/([\w.-]+)\.md$/.exec(path);
  if (!m) return DOCS_URL;
  const space = SPACE_SPECS.get(m[1]);
  return space ? `${spaceUrl(space)}/reference/specs/${m[1]}` : `${DOCS_URL}/reference/advanced/specs/${m[1] === "README" ? "" : m[1]}`;
};

// The closed list of core/steps/step.ts STEP_KINDS, written out: this file is read by the docs scripts as is
// (no import). tests/cli-polish.test.ts checks the two agree.
const STEP_KINDS = "manual, choice, check, action, command, link";
type Row = [id: string, summary: string, fix: string];
const rows = (standard: RuleStandard, list: Row[]): RuleInfo[] => list.map(([id, summary, fix]) => ({ id, standard, space: "protocol", summary, fix }));

/** The rules of the protocol, then those an app registered. */
export const RULES: RuleInfo[] = [
  ...rows("file", [
    ["file.found", "The path given to `alta lint` does not exist.", "Check the spelling of the path, relative to the folder you run the command from."],
    ["file.json", "The file is not valid JSON.", "Look for a missing comma, a trailing comma or an unclosed quote near the position printed."],
    ["file.shape", "The file is JSON but not the shape its schema expects.", "Start again from the skeleton (`alta chart new`, or the one of the app that reads the file) and compare."],
    ["file.object", "The document is not a JSON object.", "Put the content in braces: `{ \"schema\": …, … }`."],
    ["file.schema", "The `schema` field is missing or names an unknown standard.", "Write the schema of the file, e.g. `\"schema\": \"alta.chart/0.2\"`."],
    ["env.chart-folder", "A chart was checked without its folder, so the files it names are not checked.", "Run `alta lint <chart folder>` on the folder that holds chart.json."],
    ["core", "A problem the rule table does not know yet: the validator's message is printed as is.", "Read the message and the field; if it is unclear, open an issue with the file."],
  ]),
  // The steps and checks of an install plan, of a chart's proofs and of any file that holds steps (core/steps/).
  ...rows("steps", [
    ["step.id", "A step `id` is missing or malformed.", "Give the step a short lower-case id, unique in its list of steps, e.g. `\"id\": \"read\"`."],
    ["step.kind", "The step's `kind` is missing or misspelled, or is a kind of an app that is not registered here.", `Write \`"kind"\` with one of: ${STEP_KINDS}, or a kind the app that reads the file registers (the hint lists them).`],
    ["step.host", "The step's `host` is not a host condition.", "Use local, hosted, hosted-free or hosted-paid, or leave `host` out: the step then exists everywhere."],
    ["step.per-os", "A per-system table (`cmd`, `open`, `run`) misses a system the steps support.", "Give a value for every system listed in `support.platforms`."],
    ["step.os", "The step names a system the engine does not know.", "Use macos, linux or windows in `os`."],
    ["step.open-https", "A link step opens something other than an https address.", "Write a full `https://` address in `open`."],
    ["step.run-executor", "The step runs an executor that is not in the closed list.", "Use an executor of the closed list in `run.do`."],
    ["step.run-os", "The executor does not run on one of the systems of the step.", "Restrict the step with `os`, or use an executor that runs there."],
    ["check.type", "The check names a type neither the protocol nor a registered app knows, so the step could never be proven. A check type an app adds is known only where that app registered it.", "Use a check type of the closed list, e.g. `\"check\": { \"type\": \"bin\", \"name\": \"codex\" }`; for an app's check type, import the entry the message names before checking (or check the file with that app's own command)."],
    ["check.signin", "A `signin` check must name the sign-in tool it proves: `tool` (claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud, practice), or `mind` (claude or codex), not both.", "Write `\"check\": { \"type\": \"signin\", \"tool\": \"gh\" }`."],
    ["signin.tool", "`signin.cli` names a tool that is not in the closed table of sign-in tools of this version.", "Use `\"tool\"`: claude, codex, gh, openai, voyage, gemini, elevenlabs, antigravity, postgres, wacli, rmapi, plaud or practice. A new tool is added in the engine's code, never by a pack."],
    ["signin.flow", "The tool does not offer this flow (`link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser`).", "Pick a flow the tool offers: the message lists them, and the reference page has the table."],
    ["signin.hosts", "A flow that shows a link must declare the hosts its link may point at, each one a host the tool itself uses; a flow without a link takes no hosts.", "Write `\"hosts\": \"claude.ai,platform.claude.com\"` with hosts from the tool's list, or remove `hosts`."],
    ["signin.token", "The `secret` flow takes the token from a secret input of the step, and only that flow takes a token.", "Add `\"inputs\": [ { \"id\": \"token\", \"kind\": \"secret\", … } ]` and `\"token\": { \"input\": \"token\" }`, or remove `token`."],
    ["signin.proof", "A sign-in step is proven by a `signin` check of the same tool, never by the run alone.", "Add `\"check\": { \"type\": \"signin\", \"tool\": \"<the same tool>\" }` to the step."],
    ["check.model", "A `model` check must name the mind the runtime should think with.", "Write `\"check\": { \"type\": \"model\", \"mind\": \"claude\" }` (`claude`, `codex`, `gemini`, `antigravity` or `local`)."],
    ["step.manual-reason", "In 0.3 a manual step says why only the owner can do it, so \"I did it\" never stays on a step the machine could do.", "Add `\"human\"`: speak, approve, device, external, judge or before; or give the step a `run` and a `check`."],
    ["step.human", "`human` is not one of the reasons the standard knows.", "Use speak, approve, device, external, judge or before."],
    ["step.proven-by", "`provenBy` names a step that is not in this list of steps, makes a loop, ends on a step without a proof, or sits on a step that has its own check.", "Name a step of the same list that has a `check` (or whose kind comes with its proof, a kind an app registers), and remove the step's own `check`."],
    ["step.words", "`cta` (the verb of the step's button) or `lead` (its one sentence) is empty, too long (32 and 200 characters), not a text, or a `cta` sits on a step without a `run`.", "Write `\"cta\": { \"en\": \"Start clean\", \"fr\": \"Repartir de zéro\" }` (one to three words) and `\"lead\"` as one sentence, on a step with a `run`."],
    ["step.run-card", "A manual step may carry a helper `run` only if it changes nothing (an executor without a plan card).", "Use a helper such as `mac.open-pane` or `app.open`, or make the step an `action`."],
    ["step.inputs", "`inputs` is malformed: not a list, an input id malformed or repeated, a label without English, or inputs on a step that runs nothing.", "Write `\"inputs\": [ { \"id\": \"name\", \"kind\": \"text\", \"label\": { \"en\": \"…\", \"fr\": \"…\" } } ]` on a step with a `run`."],
    ["step.input-kind", "An input has an unknown kind, a field its kind does not take, a default of another kind, or does not fit the executor argument it feeds.", "Use text, choice, email, path, time, number, boolean or secret, with the fields of that kind, and an input of the argument's kind."],
    ["step.input-ref", "A reference in `run.args` names an input the step does not have, an answer is not written `answers.<key>`, or an input is neither used nor saved.", "Write `{ \"input\": \"<id of an input of this step>\" }` or `{ \"answer\": \"answers.<key>\" }`, and feed every input to an argument (or `saves` it)."],
    ["step.input-get", "`get` says where a value is made when another site makes it: an https:// page (no user, no port, 300 characters at most) shown as a button, and what to do there.", "Write `\"get\": { \"url\": \"https://t.me/BotFather\", \"how\": { \"en\": \"Send /newbot to BotFather, then copy the token it gives.\", \"fr\": \"…\" } }`."],
    ["step.input-not", "`not` lists values a text field refuses although they fit (names kept for something else): a list of texts and the sentence the field says, on a text input only.", "Write `\"not\": { \"values\": [\"alta\"], \"why\": { \"en\": \"This name is kept for Alta itself. Pick another one.\", \"fr\": \"…\" } }` on a `text` input."],
    ["step.input-secret", "A secret stays between the owner and their machine: never prefilled, kept, shown or written in a file, and it only feeds an argument the executor declares secret.", "Remove `default`, `from`, `saves` and `pattern` from a secret input, bind it to the executor's secret argument, and never write a key or a token in the file."],
    ["check.bin", "A `bin` check must name a program.", "Write `\"check\": { \"type\": \"bin\", \"name\": \"codex\" }`."],
    ["check.permission", "A `permission` check must name a permission of the runtime's app.", "Write `\"name\"`: microphone, speech, accessibility, screen, notifications, camera or location."],
    ["check.channel", "A `channel` check must name a channel, and its `state` is configured, paired or default.", "Write `\"check\": { \"type\": \"channel\", \"id\": \"telegram\" }`."],
    ["check.account", "An `account` check must name a service it knows, and a scope of that service.", "Write `\"check\": { \"type\": \"account\", \"service\": \"google\", \"scope\": \"gmail\" }` (scope gmail, calendar, search_console, analytics or gmail_send, or none)."],
    ["check.backup", "A `backup` check takes `maxAgeHours` (a number of hours) and `restoreTested` (true).", "Write `\"check\": { \"type\": \"backup\", \"maxAgeHours\": 26 }`."],
    ["check.host", "A `host` check must say the mode: local or hosted.", "Write `\"check\": { \"type\": \"host\", \"mode\": \"hosted\" }`."],
    ["check.alert", "An `alert` check's `provider`, when given, is a provider that can alert by itself (`telegram`); absent, the check passes for any usable alert channel.", "Write `\"check\": { \"type\": \"alert\" }`, or `{ \"type\": \"alert\", \"provider\": \"telegram\" }` for one provider."],
    ["check.transcription", "A `transcription` check says where voice notes are transcribed: `local: true` (on the machine) is the only form today.", "Write `\"check\": { \"type\": \"transcription\", \"local\": true }`."],
    ["check.embeddings", "An `embeddings` check must name the provider of the memory's embeddings: `ollama` (on the machine), `openai` or `voyage`.", "Write `\"check\": { \"type\": \"embeddings\", \"provider\": \"ollama\" }`."],
    ["check.flow-secret", "A `flow-secret` check must name the secret, as the flow's service names it.", "Write `\"check\": { \"type\": \"flow-secret\", \"name\": \"SMTP_PASSWORD\" }`."],
    ["check.rerank", "A `rerank` check must name the provider of the need `rerank`: `voyage-rerank` or `memory-order`.", "Write `\"check\": { \"type\": \"rerank\", \"provider\": \"voyage-rerank\" }`."],
    ["check.memory", "A `memory` check takes `provider` (the provider of the memory's embeddings: `ollama`, `openai` or `voyage`) and `upkeep` (`true`), both optional.", "Write `\"check\": { \"type\": \"memory\" }`, or add `\"provider\": \"ollama\"` or `\"upkeep\": true`."],
    ["check.disk", "A `disk` check must say how much room is left at least: `minFreeGb`, in gigabytes (1000 at most).", "Write `\"check\": { \"type\": \"disk\", \"minFreeGb\": 5 }`."],
    ["check.automations", "An `automations` check must say what it reads: `state`, `current` or `allowed`.", "Write `\"check\": { \"type\": \"automations\", \"state\": \"current\" }`."],
    ["check.database", "A `database` check must name the provider of the need `database` (`postgres-own` or `postgres-existing`); `feature`, when given, is `vector`, and `name` a database name.", "Write `\"check\": { \"type\": \"database\", \"provider\": \"postgres-own\" }`, or add `\"feature\": \"vector\"` or `\"name\": \"gbrain\"`."],
    ["check.part", "A `part` check must name a part of the Alta install, and its `inputs` (when given) are `model`, `channel`, `embeddings`, `rerank` or `database`, each a word or `need:<id>`.", "Write `\"check\": { \"type\": \"part\", \"id\": \"memory\" }` (machine, mind, tools, memory, agents, map, modules or upkeep), or `{ \"type\": \"part\", \"id\": \"agents\", \"inputs\": { \"channel\": \"need:channel\" } }`."],
    ["check.all", "An `all` check lists 1 to 16 checks that must all pass, in one list: none of them is `all`, and each is a valid check of its own.", "Write `\"check\": { \"type\": \"all\", \"of\": [{ \"type\": \"bin\", \"name\": \"ollama\" }, { \"type\": \"model\", \"mind\": \"local\" }] }`; put the checks of an inner `all` in the outer list."],
    ["check.chart", "A `chart` check takes `value` or `need` (an id of that chart), one of them and without `version`: it passes when the chart's release holds that answer.", "Write `\"check\": { \"type\": \"chart\", \"id\": \"<chart>\", \"value\": \"<value id>\" }` (or `\"need\": \"<need id>\"`), with an id the chart declares."],
    ["step.saves", "`saves: \"values.<id>\"` writes a value of a chart's release: only a step the engine generates from a chart has it.", "Keep an app's answer in `\"saves\": \"answers.<key>\"`; a value of a chart is asked by its own generated step `value-<id>`."],
    ["step.selector", "`selector` says which selector a step generated from a chart comes with: the engine sets it, a file never does.", "Remove `selector`; a guide names the step by its id or by a selector in `only`."],
    ["choice.recommended", "A choice step shows \"Recommended\" on more than one of its choices on a host, or on a choice that cannot be picked there (greyed by `off`, or by `resources` on the smallest machine).", "Keep `\"recommended\": true` on one choice only, one that can be picked on every host and every machine where the step shows."],
    ["choice.host", "A choice names a host the engine does not know.", "Use local, hosted, hosted-free or hosted-paid in the choice's `host`."],
    ["choice.off", "A choice's `off` names an unknown host, or gives its reason without English and French.", "Write `\"off\": { \"host\": \"hosted-free\", \"why\": { \"en\": \"…\", \"fr\": \"…\" } }`."],
    ["choice.soon", "A choice's `soon` is not true or false.", "Write `\"soon\": true` on a choice that is announced and cannot be picked yet, or leave it out."],
    ["choice.icon", "A choice's `icon` is not a name.", "Write a name of lower-case letters, digits and dashes, such as `\"icon\": \"telegram\"`; a name the interface does not know shows the first letter of the label."],
    ["resources.field", "`resources` is not an object of known resources, or is empty.", "Name at least one of cpu, memory, disk, gpu or arch, e.g. `\"resources\": { \"memory\": \"16Gi\" }`."],
    ["resources.cpu", "`resources.cpu` is not a number of cores.", "Write cores as `4`, `\"4\"` or `\"500m\"` (half a core), at most 1024."],
    ["resources.memory", "`resources.memory` is not a quantity of memory.", "Write a quantity like Kubernetes: `\"16Gi\"`, `\"512Mi\"` (binary) or `\"16G\"` (decimal)."],
    ["resources.disk", "`resources.disk` is not a quantity of free disk.", "Write a quantity like Kubernetes: `\"20Gi\"`, the free space needed on the volume of the owner's home."],
    ["resources.gpu", "`resources.gpu` only takes `true`.", "Write `\"gpu\": true` for a GPU the models can use, or leave it out."],
    ["resources.arch", "`resources.arch` is not a list of processor families.", "Write `\"arch\": [\"arm64\"]` (Apple Silicon and other ARM processors) or `[\"x64\"]`."],
    ["choice.none-on-host", "On a host, or on the smallest machine, every choice of the step is greyed: the owner could not go on.", "Leave at least one choice without `off` or `resources` there, such as a sign-in to a subscription."],
    ["step.run-args", "The step gives its executor an argument it does not take, or a value outside its list.", "Give only the arguments the executor takes, e.g. `\"run\": { \"do\": \"llm.signin\", \"args\": { \"mind\": \"claude\" } }`."],
  ]),
  ...rows("support", [
    ["support", "The `support` block is malformed.", "Write `\"support\": { \"platforms\": [ { \"os\": \"macos\" } ] }`."],
    ["support.platforms", "`support.platforms` is missing or names an unknown system.", "List the systems, e.g. `[{ \"os\": \"macos\" }, { \"os\": \"linux\" }]`."],
    ["support.hosted", "The `hosted` value does not match the systems or the notes.", "Use ok (needs linux), limited (needs a linux note) or no."],
    ["support.needs", "`support.needs` names an unknown need.", "Use a need from the closed list, or remove it."],
    ["support.notes", "A note is given for a system that is not supported.", "Only write notes for the systems of `support.platforms`."],
  ]),
  ...rows("chart", [
    ["chart.core", "A field of an Agent Chart is missing, unknown, or does not hold what it should.", "Write what the message says at the place it names; the core page lists every field."],
    ["chart.schema", "An Agent Chart must say `alta.chart/0.2`.", "Write `\"schema\": \"alta.chart/0.2\"` at the top of chart.json."],
    ["chart.unknown-key", "A key the object does not have (a typo is never ignored).", "Check the spelling against the list the message gives, or move a note to `\"$comment\"`."],
    ["chart.id", "The chart name is malformed, reserved, or differs from the folder name.", "Use 2 to 41 lower-case letters, digits and dashes, and name the folder after it. The names tests, docs and index are reserved; names starting with a reserved prefix (alta-, core-, claude-, official-, or a runtime's name and a dash) are kept for official charts."],
    ["chart.version", "The version is not semver.", "Write a version such as `\"0.1.0\"`."],
    ["chart.kind", "The kind is unknown, or the chart lacks a section its kind must have (or has one it must not).", "Leave it out: it is worked out from what the chart holds. A chart of the engine writes module, package, system, runtime, content or bundle, with the sections the message names (a content chart carries one extension at least)."],
    ["chart.status", "`status` is not ready, draft or soon.", "In `ai.altasystem.store`, write `\"status\": \"draft\"` while it is worked on, `\"soon\"` to announce it before it is ready, or leave it out."],
    ["chart.soon", "A chart announced with `\"status\": \"soon\"` has no icon: a library lists it with its name, its sentence and its icon.", "Add a small picture, `assets/icon.png`."],
    ["chart.texts", "A text is missing its English or its French in an extension: what a service is for, the title of a part, a proof or an event.", "Write `{ \"en\": \"…\", \"fr\": \"…\" }`, or remove an optional text."],
    ["chart.texts-address", "A text of the chart speaks to the reader: tu or vous in French (tu, te, t', ton, ta, tes, toi, vous, votre, vos: an error), you or your in English (a warning). The tone belongs to the journey that shows the chart, never to the chart.", "Write it for nobody: \"Un agent qui écrit chaque matin\", not \"qui t'écrit\"; \"An agent that writes every morning\", not \"that writes to you\". The journey (`alta.onboarding`) says tu or vous in its own words."],
    ["chart.author", "The chart needs an author.", "Add `\"author\": { \"name\": \"…\" }`."],
    ["chart.license", "The chart needs a license.", "Add `\"license\"`, e.g. `\"MIT\"`."],
    ["chart.price", "The price is malformed, or the chart carries its amount.", "In `ai.altasystem.store`, write `\"price\": \"paid\"`, or leave it out: free by default. The amount lives in the catalog."],
    ["chart.origin", "The origin is unknown.", "Use alta or community."],
    ["chart.privacy", "`privacy` is not `personal` or `shareable`, or this kind of chart has no privacy.", "In `ai.altasystem.store`, write `\"privacy\": \"shareable\"` when it may be published; `personal` is the default. On an agent, team, module, package or skill chart only."],
    ["chart.privacy-secret", "A shareable chart holds something that looks like a secret (a key, a password, a token), or a file of secrets (`.env`, `.npmrc`, a private key, a key store).", "Remove it: a secret goes in a sign-in, never in a chart or its files. Or keep the chart personal."],
    ["chart.privacy-token", "A shareable chart holds a long token-shaped string (letters and digits mixed, 32 characters or more).", "Remove it, or keep the chart personal (`\"privacy\": \"personal\"`)."],
    ["chart.privacy-home-path", "A shareable chart holds an absolute path in someone's home folder (`/Users/<name>`, `/home/<name>`).", "Write `~/…` instead: it is the home of whoever installs it."],
    ["chart.privacy-email", "A shareable chart holds an e-mail address.", "Remove it, or use an address at example.com (or a .invalid domain) in an example."],
    ["chart.privacy-keyword", "A shareable chart holds a word of your private keyword list (`~/.config/alta/privacy-keywords.txt`).", "Remove what is personal from the field or file named, or keep the chart personal. The word itself is never printed."],
    ["chart.locality", "`locality` is not `local`, `local-first` or `cloud`, or a content chart says it (or lists online services).", "Write one of the three words; on a content chart, remove `locality` and `external`: it is local by construction."],
    ["chart.locality-floor", "The chart says it is more local than what it names allows: an executor, a sign-in, a model or a channel reaches the network.", "Say the level the message names, or remove what reaches the network (the message lists each field)."],
    ["chart.locality-local", "`local`, but a service is used at run time.", "Say `local-first` (when that service is an optional extra, `\"required\": false`) or `cloud`; or, when it is only a download, write `\"phase\": [\"install\"]`."],
    ["chart.locality-first", "`local-first`, but a service is required at run time, or nothing uses the network at run time.", "Say `cloud` when it cannot work without that service, or mark the service `\"required\": false`; say `local` when nothing goes online."],
    ["chart.locality-cloud", "`cloud`, but no service is required at run time (a warning).", "Say `local-first`, or list the services it cannot work without (`\"required\"` defaults to true)."],
    ["external.service", "An online service is malformed: its id, name, purpose (English and French), phase or account; an id used twice; more than 24 services.", "Write `{ \"id\", \"name\", \"purpose\": { \"en\", \"fr\" }, \"hosts\", \"phase\": [\"run\"] }`, with `account` none, free or paid."],
    ["external.hosts", "A host of a service is not a lower-case host name, or has a port, a path, an IP address, a second wildcard, or a wildcard on a public suffix.", "Write host names only, such as `api.example.com` or `*.example.com` (https is implied), 1 to 16 per service."],
    ["external.homepage", "A service's homepage is not an https address, or carries credentials.", "Write `https://…` with no user name or password in it."],
    ["external.signin", "A service names no sign-in of this chart, or a sign-in reaches hosts no service covers.", "Name a sign-in of `signins` in `signin`, or declare a service in phase run with the hosts the message lists."],
    ["external.undeclared", "Something the chart names reaches the network (a part, a repair, a model, a channel, a skill download) and no service covers its phase and hosts.", "Add a service to `external.services` with the phase and the hosts the message lists (and the same `when`, if it depends on a value)."],
    ["external.data", "A run-time service does not say what leaves the machine, or `data` is malformed.", "Write `data` with prompts, files, messages, contacts, calendar, audio, images, location, identifiers, usage or browsing; `[\"none\"]` alone when nothing of the owner's leaves."],
    ["external.when", "A service's `when` names an unknown question or an answer that question does not have.", "Name a choice or boolean question of the chart and answers it has."],
    ["chart.homepage", "`homepage` is not an https address, or carries credentials.", "Write `https://…` with no user name or password in it."],
    ["chart.keywords", "`keywords` has more than 8 words, a malformed word, or a word twice.", "Write up to 8 lower-case words with dashes, such as `\"video\"`, `\"morning-brief\"`."],
    ["chart.categories", "`categories` is empty, has more than 3, a duplicate, or a word outside the list.", "Pick 1 to 3 of assistant, writing, research, media, home, work, developer, system."],
    ["chart.icon", "`assets/icon.png` is larger than 256 KB, or `icon` names something that is not a picture of the chart.", "Put a small picture in `assets/icon.png`; there is no field to write."],
    ["chart.previews", "`previews` is empty or has more than 6 entries, or a preview's file is not a .png or .webp picture (512 KB at most) or an .opus or .mp3 sound (1 MB at most, about 30 seconds) of the chart folder.", "List 1 to 6 previews, each `{ \"file\": \"previews/morning.png\", \"caption\": { \"en\": …, \"fr\": … } }` with a file of the folder; never SVG or an address. Add `when` to follow a choice."],
    ["chart.personalize", "`personalize` names no .md file of the chart, a file that is empty or longer than 4,000 characters, or an agent that is not the chart's or cannot read and write a file; or it is on a bundle or on a chart installed in a project.", "Write `{ \"about\": \"personalize/about.md\" }` with a file that says what the chart does by default and what the agent should learn; leave `agent` out for the machine's main agent, or name an agent of the chart whose tools allow fs.read and fs.write."],
    ["chart.output", "`output` has an unknown key or a missing part, a section of an unknown block type, a list that names a section or a rendering it does not have, a limit out of bounds, a theme that loads something from outside; or an automation's `edition` is not one of its editions, or runs with an agent that cannot write a file and run a command.", "Start from `{ \"renderings\": [\"message\"], \"sections\": { \"news\": { \"type\": \"list\", \"title\": { \"en\": \"News\", \"fr\": \"Actualités\" } } }, \"editions\": { \"daily\": { \"title\": { \"en\": \"Digest\", \"fr\": \"Sélection\" }, \"sections\": [\"news\"] } } }`, and add `page` for a PDF. The message names the field."],
    ["chart.changes", "`changes` is missing its English or its French.", "Write what changed in this version as `{ \"en\": \"…\", \"fr\": \"…\" }`."],
    ["chart.license-spdx", "`license` is not an SPDX identifier or expression (a warning).", "Write an SPDX identifier such as `MIT` or `Apache-2.0`, an expression such as `MIT OR Apache-2.0`, or `LicenseRef-<name>` for your own terms."],
    ["chart.path","A path is absolute, has `..`, leaves the folder, or names a file the folder does not have.", "Write a relative path with `/`, inside the chart folder."],
    ["chart.size", "A file or the whole chart is too large.", "Keep chart.json and each text file under 256 KB, the folder under 20 MB."],
    ["chart.no-template", "An extension holds a template mark (double braces, a dollar brace or an angle percent): marks are for instructions and prompts only.", "Use an answer by writing `\"$<question>\"` as the whole string of the field."],
    ["chart.render-name", "An agent file holds a render mark (a name between double braces) that is not a render name.", "Use `{{owner}}`, `{{language}}`, `{{timezone}}` or `{{answers.<question>}}`. A chart with the extension `ai.altasystem.engine` may also use home, space, space_title, project, project_title, project_path, agents, engine, os_repo, model_primary, template_ref, telegram_group and telegram_topic."],
    ["chart.render-engine", "An agent file of a community chart holds an engine render mark (agents, engine, os_repo, model_primary, template_ref, telegram_group, telegram_topic): only a machine the engine set up gives it a value, elsewhere the mark stays as written (a warning).", "Use the marks every machine fills (owner, language, timezone), or write the text without the mark."],
    ["chart.render-skill", "A skill file of the chart holds a render mark (owner_display, language…): a skill is copied as it is, so the mark reaches the agent as written (a warning).", "Write the words instead of the mark, such as \"the owner\"; a mark is replaced only in the instructions of an agent and in a prompt."],
    ["chart.value-kind", "A question has an unknown kind, is a secret, or is malformed.", "Use text, choice, time, number or boolean as the `type` of the question; `email` and `path` are the `kind` of the question in the extension `ai.altasystem.engine`. A secret is asked by the plugin that needs it (`asks`)."],
    ["chart.value-secret", "A value's default looks like a secret.", "Remove the default: a value is never a secret."],
    ["chart.value-from", "`from` names an unknown key, or a question the chart does not have.", "Use `values.<id>` (another text value of the chart), `answers.<key>` (slug, language, timezone, display_name, channel, embeddings, default_model) or `owner.<key>` (slug, display_name, language, timezone, mind, channel)."],
    ["chart.value-suggest", "`suggest` names an unknown source, or is on a value that is not a text or has a default.", "Use `computer.first_name`, `computer.full_name`, `answers.<key>` or `owner.<key>` on a text value without `default`; to answer with no question, use `from`."],
    ["chart.value-ideas", "`ideas` names something this machine cannot list, or is on a value that is not a text.", "Write `\"ideas\": { \"folders\": \"remarkable\" }` (or `ipad`), or `\"$<id>\"`, a choice value of the chart whose choices name a tablet; or `{ \"agents\": true }`."],
    ["chart.need-kind", "A need has no kind the engine knows, a kind that contradicts its id, or a reference names a need of another kind (in a proof: `\"need:<id>\"` as a check argument that does not take every provider of that need, such as `model { mind: \"need:channel\" }`); a warning when `kind` repeats what the id already says.", "Name the need after its kind: `model` and `channel` in the core; `browser`, `embeddings`, `rerank`, `database`, `speech` or `transcription` in the extension `ai.altasystem.engine`; `model-deep`, `channel-alerts` for a second one. In a proof, the engine calls a model a mind: `{ \"type\": \"model\", \"mind\": \"need:mind\" }`."],
    ["chart.need-accept", "`accept` or `prefer` names a provider that is not of the need's kind.", "Use providers of the closed list: a model claude, codex, gemini, antigravity, local; a channel telegram, whatsapp, slack, discord, inbox; a browser agent-chrome, vm-chromium, owner-chrome; embeddings ollama, openai, voyage; a ranking memory-order, voyage-rerank; a database postgres-own, postgres-existing; speech qwen3-tts, openai-speech, elevenlabs-speech; transcription whisper, openai-transcription."],
    ["chart.need-feature", "`features` names something no provider of that kind can offer.", "Use a model's tools, vision, long-context, json; a channel's push, reply, files, voice, buttons; a browser's downloads, uploads, headful; a database's vector. Embeddings, a ranking, speech and transcription have no feature in this version."],
    ["chart.need-sites", "A browser need's `sites` are not host names (a wildcard, a scheme, a path, an address), are more than 8, repeat one, or `sites` is on a need that is not a browser; a warning when a browser need lists no site.", "Write `\"sites\": [\"mail.google.com\"]`: the host names where the agent must be signed in, one per site, in lower case."],
    ["chart.need-pin", "`model` is on a channel, is not provider/model of a known provider (anthropic, openai, google, ollama), or comes with `accept`.", "In `needs.model` of the extension `ai.altasystem.engine`, pin a model with `\"model\": \"anthropic/<model>\"` alone, or list providers with `accept`, not both."],
    ["chart.need-tier", "`strength` is on a need that is not a model, is not one of light, mid, strong, strongest, or comes with a pinned `model`.", "Write `\"model-reviewer\": { \"strength\": \"strong\" }`; with a pinned `model`, leave `strength` out (or remove `model` to let the owner pick the provider)."],
    ["chart.need-unreachable", "No provider has everything the need asks (an error); or none fits a reference machine the chart supports (a warning).", "Ask for less (fewer features, a wider accept), or support a bigger machine."],
    ["chart.need-from", "A need asked by a value (`from`) names no choice value of the chart, has an answer that is neither `none` nor a provider of its kind with its `features`, is a mind, a browser or a database, or also says how to pick a provider (`accept`, `prefer`, `default`, `reuse`, `optional`).", "Write `\"channel\": { \"from\": \"$audio-channel\" }`, where each choice of `audio-channel` is `none` or a provider (`telegram`, `slack`), and leave the other keys out: the choices are the list."],
    ["chart.need-instead", "(warning) A choice picks a provider (claude, codex, local; telegram, none), or is prefilled from `answers.default_model` or `answers.channel`: it replays a need by hand.", "Write `\"needs\": { \"model\": {} }` or `{ \"channel\": {} }` and drop the question; to ask in the words of the chart, keep it and name it in the need, in the extension `ai.altasystem.engine`: `\"channel\": { \"from\": \"$<question>\" }`."],
    ["chart.need-default", "(warning) A need writes a default: `reuse: \"owner\"` or `optional: false`.", "Leave the default out: `{}` already means any provider, the owner's own choice."],
    ["chart.need-apart", "A need's `apart` names no other need of the chart, a need of another kind, a need itself kept apart, or an optional need while this one is not.", "Name the need this one must not share a provider with, of the same kind and always there: `\"model-second\": { \"optional\": true, \"apart\": \"model\" }` in `extensions[\"ai.altasystem.engine\"].needs`."],
    ["chart.need-default-provider", "A need's `default` is not one of its candidates (a provider of its kind, inside `accept`), or comes with `model`.", "Write a provider id of the need's kind that `accept` allows, such as `\"embeddings\": { \"default\": \"ollama\" }`; with a pinned `model`, leave `default` out."],
    ["chart.value-default", "A default does not fit its own kind, pattern or bounds.", "Write a default the owner could have typed."],
    ["chart.ref-unknown", "`$name` is not a question of the chart, or `need:<id>` is not one of its needs.", "Add the question to `questions` or the need to `needs`, or fix the name."],
    ["chart.ref-kind", "The type of the question does not fit the argument it feeds.", "Use a question of the type the executor takes (a choice inside its list for a closed list)."],
    ["chart.when", "`when` names an unknown question or an answer it does not have, or a need and a provider not of its kind, or a question asked for the answer of one that has a `when` itself.", "In the core, write `\"when\": { \"<question>\": \"<answer>\" }`. In an extension, write `\"when\": { \"value\": \"<question>\", \"is\": [ \"<answer>\" ] }`, or `\"when\": { \"need\": \"mind\", \"is\": [ \"local\" ] }`."],
    ["chart.range", "A version range is not in the grammar.", "Write `\">=0.1.0 <1.0.0\"`, `\"^1.2.0\"` or `\"~1.2.0\"` (no `||`, `*` or `x`)."],
    ["chart.requires-cycle", "Charts require each other, or a chart requires itself.", "Remove one of the requirements."],
    ["chart.capabilities", "The rights a chart asks of the server hold forge, pay or projects.", "Remove the step the message names: no chart may ask for them."],
    ["chart.tool", "`tools` or `deny` names a tool that is not an Alta tool (a runtime's own name, such as `read` or `exec`), or names a knowledge tool or `thread.open` or `thread.read` by its MCP name (`mcp.alta.knowledge_read`, `mcp.alta.thread_open`).", "Write a tool of the core (`fs.read`, `fs.write`, `shell.run`, `web.browse`, `channel.send`, `agent.send`, `mcp.<server>.<tool>`…), or, in `agents.<agent>.tools` of the extension `ai.altasystem.engine`, another Alta tool: `knowledge.read`, `thread.open`… (alta-runtime §6). The message names the one to write."],
    ["chart.tools-floor", "A community agent is allowed a tool of the floor list.", "Remove the tools of the floor (`shell.session`, `agent.spawn`, `runtime.admin`, `devices.use`, `secrets.use`, `computer.use`, `phone.see`, `phone.act`) from its tools."],
    ["chart.exec-alta", "An exec allowlist outside Alta's own charts, or a program outside the agent's folder.", "Remove `exec`: an agent of any other chart runs commands with `shell.run`, when its owner lets it."],
    ["chart.signin-use", "A sign-in does not use a connection executor.", "Use signin.cli, setup.other-signin, channel.connect, channel.pair-approve, connector.connect, tablet.pair or flow.secret."],
    ["chart.signin-secret", "A sign-in writes a secret argument.", "Remove it: the generated step asks the secret in a password field."],
    ["chart.signin-hosted", "A required sign-in cannot be done hosted, though the chart says it works hosted.", "Pick a flow without a terminal or a screen (link-code, device-code), make it optional, or say `\"hosted\": \"limited\"` in `support`."],
    ["chart.agent", "An agent lacks its instructions, or names a missing file.", "Write `\"instructions\": \"AGENTS.md\"`, the path of a file of the chart, or a list of paths."],
    ["chart.skill-unlisted", "A skill of the chart is given to no agent.", "Give its plugin to the agent that uses it: `\"agents\": { \"writer\": { \"plugins\": [\"tone\"], … } }`, or leave `plugins` out to give every plugin."],
    ["chart.main-kind", "`main` on a chart that is not of kind `system`, or a system chart with a part of its own with the id `main`.", "Only a system chart describes the runtime's own main agent (an agent or team chart declares its agents in `agents`); the part id `main` is the one `main` generates: choose another id."],
    ["chart.main-name", "`main` is not `{ \"name\": … }`, or its `name` is neither a Text with English nor a reference to one text value.", "Write `\"main\": { \"name\": \"$name\" }` with a question `name` of type `text`."],
    ["chart.main-role", "`main.roles` is not one entry `{ \"default\": \"<role>\" }`: another space is named, or the role is not a word (or is `member`).", "Write `\"main\": { \"name\": \"$name\", \"roles\": { \"default\": \"lead\" } }`: the main agent holds that role in the space default."],
    ["chart.mcp", "An MCP server of a plugin is malformed: its id, where it comes from (an npm or PyPI package at an exact version, an https address), its arguments, variables or headers; or a chart of a kind that installs none has one.", "Fix `mcp.json` in the plugin, in the format of Agent Plugins, and give the version of its package in the chart: `\"plugins\": { \"linear\": { \"versions\": { \"npm:@scope/linear-mcp\": \"1.2.0\" } } }`."],
    ["chart.mcp-alta", "An MCP server names Alta's own (`from: { alta }`, or the id `alta`), which no chart declares: the engine registers it for each instance whose agents allow its tools; or a server id starts with `alta-`, or an agent names `mcp.alta-<…>.<tool>` (the runtime name of an instance's Alta server).", "Remove the server and allow `mcp.alta.<tool>` (or the Alta tool) on the agent: the generated part `alta` connects the instance's own server. Any other server takes an id of its own."],
    ["chart.mcp-secret", "An MCP server holds a secret written as it is, in its arguments, its address or a variable.", "Write `${LINEAR_API_KEY}` in the `mcp.json` of the plugin, and ask for it in the chart: `\"asks\": { \"LINEAR_API_KEY\": { \"label\": \"A Linear API key\", \"secret\": true } }`. It goes to the secret store, never in a file."],
    ["chart.mcp-tool", "An agent names `mcp.<server>.<tool>` with a server no plugin of this chart brings (a warning: the owner would register it by hand), or a tool its server does not list (an error).", "Add the plugin that brings the server (or require the chart that does), and name only the tools it has."],
    ["chart.plugin", "A plugin of `plugins` is malformed: its name, its files (`plugins/<name>/`, missing or not an Agent Plugin), what it asks, or an agent that names a plugin the chart does not have, or a plugin no agent gets.", "Put the plugin's files, unchanged, in `plugins/<name>/`, with its `plugin.json`; every agent gets it, or the agents that list it in their `plugins`."],
    ["chart.plugin-from", "Where a plugin comes from (`plugins.<name>.from`) is not an https address, a whole commit and the digest of its files, or its files are not those of the digest.", "Write `\"from\": { \"git\": \"https://…\", \"commit\": \"<40 characters>\", \"sha256\": \"<alta.tree/1 digest>\" }`, and copy the plugin again without changing it."],
    ["chart.plugin-version", "A plugin runs a package without saying its version, or `versions` names a package it does not run or a version that is not exact.", "Write the version in the chart: `\"versions\": { \"npm:@scope/server\": \"1.2.0\" }`."],
    ["chart.plugin-refused", "A plugin brings a program of its own (a script in a skill, a file or a command as a server) and its publisher is not verified, or gives nothing Alta can take.", "Use a plugin whose skills are text and whose servers are online or published packages (npm, PyPI), or have its publisher verified."],
    ["chart.plugin-left", "A part of a plugin is left out: Alta does not take it, or it is malformed (a warning).", "Nothing to do when the rest is enough; else tell the plugin's author."],
    ["chart.flows", "A flow the chart ships is malformed: its folder is not `flows/<flow id>`, its `flow.json` is missing or not valid, it names another chart, no part `flow.add` adds it, it names an event of the chart that `events` does not declare, or an agent step needs a tool its agent's `permissions.tools` refuses.", "In the extension `ai.altasystem.engine`, list the folder in `flows`, keep a valid `flow.json` in it, add a part `{ \"do\": \"flow.add\", \"args\": { \"flow\": \"<flow id>\" }, \"last\": true }`, and give each agent the tools its steps need."],
    ["chart.flow-secret", "A flow the chart ships needs a secret no sign-in of the chart asks, or that sign-in is not proven by the check `flow-secret`: the owner would find it out at the flow's first run.", "Add to `signins`: `\"mailbox\": { \"use\": \"flow.secret\", \"args\": { \"name\": \"SMTP_PASSWORD\", \"label\": \"Email (SMTP)\" }, \"proof\": { \"type\": \"flow-secret\", \"name\": \"SMTP_PASSWORD\" }, \"why\": { \"en\": \"…\", \"fr\": \"…\" } }`."],
    ["chart.owner-channel", "An agent of a space chart that gives roles (`space.roles`) and that does not hold `lead` (a member) may write to the owner on a channel (`channel.send`, a `channel`, `permissions.channels`), outside the budget of messages about decisions (a warning).", "Let the lead speak to the owner; ask the owner through a flow's human step."],
    ["chart.events", "An event the chart declares is malformed: its name, a name used twice, or a fact that is not a short word.", "Write `\"events\": [{ \"name\": \"order.paid\", \"title\": { \"en\": \"An order was paid\", \"fr\": \"Une commande a été payée\" }, \"needs\": [\"order\"], \"may\": [\"total\"] }]`."],
    ["chart.knowledge", "`knowledge` is malformed: an id, a block or a kind twice, a `scope`, a `max` or a `fresh` out of range, a text without English or French, a block in both `blocks` and `reads`, or `reads` naming a chart block.", "Write `\"knowledge\": { \"blocks\": [{ \"id\": \"offer\", \"scope\": \"space\", \"title\": { \"en\": \"What is sold\", \"fr\": \"Ce qui est vendu\" } }] }`."],
    ["chart.knowledge-kind", "A chart of a kind that has no agents (content, runtime), or one installed once per machine rather than per space, declares `knowledge`.", "Take `knowledge` away, or make the chart one installed per space (an agent or a team chart)."],
    ["chart.knowledge-tool", "An agent allows a knowledge tool and the chart declares no `knowledge`, `knowledge.propose` and the chart declares no block, or `knowledge.write` and it declares no kind.", "Declare the blocks or kinds, or take the tool away; name `knowledge.read`, never the server."],
    ["chart.knowledge-unused", "(warning) `knowledge` is declared and no agent allows a knowledge tool.", "Allow `knowledge.read` to the agents that use it."],
    ["chart.automation", "An automation has a bad key, schedule or prompt, or names an agent the chart does not have.", "Write `\"<id>\": { \"schedule\": { \"daily\": \"09:00\" }, \"prompt\": \"…\" }`, with `agent` when the chart has several; the prompt is 16000 characters at most."],
    ["chart.automation-enabled", "An automation asks to be created on.", "Remove `enabled`: the step worked out for the automation turns it on."],
    ["chart.trigger-alta", "A runtime's trigger file (`x-<runtime>.trigger`) outside Alta's own charts.", "Use a `daily`, `every` or `cron` schedule."],
    ["service.owner", "A service, label or port is owned twice, or `uses` names a service nothing owns.", "One chart owns a service; another writes `\"uses\": [\"service:<id>\"]`."],
    ["chart.hook", "A hook point has an unknown kind, or no doc.", "Give `kind` (value, section, record, addendum, extend), `contract: 1` and `doc`."],
    ["chart.scripts-alta", "Scripts that are run, outside Alta's own charts.", "Compose executors over data (agent files, skills, automations); a community chart ships no script."],
    ["chart.data-only", "A content chart has parts, agents, sign-ins, needs or another section that acts on the machine, asks for a capability, or has a package other than data.", "Keep its data in the extension of its app, with `\"kind\": \"content\"` in `ai.altasystem.engine`, and nothing else."],
    ["chart.bundle", "A bundle chart lists fewer than 2 or more than 12 charts, lists one twice or only optional ones, has a section of its own (parts, agents, needs, values, proofs...), asks for a capability, or lists a chart of a kind a bundle cannot hold (system, runtime, package, bundle) or of a space scope in a bundle of the machine scope.", "Keep only `requires.charts` (2 to 12 published charts of kind agent, team, module, skill or content) in `ai.altasystem.engine`; its proofs are generated, one per member."],
    ["chart.bundle-roles", "Two members of a bundle give the same role in the space (one would be refused at its install, RoleTaken), or (a warning) a member requires a role a member listed after it gives.", "Keep one member per role; list the member that gives a role (the lead first) before those that require it."],
    ["chart.extension", "`extensions` is not an object of names, a name is not dotted lower-case words, a value is not a JSON object or is larger than 128 KB, or there are more than 8.", "Write `\"extensions\": { \"com.example.name\": { … } }`, a domain its author owns, written backwards."],
    ["chart.extension-unknown", "No app this reader knows reads one of the chart's extensions (a warning): it is left out, and the chart installs without it.", "Nothing to do if the extension is for an app this machine does not run; else check the app id's spelling."],
    ["chart.part-id", "A part id is missing or used twice.", "Give each part a unique lower-case id."],
    ["chart.part-executor", "A part runs an executor that is not in the closed list.", "Use an executor of the closed list in `do`."],
    ["chart.part-os", "The executor runs on none of the listed systems (on some only: a warning, the part is left out on the others; none for an optional sign-in), or not hosted where the chart says ok.", "Restrict `support`, give the part `\"host\": \"local\"`, or use an executor that runs there."],
    ["chart.part-host", "A part's `host` is not a host condition, or excludes every host the chart supports.", "Write `\"host\": \"local\"` (or hosted, hosted-free, hosted-paid on a chart that runs hosted), or leave it out."],
    ["chart.part-args", "Arguments the executor refuses.", "Give the arguments the executor takes, of the right kind."],
    ["chart.part-secret", "A part writes a secret argument.", "Remove it: the generated step asks it in a password field."],
    ["chart.part-requires", "`requires` names an unknown part or sign-in.", "Name parts of this chart (`agent-<agent>` and `auto-<automation>` are those worked out), and sign-ins as `\"signin:<id>\"`."],
    ["chart.part-cycle", "Parts require each other.", "Remove one of the requirements."],
    ["chart.part-proof", "A part that writes has no proof.", "Add a read-only check to `proof`: the run alone never proves it."],
    ["chart.part-inputs", "An `inputs` entry of a part's `part` proof is not the need its argument of the same name passes, or `inputs` is written outside a part's own proof.", "Write each input under the name of the part's argument, with that argument's value: `\"args\": { \"channel\": \"need:channel\" }` → `\"inputs\": { \"channel\": \"need:channel\" }`."],
    ["chart.part-inputs-missing", "A part is applied with a need (`\"need:<id>\"` in its `args`) that its `part` proof does not list in `inputs`: a new provider would not make it run again.", "Add the need to the proof: `{ \"type\": \"part\", \"id\": \"agents\", \"inputs\": { \"channel\": \"need:channel\" } }`."],
    ["chart.part-inputs-unused", "An `inputs` entry of a part's `part` proof names a need that no argument of the part passes.", "Remove the entry, or pass the need in the part's `args` under that name."],
    ["chart.part-undo", "`undo` promises more than the executor can undo.", "Use the executor's own undo, or none."],
    ["chart.groups", "The `groups` of a chart are malformed: an id used twice or by a value, no title, a value that is not one of the chart or is in two groups, `ask` with `advanced`.", "Write `{ \"id\": \"content\", \"title\": { \"en\": …, \"fr\": … }, \"values\": [ … ], \"ask\": true }`, each value in one group, the switch before what it turns on."],
    ["chart.part-downloads", "A part's `downloads` that is not a list of files under `~/`.", "Write the files that are there once the download is whole, such as `[\"~/.local/share/alta/models/x/config.json\"]`, or leave it out."],
    ["chart.part-repair", "A part's `repair` that is not `\"ask\"`: a part may be more careful than the machine's repair policy, never less.", "Write `\"repair\": \"ask\"`, or remove it (the machine's policy applies)."],
    ["chart.proof-ready", "Nothing says that an agent, a team or a module works: no agent, no automation and no `proofs.ready`.", "Add to `proofs.ready`, in the extension `ai.altasystem.engine`, the checks that say it works once, end to end."],
    ["chart.proof-check", "A proof is not a check of the closed list, or a check that reads an app instead of the machine.", "Use a read-only check type, e.g. `{ \"type\": \"bin\", \"name\": \"ffmpeg\" }`; several that must all hold go in `all { of }`."],
    ["chart.alive-every", "An alive period under 5 minutes, a bad duration, or a bad grace.", "Write `\"every\": \"15m\"` (5m at least) and a grace from 1 to 20."],
    ["chart.alive-part", "An alive proof's `part` names no part of the chart (an alive proof with repairs, no `part`, that is not a need's proof: a warning, a failure has no step to offer).", "Name the part the proof watches: `\"part\": \"<part id>\"`."],
    ["chart.alive-cost", "An alive check of a type that is not cheap.", "Use a check that costs nothing: no model call, no network beyond 127.0.0.1."],
    ["chart.resources-unreachable", "No reference machine the chart supports can meet its resources.", "Lower `resources`, or support another system."],
    ["repair.kind", "Unknown repair kind, or a malformed repair.", "Use a kind of the closed list: service.restart, model.pull, runtime.recover, instructions.restore, runtime.link, runtime.rollback, runtime.settings, disk.clean, automations.follow, signin.refresh, channel.reconnect, automation.rerun, part.reapply, signin.again, channel.pair."],
    ["repair.target", "The repair's target is not declared by this chart.", "Name a service, model, automation, tool, channel, sign-in or part this chart declares."],
    ["repair.owner", "A restart of a service the chart only uses.", "Only the owner chart restarts a service."],
    ["repair.args", "A repair holds a value reference, a secret, or an argument its kind does not take.", "Write literals only, the arguments of the kind."],
    ["repair.proof", "An alive proof names a repair the chart does not have.", "Declare the repair in `repairs`, or fix the id."],
    ["repair.class", "In the tables in code: a repair kind without a class, a `safe` kind whose executor is not marked `repair: \"auto\"`, needs a secret, pays, widens or removes, or a granted kind that is not `safe`.", "Give the kind the class `person`."],
  ]),
  // The catalog the apps read and the right of use of a paid chart (core/charts/catalog.ts).
  ...rows("chart", [
    ["catalog.schema", "A catalog must say `alta.catalog/0.2`.", "Write `\"schema\": \"alta.catalog/0.2\"`."],
    ["catalog.date", "`generatedAt` is malformed.", "Write an ISO date and time."],
    ["catalog.charts", "The catalog needs a `charts` list.", "Add `\"charts\": [ … ]`."],
    ["catalog.signature", "A remote catalog must be signed.", "Add `signature`."],
    ["catalog.entry-id", "An entry id is malformed or listed twice.", "Give each entry a unique chart id."],
    ["catalog.entry-version", "An entry version is not semver.", "Write a version such as `\"1.0.0\"`."],
    ["catalog.entry-kind", "An entry kind is unknown.", "Use the kind of the chart."],
    ["catalog.entry-sha256", "An entry digest is malformed.", "Write the 64-character tree digest printed by `alta package`."],
    ["catalog.entry-path", "An entry path is not the relative path of a chart folder.", "Write the folder of the chart, relative to the catalog, without `..` and without `chart.json`."],
    ["catalog.entry-amount", "A paid entry needs an amount and a currency; a free one has none.", "Give `amount` and `currency` for a paid chart only."],
    ["catalog.entry-price", "An entry price is malformed.", "Write free or paid."],
    ["catalog.entry-default", "`default` is malformed, or a community chart is installed by default.", "Write true or false; a community chart is never installed by default."],
    ["catalog.entry-source", "A community entry has no pinned source, or its source is malformed.", "Give `source` with the https repository, the full commit and the tree digest."],
    ["catalog.entry-shape", "An entry is malformed.", "Compare it with the catalog example."],
    ["license.schema", "A license must say `alta.license/0.2`.", "Write `\"schema\": \"alta.license/0.2\"`."],
    ["license.chart", "The license names no chart, or a malformed one.", "Write the chart id."],
    ["license.version", "The license version is malformed.", "Write the major version it covers."],
    ["license.holder", "The license has no holder.", "Write the holder."],
    ["license.issuedAt", "The issue date is malformed.", "Write an ISO date and time."],
    ["license.signature", "The license is not signed.", "Licenses are signed by the store; do not write them by hand."],
    ["license.match", "The license is for another chart or another major version.", "Use the license of this chart and version."],
  ]),
  // The index of a charts repository and the repositories a machine reads (core/charts/index-format.ts, repos.ts,
  // alta.index/0.1). `alta repo index` writes an index that passes them; `alta lint` checks an index.json or repos.json.
  ...rows("chart", [
    ["index.schema", "An index must say `alta.index/0.1`.", "Write `\"schema\": \"alta.index/0.1\"`; `alta repo index` writes it for you."],
    ["index.date", "`generatedAt` is not an ISO date.", "Write an ISO date and time, or build the index again with `alta repo index`."],
    ["index.repo", "The `repo` block is missing or malformed: id, title in English and French, https url and report address, tier official or community.", "Fix `repo.json` of the charts repository and build the index again."],
    ["index.publisher", "A publisher is malformed: its id, name, url or tier (an official publisher only in an official repository).", "Fix `publishers/<id>.json`; its id is its file name."],
    ["index.publisher-key", "A publisher key is not `{ id, alg: \"ed25519\", public: base64 }`, or its `revoked` date is malformed.", "Write the public key in base64 as `alta repo sign` and `alta verify` read it; `revoked` is an ISO date."],
    ["index.charts", "The index has no `charts` object.", "Build the index with `alta repo index`; an empty repository has `\"charts\": {}`."],
    ["index.chart", "A chart entry is malformed: its id, kind, title and summary in English and French, its lists of words, `replacedBy`, or it has no versions.", "Fix the chart's `chart.json` (it must pass `alta lint`) and build the index again."],
    ["index.chart-publisher", "A chart names a publisher the index does not list.", "Add `publishers/<id>.json`, or set the chart's `publisher.id` to a listed publisher."],
    ["index.version", "A version is not semver, is listed twice, is out of order (newest first), has no `created` date, or a later version has no `changes` in English and French.", "Give each version a unique semver and `changes` (en and fr); keep older versions with `--previous`."],
    ["index.digest", "A version's `digest` is not a 64-character sha256.", "Write the tree digest `alta package` prints; `alta repo index` computes it."],
    ["index.archive", "A version's archive is malformed: its https url, its 64-character sha256, its size in bytes.", "Build the archives with `alta repo index --archives <https address>`."],
    ["index.source", "A version's source is missing or malformed: https git address, full 40-character commit, ref, relative path.", "Pin the source on a full commit, in `repo.json` or `sources/<id>.json`."],
    ["index.price", "The price is malformed, or a community repository lists a paid chart (paid charts are not open yet).", "Write `\"price\": \"free\"`; a paid version needs `pricing` and an official repository."],
    ["index.locality", "`locality`, `localityRange` or `localityCheck` has a value outside its closed list.", "Build the index with `alta repo index`: it recomputes them from the chart."],
    ["index.services", "A service of a version is malformed: id and name, host names, phase install or run, required true or false, account none, free or paid.", "Fix `external.services` in the chart (it must pass `alta lint`) and build the index again."],
    ["index.risk", "`risk` is not low, medium or high.", "Build the index with `alta repo index`: the risk is computed from the chart, never written by hand."],
    ["index.plugin", "`plugin` is not `{ skills, servers, left: [{ what, name, msg }] }`, or is on a chart that is not a skill chart.", "Build the index with `alta repo index`: it reads the plugin's files."],
    ["index.audit", "A version's `audit.status` is outside its closed list, or `audit.at` is not an ISO date.", "Set the review result in `moderation.json`: pass, review, warn, malicious, pending or error."],
    ["index.attestations", "An attestation is not `{ type: publish, review or provenance, url: https }`.", "List the attestations `alta attest` wrote, by their https address."],
    ["index.withdrawn", "`withdrawn` is not `{ at: ISO date, reason: en and fr }`.", "Withdraw a version in `moderation.json` with the date and the reason in English and French."],
    ["index.version-shape", "A version is malformed: its license, capabilities or support (copied from the chart).", "Build the index again with `alta repo index` from a chart that passes `alta lint`."],
    ["repos.schema", "A repositories file must say `alta.repos/0.1`.", "Let `alta repo add` write `~/.config/alta/repos.json`; do not edit it by hand."],
    ["repos.list", "The repositories file has no `repos` list.", "Write `\"repos\": []`, or add a repository with `alta repo add`."],
    ["repos.entry", "A repository is malformed: its name (reserved, taken, malformed), its `added` date, `unsigned`, or a key it does not take.", "Remove it with `alta repo remove <name>` and add it again with `alta repo add`."],
    ["repos.url", "A repository address is not https, or carries a user name or password.", "Give the https address of its `index.json`, without credentials."],
    ["repos.key", "A repository key is not `{ alg: \"ed25519\", public: the 32-byte key in base64 }`.", "Add it again with `alta repo add <name> <url> --key <public key file>`."],
  ]),
  // Attestations of a chart and the signature of an index (core/charts/attest.ts, `alta verify`, alta.attestation/0.1).
  ...rows("chart", [
    ["attest.envelope", "The attestation is not a DSSE envelope: its payloadType, payload or signatures are missing or malformed.", "Write it again with `alta attest`; never edit an attestation by hand."],
    ["attest.statement", "The payload is not an in-toto Statement v1 with a subject, a known predicateType and a predicate.", "Write it again with `alta attest` (or `alta repo sign` for an index)."],
    ["attest.subject", "The attestation is about another chart, another version or of another type.", "Give the attestation of this chart and version (`<id>-<version>.publish.intoto.json`), or the right `--attestation`."],
    ["attest.digest", "The files' tree digest is not the one the attestation signed: a file changed, or was added or removed.", "Get the chart again from its source; if you are its publisher, run `alta attest` again on the files you publish."],
    ["attest.key", "There is no key to check the signature against.", "Give `--key <public key file>`, or `--repo <name>` of a repository whose index lists its publisher's keys."],
    ["attest.signature", "No trusted key verifies the signature.", "Check that you have the publisher's current public key; a chart signed by someone else is not theirs."],
    ["attest.revoked", "The signature was made by a key its publisher revoked.", "Ask the publisher for a version signed with their current key; do not install it meanwhile."],
  ]),
  // Runtimes (docs/standards/alta-runtime-0.1.md): the runtime a chart runs on, and the manifest of an adapter.
  ...rows("chart", [
    ["chart.runtime", "`runtime` on a kind other than `runtime`, missing on a runtime chart, or a runtime id that is not in the registry.", "Name a runtime of the registry (`alta runtime list`); only a runtime chart writes `runtime`, other charts write `needs.runtime`."],
    ["chart.need-runtime", "`needs.runtime` has a key other than accept, prefer, why and reuse, or the chart has no agent.", "Write `\"needs\": { \"runtime\": { \"accept\": [\"<id>\"] } }` on a chart with agents only."],
    ["chart.runtime-extension", "An `x-<id>` block of an unknown runtime, or an automation only that block starts, not optional, in a chart that accepts other runtimes.", "Add `\"optional\": true`, give it a `schedule`, or accept only that runtime in `needs.runtime.accept`."],
    ["runtime.schema", "A runtime manifest must say `alta.runtime/0.1`, with a title in English and French and `local` true or false.", "Write `\"schema\": \"alta.runtime/0.1\"` and the fields of the manifest."],
    ["runtime.id", "The manifest id is malformed, or `chart` is not `runtime-<id>`.", "Use 2 to 32 lower-case letters, digits and dashes, and `\"chart\": \"runtime-<id>\"`."],
    ["runtime.version", "`adapter` is not semver, or `runtime` is not a version range.", "Write `\"adapter\": \"0.1.0\"` and a range such as `\">=1.2.0\"`."],
    ["runtime.hosts", "`hosts` is not a support block: platforms, hosted.", "Write `{ \"platforms\": [{ \"os\": \"macos\" }], \"hosted\": \"no\" }`."],
    ["runtime.capabilities", "A capability is missing or unknown, or its level is not native, assisted or none.", "List every capability of the closed list with native, assisted or none; none when the runtime cannot enforce it."],
    ["runtime.provides", "A provider that is not of its kind.", "Name providers of the needs table under mind, channel and browser."],
    ["runtime.repairs", "A repair kind that is not in the closed list.", "Use the repair kinds of the chart standard."],
    ["runtime.tools", "`tools.map` names a tool that is not an Alta tool or a unit that is not a word, `always` a tool that is not inner, or `mcp` lacks `{server}` or `{tool}`.", "Map each Alta tool to the runtime's own unit or units (`\"fs.read\": \"read_file\"`), keep `always` to memory.use, todo.use, owner.ask, skills.read, and write `mcp` like `{server}__{tool}`."],
    ["runtime.home", "`home` is not a folder absolute or under `~/`, or `profile` does not say how a profile's home is made (`{profile}` in `profile.home`, `profile.env` a variable name).", "Write `\"home\": \"~/.<runtime>\"`, and only if the runtime has named second installs, `\"profile\": { \"home\": \"~/.<runtime>-{profile}\", \"env\": \"<RUNTIME>_PROFILE\" }`."],
    ["runtime.unknown-key", "A key the manifest does not have.", "Remove it, or check its spelling."],
  ]),
  // The state of a machine (core/system/document.ts `systemProblems`, alta.system/1): the server writes it and never
  // serves one that fails these rules; `alta lint` checks a saved copy.
  ...rows("flow", [
    ["flow.schema", "The file is not a flow of this version, or not an object.", "Write `\"schema\": \"alta.flow/0.1\"` at the top of `flow.json`."],
    ["flow.unknown-key", "A key the flow, an input, a service, a step or a verdict does not have.", "Remove it, or check its spelling against the tables of alta-flow-0.1."],
    ["flow.id", "The flow's id is not a short lower-case id.", "Use lower-case letters, digits and dashes, 2 to 41 characters, starting with a letter."],
    ["flow.version", "The version is not semver.", "Write `MAJOR.MINOR.PATCH`, such as `0.1.0`; raise it when the flow changes."],
    ["flow.texts", "A title, summary, label or hint is not a text with English.", "Write `{ \"en\": \"…\", \"fr\": \"…\" }`."],
    ["flow.chart", "`chart` is not a chart id, or a step has an agent and the flow names no chart.", "Name the chart whose agents do the agent steps: `\"chart\": \"my-team\"`."],
    ["flow.no-template", "The flow holds a template mark: two opening braces, a dollar sign before a brace, or an opening angle bracket and a percent sign.", "A flow is data: give values through inputs and what steps write, never through templating."],
    ["flow.input", "An input is malformed: its id, its kind, `required`.", "Give each input a kind (file, files, text, choice, choices) and a label."],
    ["flow.input-accept", "`accept` is not a list of file extensions, or is on an input that is not a file.", "Write extensions without the dot, lower case: `[\"mp4\", \"mov\"]`."],
    ["flow.input-choices", "A choice input has no choices, a choice has no unique id, or a non-choice input has choices.", "List `choices: [{ \"id\": \"en\", \"label\": { \"en\": \"English\" } }]` on a choice or choices input only."],
    ["flow.on", "`on` is malformed: an event that is not in the catalog of alta-event-0.1 and not `custom.<name>`, a `when` or a `from` that names something the event does not carry, a required input the event does not give, or a file written as a path.", "Write `\"on\": [{ \"event\": \"audio.transcribed\", \"when\": { \"lang\": \"fr\" }, \"inputs\": { \"memo\": { \"from\": \"file\" } } }]`, with every required input in `inputs`."],
    ["flow.on-schedule", "A start at a time is malformed: `schedule` is not five cron fields, `tz` is not a time zone name, or it has a field of a start on an event (`when`, `batch`, `quiet`, `limit`, `key`).", "Write `{ \"schedule\": \"0 8 * * 1-5\", \"tz\": \"Europe/Paris\", \"inputs\": { … } }` with values written in the flow."],
    ["flow.on-pace", "`quiet`, `limit` or `key` of a start is malformed, or two of them cannot go together: `quiet` with `batch`, `over: \"drop\"` with `batch`, a `key` with nothing to pace.", "Write `\"quiet\": \"30m\"`, or `\"limit\": { \"runs\": 10, \"per\": \"1h\" }`, and a `key` that is a fact of the event."],
    ["flow.service", "A service is malformed, or a step names a service the flow does not declare.", "Declare each online service in `services` with its id, title, hosts and data, and name it from the step."],
    ["flow.service-hosts", "A service's hosts are not plain host names.", "Write host names only: `api.example.com`, no scheme, port or path."],
    ["flow.service-secret", "A service's `secret` is not the name of an environment variable.", "Write the NAME of the secret (`AVATAR_API_KEY`); its value stays in the owner's store, never in the flow."],
    ["flow.service-limit", "A service's `limit` is not `{ atOnce }` with a whole number from 1 to 64.", "Write how many steps may call the service at the same time, `\"limit\": { \"atOnce\": 2 }`, or remove `limit`."],
    ["flow.step", "`steps` is not a list of one step or more, or holds too many.", "Give the flow its steps, 64 at most."],
    ["flow.step-id", "A step has no id, or its id is used twice (by a step or an input).", "Give each step a unique lower-case id."],
    ["flow.step-by", "A step's `by` is not agent, script or human, or a step has a field of another kind.", "Write `\"by\": \"agent\"`, `\"script\"` or `\"human\"`, with the fields of that kind only."],
    ["flow.agent", "An agent step names no agent, an agent its chart does not have, or a human step names one.", "Name an agent of the flow's chart on agent steps only."],
    ["flow.run", "A script step does not run a file of the flow's folder ending in .mjs, .js, .py or .sh.", "Put the script in the flow's folder (`scripts/<name>.mjs`) and name it in `run`."],
    ["flow.ask", "A human step does not say what it asks (review, files, text, pick), or an agent step has `ask`.", "Write `\"ask\": \"review\"`, `\"files\"`, `\"text\"` or `\"pick\"` on a human step."],
    ["flow.to", "`to` is on a step that is not a person's, or is not a text with English.", "Say who is asked on a human step only: `\"to\": { \"en\": \"the client\", \"fr\": \"la cliente\" }`."],
    ["flow.brief", "An agent step has no brief, or the brief is not a .md file of the flow's folder.", "Write the agent's instructions in `briefs/<step>.md` and name the file in `brief`."],
    ["flow.after", "`after` names a step that does not exist.", "Name steps of this flow in `after`."],
    ["flow.after-cycle", "The steps' `after` make a cycle.", "Remove one `after` of the cycle: a step that sends work back says so with `verdict.back`, not with `after`."],
    ["flow.each", "`each` names neither a choices input nor a list written once, by an agent or a script step that comes before; or two steps read each other per different items; or a step of a list sends work back to the step that writes the list.", "Run a step per item of a `choices` input or of a name an earlier step writes (its folder holds `items.json`), read per item only from steps of the same `each`, and send work back only to a step of the same list."],
    ["flow.partial", "`partial` is not `true`, or is on a step that runs per item, or on one that comes right after no step that does.", "Write `\"partial\": true` on the step that joins the items (no `each`), with a step that has an `each` in its `after`, or remove it."],
    ["flow.when", "`when` is malformed, or names a required input (always given).", "Write `{ \"input\": \"script\", \"is\": \"absent\" }` on an input with `required: false`."],
    ["flow.reads", "A step reads a name no input or earlier step gives.", "Read inputs, or what a step written before it (in its `after`, directly or not) writes."],
    ["flow.writes", "A name is written by two steps, is an input's name, or a person who gives files or text writes nothing.", "Give each output one step that writes it, under a name of its own."],
    ["flow.verdict", "A verdict sends the work back to a step that does not come before it, or to a review; or a review has no verdict.", "Write `verdict: { \"back\": \"<earlier step>\", \"max\": 3 }`."],
    ["flow.emits", "`emits` is malformed: an event that is not a chart's (`chart.<chart id>.<name>`) and not `custom.<name>`, a fact that is not a short value, or a `from` that names no text or choice input of the flow.", "Write `\"emits\": [{ \"event\": \"chart.studio.draft.ready\", \"data\": { \"draft\": { \"from\": \"topic\" }, \"kind\": \"course\" } }]` on the step that ends the work."],
    ["flow.retry", "`retry` is malformed, or on a human step.", "Write `retry: { \"times\": 2, \"wait\": \"1m\" }` (0 to 5 times) on an agent or script step."],
    ["flow.needs", "`needs` lists something that is not a runtime capability, or is on a step that is not an agent's.", "Use the capabilities of alta-runtime-0.1 §2.1, on agent steps."],
    ["flow.tools", "`tools` lists something that is not an Alta tool.", "Use the Alta tools of alta-runtime-0.1 §6 (`fs.read`, `shell.run`, …)."],
    ["flow.spends", "`spends` is not none, model or service.", "Write what the step may cost: `none`, `model` or `service`."],
    ["flow.timeout", "A timeout is not a duration, or an agent or script step has none (a warning).", "Write `90s`, `30m`, `2h` or `7d`."],
    ["flow.outputs", "An output is written by no step, or the flow names no output (a warning).", "List in `outputs` names that steps write."],
    ["flow.requires", "`requires` is malformed, on a step that is not an agent's, on a flow without `chart`, or names a block its chart neither declares nor reads.", "Write `\"requires\": { \"blocks\": { \"offer\": \"confirmed\" } }` with a block of the chart's `knowledge`."],
    ["flow.phone", "A step's `phone` is malformed, on a step that is not an agent's, its `covers` or `files` names what no person agreed, its `node.item` is not a key of a list's item, or its `tools` do not name `phone.see` and `phone.act` (or name them without `phone`).", "Write `\"phone\": { \"node\": { \"from\": \"phone\" }, \"apps\": [\"com.example.app\"], \"covers\": \"caption\", \"files\": \"video\" }` on an agent step whose `tools` hold `phone.see` and `phone.act`, `caption` written by a step a review or a pick comes after, `video` a file input; or `\"node\": { \"item\": \"phone\" }` on a step whose `each` names a list written by a script or agreed by a person."],
    ["flow.pick", "A pick is malformed: no `items`, `items` naming no name an earlier step writes, `min` above `max`, no `writes`, or `items` or `pick` on a step that does not ask pick.", "Write `\"ask\": \"pick\", \"items\": \"ideas\", \"pick\": { \"max\": 5 }, \"writes\": [\"kept\"]`, with the step that writes `ideas` in its `after`."],
    ["flow.agreeable", "`agreeable` is on a step that is not a human review, or on a review whose run goes on, before the next human step, into a step that spends on a paid service.", "Mark only a review whose next steps spend no paid service, or remove `agreeable`."],
    ["flow.skills", "A name of `skills` is written by no step, by a step that runs once per item, or is listed twice.", "List in `skills` names written by a step with no `each`: the folder holds a SKILL.md."],
    ["flow.approve", "The flow runs scripts and its folder changed since the owner approved it.", "Read the changes, then run `alta flow approve <flow>`."],
  ]),
  // The manifest of an app for Alta OS (core/apps/app.ts `checkApp`, alta.app/0.1, rfcs/0017): the server leaves out an
  // app that fails them, `alta lint` checks the alta-app.json of an app folder.
  ...rows("app", [
    ["app.schema", "The file is not an app manifest of this version, or not an object.", "Write `\"schema\": \"alta.app/0.1\"` at the top of `alta-app.json`."],
    ["app.unknown-key", "A key the manifest, `requires` or a nav entry does not have.", "Remove it, or check its spelling against the table of alta-app-0.1."],
    ["app.id", "The app's id is not a dotted lower-case id.", "Use an id such as `alta.world` or `acme.notes`: lower-case words joined by dots, two to four of them."],
    ["app.text", "A `name`, `summary` or `label` is not `{ en, fr }`, is empty, or is too long (40, 200 and 32 characters).", "Give both languages: `{ \"en\": \"Tasks\", \"fr\": \"Tâches\" }`."],
    ["app.version", "`version` is not semver, or `requires.alta` is not a range of versions.", "Write `\"version\": \"0.1.0\"` and, when needed, `\"requires\": { \"alta\": \">=0.1\" }`."],
    ["app.view", "`view` is not a path inside the folder to an .html file, or the file is not there.", "Build the app's page into its folder and name its entry: `\"view\": \"view/index.html\"`."],
    ["app.icon", "`icon` is not a path inside the folder to an .svg file, the file is not there, or it is over 16 KB.", "Put a small SVG in the folder and name it: `\"icon\": \"icon.svg\"`, or remove `icon` (the app's first letter is shown)."],
    ["app.nav", "`nav` does not list 1 to 8 entries, an entry's id is malformed or listed twice, or its `path` is not a hash.", "Give each entry a short id, a label and a hash: `{ \"id\": \"tasks\", \"label\": { … }, \"path\": \"#tasks\" }`."],
    ["app.register", "`register` is not impersonal or familiar.", "Leave it out (impersonal: the words address nobody), or write `\"familiar\"` for an app whose own page speaks familiarly (French \"tu\")."],
    ["app.docs", "`docs` is not an https address.", "Write the https address of the app's space of the docs, or remove `docs`."],
    ["app.duplicate", "Two apps of one build or one server have the same id.", "Give each app its own id."],
  ]),
  // Alta OS's extension of a chart (core/os/extension.ts, alta-os-extension-0.1): the tabs of the page of an instance.
  ...rows("os", [
    ["os.extension", "`extensions[\"alta.os\"]` has a key other than `views` and `memory`, has neither, or `views` is not a list of 1 to 6 views.", "Write `\"alta.os\": { \"views\": [{ \"id\": \"content\", \"title\": { … }, \"sections\": [ … ] }] }`."],
    ["os.view", "A view is not `{ id, title, lead?, sections }`, its id is malformed or used twice, or it has not 1 to 6 sections.", "Give each view its own lower-case id, a title and 1 to 6 sections."],
    ["os.text", "A title or a lead is not `{ en, fr }`, a language is empty, or it is too long (32 characters for a view's title, 60 for a section's, 240 for a lead).", "Give both languages: `{ \"en\": \"Content\", \"fr\": \"Contenus\" }`."],
    ["os.section", "A section's `kind` is not documents, flows, decisions or values, it has a key its kind does not take, or its list is empty, too long (12), or names an id twice.", "Write `{ \"kind\": \"flows\", \"title\": { … }, \"flows\": [\"<flow id>\"] }`: `kinds` for documents, `flows` for flows and decisions, `values` for values."],
    ["os.kind", "A section of documents names a kind the chart does not write.", "Name a kind of `knowledge.writes`, or declare it there first."],
    ["os.memory", "`memory` is not `{ import, follow?, ask? }`, `import` is missing, or `ask` is not a list of 1 to 12 flows, each once.", "Name the flows of the memory: `\"memory\": { \"import\": \"<flow id>\", \"follow\": \"<flow id>\", \"ask\": [\"<flow id>\"] }`."],
    ["os.flow", "A section of flows or decisions, or `memory`, names a flow the chart does not ship.", "Name a flow of `flows` (the id of `flows/<id>`)."],
    ["os.value", "A section of values names a value the chart does not declare.", "Name a key of `values`."],
  ]),
  // The knowledge of a space (core/knowledge/, alta-knowledge-0.1): `alta lint` on a profile.json or a document the
  // server wrote.
  ...rows("knowledge", [
    ["document.header", "`alta lint` on a document: the header's shape, a key it does not have, `confirmed: true` without a seal, an engine kind with `source: \"agent\"`, a text too large or one that looks like a secret.", "Let the server write the header; a document written by hand is an `owner.note` added through the page."],
    ["profile.format", "`alta lint` on `profile.json`: its shape, a text over its block's `max`, a `confirmed` without a seal.", "Change blocks through the page or `alta knowledge`, never by hand."],
  ]),
  ...rows("decisions", [
    ["decisions.format", "A field of the queue of decisions has the wrong shape: `format`, a date, a space or chart id, a title, a subject, a count, `needs`, `agreeable`, `reminded`, `later`, a `ref` or `notify`.", "The queue is built by the server only: report it, with the file."],
    ["decisions.key", "A key the queue, an item, a closed item, a `ref` or `notify` does not have.", "The queue is built by the server only: report it, with the file."],
    ["decisions.status", "A value outside its closed list (a kind, an ask, an outcome, a closer, `needs`), or one its kind does not allow.", "The queue is built by the server only: report it, with the file."],
    ["decisions.id", "An item's id that does not match its kind, its space or its `ref`, or an id open twice.", "The queue is built by the server only: report it, with the file."],
  ]),
  ...rows("agreements", [
    ["agreements.schema", "The file is not `alta.agreements/0.1`, or its `paused` or `agreements` is missing or of the wrong shape.", "Give agreements from the queue, never by hand: remove the file to start again."],
    ["agreements.agreement", "An agreement is malformed: its id, its space, chart, flow or step, an answer other than yes, its limits, an `until` past 90 days after `givenAt`, an unknown instance, flow or step, or a step that is not a review marked agreeable.", "Give agreements from the queue, never by hand; take back the one named."],
    ["agreements.digest", "The flow changed since the agreement was given: its approval's digest is not the one the agreement holds, so it is void.", "Take back the agreement named, and give a new one from the queue once the new flow is approved."],
  ]),
  ...rows("system", [
    ["system.format", "A field of the state document has the wrong shape: `format`, a date, a list, a chart id, a version, a revision (an integer from 1; `observedRevision` left out when it equals `revision`), `pinned`, a text in English and French, a `message` (one line, 200 characters at most), `wanted` or `seen`, `lastRun`, `repairs`, `lastRepair` or an `outside` entry.", "Write the field as the table of the standard says: `\"format\": \"alta.system/1\"`, ISO dates, `{ \"en\": …, \"fr\": … }` for a title, `true`, `false` or one short word for `wanted` and `seen`."],
    ["system.key", "A key the document, a release, an object, a todo, an `outside` entry or a text does not have.", "Remove it, or check its spelling against the standard's tables."],
    ["system.status", "A value outside its closed list (a sync or health status, a reason, `repair`, `alert`, an object's `kind`, a todo's `needs`, `lastRun.ok`, `lastRepair.kind` or `result`, an `outside` kind), a `sync` on an `alive`, `ready` or `installed` proof or none on another object, or a release whose `sync` or `health` is not the worst of its objects'.", "Use the closed lists of the standard; give a release the roll-up of its objects (`progressing` too while `observedRevision` is lower than `revision`)."],
    ["system.id", "A machine's name that is not one, an object id that is not `<target>/<space or machine>/<chart>/<kind>/<local id>`, that does not start with its release's target, space and chart, names another kind or appears twice, or one chart listed twice in one space of one machine.", "Build the id from the release's `target`, `space` and `chart`, the object's `kind` and its local id (a proof: `alive/<id>`, `ready/<n>`, `installed/<n>` or `part/<part id>`)."],
    ["system.todo-step", "A todo's `step` is not a step id of the chart's install plan, or one chart and step is listed twice.", "Name a generated step (`need-<id>`, `value-<id>`, `part-<id>`, `signin-<id>` or `ready-<n>`), once per chart: two objects of one part make one todo."],
    ["system.diff", "A `synced` object whose `wanted` and `seen` differ.", "Make the object `out-of-sync` with the reason of the difference, or give it the same `wanted` and `seen`."],
  ]),
  // Spaces and chart instances (RFC 0020): a chart's `space`, the spaces file, the spaces of the machine's document.
  ...rows("chart", [
    ["chart.space", "`space` is malformed: an unknown key or scope, `space` scope on a system, runtime, package or skill chart or on one with `services` or `hooks`, a role that is not a word (or `member`), more than 4 roles, a role naming an unknown agent, one agent with two roles, `requires` naming a role the chart holds, a `main` that is not one of its roles, `roles`, `requires`, `uses` or `main` on a chart of the machine scope, a `uses` that is not `mcp:<server>`, or a server's `share` that is not `space`.", "Write `\"space\": { \"roles\": { \"lead\": \"<agent id>\" } }` on an agent or team chart, or `\"space\": { \"scope\": \"machine\" }` without roles."],
    ["chart.space-cross", "A chart of space scope names an MCP server the machine registers for every agent (`gbrain`), or a chart of the machine scope says `share` on a server.", "Use the space's own knowledge tools in a chart of space scope; write `share` only in a chart of space scope."],
    ["chart.name-dash", "An agent id, an automation key, an MCP server id, a role or a flow id holds `--`.", "Write one dash: `--` separates a space from a name in the runtime."],
  ]),
  // Projects (RFC 0029): the folders a space works on, and the charts installed once per project.
  ...rows("chart", [
    ["chart.project-scope", "A chart of scope `project` declares `agents`, `mcp`, `flows`, `services`, `hooks`, `space.roles` or `space.uses`, or a part whose executor does not act for a project (only `project.kit` and `automation.enable` do); or one of its automations names an agent that is not `role:<role>` with the role in `space.requires`, has no part `automation.enable` that creates it, or has an `x-<runtime>` block; or a chart of space or machine scope names `project.kit`.", "Put the agents in a chart of space scope. For an automation, write `\"agent\": \"role:lead\"`, add `lead` to `space.requires`, and add a part `{ \"do\": \"automation.enable\", \"args\": { \"key\": \"<key>\" } }`."],
    ["chart.project-kit", "A part `project.kit` names a kit that is not in the engine's list, or its `minds` is not a list of 1 to 4 `need:<id>` of mind needs of the chart, each once.", "Name a kit of the list (`alta-architecture`); write `\"minds\": [\"need:mind\"]` with the chart's mind needs."],
    ["chart.project-mark", "`{{project_path}}` is written in a text the chart ships (an agent's file, a README): the path is given to executors only; or `{{project}}` or `{{project_title}}` in a chart that is not of scope project.", "Show `{{project_title}}` instead of the path; use the project marks only in a chart of scope project."],
  ]),
  ...rows("spaces", [
    ["spaces.format", "The spaces file is malformed: its `format`, a title (one line, 1 to 60 characters), a date, `bindings` (a need kind and a provider of that kind), `talk` (1 to 4 channel groups), `sites`, more than 16 spaces, or `default` missing or not first.", "Let the server write the file: `alta space add`, `alta space rename` and `alta space remove` change it."],
    ["spaces.id", "A space id outside the grammar (a lower-case letter, then 1 to 31 lower-case letters, digits or dashes), ending with a dash, holding `--`, reserved (machine, all, any, spaces, charts, member), or listed twice.", "Choose another id, such as `atelier-nord`."],
    ["spaces.projects", "A project of a space is malformed: its id (the grammar of a space id, reserved, listed twice in its space), its title (one line, 1 to 60 characters), its date, its path (not absolute, not normal, outside the home, the home itself or a hidden folder of it, a link, or the path of another project or inside or around one), its context (instructions over 8000 characters, a context file that is not a relative path of the folder or is hidden, more than 24 files, an agent not written `<chart>/<agent>`, more than 16 agents, an entry twice), or more than 32 projects in a space.", "Let the server write the file: `alta project add`, `alta project rename` and `alta project remove` change it, and the page of a project changes its context."],
  ]),
  ...rows("system", [
    ["system.project", "The document's `spaces[].projects` is malformed (a project listed twice, a title, axes that are not the worst of its instances'), a release or todo names a project that is not one of its space, an object id whose `<chart>@<project>` is not its release's, or a project's path is in the document.", "Fix the server that wrote it: the machine's document carries a project's id and title, never its path."],
    ["system.space", "The document's `spaces` or a `space`: its shape, a space listed twice, `default` missing or not first, a release or todo of a space not listed, a role whose holder is not a release of that space, one agent holding two roles, a missing role that is held, or a space whose axes are not the worst of its releases'.", "Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it."],
  ]),
  // The connections of a machine (RFC 0031): a connector chart, how a space uses a channel, the document's
  // connections and first setup.
  ...rows("chart", [
    ["chart.connects", "`connects` is malformed: an unknown key, a kind that is not `channel`, `source`, `account` or `machine`, no direction for a source, a direction twice, a direction that is not `read` or `send`, any direction on another kind, `connects` on a chart that is not a module, or on a chart of scope project.", "Write `\"connects\": { \"kind\": \"source\", \"directions\": [\"read\"] }` on a module chart; a channel, an account or a part of the machine says only its kind: `{ \"kind\": \"account\" }`."],
  ]),
  ...rows("spaces", [
  ]),
  ...rows("system", [
    ["system.connection", "The document's `connections` is malformed: an id that is not `provider/…`, `chart/…` or `sites/…` or listed twice, a field that does not match its id, a provider in the wrong section, `directions` (a direction the kind does not have, `uses` outside `can`, `uses` on a connection that is not connected), `health`, `reason` or `from` on one that is not connected, `from` missing on one that is, `waits` on anything but a channel not in use yet, `usedBy` naming no release of the document, `soon` on anything but a connector chart, a `detail` that holds an address, a link or a token, `signins` on one that is not connected or malformed (a step that is not `signin-…`, a state outside the list, a date that is not ISO, a `renew` that names no release of the document); or a todo's `connection` that is not one of them.", "Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it."],
    ["system.phone", "The document's `phones` is malformed: not a list, an id missing or listed twice, a name or a model too long, `connected` or `accessibility` not true or false, `lastSeen` not a date.", "Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it."],
    ["system.owner-voice", "The document's `ownerVoice` is malformed: a `state` outside absent, none, learning and ready, a count that is not a number from 0, `at` missing once something was learnt or given before.", "The engine writes this block from what the module `owner-voice` keeps: run `npm run guard:once` again."],
    ["system.setup", "The document's `setup` is malformed: `done` not a boolean, `steps` or `left` not a whole number, `left` above `steps`, `at` missing on a done setup or given on one that is not.", "Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it."],
    ["system.defaults", "The document's `defaults` is malformed: a kind that is not one of an account or listed twice, a provider of another kind, a tier on anything but a mind, an instance that is no release of the document or a need listed twice in a row, a need that follows the default bound to another provider, a `why` outside `pinned`, `ask`, `space`, `picked`.", "Fix the server that wrote it: `checkSystem` refuses it, and the server never serves it."],
  ]),
  // Threads between agents of one space (RFC 0023): the field `agents[].threads` of a chart (core/charts/threads.ts),
  // and the thread files the engine writes (core/threads/thread.ts `checkThread`, alta.thread/0.1).
  ...rows("chart", [
    ["chart.threads", "`threads` is malformed: a peer with none or two of its forms, `agent` without `chart`, a peer naming the chart itself, an empty list or more than 8 peers, a peer twice, a limit out of range, a task name malformed or used twice in the chart, `result` not `note` or `files`, `tasks` without `answer`, `limits` without `open`, or `threads` on a chart that is not installed in a space.", "Write `\"threads\": { \"answer\": [{ \"role\": \"lead\" }], \"tasks\": [{ \"name\": \"post.draft\", \"title\": { \"en\": …, \"fr\": … }, \"result\": \"files\" }] }` on an agent of an agent or team chart."],
    ["chart.threads-tool", "An agent allows `thread.open` without `threads.open`, declares `threads.open` without allowing `thread.open`, or allows `thread.read` with neither `open` nor `answer`.", "Allow `thread.open` and `thread.read` to the agent that declares `threads.open`, and only to it."],
    ["chart.threads-outward", "(warning) An agent that answers threads also allows a tool of the column Net (`web.*`, `channel.send`, `media.make`, `phone.act`) or an MCP tool: another chart's words reach a tool that acts outside.", "Give the outward tools to an agent of the chart that answers no thread."],
  ]),
  // The memory a chart keeps for its owner (RFC 0083, core/memory/memory.ts `checkMemory`).
  ...rows("memory", [
    ["memory.schema", "The file is not a memory of this version, or not an object.", "Write `\"schema\": \"alta.memory/0.1\"` in `memory/memory.json`, in the folder of the chart's instance."],
    ["memory.field", "A field of the memory is missing, malformed, too long or unknown, or a path is not sorted by date.", "Follow the fields of the standard: days as `2026-12-21`, dates as `2026-12-21T08:00:00Z`, each path from its oldest moment to its newest."],
    ["memory.ref", "A moment names a source that is not in `sources`, a link names a page that is not in `pages`, or an id is used twice.", "List every source a path names in `sources`, and link only pages the document holds."],
  ]),
  // The manifest of a dashboard an agent made (RFC 0043, core/dashboards/dashboard.ts `checkDashboard`).
  ...rows("dashboard", [
    ["dashboard.schema", "The file is not the manifest of a dashboard of this version, or not an object.", "Write `\"schema\": \"alta.dashboard/0.1\"` in the manifest, the file `<name>.json` beside the page `<name>.html`."],
    ["dashboard.field", "A field of the manifest is malformed: a key it does not have, a `title` that is not one line of 1 to 80 characters (or `{ en, fr }`), an `agent` not written `<chart>/<agent>`, an `updatedAt` that is not an ISO date.", "Keep `schema`, `title`, and when they apply `agent` and `updatedAt`; write the date as `2026-12-21T08:00:00Z`."],
  ]),
  ...rows("thread", [
    ["thread.schema", "The file is not a thread of this version, or not an object.", "Thread files are written by the engine: report the file as a bug of the engine, with its `schema`."],
    ["thread.key", "A key the thread, a side, its limits, a turn or its result does not have.", "Thread files are written by the engine: report the file as a bug of the engine."],
    ["thread.field", "A field of the thread is malformed: its id, space, kind and task, subject, a side (`from`, `to`, two charts), depth and parent, limits, a date, a turn's size or files, its result's state, note or files.", "Thread files are written by the engine: report the file as a bug of the engine."],
    ["thread.state", "The state does not fit the fields: a result or a closing date on a waiting thread, `waiting` on a closed one or for the side that just wrote, a closed thread without its result, files on a result that is not `done`.", "Thread files are written by the engine: report the file as a bug of the engine."],
    ["thread.turns", "The turns are not numbered from 1 in order, the opener does not write the first and the sides do not take turns, or there are more than `limits.turns`.", "Thread files are written by the engine: report the file as a bug of the engine."],
  ]),
];

const BY_ID = new Map(RULES.map(r => [r.id, r]));
/** The rule of an id, or undefined. */
export const ruleInfo = (id: string): RuleInfo | undefined => BY_ID.get(id);
/** The protocol's rules alone (the errors page of the global space). */
export const PROTOCOL_RULES: readonly RuleInfo[] = [...RULES];

/** Adds an app's rules to the table (an id already there is refused: ids are never shared). */
export function registerRules(list: readonly RuleInfo[]): void {
  for (const r of list) {
    if (BY_ID.has(r.id)) { if (BY_ID.get(r.id) === r) continue; throw new Error(`rule ${r.id} is already registered`); }
    BY_ID.set(r.id, r);
    RULES.push(r);
  }
}
