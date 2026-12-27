# The OpenClaw adapter

The adapter of the runtime OpenClaw ([alta.runtime/0.1](../../docs/standards/alta-runtime-0.1.md)): `adapter.mjs`
answers the verbs, each writing one over an executor of `exec/`, each check over a file of `checks/`. Its manifest is
`runtime.json`; its runtime chart is `runtime-openclaw/`.

## The owner label and `observe` (alta-runtime §3.2)

The server gives each object a chart creates an owner label, `{ chart, revision, space?, project? }`: in `agent.render` (the agent and
the automations of its `RenderInput`, or a skill a chart's part installs) and in `automation.set`. Once the step went
well, the adapter keeps it; `observe {}` returns it beside everything OpenClaw holds.

**Where the label is kept: `<OpenClaw home>/alta-owners.json`**, a file of the adapter's own (mode 0600), beside
OpenClaw's state (`~/.openclaw/`, or the profile's home), read and written by `lib/owners.mjs` only:

```json
{ "agents": { "clock": { "chart": "clock", "revision": 2 } },
  "automations": { "clock-daily": { "chart": "clock", "revision": 2 } },
  "skills": { "weather": { "chart": "weather", "revision": 1 } } }
```

Why there, and not in OpenClaw:

- **The config has no room for it.** OpenClaw accepts only a configuration that matches its schema: an unknown key in
  `agents.entries.<id>` stops the Gateway from starting.
- **A cron job has no metadata field.** Its display name is shown to the person; its declaration key is the chart's
  key already. The label is kept by that key: OpenClaw keeps one job per declaration key.
- **A skill folder is OpenClaw's and ClawHub's** (`.clawhub/origin.json`, `openclaw skills verify`). The label is kept by
  the skill's slug: OpenClaw installs skills for every agent.
- **An agent's workspace is what the agent reads.** A label never goes in a file an agent reads as instructions, nor in
  the folder `locate` lists as the agent's files.

The file lives in OpenClaw's home, so it follows the profile and goes with OpenClaw's state: an OpenClaw home made
again has no label, and nothing in it is claimed by a chart. OpenClaw never reads it. A label is written only with an
owner the server gave (a chart cannot write one); `agent.remove` and the undo of `agent.create` take the agent's
label away. A labels file that cannot be read makes the three lists of `observe` `"unknown"`, and the next render
writes it again.

**What an agent was given: `<OpenClaw home>/alta-files.json`**, beside it (mode 0600): for each agent, the files and
skills of the chart the last render wrote. A new render takes to the archive those the chart no longer gives, and
leaves everything else in the workspace, which the agent wrote.

**`observe {}`** reads three commands of OpenClaw, read only, in parallel, then the skills of each other agent (`skills list --agent <id>`): `openclaw agents list --json`,
`openclaw cron list --all --json` (the Gateway on 127.0.0.1) and `openclaw skills list --agent main --json`. No model call, no
network beyond the loopback. It returns:

- `agents`: every agent OpenClaw lists (its id), with its label when a chart created it, `present: true`; then each
  labelled agent OpenClaw no longer lists, `present: false`.
- `automations`: every job, named by its declaration key (else its id), its agent, `on`/`off` from `enabled`, the last
  run (`state.lastRunAtMs`, `ok` from `state.lastRunStatus`: `ok` true, `error` false, else `"unknown"`) and the next
  run of a job that is on.
- `skills`: every skill OpenClaw lists (its name, its version when it gives one), with its label; then each labelled
  skill no longer listed, `present: false`.

A list OpenClaw does not answer is `"unknown"`. Never a model, an account, a path or a line of a file. The tests run
on the fake OpenClaw (`tests/fakes/openclaw`) in a temporary home: `tests/runtimes-openclaw-observe.test.ts`.

## Spaces and threads (RFC 0020, RFC 0023)

Read in OpenClaw's source and docs (2026.11.1 to 2026.12.10):

- **Agent ids**: `^[a-z][a-z0-9-]{0,63}$` (a space's agent `<space>--<id>` included), never `openclaw` nor
  `crestodian`. `openclaw agents add` rewrites any other id in silence; the adapter fails when its `agentId` differs.
- **An agent's config** at `agent.render`, for every agent: `agents.entries.<id>.tools` (`allow`/`deny` with the units
  of the server `alta` written as the instance's `alta-<10 hex>`, `agentToAgent.send` = the other agents of its
  instance or none, `message.crossContext` off for an agent of a space that writes on a channel, `fs.workspaceOnly`
  for an agent whose chart gives tools without `shell.run`) and
  `agents.entries.<id>.subagents.allowAgents`. A unit whose server part is over 30 characters or whose name is over 64
  is refused (OpenClaw would cut it).
- **MCP servers**: 30 characters at most; `codex.agents` lists the instance's agents that allow one of its tools.
- **Reads of other sessions**: not narrowed. An agent of a space keeps OpenClaw's session tools (`group:sessions`,
  docs/gateway/config-tools/tool-policy.md, "Tool groups"): it can list, read and write the sessions of the owner's
  other agents and of other spaces' agents, unless its chart's own policy denies them. Alta adds no deny of its own.
  The Gateway-wide `tools.sessions.visibility` ("cannot be set per agent", docs/tools/multi-agent-sandbox-tools.md) is
  never written, and a value already there is left as it is: the owner's other agents keep OpenClaw's defaults.
- **`agents delete`** deletes the agent's workspace, its state and its conversations (to the Trash when there is one):
  `agent.archive` copies the workspace into the archive of the removed instance first, and removes
  `~/.openclaw/agents/<id>/` only when OpenClaw left it empty.
- **A flow's step** works in the run's folder: `send` with `dir` first makes the step's session with that root
  (`gateway call sessions.create`, `cwd`), so an agent held to its workspace opens the run's files there, and no other.
- **`send`**: any agent of the grammar, 16000 characters, a lower-case session (`alta-thread-<id>`), `--timeout`, exit 75
  answered `running: true`, 8000 characters kept of an answer (the adapter's rule).
- **A step of a space**: `agent.create`, `agent.archive`, `skill.install`, `mcp.add`, `mcp.remove`, `channel.connect` and
  `channel.pair-approve` take the server's `space` (a channel step `talk` too); the runtime names come from the verb's
  input, and `agent.archive` archives `<space>--<agent>`. The check `channel { id, group }` passes once the adapter's map
  holds the group with its chat id.
- **A space's Telegram group** (`exec/channel-group.mjs`, `bind { kind: "channel", args: { group, agent, chat?, topic? } }`):
  the group allowed (`channels.telegram.groups.<chat id>`), routed by a peer binding in `bindings` or a topic's
  `agentId`; the adapter's map `<OpenClaw home>/alta-groups.json` (0600) keeps `<space>--<talk id>` → chat id. The owner
  creates the group and adds the bot; the adapter finds it in what `openclaw logs --json` says of the groups the bot met,
  never by reading the bot in OpenClaw's place, and the card lists what is left to do in Telegram (`todo`).
- **The owner's own group, one topic per agent** (`exec/channel-topics.mjs`, `bind { kind: "channel", args: { topics: true,
  names, owner?, kept? } }`): a topic made once per agent of `agents list` (`createForumTopic`), each routed by
  `channels.telegram.groups.<chat id>.topics.<id>.agentId`, General (topic `1`) to `main`; the map keeps it under `*`. Played
  on a real OpenClaw by `scripts/ci/live-telegram-group.mjs`.

Tests: `tests/openclaw-spaces.test.ts`, on the fake OpenClaw (which rewrites ids as the real one does).

## Sessions (alta-runtime §3.5)

`lib/sessions.mjs` answers the seven session verbs over OpenClaw's own ACP bridge, `openclaw acp` (JSON-RPC on
standard input and output; the client is `../lib/acp.mjs`). One process per held session, one per list; each is
started in the home folder with the constant argv `["acp"]` and ends when the session is closed, the list is answered
or the server stops. Read in OpenClaw's `docs/cli/acp.md` and `src/acp/translator.ts` (2026.12):

- **A session's id is its Gateway key**, `agent:<agent id>:<rest>`: `session/list` gives it as `sessionId`, and
  `session/load` takes it back. The agent is the key's second part.
- **A new session** is made under a key of the adapter's, `agent:<agent>:alta-<uuid>`, given in `_meta.sessionKey`
  of `session/new`: ACP picks no agent, the key does. The bridge's own `sessionId` for the process is kept beside it.
- **The folder** of a session made under a key is not kept by the Gateway; the bridge then lists the session with its
  own working directory, which the adapter leaves out (`rowOf`). The server keeps the folder it gave.
- **Modes** are the Gateway's thought levels. **History** (`session/load`) is texts and thoughts, not past tool
  calls. **No plan** is sent by the bridge today. **A permission request** comes only during a turn of this bridge,
  and is answered by the owner or `cancelled`.
- `mcpServers` is always `[]`, and the client says in `initialize` that it reads no file and opens no terminal.

Tests: `tests/sessions.test.ts`, on the fake bridge `tests/fakes/openclaw/commands/acp.mjs`. Not tried on a real
OpenClaw yet.

A replayed history (`session.load`) is given without what OpenClaw added to it (`replayed` in `lib/sessions.mjs`): the
note `[Working directory: …]` the Gateway puts before an owner's text is removed, and in the session of an automation
(`agent:<agent>:cron:<job>`) the instruction of a run with the Gateway's frame, which the bridge replays as the agent's
words, is given as the asking side's, so the instruction and the answer are two items.

## Automations (alta-runtime §3.6)

`lib/automations.mjs` answers the four automation verbs over OpenClaw's scheduler (`openclaw cron`, the same program
as `openclaw automations`). Read in the type declarations and the docs of the package `openclaw` (2026.9), `cron`:

- **A job's key** is its declaration key when it has one no other job bears, else its id: the name `observe` gives it.
- **Listing** is `cron list --all --json` (`{ jobs }`): `schedule` (`cron` with `expr` and `tz`, `every` with
  `everyMs`, `at`) becomes the standard's `when`; a job something else than the clock starts has none.
  `state.lastRunStatus` `error` is `failed`. `delivery.mode` `announce` is `deliver: true`, `none` is `false`.
- **Runs** are `cron runs <id> --limit <n> --json` (`{ entries }`), each with its `sessionKey`: the session of §3.5.
- **A new automation** is `cron add --declaration-key alta-<10 hex> --name … --agent … --cron … --tz … --message …
  --session isolated --announce|--no-deliver --json`; a change is `cron edit <id>` with the same body; one time is
  `--at <ISO> --keep-after-run`. The text is the argument of `--message`: the program takes it no other way.
- **An automation a chart declares** is listed, and refused (`ChartOwned`) to `write` and `remove`, unless the input carries the `owner` of the
  same chart, space and project; a new one is then declared under the chart's own key, and labelled.

Tests: `tests/automations.test.ts`, on the fake scheduler `tests/fakes/openclaw/commands/cron.mjs`.
