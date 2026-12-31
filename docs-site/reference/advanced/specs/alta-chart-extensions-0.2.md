---
title: "The extensions of Alta to the Agent Chart"
type: "reference"
---

# The extensions of Alta to the Agent Chart

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-chart-extensions-0.2.md"><code>docs/standards/alta-chart-extensions-0.2.md</code></a> · <code>npm run docs:gen</code></p>

The format of a chart is [alta.chart/0.2](alta-chart-0.2), one page, and most charts need nothing else. This page is
for what that one leaves out: three extensions the engine Alta OS reads, and what the engine does with a chart once it
is read. Their fields go in `extensions`, under these names:

| Extension | What it adds | On a host that does not know it |
|---|---|---|
| `ai.altasystem.engine` | what the engine does beyond the core: steps and proofs of its own, sign-ins, flows, services, spaces, other needs, required charts, modules | the chart usually names it in `requires`, and is refused |
| `ai.altasystem.output` | a document the agent makes, laid out by the engine, and the conversation that adapts it (sections 9a and 9b) | the chart is installed without it, or refused when it is in `requires` |
| `ai.altasystem.store` | the page of the chart in a library: categories, pictures, price (section 3) | the chart is installed, its page is plainer |

An app built on the engine has an extension of its own, on a page of its own documentation (section 3a).

Code: [`core/charts/`](https://github.com/altasystem-ai/alta/tree/main/core/charts) (`short.ts` (the core format read into the engine's shape), `chart.ts` types and `checkChart`,
`values.ts`, `semver.ts`, `plan.ts` (the install plan), `conditions.ts`, `repairs.ts`, `owners.ts` (what an installed chart
owns), `external.ts` (locality and online services), `extensions.ts` (the envelope of an app's data)),
[`core/runtimes/`](https://github.com/altasystem-ai/alta/tree/main/core/runtimes) (the runtime a chart runs on: [alta-runtime-0.1](alta-runtime-0.1)), `engine/lib/alta_chart.py` (the
engine's reader), [`server/charts/`](https://github.com/altasystem-ai/alta/tree/main/server/charts) (admission, release records, guard loop). Tests: [`tests/chart-short.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/chart-short.test.ts),
`tests/charts*.test.ts`, `engine/tests/test_core_agents_chart.py`.

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

A chart is **data**. It names executors, checks, sign-in tools and repair kinds from closed lists that live in code.
Nothing in a chart is run as code, there is no templating language, and nothing is written to the machine before the
owner agrees to a plan card.

## 1. Words

| Word | Meaning |
|---|---|
| owner | the person of the core page |
| runtime | the agent program the agents run on, such as OpenClaw or Hermes |
| value | the answer to a question of the core; never a secret |
| mind | the kind of need the core calls `model` |
| sign-in | an account or a device the chart connects, proven by a read-only check |
| part | one unit of work with `plan`, `apply` and `check` |
| proof | a read-only check, with a role: `installed`, `ready` or `alive` |
| repair | a named fix from a closed list of kinds, tied to an `alive` proof |
| grant | the owner's standing yes for one repair of one chart |
| release | the record of an installed chart on a machine: version, values, conditions |
| condition | the single state word of a part, a proof or a release |

## 2. How a chart is read

The engine reads `chart.json` into one shape of its own, kept in memory and never written by an author. **The sections
below describe that shape**: when one of them says `agents[].model` or `values`, this table says where it comes from. A
problem is always told with the name of the field the author wrote.

| In the core | In the engine's shape |
|---|---|
| `name`, `displayName`, `description` | `id`, `title`, `summary` |
| `agent`, `agents.<id>` | an entry of `agents`: `displayName` is `name`, `description` is `summary` |
| `instructions` | the file `AGENTS.md` of the agent; the engine writes its `SOUL.md` and `IDENTITY.md` when the chart gives none |
| `tools`, `deny` | `permissions.tools`: what is allowed, and every other Alta tool denied by its name |
| `needs.model`, `needs.model-<word>`, `strength` | the needs `mind`, `mind-<word>` and their `tier` |
| `questions.<id>` with `ask`, `type`, `optional` | `values.<id>` with `label`, `kind`, `required` |
| `automations.<id>` with `prompt` | an entry of `automations`, its key `<chart>-<id>` (or the id when it starts with the name of the chart), its `message` |
| `when: { "<question>": <answer> }` | `when: { "value": "<question>", "is": [<answer>] }` |
| `platforms` | `support.platforms`; hosted machines are supported when `linux` is one of them |
| a text in one language | the same text in every language |
| `checks.<id>` | a proof `alive` of that id |

**What the engine works out**, so that nobody writes it:

| For | Step | Proof | Repair |
|---|---|---|---|
| an agent | `agent-<agent>` | ready: the agent is there | made again |
| an automation | `auto-<automation>`, after its agent | `ran-<automation>`: it ran when it was due, unless a check of the chart watches it | `again-<automation>` |
| a server of a plugin | `mcp-<server>` (section 10a) | the server answers in the runtime, looked at every hour | its step is offered again |
| a need | the connection of its provider (section 4a) | ready: the need answers | |

An id is cut at 32 characters. The capabilities, the kind and, unless the chart says it, the `locality` are worked out too
(sections 3 and 8).

### The fields of `ai.altasystem.engine`

| Field | What it says | Section |
|---|---|---|
| `parts` | steps of its own, from the closed list of executors. They come before the steps worked out, which wait for them; one with `"last": true` comes after | 11 |
| `proofs`, `repairs` | proofs and repairs of its own, added to those worked out | 12, 13 |
| `steps: "none"` | no step, proof or repair is worked out: the engine's own installer makes what the chart names. Alta's own charts only | 11 |
| `needs` | the kinds the core does not have (`speech`, `transcription`, `embeddings`, `rerank`, `browser`, `database`), or what is added to a need of the core, by its id | 4a |
| `signins` | the accounts the owner signs in to | 5 |
| `requires` | the versions of Alta OS and of runtimes, and other charts | 7 |
| `resources`, `support`, `locality`, `external` | what it takes on the machine, where it runs, the online services it talks to | 6, 8 |
| `space`, `knowledge` | the place several agents share, and what they write there | 3b, 9 |
| `flows`, `events`, `services`, `uses`, `models`, `hooks` | work in several steps, what starts it, programs that stay on, those of another chart, local models, the owner's own points | 9 |
| `groups` | the questions that go together on a screen | 4 |
| `package` | the scripts of a module; Alta's own charts only | 10 |
| `kind` | `module`, `package`, `system`, `runtime`, `content` or `bundle`; without it, worked out | 3 |
| `origin` | `alta` on the charts that come with Alta OS; `community` when absent | 3 |
| `runtime`, `main` | a chart that installs a runtime, and the main agent | 4b, 9 |

Four fields add to an entry of the core, by its id. What they add has the names of the engine's shape:

| Field | What it may add |
|---|---|
| `agents.<id>` | `role`, `domain`, `emoji`, `threads`, `watch`, `instance`, `when`; `files` (texts of its own beside `AGENTS.md`), `tools` (Alta tools the core has no word for), `exec` |
| `automations.<id>` | `edition`, `optional`, `key`, `x-<runtime>`; or a whole automation, for one that a program starts and not the clock |
| `values.<question>` | `kind` (`email`, `path`), `pattern`, `min`, `max`, `from`, `suggest`, `ideas`; `choices.<id>` (`icon`, `resources`, `host`, `off`); `soon`: choices announced and not there yet, `{ <id>: text }` |
| `plugins.<folder>` | `share` | 

The files these fields name are anywhere in the chart, by their path from its folder.

```json
"requires": ["ai.altasystem.engine"],
"extensions": {
  "ai.altasystem.engine": {
    "flows": ["flows/orders"],
    "parts": [{ "id": "orders", "do": "flow.add", "args": { "flow": "orders" }, "undo": "auto", "last": true, "proof": [{ "type": "flow", "id": "orders" }] }]
  }
}
```

**Rights.** Everything these fields add is shown before installing with the rights of the core. Scripts and programs run
outside a sandbox stay kept for Alta's own charts.

**Limits.** An icon is `assets/icon.png`, 256 KB at most. A text file 256 KB, `chart.json` 256 KB, the whole chart 20 MB
(`chart.size`). Every object of an extension may carry a `"$comment"` string: it is ignored and never shown.

## 3. The page in a library, and the kinds

### The fields of `ai.altasystem.store`

| Field | Type | Rule |
|---|---|---|
| `categories` | 1 to 3 of the closed list below | where the chart is found (`chart.categories`) |
| `why` | text | the problem it solves, in a few sentences |
| `previews` | `Preview[]` | what the chart makes, below (`chart.previews`) |
| `price` | `"free"` \| `"paid"` (default `free`) | the amount is in the catalog, never in the chart (`chart.price`) |
| `privacy` | `"personal"` \| `"shareable"` (default `personal`) | whether it may be published: agent, team, module, package and skill only (`chart.privacy`, section 8) |
| `changes` | text | what changed in this version, in plain words (`chart.changes`) |
| `connects` | `{ kind, directions? }` | the chart only connects the machine to something of the owner's (section 3c) |
| `status` | `"ready"` \| `"draft"` \| `"soon"` (default `ready`) | a draft is listed, checked, and refused at install (`chart.status`). A chart that is `soon` is announced: it has an icon (`chart.soon`), it is only its card, and it is never installable |

The name, the sentence, the author, the license, the keywords and the icon are those of the core. **Three things are never
written by an author**: that the chart was reviewed, who published it and where its files come from. The library says
them ([alta-index-0.1](alta-index-0.1)); the publisher of a chart is the id made from its author's name.

- Categories (closed, `CHART_CATEGORIES` in [`core/charts/chart.ts`](/reference/advanced/core-api/charts-chart)): `assistant`, `writing`, `research`, `media`,
  `home`, `work`, `developer`, `system`.
- `license` should be an SPDX identifier or expression (`MIT`, `Apache-2.0`, `MIT OR Apache-2.0`, `LicenseRef-<name>`
  for your own terms); anything else is a warning (`chart.license-spdx`).
- A signature is never in `chart.json`: a file cannot sign the folder it is part of. Signatures travel next to the chart.

### Texts address nobody

Every text an owner reads in a chart (its name and its sentence, a question and its choices, the why of a need, the title of an
automation, a check or a step, the purpose of a service) speaks to nobody. In French it never says tu or vous: none of the whole words tu, te, t',
ton, ta, tes, toi, vous, votre, vos (any case; t' before a letter: `t'écrit`). This is an error (`chart.texts-address`).
In English it says neither you nor your (you, your, yours, yourself) when an impersonal form exists: a warning.

- "Un agent qui écrit chaque matin", not "Un agent qui t'écrit chaque matin". "Le fuseau horaire du propriétaire",
  not "Ton fuseau horaire". "An agent that writes every morning", not "An agent that writes to you every morning".
- The tone belongs to the piece that shows the chart, never to the chart: the journey (`alta.onboarding`, the words of
  its steps, its choices and its inputs) says tu in one app and vous in another, a company app. The same chart reads
  right in both.
- The words the library writes around a chart follow the same rule, because every piece that shows a chart reads
  them as they are: the steps of the install plan (`installPlan`; consent, needs, values, sign-ins, parts, ready, remove,
  rollback: titles, hints, choices, inputs), the provider table's words, the risk, locality and data words, and the
  words of states and reasons (`content/copy/<lang>/conditions.json`, `content/copy/<lang>/system.json`). The same
  `addressWords` checks them ([`tests/charts-texts-address.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/charts-texts-address.test.ts)).
- What a chart carries for an app (its `extensions`, section 3a) keeps that app's voice and is not checked by this
  rule: the app's own standard says how its words speak.

### Previews

```
previews: Preview[]                 1 to 6
Preview {
  file: path | { en: path, fr: path }  a file of the chart: .png or .webp (512 KB at most), .opus or .mp3 (1 MB, about
                                    30 s); one per language when it shows words (RFC 0060)
  caption: Text                     what it shows, in a sentence that addresses nobody
  when?: When                       shown only while a value is one of a list, or a need is bound to one of its providers
}
```

A catalog shows a chart's previews before it is added, beside its questions: the page the briefs make, a few seconds of
a voice. `when` is the condition of section 4 ("Conditions on a value"): the preview follows the answer being given
(`{ "value": "delivery-target", "is": ["remarkable"] }`, `{ "need": "speech", "is": ["qwen3-tts"] }`), and a preview
without `when` is always shown. Like `icon`, a preview is a file of the chart folder that is shown or played, never run:
no SVG, no address. The validator checks that the file exists, its type and its size; a `when` that names an unknown
value or need is refused (`chart.when`). A chart without previews is shown with what it does through the day (its
`automations`) and what it takes of the machine (`resources`).

### Kinds (closed)

The kind is worked out: `team` with two agents or more, `agent` with one, `skill` for plugins alone, `module` for the rest. A
chart of the engine writes the others.

| `kind` | What it installs | Must have | Must not have |
|---|---|---|---|
| `agent` | one agent | `agents` with exactly one entry, `proofs.ready` | |
| `team` | several agents that work together | `agents` with two entries or more, `proofs.ready` | |
| `module` | a capability around the agents: skills, commands, automations | `parts`, `proofs.ready` | |
| `package` | a standalone tool a module uses (a command, or an MCP server: `mcp`, section 10a) | `package`, `proofs.installed` | `agents`, `automations` |
| `skill` | one skill or a few | `skills` | `agents`, `services` |
| `system` | a layer of Alta OS itself (the chart `alta-os`: the part `base`, then the first seven parts of the engine) | origin `alta` | |
| `runtime` | the runtime agents run on, and its adapter (`runtime-<id>`) | origin `alta`, `runtime`, a part `runtime.install`, proofs `{ type: runtime }` | `agents`, `automations`, `skills` |
| `content` | data for one app or several, and nothing else | one extension at least (section 3a) | anything that acts on the machine (below) |
| `bundle` | several published charts, each as its own instance, after one consent (RFC 0037) | `requires.charts` with 2 to 12 entries | anything of its own (below) |

A **package** chart of type `alta-module` with no `parts` is installed by the engine with the modules that name it
(`package.module.packages`). Asked for alone, it is refused with the reason `NotAlone`: nothing would be installed.

A **content chart** is data for an app: everything it carries is in its `extensions`. It has no `parts` (`"parts": []`),
no `agents`, `automations`, `services`, `signins`, `skills`, `needs`, `hooks`, `repairs`, `models`, `uses`, `runtime`
or `main`, its `capabilities` are `[]`, and its `package` is absent or `{ "type": "data" }` (`chart.data-only`). It writes
nothing on the machine: its install plan is the consent and its `ready` proofs, its risk is `low`, and it is local by
construction (section 8). The app its extension names reads the data once the release exists.

### Bundles

Code: [`core/charts/bundle.ts`](/reference/advanced/core-api/charts-bundle) (`bundleMembers`, `bundleProblems`, `bundleReady`), [`core/charts/plan.ts`](/reference/advanced/core-api/charts-plan)
(`bundleConsent`). Proposal: RFC 0037 (`rfcs/0037-bundles.md`).

A **bundle** installs a whole service in one go: a sales team, the agents of a restaurant. Its only content is the list
of its **members**, `requires.charts`: 2 to 12 published charts, in order, each `{ id, version, optional? }`. It copies
nothing. Each member is installed as its own instance of the space, with its own release, role, values, needs and
updates, exactly as if it were installed alone.

- It has `"parts": []` and `"capabilities": []`, and no `agents`, `automations`, `skills`, `services`, `signins`,
  `needs`, `values`, `mcp`, `flows`, `hooks`, `repairs`, `extensions`, `main`, `runtime`, `models`, `uses`, `events`,
  `knowledge`, `connects`, `package`, `locality`, `external` or `privacy` (`chart.bundle`, `chart.locality`,
  `chart.privacy`). What it asks for is what its members ask for.
- It declares no proofs: its `proofs.ready` are generated, one `chart { id, version }` per member that is not optional
  (`bundleReady`). A member is listed once; at least one member is not optional.
- Its scope is `space` by default. A bundle of the machine scope lists no member of space scope.
- A member is a chart of kind `agent`, `team`, `module`, `skill` or `content`; never `system`, `runtime`, `package` or
  another `bundle`. Where the reader knows the other charts (the catalog, `alta lint` of several folders, the index), a
  member it knows is of a kind a bundle holds (`chart.bundle`), and no two members give the same role in the space (`chart.bundle-roles`: one of
  them would be refused at its install, `RoleTaken`). A member that requires a role a member listed after it gives is a
  warning: list the lead first.
- `optional: true`: ticked by default; the owner may leave it out at the consent (`without`, below).

**Its install** (section 15): one consent, the sum of the consents of the members to install (what each asks for, the
highest risk and every reason once, each need, what leaves the machine, what repairs itself); a member already
installed at a version in its range is said to be here and asks nothing. Agreeing writes the bundle's release, then the
release of each member to install, as if each one's own consent were given (`POST /api/charts/consent` and
`POST /api/charts/install` take `without`, a list of optional member ids left out). Each member then goes on with its own
plan, driven like an install the owner agreed to (what needs an answer waits for the owner, in that member's page). The
bundle's plan has one step `member-<id>` per member (selector `member:<id>`), proven by its release, then its ready
proofs. A member it installs that the catalog does not have, has no version in its range, or that this machine or
this space refuses greys the bundle (`RequiresMissing`, each such member named with its reason): its consent and its
install are refused (409) and nothing is recorded. A member that still cannot be recorded is said with its reason; the
others go on, the bundle is not ready, and `alta install` fails.

**Afterwards.** The members follow their own versions; the bundle only fixes ranges. A new version that adds a member
or widens a range is a widening (section 8). Removing a bundle removes its release only: the members stay, each removed
on its own. Removing a member alone is allowed; the bundle's proof of it then fails. The machine's document lists a
bundle's members and their axes (alta-system-1 §3, `members`).

## 3a. Extensions

`extensions` holds data a chart carries for apps, by app id. The protocol checks only the envelope; what is inside an
extension is specified by its app, on the app's own page, and checked by a validator the app registers in code.

```
extensions: {
  <app id>: { … }          a JSON object, the app's own fields
}
```

| Rule | |
|---|---|
| App id | dotted lower-case words, two to four: `^[a-z][a-z0-9]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$` (`alta.world`, `alta.company`, `acme.notes`) |
| Value | a JSON object; `"$comment"` is ignored as everywhere |
| Size | 128 KB of JSON at most per extension, 8 extensions at most; `chart.json` stays 256 KB at most |
| Files | an extension's files are anywhere in the chart, by their path; text files 256 KB at most (section 2) |
| Data only | nothing in an extension is run, and no executor, check or path of the chart is read from it |

Every rule is `chart.extension` (an error), but one:

- **An unknown extension is left out, and said.** A reader that has no validator for an app id leaves the extension
  out with a warning (`chart.extension-unknown`): `alta lint` prints it, an install goes on without it. An install
  never fails because of an extension it does not know.
- **An extension never widens the chart.** It cannot declare an executor, a need, a part, a sign-in, an online service,
  a capability or a permission: those are the chart's own fields, and the plan, the consent, the risk (section 8), the
  locality, the widenings and the index are computed from them alone. Changing only an extension never asks for the
  consent again.
- **Validators are code.** An app registers its validator (`registerExtension({ id, standard, problems })`,
  [`core/charts/extensions.ts`](/reference/advanced/core-api/charts-extensions)) at a composition point: the server, the CLI, the SDK. Its problems are the chart's
  problems, with their field under `extensions["<app id>"]` and the app's own rule ids. A file never adds a validator.
- An app's extension follows the versioning of this standard: a field it adds is optional, or the app says on its page
  how an older reader treats it.

The extensions known in this repository, each specified on its app's page: `alta.world`
([alta-world-extension-0.1](/world/reference/specs/alta-world-extension-0.1)), `alta.os` (the tabs of the page of an instance,
[alta-os-extension-0.1](alta-os-extension-0.1)).

## 3b. Space

Code: [`core/spaces/spaces.ts`](/reference/advanced/core-api/spaces-spaces) (`chartScope`, `chartSpaceProblems`, the roles of a space), [`core/spaces/space-id.ts`](/reference/advanced/core-api/spaces-space-id).
Proposal: RFC 0020 (`rfcs/0020-spaces-and-chart-instances.md`). The spaces of a machine are their own file
([alta-spaces-0.1](alta-spaces-0.1)).

A machine holds one or more **spaces**: named partitions, each with its chart instances, its connections and its place
to talk. A chart says whether it is installed once per space or once per machine, and the role its agents hold in
their space, in one optional top-level field:

```
space?: {
  scope?: "space" | "machine" | "project"   default: "space" for kinds agent, team and bundle (see Scope), "machine" for every other kind
  roles?: { <role>: <agent id> }   1 to 4; a role is ^[a-z][a-z0-9-]{1,31}$, no "--", never "member"
  requires?: <role>[]              roles another instance of the same space holds before this one installs
  uses?: "mcp:<server>"[]          shared MCP servers of the space another instance declares (section 10a)
  main?: <role>                    a role of `roles`: where the machine's main agent holds it, its agent is the main agent
}
```

- **Scope.** A `system`, `runtime`, `package` or `skill` chart is always of the machine scope. A chart that lists
  `services` (one owner per port and label on a machine, section 9) or `hooks` is of the machine scope by default, and
  may not say `space`. A `module` or `content` chart may say `"scope": "space"`. An agent or team chart whose agents allow an
  MCP server the machine registers for every agent (`gbrain`, the machine's memory) is of the machine scope by
  default, so a chart written before spaces stays valid; with `"scope": "space"` it is refused (`chart.space-cross`):
  what it would read was written by agents of every space.
- **An instance** is one install of a chart in one space, written `<space>/<chart>` (`atelier-nord/social-posts`); a
  chart of the machine scope is `machine/<chart>`. A space holds one instance of a chart id at most.
- **The scope `project`** (RFC 0029, [alta-spaces-0.1](alta-spaces-0.1) §9): a `module` or `content` chart may say
  `"scope": "project"`; every other kind is refused (`chart.space`). It is installed once per project of a space, the
  instance `<space>/<chart>@<project>` (`atelier-nord/alta-architecture@site`). Such a chart may hold values, needs,
  sign-ins, `external`, `automations`, `proofs`, `requires.charts` and `parts` whose executors act for the project
  (`project.kit`, `automation.enable`); it declares no `agents`, `mcp`, `flows`, `services`, `hooks`, `space.roles` or
  `space.uses`, and a chart of another scope never names `project.kit` (`chart.project-scope`). `space.requires` is
  resolved in the project's space. The part `project.kit { kit, minds? }` names a kit of the engine's closed list, and
  `minds` lists 1 to 4 needs of kind mind as `need:<id>`, each once (`chart.project-kit`); the plan gives the step the
  providers of those needs, the instance's `chart`, `space` and `project`, and adds the generated step `project`
  (check `project`, the folder is still a git work tree) right after the consent. A project chart binds no runtime: its
  minds are the coding tools' own sign-ins.
- **The automations of a project chart** (RFC 0047). The `agent` of each is `"role:<role>"`, a role listed in
  `space.requires`: the agent of the space that holds it when the step runs (in `default`, the main agent when it does).
  At least one part `automation.enable` names it by its `key`: that step makes it in the runtime, on, and the removal of
  the instance takes it away. It has no `x-<runtime>` block. Any of these missing is `chart.project-scope`. Its name in
  the runtime is `<space>--<project>--<key>`, the space written even when it is `default` (`atelier--site--weekly-review`,
  64 characters at most, `NameTooLong`). What the agent is told is the project's context and folder, then the message,
  where <code v-pre>{{project}}</code> and <code v-pre>{{project_title}}</code> are filled; the server writes it again when the project's title or context
  changes. An `automation` check of the chart names the `key` of the chart: the plan gives it the runtime name.
- **Roles.** A role is held by one agent of a space at most, and one agent holds one role at most. `lead` is the only
  word with a meaning: the agent that speaks for the space to the owner. Every other agent of the space is a
  **member**. The other words are the author's: they name an agent so that another chart can address it by role.
  `space.roles` is apart from `agents[].role` (section 9). A chart with `requires: ["lead"]` is greyed in the catalog
  of a space with no lead (`Blocked`, reason `RoleMissing`); a role another instance holds is refused at consent
  (`RoleTaken`); an instance whose role another instance requires is not removed (`RoleNeeded`).
- **The machine's main agent as a holder.** A system chart's `main.roles` (section 9, "The main agent") gives the
  runtime's main agent a role of the space `default` (Alta's machine chart: `lead`). There, a chart that requires that
  role is satisfied by the main agent, and a chart that gives it to an agent of its own is refused (`RoleTaken`),
  unless it says `main` with that role: then, in `default`, its agent of that role **is the main agent**. Its part
  `agent.create` runs with `main: true` and gives the main agent the agent's skills and automations only (no file, no
  model, no identity, no tool policy); its flows' agent steps, its automations, its Alta server and the threads to its
  agent go to the runtime's `main`; its removal takes back exactly what it gave, and the main agent stays (RFC 0032,
  [alta-spaces-0.1](alta-spaces-0.1) §4). In a space where no main agent holds the role, the chart creates its agent
  as usual. `main` names a role of `roles` (`chart.space`).
- **Names.** `--` separates a space from a name in the runtime (`atelier-nord--writer`): an agent id, an automation
  key, an MCP server id, a role or a flow id never holds `--` (`chart.name-dash`). The chart always names its own ids;
  the server resolves them to runtime names (`runtimeName`): the id as written in the machine scope and in the space
  `default`, `<space>--<id>` in any other space. The Alta server of an instance is `alta-` and the first 10 hex digits
  of `sha256("<space or machine>/<chart>")` (`altaServerName`), so a chart never names `mcp.alta-<…>` (`chart.mcp-alta`).
- **Changing the scope** in a new version is refused as an upgrade (`ScopeChanged`): remove, then install. A new role,
  a new `requires` or a new `uses` is a widening (section 8).

```json
"space": { "roles": { "marketing": "writer" }, "requires": ["lead"], "uses": ["mcp:posts"] }
```

```json
"space": { "scope": "project", "requires": ["cto"] },
"parts": [{ "id": "kit", "do": "project.kit", "args": { "kit": "alta-architecture", "minds": ["need:mind", "need:mind-second"] },
            "undo": "none", "proof": [{ "type": "project-kit", "kit": "alta-architecture" }] }]
```

Examples: [`examples/chart-agent/space-lead`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/space-lead) (the lead, with a plugin whose server the space shares, section 10b), [`examples/chart-agent/social-posts`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/social-posts)
(a member that requires a lead and uses the shared server), [`examples/chart-module/alta-architecture`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-module/alta-architecture) (a project chart).

## 3c. Connector

Code: [`core/charts/connects.ts`](/reference/advanced/core-api/charts-connects) (`connectsOf`, `isConnector`, `connectsProblems`), [`core/charts/needs.ts`](/reference/advanced/core-api/charts-needs)
(`CONNECTION_KINDS`, `DIRECTIONS`, `KIND_DIRECTIONS`). Proposal: RFC 0031 (`rfcs/0031-machine-connections.md`).

Some charts add a capability (a morning brief, a team). Others only connect the machine to something of the owner's
(a mail and a calendar, a tablet, a drive, a voice on the machine): the other charts use them. Such a chart says it is
a **connector** in one optional top-level field:

```
connects?: {
  kind: "channel" | "source" | "account" | "machine"
  directions?: ("read" | "send")[]              what a source is used for
}
```

| Kind | Means | `directions` |
|---|---|---|
| `channel` | where the owner writes to the agents: they read the messages sent to them there and answer | none: left out |
| `source` | what the agents read of the owner's (mail, a calendar, a tablet, a drive), where they send files | `read`, `send`: 1 or 2, each once (required) |
| `account` | an online service the owner signs in to (a mind, a voice, a transcription, embeddings) | none: left out |
| `machine` | a part of the machine, what runs on it (a local voice, a local transcription, a local database) | none: left out |

- **A module only.** Only a chart of kind `module` may say `connects` (it installs a program, a sign-in, a sync), and
  never one of scope `project` (a connector is installed once per machine or per space).
- **Never a card.** A catalog row of a connector has `listed: false`, whatever its `categories` or its `status`
  (`listingOf`, [`core/charts/listing.ts`](/reference/advanced/core-api/charts-listing)), and carries `connects`. It is set up where the machine's connections are
  (the document's `connections`, [alta-system-1](alta-system-1) §3b); its add drawer (`#charts/<chart>/add`) opens
  from there. The charts that use it bring it with `requires.charts` (section 7), for one answer only with its `when`:
  a chart that signs in to a source's account requires that source, so that the Sources page lists it as connected.
- **Widens nothing.** `connects` changes where a chart is shown, never what it does: its plan, its consent and its
  risk are computed from its other fields. Adding or changing `connects` in a new version asks for no consent.
- An announced connector (`status: "soon"`) may say `connects`: the machine's connections list it as one to come.

Every problem is `chart.connects` (an error): an unknown key, a kind outside the list, no `directions` for a source,
a direction twice or one its kind does not have, any `directions` on a channel, an account or a part of the machine, `connects` on a chart that
is not a module or that is of scope `project`.

```json
"connects": { "kind": "source", "directions": ["read", "send"] }
```

```json
"connects": { "kind": "machine" }
```

**A catalog row says what a chart uses** (`uses`, `usesOf`, [`core/charts/listing.ts`](/reference/advanced/core-api/charts-listing)): each need, in the chart's
order, `{ need, kind, provider?, connected, optional? }` with the provider it goes with on this machine (`bind`:
bound, to connect or preselected) and `connected` when nothing is left to connect: bound, preselected because it is
already connected (rule 5), or a provider with no sign-in (for a provider a chart puts on the machine, that chart
installed); then each chart of `requires.charts` that is a connector,
`{ chart, connects, connected, optional? }`, `connected` when it has a release on this machine. A store shows it as
the card's "Uses" line.

Example: [`examples/chart-module/connector`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-module/connector) (a source that reads: a plugin with one online server, section 10b, its key asked once, and its read-only proof).

## 4. Values

What the owner chooses: the questions of the core, with what `values.<question>` of the extension adds. Values are asked once, at install (the install dialog, or the value steps of the install
plan, section 15), kept in the release record, and can be changed later by an upgrade (a change is a new plan, never
a silent edit). Until the release is `Ready`, a value step's "change" rewrites the current revision instead. A need's
provider is not a value: after `Ready` it changes by a new revision of its own (§14, "A provider changed after
Ready").

```
values: { <id>: Value }          id: ^[a-z][a-z0-9-]{0,31}$
Value {
  kind: "text" | "choice" | "email" | "path" | "time" | "number" | "boolean"
  label: Text, hint?: Text
  required?: boolean (default true)
  default?: string | number | boolean
  from?: Source | Source[]                    answered with no question, by the first that has an answer
         Source = "answers.<key>" | "owner.<key>" | "values.<id>"
  suggest?: Idea | Idea[]                     text: what the field starts with; the question is still asked
         Idea = "computer.first_name" | "computer.full_name" | "answers.<key>" | "owner.<key>"
  when?: { value, is }                        asked only for these answers of another value (RFC 0058)
  ideas?: { folders: Tablet | "$<id>" }       text: names of this machine proposed under the field (RFC 0060)
        | { agents: true }
         Tablet = "remarkable" | "ipad"
  text:    min?, max?, pattern? (anchored, 200 characters at most)
  number:  min?, max?
  choice:  choices: Choice[]
  secret?: never
}
groups?: Group[]                 1 to 12 (RFC 0055)
Group { id, title: Text, lead?: Text, values: ValueId[], ask?: true, advanced?: true }
Choice { id, label: Text, hint?: Text, recommended?: boolean, icon?: string, soon?: boolean, resources?: Resources, host?: HostCond,
         off?: { host, why: Text } }
```

Rules:

- An author writes `ask`, `type`, `choices` and `default` in the question; `kind` here is for the two the core does not have,
  `email` and `path`.
- The kinds are those of `INPUT_KINDS` ([`core/runs/inputs.ts`](/reference/advanced/core-api/runs-inputs)) without `secret`. A value is never a secret, and a
  default that looks like one (`looksSecret`) is refused (`chart.value-secret`).
- `from` only names keys of the engine's answers file (`slug`, `language`, `timezone`, `display_name`, `channel`,
  `embeddings`, `default_model`) or of the owner profile (`slug`, `display_name`, `language`, `timezone`, and
  `mind` and `channel`, the owner's default provider of each kind, section 4a) (`chart.value-from`). In a list, the first
  source whose answer fits the value's rules wins (RFC 0018).
- `from: "values.<id>"` makes a text value from another one: as it is when it fits, else its first word in plain
  lowercase letters and digits ("Zoé Martin" gives `zoe`). It follows its source until the owner answers it directly.
- `suggest` fills the field, it never answers: the question is asked with the suggestion in it, and nothing is kept
  until the owner continues. `computer.full_name` is the name of the account open on the computer (macOS `id -F`, the
  account's record on Linux), `computer.first_name` its first word; both are read on the machine when the plan is made,
  and sent nowhere. In a list, the first source whose answer fits the value's rules wins; with none, the field starts empty.
  Only a text value without `default` has one, and `computer.<key>` is never a `from` (`chart.value-suggest`).
- `when` (RFC 0058) asks a value for one answer of another value only: the voice, once an audio is wanted. With another
  answer the chart runs as if it did not declare the value: no step, no answer kept, not even its `default`, and a `when`
  that tests it does not hold. It names a value of this chart, a choice or a boolean, that has no `when` itself (`chart.when`).
- A `time` (RFC 0059) is an hour of the day, `HH:MM` on 24 hours, asked with an hour picker and read in the owner's time
  zone. The hour of an automation (`schedule.daily: "$<id>"`, §9) names a value of this kind (`chart.ref-kind`).
- `ideas` (RFC 0060) proposes, under a text field, names read on this machine when the question comes: the folders of the
  tablet, named or the answer of a choice (`"$delivery-target"`). One pressed fills the field; any other name can be
  typed. `{ "agents": true }` proposes the agents of the machine by their name in the runtime, `main` first. Nothing is written, and with no answer in time the field stays alone (`chart.value-ideas`).
- `groups` (RFC 0055) puts values that go together under one title. With `ask`, an add screen asks them on one screen, in
  the place of the first; with `advanced`, the chart's page keeps them apart and the add asks none. A value is in one
  group at most, and one asked for the answer of another comes after it (`chart.groups`).
- The questions come in the order the chart declares its values, one asked for an answer of another right after it.
- An add screen asks the values with choices and those with no default, and answers the others with their default,
  changed later on the chart's page. The hour an automation of the main agent runs at (`schedule.daily: "$<id>"`, §9) is
  asked too, its default proposed.
- A value never picks a provider: that is a need (section 4a). A choice of two providers, or a value read from
  `answers.default_model` or `answers.channel`, is a warning (`chart.need-instead`), unless a need names it (`from`).
- A `choice` follows the choice rules shared by every format with choices: at most one `recommended` per host, at
  least one choice that can be picked on every reference host and on the smallest machine (`choice.recommended`,
  `choice.none-on-host`).
- `soon: true` announces an option that is not ready: shown greyed with "Soon", never picked, refused by the server as
  an answer (`choice.soon`). `icon` names an icon of the interface (a lowercase id, never a path or an address); one
  that does not have it shows the label's first letter (`choice.icon`).
- A choice with `resources` is greyed where the machine is too small, with the sentence of `shortText()`.
- A value whose `from` names an answer that is there and passes the value's rules is written into the release at the
  consent (`prefilled()`, [`core/charts/values.ts`](/reference/advanced/core-api/charts-values)): its step is answered with no question, shows the answer, and
  offers "change". This is how what the engine detected from the machine (a name, a language, a time zone) is
  confirmed, never asked again. A value with a `default` and nothing to read is answered the same way with its default
  (an optional value's `""` included): its step shows the default and offers "change". Only a value with neither is
  asked. A chart keeps the questions an owner must answer to the values with no default.
- A new revision of a chart already added (a setting changed, an update) asks nothing the add went without: an optional
  value (`required: false`) never answered is written `""` (`revisedValues()`), as when its step is left empty.

### References

A value is used elsewhere by writing `"$<id>"` as the **whole** string of a field. There is no interpolation inside a
string, no expression, no default operator, no loop.

- Allowed places: `parts[].args.*`, `signins.*.args.*`, `automations[].schedule.*`, `agents[].model.from`,
  `main.name` (a text value only, `chart.main-name`), parameters of a proof.
- A need is named the same way with `"need:<id>"` as the whole string, in the places of section 4a.
- The value's kind must fit the place: checked against the executor's `ParamSpec` by `paramProblems`
  (`chart.ref-kind`). An unknown id is `chart.ref-unknown`.
- Any <code v-pre>{{</code>, `${` or `<%` in an extension is refused (`chart.no-template`). The marks of the core are for instructions and
  prompts only.

### Conditions on a value

`when: { value: "<id>", is: [ "<choice id>" | true | false, … ] }` on a sign-in, a part, an agent, a skill of its own
(section 9), an automation, a service or a proof. Absent: always. One value, one list: no `and`, no `or`, no `not`. If a chart needs more logic, an
executor is missing.

`when: { need: "<id>", is: [ "<provider id>", … ] }` holds when that need is bound to one of these providers (section
4a); without `is`, `when: { need: "<id>" }` holds when the need is bound to any provider (an optional need not left
out). An unknown need or provider is `chart.when`. A part that writes for its need's provider says `{ need }` and
leaves the provider to its executor: a provider the executor has no form for is `Unsupported` there (section 14),
never a condition written in the chart.

## 4a. Needs

A chart says what it **needs** ("a mind", "a channel", "a browser", "embeddings", "a ranking", "a database", "a voice", "a
transcription") instead of naming Claude, Telegram, Chrome, Ollama, Postgres, a speech model or whisper. The owner binds each kind
once to a provider (their onboarding choices), and every chart reuses that binding unless it says otherwise. The
agents, parts and proofs name the need (`"need:mind"`); the engine binds it. Code: [`core/charts/needs.ts`](/reference/advanced/core-api/charts-needs) (the table
and `bind`, pure) and [`core/charts/bindings.ts`](/reference/advanced/core-api/charts-bindings) (what a binding adds to the chart, pure).

```
needs: { <id>: Need | true }        id: ^[a-z][a-z0-9-]{0,31}$, the same shape as a value id
Need {
  kind?: "mind" | "channel" | "browser" | "embeddings" | "rerank" | "database" | "speech" | "transcription"   only for a free id
  why?: Text                        the sentence of the consent step; default: one per kind
  accept?: string[]                 the providers allowed; absent: every provider of the kind
  model?: "provider/model"          a mind pinned to one model; excludes accept
  tier?: "light" | "mid" | "strong" | "strongest"   a mind only: how strong a model; excludes model; default "strong"
  features?: string[]               what the provider must offer, closed list per kind
  prefer?: string[]                 the recommendation order when the owner must choose
  default?: "<provider id>"         a candidate bound with no question when the owner has no default of the kind
  reuse?: "ask"                     ask each time, even when the owner has a default ("owner" is the default)
  optional?: true                   the chart works without it; it asks for no connection by itself (rule 2 below)
  apart?: "<need id>"               another need of the chart, of the same kind: never the provider that one goes with
  sites?: string[]                  a browser only: the sites where the agent must be signed in (host names)
  from?: "$<value>"                 a choice value of the chart asks it (below); then only why and features
}
```

**`prefer` recommends (asked, preselected); `default` decides (bound, shown with "change").** A need's `default` is
one of its candidates (its kind, inside `accept`; never with `model`: `chart.need-default-provider`), bound by rule 4b
below when the owner has no default of the kind; on a machine that cannot carry it, rule 5 or 6 asks.

**The kind comes from the id.** `mind`, `channel`, `browser`, `embeddings`, `rerank`, `database`, `speech` and `transcription` are their own kind; `mind-deep` or `channel-alerts`
(`<kind>-<anything>`) take the kind of their prefix. `kind` is written only for a free id (`"notify": { "kind":
"channel" }`); a kind that repeats what the id says is a warning, one that contradicts it an error (`chart.need-kind`).
Several needs of one kind are allowed (`mind-fast`, `mind-deep`).

**Three levels.** Broad: `{}` or `true`, any provider of the kind, and the owner's own choice is reused. Constrained:
`accept`, `features` (`{ "features": ["push"] }`: a channel that can write first). Pinned: `model` (a mind on one
model, such as `"anthropic/claude-sonnet-4-6"`). The standard's own defaults stay out of the chart: never
`"reuse": "owner"`, never `"optional": false` (`chart.need-default`, a warning). A need's `default` is not one of them:
it is the chart's choice of a provider, bound with no question.

Features (closed, `NEED_FEATURES`): a mind `tools`, `vision`, `long-context`, `json`; a channel `push`, `reply`,
`files`, `voice`, `buttons`; a browser `downloads`, `uploads`, `headful` (a window on the owner's screen); embeddings
and the ranking none in this version; a database `vector` (the extension `vector` can be created in the chart's database). Default
`why`: a mind "It needs a mind to think with." / « Il a besoin d'un esprit pour penser. »; a channel "It needs a channel
for its messages." / « Il a besoin d'un canal pour ses messages. »; a browser "It needs a browser signed in to the
sites it uses." / « Il a besoin d'un navigateur connecté aux sites qu'il utilise. »; embeddings "It needs a way to
index its memory for search." / « Il a besoin d'un moyen d'indexer sa mémoire pour la recherche. »; the ranking "It needs to know who
ranks what its search finds." / « Il a besoin de savoir qui classe ce que sa recherche trouve. »; a database "It needs a
database to keep its data." / « Il a besoin d'une base de données pour garder ses données. »; speech "It needs a voice
to read its texts aloud." / « Il a besoin d'une voix pour lire ses textes à voix haute. »; transcription "It needs a
way to turn voice notes into text." / « Il a besoin d'un moyen de transformer les messages vocaux en texte. » Speech
and transcription have no feature in this version.

**A need asked by a value** (RFC 0064). `"channel": { "from": "$audio-channel" }`: a choice value of the chart asks the
question in the chart's own words, at its own place. Each choice is `none`, or a provider of the kind by its id or by
the engine's word for it (`telegram`; `local` and `openai` for a voice), with every `features` of the need. Each
provider brings its sign-ins, its online service (`need-<provider>`) and the chart that puts it on the machine from
its row, held by the answer that names it (`when`); what the chart writes itself under the same id stays. Two needs may
name one provider, each by its own value: the second brings its own under `<id>-<need>`, and the same sign-in is asked
once. The first sign-in says the provider's sentence, then the need's `why`. The answer is a value: read as `$audio-channel`, tested by
`when: { "value": … }`. Nothing is bound: the owner's default is neither read nor changed, no need step is made, and
`need:<id>` names no need. A channel, a voice, a transcription or embeddings only; `accept`, `prefer`, `default`,
`reuse`, `optional`, `model`, `tier` and `sites` are refused with it (`chart.need-from`). Code: [`core/charts/asked.ts`](/reference/advanced/core-api/charts-asked).

**A mind's tier** (closed, `MIND_TIERS`, RFC 0028). `tier` says how strong a model the agent needs, never which one:
`light` (mechanical tasks: formats, names, checklists), `mid` (well-scoped tasks, volume), `strong` (everyday work,
reviews, orchestration; the default) or `strongest` (the hardest problems, advice to the other agents). The agent that
names the need (`"model": "need:mind-reviewer"`) is given the model of that tier of the provider the need is bound to
(the provider's `tiers`, below); the owner still picks the provider. `tier` is only on a mind and never with `model`
(`chart.need-tier`). The consent step names it after the provider (`TIER_WORDS`): "Thinking with the Claude
subscription, a strong model" / « Réflexion avec l'abonnement Claude, un modèle fort »; "a light model" / « un modèle
léger », "a mid model" / « un modèle moyen », "the strongest model" / « le modèle le plus fort ». A pinned need and a
model on this machine name no tier.

### Embeddings

```json
"needs": { "embeddings": { "default": "ollama" } }
```

How the memory indexes its pages for search: on this machine (`ollama`) or through a cloud API (`openai`,
`voyage`). What leaves the machine through a cloud provider is `files` (the text of the memory's pages). A cloud
provider's key is a sign-in of its row (`need-openai`, `need-voyage`: `signin.cli`, flow `secret`): the key goes from
the page to the owner's server, then on standard input to the program of its sign-in tool (§5), which keeps it where
the memory reads it; its status command says a key is set by its exit code only, and the key is never read back. A
chart never writes the key. The consent line: "Memory indexed on this machine · change" / « Mémoire indexée sur
cette machine · changer ».

`alta-os` declares it with `default: "ollama"`; its part `memory` is applied with `"embeddings": "need:embeddings"`
(the engine's word of the bound provider: `ollama`, `openai` or `voyage`) and names it in its proof's `inputs`, so a
new provider applies the part again: the memory is then indexed again, and with a cloud provider that costs money
(the part's plan card says both). The provider's row carries the proof (`need-ollama`, ...) and its repairs; the need
step of a `system` chart writes the engine's answers key `embeddings` (`owner.embeddings`).

### The ranking of a search

```json
"needs": { "embeddings": { "prefer": ["ollama", "openai"] }, "rerank": { "default": "memory-order" } }
```

Who puts the best results of the memory's search first (RFC 0066): the memory itself (`memory-order`, nothing is sent)
or a service that reads the search and the excerpts found (`voyage-rerank`). What leaves the machine through the service
is `files` (each search, and the excerpts to rank).

A provider of this kind works **beside** some providers of the embeddings (its row's `beside`), so the need is bound
after `embeddings`, and only the providers that go with that one are candidates:

| Memory indexed by | Who ranks | Asked |
|---|---|---|
| `ollama` | `memory-order` | no: a memory on the machine sends nothing |
| `openai` | `memory-order`, or `voyage-rerank` when the owner turns it on | yes, off by default |
| `voyage` | `voyage-rerank`, with the key of the embeddings | no: the service and its key are there already |

- **It follows the embeddings.** When the embeddings change, the ranking is bound again with them, in the same plan and
  the same revision (`followingBindings`). An owner's own choice stays when it is still possible; a ranking that was the
  only one possible was nobody's choice, so the need's `default` binds it again.
- **A change of ranking indexes nothing again.** The part `memory` is applied again and sets one setting of the memory.
  Turned off, the service's key is kept, and nothing more is sent to it.
- **A service that does not answer never stops a search**: the memory gives its results in its own order.
- `alta-os` applies its part `memory` with `"rerank": "need:rerank"` (the engine's word: `none` or `voyage`) and names it
  in its proof's `inputs`. The need step of a `system` chart writes the answers key `rerank` (`owner.rerank`).

The consent lines: "Search results ranked by the memory itself" / « Résultats de recherche classés par la mémoire
elle-même »; "Search results ranked by Voyage AI" / « Résultats de recherche classés par Voyage AI ».

### Speech and transcription

```json
"needs": { "speech": { "optional": true, "prefer": ["qwen3-tts", "openai-speech"] } }
"needs": { "transcription": { "prefer": ["whisper", "openai-transcription"] } }
```

A voice that reads a text aloud (`speech`), and voice notes turned into text (`transcription`), on this machine or
online (RFC 0019). `qwen3-tts` is the voice server of the chart `local-voice`, on the loopback only; it asks for 16 GB of
memory, so a smaller machine keeps it in the question, greyed with what is missing, and recommends the online one.
`whisper` is the model of the chart `local-transcription` (about 550 MB), bound into the runtime by
`transcription.connect`. Online, the OpenAI API, with a key signed in like the embeddings one (flow `secret`): the text
to read (`prompts`) or the recording (`audio`) leaves the machine. The consent lines: "Read aloud with a voice on this
machine" / « Lu à voix haute avec une voix sur cette machine »; "Voice notes transcribed on this machine" / « Messages
vocaux transcrits sur cette machine ».

### A database

```json
"needs": { "database": { "features": ["vector"] } }
```

Where the chart keeps its data (RFC 0015). The chart names no Postgres, host, port, role or password: it gets one
database of its own in the Postgres the owner's need is bound to. Both providers run on the machine, on the loopback
only, so nothing leaves it and no service is generated.

- `postgres-own`: a Postgres that is Alta's own (its data folder, its service, its port). Nothing to connect.
- `postgres-existing`: the Postgres that already answers on the machine. It is a candidate only on a machine where
  one was found (`found: ["postgres"]`, a fact of the machine in `Host.found`, read only). Nothing of it is stopped
  or reconfigured; a database is added to it, which its consent line says. Its choice says which Postgres it is, with
  what is known of it (`Host.facts`: `port`, `version`, `by`, what installed it): "PostgreSQL 18, installed with
  Homebrew, on port 5432". Never a path, a user or what it holds.

What was found counts when the owner chooses. An installed chart keeps the provider its release records: a Postgres that
is stopped, or too busy to answer when the machine is read, is still its database, never replaced by the other one
without a question; its proof says that it does not answer. The same for a provider's `resources`: they are asked when
it is chosen. A disk that filled up since, or a machine with less memory, never moves an installed chart to another
provider (a memory indexed on the machine to an online service).

With no Postgres found, `postgres-own` is the one candidate and is bound with no question (rule 3). With one found,
the consent step asks (rule 6), `postgres-own` first unless the need says `prefer`; the owner's answer becomes their
default of the kind (the engine's answers key `database`: `own` or `existing`), which the next chart reuses (rule 4).

The password of an existing Postgres is the sign-in of its row (`need-postgres`: `signin.cli`, tool `postgres`, flow
`secret`). Its proof, `signin { tool: postgres }`, is met when that Postgres lets Alta in: on one that trusts the
owner's user, the step asks nothing. Otherwise the page shows one password field: the password of the role
`postgres`, or `<role>:<password>`. It goes from the page to the owner's server, then on standard input to the
tool's program (`alta-database set`), which uses it once to create a role for Alta with a password made on the
machine, kept in the owner's keychain. The typed password is not kept, and a chart never writes one. The consent
line: "Data kept in a dedicated Postgres" / « Données gardées dans un Postgres dédié ».

The provider's row carries the proof `database { provider }`. A chart's own proof names the need, as any check
argument does: `{ "type": "database", "provider": "need:database", "name": "notes" }` reads the provider the need is
bound to.

### A browser and its sites

```json
"needs": { "browser": { "sites": ["mail.google.com", "my.remarkable.com"] } }
```

`sites` is a field of the need, not a feature: the host names where the agent must be signed in, 1 to 8, lower case,
no scheme, port, path, address or wildcard, no repeat (`chart.need-sites`, an error). A browser need without `sites`
is valid but warned (`chart.need-sites`, a warning): a browser signed in nowhere rarely helps, and the consent step
could not say where it goes. `sites` on a mind or a channel is an error. The engine picks the browser for the host;
the sites stay the same whichever browser is bound:

- **Each site is one sign-in step**, generated after the chart's own sign-ins: "Sign in to mail.google.com in the
  agent's browser (a Chrome profile of its own, apart from the owner's)" / « Se connecter à mail.google.com dans le
  navigateur de l'agent (un profil Chrome à lui, à part de celui du propriétaire) ». The owner types their password into the real
  site, in the bound browser; nothing passes through the app, the server or Alta.
- **Bound to the agent's own browser (`agent-chrome`), the step is an action** (RFC 0038): `browser.signin { site,
  space? }` opens a window of the agent's browser profile on the site, the owner signs in and quits it, and its proof
  is `browser { site }`, a read-only check that the profile keeps a persistent cookie of the host or a parent domain,
  never reading a cookie's name or value ([runs-routes-checks](runs-routes-checks)). The check says until when the
  session is kept; the machine's document lists each site with its state and the step that renews it
  ([alta-system-1](alta-system-1) §3b). Bound to the owner's own Chrome (`owner-chrome`), whose store no check can
  read, the step stays `manual` with `human: "external"`, done when the owner says so. A `need` proof of a browser need
  is met once bound.
- **Each site is an online service**, generated like a provider's (`need-<id>-site-<n>`): the site's host, phase
  `run`, an account, data `browsing` ("what the agent does on the site, in the owner's name"). The browser runs on the host, but
  a browser need with sites is never local once bound: `cloud`, or `local-first` when the need is optional (§8; an
  optional need left unbound does not lower the declared floor). With "100%
  local", it has no candidate (unmet, or left out when optional): "Asks for a browser signed in to online sites; the
  owner chose 100% local."
- A new version that adds a site is a widening (§8): the consent again.

### References

One form everywhere, the whole string `"need:<id>"`:

| Where | Means |
|---|---|
| `agents[].model` | the agent thinks with the mind bound to that need |
| `agents[].channel` | the agent writes on the channel bound to that need |
| `agents[].permissions.channels[]` | the channel it may write to |
| `parts[].requires[]` | the part waits for the need's connection (its generated sign-ins) |
| `parts[].args.*` | the engine's word for the bound provider (`claude`, `codex`, `local`, `telegram`, `none`), when the executor's closed list holds every candidate's word (`chart.ref-kind`) |
| a proof `{ "type": "need", "id": "<id>" }` | the provider's own proof (below) |
| an argument of a proof (a part's, a `ready` or an `alive` proof): `{ "type": "model", "mind": "need:<id>" }` | the id of the provider the need is bound to (`model { mind: "local" }`), resolved from the release's bindings; the proof is left out when the need has no provider |
| `when: { "need": "<id>", "is": ["<provider>"] }` | only when that need is bound to one of these providers; without `is`, whenever it is bound |

A reference to an unknown need is `chart.ref-unknown`; one of the wrong kind (`agents[].model: "need:channel"`) is
`chart.need-kind`; so is a proof argument the check would refuse for one of the need's providers
(`model { mind: "need:channel" }`). A pinned agent (`model: { "id": … }`, `channel: { "kind": "telegram" }`) stays valid: it is the
pinned form, with its own sign-ins and services written by hand. A `choice` value stays for what is the chart's own,
never to pick a provider: a value whose choices are two providers, or that reads `answers.default_model` or
`answers.channel`, is a warning (`chart.need-instead`).

### Providers (closed, `PROVIDERS`)

A provider is a row of the engine, like a sign-in tool. Its service, sign-ins, proof and repairs come from its row, never
from a chart.

| Provider | Kind | Local | Features | Service (hosts, account, data) | Sign-ins | Proof | Repairs |
|---|---|---|---|---|---|---|---|
| `claude` | mind | no | tools, vision, long-context, json | Claude (`claude.ai`, `api.anthropic.com`), paid, prompts | `signin.cli` claude, link-code (`claude.ai`, `claude.com`, `platform.claude.com`); then bound into the runtime | `signin { tool: claude }` | `signin.again` |
| `codex` | mind | no | tools, vision, long-context, json | ChatGPT (`auth.openai.com`, `chatgpt.com`, `api.openai.com`), paid, prompts | `signin.cli` codex, device-code; then bound into the runtime | `signin { tool: codex }` | `signin.again` |
| `gemini` | mind | no | tools, vision, long-context, json | Gemini API (`generativelanguage.googleapis.com`, `aistudio.google.com`), paid, prompts | `signin.cli` gemini, flow `secret` (a Gemini API key); then bound into the runtime | `signin { tool: gemini }` | `signin.again` |
| `antigravity` | mind | no | tools, vision, long-context, json | Google Antigravity (`accounts.google.com`, `antigravity.google`), free, prompts | `signin.cli` antigravity, flow `link-code` (Google's Antigravity CLI `agy`, which keeps its own sign-in); then bound into the runtime | `signin { tool: antigravity }` | `signin.again` |
| `local` | mind | yes | tools, json | none; needs 16 GB of memory and 10 GB of disk | none; bound into the runtime | `model { mind: local }` | none |
| `telegram` | channel | no | push, reply, files, voice, buttons | Telegram (`api.telegram.org`), free, messages | `channel.connect`, then `channel.pair-approve` | `channel { id: telegram, state: paired }` | `channel.reconnect`, `channel.pair` |
| `whatsapp` | channel | no | push, reply, files, voice | WhatsApp (`web.whatsapp.com`, `*.whatsapp.net`), free, messages | `channel.connect` (a QR code shown in the page and scanned with the phone: a linked device of the owner's number) | `channel { id: whatsapp }` | `channel.reconnect` |
| `slack` | channel | no | push, reply, files, buttons | Slack (`slack.com`, `*.slack.com`, Socket Mode), free, messages | `channel.connect` (the app's bot token and app-level token typed in the card, and who talks with the agents: no code to approve) | `channel { id: slack }` | `channel.reconnect` |
| `discord` | channel | no | push, reply, files, buttons | Discord (`discord.com`, `gateway.discord.gg`, `cdn.discordapp.com`), free, messages | `channel.connect` (the bot's token typed in the card; the owner of the application is the person paired), then `channel.pair-approve` when a team owns it | `channel { id: discord, state: paired }` | `channel.reconnect`, `channel.pair` |
| `inbox` | channel | yes | reply, files, buttons | none: the local inbox, the messages a renderer on the machine shows; none of it leaves the machine | none | none (always met) | none |
| `agent-chrome` | browser | yes (macOS, a screen; not hosted) | downloads, uploads, headful | none: its sites are (above) | one step per site | the owner's word (above) | none |
| `vm-chromium` | browser | yes (hosted only: the server's own Chromium) | downloads, uploads | none: its sites are | one step per site, in a live view of that browser | the owner's word | none |
| `owner-chrome` | browser | yes (macOS, a screen; not hosted); **opt-in** | downloads, uploads, headful | none: its sites are | one step per site, in the owner's own Chrome | the owner's word | none |
| `ollama` | embeddings | yes; needs 16 GB of memory and 6 GB of disk (`qwen3-embedding:0.6b`, its `models`, and the memory's local chat model) | none | none | none | `embeddings { provider: ollama }` | `model.pull { model: qwen3-embedding:0.6b }`, `service.restart { id: ollama }` |
| `openai` | embeddings | no | none | OpenAI API (`api.openai.com`), paid, files | `signin.cli` openai, flow `secret` (a key) | `embeddings { provider: openai }` | `signin.again` |
| `memory-order` | rerank | yes; beside `ollama`, `openai` | none | none: nothing is sent | none | none (always met) | none |
| `voyage-rerank` | rerank | no; beside `openai`, `voyage` | none | Voyage AI (`api.voyageai.com`), paid, files | `signin.cli` voyage, flow `secret` (the key of `voyage`: one sign-in for both) | `rerank { provider: voyage-rerank }` | `signin.again` |
| `postgres-own` | database | yes | vector | none | none | `database { provider: postgres-own }` | `service.restart { id: postgres }` |
| `postgres-existing` | database | yes; only where a Postgres was found on the machine (`found`) | vector | none | `signin.cli` postgres, flow `secret` (a password, only when that Postgres asks for one) | `database { provider: postgres-existing }` | `signin.again` |
| `voyage` | embeddings | no | none | Voyage AI (`api.voyageai.com`), paid, files | `signin.cli` voyage, flow `secret` (a key) | `embeddings { provider: voyage }` | `signin.again` |
| `qwen3-tts` | speech | yes; needs 16 GB of memory and 4 GB of disk; put there by the chart `local-voice` | none | none | none | `service { url: http://127.0.0.1:8797/ }` (the server of `local-voice`) | none |
| `openai-speech` | speech | no | none | OpenAI API (`api.openai.com`), paid, prompts | `signin.cli` openai, flow `secret` (a key) | `signin { tool: openai }` | `signin.again` |
| `elevenlabs-speech` | speech | no | none | ElevenLabs (`api.elevenlabs.io`), paid, prompts | `signin.cli` elevenlabs, flow `secret` (a key) | `signin { tool: elevenlabs }` | `signin.again` |
| `whisper` | transcription | yes; about 600 MB of disk; put there by the chart `local-transcription` | none | none | none | `transcription { local: true }` | none |
| `openai-transcription` | transcription | no | none | OpenAI API (`api.openai.com`), paid, audio | `signin.cli` openai, flow `secret` (a key) | `signin { tool: openai }` | `signin.again` |

- `agent-chrome`: the agent's own Chrome profile on the Mac, apart from the owner's: no popup, the owner signs in
  once per site in that profile. The default on a Mac.
- `vm-chromium`: the Chromium of the owner's server. Signing in happens in a live view of that browser shown in a
  window of the app: the owner types into the real site, nothing is recorded or kept, nothing goes to Alta's control plane
  ([`docs/oss/BROWSER-LIVE-SIGNIN.md`](https://github.com/altasystem-ai/alta/blob/main/docs/oss/BROWSER-LIVE-SIGNIN.md)). The only browser of a hosted machine.
- `owner-chrome`: the extension that drives the owner's own Chrome. It reaches every site the owner is signed in to
  and their history, so it is **opt-in** (`optIn`): never a candidate until the owner turned it on (`Setup.enabled`,
  or their default `browser` is `owner-chrome`), never bound by rule 4 unless it is the owner's own default, never
  bound by rule 3 without a question, and its consent line is on every consent step that binds it: "It drives the
  owner's own Chrome: it can see and use every site signed in there, and the history." / « Il pilote le Chrome du
  propriétaire : il peut voir et utiliser chaque site connecté, et l'historique. » It raises the risk
  (`risk.owner-browser`, high, §8).

**A provider is a connection** (RFC 0031). Each provider is in one section of the machine's connections, from its
need kind (`NEED_CONNECTION`): `channel` for a channel, `account` for every other kind (a mind, a voice, a
transcription, embeddings, the ranking, a browser, a database). A provider marked `none`
(`memory-order`) is the absence of a service: it is bound like any other and never listed as a connection. On a channel the
agents read the messages sent to them and answer them, always: there is nothing to choose. Reading the owner's other
conversations is another access, which the chart that needs it asks for. `whatsapp`, `slack` and `discord` are carried by the bound runtime (its
own channels; the engine's word for them is `none`, so they are never the answers file's `channel`): one account of
each per machine, the first connection adding the runtime's plugin for it.

A provider's id is unique across kinds: `openai` is the embeddings API with a key, `openai-speech` and
`openai-transcription` the same API for a voice and for voice notes, `codex` the mind through a ChatGPT sign-in.

A provider the guard can alert on by itself, with no runtime, says the `channel` word of the owner's alert file
(`alert`, section 13 "Telling"): `telegram` is `telegram-bot`. The others have none (`inbox` is the local inbox).
`ALERT_PROVIDERS` lists them: the providers the executor `alert.connect` has an alert form for, and those a check
`alert` may name.

The row order is the engine's recommendation order. A provider also says where it runs (`os`, `has`, `hosted: false`,
`hostedOnly`): rule 1 keeps only those the machine can carry, and its runtime provides (alta-runtime §2). A pinned `model` names its provider by its prefix (`anthropic/…`
is `claude`, `openai/…` and `openai-codex/…` are `codex`, `google/…` is `gemini`, `acp-antigravity/…` is `antigravity`, `ollama/…` is `local`).

**The tiers of a provider** (`tiers`, RFC 0028). Each mind that is not local has one model per tier, a reference of
the engine's naming (`provider/model`, the naming of a need's `model`), kept in code with the date it was read; a
change is a change of the engine, never of a chart. `tierModel(provider, need)` gives the model of an agent whose need
is bound to that provider: the need's pinned `model`, else the model of its tier (`strong` by default). For `strong`, the
model the machine is set on comes first when it is one of that provider (alta-runtime §3, `RenderInput.modelDefault`).

| Provider | light | mid | strong | strongest |
|---|---|---|---|---|
| `claude` | `anthropic/claude-haiku-5-5` | `anthropic/claude-sonnet-5-6` | `anthropic/claude-opus-5-6` | `anthropic/claude-fable-5-2` |
| `codex` | `openai/gpt-6-luna` | `openai/gpt-6-astra` | `openai/gpt-6.1-sol` | `openai/gpt-6.2-sol` |
| `gemini` | `google/gemini-3.5-flash-lite` | `google/gemini-3.8-flash` | `google/gemini-4-argon` | `google/gemini-4-argon` |
| `antigravity` | `acp-antigravity/gemini-4-hydrogen` | `acp-antigravity/gemini-4-neon` | `acp-antigravity/gemini-4-neon` | `acp-antigravity/gemini-4-carbon` |
| `local` | none: a model on the machine is one model, every tier is that model | none | none | none |

`gemini` is a mind for the agents of a chart. The runtime's own default mind, the one the system chart `alta-os`
binds through the engine's install, stays `claude`, `codex` or `local` in this version: its mind need writes
`"accept": ["claude", "codex", "local"]`.

### Binding: `bind(chart, setup, machine)`

Pure ([`core/charts/needs.ts`](/reference/advanced/core-api/charts-needs)). `setup` (type `Setup`) is the owner's setup on this machine: their default per kind (`owner`, from the engine's
answers `model`, else `default_model`, and `channel`), the providers already connected (from the release records), the preset
"100% local" (`localOnly`), their own pick per need (`picked`, the "change" of the consent step) and the opt-in
providers they turned on (`enabled`; their default of a kind counts). For each need, the
first rule that applies:

1. **Candidates**: providers of the kind, inside `accept`, with every `features`, the one of a pinned `model`, that this
   machine can carry (resources, hosted, system, screen), opt-in ones only when turned on, and, with "100% local",
   local ones only. A provider that works `beside` some providers of another kind (the ranking, beside the
   embeddings) is a candidate only when the need of that kind goes with one of them; its need is bound last. The owner's own pick, when it is a
   candidate, is bound before rule 3 (rule 0).
2. **None**: the chart is greyed with its reason, never hidden ("Asks for a mind with vision; none can."): condition
   `Blocked`, reason `NeedUnmet` (§14). An optional need is left out instead. **An optional need asks for no
   connection by itself**: after rule 0, its candidates are only those already connected (or that need no
   connection) and those another need of the same chart goes with (bound, or to connect; the needs that are not
   optional are bound first); with none, it is left out too ("Asks for a channel with push not connected yet."). A
   provider whose sign-ins are those of a provider already connected (the same tool: the OpenAI API key of the memory
   also speaks the briefs) counts as connected. Rules 3 to 6 then read those candidates. Left out that way, its need step is still asked, unticked: "Not used"
   (`none`) first and recommended, then its candidates. The owner who ticks it picks a provider (rule 0), whose
   connection then comes like any pick's. An optional need always offers `none`; picked, the release keeps
   `bindings.<need>: "none"` and the need is left out whatever is connected (rule 0).
   **A need kept apart** (`apart: "<need id>"`, RFC 0079) is decided after the need it names, and the provider that
   one goes with is not one of its candidates: a second mind is never the first one's provider, neither bound nor
   offered. An optional need kept apart is a second provider, so more data sent: it is bound only by the owner's pick
   (rule 0). With no pick it is left out, unticked, whatever is connected ("Not used until a provider other than the
   one of mind is chosen."), and its need step still offers its candidates.
3. **One candidate** (pinned): bound when connected, else a connection step. An opt-in provider that is not the
   owner's default is asked instead (`choose`).
4. **The owner's choice**: the owner's default of that kind is a candidate (and the need does not say `reuse: "ask"`):
   bound, no question. For an instance of a space, the space's choice comes first: its `bindings` of that kind
   (alta-spaces-0.1), else the owner's default. The answer of a need step of the instance that holds the role `lead`
   becomes the space's choice of that kind (as a `system` chart's answer becomes the owner's, §14).
   4b. **The chart's default**: the need's `default` is a candidate (so the machine can carry it) and none of the rules
   before applies: bound, no question; the step shows the binding line and "change". A first install binds it
   silently; an owner whose default of the kind is another candidate is bound to theirs by rule 4.
5. **Another candidate already connected**: proposed, preselected, one question.
6. **Nothing connected**: a choice, recommended first by `prefer` then by the table's order, then the connection.

Guardrails:

- **Reuse is never invisible.** The consent step always says the binding, one line per need, with no subject (a
  chart's title may be singular or plural): "Thinking with the Claude subscription · change" / « Réflexion avec
  l'abonnement Claude · changer ». "change" is there when the need has more than one candidate. A browser: "Browsing
  with a dedicated browser, signed in to mail.google.com and my.remarkable.com" / « Navigation avec un navigateur
  dédié, connecté à mail.google.com et my.remarkable.com ».
- A need bound by rule 4 follows the owner's default.
- A new version that adds a need, widens `accept` or pins another provider is a widening (§8): the consent again,
  never a repair or a background update.
- Presets: "my install" (the engine's answers are the default binding per kind), "100% local" (`--local-only`: local
  providers only, such as `local` and `inbox`), "customise" (one pick per need: `--bind need=provider,…`).

### What a binding adds

`expandChart(chart, bindings)` ([`core/charts/bindings.ts`](/reference/advanced/core-api/charts-bindings), pure) writes into the chart what the bound provider brings,
before the install plan is drawn. The chart on disk never holds it.

- **Required chart**: a provider a chart puts on the machine (its row's `chart`: `qwen3-tts` → `local-voice`,
  `whisper` → `local-transcription`) adds that chart to `requires.charts` (any version), so the install puts it there
  first, with its own consent (section 7). Bound to another provider, or not used, nothing is added.
- **Sign-ins**: the provider's sign-ins (`need-claude`; `need-telegram` then `need-telegram-pair`) when it is not
  connected yet. A part's `"need:<id>"` requirement becomes the last of them (or the bind below, when there is one). A browser has none in its row: its
  sign-ins are one step per site (`siteSignins`, rendered after the chart's own sign-ins), and a part's
  `"need:browser"` requirement is met by their order.
- **Bind**: every mind (`claude`, `codex`, `gemini`, `antigravity`, `local`; `bindsRuntime`) is then bound into the runtime: one generated part
  `bind-need-<id>` per need, `runtime.bind { kind: "mind", provider: "need:<id>" }` (the runtime's verb `bind`,
  [alta-runtime-0.1](alta-runtime-0.1) §3), after the provider's sign-ins when it has some, proven by
  `{ "type": "model", "mind": "need:<id>" }` (the provider the need is bound to), undone by a command. Only a chart
  of kind `system` adds `primary: true` to its arguments and its proof: the provider becomes the runtime's default
  model. Another chart's bind lets the runtime think with the provider, its default unchanged, and each of its agents
  is given its own model (RFC 0028; alta-runtime-0.1 §3, `RenderInput.model`). It is generated
  whenever the need goes with a mind, connected or not: once the runtime thinks with it, its proof holds and the step
  is done. Its title names the runtime from its manifest's `title` and the provider by its phrase: "Connect OpenClaw
  to the Claude subscription" / « Brancher OpenClaw sur l'abonnement Claude », "Connect OpenClaw to a model on this
  machine". A part's `"need:<id>"` requirement becomes this part. A channel has its own steps (`channel.connect`).
- **A new provider is a step to do again.** The bind's proof, and the proof of each part that depends on the need
  (`alta-os`: the part `mind`, `model { mind: "need:mind" }` next to its marker), name the provider the need is bound
  to. When the answer changes, they fail by themselves: the steps go back to "to do", none stays proven by the
  provider before, and the bind and the parts run again for the new one. No step id changes. Before the release is
  `Ready` the answer rewrites the current revision; after, it is a new revision, by plan then agreement, for every
  kind of need alike (§14, "A provider changed after Ready").
- **Services**: one service `need-<id>` of `external.services`, with the provider's hosts, account and the data of the
  kind (`prompts` for a mind, `messages` for a channel, `files` for embeddings and the ranking), phase `run`, `required: false` when the need is optional. A
  local provider adds none. A browser adds one service per site (`need-<id>-site-<n>`, data `browsing`).
- **Proofs**: `{ "type": "need", "id" }` becomes the provider's proof; with no proof (`inbox`), it is met.
- **Agents**: `"need:<id>"` becomes the engine's model or channel of the bound provider.
- **Alive proofs and repairs** of providers are carried **once per machine** by the chart `alta-os` (it needs a mind and
  a channel): `need-<provider>`, every hour, with the provider's repairs; every 5 minutes for a provider that
  runs as a service here (its repairs hold a `service.restart`: Ollama, Alta's own Postgres), read on the machine; every 15
  minutes for a channel. Another chart does not repeat them.

The release record keeps the bindings (`bindings: { <need id>: <provider id> }`, §14); an upgrade, a rollback and the
guard read them back.

### Before and after

The morning brief, before (a value to pick the mind, three sign-ins, two services, a proof and two repairs to keep the
sign-in alive):

```json
"values": { "mind": { "kind": "choice", "label": { "en": "Which mind?", "fr": "Quel esprit ?" },
  "choices": [{ "id": "claude", "label": { "en": "My Claude subscription", "fr": "Mon abonnement Claude" } },
              { "id": "local", "label": { "en": "A model on this machine", "fr": "Un modèle sur cette machine" } }] } },
"signins": { "claude": { "use": "signin.cli", "args": { "tool": "claude", "flow": "link-code", "hosts": "claude.ai" }, … },
             "telegram": { "use": "channel.connect", … }, "telegram-pairing": { "use": "channel.pair-approve", … } },
"external": { "services": [{ "id": "claude", … }, { "id": "telegram", … }] },
"agents": [{ "id": "brief", "model": { "from": "$mind" }, "channel": { "kind": "telegram" },
             "permissions": { …, "channels": ["telegram"] } }],
"parts": [{ "id": "agent", "requires": ["signin:claude", "signin:telegram"], … }]
```

After:

```json
"needs": { "mind": {}, "channel": { "features": ["push"] } },
"agents": [{ "id": "brief", "model": "need:mind", "channel": "need:channel",
             "permissions": { …, "channels": ["need:channel"] } }],
"parts": [{ "id": "agent", "requires": ["need:mind", "need:channel"], … }],
"proofs": { "ready": [{ "type": "need", "id": "channel" }, …] }
```

The chart no longer says Claude or Telegram. An owner whose machine thinks with a model on the machine installs it with
no sign-in; one who chose Claude sees "Thinking with the Claude subscription · change".

### Reserved

The cloud's live sign-in window of `vm-chromium` is designed ([`docs/oss/BROWSER-LIVE-SIGNIN.md`](https://github.com/altasystem-ai/alta/blob/main/docs/oss/BROWSER-LIVE-SIGNIN.md)), not built. Two more
kinds of interface are planned after launch and have no field yet: an agent that drives a live interface
(AG-UI) and an agent that sends interface parts to draw (A2UI). The names stay free for them; a chart that uses them
today is refused (`chart.need-kind`, `chart.unknown-key`).

## 4b. The runtime

A chart never names the program that runs its agents. The kinds `agent` and `team` need a **runtime**: `needs.runtime`
is implicit for them, and the owner's runtime is reused like their mind. Written, it narrows the choice:
`"needs": { "runtime": { "accept": ["openclaw"], "prefer": ["openclaw"] } }` (only `accept`, `prefer`, `why`,
`reuse`; `chart.need-runtime`). The runtime's adapter turns the chart's agents, automations, channel and browser into
its own commands. Everything about runtimes, adapters, their capabilities and how a runtime is chosen is on its own
page: [alta-runtime-0.1](alta-runtime-0.1).

- **Capabilities are computed**, never declared: `requiredCapabilities(chart)` reads what the chart names (automations
  need `schedule`, two agents `multi-agent`, a channel need `channel`, a browser need `browser`, an exec allowlist
  `exec.allowlist`…), like the locality floor (alta-runtime §5.2).
- **Degradation is computed**: a capability the bound runtime lacks either removes an optional part (reason
  `RuntimeDegraded`) or blocks the chart (`RuntimeLacks`), never widens a permission (alta-runtime §5.3).
- **Locality** crosses the chart, the runtime's `local` and the providers bound (alta-runtime §5.4), per target.
- A chart never says which machine it runs on: a release is installed on a **target**, today always `local`
  (alta-runtime §3.1).
- The consent step says the runtime in one line: "Morning brief will run on OpenClaw" / « Point du matin tournera sur
  OpenClaw ».
- `alta lint` prints the runtimes of the registry a chart runs on ("runs on: openclaw").

## 5. Sign-ins

The accounts and devices the chart connects. A sign-in is shown on the consent screen ("this chart asks for"), becomes
one step of the install plan, and is proven by a check, never by "I am done".

The sign-ins of a mind or a channel are not written here: they come from the provider's row once a need is bound
(section 4a), named `need-<provider>`. `signins` stays for the accounts that are the chart's own (a calendar, a
repository).

```
signins: { <id>: Signin }
Signin {
  use: "signin.cli" | "setup.other-signin" | "channel.connect" | "channel.pair-approve"
     | "connector.connect" | "tablet.pair" | "flow.secret"
  args: { … }                    the executor's non-secret arguments
  proof: Check                   read-only
  why: Text                      one sentence the consent screen shows
  optional?: boolean
  when?: When
  requires?: [ "signin:<id>" ]   another sign-in first (pair after connect)
}
```

`use` is the closed list of connection executors (`SIGNIN_EXECUTORS` in [`core/charts/chart.ts`](/reference/advanced/core-api/charts-chart): the executors of
[`core/runs/executors.ts`](/reference/advanced/core-api/runs-executors) that declare `secret` and connect an account or a device).

`flow.secret` asks a password or key a script step of the chart's flow needs (`alta-flow-0.1` §7, a service's `secret`):
`args: { name, label }`, the secret's name and what it opens; its proof is `{ "type": "flow-secret", "name": … }`. A chart
whose flow needs a secret no sign-in asks is refused (`chart.flow-secret`). The value is kept for the flows of the
instance's space: another space is asked for its own. Two sign-ins of the chart that ask the same secret make one step,
required when one of them is. The removal leaves the value in its file and says so.

With `signin.cli`, the arguments are those of the sign-in standard ([`core/runs/signin.ts`](/reference/advanced/core-api/runs-signin)):

| Argument | Values |
|---|---|
| `tool` | a tool of the closed table `SIGNIN_TOOLS` (today: `claude`, `codex`, `gh`, `openai`, `voyage`, `gemini`, `elevenlabs`, `antigravity`, `postgres`, `wacli`, `rmapi`, `plaud`, `practice`) |
| `flow` | `link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser`; default: the tool's first link flow |
| `hosts` | required for the four link flows: a comma list of hosts, each one a host of the tool's own row |

| Flow | What the owner does | Where the secret goes | Works without a screen |
|---|---|---|---|
| `link-code` | opens the link in their own browser, pastes the code in the page | page → the owner's server → the program's stdin | yes |
| `page-code` | opens the provider's page (a button: its address is the tool's own), signs in there, pastes the one-time code it shows in the page (reMarkable) | page → the owner's server → the program's stdin | yes |
| `device-code` | types a short code on the provider's page | nothing passes through the app | yes |
| `email-link` | clicks the link they receive | nothing passes through the app | yes |
| `secret` | pastes a key in a password field | page → the owner's server → the program's stdin | yes |
| `tool-browser` | follows the tool's own flow in a Terminal window | stays in the tool | no (`terminal`, `gui`) |

Rules:

- The sign-in rules apply unchanged: `signin.tool`, `signin.flow`, `signin.hosts`, `signin.token`, `signin.proof`.
- A chart never gives a secret argument (`token`, `key`, `code`, `password`): the generated step adds the secret input
  itself (`chart.signin-secret`). The account's address (`connector.connect` `email`) is asked at the sign-in step too,
  never as a value: an account already connected asks nothing. A sign-in that adds a service to the Google connection
  (`connector.connect` `services`: `search-console`, `search-console-analytics`, read only) asks it as optional:
  left empty, the account already connected is used; its proof names the service (`account` `scope:
  "search_console"`). Sending mail is asked the same way (`services: "send"`, proven by the scope `gmail_send`): reading
  mail never allows it.
- An `optional` sign-in is an optional step of the plan (`optional: true`): offered with its card, never waited for,
  so the install ends without it; its proof says later whether it was done.
- The step's title says what it connects (`Connect the Google account`, `Pair the reMarkable`); `why` is written under
  it.
- The proof of a `signin.cli` sign-in is `{ "type": "signin", "tool": "<same tool>" }` (`signin.proof`).
- An account already connected is shown, tested and confirmed before the chart uses it, with nothing to write in the
  chart: the page asks its provider through the same proof with `live: true`. A chart whose proof must itself say that
  the account answers now writes `live: true` in it (`signin`, `channel`, `account`).
- A chart whose `support.hosted` is `ok` must be installable there: every required sign-in has a flow or an executor
  that is hosted and needs no `terminal` or `gui` (`chart.signin-hosted`).
- A sign-in never widens later: a new scope or a new tool is a new chart version and a new consent.

## 6. Support and resources

`support` is the `Support` of [platform](platform), unchanged. `resources` is the block of
[resources](resources), written like Kubernetes requests:

```json
"resources": { "cpu": 2, "memory": "4Gi", "disk": "2Gi", "gpu": true, "arch": ["arm64"] }
```

- `cpu`: cores (`4`, `"4"`, `"500m"`). `memory`, `disk`: quantities (`"16Gi"`, `"512Mi"`, `"20G"`). `gpu`: `true` only.
  `arch`: `arm64`, `x64`. Rules `resources.field`, `.cpu`, `.memory`, `.disk`, `.gpu`, `.arch`, unchanged.
- Where it may be written: on the chart (the minimum to install it at all), on a `Choice`, on a part. The need of a
  part is the largest, key by key, of its own block, its executor's block and the chosen choices' blocks
  (`mergeResources`).
- Requests only. There are no limits: the engine does not isolate processes.
- The server measures the machine read only (`Host.machine`: cores, memory, free disk, GPU). `missing()` compares;
  a resource that was not measured is never refused. A chart too big for the machine is shown greyed with the reason
  ("Needs 16 GB of memory (this machine: 8 GB)."), never hidden.
- The chart's own block must fit the smallest machine of at least one reference host it supports, or every platform
  is unreachable (`chart.resources-unreachable`, a warning).

## 7. Requires

```
requires: {
  alta?: Range                         the Alta OS version
  runtime?: { <runtime id>: Range }    the versions of a runtime this chart works with, when that runtime is bound
  charts?: [ { id, version: Range, optional?: boolean, when?: { value, is: [ … ] } } ]
}
```

`when` on an entry: the chart is required only while that value of this chart has one of these answers (`chart.when`;
never a need, never in a bundle). The briefs require the connector `remarkable` when they go to a reMarkable, `ipad`
when they go to an iPad: `{ "id": "ipad", "version": ">=0.2.0", "when": { "value": "delivery-target", "is": ["ipad"] } }`.
Every reader asks `requiredCharts(chart, values)` ([`core/charts/requires.ts`](/reference/advanced/core-api/charts-requires)): the plan, the connections of the machine,
the refusal to remove a connector in use.

`requires.runtime` constrains a runtime only when it is the one bound: it does not choose it (that is `needs.runtime`,
section 4b). A runtime id that is not in the registry is `chart.runtime`.

`Range`: one comparator or several separated by a space, all of which must hold. Comparators: `>=`, `>`, `<=`, `<`,
`=`, and the shorthands `^1.2.3` (same major) and `~1.2.3` (same minor). No `||`, no `*`, no `x` (`chart.range`).
Pre-release versions only match a range that names a pre-release of the same `MAJOR.MINOR.PATCH`.

What an install and a removal do with it:

1. One version of a chart id is installed at a time in each space, and one in the machine scope (section 3b). No side
   by side in one space.
2. An installed version that satisfies the range is kept. When the chart is not installed, or its version is outside
   the range, the plan starts with the step "Install … first": `alta install` names that chart, exits 1 and changes
   nothing. The owner installs it, as its own install.
3. A cycle is refused (`chart.requires-cycle`). A chart that requires itself is refused.
4. A bundle whose member is not in the catalog, or has no version there in its range, is greyed: condition `Blocked`,
   reason `RequiresMissing`, naming the member (section 3).
5. The removal of a connector that installed charts use is refused (`InUse`), and so is the removal of the only chart
   that holds a role another one requires (`RoleNeeded`) and of an agent that was given a plugin installed alone
   (`HasPlugins`). The answer names what to remove first. Any other chart is removed on its own.

## 8. Capabilities and permissions

Two different things, both shown on the consent screen before any step.

**`capabilities`**: what the **server** must be allowed to do, from `CAP_NAMES` (`ask`, `setup`, `install`; `forge`
and `pay` are refused in a chart). The list must equal the set of capabilities of the executors the chart names in
`parts`, `signins` and `repairs`: nothing missing, nothing extra (`chart.capabilities`). The sign-ins a need may
generate do not count: `setup` may be listed for them, it is not required; nor do the repairs of a need's providers
(an embeddings provider's `model.pull`): their capability may be listed, it is not required. A machine started without
one of them shows the chart as `Blocked`, reason `CapabilityOff`.

**`permissions`**: what each **agent** may do, on its entry in `agents`:

```
permissions: {
  tools: { allow: AltaTool[], deny: AltaTool[] }   allow is the whole list; deny always wins
  exec?: { mode: "deny" | "allowlist", allow?: [ { bin: string } ] }
  channels?: string[]                               channels it may write to: a channel kind, or "need:<id>"
}
```

- `exec.mode` defaults to `deny`. `allowlist` is only for origin `alta`; each `bin` is a file of the chart's own
  `agents/<id>/` folder, resolved by the engine, with `ask: off` and `askFallback: deny` (the approvals floor of
  `agents/EXEC-APPROVALS-FLOOR.md`). A community chart never allowlists a program (`chart.exec-alta`).
- Tools are **Alta tools** (alta-runtime §6, `TOOLS` in [`core/runtimes/tools.ts`](/reference/advanced/core-api/runtimes-tools)): one vocabulary for every runtime,
  such as `fs.read`, `fs.write`, `shell.run`, `web.browse`, `channel.send`, `agent.send`, `board.list`, and
  `mcp.<server>.<tool>` for a tool of an MCP server. A chart never names a runtime's own tool: a name that is not an
  Alta tool is an error (`chart.tool`), whose message names the Alta tool to write when the name is a runtime's own
  (`read` → `fs.read`, `exec` → `shell.run`, `gbrain__recall` → `mcp.gbrain.recall`). Each runtime's adapter turns
  them into its own units (its manifest's `tools.map`); what a runtime cannot give alone is left out, never widened.
- The **floor** is the column Floor of the Alta tools (`shell.session`, `agent.spawn`, `runtime.admin`, `secrets.use`,
  `computer.use`), never a manifest's: never in `allow` of a community chart (`chart.tools-floor`).
- A new version that adds a capability, a tool, an exec entry, a channel, a sign-in or a repair is a **widening**
  (so is a new online service, below, a new MCP server, or another source, argument, header or variable for one (section 10a), a new block, read or kind of `knowledge` (`knowledge block <key>`, `knowledge read <id>`, `knowledge kind <kind>`; a wider `max` is not one), and a new need, an `accept` that grows or a model pinned to another provider:
  `need <id>`, `need <id>:<provider>`). A sign-in is compared by what it connects (its executor and its tool, channel or
  connector), never by its id. A repair (§13) is compared by its id, its kind and its target (its `args`),
  never by its kind alone: a second `service.restart` on another service, or a repair that now points at another
  service, model or key, is a widening (`repair <id>:<kind> <arg>=<value>`), even when the chart already declared
  that kind. Its `title` and `suggest` are words, not a widening; a repair removed narrows.
  A widening always needs the consent screen again and can never be applied by a repair or an update in the
  background (`widens(old, new)` in [`core/charts/chart.ts`](/reference/advanced/core-api/charts-chart)).

### Risk level

A chart's risk level is **computed**, never declared: `riskOf(chart, tables, bindings?)` in [`core/charts/risk.ts`](/reference/advanced/core-api/charts-risk) (pure) returns `low`,
`medium`, `high` or `critical` and every reason, each in English and French. It is deterministic because `capabilities` equals the
capabilities of the executors the chart names and the permissions are closed lists. A `when` is ignored: what a chart
may do with some values, it may do. The consent step shows the level and its reasons before any change (§15); the
index of a repository carries the level (`risk`, written by `alta repo index`); `alta verify` prints it. With needs,
the catalogue (no binding) reads the worst case among the providers each need may take; the consent step reads the
providers bound. A need's sign-ins, its channel and its service count as if the chart had written them.

| Rule | Level | When |
|---|---|---|
| `risk.plugin-program` | critical | a plugin runs a program of its own: a server it starts, a script of a skill (§10b) |
| `risk.exec` | high | an agent's `permissions.exec.mode` is `allowlist` (origin `alta` only) |
| `risk.tools-floor` | high | an agent allows a tool of the floor (the Alta tools of the column Floor; origin `alta` only) |
| `risk.setup` | high | a part whose executor needs the capability `setup` (it changes the machine's settings); or `setup` that no sign-in and no repair explains |
| `risk.repair-grant` | high | a repair of the class `safe`, which runs without asking under the policy `auto` (the default) and may be granted under `ask` (§13: `service.restart`, `model.pull`, `runtime.recover`, `instructions.restore`, `runtime.link`, `runtime.rollback`, `runtime.settings`, `disk.clean`, `automations.follow`, `channel.reconnect`). Its words name, in words and not by id, what runs without asking, then what stays asked: "Some repairs run without asking, then are reported (Restart Ollama). The others are always asked (Run daily again)." / « Certaines réparations tournent sans demander, puis sont signalées (Relancer Ollama). Les autres sont toujours demandées (Refaire tourner daily). » |
| `risk.cloud-model` | high | an automation that `spends: "model"`, a `cloud` locality (declared, or the worst of `localityRange`), and a run-time service whose `data` goes beyond `prompts` |
| `risk.owner-browser` | high | a browser need that may be bound to `owner-chrome` (the extension that drives the owner's own Chrome): bound to it, or, in the catalogue, naming it in `accept` |
| `risk.install` | medium | the capability `install` |
| `risk.signin` | medium | a sign-in that is not `optional`, a provider's sign-in, or a site of a browser need |
| `risk.channel` | medium | an agent with a `channel` other than `none`, `permissions.channels`, or a channel sign-in |
| `risk.net-tool` | medium | an agent allows a tool that reaches the network where it chooses (the Alta tools of the column Net: `web.browse`, `web.search`, `web.fetch`, `channel.send`, `media.make`) |
| `risk.run-service` | medium | a service of `external` with the phase `run` |
| `risk.mcp-code` | high | an MCP server from a package registry (`mcp.<server>.from.npm` or `.pypi`, section 10a): its code runs on the machine with the agents' calls |
| `risk.space-shell` | high | a chart of space scope (section 3b) whose agent allows `shell.run` or runs programs (`exec.mode: "allowlist"`): it runs them as the owner, and can read the files of every space. Its words: "Can read the files of every space on this machine." / « Peut lire les fichiers de tous les espaces de cette machine. » |
| `risk.project-run` | high | the capability `projects` (`project.run`, which starts a project's development team, RFC 0029 §6: a coding tool that runs as the owner in the project's folder). A chart that names `project.run` is refused (`chart.capabilities`: `projects` is refused in a chart): the owner starts a team, from its plan card; the rule says the risk wherever a chart is read as written. Its words: "It starts a project's development team: a coding tool that runs as the owner in the project's folder, may change its code and run its commands." / « Il lance l'équipe de développement d'un projet : un outil de développement qui tourne au nom du propriétaire dans le dossier du projet, peut changer son code et lancer ses commandes. » |
| `risk.mcp-online` | medium | an MCP server at an online address (`mcp.<server>.from.url`, not the loopback): it receives what the agents send it |
| `risk.threads-outward` | medium | an agent answers threads (`threads.answer`, §9) and allows a tool of the column Net or an MCP tool (Alta's own server excepted): "Another agent of the space can ask it for work, and it can reach the internet (writer)." / « Un autre agent de l'espace peut lui demander du travail, et il peut joindre Internet (writer). » |

`high` if any high rule holds, else `medium` if any rule holds, else `low`. A content chart is always `low`, and
extensions never count. A sign-in needs the capability `setup` too, but alone it is `risk.signin` (medium), not
`risk.setup`. The words on the consent step: low "Risk: low. It asks for nothing beyond its own files." / « Risque :
faible. Il ne demande rien d'autre que ses propres fichiers. »; medium "Risk: medium. The reasons are below."
/ « Risque : moyen. Les raisons sont ci-dessous. »; high "Risk: high. It can change this machine or act on its own.
The reasons are below." / « Risque : élevé. Il peut changer cette machine ou agir seul. Les raisons sont ci-dessous. »
The level is never the word "safe": a low chart still runs an agent.

### Privacy

`privacy` says who may see the chart. `personal` (the default, also when the field is absent) is the owner's own: kept
in a private repo, its automations redacted on export, never packaged for a public repository. `shareable` may be
published, so nothing private may be in it. Only `agent`, `team`, `module`, `package` and `skill` may say it; Alta's
layers and a content chart may not (`chart.privacy`). `alta chart new` writes `"privacy": "personal"` for an agent and
a team.

A shareable chart is read whole: every string of `chart.json` (except `source`, whose commit and digest are hex) and
every text file of its folder (agent files, automations). Each finding is its own rule, and the problem names the file
and the field, never the text it found:

| Rule | Refuses |
|---|---|
| `chart.privacy-secret` | a value that looks like a secret (the same test as `chart.value-secret`) |
| `chart.privacy-token` | a token-shaped string: 32 characters or more of letters, digits, `-` and `_`, mixing capitals, small letters and digits |
| `chart.privacy-home-path` | an absolute path in a person's home (`/Users/<name>`, `/home/<name>`, `C:\Users\<name>`); `~/…` and `/Users/Shared` are fine |
| `chart.privacy-email` | an e-mail address; the example domains (`example.com`, `.org`, `.net`, and `.invalid`, `.example`, `.test`) are fine |
| `chart.privacy-keyword` | a word of the owner's private keyword list |

The private keyword list is a local file, one extended regular expression per line (case ignored, `#` starts a
comment): `$ALTA_PRIVACY_KEYWORDS`, else `~/.config/alta/privacy-keywords.txt`. `alta lint` reads it and passes the
expressions to `checkChart` (`env.privacyKeywords`); `core/` reads no disk. No file: no keyword rule. The engine's
commit and push guards read the same file for a custom agent repo whose chart is shareable, export its automations as
they are, and let its hosted repo be public; a personal one stays private and redacted.

`alta package <dir> --public` (an archive for a public repository) refuses a personal chart, exit 1, and says to set
`"privacy": "shareable"`.

### External services and locality

Two top-level keys say what a chart needs outside the machine: `locality`, one word a person can filter on, and
`external`, the list of online services behind it. They are separate from `requires` (versions and charts),
`support.needs` (a terminal, a screen) and `resources` (CPU, memory).

```
locality?: "local" | "local-first" | "cloud"

external?: {
  services: [ {                                   at most 24
    id:        ^[a-z][a-z0-9-]{1,31}$             unique in the chart
    name:      string, 1 to 60 characters         the brand name, not translated
    purpose:   Text                               why the chart talks to it, one sentence, en and fr
    homepage?: https URL, no credentials
    hosts:     string[], 1 to 16                  lower-case host names; one leading "*." allowed;
                                                  no IP, no port, no path; https is implied
    phase:     ("install" | "run")[]              not empty
    required?: boolean (default true)
    account?:  "none" | "free" | "paid"           default "none": does the owner need an account there
    signin?:   "<sign-in id>"                     the chart's own sign-in that connects this account
    data?:     DataKind[]                         what leaves the machine at run time
    when?:     When                               only when a value is one of a list
  } ]
}

DataKind (closed): "none" | "prompts" | "files" | "messages" | "contacts" | "calendar" | "audio" | "images"
                 | "location" | "identifiers" | "usage" | "browsing"
```

The three levels describe **run time**. Installing may still download something: that is a service with
`phase: ["install"]`.

| `locality` | Promise | In terms of `external` |
|---|---|---|
| `local` | once installed, it works with the network off, and it never needs the network | no service whose `phase` contains `run` |
| `local-first` | everything it must do works with the network off; some extras use the network | every `run` service has `required: false`, and there is at least one (or an agent may use a network tool) |
| `cloud` | it does not work without the services listed | at least one `run` service with `required: true`: the list **is** the list of required services |

- Without `locality`, the engine takes the most local level it can prove from what the chart names (below).
- A content chart is local by construction and says neither key (`chart.locality`).
- Secrets stay out of the chart: `external` names an account, never a key. A credential reaches the machine through a
  sign-in (`signin` links the service to it) or through the tool's own login.
- A service with a `when` counts only when its value holds. The declared `locality` holds for the chart's default
  values; a value nobody has chosen yet counts as "could be any choice". The level of one release, from the values its
  owner chose, is `localityOf(chart, values)`; `localityRange(chart)` gives the best and the worst level over every
  choice, so a chart whose mind can be a local model or Claude can show "can run 100% local".
- **Needs.** `external.services` lists only the chart's fixed services. The service of a need is generated from the
  provider bound (section 4a), and the level is computed: the declared `locality` covers the fixed services; with the
  bindings, `localityOf(chart, { "need:<id>": provider })` adds each bound provider (a remote one: `cloud`, or
  `local-first` when the need is optional). Before any binding, the catalogue lists the worst case among the providers
  each need may take, and the best case says "can run 100% local" when every need has a local candidate and no fixed
  service is required at run time. A need's network use is covered by its generated service: lint never asks for it.
- **An optional need does not lower the declared floor.** The chart works without it, so "can run 100% local" stays
  true of a chart whose only online use is an optional need (the alert channel of `alta-os`, section 13): lint
  computes the floor with every optional need unbound, and an unbound optional need counts for nothing. The level of
  an install is still computed from its bindings: an optional need bound to an online provider makes that release
  `local-first`, never `local`, and its consent step says so as for any provider (its generated service, `required:
  false`).

#### What lint can prove: the floor

Lint cannot see everything: a skill's text may tell an agent to call any web page. It computes a **floor** from what
the chart names in the closed lists (`localityFloor`, [`core/charts/external.ts`](/reference/advanced/core-api/charts-external)), refuses a chart that says it is more
local than the floor (`chart.locality-floor`, which lists the reasons), and asks every network use it can see to be
covered by a service with the same phase and hosts (`external.undeclared`, `external.signin`).

| What the chart names | Where the truth is | Effect on the floor | Must be covered by a service |
|---|---|---|---|
| a part or a repair whose executor reaches the network | `net` and `hosts` of the executor ([`core/runs/executors.ts`](/reference/advanced/core-api/runs-executors)), refined by its arguments (`NET_BY_ARG` in [`core/charts/external.ts`](/reference/advanced/core-api/charts-external): which module, which backup place, which channel) | `run`: `cloud` for a part, `local-first` for a repair; `install`: none | yes, same phase, every host |
| a sign-in whose tool or executor has hosts | the sign-in table ([`core/runs/signin.ts`](/reference/advanced/core-api/runs-signin)), the executor | `cloud` if required, `local-first` if optional | yes, phase `run` |
| an agent's model, or a value that picks it, whose provider is not local | `LOCAL_PROVIDERS` (`ollama`) and `MODEL_WORDS` (`claude`, `codex`, `local`) | `cloud`; a fallback model: `local-first` | yes, phase `run` |
| a need, all of whose candidates are remote | `PROVIDERS` (section 4a) | `cloud`; optional: none while unbound (the chart works without it), `local-first` once bound to an online provider | no: its service is generated |
| a browser need's `sites` | the need itself (section 4a) | `cloud`; optional: `local-first`, whichever browser | no: a service per site is generated |
| an agent's `channel.kind` other than `none` | `CHANNEL_HOSTS` | `cloud` | yes, phase `run` |
| a tool of `permissions.tools.allow` that reaches the network | the Alta tools of the column Net: `web.browse`, `web.search`, `web.fetch`, `channel.send`, `media.make` | at least `local-first` | no: the agent chooses the hosts, so the chart cannot be `local` |
| `package.type: "skill"` with a `ref` | | none | yes, phase `install` |

A model named by an engine decision (`{ "decision": … }`) is not known to lint: the author declares it. A use whose
hosts the code does not know is covered by any service of the same phase.
A skill or an automation run by an agent of another chart (the main agent of `alta-os`) thinks with that agent's mind:
its network use belongs to that chart, and a chart's `locality` covers what it names itself. A chart with a mind need
runs `automation.run` (a rerun) with that mind: the executor's own network use is the need's.

#### What is checked, and what is not

| Where | What |
|---|---|
| writing (`alta lint`) and admission (the server runs the same `checkChart`) | the rules below, against what the chart names |
| a release on a machine | `localityOf(chart, values)`, from the owner's values and the bindings of its needs |
| run time | **nothing enforces it.** The runtime's own sandbox and tool policy are the boundary. `locality` is a declaration checked against what the chart names, not a firewall. An `alive` proof may not use the network (`chart.alive-cost`), so a change in what a chart reaches at run time is not observed. |

#### Widening

A new service, a new host on a service, a new kind of data on a service, a service that goes from optional to
required, and a `locality` that moves towards `cloud` are widenings: the consent screen again, never applied by a
repair or a background update. A service under another id whose hosts were all those of one service is that service.

#### Example

A fixed service the chart talks to whatever the owner binds (here a weather service), next to its needs:

```json
"locality": "cloud",
"needs": { "mind": {} },
"external": {
  "services": [
    { "id": "weather", "name": "Open weather", "purpose": { "en": "Reads the forecast for the owner's town.", "fr": "Lit la météo de la ville du propriétaire." },
      "hosts": ["api.weather.example.org"], "phase": ["run"], "account": "none", "data": ["location"] }
  ]
}
```

The mind's service (Claude, ChatGPT, or none for a model on the machine) is not written: it comes from the binding.

## 9. Agents, skills, automations, events, flows, services, hooks

The agents, their skills and the automations of the clock are written in the core; here is what they become, and what the
extension adds.

```
agents: [ {
  id, name: Text, emoji?, role?: AgentRole, domain?
  summary?: Text                        what it does, one sentence
  files: string[]                       under agents/<id>/: text given to the agent
  model: "need:<id>" | { from: "$<value>" } | { decision: string } | { id: "provider/model" }, fallbacks?: string[]
  channel?: "need:<id>" | { kind: "telegram" | "whatsapp" | "none", session?: string }
  voice?: "need:<id>"                   a speech need: it answers aloud on its channel, with that voice
  permissions: Permissions
  skills?: string[]                     slugs of the chart's own skills ({ slug, path }) it gets in its workspace
  plugins?: string[]                    names of the chart's plugins it gets (§10b)
  watch?: { function, controller, mother, watches: string[] }     origin alta: the five-function wiring
  instance?: string[]                   paths that are the owner's data, never shipped
  when?: When
  threads?: AgentThreads                whom it talks to in its space (below, RFC 0023)
} ]

AgentThreads {                          an agent of a chart installed in a space (RFC 0020)
  open?:   Peer[]                       1 to 8: the agents it may open a thread with
  answer?: Peer[]                       1 to 8: the agents that may open a thread with it
  tasks?:  Task[]                       1 to 16: the work it takes; only with `answer`
  limits?: { turns?: 2…12, perDay?: 1…50, timeout?: Duration (90s to 48h) }
                                        for the threads it opens; only with `open`; default 6, 20 and 30m
}
Peer { role: "member" | <role> } | { chart: <chart id> } | { chart: <chart id>, agent: <agent id> }
                                        `member`: any agent of the space that is not the lead; a role: the agent that
                                        holds it in the space (RFC 0020 §4); a chart: its agents, in the same space
Task {
  name: ^[a-z][a-z0-9-]{0,31}(\.[a-z][a-z0-9-]{0,31})?$     unique in the chart: post.draft
  title: Text, summary?: Text           what the work is; what to give with the request
  result: "note" | "files"              a note of 500 characters, or files written in the thread's result folder
  timeout?: Duration (90s to 48h)       how long one turn of this task may take; default the opener's
}

skills: [ ( { slug, path: "plugins/<plugin>/skills/<slug>", when?: When } | { ref: "@scope/name", version, sha256 } ) & { title?: Text } ]

automations: [ {
  key: ^[a-z0-9][a-z0-9._-]{0,63}$, title: Text, agent: <agent id> | "main" | "role:<role>"
                                        "role:<role>" in a project chart only (section 3b)
  schedule?: { cron: string, tz: "owner" | IANA } | { daily: "HH:MM" | "$<value>" } | { every: Duration }
  message: { text } | <path>            the `prompt` of the core
  edition?: <edition id>                the edition of the chart's `output` it makes (section 9b)
  spends: "none" | "model"              "model": a run may cost a model call
  optional?: true                       installed without it on a runtime that cannot schedule (alta-runtime §5.3)
  when?: When
  x-<runtime>?: { … }                   what only that runtime does (alta-runtime §7); today x-openclaw.trigger
} ]

events: [ {                             1 to 32: what its agents and programs say happened (alta-event-0.1)
  name: ^[a-z][a-z0-9-]{0,31}(\.[a-z][a-z0-9-]{0,31}){0,2}$     one to three words: order.paid
  title: Text
  needs?: <fact>[]                      the facts every event of this name carries
  may?: <fact>[]                        the facts it may carry; a fact matches ^[a-z][A-Za-z0-9]{0,31}$
} ]

flows: [ "flows/<flow id>" ]            1 to 16: the flows it ships, folders of the chart (alta-flow-0.1)

services: [ {
  id: ^[a-z][a-z0-9-]{1,31}$
  label: PerOS<string>                  the launchd label or the systemd unit
  port?: number                         on 127.0.0.1
  protocol?: "http" | "tcp"             how it answers on its port; default "http"; only with a port
  health?: Check                        default: service { id }
  when?: When
} ]
uses?: [ "service:<id>" ]               a service another chart owns

hooks: { <id>: { kind: "value" | "section" | "record" | "addendum" | "extend", contract: 1, doc: string,
                 args?, pattern?, default?, target?, field?, maxLines?, timeoutS?, heading?, when?: "render" } }
```

Rules:

- **Words, not ids.** An interface shows a skill by its `title`, and without it by the name written in its `SKILL.md`
  (its id last). An agent's `summary` says in one sentence what it does. Both are optional; when written, they are a
  Text in English and French, like the chart's `title` and `summary` (`chart.texts`).
- **An agent gets the skills its entry lists.** `skills` names, by slug, skills the chart ships itself (`skills[]`
  entries `{ slug, path: "plugins/<plugin>/skills/<slug>" }`); `agent.create` gives each to that agent, in its own workspace (RFC 0027).
  A slug that is not one of the chart's own skills, or that is listed twice, is refused (`chart.agent`). A skill of a
  hub (`{ ref, version, sha256 }`) is installed by a part `skill.install`, never through this list. The skills are
  text given to the agent, never run, like its files: a new revision that changes one writes the agent again, and a
  skill can grow between versions (a skill made from reading notes replaces the one before under the same slug)
  without the agent's entry changing.
- **A skill of the chart goes to an agent.** In a chart with `agents`, each of its own skills (`{ slug, path }`) is
  listed by at least one agent's `skills`, unless a part `workflow.install` installs it (a module of the engine, whose
  modules part puts its skills on the runtime). A skill no agent lists and no part installs reaches no agent, while
  the state document wants it ([alta-system-1](alta-system-1) §2): it is refused (`chart.skill-unlisted`). The step
  of the part `agent.create` is proven only when the agent has each skill its entry lists (section 11, "Parts").
- **A skill can belong to a value.** A skill of its own (`{ slug, path }`) with a `when` (section 4, "Conditions on a
  value") is given only while its condition holds: the skill of a mission the owner turned off is not given, not
  checked by the step of `agent.create`, and not wanted by the state document (neither missing nor shown); a value
  changed later writes the agent again with the skills that now hold, which adds or takes away that skill. An unknown
  value is `chart.when`. A pinned skill (`{ ref, version, sha256 }`) has no `when`: the part `skill.install` that
  installs it carries its own (`chart.when`).
- `model: "need:<id>"` names a mind need, `channel: "need:<id>"` a channel need (section 4a): the agent never names its
  provider. The agent is given the model of the provider its need is bound to, at the need's tier (`strong` by
  default; a pinned need's `model`), so each agent of a team may think with its own mind: `mind-architect` on Claude,
  `mind-developer` on ChatGPT ([alta-runtime-0.1](alta-runtime-0.1) §3, `RenderInput.model`). The object forms are
  the pinned forms; they stay valid. For a core agent of origin `alta`, the engine maps a
  mind need to the agent's own decision `<agent id>-model` and a channel need to its channel answer.
- `voice: "need:<id>"` names a speech need (section 4a): the agent's final answers are said aloud on its channel with the
  voice the need is bound to, as a voice note where the channel has one, beside their text. It needs a `channel`
  (`chart.agent`) and the runtime capability `voice` (alta-runtime §2.1). The need left out, or `none` picked: it writes
  only. In the short form, `extensions["ai.altasystem.engine"].agents.<id>.voice`. What the owner sends it as a voice note
  or a video reaches it as text through a transcription need or the chart `local-transcription`.
- Agent text files may hold <code v-pre>{{name}}</code> marks from the closed list of render names (`owner_slug`, `owner_display`,
  `language`, `timezone`, `home`, `agents`, `engine`, `os_repo`, `model_primary`, `template_ref`, `telegram_group`,
  `telegram_topic`). The engine replaces them when it renders the workspace. They are plain replacement in **text
  files** (and an automation's message), never in `chart.json`, never with logic (`chart.render-name`). What each
  becomes is below ("Render marks"). A chart's skills (`skills/`) are copied as they are, never rendered: a mark
  written there would reach the agent as written (`chart.render-skill`).
- The message of an automation holds 16000 characters at most (`chart.automation`); a longer work is a skill of the
  agent, which the message names.
- An automation is always created **off**. Only a part that runs `automation.enable` turns it on, with a plan card
  (`chart.automation-enabled`). One the owner turned off stays off after an update (section 14, `paused`). In a project chart nothing makes it before that part (section 3b).
- **An automation of the main agent** (`agent: "main"`) is made by the part that turns it on: no part of the chart
  creates that agent. At least one part `automation.enable` names it by its `key`, else it is refused
  (`chart.automation`). That step makes it, on, with the chart's owner label; a new version that changes its entry, its
  message or its schedule writes it again; the removal of the instance takes it away, and the main agent stays.
- `schedule` is required unless the automation has an `x-<runtime>` block that starts it; such an automation is
  `optional` or the chart accepts only that runtime (`chart.runtime-extension`). `x-openclaw.trigger` is a file the
  runtime runs as code: only for origin `alta` (`chart.trigger-alta`).
- **Events are declared, then said.** A chart lists in `events` what its agents and programs say happened: a name
  and the facts it carries, never code and never content (`chart.events`). On the machine the event's name is
  `chart.<chart id>.<name>` (`chart.shop-team.order.paid`), so two charts never share a name and a chart never takes
  a name of the engine's catalog. Once the chart is installed, its agents, automations and programs say the event
  with the events command ([alta-event-0.1](alta-event-0.1) §5); an event no installed chart declares, or one
  with a fact its chart does not list, is refused. A flow starts on it with `on`
  ([alta-flow-0.1](alta-flow-0.1) §3.1). An event holds facts (an id, a count, a path), never the words of a
  message, the content of a file or a secret. A content chart declares none.
- **The knowledge of a space is declared.** A chart installed per space (an agent or a team chart) lists in
  `knowledge` the blocks of its space's profile its agents may propose (`blocks`: `space` blocks, met by id with other
  charts of the space, or `chart` blocks, its own), the space blocks another chart declares that its agents read
  (`reads`), and the kinds of documents they write (`writes`, `<chart id>.<kind>` on the machine). Its agents reach
  them with the Alta tools `knowledge.read`, `knowledge.search`, `knowledge.write` and `knowledge.propose`, never by a
  path; only the owner confirms a block. The format, the tools and the rules are on their own page,
  [alta-knowledge-0.1](alta-knowledge-0.1) §3 (`chart.knowledge`, `chart.knowledge-kind`, `chart.knowledge-tool`,
  `chart.knowledge-unused`). A new block, read or kind is a widening (section 8).
- **Threads: both sides agree, or no thread.** An agent's `threads` says whom it may open a thread with (`open`),
  who may open one with it (`answer`), and the work it takes (`tasks`), for agents of other charts installed in the
  same space ([alta-thread-0.1](alta-thread-0.1)). The engine opens a thread only when the opener's `open` names the
  receiver, the receiver's `answer` names the opener, both are in the same space and the task (when named) is the
  receiver's (`mayTalk`, [`core/threads/thread.ts`](/reference/advanced/core-api/threads-thread)). A peer has one form: `{ "role" }`, `{ "chart" }` or `{ "chart",
  "agent" }`, never the chart itself (`chart.threads`). Only a chart installed in a space declares `threads` (kinds
  `agent` and `team`, or `space.scope: "space"`). The agent that declares `open` allows the Alta tool `thread.open`,
  and only it; `thread.read` goes with `open` or `answer` (`chart.threads-tool`); `mcp.alta.thread_open` is not how
  a chart names it (`chart.tool`). An agent that answers threads and allows a tool of the column Net or an MCP tool
  is warned (`chart.threads-outward`) and raises the risk (`risk.threads-outward`): another chart's words reach a tool
  that acts outside. A new peer, a new task or a higher limit is a widening (`threadsWidenings`,
  [`core/charts/threads.ts`](/reference/advanced/core-api/charts-threads)). A turn is never the owner's answer: it approves nothing, spends nothing, publishes
  nothing.
- **A chart ships its flows.** A flow that goes with the chart lives in the chart's folder, `flows/<flow id>/` with
  its `flow.json`, its briefs and its scripts ([alta-flow-0.1](alta-flow-0.1) §2), and is listed in `flows`. A part
  adds it to the machine: `{ "do": "flow.add", "args": { "flow": "<flow id>" }, "proof": [{ "type": "flow", "id":
  "<flow id>" }] }`, after the parts that create the agents its steps name. The plan card of that part lists every
  file of the flow with its sha256 and the events and times the flow starts on; the owner's agreement is the approval
  of those files (alta-flow-0.1 §7), so a flow with scripts or with `on` runs without a second question, and a file
  that changes later asks again (the proof `flow` fails). The proof `flow` also fails while the machine's copy is not
  the one the release's chart ships (compared by sha256 with its kept copy): an upgrade that changes the flow runs
  this part again, which replaces the machine's copy and approves it. The chart's removal runs `flow.remove`, which takes
  the flow off the machine; its folder, as it is then, goes to the archive of the instance (§15); its runs stay. The validator
  reads the folder (`chart.flows`): the flow is valid, its id is its folder's, it names this chart or none, its agent
  steps name agents of the chart, each listed flow has its `flow.add` part, and an event of this chart the flow says
  (`emits`) or starts on (`on`) is one the chart declares in `events`. So a chart ships, in one folder, the agents,
  the events they say and the flows that react to them. A content chart ships none.
- **How a service answers.** `protocol` says how the check `service { id }` reaches a service with a `port`: `http`
  (the default: an HTTP request to `/`, any status under 500) or `tcp` (a plain connection that sends nothing, for a
  service that does not speak HTTP, such as a queue or a database; an HTTP request would be refused, and logged as an
  attack by some). The registry carries it (`protocol`, `http` when the chart says none). A `protocol` without a
  `port`, or another value, is refused (`service.owner`).
- **One owner per service.** A chart that lists a service **owns** it. Two installed charts may not own the same
  `id`, the same label or the same port; a chart that only needs it writes `uses` (`service.owner`). The registry is
  `~/.local/state/alta/services/<id>.json` (`{ id, owner, label, port, protocol, since }`). A part whose executor would start a
  service another owner holds answers `Blocked`, reason `ServiceOwned`, naming the owner. Only the owner chart may
  declare a repair that restarts it. When the owner chart is removed, its module's removal (`workflow.remove`) stops each service it owns
  that has its file on the machine (macOS `launchctl bootout`, Linux `systemctl --user disable --now`) and moves that
  file to the archive. A service that still runs after that fails the removal: its file and the rest of the module stay.
- **One owner per object.** An installed chart **owns** the agents it declares (`agents[].id`), its automations
  (`automations[].key`), the flows it ships (their id, so a flow's id says its chart: `sales-week`, never `week`) and the
  MCP servers it connects (their name in the runtime; the shared Alta server is nobody's), and the skills its plugins
  give the main agent (§10b; the main agent itself is nobody's) ([`core/charts/owners.ts`](/reference/advanced/core-api/charts-owners)). Two installed charts never own the same one: the install, upgrade or rollback of
  a chart that declares an object another installed chart owns is refused before anything is recorded (`409`, reason
  `ObjectOwned`, `owned: [{ kind, id, owner }]`), and the refusal names the owner and what to rename (for an agent,
  its folder `agents/<id>/` and its `id` in `agents`). Between two installed charts, the one installed first owns it.
  The removal plan never undoes an object another installed chart declares too: its undo step is left out
  (`keep` of the plan options) and `alta uninstall` says which object stays and which chart declares it.
  A part whose executor has no inverse has no undo step either (a setting of the runtime, a kit written in a project):
  the words of the removal name each one as staying on the machine.
- `hooks` are the points where the owner plugs their own commands or text (the former `[hooks.*]` and `[params]`
  hook points). A chart declares them; only the owner fills them, in `overlays/<chart id>/hooks.json` of their own
  core repository (`{ schema: 1, tool, contract_checked: { point: n }, hooks: { point: { command } } }`; a core
  agent's fillers are `agents/<id>/hooks.json`, with `agent` in place of `tool`). The values the owner chooses for a
  chart's `values` are those of its release record (section 14, field `values`), which the runtime's `alta-hook param`
  reads; the provider bound to each of its `needs` is the record's `bindings`, which `alta-hook need` reads. A filler never
  removes chart text, never re-allows a denied tool (`chart.hook`).

### Render marks

The values of the marks are read once per revision, when the revision is recorded (install, upgrade, rollback; a
provider change keeps those of the revision before), and kept in its release record as `render` (section 14). Every
later render of that revision (the runtime's `agent.render`, the comparison of `FilesEdited`) uses the kept values, so
the same revision always writes the same text; a changed name, language or zone reaches the agents with the next
revision. They come first from the machine's config (`~/.config/alta/system.toml`, as the engine reads it), then from
the owner profile (the engine's answers file and the system chart's values, the keys `from: "owner.<key>"` reads).

**The owner marks always get a value**, with the engine's fallbacks, so a machine whose setup wrote nothing yet still
gets readable text:

| Mark | Value | When nothing is known |
|---|---|---|
| `owner_slug` | `ALTA_OWNER`, else system.toml `owner`, else the profile's `slug` (`^[a-z0-9]+$`) | `owner` |
| `owner_display` | system.toml `display_name`, else the profile's `display_name` | the owner slug |
| `language` | system.toml `language`, else the profile's `language` (a language's name, such as `French`) | the name of the locale's language (`LC_ALL`, `LC_MESSAGES`, `LANG`, else the system's), `English` when unknown |
| `timezone` | system.toml `timezone`, else the profile's `timezone` (an IANA name) | `TZ`, else `~/.config/alta/timezone`, else the system's zone, else `UTC` |
| `home` | the owner's home folder | (always known) |
| `space` | the id of the instance's space (section 3b); `machine` for a chart of the machine scope | (always known) |
| `space_title` | the title of the instance's space when the revision is recorded; `This machine` for the machine scope | (always known) |
| `project` | the id of the instance's project (section 3b, scope `project`); refused in any other chart (`chart.project-mark`) | (always known) |
| `project_title` | the owner's title of the instance's project; refused in any other chart (`chart.project-mark`) | (always known) |
| `project_path` | the project's real path, given to an executor only: refused in any text a chart ships, an agent's file or a README included (`chart.project-mark`) | (always known) |

**An engine mark gets a value only on a machine the engine set up**; otherwise it is left out of `render` and the
mark stays as written in the agent's file. A community chart that uses one gets a warning from `alta lint`
(`chart.render-engine`); Alta's own charts (origin `alta`) are rendered by the engine, which always knows them.

| Mark | Value, when known |
|---|---|
| `engine` | system.toml `engine` (`~` expanded) |
| `agents` | the `agents` folder beside the engine's folder (`<engine>/../agents` when the engine is a folder named `engine` next to one), else `<engine>/agents` |
| `os_repo` | system.toml `os_repo` (`~` expanded) |
| `template_ref` | system.toml `engine_version` |
| `model_primary` | system.toml `default_model`, else the answers file's `default_model` |
| `telegram_group` | system.toml `telegram_group`; `none` when system.toml says `telegram = "skip"` |
| `telegram_topic` | `none` when system.toml says `telegram = "skip"`; a topic is the engine's own, per agent, never known otherwise |

### The main agent

A runtime comes with its own main agent: the one the owner talks to first (OpenClaw's agent `main`, Hermes' default
profile). No chart creates it, and none removes it. A chart of kind `system` (the chart `alta-os`) **describes** it
with `main`:

```
main?: {
  name?: Text | "$<value id>"           its name: a reference to ONE value of kind text, or a name written in the chart
  requires?: string[]                   what its generated part comes after: the part that sets the main agent up
  roles?: { "default": <role> }         the role the main agent holds in the space default (section 3b)
}
```

```json
"values": { "name": { "kind": "text", "label": { "en": "Its name", "fr": "Son nom" }, "max": 40 } },
"main": { "name": "$name", "requires": ["mind"], "roles": { "default": "lead" } }
```

Rules:

- Only on kind `system` (`chart.main-kind`). An agent or team chart declares its own agents in `agents`; `main` is
  never an id of `agents[]` (`chart.agent`).
- `roles`: one entry, the key `default` (the one space every machine has; the main agent's runtime name is bare, like
  every name of `default`), the value a role (`chart.main-role`). The main agent then holds that role in `default`
  (section 3b).
- A closed object: `name`, `requires` and `roles` only today (`chart.unknown-key`). It is written so that it can take more fields of the same
  shape later, such as `model: "need:<id>"` (the mind the main agent thinks with), without breaking a chart.
- `name` is a reference `"$<id>"` to one value of kind `text` (`chart.main-name`; an unknown id is `chart.ref-unknown`),
  or a Text with English. The part id `main` is reserved in a system chart (`chart.main-kind`). The runtime takes letters, digits, spaces and `. ' _ -`, 40 characters at most, never starting with `-`.
- `main` **generates a part** (like a bound need generates `bind-need-<id>`): `main` (step `part-main`), the executor
  `agent.render-main { name: "$name" }`, which is the bound runtime's verb `agent.render { agent: "main", name }`
  ([alta-runtime-0.1](alta-runtime-0.1) §3) and nothing else. It requires what `main.requires` names and comes
  right after the last of those parts; without `requires` it comes after the chart's parts. It is undone by giving the name before back (`undo: "auto"`), and its
  `name` is resolved from the chosen values like any part's arguments. `expandChart` ([`core/charts/bindings.ts`](/reference/advanced/core-api/charts-bindings),
  `mainPart`) adds it; a chart never writes it. The adapter writes the name where its runtime keeps it (OpenClaw:
  `agents set-identity` and the Name field of `IDENTITY.md`; Hermes: the sentence of `SOUL.md` that says who it is). A
  runtime with no name for its main agent refuses it in `validate`.
- `requires` has the shape and the rules of a part's `requires` (section 11): ids of this chart's parts, `signin:<id>`,
  `need:<id>`; an unknown one is `chart.part-requires`, a cycle is `chart.part-cycle` (the generated part `main` is a
  node of the graph, and a part may require `main`). The chart says which of its parts sets the main agent up (`mind`
  in `alta-os`: the runtime's main agent exists once a mind is set); the engine knows no part id of a chart.
- The proof is the check `identity` (the runtime's main agent has a name), answered by the bound runtime.

## 9a. Personalisation

A chart is set up at two moments (RFC 0056). **Before the install**, the owner answers what must be fixed for anything to
run: what to connect (`needs`, section 4a), the fixed choices (`values`, section 4). **After it**, an agent settles with
them, in a conversation, what they want from it: what a brief talks about, what it leaves out, its tone.

```
personalize?: {
  about:  path        a .md file of the chart, 4,000 characters at most, in English
  agent?: string      an agent of this chart (agents[].id); absent: the machine's main agent
}
```

```json
"personalize": { "about": "personalize/about.md" }
```

**`about`** is written for the agent, and says three things in plain words: what the chart does by default, what the agent
should learn from the owner, and what it may offer to try (make a first brief). It lists no fixed question: the agent
asks in its own words and skips what it already knows. No render mark is replaced in it. A named `agent` allows
`fs.read` and `fs.write` in its tools: it writes a draft.

**The preferences.** What the owner wants is one file of theirs, `~/.local/share/alta/preferences/<chart id>.md`, or
`~/.local/share/alta/preferences/<space>/<chart id>.md` for an instance of a space other than `default`. Absent or empty,
the defaults apply. It is the only source: a chart declares no value for what the conversation settles, but the hours
(below). It has two parts, each optional:

- a **head** between two `---` lines, a JSON object (which is YAML too): the choices within the chart's `output` (section
  9b). Checked by the engine, read by the engine only;
- **plain words** below it: the tone, the subjects, what to leave out. Given to the model that does the work.

The two together hold 12,000 characters at most, as they are kept.

**The engine keeps it, not the agent.** The agent writes a draft in the file it is given. After each of its answers in that
conversation, the engine looks for a draft, checks it, tries each new program once, and keeps it or not. It gives the agent the
outcome in a turn of its own, which is not shown as words of the owner: what changes, or each thing to correct, and then
nothing has changed. A draft that is kept is told with its sections, its language and its renderings, so that the agent sees
what it left out. At most four drafts are answered between two texts of the owner; when the last does not hold, the agent tells the owner that nothing changed. What an agent says it did is no proof, and it
needs no other tool than its files.

**The hours.** When an automation runs is an answer of the chart, a value of kind `time` its `schedule` reads (`daily:
"$at"`), and stays one. In its conversation the owner may ask for another hour. The draft then holds `answers` in its head,
`{ "answers": { "at": "21:00" } }`, on the 24-hour clock. The engine takes it out of the draft, writes the hour in the automation of the
runtime and records it in a new revision of the release (reason `change`): the chart's page, its automation and each
later update say the same hour. An automation that is off stays off. A draft that holds `answers` alone leaves the preferences as they
are. The agent is told the hours it may change, and never to change them with a tool of the runtime. An hour that a part, or a file of an agent, reads
too is not one of them: it changes with an upgrade. Nor is any hour on a runtime whose adapter does not answer
`automation.list` and `automation.write`.

Anywhere else (another conversation, a channel), an agent does the same with two commands, but for the hours:

```
alta-output show <chart> [--space <id>]            what is kept, what may be changed, where the draft goes and how it is written
alta-output save <chart> [<draft>] [--space <id>]  exit 0 SAVED, exit 1 NOT SAVED and why
alta-output back <chart> [--space <id>]            what was kept before the last change again; run twice, nothing changed
```

**The engine**:

- opens the conversation when the release is Ready for the first time, by itself and once, through the session verbs
  of the runtime ([alta-runtime-0.1](alta-runtime-0.1) §3.5). It gives the agent the `about` text, the draft's
  file, what it may hold, what is kept and the owner's language; the agent writes first. When that first turn fails, it is tried again in the
  same conversation, a few times (an account at its limit: once that ends, and that try does not count);
- gives the agent, with each later text of the owner in that conversation, what is kept at that moment, read on the disk;
- never waits for it: no step of the install plan, no proof and no condition depends on the conversation or on an answer;
- puts before the message of **each automation of the chart** the instruction to follow the preferences. An automation
  runs in a session of its own, which knows nothing of the conversation. One that makes an `edition` is told to run
  `alta-output start` (section 9b), which prints them; any other is told to read the file;
- says at the consent that the conversation will open, with the agents' model;
- shows the owner what is kept, wherever the chart is shown: what each edition holds, and the words, which they may change
  by hand; from there they go back to the conversation, or to the defaults. The words changed by hand never touch the head;
- keeps, beside the preferences in `.before/`, what they were before the last change, with their programs, whoever made that
  change (the agent, the owner, the way back to the defaults), and brings it back when the owner asks;
- moves the file and its programs to the archive when the chart is removed. An upgrade or a rollback leaves them as they are.

A runtime whose adapter does not answer the session verbs opens no conversation; everything else holds.

## 9b. Output

What a chart makes for a person (a brief, a digest, a report) is declared in blocks (RFC 0057). The author names the
sections and sets the limits. The owner's agent chooses within them. Each time, a model fills the blocks with data, and a
program of the engine does the rest: it checks, lays out, counts the pages and cuts. A chart that sends a plain message
does not need any of it.

```
output?: {
  renderings: ("page" | "message" | "speech")[]      what it can be made as: a PDF, a message, the text to say aloud
  page?: {                                           given when `page` is one of them, and only then
    size:     "A4" | "A5" | "Letter"
    maxPages: 1..10                                  the owner may ask for fewer
    theme?:   path                                   a .css file of the chart, after Alta's own style; it loads nothing
    density?: ("comfortable" | "dense")[]            offered, the default first; absent: comfortable
  }
  sections: { <id>: {                                1 to 24
    type:      a block type (below)
    title:     Text                                  60 characters at most
    ask?:      string                                what to write there, for the model, in English
    max?:      1..30                                 the most items (default 8)
    maxChars?: 20..6000                              the most characters (default 1200), for text and callout
    renderings?: a list among `renderings`           where it is shown; absent: everywhere (RFC 0068)
  } }
  editions: { <id>: {                                1 to 8: morning, evening
    title:       Text
    sections:    (<section id> | { id, page })[]     its sections by default, in order. `page`: a new page starts there,
                                                     true, or its title (Text, 40 characters at most)
    required?:   <section id>[]                      those the owner cannot leave out
    renderings?: a list among `renderings`           by default all of them
  } }
  cut?:     <section id>[]                           the sections that lose items when the page is too long, the first one first
  custom?:  { max?: 0..8, types?, maxItems? }        the owner's own sections: 3 of any type by default; max 0: none
  renamed?: { <old id>: <section id> }               a section that changed its id: the owner's choices follow
}
```

An automation that makes one of them names it: `"edition": "morning"`. Its message then says what the work is and what to
do with the result, and nothing of the layout.

**Block types** (closed). The data of a section is one of these; each may also hold `say`, the same thing as one would say
it aloud. In a text, `**a few words**` are bold; nothing else is markup. Each type has one renderer per rendering, in the
engine.

| `type` | What it holds |
|---|---|
| `text` | `{ text }`, paragraphs separated by an empty line |
| `callout` | `{ text }`, one or two sentences in a frame |
| `list` | `{ items: [{ text, note?, flag? }] }`, `flag` true when it is urgent |
| `checklist` | `{ items: [{ text, note? }] }`, a box to tick before each |
| `timeline` | `{ items: [{ time: "HH:MM", text, note? }] }` |
| `facts` | `{ items: [{ label, value, note? }] }` |
| `lines` | `{ items: [{ text }] }`, a question and a line to write the answer on |

**What the owner may change**, in the head of the preferences: everything the author does not forbid.

```json
{ "editions": { "evening": {
    "title": "Journal du soir", "language": "fr", "maxPages": 1, "density": "dense", "renderings": ["page", "speech"],
    "sections": [
      { "id": "bitcoin", "title": "Bitcoin", "max": 2, "custom": { "type": "facts", "script": "bitcoin" } },
      "day",
      { "id": "questions", "title": "Avant de dormir", "max": 2 },
      { "id": "quote", "title": "Citation", "custom": { "type": "text", "ask": "One short quote about patience, with its author." } }
    ] } } }
```

Every key is optional; `title` names the edition (60 characters at most, one line), on what is made and in the answer of
`make --json`; `sections` is the whole list, in order. `page` on a section starts a new page there: `true`, or the title
at its top. When the list has none, the pages start where the chart says. A section the chart does not have is added with `custom`:
its `type`, and either `ask` (what it says, in 10 to 400 characters, written by the model like the others) or `script`.

**A program for a section** (`script`) is a Python file the owner's agent writes, kept beside the preferences in
`<chart id>.blocks/<name>.py`. It prints the data of its type, never a layout. It is a hook of the owner's: run by the
engine's hook runner without a shell, with none of the agent's secrets in its environment, for 10 seconds at most, with the same access to the
files and the network as the agent that wrote it. It is run once for real before it is saved; when it fails there, nothing
is saved. When it fails later, its section is left out of that run, the rest is made as usual, and the answer of `make`
says `REPAIR` with the reason, for the agent to repair it. It belongs to the owner: a new version of the chart does not
touch it.

**A theme** may rely on this: `body` holds the density as its class and the edition in `data-edition`. Each `.sheet` starts
on a new page, with a title (`h1`) and the date (`.date`): the edition's on the first one, their own on the others when they have
one. Each section is a `section` with the class `b-<type>` and its id in `data-section`; in a `lines` block, each question
is `.asked` and the line under it `.rule`.

**Making an edition.** The engine puts these two commands before the message of an automation that names an `edition`.

```
alta-output start <chart> <edition>             prints the date, the language, the owner's words, each section with its
                                                limits and the shape of its data, and the file to write
alta-output make <chart> <edition> [--as-is]    PAGE, MESSAGE and SPEECH with the file of each; exit 1 NOT MADE and why
```

- The model writes `{ "sections": { "<id>": <data> } }`. A section with nothing true to say is left out.
- What is started on a day is of that day: `make` within six hours of its `start` keeps its date, even after midnight.
- `make` refuses data that is not of its type, a required section that is missing and a page that cannot be cut enough, and
  names each one: the model corrects its file and runs it again. `--as-is` makes it with what is right in it, so that the
  work of the day is never lost.
- Items past a section's `max` are dropped, a text past its `maxChars` is cut at a word. When the page is longer than its
  `maxPages`, the last item of the first section of `cut` goes, then the next, down to one item each; then the owner's own
  sections. The foot of the page says what was cut. The message and the speech keep everything.
- The page is printed by the browser of the Chrome family the machine has, offline. Without one, the page is HTML and
  the answer says so.
- Nothing is sent. What to do with the files is the message's, or the program's that calls `make --json`.

**A new version of the chart** never stops the work. The choices are read against the chart as it is now: a renamed
section is followed, what no longer holds is set aside and said, on the chart's page and to the agent.

`alta-output show|start|make <chart> --from <folder>` tries a chart from its folder, before it is installed.

## 10. Package

Where the chart's files come from when they are not in the chart folder.

```
package:
  | { type: "chart" }                                                  everything is in the folder (default)
  | { type: "alta-module", scripts: PerOS<{ install, check, checkArgs?, selftest?, download? }> }
  | { type: "skill", ref: "@owner/name", version, sha256 }             a skill from the runtime's skill registry
  | { type: "data" }
```

- `alta-module` is how Alta's own modules keep their install and check scripts (`scripts/install.sh`,
  `scripts/check.sh`). It is only accepted when `origin` is `alta` and the chart lives in the Alta OS checkout the
  engine was pinned to (`chart.scripts-alta`). The scripts keep the engine's contract: install is idempotent and
  archives instead of deleting; check is read only and offline.
  An install script may download for as long as it takes: it is stopped, with every program it started, only after 30
  minutes without a line. A long download prints `downloading <what>: N%` as it moves, which is the progress the run shows.
  `download` (optional, RFC 0072) is a script that only brings the files the module needs and checks them: no program and
  no setting changes. `module.download` runs it beside an install, before the module's turn; `install` then finds the files, and
  waits for a download still going instead of starting a second one.
- A community chart never ships a script that is run. It composes executors over its data (agent files, skills,
  automations). This is stricter than the store format it replaces, on purpose.
- `skill` is pinned (`ref`, `version`, `sha256`); the bound runtime installs it (capability `skills`).
- A content chart has `{ "type": "data" }`, or no package.

## 10a. MCP servers

**Never written in a chart.** A server comes from a plugin (section 10b), whose `mcp.json` says how it starts; the chart says the
version and the words of what is asked. This section is what each one becomes, and how it is installed.

What a chart gives its agents as tools of an MCP server, `mcp.<server>.<tool>` in their `permissions.tools`
([alta-runtime-0.1](alta-runtime-0.1) §6). A server is installed the way every part is: a plan card, the owner's
yes, a proof, a repair, an undo. A chart never ships the server's code and never names a program to run.

```
mcp?: {                                         1 to 8, by server id ^[a-z][a-z0-9-]{0,27}$
  <server>: {
    title?:   Text                              what it gives, in words
    from:     { npm: "<package>", version: "<x.y.z>" }       a package the runtime starts (npx), pinned
            | { pypi: "<project>", version: "<x.y.z>" }      a package the runtime starts (uvx), pinned
            | { url: "https://…", transport?: "streamable-http" | "sse" }   an online server (http on 127.0.0.1 only)
    args?:    string[]                          a started server: literals or "$<value>", 16 at most; never a secret
    env?:     { <NAME>: string }                a started server: literals, "$<value>" or "secret:<id>"
    headers?: { <Name>: string }                an online server: literals, "$<value>", "secret:<id>" or "Bearer secret:<id>"
    secrets?: { <id>: { label: Text, hint?: Text } }    what the owner gives at install, 4 at most
    tools?:   string[]                          the tools it gives; written, an agent may name only those
    when?:    When
    share?:   "space"                           registered once per space, its secrets asked once (below)
  }
}
```

**One generated part per server.** `mcp-<server>` (step `part-mcp-<server>`), executor `mcp.add { server }` (the
install plan adds `chart`), placed before the chart's own parts, proven by `mcp { server }` with the name the runtime
knows it by, undone by the runtime. The removal plan runs `mcp.remove
{ server }`; an `alive` proof `mcp-<server>` (every hour) watches it and offers its step again when it fails. A chart
that writes its own part `mcp-<server>` or its own proof of that id keeps its own. `mcp.add` needs the capability
`install`, which `capabilities` must list (`chart.capabilities`).

**What the runtime registers** (`mcpSpec`, [`core/charts/mcp.ts`](/reference/advanced/core-api/charts-mcp); the server's [`server/runtimes/mcp-input.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/runtimes/mcp-input.mjs)): npm,
`npx -y --prefer-offline <package>@<version> …args`; PyPI, `uvx <package>==<version> …args`; an address, as written. Each `"$<value>"` is the release's
value, as in a part's arguments; the value steps it names come right before the server's step.

**What `env` never sets** (`envDenied`, `chart.mcp`): what changes how the program is found, downloaded, loaded or
trusted, so that the consent's `runs <package>@<version> from npm` stays true. Every name that starts with
`NPM_CONFIG_`, `UV_`, `PIP_`, `PYTHON`, `LD_`, `DYLD_`, `COREPACK_`, `BUN_` or `DENO_` (but `PYTHONUNBUFFERED`,
`PYTHONIOENCODING`, `PYTHONDONTWRITEBYTECODE`, `PYTHONUTF8`), and `PATH`, `HOME`, `NODE_OPTIONS`, `NODE_PATH`,
`NODE_EXTRA_CA_CERTS`, `NODE_TLS_REJECT_UNAUTHORIZED`, `NODE_REPL_EXTERNAL_MODULE`, `SSL_CERT_FILE`, `SSL_CERT_DIR`,
`REQUESTS_CA_BUNDLE`, `CURL_CA_BUNDLE`, `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`, `NO_PROXY`, `BASH_ENV`, `ENV`,
`SHELL`, `TMPDIR`, `XDG_CONFIG_HOME`, `XDG_CACHE_HOME`, `XDG_DATA_HOME`.

**Secrets.** A key or a token is never in the chart and never a value (`chart.value-secret`). It is a secret of the
server, named where it goes by `"secret:<id>"` as the whole text of a variable or a header (or `"Bearer secret:<id>"`
for a header). The server's step asks one input per secret, with its `label` and `hint` (kind `secret`, the
executor's arguments `secret1` … `secret4` in the order of `secrets`); it goes from the page to the owner's own server,
then to the runtime's own secret store (alta-runtime §3, `mcp.set`), never into its config, an argv, a log, the run's
journal or the release. A secret left empty when the server's step runs again keeps the one given before; one never
given stops the step. The removal takes away the secrets the chart's server wrote.

**Consent.** The consent step says how many servers the chart connects ("1 MCP server"), then one line per server
that applies to the chosen values: what runs and from where, and what it asks for ("MCP server github: runs on this
machine, from npm @modelcontextprotocol/server-github 2025.4.8. Asks for: A GitHub token that can read issues (kept in
the runtime's secret store)." / « Serveur MCP github : tourne sur cette machine, depuis npm … Demande : … (gardé dans
le coffre à secrets du runtime). »). The risk adds `risk.mcp-code` or `risk.mcp-online` (section 8), and the runtime
must give the capability `mcp` (alta-runtime §2.1).

**Network.** A package is downloaded at install, by the server's step and before it is registered: a package that cannot
be downloaded stops the step (`registry.npmjs.org`; `pypi.org`, `files.pythonhosted.org`). An
online server is reached at run time (its host): both are network uses the chart covers with a service of `external`,
like a part's (`external.undeclared`), counted only for the choices of values where the server's `when` holds (RFC
0035); an online server makes the floor `cloud`. The account the server needs and
what leaves the machine are said on that service (`account`, `data`), shown at consent.

**A name registered elsewhere.** The runtime keeps which servers a chart registered. A server of the same name
registered by hand or by another chart is replaced only after the plan card says so, and goes back on undo (a value
the runtime hid, such as a key, is typed again); the removal never takes away a server the chart did not register.

**Names checked.** An agent that names `mcp.<server>.<tool>` with a server no `mcp` of the chart declares is a
warning (`chart.mcp-tool`): the owner would register it by hand. Alta's own server (`alta`, below) and the memory of
`alta-os` (`gbrain`) are known. A tool its server does not list in `tools` is an error. A server another instance of the space
declares with `share: "space"`, named in `space.uses` (section 3b), counts as declared.

**A server shared by a space** (`share: "space"`, a chart of space scope only, `chart.space-cross`): it is registered
once per space under `<space>--<server>`, with its secrets asked once; it belongs to the space, not to the chart.
Another instance of the space uses it with `"space": { "uses": ["mcp:<server>"] }`; with no instance that declares it
in the space, that chart is `Blocked` (`ConnectionMissing`). An instance that declares the same server id another way
(`from`, `args`, `env`, `headers` or `secrets`) is refused at consent (`ConnectionDiffers`). Two instances that
declare it the same way own one server, never a conflict ("One owner per object"): the instance of the space installed
first registers it; the step `part-mcp-<server>` of each one installed after it is a check (`mcp { server }`, "Use the
space's MCP server `<server>`"), with no secret asked; a removal leaves the server in place while another instance
declares it. Alta's own server is never
shared: it is registered once per instance. A server id never starts with `alta-`, and an agent never names
`mcp.alta-<…>.<tool>`: that is the runtime name of an instance's Alta server (`chart.mcp-alta`).

**Alta's own server** ([alta-spaces-0.1](alta-spaces-0.1) §8) is no chart's to declare: a chart whose agents allow
one of its tools (`mcp.alta.<tool>`, such as `mcp.alta.event_emit`, or an Alta tool it serves: `knowledge.*`,
`thread.open`, `thread.read`) gets a generated part `alta` (step `part-alta`), placed before every other part:
executor `alta.connect` (capability `install`; the install plan adds `chart`), proven by `alta-mcp { chart }`, undone
by the runtime; the removal plan runs `alta.disconnect`, and an `alive` proof `alta` (every hour) watches it. It
registers, for this instance only, the owner's server at `http://127.0.0.1:<its port>/mcp` (streamable HTTP; the port
the machine keeps from launch to launch, [alta-server-0.1](alta-server-0.1); the proof fails when the runtime holds
another address) under
the instance's runtime name `alta-<10 hex>`, with a token made for the instance and kept in the runtime's secret store
(the owner's server keeps only its digest). The token tells the server the space and the chart of each call: no tool
takes either. At `agent.render` the adapter writes the units of the server `alta` with that name (`RenderInput.alta`,
[alta-runtime-0.1](alta-runtime-0.1) §3). A chart that writes its own part `alta` keeps its own.

Rules: `chart.mcp` (the shape, an unpinned version, an address that is not https, a kind that installs no server: a
content, skill or runtime chart), `chart.mcp-alta` (`from: { alta }`, the id `alta`, an id `alta-…`, or an agent
naming `mcp.alta-<…>.<tool>`),
`chart.mcp-secret` (a secret written, in the arguments, undeclared or unused), `chart.mcp-tool`.


## 10b. Plugins

An [Agent Plugin](https://agent-plugins.org) is a folder with skills and MCP servers, in a format several agents read
([alta-plugin-0.1](alta-plugin-0.1)). A chart gives plugins to its agents. Code: [`core/plugins/expand.ts`](/reference/advanced/core-api/plugins-expand).

```
plugins?: {                                     1 to 16, by name ^[a-z][a-z0-9-]{0,31}$
  <name>: {
    from?:     { git: "https://…", commit: "<40>", path?: "<folder>", sha256: "<alta.tree/1>" }   where it was taken
    versions?: { "npm:<package>" | "pypi:<project>": "<x.y.z>" }   the packages the plugin leaves open
    asks?:     { <VARIABLE>: { label?, hint?, secret?, optional?, server? } }   what to ask for its variables, in words
    names?:    { skills?: { <skill>: <name> }, servers?: { <server>: <name> } }   another name here
    share?:    "space"          written in the extension: its servers are the space's (a chart of space scope): registered once, their secrets asked once
    when?:     When
  }
}
agents[].plugins?: string[]                     the plugins this agent gets
```

**The files.** They are in the chart, in `plugins/<name>/`, as the author publishes them: an install downloads no
plugin, and the digest of the chart covers it. `from` says where a plugin taken elsewhere comes from; `alta lint`
refuses files that are not those of its `sha256` (`chart.plugin-from`).

**What the chart adds.** The exact version of a package the plugin leaves open (`chart.plugin-version`), and the words
for what is asked. The plugin itself is not changed, so it installs elsewhere as it is.

**What it becomes.** Before a chart is checked, planned or installed, its plugins are turned into what a chart is made
of (`withPlugins`), and everything after reads that:

| In the plugin | In the chart |
|---|---|
| a skill | an entry of `skills`, listed in the `skills` of each agent that names the plugin |
| an MCP server | an entry of `mcp` (its part `mcp-<server>`, its proof, its removal), and `mcp.<server>.*` in the `permissions.tools.allow` of those agents |
| a secret it asks | a secret of that server, for the runtime's secret store |
| anything else it asks | a value of kind `text`; left empty when optional, the variable is not set |
| the address of a server, a package registry | a service of `external` |

`mcp.<server>.*` is every tool of a server. An agent whose `allow` already names tools of that server
(`mcp.<server>.<tool>`) gets those and no other. An author may write `mcp.<server>.*` too, for any server but Alta's own; a tool in
`deny` stays denied.

**The service of a server.** The generated service has the id `plugin-<server>` (32 characters at most) and general words. A chart that
writes a service of that id in `external` keeps its own: it says there the account, what leaves the machine and why. What a package
calls once it runs is in its code only: the chart declares it.

**Names.** A skill and a server keep the name they have in the plugin. When the chart already has one of that name, the
second is `<plugin>-<name>`: two plugins with the same names work together. `names` chooses another one. The copy of a skill given under another
name says that name in its `SKILL.md`.

**A chart with no agent** gives its plugins to the main agent (a plugin installed alone, to the agent its owner chooses: alta-plugin-0.1 §8): its skills through a generated part `main-agent`
(`agent.create` with `main: true`, RFC 0032), its servers as above. The servers of a plugin with `"share": "space"` are given to no agent there: each agent of the space
that uses them names them (`space.uses`, §4). A module whose part is `workflow.install` installs
its skills itself, for the main agent, whatever agents it has: its plugins need not be named by one.

**What a server finds.** A server the runtime starts gets `PLUGIN_ROOT` (the plugin's folder in the installed version)
and `PLUGIN_DATA` (`~/.local/share/alta/plugins/<space>/<chart>/<name>/`, made before it starts, kept from one
version to the next, and moved to the archive when the chart is removed) in its environment, and in its arguments, variables and folder. For a server with
`"share": "space"`, `PLUGIN_DATA` is the space's: `~/.local/share/alta/plugins/<space>/.shared/<server>/`, moved to the
archive with the last instance that declares or uses it.

**What is refused.** A plugin that brings a program of its own is refused, unless the chart is Alta's own
(`chart.plugin-refused`, alta-plugin-0.1 §4); then the risk of the chart is `critical` (`risk.plugin-program`). What Alta
leaves out of a plugin is a warning (`chart.plugin-left`).

## 11. Parts

A part is one unit of work. Every part has the same three modes; this is the contract the engine's eight parts already
have (`engine/STEPS.md`), now for every chart.

| Mode | Does | Writes |
|---|---|---|
| `plan` | reads the live state, returns the plan card: what apply would do, what it writes, how it is undone | nothing |
| `apply` | does it, after the owner's yes on that card | yes |
| `check` | runs the part's proofs; a difference after a successful apply is drift | nothing |

```
parts: [ {
  id: ^[a-z][a-z0-9-]{0,31}$
  title?: Text
  do: <executor id>                     closed list, core/runs/executors.ts
  args?: { <name>: literal | "$<value>" }
  requires?: [ "<part id>" | "signin:<id>" | "need:<id>" ]
  when?: When
  host?: HostCond                       "local" | "hosted" | "hosted-free" | "hosted-paid": where it exists
  resources?: Resources
  downloads?: string[]                  1 to 16 files under ~/ it downloads, there once the download is whole
  undo?: "auto" | "command" | "archive" | "none"
  repair?: "ask"                        what this part installed is asked, unless the owner gave a standing grant; absent: the machine's policy
  proof: Check[]                        what `check` reads; role installed
} ]
```

Rules:

- `do` is in the closed list (`chart.part-executor`) and runs on the systems of `support.platforms`
  (`chart.part-os`): on none of them, an error; on some only, a warning, and the part is left out on the others (its
  step is not generated there). On a hosted machine the executor must be hosted if `support.hosted` is `ok`, unless the
  part says `"host": "local"`.
- A part's step is titled by its `title`, else from what its executor does ("Create the agent director"). A part
  `automation.enable` or `automation.disable` without a `title` names the automation by the `title` the chart declares
  for it (`automations[]`, found by the part's `args.key`): "Turn on: Weekly report" / « Activer : Rapport de la
  semaine », its key only when the chart declares none. A todo of the machine's document and an item of the queue of
  decisions carry the same words ([alta-system-1](alta-system-1) §6, [alta-decisions-0.1](alta-decisions-0.1)).
- `host` is the type of a step's and a choice's `host` (`HostCond` of [platform](platform)): the part exists only on
  those hosts. It is a host condition, and a host the chart supports: a part `"host": "hosted"` on a chart that does
  not run hosted exists nowhere (`chart.part-host`). The part `base` of `alta-os` (the base programs of the Mac) is
  `"host": "local"`: a hosted machine's image already has them.
- `args` pass `paramProblems` for that executor. A secret argument is never written (`chart.part-secret`).
- `requires` names parts, sign-ins and needs of this chart; the graph has no cycle (`chart.part-cycle`). A requirement on a
  sign-in or a part whose `when` does not hold, or a part that does not exist on this host (`host`, or an executor
  that does not run on this system), is satisfied. `"need:<id>"` waits for the need's connection: the last
  sign-in its provider generates, or nothing when the provider needs none.
- A part whose executor writes has at least one proof (`chart.part-proof`). The run alone never proves it.
- A part that depends on a need (its `args` or `requires` name it) and whose result depends on the provider says so in
  a proof that names the need: `{ "type": "model", "mind": "need:mind" }` (section 4a, "References"). Its step is
  proven by its first proof and by each proof that names a need: the engine builds `all { of: [ … ] }` when that makes
  more than one (section 12; an `all` among them gives its own checks, so the list is never nested). A new provider
  then reopens the step even when its first proof (the engine's marker of an earlier apply) still holds. A proof
  `automations` joins them too: what an update waits for is agreed to in the part's step, which is to do again until then
  (section 13, `UpdateAsks`). Such a failure (`outdated`) is no drift of the part, and no automatic drive runs that step: it
  waits for the owner. The step of a
  part `agent.create` is also proven by `skill { name, agent }` for each skill its agent's entry lists (section 9),
  unless the part's proofs already check it (`agentSkillChecks`, [`core/charts/plan.ts`](/reference/advanced/core-api/charts-plan)): an agent created without one
  of its skills is not done.
- **A part is applied with inputs; when they change, it is no longer up to date.** A part proven by `part { id }` (the
  engine's marker) lists in that proof the needs it is applied with: `"inputs": { "<argument>": "need:<id>" }`, one
  entry per argument of its `args` whose value is `"need:<id>"`, under that argument's name and with the same value
  (`{ "args": { "part": "agents", "channel": "need:channel" }, "proof": [{ "type": "part", "id": "agents", "inputs":
  { "channel": "need:channel" } }] }`). The engine keeps in the marker what the part was applied with (its `model` and
  `channel`, engine/STEPS.md §4); the check passes only when each input matches the provider the need is bound to
  now, in the engine's words (`inbox` is `none`), and fails otherwise ("applied with channel none, now telegram"), so
  the part is to apply again. A marker that does not keep an input fails too. The list is written by the author and
  checked both ways: a need an argument passes and `inputs` does not list is `chart.part-inputs-missing`; an entry no
  argument passes is `chart.part-inputs-unused`; an entry under another name or with another value, or `inputs`
  outside a part's own proof, is `chart.part-inputs`.
- `undo` may not promise more than the executor's own `undo`. `archive` moves what the part created into
  `~/.local/share/archive/<date>/<chart id>/`; nothing is ever deleted (`chart.part-undo`).
- `repair` makes the part more careful than the machine's repair policy, never less: with `"ask"`, a repair of what
  this part installed waits for the owner's yes, unless the owner gave a standing grant for it, whatever the machine's
  policy (section 13). `"ask"` is the
  only value: there is no `"off"`, since a broken object that is never repaired and offers nothing to do would be a
  silent state (`chart.part-repair`).
- Order: `requires` first, then the order of the list. One apply at a time on a machine (the engine's lock): a second
  one answers `busy`.

### Jobs

An executor whose work goes on after its run has answered declares `job: true` in the executor table (with
`progress: true` and its `phases`). The contract:

- The run's result names the job by a random id. Never a path, a pid or an argument.
- States: `running`, `done`, `failed`, `unknown`.
- The state is kept on disk in `~/.local/state/alta/jobs/<id>.json`: `{ id, executor, chart?, part?, state,
  startedAt, endedAt?, error? }`. Never an argument, never a value.
- A job the server finds still `running` after a restart, with no process to follow, becomes `unknown`: the part
  shows `Unknown` and its proof decides. It is never reported as done.
- A late failure sets the part to `Failed` with the program's last FAIL line. A part is green only by its proof.

## 12. Proofs

```
proofs: {
  installed?: Check[]
  ready: Check[]
  alive?: [ { id, title?: Text, check: Check, every?: Duration, grace?: number, when?: When, repair?: [ "<repair id>" ], part?: "<part id>" } ]
}
```

| Role | Question | When it is read | What a failure means |
|---|---|---|---|
| `installed` | are the files and programs there? | after each apply, and by `check` | the install is not finished |
| `ready` | does it work once, end to end? | at the end of the install | the install is not finished |
| `alive` | does it still work? | by the guard loop, on a period | after `grace` failures in a row: `Drifted` |

Rules:

- Every check is a check of the closed list ([`server/checks/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/index.mjs)), read only, and returns no secret, e-mail,
  account or model name.
- `{ "type": "all", "of": [ Check, … ] }` holds when each check of the list holds: 1 to 16 checks, each a proof of its
  own (its `"need:<id>"` arguments, its kind), and none of them `all` (`check.all`). It fails with the first check that
  fails, named `of[<i>] <type>`, with that check's reason and message; it is unverifiable when none fails but one
  cannot be read. A check that names a need with no provider leaves the list (none left: the proof does not apply).
  What the engine builds for the step of a part (section 11) is an `all` a chart could have written.
- `ready` is required and not empty for the kinds `agent`, `team`, `module` (`chart.proof-ready`).
- `every` is a `Duration` (`"5m"`, `"1h"`, `"26h"`): at least `5m`, default `15m`. `grace` defaults to 2
  (`chart.alive-every`).
- An `alive` check costs nothing: no model call, no network beyond `127.0.0.1` and the tools' own status commands
  (`chart.alive-cost`; the check table marks each type `cheap`).
- A proof may name the repairs that can be tried for it (section 13). A proof without one asks the owner.
- `when` on an `alive` proof that names a value (`{ "value": "agent", "is": ["openclaw"] }`): the guard reads the proof
  only while the release holds one of these answers.
- `when` on an `alive` proof that names a need (`{ "need": "mind", "is": ["local"] }`): the proof is read only
  while the release binds that need to a provider it lists (to any provider, without `is`). Otherwise the guard does not
  read it, runs none of its repairs, and the machine's document does not show it. Two `alive` proofs left with the same
  check and the same repairs are read once (the first), so one failure never runs a repair twice in a round.
- `title` says what an `alive` proof proves, in words ("Telegram answers"). Without it, an interface shows the
  standard sentence of its check type. When written, it is a Text in English and French (`chart.texts`).
- `part` names the part of this chart the `alive` proof watches (the generated part `main` included): its `repair`
  applies to the proof's repairs (section 13), and a failure the guard cannot repair offers that part's step. It must be a part of
  the chart (`chart.alive-part`). Without it the machine's policy applies. An `alive` proof with a `repair` list, no
  `part`, and that is not a need's proof has no step to offer when it fails: a warning (`chart.alive-part`).
- `{ "type": "need", "id": "<need id>" }` (optional `chart`: a need of another chart) is the proof of the provider
  bound to that need (section 4a): `signin { tool: claude }` for Claude, `channel { id: telegram, state: paired }` for
  Telegram, `model { mind: local }` for a local model; a provider with no proof (`inbox`) meets it. A chart need not
  write an `alive` proof for its providers: `alta-os` carries them once per machine.

## 13. Repairs and standing grants

A chart may say how some failures can be fixed. Under the machine's policy `auto` (the default) the guard repairs by
itself, then reports, what is of the class `safe`; everything else is asked. Under `ask` every repair is asked, except
one the owner allowed in advance (a standing grant). The installer turns the machine switch on (below).

```
repairs: [ {
  id: ^[a-z][a-z0-9-]{0,31}$
  kind: <repair kind>                   closed list below
  args?: { … }                          literals only; no value reference
  title?: Text
  suggest?: boolean                     the author suggests allowing it; the box stays unticked
} ]
```

The repairs of a need's provider (signing in again to Claude, reconnecting Telegram) are not written in a chart: they
come from the provider's row (section 4a) and are carried once per machine by the chart `alta-os`, on its `alive` proofs
`need-<provider>`. Like every `signin.again` and `channel.pair`, they are always asked.

### Repair kinds (closed, in code: `REPAIR_KINDS` in [`core/charts/repairs.ts`](/reference/advanced/core-api/charts-repairs))

| Kind | Does | Executor | Class | May be granted |
|---|---|---|---|---|
| `service.restart` | restarts a service this chart owns (launchd kickstart, `systemctl --user restart`); on a Mac, one launchd no longer holds is loaded again from its own file, never one its owner paused (RFC 0074) | `service.restart { id }` | `safe` | yes |
| `model.pull` | downloads again a local model this chart declared, when it is missing or damaged | `model.pull { model }` | `safe` | yes; needs the free disk of the chart's `resources` |
| `signin.refresh` | asks the tool to renew its session with what it already holds; no secret typed, same account, same scopes | `signin.refresh { tool }` | `person` (until verified on a machine) | not yet: always asked |
| `runtime.recover` | the runtime's own dead-lock recovery (for OpenClaw: the Gateway's, `pulse.py gateway-recover`, with all its checks) | `runtime.recover`, through the adapter | `safe` | yes; a runtime chart, or the system chart |
| `instructions.restore` | puts the engine's rules back in the main agent's instructions file (RFC 0046): a block of the engine's templates that is missing or differs is written again between its markers, the file is made from the runtime's own template when absent; the previous text is copied first; text outside the markers, an older hand-written section and broken markers are left to a person | `instructions.restore` (`alta-instructions repair`) | `safe` | yes; the system chart only |
| `runtime.link` | puts in the runtime the engine's own piece that tells what happens there and holds the owner's cap between agents (RFC 0048, alta-runtime-0.1 §3.7), or replaces an older version of it; nothing else of the runtime changes and it keeps running | `runtime.link`, through the adapter | `safe` | yes; the system chart only |
| `runtime.rollback` | puts the runtime back to the last version that worked, when it stopped answering after a new one (RFC 0050, alta-runtime-0.1 §3.9): data that version cannot read is replaced by the copy made while it worked, and kept aside; nothing is done when no such version is known, when the present one worked for more than a day, or during an update. While there is nothing to go back to, the guard passes over it | `runtime.rollback`, through the adapter | `safe` | yes; the system chart or a runtime chart only |
| `runtime.settings` | the runtime can no longer read its own settings (a file cut by a full disk or a power loss, an edit that broke it): the last ones it started with take their place, the broken file is kept aside, and it starts again (RFC 0074, alta-runtime-0.1 §3.9). Nothing is done while the settings are read, or when no earlier ones it accepts are known: the guard then passes over it | `runtime.settings`, through the adapter | `safe` | yes; the system chart or a runtime chart only |
| `disk.clean` | the disk is almost full: the engine's nightly cleanup runs now (RFC 0074). It removes only what programs make again (temporary files, package caches, build products, logs older than 30 days), under the engine's own veto; what is uncertain stays a proposal. The guard passes over it when the cleanup is not installed | `disk.clean` | `safe` | yes; the system chart only |
| `automations.follow` | after an update of Alta, its own automations take the text and the hours of the new version (RFC 0078). Only those that still have what Alta last wrote in them: one changed by hand stays as it is, one that is off stays off, but for those the engine paused because the AI of the machine was too slow, on again once the AI is another one. One whose agent would need a command it is not allowed waits for the owner, text and command together | `automations.follow` | `safe` | yes; the system chart only |
| `automation.rerun` | runs once an automation of this chart that missed its time | `automation.run { key }` | `money` | **never**: always asked |
| `channel.reconnect` | starts a channel again when it gave up after an outage of the network, with the account already there; no new device, no new sender (RFC 0076, alta-runtime-0.1 §3.9). Nothing is done while the channel runs or its service cannot be reached, nor for one that somebody stopped, that is signed out or whose place another session took: the guard then passes over it | `channel.reconnect { channel }`, through the adapter | `safe` | yes |
| `part.reapply` | applies one part again: when its check says drift, or as the guard's sync repair of an object it creates | the part's executor | `person`; `safe` only as the sync repair of a missing object (below) | **never**: always a plan card |
| `signin.again` | signs in again (a code or a key must be typed) | the sign-in's executor | `person` | **never** |
| `channel.pair` | pairs a new device or approves a new sender | `channel.pair-approve` | `person` | **never** |

### Classes and the policy (`auto | ask`)

Each repair kind has a **class**, closed and in code (`class` on `REPAIR_KINDS`); a chart cannot change one:

| Class | What | Runs by itself under `auto` |
|---|---|---|
| `safe` | puts back something the chart owns, with nothing typed, nothing paid, nothing removed but what programs make again (`disk.clean`); doing it twice is doing it once | yes |
| `person` | a person must type, choose or look: a code, a key, a pairing, or a change the owner may have made on purpose | never: asked, `needs: "person"` |
| `money` | may cost money or model calls | never: asked, `needs: "money"` |
| `data` | removes, archives or writes over the owner's data (no kind of the list has it yet) | never: asked, `needs: "data"` |

The machine has one **policy**: `auto` (the default) or `ask`, written `repair = "auto" | "ask"` in
`~/.config/alta/system.toml`. The owner sees it with `alta repairs policy` and sets it with
`alta repairs policy auto|ask` (`POST /api/repairs/policy`): the server writes that one line, the other keys, the
comments and the tables of the file unchanged, mode 600. Under `auto` a `safe` repair runs without a grant,
and a grant adds nothing to it and cannot allow another class. Under `ask` only a repair the owner granted runs, as
below: `alta repairs grant` and `revoke` are the owner's overrides of `ask`, one repair of one chart at a time. Only a
`safe` kind may be granted. `alta repairs list` shows, per repair, its class and the policy that applies to it. The rule `repair.class` (`executorTableProblems`, on the tables in code)
refuses a kind without a class, a `safe` kind whose executor is not marked `repair: "auto"` (or is a part's or a
sign-in's), takes a secret, pays or widens (`pay`, `forge`) or removes (`undo: "archive"`), and a granted kind that is
not `safe`. The list below holds under `auto` too.

What can never run under a grant, whatever a chart says (`executorTableProblems` enforces it on the executor's
`repair: "auto"` flag):

- anything that needs a secret typed, a code, a password or `sudo`;
- anything that widens: a new capability, tool, exec entry, channel, scope, device or sender;
- anything that removes, archives or disables;
- anything that pays (`pay`) or sends the owner's data somewhere new;
- installing, updating or downgrading a chart, or changing a value;
- touching a service, an automation or a model another chart owns.

**The sync repair** (`reapplyClass`, `decideReapply` in [`core/charts/repairs.ts`](/reference/advanced/core-api/charts-repairs); RFC 0004 lot 4e). When the
machine's document shows an object `out-of-sync` (alta.system/1), the guard may apply again the part that creates it
(`part.reapply`, through the part's own executor, actor `guard`). Its class depends on the difference:

- `ObjectMissing` (wanted, not seen), when the part's executor is marked `repair: "auto"` (today `skill.install` and
  `automation.enable`) and the part spends nothing (not an automation with `spends: "model"`, which is `money`):
  `safe`. Under `auto`, with the machine switch on, not paused and under the circuit breaker, the guard puts it back
  **once** in 24 h and writes a `ran` (or `failed`) line with `kind: "part.reapply"`, `repair: "reapply-<part id>"`,
  `part` and `object`. Still missing after that run, it is asked: one `asked` line (`reason: "tried"`) and a todo.
  While the guard will put it back, the object has no todo.
- `ObjectMissing` of any other part (an agent: `agent.create` archives on undo), `ObjectModified` (a change the owner
  may have made on purpose) and `PartDrift`: `person`, never put back by itself, always a todo.

A part that says `"repair": "ask"`, or the machine's policy `ask`, makes the sync repair of what it created asked too.
A grant never applies to it.

A part may say `"repair": "ask"` (section 11): the repairs of an `alive` proof whose `part` is that part are under
`ask`, whatever the machine's repair policy: asked, unless the owner gave a standing grant. A part can make the policy
more careful, never less.

Chart rules: `repair.kind` (unknown kind), `repair.target` (the service, model, automation, tool or channel is not
declared by this chart), `repair.owner` (restart of a service the chart only `uses`), `repair.args` (a value
reference or a secret), `repair.proof` (an `alive` proof names an unknown repair).

### Grants (`alta.grants/0.1`)

The standing yes. One grant allows **one repair id of one chart**.

File: `~/.config/alta/grants.json`, mode 600, written only by the server after the owner's click, atomically.

```json
{
  "schema": "alta.grants/0.1",
  "paused": false,
  "grants": [
    {
      "id": "g_4k2p9x",
      "chart": "alta-os",
      "repair": "restart-ollama",
      "kind": "service.restart",
      "digest": "sha256 of the repair declaration and of its target's declaration",
      "grantedAt": "2026-12-06T09:12:00Z",
      "expiresAt": null
    }
  ]
}
```

A grant never expires: `expiresAt` is always `null` (any other value fails the file's check). A file that fails its
check (`checkGrants`) is never used: every repair is asked, under either policy, and the server refuses to write over it (409) until the
owner repairs or removes it.

Rules of the grant:

- **Explicit.** Each grant is one unticked box the owner ticks, on the consent screen at install ("Repairs I allow":
  `POST /api/charts/template` lists `repairs`, `POST /api/charts/install` takes `grants: [<repair id>]`), or later
  with `alta repairs grant`. A grant is the owner's override of `ask`: under `auto` it adds nothing to the class
  `safe` and cannot allow another class. Every box is unticked, Alta's own charts included. A chart cannot tick it, `suggest` only
  adds the words "suggested by the author". There is no "allow all".
- **Scoped.** Chart id, `space` (the space of the instance, [alta-spaces-0.1](alta-spaces-0.1); absent for a chart
  of the machine scope: a grant allows one repair of one instance), `project` for a project instance, repair id, kind and the `digest` of the declaration. A new chart version whose declaration of
  that repair or of its target changed makes the grant void: the box is unticked again and the owner is told.
- **Visible.** Every grant is listed by `alta repairs list` (and `GET /api/repairs`) with the date it was given, and
  the Guardian reports them (`guardian-act repairs`). No renderer has a panel for them yet.
- **Revocable.** `alta repairs revoke <chart> <repair>`. `paused: true` stops every automatic repair at once
  (`alta repairs pause`, `alta repairs resume`).
- **Logged.** Every use and every refusal is one line of the Guardian's ledger
  (`~/.local/share/lifecycle/guardian/actions.jsonl`): `{ ts, ts_s, verb: "repair", marker, at, chart, repair, kind,
  proof, attempt, result, ms, grant?, object, class, policy, target }`, `result` one of `ran`, `failed`, `fixed`,
  `asked` (with a `reason`), `gave-up`, `paused`, `again` (below, "Trying again"), `told` (below, "Telling"). A `repair` value in `system.toml` that is neither `auto` nor `ask`,
  or a file that cannot be read, is read as `ask` and written once, again only when the problem changes:
  `{ marker: "WARN", result: "asked", reason: "policy", problem, policy: "ask", target? }`, with no chart. `grant` is on a run a grant allowed (under `ask`) only; `object` is
  the proof's object id in the machine's document ([alta-system-1](alta-system-1)) and `target` the machine's name,
  both once the machine has one; `class` is the repair's class (on an ask under `auto`, `needs`: the class that made it
  a request); `policy` is the policy that applied (the machine's, or `ask` for a proof whose part says so). An ask is
  written once per incident. No value, no argument beyond the declared ones, no output of the program.
- **Machine switch.** The server capability `repair` (`--allow-repair`) must be on. Without it the guard loop only
  reads, and every repair is asked. The job below passes it only when `~/.config/alta/system.toml` says
  `allow_repair = true` (the boolean; any other value is off). The installer writes it (RFC 0004, owner's decision
  D11), on the owner's machine and on a hosted machine alike: `alta-bootstrap` O4 adds `allow_repair = true` when the
  key is absent and never rewrites it, so `allow_repair = false`, written by the owner, turns every automatic repair
  off for good. `paused` (`alta repairs pause`) stops them at once without touching the file.
  `GET /api/repairs`, `alta repairs list` and `alta repairs policy` show this switch as the machine's, read from
  `system.toml` (`allowRepair`), never from the flags of the server that answers: a value that is not `true` or
  `false` is off, with its problem.
- A removed instance loses its grants. A grant never moves to another machine.

### What the owner agrees to at install

The consent step says, in one block per chart, what the chart repairs by itself and what is always asked (`repairPlan`
and `repairLines`, [`core/charts/repairs.ts`](/reference/advanced/core-api/charts-repairs)), under the machine's policy:

```
Fixed without asking, and reported:            Réparé sans demander, et signalé :
- Restart Ollama                               - Relancer Ollama
Always asked:                                  Toujours demandé :
- Run morning-brief again: it may cost money.  - Refaire tourner morning-brief : ça peut coûter de l'argent.
```

A repair runs by itself when the policy is `auto`, its class is `safe`, and one `alive` proof that names it is not
under a part that says `repair: "ask"`. Every other repair is asked, with why: a person must act (`person`), it may
cost money (`money`), it touches the owner's data (`data`), its part is always asked (`part`), no proof calls for it
(`no-proof`). A repair whose proofs are all read only for another answer (their `when` on a value) is not listed: the
owner of one runtime is not asked about the repairs of the other. Under `ask` the block has one heading: "Asked before it runs (this machine asks before every repair)".
A line is the repair's `title`, else a sentence from its kind and arguments. `POST /api/charts/template` gives the
policy as `repairPolicy` and, on each of `repairs`, `class`, `alone` and `asked`; `alta template` prints the block
under the policy `auto` (a chart read with no machine) and its `--json` gives `repairPolicy` and `repairs`.

### The decision (`decideRepair`, pure, [`core/charts/repairs.ts`](/reference/advanced/core-api/charts-repairs))

An **incident** opens when an `alive` proof has failed `grace` times in a row, and closes when it passes. A reading
`unverifiable` is neither: it counts no failure, opens or closes nothing and runs no repair (the proof's object is
`unknown`); a check answers it when what it reads cannot be told, as `embeddings` while Ollama does not answer.
A repair whose cause makes its own proof unreadable must therefore have a proof that fails for that cause: Ollama
stopped makes `need-ollama` (the proof of the embeddings provider's row) unverifiable, so `ollama-up` (`service { id: "ollama" }`, `when` the embeddings need is bound to `ollama`; `ollama-up-mind` the
same for a local mind) is the proof that fails and runs `restart-ollama`; a runtime that does not answer makes its agent, skill, channel and model proofs unverifiable, so
its `runtime { state: "alive" }` proof fails and runs `runtime.recover`. Alta's own Postgres that does not answer fails (`database { provider: postgres-own }`) and is restarted; the owner's own, which Alta does not run, stays `unverifiable`, and the system chart's `postgres-up`
(`database { answers: true }`, `when` the database need is bound to it) is the proof that fails: it has no repair, so the owner is told. After 24 hours of `unverifiable` readings in a row (the guard keeps
when the series began, `unreadableSince` in its state; a `pass` or a `fail` ends it), the proof's object stays `unknown`
with the reason `Unreadable` and since when, and still nothing is journaled, sent or repaired.

**What could not be read is read again soon.** A proof read `unverifiable` is due at every round, whatever its `every`, for
24 hours; then at its own period again. An outage of the network leaves the proofs of the channels and the accounts unread:
they are read within a round of its end (RFC 0076).

**The channels no chart is bound to** (RFC 0076). A channel the machine holds, by its sign-in as last read, and that no
installed chart is bound to (a WhatsApp linked for the main agent alone) has its proof in the system chart as installed:
`need-<id>`, the check of its first sign-in, every 15 minutes, with its repair `channel.reconnect`. Signed out, it is held
no more and its proof goes.

**An update due is no breakdown.** A check that fails with `reason: "outdated"` says that what is there works and waits for
the version Alta ships (`runtime { state: "linked" }` after a new version of Alta). Its incident opens at the first
reading, with no grace, is marked `outdated`, and is not counted as an incident of the proof: it neither feeds the
flapping nor is stopped by it. The switch, the pause, the policy, the circuit breaker, the daily cap, the settle time and
the three attempts hold as for any repair. The proof's object stays `healthy` until the guard stops on the update or asks
for it. Its lines of the journal (`ran`, `failed`, `fixed`) carry `reason: "outdated"`, and are told as an update. An update due that becomes a breakdown,
or the reverse, is a new incident.

An update due that no repair of its proof may bring, since it asks for more than the owner agreed to, is asked: its object
is `degraded` with the reason `UpdateAsks`, its line of the journal carries `outdated: true`, and its todo is the step of
the proof's part. `automations { state: "allowed" }` is one: a new version of an Alta agent needs one more command (RFC 0078).

```
decideRepair(incident, chart, grants, history, state, now) →
  | { do: "run", repair, class, grant? }   an allowed repair, due now (grant: under ask, the grant that allows it)
  | { do: "wait", until }                  backoff, settle time, or the machine is busy
  | { do: "ask", repairs, needs? }         nothing allowed, or nothing left to try (needs: the class, under auto)
  | { do: "give-up", reason }              attempts used up
```

`state.policy` is the machine's policy; for a proof whose `part` says `repair: "ask"` the policy is `ask`
(`proofPolicy`). A repair is **allowed** when the policy is `auto` and its class is `safe`, or when the policy is `ask`
and the owner granted it. Under `auto`, a list with no `safe` repair is asked with the reason
`not-safe` and `needs`, the class of its first repair.

| Rule | Value |
|---|---|
| Order | the proof's `repair` list, in order; each allowed repair is tried before the next |
| Settle | after a run, wait the kind's settle time (30 s; `instructions.restore` and `runtime.link`: 5 s; `runtime.rollback`: 60 s; `model.pull`: until its job ends), then read the proof again |
| Backoff | the three attempts of a repair: at once, 1 minute later, 5 minutes after that |
| Attempts | 3 per repair and per incident, then the next repair, then `give-up` |
| Later | after `give-up`, one more attempt of each repair 6 hours after its last one, as long as the incident is open (RFC 0088): the owner may be away, and what stood in the way may have gone. The other rules hold |
| Daily cap | 6 runs per repair id and per instance (its space and chart, RFC 0020) per 24 h; `runtime.settings` and `disk.clean`: 3; `runtime.rollback`: 2; `automation.rerun`: 1 |
| Flapping | 3 incidents of the same proof of one instance in 24 h: automatic repair of that proof stops until the owner looks; an update due (above) is not counted |
| Circuit breaker | 20 automatic runs on the machine in 24 h: `paused` is set, the owner is told |
| Grace | an incident opens after 2 failures in a row; an update due (above), at the first |
| Never while | an apply holds the engine's lock (`~/.local/state/alta/bootstrap/lock`), a job runs (`~/.local/state/alta/jobs`; one whose server process is gone runs no more), or `paused`: wait 60 s. A run the owner has open in an app is not seen by the separate guard process |
| Success | only the proof passing again; the run's own exit code proves nothing |
| Give up | `gave-up` in the ledger, reason `RepairGaveUp`; the owner is asked, once per incident; then one attempt every 6 hours (Later). The release's condition is not written yet: the ledger is the record |
| A stop | giving up, flapping, the circuit breaker or the pause: the proof's object in the machine's document is `degraded` with the reason `RepairGaveUp`, `RepairFlapping` or `RepairsPaused` (the guard's state keeps it on the incident as `stop`) until the proof passes or a repair runs again |

**Trying again.** The owner asks for a repair the guard stopped (given up, flapping, its daily cap) with
`alta repairs again <chart> <repair>`, or on the pages of System, which show every proof whose repair stopped. It is
`POST /api/repairs/again { chart, repair, space? }`: one line of the journal, `{ marker: "DONE", result: "again", chart,
repair, space? }`. From the next round, for the proofs that name this repair, the incidents and the runs before that line
count no more, and the open incident starts its attempts over. The switch, the pause and the policy still hold.

A repair that ended well through a runtime or a channel makes every connection's reading old: the document of the same
round shows them as they are after it (alta-system-1 §3b).

### Who does what

| Role | What | Where |
|---|---|---|
| The guard loop | reads the `alive` proofs (each every 15 minutes unless it says `every`) and the machine's policy (`repair = "auto" \| "ask"` in `~/.config/alta/system.toml`, `auto` when absent; a value that is neither is read as `ask`), decides with `decideRepair`, runs an allowed repair's executor with the actor `guard`, writes the ledger and the machine's document. Deterministic, no model, works when the Gateway is down. Its state: `~/.local/state/alta/guard/state.json` (`proofs`, `incidents`, and `objects`: per object id of the document, `{ sync?, health, reason?, since }`, so that `since` is when a status changed). In a round a program is asked the same question once, again after a repair and after an answer that failed; the document is written from the runtime as it is at the end. The round's last line in the log says when it began, how long it took and its longest readings. A round waits for the jobs it started, and is stopped after four hours | [`server/charts/guard.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/charts/guard.mjs); `node server/server.mjs --guard-once` (one round, one line per proof, then exit), run every 5 minutes by `alta-guard` from the job `ai.altasystem.guard` (launchd, or a `systemd --user` timer) that the `map` part installs. `alta-guard` finds the server in `system.toml` `server_dir`, which the server writes at its start (the folder it runs from; when absent, or when the folder named holds no [`server/server.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/server.mjs) any more; `ensureServerDir`, [`server/lib/target.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/target.mjs)) and a fresh start keeps, with `target`; without it the round is skipped (one SKIP line in `~/.local/share/lifecycle/guard.log`) |
| The Guardian (core agent) | tells the owner what was repaired, asks for what is not granted, warns about flapping, may suggest a grant. It reads with `guardian-act repairs --json` (the last 24 h of the ledger and the grants). It cannot give a grant, change one, or run a repair. | `agents/guardian/` |
| The Operator (core agent) | does the repairs the owner agreed to one by one (its runbooks) | `agents/operator/` |
| The Reviewer (core agent) | reads the ledger every day, as it already does | `agents/reviewer/` |
| The owner | sets the machine's policy; gives, sees and takes back every grant | `alta repairs`, or a renderer |

### Routes

All behind the server's token and exact Host and Origin checks. None needs a capability: a grant does nothing until
`--allow-repair` is on. A demo (`--demo`) answers 403 `{ error: "turned off", demo: true }` to all of them: the grants,
the policy and the journal are the real machine's.

| Route | Does |
|---|---|
| `GET /api/repairs` | `{ allowRepair: { value, problem? }, paused, broken?, policy: { value, problem? }, charts: [{ chart, repairs: [{ repair, kind, class, policy, title, suggested, grantable, granted, void?, grantedAt? }] }], ledger, inbox }` (`inbox`: below, "Telling"); `policy`: the machine's repair policy (`system.toml` `repair`), with `problem` when it could not be read and is read as `ask`; `allowRepair`: the machine switch (`system.toml` `allow_repair`, `true` only), with `problem` when it is not a boolean; a repair's `class` is its kind's, its `policy` the one that applies to it (`ask` when an `alive` proof that lists it names a part that says `repair: "ask"`, else the machine's) |
| `POST /api/repairs/policy` `{ value: "auto" \| "ask" }` | sets the machine's repair policy: `repair` in `system.toml`, nothing else of the file changed; answers `{ ok, policy: { value, problem? }, allowRepair }`. 400 for another value, 409 for a file that cannot be read (left as is) |
| `POST /api/repairs/grant` `{ chart, repair }` | one grant, answered with `allowRepair`; 404 for a chart not installed or a repair it does not declare, 409 for a kind that cannot be granted or a file that fails its check |
| `POST /api/repairs/revoke` `{ chart, repair }` | takes it back |
| `POST /api/repairs/pause`, `POST /api/repairs/resume` | sets `paused` |
| `POST /api/repairs/seen` `{}` | the owner saw the inbox: one `told` line, `where: "inbox"`, up to its newest line |

### Telling (RFC 0004 §5h)

Nothing is repaired silently. One record, the journal line; the same facts everywhere ([`server/charts/tell.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/charts/tell.mjs)):

| Where | What | When |
|---|---|---|
| The local inbox (`GET /api/repairs` `inbox`) | `[{ at, kind: "repair" \| "todo" \| "stop", chart, proof?, object?, result, text: { en, fr }, new }]`, newest first: one line per repair that ran and its outcome, per todo that opens, per stop, in words, written from the journal with no model. `new` until a `told` line covers it | every round |
| The owner's alert channel (`~/.config/alta/alert.json`: Telegram or ntfy, through the engine's sender `pulse.py tell`, direct HTTPS, the text on standard input), independent of the runtime; written by the chart `alta-os` from its need `alert` (below); with no alert channel, the message exists only in the apps' local inbox and the journal | **at once**: a todo opens (an `asked` line the guard cannot answer by itself: `not-safe`, `not-granted`, `nothing-declared`, `switch-off`, `daily-cap`; or a `todo` line), the guard gives up, a proof flaps, or the circuit breaker pauses; once per incident and per kind, never twice; a message that cannot leave is tried again each round for 24 h. **Once a day**, the first round from 08:00 in the owner's time zone: one summary of the repairs that succeeded (`fixed`) since the last one; nothing when there were none. The owner's own pause is not sent | at once, or daily |
| The document | `lastRepair` of each object: its last journal line that names a repair | every round |

The messages address nobody, in the owner's language when the server knows it (the answers file's `language`, else
the app's), in words: the chart's and the proof's titles, the repair's title or the words of its kind. The alert
channel is independent of the runtime because an alert must not depend on what it watches: the guard works when the
Gateway is down, so its message never passes through the runtime. With no alert channel configured, nothing leaves the
machine: the message exists only in the apps' local inbox and the journal, and the machine's document says so (`alert:
{ "status": "none" }`, [alta-system-1](alta-system-1) §1).

**The alert channel is a need.** The chart `alta-os` declares a second channel need, `alert` (`"kind": "channel"`,
`"features": ["push"]`, `"optional": true`): a channel that can write first, which only a provider with an `alert`
word can be (`telegram`). By the rules of section 4a it is bound with no question to the owner's Telegram when it is
connected, or when the same install connects it for the need `channel`; when the owner has no external channel (only
the local inbox, `inbox`), it is left out, and nothing leaves the machine. Its part `alert` (executor
`alert.connect { provider: "need:alert" }`, `when: { "need": "alert" }`: whenever the need is bound, after the part
`agents`) writes the file from the binding. The chart names no provider: the executor holds the alert forms in code
(one per provider of `ALERT_PROVIDERS`), and for a provider with no alert form its card says so (`unsupported`) and the
part is `Unsupported` (section 14), not a failure. For Telegram, mode 600:

```json
{ "channel": "telegram-bot",
  "telegram-bot": { "chat_id": "<the owner's Telegram group>", "token_source": "keychain:ai.altasystem.telegram-bot/default" } }
```

The destination is the General topic of the group the runtime keeps for the channel (`channel.topics`), else the group
of the answers (`telegram_group` in `system.toml`), else the owner's own conversation with the bot, once paired.
The bot token is never in the file: `token_source` names the item where Alta keeps it (the login keychain on macOS, the
Secret Service on Linux; written when the owner gave the token), resolved by `pulse.py` at send time only. With none
of them, or without the item, the part's card is blocked and says which. Its proof is `{ "type": "alert" }` (the file is there,
mode 600, usable by the sender, holds no token; with `provider`, a check also names the provider); the provider's own alive proof
(`need-telegram`) is already carried once per machine. A file the owner wrote by hand (ntfy) is replaced only after the
part's card says so, and its undo puts it back. Each message that left is one line `{ marker: "TOLD", result: "told", where,
about: "todo" | "stop" | "summary" | "seen", upTo, count?, chart?, proof?, object?, target? }`: `where` the channel
(`telegram-bot`, `ntfy`, or `inbox` when the owner saw the inbox), `upTo` the `at` of the newest line it covers,
`count` the repairs a summary told. Never the text. The state of telling is `~/.local/state/alta/guard/tell.json`
(mode 600).

## 14. Conditions

One vocabulary for a part, a sign-in, a proof and a release.

```
Condition { state, reason?: Reason, since: ISO date, detail?: string }
```

| State | Meaning | Shown as |
|---|---|---|
| `Unknown` | not read yet, or a job lost at restart | grey |
| `Unsupported` | this machine is not listed, or too small | greyed with the reason |
| `Blocked` | something else must come first | locked, names what |
| `NeedsInput` | a value, a sign-in or an answer is missing | asks |
| `Planned` | a plan exists and waits for the owner's yes | plan card |
| `Running` | an apply or a job runs | progress line, never a failure sentence |
| `Ready` | its proofs pass | green |
| `Drifted` | it was `Ready` and a proof fails now | amber, what to repair |
| `Repairing` | a granted repair runs or waits for its proof | amber, "fixing" |
| `Failed` | the last apply or job failed | red, the FAIL line |

Reasons (closed, each with English and French words in [`content/copy`](https://github.com/altasystem-ai/alta/tree/main/content/copy), rule `condition.reason`): `OsNotListed`,
`ArchNotListed`, `HostedNo`, `NeedsMissing`, `ResourcesShort`, `RequiresMissing`, `PartFirst`, `SigninFirst`,
`CapabilityOff`, `ServiceOwned`, `ValueMissing`, `SigninMissing`, `AnswerMissing`, `Busy`, `JobLost`, `ProofFails`,
`RepairGaveUp`, `RepairFlapping`, `RepairsPaused`, `UpdateAsks`
(an update due waits for the owner's agreement, section 13), `ApplyFailed`, `JobFailed`, `EngineSilent`, `Draft`, `Soon`, `NotAlone`
(a `package` chart with no part of its own: it is installed with the modules that name it), `NotOffered` (a pulled
chart that is listed and never installed, section 16), `NeedUnmet`
(`Blocked`: no provider fits a need of the chart on this machine or with the owner's preset; the reason sentence of
`bind` says which), `RuntimeMissing` (`Blocked`: no runtime of the registry fits, or the bound one is not installed),
`RuntimeLacks` (`Blocked`: the runtime lacks a capability a required part needs, or cannot refuse a tool),
`RuntimeDegraded` (the release is installed without an optional part the runtime cannot carry; its state stays the one
of its proofs), `Unreadable` (`Unknown`: an `alive` proof has read `unverifiable` at every reading for 24 hours;
section 13, "The decision"), `RoleMissing` (`Blocked`: a role the chart requires is held by no other instance of its
space, section 3b), `RoleTaken` (a role the chart would take is held by another instance of its space), `ConnectionMissing`
(`Blocked`: a shared server of `space.uses` that no instance of the space declares).

Mapping (`toCondition`, [`core/charts/conditions.ts`](/reference/advanced/core-api/charts-conditions)):

| Source | Value | Condition |
|---|---|---|
| `alta.step/1` status | `ok` (check) | `Ready` |
| | `ok` (apply) | `Unknown` until the proof is read |
| | `diff` | `Planned` |
| | `drift` | `Drifted` / `ProofFails` |
| | `need` | `NeedsInput` / `AnswerMissing` |
| | `blocked` | `Blocked` / `PartFirst` |
| | `unsupported` | `Unsupported` |
| | `fail` | `Failed` / `ApplyFailed` |
| | `busy` | `Blocked` / `Busy` |
| | `engine`, `usage` | `Failed` / `EngineSilent` |
| run state | planned / running / done / failed | `Planned` / `Running` / `Unknown` / `Failed` |
| job state | `running` / `done` / `failed` / `unknown` | `Running` / `Unknown` / `Failed` (`JobFailed`) / `Unknown` (`JobLost`) |
| check result | `pass` / `fail` / `unverifiable` | `Ready` / `Drifted` or the previous state / `Unknown` |

The release's condition is the worst of its parts and proofs, in the order `Failed`, `Drifted`, `Repairing`,
`Blocked`, `NeedsInput`, `Planned`, `Running`, `Unknown`, `Ready`. The release record is
`~/.local/state/alta/charts/<id>/release.json` for a chart of the machine scope, and
`~/.local/state/alta/spaces/<space>/charts/<id>/release.json` for an instance of a chart of space scope (section 3b,
[alta-spaces-0.1](alta-spaces-0.1) §7): `{ chart, space, version, revision, digest, values, valuesDigest, installedAt,
conditions, reason, replaced?, from?, repo?, kept, pinned?, pinReason?, bindings?, talk?, render, runtime?, labels?, updating?, retiring?, undone?, paused?, left? }`, mode 600, never a secret.
`repo` is the repository its files were pulled from (absent for a carried chart and a folder of the owner's): its
updates are read from that one only (section 16).
`space` is the instance's scope: a space id, or `machine`. `talk` maps each channel need that goes to a channel group
of the space to that group's id (`{ "messages": "main" }`, alta-spaces-0.1 §3): written at the consent, kept by an
upgrade; the need's connection steps then run for that group (§15).
`render` holds what the render marks of its agents' files become (section 9, "Render marks"). `bindings`
maps each need to the provider bound (`{ "mind": "claude" }`); the providers of every record are the machine's connected
providers. `runtime` is `{ id, version, adapter, target }` (alta-runtime §9). `labels` maps each object the revision kept from an
earlier one without writing it again (`"agent/<id>"`, `"automation/<key>"`, `"skill/<id>"`) to the revision its owner
label still carries (alta-runtime §3.2): an upgrade or a rollback carries every object the revision before wanted,
except an agent whose files it writes again; a provider change carries them all. The sync of the machine's document
takes that label as the release's own: an upgrade that changes nothing in an agent leaves it synced at the new
revision. `retiring` lists the parts of earlier revisions this one has to take away (`{ id, revision }`, the last
revision that had the part): a step `retire-<id>` that ends well is noted in `undone`, and the next revision, whatever
its reason, carries those that are not. `paused`
lists the automations of the chart (their `key`) that were turned off: by the owner in the app, or by any other means since their
part turned them on. They stay off: a new revision keeps the list and writes their text and their schedule, their part turns nothing on, and an
`automation` check that asks for `enabled` or `ranWithinHours` passes while they are off. Turned on again, an automation leaves the list. It is the current
revision; `revision` starts at 1 and grows with each upgrade, rollback or provider change; the previous record goes to
the archive.

**`conditions`: one per part.** The release record's `conditions` holds the condition of each part of the current
revision, keyed by the id of the part's step in the chart's install plan (section 15): `part-<part id>`,
`part-bind-need-<need>` and `part-main` included. The value is a `Condition`: `{ state, reason?, since,
detail? }`, `detail` only when its run failed (why, as the run said it: one line, scrubbed of its secrets), `state` from the ten above, `since` the last change of state or reason. A new revision starts with `{}`.

The run engine writes it as the part's step runs (the step's plan, then the owner's yes), through the
release-record writer (atomic, mode 600), for the revision the run was planned for; the guard writes it too for a part
left `Failed` or `Unknown`, by its proof read at each round ([alta-system-1](alta-system-1)), so that a part applied again by any route
becomes `Ready` once its proof passes. After a request that writes a revision (a value or a provider changed), the server
reads the proofs of its parts at once, and writes `Ready` for each part with no condition whose every check passes; the
rest waits for the guard's next round:

| When | Condition |
|---|---|
| the run starts | `Running` |
| the run failed or was cancelled | `Failed` / `ApplyFailed` |
| the run ended well and left a job going | `Running` until the job ends; a late failure: `Failed` / `JobFailed`; a job lost at a restart: `Unknown` / `JobLost` |
| the run ended well and opened a Terminal window (a sign-in a person finishes there) | `Running` while the window's program runs; a window never closed: `Unknown` |
| then the step's proof is read | `pass`: `Ready`; `fail`: `Failed` / `ProofFails`; `unverifiable`, or no proof: `Unknown` |

Running the step again after `Failed` starts over at `Running`. There is no key for a need, a value or a sign-in step,
and none for the release: what they are is read from the release (its `values` and `bindings`) and from the checks,
never stored twice. The release's condition stays computed: the worst of its parts' conditions and of what is still
asked. A part with no key has not run in this revision: its proof says what it is. The machine's document
(alta-system-1) reads these keys: a part that is not `Ready` is listed and gives its health to what it creates.

### Release history

Each revision also has its own record, `releases/<revision>.json` beside the release record (mode 600, never
rewritten once the release is `Ready`; before, a value step's answer or "change" rewrites the current revision, below): `{ chart, revision, version, digest, valuesDigest, values, bindings?, date, reason, auto?, from?, kept }`. `reason` is
`install`, `upgrade`, `rollback` (`from`: the revision gone back to) or `change` (a need bound to another provider
after `Ready`, below). `bindings` is the revision's own (need id → provider id), as in the release record; a record
written before it was kept has none. `valuesDigest` is the sha256 of the values as
canonical JSON (sorted keys). A release installed before the history existed is read from its `release.json` and the
archived records (migrated by reading, never rewritten). Uninstalling moves the history to the archive with the release;
a new install starts again at revision 1. `alta status --history <chart>` prints it.

`kept` is a copy of the chart folder the revision was installed from: `~/.local/share/alta/charts/.versions/<id>/<version>/`,
written at install and upgrade, checked against `digest`. A copy of the same version with other files goes to the
archive first. A rollback installs only from a kept copy whose digest still matches.

A new revision is refused, before anything is written, when:

| Refusal | When | What to do |
|---|---|---|
| `Pinned` | the release is pinned (`alta chart pin <chart> --reason …`): no upgrade and no rollback, even asked, with its reason | `alta chart unpin <chart>` |
| `Downgrade` | the chart's version is lower than the installed one, outside a rollback | `alta rollback <chart> [revision]` |
| `FilesEdited` | a text file an agent of the release got at install is not what was written (changed or missing in the agent's workspace, which the adapter names), compared with its kept copy and the release's render values | keep a copy of the changes, then `--replace-edited`: the edited files go to the archive, the new ones are written; what the agent wrote beside them stays |
| `PlanNotServed` | the server would not serve the install plan of the release to its clients step by step (a demo server serves no release), so no part of the new revision could run; refused the same way for a first install, a rollback and a removal: a record never says a revision the machine does not run | run it against the server of the machine's own state |

**Automatic updates.** A release that is not pinned updates itself, except to a version the owner went back from (`left`, below): when the catalog of the machine offers a newer
version of its chart, a server started with the `install` capability makes the upgrade, with the release's values and
bindings (those the new version still declares; a new value takes its default, a new need is bound as at an install),
a while after it starts and then every six hours, and after each update of the catalog the owner asks for. The server
reads the catalog's repositories before each round ([alta-index-0.1](alta-index-0.1) §9a). The history record says `"auto": true`. A version that widens what
the owner agreed to (`widenings`: a new capability, permission, agent, repair, sign-in, service or need) never updates in the
background: it waits for the owner's update and its consent screen. The catalog says so (`update: "asks"`), and the
owner's update goes through two routes: `POST /api/charts/update/plan { id, space? }`, read only, answers `{ chart,
space, title, from: { version, revision }, to: { version }, widens, asks, adds, refused? }` (`asks`: the words of the new
version's consent; `adds`: its lines the installed version's consent did not have; 409 `UpToDate` when the catalog has
nothing newer), and `POST /api/charts/update { id, space?, version, revision }`, capability `install`, records the new
revision with the release's values and bindings, as the automatic update would (409 `Stale` when the version offered or
the revision is no longer the plan's). The server then runs its install plan itself and answers `driving: true`: a page
closed right after the agreement leaves nothing halfway. Only when the new version requires a chart that is not on the
machine does it answer without `driving`: the client installs that chart, then asks for the rest (`POST
/api/charts/drive { id, space?, rewrite }`). The catalog says `driven: true` until the end, and a step left is a todo of
the document. The release says `updating: { rewrite }` until then: a server stopped meanwhile takes the update up again
after its next start. Until a chart is updated, the engine keeps the files of
the version installed, also when a new version of the app carries newer ones. A version that widens nothing asks nothing new,
so the steps of its install plan run with the owner's earlier yes: each step that has a `run`, needs no input and
whose proof fails, one after the other, until one does not succeed; that step then waits for the owner. A step whose
files the new version changes (an agent's, an automation's) runs again though its proof holds: the upgrade names it
(`rewrite`). Pinning a release turns its automatic updates off (a chart's
page has the switch, which pins with a reason or unpins).

**A version left stays left** (RFC 0090). A rollback writes in the release record the version it goes back from, `left`
(the highest one, after several rollbacks in a row). No automatic update installs `left` or a version below it: the
catalog says `update: "left"`. A version above `left` updates the release as any other, and the owner's own update
(`alta upgrade`, the page's button) installs `left` when they ask for it. Every new revision keeps `left` while its own
version is below it; it goes once that version, or a newer one, is installed.

**An install goes on without its page.** The owner's yes at the `consent` step (the Add button) covers the whole
install, and the install screen says the computer stays usable meanwhile. The client drives the steps while its page
is open; when that page goes away before the end of the install, it asks the server to carry on (`POST
/api/charts/drive { id, space? }`, capability `install`, answered 202 at once, 404 `NotInstalled` when the instance
has no release). The server then runs the steps left the same way as for an automatic update: each step that has a
`run`, needs no input and whose proof fails, one after the other, after the run going ends, until one does not
succeed; that step, and every step that asks for an input, waits for the owner as a card. A step still going when
the page left (its run, or the job the run left going, such as a download) is followed, never started a second time.

**Written at the consent.** A chart installed through a renderer of its plan (its generated steps, or an app's steps that render them) gets its release
record when the owner agrees at the `consent` step (`POST /api/charts/consent`), before any part runs: revision 1,
reason `install`, with the values `from` fills and the bindings answered with no question (rules 0, 3 and 4 of
`bind`). Its condition is then the worst of its parts and proofs: `NeedsInput` while a value or a need waits for its
step, then `Planned`, `Running`, `Ready`. Each value step and need step writes its answer into that revision
(`POST /api/charts/answer`); until the release is `Ready` (every ready proof passes), "change" rewrites it in place;
after, the answer it already has is accepted and changes nothing, and another one gets 409 `Ready`: a value changes with an upgrade (a new revision and a new plan),
a need's provider by the path below. Either way the need step keeps its "change". A part reads its `"$<id>"`
arguments and its `need:` words from the release. The install dialog (`POST /api/charts/install`) is itself the consent: it writes the record
with every value and binding given.

**Before the agreement.** An add screen asks its questions first and is agreed to once, on the list of what will be
installed. Until then the chart is *being added*, not installed: `POST /api/charts/consent { id, space?, adding: true }`
keeps the answers known so far in `adding.json`, next to where the release will be (`{ chart, version, folder, at,
values, bindings?, talk? }`), and `POST /api/charts/answer` writes each answer there. No release exists: the chart is
listed nowhere as installed, has no condition and no todo, and no proof `chart { id }` passes. Its plan is served from
the catalog with those answers, and the proofs of its consent, answers and required charts then carry `adding: true`,
set by the engine, which reads them. Closing the screen leaves nothing to resume; opening it again finds the answers
(one the chart offered now refuses is asked again). The agreement, the same request without `adding`, writes revision 1
with them and drops `adding.json`; so does agreeing to run a first part, whatever page asked. A chart of kind `system`
is never being added: its setup is agreed to as it opens.

**A provider changed after `Ready`.** Changing the provider of a need of a `Ready` release (a mind, a channel,
embeddings, any kind) is a new revision, made by plan then agreement, and the only way to change it after `Ready`:

1. The owner picks another provider in the need step ("change"). The plan of the new revision is computed, read only
   (`POST /api/charts/change/plan { id, need, provider }`, `changePlan` in [`core/charts/plan.ts`](/reference/advanced/core-api/charts-plan)): revision `n + 1`,
   the same version, digest, kept files and values (so the same `valuesDigest`), the bindings with that one need bound
   to the new provider. It lists the binding's consent line ("Alta OS: Thinking with a model on this machine"), each
   step of the install that runs something (a part, a sign-in, a bind into the runtime) and whose run or proof is not
   the same with the new bindings (the parts whose proofs name the need, `part { id, inputs }` and
   `model { mind: "need:<id>" }`, and the bind: they run again) or that only the new provider brings (its sign-ins and
   connect steps: new), and what the new binding adds to what leaves the machine (§8, "Widening": a cloud provider's
   service, with its hosts and data). Nothing is written: not the release record, not a history record, not the
   owner profile, nothing on the machine.
2. The owner agrees (`POST /api/charts/change { id, need, provider, revision }`, capability `install`; `revision` is
   the current revision the plan was made for). Revision `n + 1` is written, reason `change`, with the new bindings
   and `conditions: {}`; the release record of revision `n` goes to the archive and its history record stays as it
   is. For a chart of kind `system` the new provider becomes the owner's default of its kind (below). The steps the
   plan listed are then to do: their proofs name the provider no more, and each runs again with the new provider's
   word after its own plan card and the owner's yes, like any revision. The need step shows "change" again.
3. Refusing ("Keep"), or leaving the page, writes nothing: the binding stays the one of revision `n`.

A renderer asks for the plan whenever a done need step is answered again: while the release is not `Ready` the plan
says `inPlace` and the answer rewrites the current revision (above). The agreement is refused, before anything is
written, when the release is not `Ready` (409 `NotReady`), being uninstalled, or `Pinned` (§14 refusals: a pin holds the whole release); when the
current revision is no longer the one the plan was made for (409 `Stale`: the plan is shown again); and when the
provider is not a candidate of that need here (400). The same provider again writes nothing. A change keeps the
chart's files, so `Downgrade` and `FilesEdited` do not apply. A value answered after `Ready` stays 409.

**Where a need's answer goes.** For a chart of kind `system`, the answer of `need-<id>` is the owner's default of that
kind: it is written into the owner profile, the engine's answers file `~/.config/alta/onboarding.json` (`model` for a
mind: `local`, `claude`, `codex`; `channel` for a channel: `telegram`, `none`; `browser` for a browser: its provider id;
`embeddings` for embeddings: `ollama`, `openai`, `voyage`; `rerank` for the ranking: `none`, `voyage`; `speech` and `transcription`: the provider's word), read back
by `ownerFromAnswers` (`ownerAnswer` writes it), and the release records the binding. For any other chart it is that
chart's own pick, kept in its release's `bindings`. The owner changes the default of a kind of account for every
instance that follows it at once (`POST /api/system/binding`, [alta-system-1](alta-system-1) §3d): the same answer
is written, then each of those instances is changed as above.

The same version again is allowed (new values, or the files written again). When the agent files differ between the
installed revision and the new one, that agent's `agent.create` part runs again even though its proof holds.

## 15. The install plan, and how a renderer shows it

Installing a chart is a plan of steps, in this order, each with the owner's yes (`alta install`, or a renderer such as
an app's page, a dashboard, a phone):

| In the chart | In the install plan |
|---|---|
| `support` and `resources` against `Host` | the chart is installable, greyed with its reason, or refused |
| consent: `capabilities`, each agent's `permissions`, `signins`, `services`, `repairs` | the owner's yes to "what this asks for": the block of what it repairs by itself and what is always asked (§13), and the "Repairs I allow" boxes |
| each need, bound (section 4a) | on the consent step, one line per need: "Thinking with the Claude subscription · change", "Messages sent on Telegram", "Browsing with a dedicated browser, signed in to mail.google.com"; an opt-in provider adds its consent line; an unmet need greys the chart with its reason; then one sign-in step per site of a browser need |
| each missing entry of `requires.charts` | that chart is installed first; an entry with a `when` (`{ value, is }`, a value of the chart) only for these answers, its step right after that value's |
| a bundle's members (§3, "Bundles") | one consent for all of them, then a step `member-<id>` per member, proven by its release; each member goes on with its own plan |
| each need bound (section 4a) | a step `need-<id>`: a choice whose ids are provider ids (words, `resources` from the provider table); answered with no question by rules 0, 3 and 4 of `bind` (it shows the binding, and "change" when there is another candidate), asked by rules 5 and 6 with the preselected provider first and recommended; proven by `chart { id, need }` |
| each value | a step `value-<id>`: a `choice` for a `choice` or `boolean` value, else an `action` with one input and no `run`; `saves: "values.<id>"` (only a generated step has it); answered at the consent when `from` fills it (shown with "change"); proven by `chart { id, value }` (an optional value, `required: false`, left empty is an answer: its step keeps `""`); or given at install (`--values`, the renderer's form) |
| each sign-in whose `when` holds | runs `use`, with its `why`; its secret or one-time code is asked at that step, never as a value; proven by `proof` |
| each provider bound and not connected yet | its sign-ins, generated from its row (`signin-need-claude`, `signin-need-telegram`, `signin-need-telegram-pair`), as above |
| each mind need bound to a provider signed in to (`claude`, `codex`, `gemini`, `antigravity`) | one generated part `bind-need-<id>` (step `part-bind-need-<id>`): `runtime.bind` "Connect OpenClaw to the Claude subscription", after the sign-ins, proven by `model { mind }` (with `primary: true` on a system chart) |
| the channel need of a system chart, bound to a channel whose owner is known (paired: `telegram`, `discord`; named when it is connected: `slack`; the linked number itself: `whatsapp`) | one generated part `bind-need-<id>`: `runtime.bind { kind: "channel", primary: true }` "Send automatic messages on Telegram", after the last sign-in, proven by `channel { id, state: "default" }` (RFC 0041). A part that requires the need still waits for the last sign-in only |
| each agent whose channel need asks for `reply`, on a channel where the runtime gives places (`places` of its manifest) (RFC 0087) | an optional step `place-<agent>`: `channel.topics` (Telegram, WhatsApp) or `channel.rooms` (Discord, Slack) "Give Nova its own topic in the Telegram group", proven by `channel { id, agent }`; its hint says where to write to the agent, by the one name the place has there: the agent's, in the owner's language (`owner.language`). Offered, never waited for. None for the machine's main agent, whose place is the channel itself, nor for a need that goes to a group of its space |
| `main` of a system chart, with a name | one generated part `main` (step `part-main`): `agent.render-main { name }` "Name the main agent", requiring what `main.requires` names, proven by `identity` (section 9, "The main agent") |
| each MCP server of `mcp` whose `when` holds | one generated part `mcp-<server>` (step `part-mcp-<server>`), before the chart's own parts: `mcp.add` "Connect the MCP server github", one secret input per secret it asks, proven by `mcp { server }` (section 10a) |
| each part | its plan card, then "Yes" runs `apply`; the part's `proof` says it is done; `requires` gives the order and `Blocked` |
| the risk level, computed (§8, "Risk level") | on the consent step, first: one line for the level, then one line per reason |
| `locality`, and each service of `external` whose `when` holds | on the consent step: one line for the level, then one row per service (name, why, account or not, what leaves the machine, "only to install") |
| `proofs.ready` | the last steps |
| `proofs.alive` | read by the guard loop; when the release is `Drifted`: what is wrong, the repairs to try (each a plan card), and the boxes to allow them next time |

**The order of the steps** (`installPlan`, RFC 0003 §3), the same on every renderer:

1. `consent`, then the `requires-<chart>` steps;
2. the parts in install order (`requires` first, then the order of `parts`, the generated `mcp-<server>` parts of
   section 10a first; a part not on this host is left out);
   right before a part, the steps it waits for that are not placed yet: the need step of each need it requires or
   names in its `args`, then the sign-ins and site steps its provider generates, then `part-bind-need-<id>` (which
   also waits for the part's other requirements: a mind is bound into the runtime once the runtime is installed);
   then the chart's own sign-ins it requires; then the value step of each value its `args` reference, the value it can be made from
   (`from: "values.<id>"`) right before it;
3. the need, value and sign-in steps not placed yet, in that order;
   then the steps `place-<agent>`, once every part is done;
4. in a new revision, a step `retire-<part id>` for each part of the revision it replaces, or that one still had to
   take away, that this chart no longer has (a generated part included, such as `mcp-<server>`) and whose executor has an
   inverse (`agent.create`, `flow.add`, `mcp.add`, `alta.connect`, `automation.enable`, `automation.disable`), unless
   its undo is `none`: the inverse, with that revision's arguments (selector `consent`);
5. the `ready-<n>` steps.

For `alta-os` on a Mac with nothing connected: `consent`, `requires-runtime-openclaw` (until the part `machine` has
written the runtime's release), `part-base`, `part-machine`, `need-mind`, `signin-need-claude`, `part-bind-need-mind`,
`part-mind`, `part-tools`, `part-memory`, `need-channel`, `part-agents`, `part-map`, `part-modules`, `ready-1`, `ready-2`, `ready-3`.

**What each step comes with.** Every generated step carries `selector`: the one selector it comes with, computed with
the order from the chart and its bindings (`installPlan`): `consent` (the consent and the `requires-<chart>` steps),
`part:<id>`, `need:<id>` (the need step, the sign-ins and site steps its provider generates, `part-bind-need-<id>`,
the steps `place-<agent>` of the agents that talk on it), `value:<id>` (the value step, and `part-main` when the main agent's name references that value), `signin:<id>` (a
sign-in of the chart's own `signins`) and `ready` (every `ready-<n>`). A sign-in shared by two needs comes with the
first need that places it. An app's own formats may name these selectors (alta-world-extension-0.1, section 3, for
one); nothing reads them from a step id. Only a generated step has `selector` (rule `step.selector`).

Uninstall runs each part's `undo` in reverse order; a part with `undo: "none"` says so before the yes. Each step of the
removal (`undo-<part id>`, and `undo-uses-<server>` for a server of a space its last user takes away) is proven by its
own run: when the run ends well, the release being removed notes the step (`undone["<step id>"]`: when), and the step's
proof `chart { id, undone: "<step id>" }` passes; a step is never done by a tick. Once every step is proven the release
is forgotten (archived) to `~/.local/share/archive/<date>/alta-charts/<chart>/` (`…/spaces/<space>/alta-charts/<chart>/`
outside `default`): **the archive of the removed instance**. The removal of an agent (`agent.archive`) copies what the
agent wrote (its working folder: notes, memory, files) into that same folder (`workspace-<agent>.<time>/`) before the
runtime deletes the agent, and ends well only once the copy holds every file and the runtime no longer lists the agent;
its card says where the copy goes and what the runtime then deletes (alta-runtime §4, "Nothing is lost"), and the
summary of the removal names that folder, relative to the home. The removal plan is the release's: its installed chart
and its values (a part whose `when` did not hold was never installed and has no `undo-` step), whatever the chart
offered now or the values asked for an upgrade (`plan.remove` in the answer of `POST /api/charts/template`). Nothing
global to the runtime is put back: installing in a space changed none of the runtime's settings (alta-runtime §2.2a).

An upgrade keeps the values of the release that the new version still declares. A value the release holds and the
new version no longer declares is left behind: the new revision does not record it, and a client that sends the
release's values as they are is not refused for it. A key that neither the chart nor the release has is refused (400).

An upgrade shows
the difference between the two plans and, when `widens()` is true, the consent again: each part of the new chart is
`kept`, `changed` (the part differs, an agent's files or a shipped flow's files differ) or `new` against the installed
revision, and each part of the installed revision the new chart no longer has is `removed` (`changes` in the answer of
`POST /api/charts/template`). An upgrade runs a part whose proof fails and an agent whose files change. **An upgrade
takes away a removed part**: each removed part whose executor has an inverse becomes a step `retire-<part id>` (the
order above), with its own plan card and the owner's yes, run with the arguments of the revision replaced (read from its
kept copy; an MCP server's input is resolved from that copy's `mcp`, and a server that copy declares
`from: { alta: … }`, the way Alta's own charts registered theirs before RFC 0020, is the runtime's `alta`). The
inverse removes only what the chart registered (an MCP server another chart or the owner registered under the name
stays, and the card says so). A part that keeps its id and makes another object (its flow renamed) takes the first one
away the same way, with the step `retire-<part id>-was-<object id>`. A part that only changed its id takes
nothing away, nor does one whose object another installed chart declares now. A step `retire-` that did not run before the next revision
comes again with it, and uninstalling takes away what is left (`undo-<part id>`). A removed part with no inverse, or whose revision's files are not kept here, stays: the
machine's document lists an object of it that carries the chart's label as no longer wanted (`ObjectExtra`);
uninstalling, then installing the new version, undoes it. A provider changed after
`Ready` shows its own plan under the need step (§14), what it adds to what leaves the machine included, and is
written only once the owner agrees. A rollback is the install plan of
the revision gone back to, from its kept copy and with its values, with its own consent step; the refusals of §14
apply to an upgrade and a rollback alike.

### How an app renders the plan

A renderer is any app that shows the plan; neither a chart nor its plan knows any of them. `installPlan`
([`core/charts/plan.ts`](/reference/advanced/core-api/charts-plan), a pure function of the chart, the machine and the release) returns the install plan: the
chart's id, version and words, then its sections `install`, `remove` and, after `alta rollback`, `rollback`, each a
title, a summary and ordered steps; `planProblems` checks each step with the step rules (`checkStep`). `POST
/api/charts/template` and `POST /api/charts/rollback/plan` return it as `plan`, `alta install` prints it, and an app
shows it in its own words (the app of the extension `alta.world`, for one: [alta-world-extension-0.1](/world/reference/specs/alta-world-extension-0.1),
section 3).

The consent step says the level in one line: `local` "Runs on this machine only." / « Tourne seulement sur cette
machine. »; `local-first` "Works with the network off. Some extras use online services." / « Marche sans réseau.
Quelques extras passent par des services en ligne. »; `cloud` "Needs online services to work." / « A besoin de
services en ligne pour marcher. »; absent "Its author did not say whether it uses the network." / « Son auteur n'a pas
dit s'il utilise le réseau. » Then one row per service that applies to the chosen values: its name, its purpose,
"account needed" or not, what leaves the machine, and "only to install" when its phase is `install` alone. `alta
template` prints the same block, with a `needs:` section; `--bind mind=local,channel=inbox` sets the owner's picks,
`--local-only` the preset "100% local". `alta install` takes the same two options; the server's routes
`/api/charts/template` and `/api/charts/install` take `bindings` and `localOnly`.

- An app may give its own words to the generated steps, by step id, in its extension (section 3a): a title, a hint, a
  question, the label and hint of a choice or an input. It never removes a step, a plan card, a proof or the consent
  step, and never changes what a step runs or checks.

## 16. Catalog and right of use

`alta.catalog/0.2`: `{ schema, generatedAt, charts: [ { id, version, kind, price, amount?, currency?, sha256, path,
default?, origin?, source? } ], signature? }`. `path` is the chart folder; `sha256` is the digest of the chart tree
(file paths and contents, sorted). A remote catalog is signed; a community chart is never `default`. The folder
`modules/` of Alta OS is read as a local catalog. The kept copies of installed versions (§14, under
`~/.local/share/alta/charts/.versions/`) are not a catalog: only a rollback reads them.

The machine's server reads each chart id from one folder (`pickPlace`, [`core/charts/catalog.ts`](/reference/advanced/core-api/charts-catalog)):

1. the folder of who works on it: `~/.local/share/alta/charts/local/<id>/` (the copy `alta install <folder>` and
   `alta upgrade <folder>` make after `alta lint` passes: the files `alta package` takes, replaced each time), then the
   folders of `ALTA_CHARTS`. A chart Alta OS carries is worked on this way, with no new version of the app;
   `alta chart drop <id>` puts the copy in the archive. An install or an upgrade refused before its revision is
   recorded leaves no copy: the one it made is taken back, and the one before it returns;
2. else Alta's own chart: the higher version of the one Alta OS carries (`modules/`, `agents/`, `engine/`,
   `announced/`) and the one pulled from a repository whose index is signed with Alta's key
   ([alta-index-0.1](alta-index-0.1) §7a). At the same version, the carried one; a chart only announced gives way;
3. else the chart another repository listed (`~/.local/share/alta/charts/<repo>/<id>/`, what `alta pull` kept). An id
   that is Alta's (carried, or listed as Alta's own in its signed index) is never read from there. A chart installed
   from a repository (`repo` of its release, section 14) is read from that repository only: one added later that lists
   the same id never takes over its updates.

A pulled chart of point 3 is listed and never installed, updated nor gone back to (409, reason `NotOffered`, with why)
when the cached index of its repository says its version is not installable ([alta-index-0.1](alta-index-0.1) §4:
withdrawn or blocked since it was pulled), or when its `origin` is `alta`: that word lifts the rules of a community
chart, and only a chart of points 1 and 2 may say it. Such a repository's charts are shown with the origin `community`.

Two kinds of chart come with Alta OS and nothing replaces them: Alta OS itself (`engine/`, `agents/`); and, where the
server runs a checkout, the modules the engine installs (a package, a part `workflow.install`), which are changed in that
checkout. In the Mac app, the engine runs a module from its copy of Alta OS: before it installs one, the files of the
version installed are put there, and an update of the app leaves them in place. Once the module is removed, the files of
the version Alta OS carries are put back (with none carried, the module's files go to the archive), unless an installed
chart still requires it. A new revision of a module whose files
changed runs its install step again: its check `module` fails until then.

`POST /api/charts/template` says in `from` which folder it reads the chart from, by the name `alta repo list` gives it
(`modules`, `agents`, `engine`, `ALTA_CHARTS`, `local`, or a repository's name), and in `replaceable` whether a copy
under `local` would be read instead; `alta install <folder>` stops before copying when it would not.

`alta chart inspect <id | folder>` reads a chart without installing it, from a folder, the folders this machine
installs from (a chart Alta OS carries: the version the rule above picks), the charts `alta pull` kept, or a cached
index (`alta.index/0.1`): its fields, its computed risk level
and reasons (§8), its files and their sha256 (`--files`), one text file (`--file`), and its versions (`--versions`:
the index's, the kept copies, the installed revision). Read only, no network.

A repository index (`alta.index/0.1`) lists each version's needs (`needs: [{ id, kind, accept?, model?, features?,
optional? }]`) and its locality at the worst case, with `localityRange`; a store shows "can run 100% local" when the
range's best is `local` or `local-first`, and may filter on it.

`alta.license/0.2`: `{ schema, chart, version, holder, issuedAt, signature }`. Same checks as before, the field
`item` is now `chart`.

## 17. What a chart is not

These stay their own standards. A chart may carry or name them, it does not replace them.

| Standard | Why it is not a chart |
|---|---|
| an app's own formats | what an app shows or plays. A chart carries them as data in the app's extension (section 3a), checked by the app (for `alta.world`: [alta-world-extension-0.1](/world/reference/specs/alta-world-extension-0.1)). |
| a message to an agent | sent by the executor `agent.message`, not something installed. |
| `platform`, `resources`, the sign-in table, executors, checks | the closed lists a chart is written with. |
| `alta.step/1` | the answer of an engine command; mapped to conditions in section 14. |
| `alta.install/0.1` | the base installer. It installs what reads charts, so it cannot be one. |
| `alta.control/0.1` | what a host provides to the server in hosted mode. |
| `system.toml`, `alta.lock`, `lifecycle.json`, the owner `MANIFEST` | the owner's machine and repository settings; not packages. |

## 18. Validator

`checkChart(chart, env)` returns problems; empty means valid. `env`: `{ executors?, files?, folder?, others?,
privacyKeywords?, extensions?, apps? }` (`files`: the paths of the chart folder, given by the caller; `core/` reads no
disk; `extensions`: the validators of the extensions this reader knows, the registered ones when absent; `apps`: what
the caller gives each app's validator, by app id, opaque to the protocol). The same function runs in `alta lint` (writing) and in the server before an install (admission): a chart
the server refuses is one `alta lint` refuses.

A wrong `schema` returns only `chart.schema`. An unknown key is a problem (`chart.unknown-key`), with the keys the
object accepts.

### Rules

| Id | Says |
|---|---|
| `chart.schema` | `schema` must be `alta.chart/0.2` |
| `chart.core` | a field of the core page is missing, unknown, or does not hold what it should; the message says what to write |
| `chart.unknown-key` | a key the object does not have |
| `chart.id` | malformed or reserved id, or different from the folder name |
| `chart.version` | not a semver |
| `chart.kind` | unknown kind, or a section the kind must or must not have |
| `chart.status` | not `ready`, `draft` or `soon` |
| `chart.soon` | a chart that is `soon` has no `icon` |
| `chart.previews` | `previews` is empty or holds more than 6, or a file is not a picture or a sound of the chart folder, or too large |
| `chart.personalize` | `personalize` names no `.md` file of the chart, an empty or too long one, an agent that is not the chart's or cannot read and write files; or it is on a bundle or a chart of scope `project` (section 9a) |
| `chart.output` | `output` malformed: an unknown key, block type, section or rendering, a limit out of bounds, a theme that loads something; or an automation's `edition` that is not one of its editions, or whose agent cannot write a file and run a command (section 9b) |
| `chart.texts` | `title` or `summary` without English and French (the chart's, an agent's `name` and `summary`, a skill's or a proof's `title`) |
| `chart.connects` | `connects` malformed: an unknown key, a kind outside `channel`, `source`, `account`, `machine`, no `directions` for a source, a direction twice or one its kind does not have, any `directions` on a channel, an account or a part of the machine, or `connects` on a chart that is not a module or that is of scope `project` (section 3c) |
| `chart.skill-unlisted` | in a chart with `agents`, a skill of its own (`{ slug, path }`) that no agent lists in its `skills` and no part `workflow.install` installs (section 9) |
| `chart.texts-address` | a Text that says tu or vous in French (an error), or you or your in English (a warning): a chart's text addresses nobody ([Texts address nobody](#texts-address-nobody)) |
| `chart.author`, `chart.license`, `chart.price` | missing, or an amount in the chart |
| `chart.origin` | not `alta` or `community` |
| `chart.privacy` | not `personal` or `shareable`, or on a kind that may not say it |
| `chart.privacy-secret`, `chart.privacy-token`, `chart.privacy-home-path`, `chart.privacy-email`, `chart.privacy-keyword` | a shareable chart holds a secret, a token, a home path, an e-mail address or a private keyword (section 8) |
| `chart.locality` | not `local`, `local-first` or `cloud`, or said by a content chart |
| `chart.locality-floor` | the declared level is more local than what the chart names allows; the reasons are listed |
| `chart.locality-local` | `local` with a service in phase `run` |
| `chart.locality-first` | `local-first` with a required `run` service, or with nothing that uses the network at run time |
| `chart.locality-cloud` | (warning) `cloud` with no required `run` service |
| `external.service` | a malformed service (id, name, purpose in English and French, phase, account), an id used twice, more than 24 |
| `external.hosts` | a host that is not a lower-case name, or has a port, a path, an IP, a second wildcard, a wildcard on a public suffix |
| `external.homepage` | not https, or credentials in the address |
| `external.signin` | `signin` names no sign-in of the chart, or a sign-in reaches hosts no service covers |
| `external.undeclared` | a part, a repair, a model, a channel or a package that reaches the network has no service covering its phase and hosts |
| `external.data` | a `run` service without `data`, `none` next to another kind, an unknown kind |
| `external.when` | `when` names an unknown value or choice |
| `chart.homepage`, `chart.keywords`, `chart.categories`, `chart.icon`, `chart.changes` | the page of the chart in a library (section 3) is malformed |
| `chart.license-spdx` | (warning) `license` is not an SPDX identifier or expression |
| `chart.path` | a path that is absolute, has `..`, or leaves the folder |
| `chart.size` | a file or the chart is too large |
| `chart.no-template` | <code v-pre>{{</code>, `${` or `<%` in `chart.json` |
| `chart.render-name` | a <code v-pre>{{name}}</code> in an agent file that is not a render name |
| `chart.render-engine` | (warning) an agent file of a community chart holds an engine mark, which only a machine the engine set up fills (section 9, "Render marks") |
| `chart.flow-secret` | a flow of the chart needs a secret no sign-in asks, or the sign-in's proof is not `flow-secret` with the same name (section 5) |
| `chart.render-skill` | (warning) a skill file of the chart (`skills/`) holds a render mark: a skill is copied as it is, so the mark would reach the agent as written (section 9, "Render marks") |
| `chart.need-kind` | a need that is not an object or `true`, an id whose kind is not known and no `kind`, a `kind` that contradicts the id (a warning when it repeats it), a `"need:<id>"` of the wrong kind |
| `chart.need-accept` | `accept` or `prefer` names a provider that is not of the need's kind |
| `chart.need-feature` | a feature that is not in the closed list of the need's kind |
| `chart.need-pin` | `model` on a channel, a model of a provider the engine does not know, or `model` with `accept` |
| `chart.need-tier` | `tier` on a need that is not a mind, a tier outside `light`, `mid`, `strong`, `strongest`, or `tier` with `model` |
| `chart.need-unreachable` | no provider has all the need asks for; (warning) no reference machine the chart supports can carry one |
| `chart.need-from` | a need asked by a value (`from`) that names no choice value, an answer that is neither `none` nor a provider of the kind with its `features`, a kind other than channel, speech, transcription and embeddings, or a key that `from` excludes (section 4a) |
| `chart.need-instead` | (warning) a value that picks a provider: declare a need |
| `chart.need-default` | (warning) `reuse: "owner"` or `optional: false`, the defaults |
| `chart.need-apart` | a need's `apart` that names no other need of the chart, a need of another kind, a need itself kept apart, or an optional need while this one is not |
| `chart.need-default-provider` | a need's `default` that is not one of its candidates (its kind, inside `accept`), or `default` with `model` |
| `chart.need-sites` | `sites` on a need that is not a browser; a site that is not a host name (scheme, port, path, address, wildcard, upper case), more than 8, or one listed twice; (warning) a browser need with no `sites` |
| `chart.value-kind` | unknown value kind, or `secret` |
| `chart.value-secret` | a default that looks like a secret |
| `chart.value-ideas` | `ideas` on a value that is not a text, or that names no tablet and no choice of one |
| `chart.groups` | a group without values, a value in two groups or unknown, one asked before the value that asks for it, `ask` with `advanced` |
| `chart.part-downloads` | `downloads` of a part is not a list of 1 to 16 files under `~/` |
| `chart.value-from` | `from` names an unknown key or value |
| `chart.value-suggest` | `suggest` names an unknown source, or is on a value that is not a text or has a `default` |
| `chart.value-default` | a default that does not fit its own kind, pattern or bounds |
| `chart.ref-unknown` | `$name` is not a value, or `need:<id>` is not a need |
| `chart.ref-kind` | the value's kind does not fit the argument |
| `chart.when` | `when` names an unknown value or need, or a choice or provider it does not have; a `when` on a pinned skill |
| `chart.range` | a version range that is not in the grammar |
| `chart.main-kind` | `main` on a chart that is not of kind `system`, or a part of a system chart with the id `main` |
| `chart.main-name` | `main` that is not an object, or a `main.name` that is neither a Text with English nor a reference to one text value |
| `chart.main-role` | `main.roles` that is not one entry `{ "default": <role> }`: another space, or a role that is not a word (or `member`) |
| `chart.runtime` | `runtime` on a kind other than `runtime`, a missing one on kind `runtime`, or a runtime id that is not in the registry (`runtime`, `requires.runtime`, `needs.runtime`) |
| `chart.need-runtime` | `needs.runtime` with a key other than `accept`, `prefer`, `why`, `reuse`, or on a kind with no agent |
| `chart.runtime-extension` | an `x-<id>` block of an unknown runtime, or an automation that only that block starts, not `optional`, in a chart that accepts other runtimes |
| `chart.requires-cycle` | charts that require each other |
| `chart.capabilities` | the list differs from what the named executors need, or holds `forge`, `pay` or `projects` |
| `chart.tool` | `permissions.tools` names a tool that is not an Alta tool (the message names the one to write), or names a knowledge tool or `thread.open` or `thread.read` by its MCP name (`mcp.alta.knowledge_read`: write `knowledge.read`; `mcp.alta.thread_open`, `mcp.alta.thread_read`) |
| `chart.tools-floor` | a community agent allowed a tool of the floor list |
| `chart.exec-alta` | an exec allowlist outside origin `alta`, or a `bin` outside the agent's folder |
| `chart.signin-use` | `use` is not a connection executor |
| `chart.signin-secret` | a secret argument written in a sign-in |
| `chart.signin-hosted` | a required sign-in cannot be done on a hosted machine the chart says it supports |
| `chart.agent` | an agent without files, model or permissions; a file that is missing |
| `chart.events` | an event declared with a bad name, a name used twice, or a fact that is not a short word |
| `chart.knowledge` | `knowledge` malformed: an id, a block or kind twice, a scope, `max` or `fresh` out of range, a text without English or French, a block in both `blocks` and `reads`, `reads` naming a chart block ([alta-knowledge-0.1](alta-knowledge-0.1) §3) |
| `chart.knowledge-kind` | a chart without agents (content, runtime) or one installed once per machine declares `knowledge` |
| `chart.knowledge-tool` | an agent allows a knowledge tool and the chart declares no `knowledge`, `knowledge.propose` and no block, or `knowledge.write` and no kind |
| `chart.knowledge-unused` | (warning) `knowledge` is declared and no agent allows a knowledge tool |
| `chart.threads` | an agent's `threads` is malformed: a peer with none or two of its forms, `agent` without `chart`, a peer naming the chart itself or listed twice, an empty list or more than 8 peers, a limit out of range, a task name malformed or used twice in the chart, `result` not `note` or `files`, `tasks` without `answer`, `limits` without `open`, or `threads` on a chart not installed in a space |
| `chart.threads-tool` | an agent allows `thread.open` without `threads.open`, declares `threads.open` without allowing `thread.open`, or allows `thread.read` with neither `open` nor `answer` |
| `chart.threads-outward` | (warning) an agent that answers threads also allows a tool of the column Net or an MCP tool |
| `chart.mcp` | an MCP server of `mcp` malformed: its id, its source (an npm or PyPI package pinned to an exact version, an https address), its arguments, variables or headers, its tools; or a chart kind that installs none |
| `chart.mcp-alta` | a server that names Alta's own (`from: { alta }`, or the id `alta`: the engine registers it per instance); a server id that starts with `alta-`; an agent that names `mcp.alta-<…>.<tool>` |
| `chart.mcp-secret` | a secret written in the chart (a literal that looks like a key, a secret in the arguments or the address), a secret named and not declared, or declared and never used |
| `chart.mcp-tool` | an agent names `mcp.<server>.<tool>` with a server the chart does not declare nor uses (`space.uses`, warning), or a tool its server does not list in `tools` (error) |
| `chart.plugin`, `chart.plugin-from`, `chart.plugin-version`, `chart.plugin-refused`, `chart.plugin-left` | a plugin of the chart (§10b): malformed or missing, not the one its digest says, a package with no exact version, a program of its own; a part left out (warning) |
| `chart.space` | `space` malformed (section 3b): an unknown key or scope, `space` scope on a system, runtime, package or skill chart or with `services` or `hooks`, a role that is not a word or is `member`, more than 4 roles, a role naming an unknown agent, one agent with two roles, `requires` naming a role the chart holds, `roles`, `requires` or `uses` on a chart of the machine scope, a `uses` that is not `mcp:<server>`, a `share` that is not `space`, the scope `project` on a kind other than module or content |
| `chart.space-cross` | a chart of space scope names a server the machine registers for every agent (`gbrain`); a chart of the machine scope says `share` |
| `chart.name-dash` | an agent id, automation key, MCP server id, role or flow id holds `--` |
| `chart.project-scope` | a project chart (section 3b) declares `agents`, `mcp`, `flows`, `services`, `hooks`, `space.roles` or `space.uses`, a part whose executor does not act for a project, or an automation whose agent is not `role:<role>` with the role in `space.requires`, that no part `automation.enable` creates, or that has an `x-<runtime>` block; or a chart of another scope names `project.kit` |
| `chart.project-kit` | `project.kit` names a kit that is not in the engine's list, or `minds` is not 1 to 4 `need:<id>` of kind mind, each once |
| `chart.project-mark` | <code v-pre>{{project_path}}</code> in a text the chart ships (an agent's file, a README); <code v-pre>{{project}}</code> or <code v-pre>{{project_title}}</code> in a chart that is not of scope project |
| `chart.flows` | a flow that is not a folder `flows/<flow id>` with a valid `flow.json`, that names another chart, that no `flow.add` part adds, that names an event of the chart `events` does not declare, or whose agent step needs a tool its agent's `permissions.tools` refuses |
| `chart.owner-channel` | a warning: in a chart of space scope that gives roles (`space.roles`), an agent that does not hold `lead` may write to the owner on a channel (`channel.send`, a `channel`, `permissions.channels`), outside the budget of messages about decisions ([alta-decisions-0.1](alta-decisions-0.1) §4) |
| `chart.automation` | bad key or schedule, a message of more than 16000 characters, or an agent that is not in the chart |
| `chart.automation-enabled` | an automation that asks to be created on |
| `chart.trigger-alta` | an `x-openclaw.trigger` file outside origin `alta` |
| `service.owner` | a service, label or port owned twice; `uses` of a service nothing owns |
| `chart.hook` | a hook point with an unknown kind or without `doc` |
| `chart.scripts-alta` | `alta-module` scripts outside origin `alta` |
| `chart.bundle` | a bundle with fewer than 2 or more than 12 members, a member twice or only optional ones, a section of its own, a capability or declared proofs; or, for a member the reader knows, of a kind or scope a bundle cannot hold; a member missing from the catalog greys the bundle (`RequiresMissing`) and the registry refuses it |
| `chart.bundle-roles` | two members of a bundle give the same role in the space; a warning when a member requires a role a member listed after it gives |
| `chart.data-only` | a content chart with a part, an agent, a sign-in, a need or another section that acts on the machine, with a capability, or with a package other than `data` |
| `chart.extension` | `extensions` not an object of app ids, an id that is not dotted lower-case words, a value that is not an object or is larger than 128 KB, more than 8, or a file under `extensions/` outside the folder of an extension the chart carries |
| `chart.extension-unknown` | (warning) no app this reader knows reads the extension: it is left out, and the chart installs without it |
| `chart.part-id` | missing or used twice |
| `chart.part-executor` | `do` is not in the closed list |
| `chart.part-os` | the executor runs on none of the listed systems (on some only: a warning, the part is left out on the others; none for an optional sign-in), or is not hosted where the chart says `ok` and the part is not `"host": "local"` |
| `chart.part-host` | a part's `host` that is not a host condition, or that excludes every host the chart supports |
| `chart.part-args` | arguments the executor refuses |
| `chart.part-secret` | a secret argument written in a part |
| `chart.part-requires` | names an unknown part, sign-in or need |
| `chart.part-cycle` | parts that require each other |
| `chart.part-proof` | a writing part without a proof |
| `chart.part-inputs` | an `inputs` entry of a part's `part` proof under another name or with another value than the argument that passes the need, or `inputs` outside a part's own proof |
| `chart.part-inputs-missing` | a part applied with a need (`"need:<id>"` in its `args`) whose `part` proof does not list it in `inputs` |
| `chart.part-inputs-unused` | an `inputs` entry naming a need no argument of the part passes |
| `chart.part-undo` | promises more than the executor can undo |
| `chart.part-repair` | a part's `repair` that is not `"ask"` |
| `check.chart` | `chart { id, value }` naming no value of the chart, `chart { id, need }` naming no need, both, or either with `version` |
| `chart.proof-ready` | `ready` missing or empty for an agent, a team or a module |
| `chart.proof-check` | a proof that is not a check of the closed list |
| `check.all` | an `all` whose `of` is empty or holds more than 16 checks, or holds an `all` |
| `chart.alive-every` | a period under 5 minutes, or a bad duration |
| `chart.alive-cost` | an `alive` check of a type that is not cheap |
| `chart.alive-part` | an `alive` proof's `part` that names no part of the chart (with a `repair` list, no `part`, and not a need's proof: a warning, a failure has no step to offer) |
| `repair.kind` | unknown repair kind |
| `repair.target` | the repair's target is not declared by this chart |
| `repair.owner` | restarting a service the chart does not own |
| `repair.args` | a value reference or a secret in a repair |
| `repair.proof` | an `alive` proof names an unknown repair |
| `repair.class` | in the tables in code: a repair kind without a class, a `safe` kind that is not `repair: "auto"` or needs a secret, pays, widens or removes, a granted kind that is not `safe` (§13) |
| `chart.resources-unreachable` | (warning) the chart fits no reference machine |
| `condition.reason` | a reason without English and French words |
| `catalog.*`, `license.*` | as before, on the 0.2 shapes |

The rules `support.*`, `resources.*`, `signin.*`, `choice.*`, `check.*` apply inside a chart unchanged.

## 19. What this standard adds to the closed lists

Added in code with the standard, each documented on its own page, with a fake in [`tests/fakes`](https://github.com/altasystem-ai/alta/tree/main/tests/fakes):

| List | Addition |
|---|---|
| executors | `mcp.add { server, secret1…4 }`, `mcp.remove { server }` (section 10a) |
| checks | `mcp { server, url? }`: an MCP server is registered in the runtime, on, and saved at `url` when given (https, or http on 127.0.0.1) (section 10a) |
| executors | `flow.add { flow }`, `flow.remove { flow }`, `agent.create { agent }`, `agent.archive { agent }`, `service.restart { id }`, `model.pull { model }`, `signin.refresh { tool }`, `channel.reconnect { channel }` |
| executor fields | `job?: boolean`, `repair?: "auto"` (may run under a grant; refused with `secret`, `sudo`, `pay`, `forge`) |
| checks | `agent { id }`, `chart { id, version? }` (and `chart { id, value }`, `chart { id, need }`: an answer of the install is in the release record), `service { id }` (by the registry, next to `service { url }`), `embeddings { provider }` (the memory's embeddings model is on the machine), `rerank { provider }` (who ranks its search), `automation { key, ranWithinHours? }`, a `cheap` flag per type |
| capabilities | `repair` |
| sign-in table | `refresh?: { argv }` on a tool's row |
| executor fields | `net?: "install" \| "run"`, `hosts?: string[]`: whether and where it reaches the network (section 8) |
| needs | `NEED_KINDS` (`mind`, `channel`, `browser`, `embeddings`, `rerank`, `database`, `speech`, `transcription`), `NEED_FEATURES` per kind, `PROVIDERS` (`claude`, `codex`, `gemini`, `antigravity`, `local`, `telegram`, `whatsapp`, `slack`, `discord`, `inbox`, `agent-chrome`, `vm-chromium`, `owner-chrome`, `ollama`, `openai`, `voyage`, `memory-order`, `voyage-rerank`, `postgres-own`, `postgres-existing`, `qwen3-tts`, `openai-speech`, `elevenlabs-speech`, `whisper`, `openai-transcription`), in [`core/charts/needs.ts`](/reference/advanced/core-api/charts-needs) (section 4a) |
| machine facts | `FOUND` (`postgres`): what was found on the machine, in `Host.found`, and what is known of it in `Host.facts`; a provider may ask for one (`found`) |
| executors | `database.create { name, database, feature? }`: the chart's own database in the Postgres the need is bound to |
| checks | `database { provider, feature?, name? }`: the database a need is bound to answers and lets Alta in |
| sign-in table | the tool `postgres` (program `alta-database`, flow `secret`) |
| checks | `need { id, chart?, space? }`: the proof of the provider bound to a need (`space`: the instance's, set by the engine outside `default`, as on `chart` and `alta-mcp`) |
| condition reasons | `NeedUnmet` |
| kinds | `runtime` (section 4b, [alta-runtime-0.1](alta-runtime-0.1)) |
| executors | `runtime.install { runtime }`, `runtime.update { runtime }`, `runtime.recover`, `runtime.config-set`, `runtime.read` (in place of `gateway.recover`, `openclaw.config-set`, `openclaw.read`) |
| executors | `runtime.bind { kind: "mind" \| "channel", provider, primary? }` (the runtime's verb `bind`; generated for a mind need and a system chart's channel need, section 4a; `primary` on a system chart only) |
| checks | `runtime { id, state? }` |
| condition reasons | `RuntimeMissing`, `RuntimeLacks`, `RuntimeDegraded` |
| provider fields | `alert?: string`: the alert file's channel word of a provider the guard can alert on (`ALERT_PROVIDERS`, section 13) |
| executors | `alert.connect { provider }` (section 13, "Telling"): any provider id; one with no alert form makes the card `unsupported` |
| checks | `alert { provider? }`: the owner's alert channel is set and usable, and names that provider when one is given |
| plan card | `unsupported?: Text`: the step can never run as asked; it is `Unsupported`, the engine refuses its run |
| `when` | `{ "need": "<id>" }` without `is`: whenever the need is bound |
| locality | an optional need left unbound does not lower the declared floor |
| condition reasons | `Unreadable` (section 13, "The decision") |
| kinds | `content` in place of the three data-only kinds of before (section 3, RFC 0007) |
| fields | `agents[].threads` (section 9, RFC 0023), and the Alta tools `thread.open` and `thread.read` (alta-runtime §6, column Peer) |
| fields | `extensions`, and its registry of validators in code (section 3a, RFC 0007); five fields that only one app read left the chart for that app's extension, `alta.world` (alta-world-extension-0.1) |
| fields | `space { scope, roles, requires, uses }` (section 3b) and `mcp.<server>.share` (section 10a), RFC 0020 |
| render marks | `space`, `space_title` (section 9, "Render marks") |
| condition reasons | `RoleMissing`, `RoleTaken`, `ConnectionMissing` (section 3b) |
| refusals | `SpaceMissing`, `SpaceExists`, `RoleTaken`, `RoleNeeded`, `ConnectionDiffers`, `ScopeChanged` (`SPACE_REFUSALS`, section 3b) |
| risk rules | `risk.space-shell` (section 8, "Risk level") |
| executors | `alta.connect { chart, space? }`, `alta.disconnect { chart, space? }`: an instance's own Alta server (section 10a, RFC 0020 §6) |
| checks | `alta-mcp { chart? }`: the runtime holds the instance's Alta server, and the owner's server a token for it (section 10a) |
| fields | `connects { kind, directions? }` (section 3c), and a catalog row's `connects` and `uses`, RFC 0031 |
| needs | `CONNECTION_KINDS` (`channel`, `source`, `account`, `machine`), `DIRECTIONS` (`read`, `send`), `KIND_DIRECTIONS`, `NEED_CONNECTION` (section 4a) |

## 20. Command line

The words are the ones package managers use (Helm's among them): a chart, its values, a release and its revision, a repository.

```
alta chart new <dir> [--kind agent|team|module|skill|content]
alta lint [path…]                         the same rules as the server (alias: check)
alta package <dir> [--public]             the archive, and the tree digest for `source` and the catalog (alias: pack);
                                          --public: for a public repository, refused for a personal chart
alta template <dir> [--values FILE] [--bind NEED=PROVIDER,…] [--local-only] [--host local|hosted-free|hosted-paid] [--runtime ID]
alta chart plan <dir> […the options of template]   the same plan, by its other name
alta runtime list | new <id> | test <id>   the runtimes (alta-runtime §10)
alta chart inspect <id|dir> [--files] [--file PATH] [--versions] [--json]   read a chart without installing it
alta install <chart> [--values FILE] [--bind NEED=PROVIDER,…] [--local-only] [--yes]
alta upgrade <chart> [--values FILE] [--yes] [--replace-edited]
alta rollback <chart> [<revision>] [--yes] [--replace-edited]   back to an earlier revision (default: the one before)
alta chart pin <chart> --reason TEXT | unpin <chart>             keep a release at its version
alta uninstall <chart> [--yes]
alta status [<chart>] [--todo] [--json]  sync and health of the releases, or of one's objects; the todos (alta.system/1)
alta status --history <chart>            the revisions of one release
alta repo list | search [<words>]
alta verify <dir|archive> [--key FILE | --repo NAME]   who signed these exact files, and the risk level (offline)
alta attest <dir> --key FILE [--type publish|review]   for publishers: sign what you publish
alta repairs policy [auto|ask] | list [<chart>] | grant <chart> <repair> | revoke <chart> <repair> | again <chart> <repair> | pause | resume | log
```

`install`, `upgrade`, `rollback`, `uninstall`, `chart pin` and `chart unpin` go through the machine's server (its
capabilities, plan cards and run journal); without `--yes` the first four print the plan and change nothing. They never read a secret from an argument: the server's token
comes from `ALTA_TOKEN`, and a sign-in that needs a secret or a code stops the command and says where to give it.

## 21. Examples

### An agent ([`examples/chart-agent/morning-brief`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-agent/morning-brief))

```json
{
  "schema": "alta.chart/0.2",
  "name": "morning-brief",
  "version": "0.4.1",
  "displayName": { "en": "Morning brief", "fr": "Point du matin" },
  "description": { "en": "An agent that writes every morning.", "fr": "Un agent qui écrit chaque matin." },
  "author": { "name": "someone" },
  "license": "MIT",
  "homepage": "https://example.com/morning-brief",
  "keywords": ["morning", "brief", "telegram"],
  "agents": {
    "brief": {
      "instructions": [
        "agents/brief/SOUL.md",
        "agents/brief/IDENTITY.md",
        "agents/brief/AGENTS.md"
      ],
      "displayName": { "en": "Brief", "fr": "Brief" },
      "description": {
        "en": "A short brief every morning, on the chosen channel.",
        "fr": "Un court point chaque matin, sur le canal choisi."
      },
      "tools": ["mcp.gbrain.recall", "web.browse"],
      "deny": ["fs.read"]
    }
  },
  "needs": { "channel": { "features": ["push"] } },
  "questions": {
    "hour": {
      "ask": { "en": "At what time?", "fr": "À quelle heure ?" },
      "type": "time",
      "default": "07:30"
    }
  },
  "automations": {
    "morning-brief": {
      "title": { "en": "Morning brief", "fr": "Point du matin" },
      "schedule": { "daily": "$hour" },
      "prompt": { "file": "automations/morning-brief.message.md" }
    }
  },
  "checks": {
    "ran": {
      "title": { "en": "The morning brief went out", "fr": "Le point du matin est parti" },
      "automation": "morning-brief",
      "late": "2h"
    }
  },
  "requires": ["ai.altasystem.engine"],
  "extensions": {
    "ai.altasystem.engine": {
      "resources": { "cpu": 1, "memory": "2Gi", "disk": "1Gi" },
      "requires": {
        "charts": [
          {
            "id": "alta-os",
            "version": ">=0.1.0 <1.0.0"
          }
        ]
      },
      "needs": {
        "browser": {
          "why": {
            "en": "To read the inbox before it writes the brief.",
            "fr": "Pour lire la boîte mail avant d'écrire le point."
          },
          "sites": ["mail.google.com"],
          "optional": true
        }
      }
    },
    "ai.altasystem.store": {
      "categories": ["assistant"],
      "changes": {
        "en": "It can read the inbox in its own browser, once signed in to mail.google.com.",
        "fr": "Il peut lire la boîte mail dans son propre navigateur, une fois connecté à mail.google.com."
      }
    }
  }
}
```

The core says the agent, its hour and its check. The extension adds a browser, the machine the agent asks for and the chart
it needs; the store's says what is new. Installing shows one consent, the sign-ins of what is not connected yet and two
plan cards, and nothing of that is written in the chart.

### A module (`modules/external-drive-ingest`, Alta's own, with scripts)

```json
{
  "schema": "alta.chart/0.2",
  "name": "external-drive-ingest",
  "version": "0.2.5",
  "displayName": { "en": "External drive import", "fr": "Import depuis un disque externe" },
  "description": {
    "en": "Import photos, video and audio from mounted external drives into the owner's library.",
    "fr": "Importe photos, vidéos et sons des disques externes branchés dans la bibliothèque du propriétaire."
  },
  "author": { "name": "Alta" },
  "license": "FSL-1.1-ALv2",
  "requires": ["ai.altasystem.engine"],
  "extensions": {
    "ai.altasystem.engine": {
      "origin": "alta",
      "support": {
        "platforms": [{ "os": "macos" }],
        "needs": ["local-device"],
        "notes": {
          "macos": {
            "en": "Uses diskutil, tmutil and a launchd StartOnMount job: macOS only by design.",
            "fr": "Utilise diskutil, tmutil et une tâche launchd StartOnMount : macOS seulement, par conception."
          }
        }
      },
      "requires": {
        "charts": [{ "id": "alta-os", "version": ">=0.5.0" }]
      },
      "package": {
        "type": "alta-module",
        "scripts": {
          "macos": {
            "install": "scripts/install.sh",
            "check": "scripts/check.sh",
            "selftest": "tests/selftest.sh"
          }
        },
        "module": {
          "packages": {},
          "workflows": {},
          "requires": {
            "bins": [
              {
                "name": "python3",
                "how": "Install Python 3"
              }
            ],
            "paths": [],
            "devices": [
              {
                "name": "External storage",
                "how": "Mount a USB drive or SD card"
              }
            ],
            "accounts": []
          }
        }
      },
      "parts": [
        {
          "id": "install",
          "do": "workflow.install",
          "args": { "id": "external-drive-ingest" },
          "undo": "command",
          "proof": [
            {
              "type": "module",
              "id": "external-drive-ingest"
            }
          ]
        }
      ],
      "proofs": {
        "ready": [
          {
            "type": "module",
            "id": "external-drive-ingest"
          }
        ]
      },
      "locality": "local"
    },
    "ai.altasystem.store": {
      "categories": ["media", "home"],
      "why": {
        "en": "Photos, videos and sounds of a plugged drive land in one library, without copying them by hand.",
        "fr": "Les photos, vidéos et sons d'un disque branché arrivent dans une seule bibliothèque, sans les copier à la main."
      },
      "connects": { "kind": "source", "directions": ["read"] }
    }
  }
}
```

### A team ([`examples/chart-team/studio`](https://github.com/altasystem-ai/alta/tree/main/examples/chart-team/studio))

```json
{
  "schema": "alta.chart/0.2",
  "name": "studio",
  "version": "0.1.0",
  "displayName": { "en": "Studio", "fr": "Studio" },
  "description": {
    "en": "A writer and an editor who work on the drafts.",
    "fr": "Un rédacteur et un relecteur pour les brouillons."
  },
  "author": { "name": "Alta" },
  "license": "LicenseRef-Proprietary",
  "agents": {
    "writer": {
      "instructions": ["agents/writer/SOUL.md", "agents/writer/AGENTS.md"],
      "displayName": { "en": "Writer", "fr": "Rédacteur" },
      "tools": ["fs.write", "agent.send"]
    },
    "editor": {
      "instructions": ["agents/editor/SOUL.md", "agents/editor/AGENTS.md"],
      "displayName": { "en": "Editor", "fr": "Relecteur" },
      "tools": ["fs.write", "agent.send"]
    }
  },
  "questions": {
    "folder": {
      "ask": { "en": "Where are the drafts?", "fr": "Où sont les brouillons ?" },
      "type": "text"
    }
  },
  "automations": {
    "review": {
      "title": { "en": "Evening review", "fr": "Relecture du soir" },
      "agent": "editor",
      "schedule": { "cron": "0 18 * * 1-5" },
      "prompt": { "file": "automations/studio-review.message.md" }
    }
  },
  "checks": {
    "reviewed": {
      "title": { "en": "Evening review", "fr": "Relecture du soir" },
      "automation": "review",
      "late": "2h"
    }
  },
  "requires": ["ai.altasystem.engine"],
  "extensions": {
    "ai.altasystem.engine": {
      "origin": "alta",
      "support": {
        "platforms": [
          { "os": "macos", "arch": ["arm64"] },
          { "os": "linux" }
        ],
        "hosted": "ok"
      },
      "resources": { "cpu": 2, "memory": "4Gi", "disk": "2Gi" },
      "requires": {
        "charts": [
          { "id": "alta-os", "version": ">=0.5.0" },
          {
            "id": "google",
            "version": ">=0.2.1",
            "optional": true
          }
        ]
      },
      "events": [
        {
          "name": "draft.ready",
          "title": {
            "en": "A draft is ready to review",
            "fr": "Un brouillon est prêt à relire"
          },
          "needs": ["draft"],
          "may": ["file", "words"]
        },
        {
          "name": "review.done",
          "title": {
            "en": "The evening review is done",
            "fr": "La relecture du soir est faite"
          },
          "may": ["drafts", "file"]
        }
      ],
      "flows": ["flows/review-draft"],
      "agents": {
        "writer": { "role": "operator" },
        "editor": { "role": "reviewer" }
      },
      "values": { "folder": { "kind": "path" } },
      "parts": [
        {
          "id": "review-flow",
          "do": "flow.add",
          "args": { "flow": "review-draft" },
          "requires": ["agent-editor"],
          "undo": "auto",
          "proof": [{ "type": "flow", "id": "review-draft" }],
          "last": true
        }
      ]
    },
    "ai.altasystem.store": { "price": "paid" }
  }
}
```

### A service owner with repairs (from the chart `alta-os`)

```json
{
  "extensions": {
    "ai.altasystem.engine": {
      "services": [
        {
          "id": "ollama",
          "label": { "macos": "ai.altasystem.ollama" },
          "port": 11434
        },
        {
          "id": "postgres",
          "label": {
            "macos": "ai.altasystem.postgres",
            "linux": "ai.altasystem.postgres"
          }
        }
      ],
      "proofs": {
        "alive": [
          {
            "id": "ollama-up",
            "when": {
              "need": "embeddings",
              "is": ["ollama"]
            },
            "check": {
              "type": "service",
              "id": "ollama"
            },
            "every": "5m",
            "repair": ["restart-ollama"],
            "part": "memory"
          },
          {
            "id": "openclaw-up",
            "title": {
              "en": "OpenClaw",
              "fr": "OpenClaw"
            },
            "when": {
              "value": "agent",
              "is": ["openclaw"]
            },
            "check": {
              "type": "service",
              "id": "openclaw"
            },
            "every": "5m",
            "repair": [
              "settings-openclaw",
              "restart-openclaw",
              "rollback-openclaw"
            ],
            "part": "machine"
          }
        ]
      },
      "repairs": [
        {
          "id": "restart-ollama",
          "kind": "service.restart",
          "args": { "id": "ollama" },
          "suggest": true
        },
        {
          "id": "restart-openclaw",
          "kind": "service.restart",
          "args": { "id": "openclaw" },
          "title": {
            "en": "Restart OpenClaw",
            "fr": "Relancer OpenClaw"
          },
          "suggest": true
        }
      ]
    }
  }
}
```

### The alert channel, a need (from the chart `alta-os`)

```json
{
  "extensions": {
    "ai.altasystem.engine": {
      "needs": {
        "alert": {
          "kind": "channel",
          "why": {
            "en": "A way to tell the owner when something needs attention, even when the agents are down.",
            "fr": "Un moyen de prévenir le propriétaire quand quelque chose demande son attention, même quand les agents sont arrêtés."
          },
          "features": ["push"],
          "accept": ["telegram"],
          "optional": true
        }
      },
      "parts": [
        {
          "id": "alert",
          "title": {
            "en": "The alert channel",
            "fr": "Le canal d'alerte"
          },
          "do": "alert.connect",
          "args": { "provider": "need:alert" },
          "when": { "need": "alert" },
          "requires": ["agents", "rules", "need:alert"],
          "undo": "auto",
          "proof": [{ "type": "alert" }]
        }
      ]
    }
  }
}
```

An owner who talks to their agents on Telegram gets alerts there, with no question ("will write to you on Telegram");
one who chose the local inbox has no alert channel, and the chart says it is left out. The need is optional, so it
does not lower the declared floor: `alta-os` stays `"locality": "local"` ("can run 100% local"); a release whose
`alert` is bound to Telegram is `local-first`, and its consent step lists Telegram.

### The main agent and the owner's values (from the chart `alta-os`)

```json
{
  "extensions": {
    "ai.altasystem.engine": {
      "kind": "system",
      "values": {
        "slug": {
          "pattern": "^(?!(alta|altasystem)$)[a-z][a-z0-9]{0,31}$",
          "from": [
            "answers.slug",
            "values.display-name"
          ]
        },
        "display-name": {
          "max": 80,
          "from": "answers.display_name",
          "suggest": "computer.first_name"
        },
        "language": {
          "max": 40,
          "from": [
            "answers.language",
            "owner.language"
          ]
        },
        "timezone": {
          "pattern": "^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$",
          "from": [
            "answers.timezone",
            "owner.timezone"
          ]
        }
      },
      "main": {
        "$comment": "The runtime's own main agent: the chart describes it, never creates nor removes it. It holds the role lead of the space default (a chart there that requires a lead is satisfied by it). Its name reaches the runtime through the part main it generates (agent.render of the main agent), after the part mind, which sets the main agent up.",
        "name": "$name",
        "requires": ["mind"],
        "roles": { "default": "lead" }
      }
    }
  }
}
```

The questions themselves (`slug`, `language`…) are in the core part of the chart. The owner types one name: their short name
is made from it. The engine detects `language`, `timezone` and `display_name` from the machine when it writes its answers;
the values are prefilled from them. A value id is written with `-` (`display-name`); the answers key keeps its own `_`.
