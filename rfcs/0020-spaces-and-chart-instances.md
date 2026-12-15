# RFC 0020: Spaces, and a chart installed once per space

| | |
|---|---|
| State | draft |
| Format | `alta.spaces/0.1` (new); `alta.chart/0.1` (`space`, `mcp.<server>.share`, render marks `space` and `space_title`, new); `alta.system/1` (`spaces`, `releases[].space`, `todo[].space`, object ids); `alta.event/0.1` (`space`, new); `alta.run/0.1` (`space`, new); `alta.runtime/0.1` (`Owner.space`, runtime names, `RenderInput.alta`, `RenderInput.instanceAgents`, `McpInput.agents`); `alta.grants/0.1` (`space`); Alta's own MCP server registered per instance (executors `alta.connect`, `alta.disconnect`, check `alta-mcp`, new) |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

An owner runs several separate activities on one Mac, each with its own agents: one that speaks for the activity,
others that do the work, each from its own chart. Today a machine has one of everything:

- A chart is installed once per machine: "One version of a chart id is installed at a time" (alta-chart-0.1 §7,
  rule 1), its release record is `~/.local/state/alta/charts/<id>/release.json` (§14), and the machine's document
  refuses two releases with the same `chart` and `target` (alta-system-1 §3, `system.id`). The same writer chart cannot
  serve two activities with two sets of values.
- An agent's name in the runtime is its chart's `agents[].id` (`runtimes/openclaw/exec/agent-chart.mjs`: `openclaw
  agents add <agent>`, workspace `<home>/workspace-<agent>/`), and "two installed charts never own the same one"
  (alta-chart §9, "One owner per object"). A second install of the chart is refused (`ObjectOwned`).
- An event (alta-event-0.1 §1), a run (alta-flow-0.1 §6), an owner label (alta-runtime-0.1 §3.2) and an object id of
  the machine's document (alta-system-1 §5) say which chart, never on behalf of which activity.
- The owner's default provider per kind is one per machine (alta-chart §4a, `bind` rule 4), and so is the channel.

So nothing can say "this agent works for this activity and only this one", and nothing keeps one activity's agents,
events and files away from another's. The file the owner wanted to write: install `social-posts` twice, once for each
activity, each with its own values, its own browser sessions and its own place to talk.

## Proposal

### 1. Words

| Word | Meaning |
|---|---|
| space | a named partition of the machine: its chart instances, its knowledge (RFC 0021), its connections, its place to talk |
| chart instance | one install of a chart release in one space; "instance" alone (the flow standard's instance, one run of a step, alta-flow-0.1 §1, is written "step instance") |
| machine scope | what is installed once per machine and belongs to no space: the system chart, runtimes, modules, packages, skills |
| lead | the role of the one agent of a space that speaks for the space to the owner |
| member | every other agent of a space: one that holds no role, or a role other than `lead` |
| role | a word a chart gives one of its agents in its space: `lead`, or a word of the author's (`marketing`); `space.roles`, apart from `agents[].role` (§4) |

The protocol never says what a space is for. "Company" is the owner's word, never a field or a value. These words mean
the same in RFCs 0021 to 0023, which take them from here, with four more: **knowledge**, **profile**, **block** and
**document** are RFC 0021's (a space's profile of blocks, and its documents), **decision** is RFC 0022's, and
**thread** RFC 0023's. "Profile" alone is always the space's; the runtime's (alta-runtime-0.1 §2.3) is written
"runtime profile", a browser's "browser profile". "Document" alone is always a document of a space's knowledge;
`alta.system/1` is always "the machine's document".

### 2. A space, and where its files live

```
SpaceId: ^[a-z][a-z0-9-]{1,31}$, with no "--" and no "-" at the end
         reserved: machine (the machine scope), all, any, member, spaces, charts; default (below) always exists
```

The spaces are one file, written only by the server, atomically, mode 600: `~/.config/alta/spaces.json`.

```
Spaces { format: "alta.spaces/0.1", spaces: Space[] }        1 to 16 spaces; the first is "default"
Space {
  id: SpaceId                      never changes once written
  title: string                    the owner's own name for it: one line, 1 to 60 characters, shown as written
  createdAt: ISO date
  bindings?: { <need kind>: <provider id> }   the space's default provider per kind (section 9)
  talk?: Talk[]                    its channel groups, 1 to 4 (section 8)
  sites?: { host, at: ISO date }[] the sites signed in to in the space's browser (section 9)
}
```

```json
{ "format": "alta.spaces/0.1",
  "spaces": [
    { "id": "default", "title": "This machine", "createdAt": "2026-03-02T09:00:00Z" },
    { "id": "atelier-nord", "title": "Atelier Nord", "createdAt": "2026-12-14T10:12:00Z",
      "bindings": { "channel": "telegram" },
      "talk": [{ "id": "main", "title": "Atelier Nord", "provider": "telegram", "for": "all" }],
      "sites": [{ "host": "www.instagram.com", "at": "2026-12-14T10:40:00Z" }] }
  ] }
```

Every file of a space is under a folder named by its id, and only there:

```
~/.config/alta/spaces.json                                    the spaces (above)
~/.local/state/alta/spaces/<space>/charts/<chart>/release.json        an instance's release record (alta-chart §14)
~/.local/state/alta/spaces/<space>/charts/<chart>/releases/<n>.json   its history
~/.local/state/alta/spaces/<space>/charts/<chart>/alta-token.json     the hash of its token for Alta's server (§6)
~/.local/state/alta/spaces/<space>/threads.json                       whether its threads are paused (RFC 0023)
~/.local/share/alta/spaces/<space>/knowledge/                 what the space knows (RFC 0021)
~/.local/share/alta/spaces/<space>/threads/                   the threads between its agents (RFC 0023)
~/.local/state/alta/flows/spaces/<space>/<flow id>/           a flow an instance added (section 7)
~/.local/share/archive/<date>/spaces/<space>/                 what a removal puts away (section 10)
```

The release records of the machine scope stay where they are (`~/.local/state/alta/charts/<chart>/`, with its
`alta-token.json`). RFCs 0021 to 0023 keep their files only under these folders. The kept copies
of a chart's versions (`~/.local/share/alta/charts/.versions/<id>/<version>/`) are shared: two instances of one version
are the same files. `spaces` becomes a reserved flow id, like `runs` and `uploads` (alta-flow §7).

**The single-space machine.** `default` exists on every machine: the server writes it on first start (title "This
machine" / « Cette machine », which the owner may rename) and never removes it. A machine where the owner never made
another space has one space, and every route, command and page that takes a space takes `default` when none is given.
With two spaces or more, a route that installs a chart of space scope without `space` answers 400 `SpaceMissing`.

### 3. A chart instance

**Scope.** A chart says whether it is installed per space or once per machine, in a new top-level field:

```
space?: {
  scope?: "space" | "machine"      default "space" for kinds agent and team, "machine" for every other kind
  roles?: { <role>: <agent id> }   1 to 4; role ^[a-z][a-z0-9-]{1,31}$, no "--"; "lead" is the only word with a meaning
  requires?: <role>[]              roles another instance of the same space must hold before this one installs
  uses?: "mcp:<server>"[]          a shared MCP server of the space another instance declares (section 9)
}
```

Kinds `system`, `runtime`, `package` and `skill` are always `machine`; `module` and `content` may say `space`; a chart
that lists `services` (one owner per port and label on a machine, alta-chart §9) or `hooks` is `machine` (rule
`chart.space`). With no `scope`, an agent or team chart whose agents allow a machine-wide MCP server (`gbrain`, §6) is
`machine` too, so that a chart written before spaces stays valid; with `"scope": "space"` it is refused
(`chart.space-cross`).

**Identity.** An instance is `<space>/<chart>`, written so in routes, the command line and the machine's document
(`atelier-nord/social-posts`); a chart of the machine scope is `machine/<chart>`. A space holds one instance of a chart
id at most: alta-chart §7 rule 1 becomes "one version of a chart id per space, and one in the machine scope".

**The release record** of an instance (alta-chart §14) keeps its shape and gains `space` (a space id, or `machine`):
its values, bindings, conditions, render values, revision and history are the instance's own. `requires.charts` is
resolved in the scope of the chart required: `flows-inngest` once on the machine, a chart of space scope in the same
space; a machine chart that requires a chart of space scope is refused (`chart.space`).

**Routes and commands.** Every `/api/charts/*` route that takes `{ id }` takes `space` too; `alta install <chart>
--space <id>`, `alta status --space <id>`, `alta uninstall <chart> --space <id>`. The spaces themselves:

```
POST /api/spaces                      { id, title }   201 { space }     capability install; 409 SpaceExists
POST /api/spaces/<space>/title        { title }       200 { space }
POST /api/spaces/<space>/remove/plan  {}              200 { plan }      read only (section 10)
POST /api/spaces/<space>/remove       { digest }      200 { removed }   capability install; 409 Stale
alta space add <id> --title "<title>" | alta space list | alta space rename <id> "<title>" | alta space remove <id>
```

Behind the token and the exact Host and Origin checks, like every route; a demo server refuses them (403). Every route
about one space is under `/api/spaces/<space>/` (RFC 0021 adds `profile` and `documents` there); a route that lists
across spaces takes `?space=<id>` (`/api/events`, `/api/flows`, RFC 0022's `/api/decisions`, RFC 0023's `/api/threads`).

### 4. Roles: lead and members

A chart gives a role to one of its agents with `space.roles`. A role is held by one agent of a space at most: the
consent of an instance whose role another instance of the space holds is refused before anything is written (409,
reason `RoleTaken`, naming the holder). An agent that holds no role, or a role other than `lead`, is a member;
`member` is never given as a role (it is reserved: a peer of RFC 0023 may say `member` for "any member").

`lead` says one thing in this standard: this agent speaks for the space to the owner. Its channel binds to the space's
group for the lead (§8); a member's agent that writes on a channel is flagged by RFC 0022 (`chart.owner-channel`),
whose budget counts what the engine sends the owner. Which roles open threads with which is RFC 0023's. The other
words are the author's: they name an agent so that another chart can address it by role rather than by chart (RFC
0023, `role:<role>`), and mean nothing to the engine. `space.roles` is apart from `agents[].role` (alta-chart-0.1 §9,
`AgentRole`, a closed list of an app's characters, `AGENT_ROLES` in `core/platform/entities.ts`), which this RFC
leaves alone; RFCs 0021 to 0023 never mean `agents[].role` by "role".

`space.requires: ["lead"]` greys the chart in the catalog of a space with no lead, never hidden: condition `Blocked`,
reason `RoleMissing` (new, alta-chart §14). Removing an instance whose role another instance requires is refused
until that one is removed (409, `RoleNeeded`), as alta-chart §7 rule 5 does for `requires.charts`.
`social-posts/chart.json`, shortened (`support`, `external` and its sources left out):

```json
{ "schema": "alta.chart/0.1", "id": "social-posts", "version": "0.1.0", "kind": "agent",
  "title": { "en": "Social posts", "fr": "Publications sociales" },
  "summary": { "en": "Writes the posts of the week and prepares them.", "fr": "Écrit les publications de la semaine et les prépare." },
  "author": "Example", "license": "MIT", "price": "free", "origin": "community", "locality": "cloud",
  "space": { "roles": { "marketing": "writer" }, "requires": ["lead"] },
  "needs": { "mind": {}, "channel": {}, "browser": { "sites": ["www.instagram.com"] } },
  "values": { "style": { "kind": "text", "label": { "en": "Style of the posts", "fr": "Style des publications" }, "max": 80 } },
  "agents": [{ "id": "writer", "name": { "en": "Posts writer", "fr": "Rédaction des publications" },
    "files": ["SOUL.md", "AGENTS.md"], "model": "need:mind", "channel": "need:channel",
    "permissions": { "tools": { "allow": ["fs.read", "fs.write", "web.browse", "mcp.alta.event_emit"],
                                "deny": ["shell.run", "secrets.use"] }, "channels": ["need:channel"] } }],
  "events": [{ "name": "post.ready", "title": { "en": "A post is ready", "fr": "Une publication est prête" }, "needs": ["post"] }],
  "parts": [{ "id": "writer", "do": "agent.create", "args": { "agent": "writer" }, "undo": "archive",
              "proof": [{ "type": "agent", "id": "writer" }] }],
  "proofs": { "ready": [{ "type": "agent", "id": "writer" }] },
  "capabilities": ["install"], "requires": { "alta": ">=0.2.0" } }
```

`SOUL.md` may say "the posts of {{space_title}}": two render marks are added to the closed list (alta-chart §9,
"Render marks"), `space` (the id) and `space_title` (the title when the revision is recorded), both always known.

### 5. Names in the runtime

The runtime knows no space. The server gives each object of an instance its **runtime name**:

| Scope | Runtime name of an agent, an automation key, an MCP server | Workspace (OpenClaw) |
|---|---|---|
| machine, and the space `default` | the id as written (`writer`) | `<home>/workspace-writer/` |
| any other space | `<space>--<id>` (`atelier-nord--writer`) | `<home>/workspace-atelier-nord--writer/` |
| Alta's own MCP server of an instance (§6), in every scope | `alta-<10 hex of sha256("<space or machine>/<chart>")>` (`alta-3f9a0c71e2`) | none |

- Unambiguous by construction: a space id has no `--`, and an agent id, an automation key, an MCP server id, a role
  and a flow id may no longer hold one (rule `chart.name-dash`). The bare names (the machine scope and `default`)
  form one set: "One owner per object" holds across both, as today; each other space is a set of its own.
- The chart still names its own ids: a part's `{ "agent": "writer" }`, a check's `agent { id: "writer" }`, an
  automation's `agent`, a tool `mcp.linear.list_issues`. The server resolves them to runtime names before it routes
  a step (as it resolves `need:` words, alta-chart §4a), so an adapter receives `agent: "atelier-nord--writer"` and
  tools naming `mcp.atelier-nord--linear.list_issues`.
- **The owner label** (alta-runtime §3.2) becomes `Owner { chart, revision, space? }`, `space` absent for the machine
  scope. The adapter writes and returns it as it does today; the sync of the machine's document matches an object to the
  release of the same space and chart.
- **The adapter's grammar** of an agent name widens from `^[a-z][a-z0-9-]{0,31}$` to `^[a-z][a-z0-9-]{0,63}$`: 64
  characters in all, the space id and `--` included, OpenClaw's own limit on an agent id and on a key of
  `agents.entries` (it keeps the first 64 characters of a longer id and says nothing). A chart's own MCP server in a
  space is `<space>--<id>`, 30 characters at most (OpenClaw cuts a server's part of a tool's name to 30, so a longer
  name's allowlist matches nothing); Alta's own server keeps `alta-<10 hex>` (15). An install whose runtime names would
  not fit is refused before anything is written (409 `NameTooLong`, the names and their lengths): the owner chooses a
  space with a shorter id. `OBJECT_NAME` of `observe` already takes 128 characters.
- `RenderInput`, `McpInput`, `automation.set` and a skill install keep their fields; `agent`, `key` and `name` carry
  the runtime name, `owner` the label with its space. `RenderInput` gains `alta?: string`, the runtime name of the
  instance's Alta server (§6). No verb is added.

### 6. What a space bounds

An agent of a space reaches what its space holds and nothing of another space:

- **Files.** `fs.*` stay inside its workspace (alta-runtime §6). Its space's knowledge and threads are reached only
  through Alta's own MCP server (below), never by a path.
- **Alta's own MCP server, one registration per instance.** This is the one way Alta knows who calls a tool, for every
  tool Alta serves to agents: the events (`event_emit`, `event_names`, alta-event-0.1 §7), the knowledge (RFC 0021)
  and the threads (RFC 0023). The owner's server serves them all over MCP (streamable HTTP on the loopback,
  `server/alta-mcp/`). Each instance whose agents allow one of them (`mcp.alta.<tool>`, or an Alta tool its RFC maps
  to this server) gets a generated part `alta` (executor `alta.connect`, capability `install`), before its own parts.
  It calls `mcp.set` (alta-runtime §3) with `http` (`http://127.0.0.1:<the server's port>/mcp`, the port the machine
  keeps from launch to launch, alta-server-0.1 "The kept port", header `Authorization:
  Bearer` + a secret) under the instance's runtime name of §5, and a token made for that instance (32 random bytes),
  given once in `ctx.secrets` and kept in the runtime's secret store like any MCP secret (alta-chart §10a); the server
  keeps only its hash (`alta-token.json`, §2). **The token tells the server the space and the instance**; no tool
  takes a space or a chart, so no call can name another space. At `agent.render` the adapter writes, for every unit of
  the server `alta` (`alta__event_emit`, and the units its manifest maps Alta tools to), the instance's server instead
  (`RenderInput.alta`): an agent's allowlist switches on its own instance's units only, and the runtime's per-agent
  tool switches keep it from another instance's. Its proof is the check `alta-mcp {}` (the runtime holds the server,
  the server holds a token for the instance); `alta.disconnect` takes it away with the instance and the token stops
  working at once. A chart of the machine scope gets one too: its token names no space, its events carry none, and the
  tools of RFCs 0021 and 0023 refuse it.
- **Which agent calls.** The token names the instance, not the agent. A tool that records an author (RFC 0021's
  `knowledge.write` and `knowledge.propose`, RFC 0023's `thread.open` and `thread.read`) takes `as?: <agent id>`,
  required when more than one agent of the instance allows that tool; the server checks that it is an agent of the
  instance that allows the tool, and records it as given. So agents of one instance that allow the same tool can speak
  as one another through it (never as an agent of another instance or space): an author who wants an agent kept apart
  gives the tool to that agent only (open question 3). RFCs 0021 to 0023 add no identity scheme of their own.
- **It is the system chart's.** Alta's server belongs to the chart `alta-os`, which every machine has, not to the
  module `flows-inngest` (alta-event-0.1 §7 today): the tools need no Inngest, and `flows-inngest` stops declaring
  `from: { alta: "events" }`. What does need Inngest is a flow started on an event (alta-flow §3.1, §8 `start.event`).
  The tools answer only while the owner's server runs; otherwise they answer "the machine's server is not running"
  and the proof fails (open question 6).
- **Shared stores of the machine.** A chart of space scope may not name an MCP server a machine chart registers for
  every agent (`gbrain`, the machine's memory) (`chart.space-cross`, error): what it would read was written by agents
  of every space. The space's knowledge (RFC 0021) is the store of a space.
- **Other agents.** `agent.start`, `agent.send` and `agent.wait` (alta-runtime §6, column Multi) are meant for the
  agents of one chart (capability `multi-agent`). On a machine of one space they are as today. Once a second space
  exists, an adapter gives them only where the runtime limits their targets to the instance's runtime names (RFC 0023
  §10), else they are narrowed in every space, `default` included (`RuntimeDegraded`): an agent of `default` could
  otherwise reach `atelier-nord--writer`. Agents of two instances talk through threads (RFC 0023), never these tools.
- **A database.** The need `database` (RFC 0015) gives one database per instance (`<space>_<chart>`, `-` written `_`).
- **What is not bounded.** Every agent runs as the same user of the same machine. An agent of a space chart that
  runs programs (`shell.run`; with `exec.mode: "allowlist"`, origin `alta` only, alta-chart §8) runs them as the owner
  and can read every space's files: it is allowed, the consent says so ("How it is shown") and the risk takes
  `risk.space-shell` (high).

### 7. Events and runs carry the space

**The event** (alta-event-0.1 §1) gains one field of the envelope:

```
Event { schema, id, name, at, source, space?: SpaceId, data }     space absent: the machine scope
```

`space` is never a fact: a key `space` in `data` is refused. The emitter sets it, from:

| Who says it | Its space |
|---|---|
| a run (alta-event §3) | the run's `space` |
| a mission | the space of the agent sent |
| an agent, with `event_emit` | the space its instance's token names (section 6) |
| a program | `--space <id>` of `alta-event emit`, `space` of `POST /api/events`, `{ space }` of `emit` of the SDK; a script step of a run gets `ALTA_SPACE` in its environment, and the command and the SDK take it when none is given |

A `chart.<chart id>.<name>` event with a space is accepted only when that chart has an instance in that space; a
space no longer in the spaces file is refused. Inngest receives `space` beside `source` in the event's data. `alta-event
list --space <id>`, `GET /api/events?space=<id>`.

**The run** (alta.run/0.1, alta-flow §6) gains `space?` (absent: the machine scope). A flow an instance adds
(`flow.add`) is kept at `flows/spaces/<space>/<flow id>/`; its runs carry the instance's space, its agent steps name
the instance's agents, and its `on` hears only events of its space (Inngest's filter adds `event.data.space`). A flow
of the machine scope hears every event, as the owner's own. The flows API (alta-flow §12) gives `space` on every run,
flow and asking row (`AskingRow.space?`), and `GET /api/flows?space=<id>` filters; the queue of RFC 0022 reads it from
there. A flow that starts on an event, of the machine or of a space, needs Inngest (`start.event`, alta-flow §8).

### 8. The place to talk

A space has 1 to 4 **channel groups**, its `talk`:

```
Talk { id: ^[a-z][a-z0-9-]{0,31}$, title: string, provider: <channel provider id>, for: "lead" | "members" | "all" }
```

- Each group is connected once, with the steps its provider's row generates (`channel.connect`, then
  `channel.pair-approve`), run for the space; the adapter keeps the group under the runtime name `<space>--<talk id>`
  (`bind { kind: "channel", provider, args: { group } }`, alta-runtime §3). The group's own address stays in the
  runtime, never in the spaces file, a release or the machine's document.
- A channel need of an instance is bound to a group of its space: the lead's agents to the first group `for` `lead`
  or `all`, a member's to the first `members` or `all`. The need step shows it and "change" lists the space's groups.
  The release keeps it in a new field `talk: { <need id>: <talk id> }`.
- With no `talk`, its channel needs bind as today (the owner's default), and the step says the messages go to the
  machine's channel. `inbox` needs nothing to connect; the inbox shows a message with its space.
- An adapter that cannot keep several groups of one provider answers the bind `unsupported`; a second group of that
  provider is then refused with the reason.

### 9. Connections shared by a space

What a space has signed in to once, its instances use, and no instance of another space sees:

- **Defaults per kind.** `bind` (alta-chart §4a) reads the space's `bindings` before the owner's default: rule 4
  becomes "the space's choice, else the owner's choice". The answer of a need step of the lead's instance becomes
  the space's default of that kind (as a system chart's answer becomes the owner's, alta-chart §14).
- **A browser per space.** A browser provider keeps one browser profile per space (`agent-chrome`: a Chrome profile of
  the space's own; `vm-chromium`: one per space). A site step (alta-chart §4a, "A browser and its sites") is done once
  per space: when the owner says a site is signed in, the server adds it to the space's `sites`, and the site step of
  every other instance of the space for that host is done. The proof stays the owner's word in this version.
- **A shared MCP server.** `mcp.<server>.share: "space"` (new, alta-chart §10a): the server is registered once per
  space, under `<space>--<server>`, with its secrets asked once; it belongs to the space, not to the chart. Another
  instance uses it by `space.uses: ["mcp:<server>"]`, and its agents may name `mcp.<server>.<tool>` within its
  `tools`; with no instance that declares it in the space, the chart is `Blocked`, reason `ConnectionMissing` (new).
  An instance that declares the same server id with another `from`, `args`, `env`, `headers` or `secrets` is refused
  at consent (409 `ConnectionDiffers`). The server is taken away with the last instance that declares or uses it.
  Alta's own server is never shared: it is registered per instance (section 6).
- **Accounts of sign-in tools are not split.** A `signin.cli` tool (`gh`, `wacli`, …) and `connector.connect` keep
  one account per machine; a mind's subscription is the owner's. A chart whose account must differ per space
  connects it through an MCP server with its own secret (per instance, or shared by the space). Splitting a sign-in
  tool per space is left to a later RFC (Open questions).

### 10. Removal

- **An instance**: its removal plan (alta-chart §15), with `space`. Refused while it holds a role another instance
  requires (`RoleNeeded`). A shared server it declares and another instance uses stays (its undo left out, as `keep`
  does for an owned object, §9). Its Alta server goes (`alta.disconnect`); what the other RFCs keep of it: the
  knowledge it wrote stays the space's (RFC 0021 §9, `NoDeclarer`), its waiting threads close as `stopped` and stay
  in the space's folder (RFC 0023 §9), its standing agreements end and its open decisions close as `gone` (RFC 0022).
- **A space**: `POST /api/spaces/remove/plan` computes, read only, the removal plan of each instance (members first,
  the lead last), then the space's own steps: each shared MCP server taken away, each channel group unbound, the
  database of RFC 0021's search by meaning dropped (rebuilt from the documents if needed), the browser profile and the
  space's folders (its knowledge and threads with them) moved to `~/.local/share/archive/<date>/spaces/<space>/`.
  Each step keeps
  its own plan card and the owner's yes; the space leaves the spaces file once its last step is done. Nothing an
  agent or the owner wrote is deleted. `default` is never removed (its instances may be).

### 11. The machine's document

`alta.system/1` gains the spaces, and every release, todo and object says its space:

```
spaces: [ {
  id: SpaceId, title: string
  sync, health                            the worst of its releases', in the roll-up order of §3; unknown with none
  roles: { <role>: { chart, agent } }     who holds each role an instance of it declares
  missing?: [ { chart, role } ]           a role an instance requires and no instance holds
} ]                                        default always listed, first
releases[].space: SpaceId | "machine"     required
todo[].space:     SpaceId | "machine"     required
object id: <target>/<space or machine>/<chart>/<kind>/<local id>    mac-mini/atelier-nord/social-posts/agent/writer
```

`system.id` refuses one chart listed twice in one space and target (no longer on one target). A page shows a space's
state, lead, missing roles and todos from the machine's document, never from the spaces file. What it never holds (§8)
is unchanged: no group address, no site session, no text of the knowledge (RFC 0021 adds the states a page needs).

**The grants file** (alta-chart §13) gains `space` on a grant (absent for the machine scope): a grant allows one repair
of one instance. The guard loop, repairs and alerts read instances as they read releases.

### Not proposed

- Two instances of one chart in one space; moving an instance (remove it, install it in the other space).
- A space spanning targets, or a runtime install (runtime profile) per space (Alternatives).

## Rules

| Id | Level | Says | Fix |
|---|---|---|---|
| `chart.space` | error | `space` is malformed: an unknown key or scope, `space` scope on a system, runtime, package or skill chart or with `services` or `hooks`, a role that is not a word, more than 4 roles, a role naming an unknown agent, one agent with two roles, `requires` naming a role the chart holds, `roles`, `requires` or `uses` on a machine chart, a `uses` that is not `mcp:<server>` | Write `"space": { "roles": { "lead": "<agent id>" } }` on an agent or team chart, or `"scope": "machine"` without roles |
| `chart.space-cross` | error | a chart of space scope names a machine-wide MCP server (`gbrain`); a machine chart says `share` | Use the space's knowledge tools (RFC 0021); `share` only on a chart of space scope |
| `chart.mcp-alta` | error | (widened) as today, and an `mcp` server id that starts with `alta-`, or an agent that names `mcp.alta-<…>.<tool>` (an instance's runtime name of Alta's server) | Name `mcp.alta.<tool>` or the Alta tool; the server resolves it to the instance's |
| `chart.name-dash` | error | an agent id, automation key, MCP server id, role or flow id holds `--` | Write one dash: `--` separates a space from a name in the runtime |
| `spaces.format` | error | the spaces file: its `format`, a title (one line, 1 to 60), a date, `bindings`, `talk`, `sites`, more than 16 spaces, `default` missing or not first | Let the server write the file; `alta space` changes it |
| `spaces.id` | error | a space id outside the grammar, reserved, holding `--`, or listed twice | Choose another id |
| `system.space` | error | the document's `spaces`: its shape, a space listed twice, `default` missing, a release, todo or object of a space not listed, a role whose holder is not a release of that space, a role held twice, a space's axes that are not the roll-up of its releases | Fix the server that wrote it (`checkSystem`) |
| `system.id` | error | as today, with the scope segment of the object id and uniqueness per space | unchanged |

Each has its fix and its anchor on the errors page (`packages/sdk/src/rules.ts`). `chart.mcp-tool` counts a server of
`space.uses` as declared; `chart.render-name` takes `space` and `space_title`. `alta lint` detects the spaces file by
its `format` (`checkSpaces`, `core/spaces/spaces.ts`). The event validator (`checkEvent`) refuses a malformed `space`
and a key `space` in `data`. New condition reasons, with words in `content/copy/<lang>/conditions.json`: `RoleMissing`,
`RoleTaken`, `ConnectionMissing`. New refusals: `SpaceMissing`, `SpaceExists`, `RoleNeeded`, `ConnectionDiffers`,
`ScopeChanged`. New risk reason: `risk.space-shell` (high). New executors `alta.connect`, `alta.disconnect` and check
`alta-mcp`, in code (`server/alta-mcp/`).

## Compatibility

Not additive, and migrated once:

- **Charts.** A chart without `space` stays valid: an agent or team chart is of space scope, every other kind of the
  machine scope. A chart that uses `space`, `share`, the new render marks or a role sets `requires.alta` to the first
  version that reads them (older readers refuse the key, `chart.unknown-key`). An id with `--` (none in this
  repository) becomes an error. Changing `scope` in a new version is refused as an upgrade (409 `ScopeChanged`):
  remove, then install.
- **The machine, once, at the first start of a server of this version** (`migrateSpaces`, idempotent): it writes the
  spaces file with `default`; moves each release record of space scope with its history from `charts/<chart>/` to
  `spaces/default/charts/<chart>/` and adds `space`; rewrites the guard's object keys to the new ids. Runtime objects
  are not touched: `default` keeps bare names, so no agent, workspace, session or automation is re-created. An owner
  label with no `space` is read as the release of that chart in `default` or the machine scope, whichever exists, and
  is written with its space at the next render. The single `alta` server `flows-inngest` registered is taken away
  once each instance whose agents allow `mcp.alta.*` has its own (`alta.connect`, then `agent.render` with
  `RenderInput.alta`): one upgrade of `alta-os`, then of `flows-inngest`, which no longer declares it (the owner of
  the object changes, `core/charts/owners.ts`). A chart that required `flows-inngest` only for the events tools no
  longer needs to.
- **Readers.** The machine's document, the event, the run and the grants file change shape: the apps and the CLI of this
  repository move with the change; no older reader is supported (the project's rule while it is built).
- **Widening.** A new role, `requires`, `uses` or a shared server is a widening (alta-chart §8): the consent again.

## Security and privacy

- **The owner chooses the space**, at install; a chart cannot name a space, see another space's id, or choose its
  runtime names. An agent's space comes from its instance's token for Alta's server (§6) and from its runtime name,
  both set by the server, never from a tool's argument or an event's data. Within one instance, the agent named by
  `as` is checked but not proven (§6, open question 3).
- **A malicious community chart** in one space cannot read another's knowledge or threads (their tools are bound to
  the space), say an event in another space, send to another space's agents (section 6), reach a shared server of
  another space, or take a role it was not given at consent. It can claim `lead`: the consent says so, and the owner
  sees it in the space. It cannot claim a role another instance holds.
- **Not a sandbox.** Spaces are partitions kept by the engine and the runtime's tool switches, not by the operating
  system: an agent allowed a full shell crosses them, and the consent says so.
- **What leaves the machine** is unchanged: a space adds no service. A shared server's account is said at the consent
  of the instance that declares it and of each that uses it.
- **What is revealed.** A space's title may name the owner's business: it stays in the spaces file (mode 600), the
  document behind the token and the agents' files that use `space_title`. Events and runtime names carry only the id.

## How it is shown

Interface text addresses nobody, in both languages:

| Where | English | French |
|---|---|---|
| a new space | "New space" · "Name" · "Spaces keep agents, files and connections apart." | « Nouvel espace » · « Nom » · « Les espaces gardent les agents, les fichiers et les connexions à part. » |
| the catalog | "Add to Atelier Nord" | « Ajouter à Atelier Nord » |
| consent, a lead | "Leads the space: the one agent that reports to the owner." | « Mène l'espace : le seul agent qui rend compte au propriétaire. » |
| consent, a role | "Takes the role marketing in Atelier Nord." | « Prend le rôle marketing dans Atelier Nord. » |
| `RoleMissing` | "Needs an agent that leads the space. Add one first." | « Demande un agent qui mène l'espace. En ajouter un d'abord. » |
| `RoleTaken` | "Another agent of the space already has this role: Director." | « Un autre agent de l'espace a déjà ce rôle : Directeur. » |
| a shared server | "Uses the space's MCP server instagram, connected by Director." | « Utilise le serveur MCP instagram de l'espace, branché par Directeur. » |
| Alta's tools | plan card: "Connect Alta's tools for Social posts in Atelier Nord" | « Brancher les outils d'Alta pour Publications sociales dans Atelier Nord » |
| a full shell | "Can read the files of every space on this machine." | « Peut lire les fichiers de tous les espaces de cette machine. » |
| a channel group | "Messages in the group Atelier Nord" | « Messages dans le groupe Atelier Nord » |
| removing a space | "Remove Atelier Nord: 4 charts removed, its files kept in the archive." | « Retirer Atelier Nord : 4 charts retirés, ses fichiers gardés dans l'archive. » |

With only `default`, nothing says "space": the catalog says "Add". `alta status` groups releases by space.

## Alternatives

- **A runtime install per space** (an OpenClaw runtime profile per space, alta-runtime §2.3). Hard walls, but one
  server serves one runtime profile, the owner would sign in to each mind and pair each channel once per space, and
  threads between spaces' agents would need nothing to refuse them. Kept for later as an option of a space.
- **One machine per space** (targets, alta-runtime §3.1). The owner has one Mac; only `local` is a target today.
- **A value `space` in each chart.** Every author writes it; release path, label and events stay one per chart.
- **A name for Alta's server readable by a person** (`alta-<space>--<chart>`, up to 70 characters). The hash keeps
  it short (15) whatever the ids; the owner never sees it.
- **One Alta server per space**, or one per feature (events, knowledge, threads). Per space, the server could not
  tell which chart calls (RFC 0021's chart blocks, RFC 0023's peers need it); per feature, three tokens and three
  registrations for one identity.
- **Prefixing every space, `default` included.** One rule, but every existing agent is re-created under a new name
  and loses its sessions. Bare names cost one set shared with the machine scope, which "One owner per object" guards.
- **The word.** "workspace" is the runtime's folder of an agent, "profile" a runtime install (written "runtime
  profile" here) and RFC 0021's set of blocks, "tenant" says a customer. "space" is already used in the SDK for a
  documentation space (`packages/sdk/src/rules.ts`, type `Space`); that type keeps its name (see "Changes during
  comment").
- **Do nothing**: charts copied under another id per activity. Events and files mix, and upgrades break.

## Implementation and examples

`core/spaces/spaces.ts` (the file, `checkSpaces`, `runtimeName`, the reserved ids), `core/charts/chart.ts` (`space`,
the rules), `core/charts/owners.ts` (owner sets per scope), `core/charts/needs.ts` (rule 4 with the space),
`core/charts/plan.ts` (roles, `uses`, shared servers, removal of a space), `core/charts/mcp.ts` (`share`),
`core/system/document.ts` and `sync.ts` (`spaces`, ids, labels), `core/events/events.ts` (`space`),
`core/flows/run.ts` (`space`), `server/lib/releases.mjs` (paths, `migrateSpaces`), `server/routes/spaces.mjs`,
`server/runtimes/render-input.mjs` and `mcp-input.mjs` (runtime names, `alta`), `server/alta-mcp/` (Alta's server over
HTTP, the tokens, `alta.connect`, `alta.disconnect`, `alta-mcp`; the events tools move there from
`server/events/mcp.mjs`), `engine/chart.json` and `modules/flows-inngest/chart.json`, the OpenClaw adapter (agent
grammar, label, groups), the SDK schemas and rules, the format pages (alta-chart §3, §4a, §7, §9, §10a, §14;
alta-system-1 §1, §3, §5, §6; alta-event-0.1 §1, §4 to §7; alta-flow §6, §7, §12; alta-runtime-0.1 §3, §3.2) and a new
page `docs/standards/alta-spaces-0.1.md`. Examples: `examples/spaces/spaces.json`,
`examples/chart-agent/social-posts`, `examples/chart-agent/space-lead`, `examples/system/system-spaces.json`. Tests:
`tests/spaces.test.ts`, `tests/system-document.test.ts`, the e2e of two spaces in the demo
(`content/demo/system.demo.json`, with `ALTA_SANDBOX=1` and the fake `openclaw`).

## Open questions

1. **Bare names for `default`.** Recommended: yes (above). The cost is that `default` and the machine scope share one
   set of names; the gain is that no existing agent is re-created.
2. **OpenClaw's own limits on an agent id.** Answered from its sources: 64 characters for an agent id and a key of
   `agents.entries`, 30 for a server's part of an MCP tool's name, 64 for the whole tool name. The grammar of §5 follows
   them, and a name that would not fit refuses the install (`NameTooLong`) rather than being mapped.
3. **Which agent of an instance really called a tool.** The token proves the instance; `as` names an agent of it,
   checked, not proven. Consequence: in a chart of several agents that allow the same Alta tool, one can write a
   document or open a thread as another of the same chart. Recommended: accept for this version (the owner consented
   to all of them at once, and the consent lists who allows which tool), and drop `as` for a proven agent once a
   runtime tells an MCP server which agent calls (OpenClaw: verified that it sends no agent identity to an MCP server).
   A proven agent is possible with what OpenClaw has: one Alta server entry and token per agent instead of per
   instance, each agent's switches naming only its own entry. Not done in this version (one entry, one token and one
   line of the runtime's environment file per agent).
4. **A sign-in tool per space** (two GitHub accounts). Recommended: not in this RFC; the MCP route covers it now, and
   an `account` argument of `signin.cli` tools comes with its own RFC when a tool supports it.
5. **Do machine flows hear every space?** Recommended: yes, they are the owner's own; a later `on[].space` may narrow.
6. **The owner's server must run** for Alta's tools to answer (events, knowledge, threads). Recommended: yes, as the
   flows API does; the tool says so and the proof `alta-mcp` fails until it runs. A later service of `alta-os` may
   keep it up.
7. **How many spaces.** Recommended: 16, the bound of the file; a machine's resources are the real limit.
8. **Several channel groups of one Telegram bot.** Answered: one bot serves any number of groups and forum topics on
   OpenClaw, and the adapter keeps one group per talk entry (executor `channel.group`, below). A bot cannot create a
   group (the Telegram Bot API has none): the owner creates it and gives its chat id.
9. **Limiting `agent.send` to one instance** on OpenClaw. Answered: OpenClaw holds sends and starts per agent
   (`agents.entries.<id>.tools.agentToAgent.send`, `subagents.allowAgents`), written at every `agent.render`. Reads
   of other sessions are not held: an agent of a space keeps OpenClaw's session tools, and the machine-wide
   `tools.sessions.visibility` is never written (below).

## Changes during comment

Wave 1 (the formats) was implemented; these changes follow the code:

- **The default scope keeps today's charts valid.** As written, an agent chart that allows `mcp.gbrain.*` (the
  example `morning-brief`, the flow example `voice-tasks`) became of space scope by default, then refused by
  `chart.space-cross`, against "a chart without `space` stays valid" (Compatibility). `chartScope` now gives the
  machine scope, with no `scope`, to an agent or team chart that lists `services` or `hooks` or whose agents allow a
  machine-wide server (`machineMcpNamed`); `chart.space-cross` refuses it only with an explicit `"scope": "space"`.
  Section 3 says so.
- **The example value `tone` is `style`.** "Ton des publications" is refused by `chart.texts-address` ("ton" is a
  form of "tu"); the example `examples/chart-agent/social-posts` says « Style des publications ». Section 3 follows.
- **The SDK type `Space` keeps its name.** It is exported by `@altasystem/sdk` and names a documentation space; the
  new code names its types `Space`, `Spaces` and `SpaceChart` in `core/spaces/spaces.ts`, which `rules.ts` does not
  import, so nothing collides. Renaming an exported type would break its callers for no gain.
- **Where the refused examples live.** Each new rule has a refused example under `examples/spaces/_refused/` (a
  folder whose name starts with `_` is skipped by `alta lint` of the repository); `tests/spaces.test.ts` checks the
  rule each one gives.
- **The spaces file's whole-file problems** are reported with the field `document` (`formatSpacesProblem`), so that
  `alta lint --explain` finds their rule.
- **`sha256` moved to `core/platform/sha256.ts`**, so that `altaServerName` (protocol layer) computes the same digest
  as the SDK's packs; `packages/sdk/src/pack.ts` keeps its exported `sha256`.
- **The examples leave `requires.alta` unset**: no published version of the engine reads `space` yet; the field is set
  when that version is known.
- **Left to wave 2** (they run programs or change a machine's files): the routes `/api/spaces*` and `space` on
  `/api/charts/*`, the spaces file on disk and `migrateSpaces`, the release records under `spaces/<space>/`, the
  guard's keys, the owner label's `space`, the runtime names given to adapters (`render-input.mjs`, `mcp-input.mjs`,
  the OpenClaw grammar and groups), Alta's server per instance (`server/alta-mcp/`, `alta.connect`,
  `alta.disconnect`, `alta-mcp`), the render of the marks `space` and `space_title`, `bind` rule 4 with a space's
  `bindings`, the channel groups, `space` on runs (`alta.run/0.1`), on the grants file and in the SDK's `emit`, and the
  pages and commands that group by space. The validators of wave 1 already accept and check what they will write.

Wave 2, the owner's server (`server/spaces/`, `server/routes/spaces.mjs`, the release records, the events and runs);
these changes follow the code:

- **Three refusals are added**: `SpacesFull` (409, a 17th space), `InstancesLeft` (409, `POST /api/spaces/<space>/remove`
  while an instance of the space is still installed: each is removed with its own plan first, members then the lead)
  and `DefaultSpace` (409, a removal plan of `default`). `SPACE_REFUSALS` and alta-spaces-0.1 §4 list them.
- **The removal of a space** is two calls, as section 10 says each step keeps its own yes: the plan lists the instances
  to remove (each through `POST /api/charts/remove { id, space }`) and the space's own steps; `remove` runs only those
  own steps (its folders to the archive, then it leaves the file). The shared servers and the channel groups are not
  in the plan yet: nothing registers them per space in this version.
- **The machine scope's records say so**: a release record gains `space: "machine"` too, not only a space id, so that
  every record says its scope (alta-chart §14).
- **The routes of a space take its id in the path** (`/api/spaces/<space>/remove/plan`), as section 3 writes them;
  section 10's `/api/spaces/remove/plan` is that route.
- **The render mark `space_title` of the machine scope** is "This machine" (alta-chart §9 already said so).
- **The guard reads and repairs the instances of the machine scope and of `default` only** (their objects keep bare
  names): an instance of another space is in the machine's document and its grants carry its space, but its proofs and
  repairs wait for the runtime names given to adapters (`render-input.mjs`, `mcp-input.mjs`), which this wave does not
  write. For the same reason a chart's generated install quest (`core.<chart>.install`) is served for the machine scope
  and `default`; an instance of another space is recorded (consent, values, needs) and listed, and its parts are driven
  once the steps carry runtime names.
- **A script step of a run of a space** gets the run's space as `space` in its input (`alta.flow-step/0.1`) and as
  `ALTA_SPACE` in its environment (alta-flow §5, §6).
- **Readers of a release record that are not the server** (the checks `chart` and `need`, the engine's hooks
  `alta_hooks.values_path`, `alta status --history`) read the machine scope's record, else `default`'s.

Wave 2, Alta's own server per instance (§6); these changes follow the code:

- **No chart declares Alta's own server.** The way `"from": { "alta": "events" }` (alta-chart §10a) is gone with the
  stdio server it started (`alta-event mcp`, `server/events/mcp.mjs`): the server is the owner's, at `POST /mcp`, and
  each instance gets it from the generated part `alta`. `chart.mcp-alta` refuses `from: { alta }` in every chart, the id
  `alta`, an id `alta-…` and `mcp.alta-<…>.<tool>`. `flows-inngest` 0.5.0 drops its `mcp` (and its step
  `part-mcp-events`); `alta-os` needs no change of its file: the server ships with the engine.
- **The check carries the chart.** `alta-mcp { chart? }`: the generated proof names its chart (as `need { id, chart? }`
  does), because a page reads a step's check without the step's chart; an author's own proof may leave it out. Its
  space is the step's (`env.space`), else the chart's scope.
- **The executors take `space?`** beside `chart`: `alta.connect { chart, space? }`, `alta.disconnect { chart, space? }`;
  absent, the chart's scope (`machine`, else `default`). They reach the adapter as `mcp.add` / `mcp.remove` of the
  server `alta`, with the instance's runtime name: no adapter changes for them.
- **The token's record** is `{ hash: "sha256:<64 hex>", at }`, mode 600, in the instance's folder (alta-spaces-0.1 §8):
  the space and the chart come from the folder, never from the record's text.
- **The refusals of `as`** are named: `NotAllowed`, `AgentUnknown`, `AgentMissing`, given as the tool error's `code`.
- **The tools Alta's server serves** are one table, `ALTA_SERVED` (`core/runtimes/tools.ts`): `knowledge.*`,
  `thread.open`, `thread.read`, each with its MCP name. The OpenClaw and Hermes manifests map them to tools of the
  server `alta`, and `altaUnits` writes those units with `RenderInput.alta`; the OpenClaw adapter's executables call it
  in a later change, after a check of what OpenClaw accepts.

Wave 2, the slices wired to each other (the integration of spaces, Alta's server, the knowledge, the decisions and the
threads); these changes follow the code:

- **Every reader finds a record under its space.** `server/lib/charts.mjs` is the only reader of release records
  (`readRelease`, `releaseScope`, `release`, `instances`, `instanceFile`, each with an optional home); Alta's server,
  its tokens, the knowledge, the threads and the decisions read through it, never a path of their own.
- **A flow added by an instance runs in its space.** `flowSpace(flow)` gives the space of the instance whose chart ships
  the flow; a run started by a trigger, the local engine, the routes or the Inngest runner carries it as `Run.space`
  (§7), and the knowledge blocks a step waits for are read in that space.
- **Runtime names reach the adapters (§5).** The install plan of an instance of a space other than `default` gives
  `space` to each step of a part that acts on the runtime (`agent.create`, `agent.archive`, `skill.install`,
  `flow.add`, `flow.remove`, `mcp.add`, `mcp.remove`, as `alta.connect` already had it), and its proofs name the
  runtime names (`runtimeCheck`: `agent { id }`, `automation { key }`, `mcp { server }`); `RenderInput.agent`, its
  automations' keys and `McpInput.name` are runtime names, and the owner label carries `space`. The grammar is 64
  characters for an agent or an automation key, 30 for a chart's own MCP server (open question 2), refused at the
  consent as `NameTooLong` (a 10th entry of `SPACE_REFUSALS`). The check `agent { id }` takes a runtime name (64
  characters).
- **The guard reads every instance.** Its proofs and parts are read with the runtime names (`runtimeCheck`), and kept
  under `guardKey`: `<chart>/<id>` in the machine scope and in `default` (as before), `<space>/<chart>/<id>` in another
  space; a round's rows and the journal's lines carry `space` there, and the machine's document and the telling read
  the same keys. A sync repair of a part gets the instance's `space`; an automation rerun its runtime name. The
  generated install quest (`core.<chart>.install`) is still served for the machine scope and `default` only (the note
  above): its uid names no space, and the conditions its steps write go to the record that uid finds.
- **Removing an instance ends what it holds in its space**: its threads are stopped and its agreements (RFC 0022) end,
  journaled `ended`; removing a space stops its threads before its folders go to the archive.

Wave 3, the server (what wave 2 left open); these changes follow the code:

- **The install quest of an instance in any space.** Its uid names the space outside the machine scope and `default`:
  `core.<space>.<chart>.install` (and `.remove`, `.rollback`); a client asks for the plan of an instance not installed
  yet as `install=<space>/<chart>`. The conditions its part steps write go to that instance's record, and the guard
  and the checks read the same record. The note of wave 2 that served it for the machine scope and `default` only no
  longer holds.
- **A check that reads an instance's record names its space.** `chart`, `need` and `alta-mcp` take `space?` (a space
  id, never `machine`); the plan of an instance of a space other than `default` sets it on each of its checks
  (`runtimeCheck`), so that two instances' results never share a key. A chart never writes it.
- **An upgrade takes away a removed part.** A part of the revision replaced that the new one no longer has (a
  generated part included, such as `mcp-<id>`) becomes a step `retire-<id>` of the upgrade, with its inverse executor
  and its own card. The server Alta's own charts registered as `alta` before section 6 (`from: { alta }`,
  `flows-inngest` 0.4.x) is taken away that way, read from the kept copy of the old revision (Compatibility): no
  shim, and a revision with no kept copy keeps its server until the owner takes it away by hand.
- **The guard's daily cap and flapping count one instance**: the space and the chart, not the chart alone; the circuit
  breaker stays machine-wide.
- **Removing a space ends its standing agreements** (RFC 0022) and closes its open decisions as `gone`, even when
  the removal of an instance did not; the removal's answer counts them (`removed.agreementsEnded`).
- **`alta space add|list|rename|remove`, and `--space <id>` on `alta install` and `alta uninstall`**, through the
  routes of wave 2.
- **Rule 4 of `bind` reads the space's `bindings`** first (section 9): `ownerSetup({ space })`; the answer of a need
  step of the instance that holds `lead` is written there (`setSpaceBinding`), never `none`. A chart of the machine
  scope reads the owner's defaults.
- **The channel groups at the server's level** (section 8): `talkFor` and `talkOfInstance` give each channel need bound
  to the group's provider its group; the release keeps `talk`; the need's connection steps take `space` and `talk`
  (new optional arguments of `channel.connect` and `channel.pair-approve`), the bind reaches the adapter with
  `args: { group: <runtime name> }`, and their proofs read `channel { id, group }` (a new optional field). A group
  already connected passes its proof: it is connected once per space. Not done: a route or a command that adds a group
  to the spaces file, the need step's "change" among the space's groups, `unsupported` for a second group, and the
  adapter's side (it must keep the group and answer the check with it).
- **A shared server is one server of the space** (section 9): two instances that declare it the same way are no
  conflict of "One owner per object"; the instance installed first registers it, the step `part-mcp-<server>` of each
  one after it is a check with no secret asked (`sharedHeld`), and a removal leaves it while another instance
  declares it. Not done, because the runtime contract does not say it yet: the server stays labelled with the chart
  that registered it (alta-runtime §3.2 has no owner label for an object of a space), so an adapter that takes away
  only what its chart registered keeps it when that chart is removed first; and an instance that only `uses` it does
  not keep it on the removal of the last one that declares it (the users are then `Blocked`, `ConnectionMissing`).

Wave 3, the OpenClaw adapter (read in OpenClaw's source and docs, 2026.11.1 to 2026.12.10); these changes follow the
code:

- **Agent ids (§5).** The adapter takes `^[a-z][a-z0-9-]{0,63}$`, never `openclaw` nor `crestodian` (OpenClaw's own),
  and fails when `openclaw agents add --json` answers another `agentId` than the one asked: OpenClaw rewrites a
  malformed id in silence (lower case, other characters to `-`, cut at 64). The fake OpenClaw of the tests rewrites
  ids the same way and refuses a key of `agents.entries` over 64.
- **Alta's server per instance in an agent's switches (§6).** At `agent.render` OpenClaw's tools of an agent name the
  instance's server (`alta-<10 hex>__thread_open`), never `alta__…`. An MCP server is registered under 30 characters at
  most, and a unit whose server part is over 30 or whose name is over 64 is refused (OpenClaw cuts both and matches
  its policy on the cut name). Each instance's entry says `codex.agents`, the runtime names of its agents that allow
  one of its tools (`McpInput.agents`), so OpenClaw's Codex harness does not hand it to every agent.
- **Other agents (§6).** `RenderInput.instanceAgents` lists the runtime names of the instance's agents. For every agent
  the adapter writes `tools.agentToAgent.send` (the other agents of its instance when its chart allows a multi tool,
  else none) and `subagents.allowAgents` (itself, and the others when it may start or spawn one); an agent of a space
  allowed `channel.send` gets `tools.message.crossContext` off (no message into another conversation). The multi tools
  are therefore not narrowed on OpenClaw. Reads of other sessions (`sessions_list`, `sessions_history`,
  `sessions_search`, `sessions_send`, `session_status`…) are not held: an agent of a space keeps OpenClaw's session
  tools, unless its chart's own policy denies them, so it can read and write the sessions of the owner's other agents
  and of other spaces' agents. Nothing global is written: the owner's other agents keep OpenClaw's defaults
  (alta-runtime-0.1 §2.2a).
- **The place to talk (§8).** OpenClaw keeps a group by its chat id, not by a name. The executor `channel.group
  { channel, group, agent, chat?, topic? }` (capability `setup`, `bind { kind: "channel", args: { group, agent, … } }`)
  allows the group (`channels.telegram.groups.<chat id>`, no @mention needed) and routes it to one agent: the whole
  group by a peer binding in `bindings` (the array read, then written back with this route in place), or one forum
  topic by `channels.telegram.groups.<chat id>.topics.<topic>.agentId`. The adapter's own map
  (`~/.openclaw/alta-groups.json`, 0600) keeps `<space>--<talk id>` → chat id. Until the chat id is given (the owner
  created the group and added the bot), the card waits for the group and writes nothing. A forum topic has no command
  in OpenClaw: the owner, or an agent's `message` tool, makes it. Which step of a plan names the group is left to the
  server (the plan of a space's talk).
- **Conformance.** `alta runtime test <id> --live` renders the two threads charts as two instances of one space and
  checks, with the check `agent { id, server }` (new field `server`: the agent's switches reach a tool of that MCP
  server), that each agent reaches its own instance's Alta server and never the other's.
- **Hermes.** Its adapter answers no `mcp.set`, so Alta's server is never registered there: its manifest no longer maps
  the four `knowledge.*` tools, `thread.open` and `thread.read` (narrowed, rule 3), and a unit of the server `alta` is
  written with the instance's server; MCP servers live in each Hermes profile's own config, so an agent never reaches
  another instance's server. A space's group (`channel.group`) is refused there.

Wave 3, the slices wired to each other (the server, the OpenClaw adapter, the charts `team-lead` and
`marketing-machine`); these changes follow the code:

- **The adapter takes the space of a step.** The OpenClaw adapter accepts `space` (and `talk` for `channel.connect`
  and `channel.pair-approve`) on the executors that act on the runtime (`agent.create`, `agent.archive`,
  `skill.install`, `mcp.add`, `mcp.remove`, `channel.connect`, `channel.pair-approve`): the server already gives the
  runtime names, so the adapter checks the space's grammar and takes it out. The check `channel` gains `group`: it
  fails until the adapter's map knows the group's chat, never naming the chat id.
- **A flow of an instance is kept in its space.** A flow added by an instance of a space other than `default` is kept
  under `~/.local/state/alta/flows/spaces/<space>/<id>/` and named `<space>--<id>` (its library key, its runs, its
  Inngest functions, the check `flow { id }` through `runtimeCheck`), so that two spaces may install the same chart.
  A trigger hears the events of its own space only: an event whose `space` is another is answered `{ started: false,
  why: "the event is not of the space <space>" }`, and an Inngest trigger filters on `event.data.space`.
- **An automation step names its runtime name** (`automation.enable`, `automation.disable`, `automation.run`: the
  `key` is `<space>--<key>` in a space other than `default`), as its check already did.
- **The consent refuses what the catalog greys.** `RoleMissing` and `ConnectionMissing` refuse the consent (409),
  not only the catalog's row: no record is written for an instance whose space cannot hold it yet.
- **A server of the space carries the space's label** (section 9, alta-runtime §3.2): `McpInput.owner` adds
  `share: "space"` (and always `space`) for a shared server; an adapter treats any instance of that space as its
  owner, so the last instance that declares it takes it away whichever registered it. An instance that only `uses`
  it keeps it too (the plan's `keep`, `sharedWith`), and the last user's removal takes it away with the step
  `undo-uses-<server>` (`mcp.remove`, `usedLast`). The two "Not done" of the server's wave 3 note on shared servers
  no longer hold.
- **A group is added, and changed, by the owner** (section 8, which said neither how nor by whom): `POST
  /api/spaces/<space>/talk { id, title, provider, for }` (capability `install`, `alta space talk`) appends a group;
  three refusals join `SPACE_REFUSALS`: `TalkExists`, `TalkFull` and `TalkUnsupported`. "A second group of that
  provider is refused" is decided when the group is added, not at the bind: the server asks the machine's runtime
  whether its adapter takes the step `channel.group` for that provider (a validate, nothing runs); `inbox` always can.
  The need step's "change" is `POST /api/charts/answer { id, space, need, talk }`, before Ready only, to a group of
  the space of the provider the need is bound to. A group added later changes no release. The pages do not show
  "change" yet: the route is there for them.
- **One definition with RFC 0029 (projects)**, recorded in both: a git folder a space works on (the site's folder of
  `marketing-machine`, named by its block `marketing-machine/site`) follows the rules of a project's `path` (absolute,
  real, inside the home, not hidden, the top of its git work tree), and is named by a project id once RFC 0029 is
  implemented; the routes `/api/spaces/<space>/talk` and `/api/spaces/<space>/projects` follow one pattern; a project
  chart declares no flow, so a flow's name stays `<space>--<id>`.
- **No `separation`.** Its first form, the machine-wide `tools.sessions.visibility: "agent"` set by a step of its own
  and put back by the last instance that needed it, limited every agent of the owner to its own sessions, and so broke
  the owner's agents outside any space that talked to one another (`sessions_list`, `sessions_history`, `sessions_send`
  across agents), seen on a real machine. Installing a chart in a space must never change how the owner's other agents
  work. The agents of a space keep the runtime's session tools too, as the owner's other agents do: the manifest's field
  `separation`, the steps `separate-<path>` and `undo-separate-<path>`, the release's `separation` record and the
  executor `runtime.config-unset` are gone. A space holds Alta's own tools, files, knowledge and connections; the
  runtime's session tools are not narrowed (alta-runtime-0.1 §2.2a). A per-agent deny of OpenClaw's `group:sessions`
  is the way to hold them, should an owner need it later.
