# RFC 0044: Sessions: an owner talks with an agent and follows it live; the runtime side is ACP

| | |
|---|---|
| State | accepted |
| Format | `alta.runtime/0.1` (seven optional session verbs, §3.5), the table of routes (`/api/sessions`), a file of the server (`alta.sessions/0.1`) |
| Issue | none (from the owner's request: start a session with an agent, follow it, answer what it asks, find every session in one list) |
| Authors | the maintainers |

## Problem

An owner can send one prepared message to an agent and read one answer (`POST /api/ask`, the verb `send`). That is
a letter, not a conversation:

- **Nothing is seen while the agent works.** The verb `send` answers once, at the end, with 8000 characters at most.
  What the agent reads, changes and runs in between is not said.
- **The agent cannot ask.** A runtime that wants the owner's yes before it runs a command has nobody to ask: the
  command is refused, or the owner goes to the runtime's own page to agree.
- **The owner's conversations are elsewhere.** The runtime keeps every session of every agent; a page of this
  server shows none of them, so the owner cannot find yesterday's work nor go on with it.

What an owner wanted to write, and cannot: "change the prices on the site for January", then watch the three files
change, say yes to `npm test`, and add "and the note about old orders" while the first turn still runs.

## Proposal

### 1. The runtime layer speaks ACP

A **session** is a conversation with one agent, kept by the runtime. The contract between the server and an adapter
for sessions is ACP, the [Agent Client Protocol](https://agentclientprotocol.com): its methods, its `session/update`
payloads and its permission requests, as they are. An adapter adds no shape of its own: it carries ACP's messages
between the server and the runtime's own ACP program, and names things.

Why ACP and not verbs of our own: the runtimes we know already speak it (OpenClaw has a bridge, `openclaw acp`; the
coding tools an adapter may wrap are ACP agents), it already has words for everything a page shows (text in chunks,
tool calls with a kind, a status and file locations, a plan, a permission request with options, modes), and a format
we do not design is one we do not have to keep in step with every runtime.

What is outside: what ACP does not give is not in the contract. No channel a session came from, no state of a
session this server did not open, no terminal, no dashboard, no schedule, no context of a project. A page talks to
the server only, never to the runtime.

### 2. Seven session verbs, all or none (`alta.runtime/0.1` §3.5)

| Verb | ACP | Input | Output |
|---|---|---|---|
| `session.list` | `session/list` | `{ cursor? }` | `{ sessions: RuntimeSession[], next? }`, one page, newest first |
| `session.new` | `session/new` | `{ agent, cwd }` | `{ session, modes? }`; the session is held open |
| `session.load` | `session/load` | `{ session, cwd }` | `{ modes? }`; the session is held open, its history comes as updates |
| `session.prompt` | `session/prompt` | `{ session, text }` | `{ stop }` when the turn ends (ACP's stop reason) |
| `session.mode` | `session/set_mode` | `{ session, mode }` | `{}` |
| `session.cancel` | `session/cancel` | `{ session }` | `{}`; the turn that runs ends with `stop: "cancelled"` |
| `session.close` | `session/close` | `{ session }` | `{}`; the session is no longer held, and stays in the runtime |

```
RuntimeSession {
  id: string          the runtime's own id of the session, 300 characters at most
  agent?: string      the runtime name of its agent; absent when the runtime cannot tell
  title?: string      the runtime's title, one line
  at?: ISO date       its last activity
  cwd?: string        its folder, absolute, when the runtime keeps one
}
```

- **Called by the server only**, never by a chart, a step or an agent, like the verbs of phones. They have one mode.
- **A held session.** `session.new` and `session.load` open a session and keep it open (for a runtime with an ACP
  program: one process). For as long as it is held, the adapter hands the server what the runtime says through two
  things the server lends in `ctx`, which never cross as data: `ctx.update(update)`, called with each ACP
  `SessionUpdate` object as it is, and `ctx.ask(request)`, called with ACP's `{ toolCall, options }` and resolved
  by the server with ACP's `RequestPermissionOutcome` (`{ outcome: "selected", optionId }` or `{ outcome:
  "cancelled" }`). Over JSON-RPC the first is a notification, the second a request the adapter sends.
- **The owner's words** reach the runtime's program on standard input, inside `session/prompt`: never in argv. A
  text is 16000 characters at most, as for `send`.
- **Nothing of the machine is offered to the agent through the client.** The adapter says in `initialize` that it
  reads no file and opens no terminal for the agent, and answers no such request.
- **An answer to a permission request is the owner's or none.** With nobody to ask, the adapter answers
  `cancelled`. Neither an adapter nor the server ever answers `selected` on its own.
- **Errors** are `{ error, code }`, one line: `BadInput`, `SessionClosed` (the session is not held, or its program
  ended), `TurnRuns` (a turn already runs in it), `RuntimeRefused`, `RuntimeSilent`.
- **All or none.** An adapter that leaves one of the seven out has no sessions: the server answers `support:
  "none"` and calls none of them. No capability is added to the manifest: a chart does not ask for sessions, so
  nothing is required, degraded or computed from them.

OpenClaw: `openclaw acp` (a constant argv), one process per held session and one per list. A session's id is its
Gateway key, `agent:<agent id>:<rest>`, which the bridge lists as `sessionId` and takes back in `session/load`. ACP
picks no agent, so a new session is made under a key of the adapter's, `agent:<agent>:alta-<uuid>`, given in
`_meta.sessionKey`. `mcpServers` is always `[]` (the bridge refuses any other). Its modes are the Gateway's thought
levels. Known limits of the bridge, said in its own documentation: `session/load` replays texts and thoughts, not
past tool calls; it sends no plan; a permission request comes only during a turn of this bridge; with a key given,
the Gateway does not keep the session's folder.

### 3. Routes (`/api/sessions`)

One area more in the closed table of routes. Reading needs no capability. Starting a session, sending, answering
and changing the mode send words to an agent: capability `ask`, as `/api/ask`. Stopping sends no word and needs
none.

| Route | Answers |
|---|---|
| `GET /api/sessions?space&agent?&project?&n?&cursor?` | `{ sessions: SessionRow[], next?, support: "full" \| "none" }` |
| `POST /api/sessions { space, agent: { chart, agent }, project?, text }` | `201 { session }`: the session exists, its first turn runs |
| `GET /api/sessions/<id>` | `{ session, items, plan?, ask?, modes? }`; `404` when the runtime no longer has it |
| `POST /api/sessions/<id>/send { text }` | `202 {}`; a text sent while a turn runs waits for its end |
| `POST /api/sessions/<id>/answer { ask, option }` | `200 {}`; `409` when that ask is gone |
| `POST /api/sessions/<id>/mode { mode }` | `200 { modes }` |
| `POST /api/sessions/<id>/stop {}` | `200 {}`: the turn that runs is cancelled |
| `POST /api/sessions/<id>/title { title }` | `200 { title }`: the owner's own title, kept by the server; the runtime's is not changed |
| `POST /api/sessions/<id>/close {}` | `200 {}`: the turn is cancelled, the server lets go of the session and the list leaves it out until something new happens in it; the runtime keeps it |
| `GET /api/sessions/<id>/events` | a stream of events: `item`, `delta`, `plan`, `ask`, `modes`, `state`, `error` |
| `GET /api/sessions/<id>/changes?file?` | `{ branch, files, patch? }`: git, read only, in the session's folder |

The types (`SessionRow`, `Item`, `PlanEntry`, `Ask`, `Modes`) and every status are on the routes page
(`docs/standards/runs-routes-checks.md`, "Sessions"); `core/sessions/session.ts` holds them and the one function
that turns an ACP update into what a page reads. The rules that matter:

- **`state` is said only of a session this server holds open** (`running`: a turn runs; `waiting`: an ask waits). A
  session nobody follows here has none, whatever happens to it in the runtime: ACP does not say it.
- **The server holds a session open** while a stream of its events is open or a turn runs, and a short while
  after; then it closes it. The session stays in the runtime.
- **One turn at a time.** A text sent while a turn runs is kept by the server and sent when the turn ends.
- **Git is the server's.** A row's `git` and `/changes` are read by the server with `git` (a constant argv, no
  lock, no program of the repository's configuration) in the session's folder; nothing is asked of the runtime.
- **The folder of a session the server started** is the project's when the session is started in a project (RFC
  0029), else the agent's working folder. The server keeps it in `~/.local/state/alta/sessions.json`
  (`alta.sessions/0.1`, mode 600: `{ format, sessions: { "<runtime>/<session id>": { cwd?, title, at } } }`, 500
  entries at most), because a runtime may not keep it. The title kept is the first words of the owner's first text,
  60 characters; no other word of a session is written by the server anywhere.
- **Every word of an item is shown as text**, never as HTML. No answer carries a secret, a token or the absolute
  path of the session's folder.
- **Demo.** With `--demo` the reads answer from `content/demo/sessions.demo.json` and every write answers `403`.

## Examples

A turn with a tool call and a permission request, as the adapter hands it to the server and as a page reads it:

```
ctx.update { sessionUpdate: "tool_call", toolCallId: "c1", title: "Run: npm test", kind: "execute", status: "pending" }
  → event: item   { item: { kind: "step", id: "s-c1", title: "Run: npm test", status: "pending", tool: "execute", at } }
ctx.ask    { toolCall: { toolCallId: "c1", title: "Run: npm test" }, options: [{ optionId: "allow-once", name: "Allow once", kind: "allow_once" }, …] }
  → event: ask    { ask: { id: "a1", title: "Run: npm test", step: "s-c1", options: [{ id: "allow-once", label: "Allow once", kind: "allow" }, …] } }
  → event: state  { state: "waiting" }
POST /api/sessions/<id>/answer { ask: "a1", option: "allow-once" }
  → ctx.ask resolves { outcome: "selected", optionId: "allow-once" }
  → event: ask    { ask: null }      event: state { state: "running" }
ctx.update { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "The tests " } }
  → event: item   { item: { kind: "agent", id: "m4", text: "The tests ", at } }
ctx.update { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "pass." } }
  → event: delta  { id: "m4", text: "pass." }
```

Refused: `POST /api/sessions` on a server started without `--allow-ask` (`403 { error: "turned off", cap: "ask" }`);
`session.prompt` with a text of 16001 characters (`BadInput`); an answer to an ask already answered (`409`).

## Compatibility

Nothing that is valid today becomes invalid. No field is added to a chart, a manifest or a document: `alta.runtime`
stays `0.1` (new optional verbs are an addition, `docs/oss/SPEC-VERSIONING.md`). An adapter written before this RFC
has no session verbs, so its server answers `support: "none"` and a page shows no session. `POST /api/ask` and the
verb `send` are unchanged.

## Security and privacy

- **Words to an agent** go only with the capability `ask`, which the owner starts the server with. The routes are
  behind the server's token and exact Host and Origin checks like every route.
- **What an agent does in a session is the runtime's to allow**, as before: a session gives an agent no tool, no
  folder and no right it did not have. What is new is that the runtime's question reaches the owner: the answer is
  always a person's, given on the owner's own page, or none.
- **No shell, no argv.** The ACP program is started with a constant argv; the owner's text goes on its standard
  input. `git` is started with a constant argv, a path a page names is checked (relative, no `..`, no leading
  dash) and comes after `--`.
- **What leaves the machine**: nothing through these routes. The agent's own model call is the runtime's, as for
  `send`.
- **What is kept**: by the server, the folder and the first words of the first text of a session it started, in a
  file of mode 600. Nothing in the run journal, the machine's document or a log.
- **An app's page** gets nothing new: the routes are the engine's, and the protocol names no app.

## Alternatives considered

- **Verbs of our own, with our own shapes for steps and asks.** Every adapter would translate its runtime's
  events into them, and every new ACP word would wait for a change of this standard. Rejected: the page's shapes
  are made once, in the server, from ACP.
- **The page speaks ACP to the runtime directly.** It would need the runtime's address and token in a page, and
  every app would hold a client of each runtime. Rejected: a page talks to the server only.
- **A capability `sessions` in the manifest.** A chart never asks for sessions, so the capability would only repeat
  what the presence of the verbs says. Left out; it can be added when a chart has something to require.
- **Reading git through the agent.** It would cost a turn and say what the agent chooses to say. The server reads
  the folder itself.
- **A state for every session of the runtime.** ACP gives none for a session the client did not open; a state made
  up from the last activity would be wrong half the time.

## Unresolved questions

- The server holds one program per open session. A runtime whose ACP program serves several sessions on one
  connection could share it; the verbs do not prevent it.
- `session/resume` (open without the history) is not used: a page always reads the history first.
- An agent no installed chart made is listed in the space `default` under the runtime's own chart
  (`runtime-<id>`). Whether the machine's document should name such agents is left to the page that shows them.
- Files a tracked diff does not show (new files git does not follow yet) are not in `/changes`.
- Images and files in a text are not sent: a turn is one text.

## Implementation

- **Core**: `core/sessions/session.ts` (the types, `reduceUpdate`, `askOf`, `modesOf`, the route id, the demo
  file's validator `checkSessionsDemo`).
- **Adapter**: `runtimes/lib/acp.mjs` (the ACP client any adapter can use), `runtimes/openclaw/lib/sessions.mjs`.
- **Server**: `server/sessions/` (the store, git), `server/routes/sessions.mjs`, the routes table.
- **SDK, JSON schema**: none (no document gains a field).
- **Docs**: `docs/standards/alta-runtime-0.1.md` §3.5, `docs/standards/runs-routes-checks.md` "Sessions",
  `docs/standards/test-fakes.md`, the runtimes pages of the docs (reference, writing an adapter).
- **Tests and fakes**: `tests/sessions.test.ts`, `tests/sessions-server.test.ts`, the fake bridge
  `tests/fakes/openclaw/commands/acp.mjs`, the fake `git`.
- **Demo**: `content/demo/sessions.demo.json`.

## Changes

- First draft.
