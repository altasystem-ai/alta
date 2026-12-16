# RFC 0031: The connections of a machine

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (`connects`, new; a catalog row's `connects` and `uses`, new); the provider table (`directions`, `layouts`, the section of a need kind); `alta.spaces/0.1` (`channels` on a space, new); `alta.system/1` (`connections`, `setup`, `todo[].connection`, `spaces[].channels`, `defaults`, new); route `POST /api/spaces/<space>/channels/<provider>` and `alta space channel`, new; routes `POST /api/system/binding/plan` and `/binding` and `alta system bind`, new; a catalog row's `update`, new |
| Issue | none (asked by the owner on 2026-12-15) |
| Authors | the maintainers |

## Problem

An owner sets a machine up once (its first setup, the install of the system chart), then adds charts. What the machine
is connected to is spread over three places that do not say the same thing:

- **The catalog mixes two things.** A chart that adds a capability (a morning brief, a team) sits beside a chart that
  only connects the machine to something of the owner's (Google mail and calendar, a reMarkable, an iPad, a voice on
  this machine). The second kind is not something to "add": it is something the other charts use. Nothing in a chart
  says which kind it is, so a store cannot leave the second kind out, and a settings page cannot list it.
- **A provider of the closed table is a connection too.** Claude, ChatGPT, Gemini, a model on this machine, Telegram,
  the local inbox, a voice, a transcription: each is bound per need, per chart, and changed per chart
  (`POST /api/charts/change`). Nothing lists them for the machine: which ones are in use, by which instances, set up by
  whom (the first setup, the owner, a chart), and which ones this machine could take.
- **What a channel is for is not kept.** Telegram can be where the agents talk with the owner, or where they read the
  owner's groups, or both; with several agents, they can share one group per person (a topic per agent) or each have a
  private chat (one bot each). The spaces file keeps channel groups (`talk`), not this.
- **Setup never ends for a page.** A menu keeps "Setup" after the first install is finished, because no document says
  it is finished; a page would have to compute it from the release record, which a page never does.

The files the owner wanted: a machine whose settings say "Channels: Telegram (talk, one group per person), the local
inbox; Sources: Gmail and Calendar, the reMarkable, the iPad, the sites of the agents' browser; Accounts: Claude (the
main mind), Gemini, a model on this machine, a voice, a transcription", each with what uses it, and a store that only
lists what adds a capability.

## Proposal

### 1. A chart declares itself a connector (`connects`)

A new optional top-level field of `alta.chart/0.1`:

```
connects?: {
  kind: "channel" | "source" | "account"
  directions?: ("read" | "talk" | "send")[]     what the connection is used for
}
```

| Kind | Means | Directions |
|---|---|---|
| `channel` | where the agents talk with the owner, or messages they read | `read`, `talk`: 1 or 2, each once (required) |
| `source` | what the agents read of the owner's (mail, a calendar, a tablet, a drive), where they send files | `read`, `send`: 1 or 2, each once (required) |
| `account` | what the agents work with (a voice, a transcription, a mind) | none: `directions` is left out |

- **Only a module chart** may say `connects` (it installs a program, a sign-in, a sync); never a chart of scope
  `project` (a connector is installed once per machine or per space).
- **A connector is never listed as a card** (`listed: false` in a catalog row, `core/charts/listing.ts`), whatever its
  categories, `soon` included: it is set up with the machine's connections, and the charts that use it require it
  (`requires.charts`). Its catalog row carries `connects`, so a page can open its add drawer
  (`#charts/<chart>/add`) from the connections.
- An announced connector (`status: "soon"`) may say `connects`: it is listed with the connections as one to come.

The connectors of this repository: `google` (source, read and send), `ipad` (source, send), `remarkable` (source, read
and send), `external-drive-ingest` (source, read), `local-voice` and `local-transcription` (account); announced,
`slack` (channel, read and talk) and `notion` (source, read and send). `flows-inngest` is not a connector: it has no
category and only comes with the charts that need it.

### 2. A provider of the table is a connection too

Each provider of the closed table (alta-chart §4a) is in one section, from its need kind (`NEED_CONNECTION`,
`core/charts/needs.ts`, pure, beside the table):

| Need kind | Section |
|---|---|
| `channel` | `channel` |
| `mind`, `speech`, `transcription`, `embeddings`, `browser`, `database` | `account` |

A channel provider says what a connection of it can be used for (`Provider.directions`, within `read` and `talk`;
`talk` alone when it says none): Telegram `talk` and `read`, the local inbox `talk`. A channel provider whose agents
can be laid out more than one way lists its layouts (`Provider.layouts`, the first the default): Telegram
`per-person` (one group per person, a topic per agent) and `per-agent` (a private chat per agent, one bot each). An
account has no direction.

The sites the agents' browser of a space is signed in to (the space's `sites`, alta-spaces-0.1 §3) are a `source`
connection that reads.

### 3. What a channel is used for, and its layout (`channels` on a space)

A space of `alta.spaces/0.1` gains, beside `talk`:

```
channels?: [ { provider: <channel provider id>, uses: ("talk" | "read")[], layout?: "per-person" | "per-agent" } ]   1 to 8
```

- `provider` is a channel provider of the table, each once. `uses` is 1 or 2 of what the provider can do
  (`Provider.directions`), each once. `layout` is given only for a provider that has `layouts`, one of them.
- The server alone writes it: `POST /api/spaces/<space>/channels/<provider> { uses, layout? }` (capability `install`,
  behind the token and the exact Host and Origin checks; a demo server answers 403) replaces the provider's entry, or
  takes it out with `uses: []`; `200 { space: { id, channels } }`, `400` with the file's problems
  (`spaces.channels`), `404` for a space not on the machine. `alta space channel <space> <provider> --uses talk,read
  [--layout per-person|per-agent]`, through the server.
- The machine's document mirrors it in `spaces[].channels`, as it mirrors `talk`.

This keeps the choice; it runs nothing. Connecting a bot, pairing the owner's phone, making the groups and topics stay
the provider's sign-ins and executors (`channel.connect`, `channel.pair-approve`, `channel.group`), unchanged here.

### 4. `connections` in `alta.system/1`

```
connections: [ {
  id: "provider/<provider id>" | "chart/<chart id>[@<space>]" | "sites/<space>"
  kind: "channel" | "source" | "account"
  provider?: <provider id>            a provider of the table (its id says it)
  chart?: <chart id>                  a connector chart (its id says it)
  title: Text
  directions: { can: Direction[], uses: Direction[] }      uses within can
  status: "connected" | "available" | "soon"
  health?: <health>, reason?: <reason>                     connected only
  from?: "owner" | "setup" | <chart id>                    connected only, required there
  usedBy: [ "<space or machine>/<chart>[@<project>]" ]     the instances that use it; empty unless connected
  space?: <space id>                                       a connector installed in a space, a space's sites
  detail?: Text                                            one sentence of the server
} ]
```

The server builds the rows (`connectionRows`, `core/system/connections.ts`, pure) from the release records, the spaces
file and the catalog:

- **A provider bound by a release**, or that a space says it uses (`channels`): `connected`. `usedBy` the instances
  bound to it. `from`: `setup` when the system chart binds it, else `owner` when a space's `bindings` or `channels`
  names it, else the first chart (by id) bound to it. `health` and `reason` the worst of the connection objects bound
  to it (alta-system-1 §4). A channel's `uses` are those its spaces say, `talk` when none says.
- **A provider bound by none**: `available`, only when this machine can take it (`hostCarries`; an opt-in provider is
  never offered here).
- **A provider a connector chart puts on the machine** (the row's `chart`: the voice of `local-voice`, Whisper of
  `local-transcription`) is that chart's row, never one of its own; the instances bound to it are in the chart's
  `usedBy`.
- **A connector chart installed**: `connected`, one row per instance (`chart/<id>`, or `chart/<id>@<space>` in a space),
  its health the release's, `uses` all its `directions`, `usedBy` the instances that require it (in its space, or
  anywhere for one of the machine scope), `from` the first of them (`setup` for the system chart), else `owner`.
- **A connector chart of the catalog with no release**: `available`, or `soon` when announced.
- **A space's sites**: `sites/<space>`, a `source` that reads, `connected`, `from: "owner"`, used by the instances of
  the space bound to a browser; `detail` says how many sites, never which.

Order: channels, then sources, then accounts; in each, the connected first, then the available, then those to come;
providers in the table's order before charts.

`detail` is a sentence of the server: where a provider runs ("On this machine: nothing leaves it." / "Online,
through Claude."), a connector's own `summary`, how many sites a browser keeps. It never holds a secret, a token, an
address or a destination (`system.connection` refuses an `@`, a `://`, a token-like word, a long number).

A todo gains `connection?: <connection id>` when it is about one (`todoConnection`): every todo of a connector chart;
a sign-in step of a provider of the table (`signin-need-telegram`); a `need-<id>` or `part-bind-need-<id>` step whose
need is bound to a provider. It is an id of `connections`.

**Version.** The document stays `alta.system/1`. It is alpha (its page says so), and RFC 0020 (`spaces`), RFC 0021
(`spaces[].knowledge`) and RFC 0029 (`spaces[].projects`, `releases[].project`) added fields to it the same way, every
reader and writer of the repository changed in the same pull request. `connections` and `setup` are required: the
server always writes them, and a page reads them without a fallback.

### 5. `setup` in `alta.system/1`

```
setup: { done: boolean, at?: ISO date, steps: number, left: number }
```

- `steps`: the parts of the system chart's install (its own `parts` whose `when` holds against its release's values;
  before it is installed, against the defaults of the catalog's system chart).
- `left`: those whose condition in the release record (alta-chart §14, `part-<id>`) is not `Ready`; all of them with
  no release.
- `done`: true once every part was `Ready` at once, and true from then on, whatever drifts later; `at` that moment.
  The server keeps it in its own state, `~/.local/state/alta/setup.json` (`{ doneAt }`, mode 600), written once, the
  first time it writes a document whose setup is done; it is never rewritten.

A menu hides Setup when `setup.done` is true, without computing anything.

### 6. Changing the machine's default provider

```
POST /api/system/binding/plan { kind, provider }
  → 200 { kind, from, to, follow: [ { instance, need, from, plan } ], kept: [ { instance, need, why } ], widens, services }
POST /api/system/binding { kind, provider, digest }      capability install
  → 200 { kind, provider, changed: [ { instance, revision } ], failed: [ { instance, need, reason } ] }
```

- It changes the owner's default of a need kind (the answers file key of `ownerAnswer`) and, for each instance whose
  need of that kind follows the default (`reuse: "owner"`, bound by rule 4 of `bind` to the old default), a new
  revision with the new provider, through the same plan as `POST /api/charts/change` (one per instance).
- A need that pins its provider (one candidate, a `model`, an owner's pick of rule 0) or says `reuse: "ask"` is left
  as it is and listed in `kept` with why.
- A failure is reported per instance (`failed`); the instances already changed keep their new revision. `409 Stale`
  when the digest of the plan no longer holds.

**Removing a connector** goes through the chart's removal (`POST /api/charts/remove`), refused while its connection's
`usedBy` is not empty (`409 InUse`, the instances listed). Section 6 landed with the accounts page; its final shape is
under "Changes during comment".

### 7. What a chart uses (`uses` on a catalog row)

A catalog row (`GET /api/charts`) gains, for a store card's "Uses" line:

```
uses: [
  { need: <need id>, kind: <need kind>, provider?: <provider id>, connected: boolean, optional?: true }
  | { chart: <chart id>, connects: "channel" | "source" | "account", connected: boolean, optional?: true }
]
```

Each need, in the chart's order, with the provider it goes with on this machine (`bind`: bound, to connect or
preselected), `connected` when it is bound with nothing left to connect and, for a provider a chart puts on the
machine, that chart installed; then each chart of `requires.charts` that is a connector, `connected` when it has a
release on this machine. Pure (`usesOf`, `core/charts/listing.ts`); the server fills it in `GET /api/charts`.

## Rules

| Id | Level | Says | Fix |
|---|---|---|---|
| `chart.connects` | error | `connects` is malformed: an unknown key, a kind outside the list, no direction for a channel or a source, a direction twice, one its kind does not have, any direction on an account, `connects` on a chart that is not a module or of scope project | write `{ "kind": "source", "directions": ["read"] }` on a module chart; an account says only `{ "kind": "account" }` |
| `spaces.channels` | error | a space's `channels`: more than 8, a provider that is not a channel or listed twice, `uses` empty, twice or outside the provider's directions, a layout the provider does not have | let the server write the file: `alta space channel` |
| `system.connection` | error | the document's `connections`, or a todo's `connection`, malformed (section 4) | fix the server that wrote it |
| `system.setup` | error | the document's `setup` malformed (section 5) | fix the server that wrote it |

## Compatibility

- `connects` is optional: a chart without it is valid and listed as before. A chart that says it is refused by an
  older validator (unknown key): the charts of this repository change with the engine.
- `channels` is optional in the spaces file; an older server refuses a file that has it, and only the server writes it.
- `connections` and `setup` are required in `alta.system/1`: the server and the demo document write them, every
  reader of the repository reads them; a document written by an older server is refused, and the next guard round
  writes a new one.
- The catalog no longer lists the connectors as cards. The add drawer of a chart (`#charts/<chart>/add`) still opens
  for a connector.

## Security and privacy

- `connects` widens nothing: it changes where a chart is shown, never what it does; its consent step is the same.
- The document's connections hold ids, titles, statuses and instance ids: never a token, an account, an address, a
  group's or a site's address. A space's sites are counted, never named. `detail` is refused when it looks like an
  address or a token.
- `POST /api/spaces/<space>/channels/<provider>` writes a choice, never a secret; it is gated by `install`.

## How it is shown

Later pages: the store lists what adds a capability, each card with its "Uses" line from `uses`; the settings list the
channels, sources and accounts from `connections`, each with what uses it (`usedBy`), who set it up (`from`), its
health, and what it is used for (`directions.uses`, `spaces[].channels`); the menu hides Setup when `setup.done`.

## Alternatives

- **A category `connector`.** Categories are a closed list for finding a chart; a connector would still be listed, and
  its kind and directions would have no place.
- **The connections computed by the page** from the releases and the catalog: a page never computes the machine's
  state (alta-system-1).
- **`alta.system/2`.** The document is alpha and every reader is in this repository; earlier additions stayed `/1`.
- **The channel's use on the release** (per instance): what Telegram is for is the owner's choice for a space, not one
  chart's.

## Implementation and examples

- **Format**: `core/charts/connects.ts` (`connects`, `chart.connects`), `core/charts/needs.ts` (`CONNECTION_KINDS`,
  `DIRECTIONS`, `KIND_DIRECTIONS`, `NEED_CONNECTION`, `CHANNEL_LAYOUTS`, `Provider.directions`, `Provider.layouts`),
  `core/charts/listing.ts` (`listed`, `connects`, `uses`, `usesOf`), `core/spaces/spaces.ts` (`channels`,
  `channelsProblems`, `spaces.channels`), `core/system/connections.ts` (`connectionRows`, `todoConnection`,
  `setupState`, `system.connection`, `system.setup`), `core/system/document.ts`. SDK rules, schemas, descriptions; the
  JSON schemas and the reference regenerated.
- **Server**: `server/system/document.mjs` (the rows, the todos' connection, the setup and its state file),
  `server/spaces/store.mjs` (`setChannel`), `server/routes/spaces.mjs`, `server/lib/releases.mjs` (`uses` in
  `GET /api/charts`), `alta space channel`.
- **Charts**: the connectors of section 1, each version bumped.
- **Examples and data**: `examples/chart-module/connector` (a connector chart), `examples/system/*.json`, the demo
  machine's document (`content/demo/system.demo.json`).
- **Tests**: `tests/connections.test.ts`, `tests/connections-server.test.ts`, `tests/cli-space.test.ts`.

## Open questions

1. ~~WhatsApp is not a provider of the table.~~ Answered: see "Changes during comment", WhatsApp, Slack and Discord.
2. A connector chart that several charts require: should removing the last user offer to remove it?

## Changes during comment

Section 6 as it landed with the accounts page ([alta-system-1](../docs/standards/alta-system-1.md) §3d,
[runs-routes-checks](../docs/standards/runs-routes-checks.md), Routes):

- **`defaults` in `alta.system/1`**: one row per kind of account (every need kind but `channel`, whose default is the
  channel's own page) with its `provider` (the owner's answer, else the `default` space's binding, else what is bound already: the system chart's provider of the kind, else the one every need of the kind has), a mind's `tier`,
  the needs that `follow` it and those that keep their `own` with `why` (`pinned`, `ask`, `space`, `picked`); rule
  `system.defaults`. A page reads these rows; it computes nothing.
- **The agreement carries `revisions`** (`{ <instance>: <revision> }` as the plan listed them) instead of a digest:
  each instance's revision is what a per-chart change already checks (`409 Stale`), and the set of instances is
  compared too. Simpler to state and to test than a hash of the plan.
- **The plan answers more**: `choices` (what this host can take, the current one marked, those it cannot with why),
  `signins` (the new provider's, when not connected yet), `refused`, `was` (what left the machine through the old
  provider), `kept` with `unfit` and `refused` besides the document's reasons; `widens` is left out (each instance's
  own plan says it).
- **The answers file gains the keys** `browser`, `speech` and `transcription` (`ownerAnswer`, `ownerFromAnswers`), so a
  default of every kind of account can be written.
- **After the agreement**, the server plays each changed instance's steps the owner already agreed to; a sign-in left
  is a todo of the document. A demo server plans from its document and refuses the agreement (`403 Demo`).
- **`alta system bind <kind> <provider>`** says the plan and agrees (`--yes` without asking).
- **A catalog row's `update`** (`due` or `pinned`) says a newer version waits, for the store's Updates tab.

WhatsApp, Slack and Discord (open question 1), as they landed with their pages in System › Channels:

- **Three channel providers of the table**, carried by the bound runtime (OpenClaw's own channels, one account each
  per machine; the engine's word `none`, so never the answers file's `channel`, `ownerAnswer`): `whatsapp` (a linked
  device of the owner's number, by a QR code shown in the page from the runtime's own QR login and renewed
  until scanned; no token; the number's chat with itself talks with
  the agents, anyone else waits for a pairing code), `slack` (Socket Mode: the app's bot token and app-level token
  typed in the card, then the owner's pairing code) and `discord` (the bot's token typed in the card, then the owner's
  pairing code). Each `talk` and `read`, no layout.
- **`channel.connect` gains `app_token`** (a secret, Slack only) and the channels `slack` and `discord`; a sign-in step
  asks only the secrets its channel takes, each by its name in the service. The first connection adds the runtime's
  plugin for the channel (`openclaw plugins install @openclaw/<id>`, from its catalog: `clawhub.ai`,
  `registry.npmjs.org`), then each token goes on standard input into the runtime's secret store, the config holding a
  reference. `channel.pair-approve` takes the same channels.
- **The announced chart `slack` is gone**: Slack is a provider of the table, not a connector chart.
