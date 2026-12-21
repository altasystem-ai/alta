# RFC 0048: The engine listens to the runtime, and its caps hold inside it

| | |
|---|---|
| State | accepted |
| Format | two verbs of `alta.runtime/0.1` (`events`, `limits.set`), the state `linked` of the check `runtime`, six events of `alta.event/0.1`, the repair kinds of `alta.chart/0.1` §13 (`runtime.link`), the table of executors |
| Issue | none (from a comparison of the protocol with what the runtimes do on their own) |
| Authors | the maintainers |

## Problem

The engine sees what it asks for: a step of a flow, a mission, a turn of a thread. It does not see what the runtime
does on its own. An automation that fails at night, an account that reaches its limit in the middle of a turn, a
command that waits for a yes in another app, one agent giving work to another through the runtime's own tools: the
engine learns it at the next reading of a list, or never.

The cap of messages (alta-activity-0.1 §3) has the same hole. It is held by the code of the engine that sends. Two
agents that write to each other through the runtime's session tools pass beside it, and it is that loop the cap was
made to stop.

## Proposal

### 1. The verb `events`

`events { after? }` gives the facts the runtime wrote down after a number, oldest first: `{ events, last }`, or
`unknown` when the runtime has nothing to say yet. A fact is one of a closed list:

| Fact | Says |
|---|---|
| `turn.failed` | a turn of an agent ended badly, after the runtime's own retries: `reason` `limit`, `signed-out` or `error` |
| `approval.asked`, `approval.closed` | a run waits for a yes before a command, or no longer does |
| `automation.ended` | a run of an automation ended: `done`, `failed` or `skipped` |
| `agent.messaged` | an agent gave another one work, with the runtime's own tools |
| `agent.capped` | such a message was held back |

A turn that went well is not a fact of the list: there are many, and nobody has to do anything about them. A fact never
carries a word of a conversation, a command, the text of an error or the address of a person.

### 2. The verb `limits.set`

`limits.set { limits }` gives the runtime the owner's caps, today's count and the space of each agent. The runtime
holds a message between two agents back once the cap is reached, tells the agent why, and says `agent.capped`. What the
owner writes and what an automation starts is never held back there.

### 3. What the server does with them

Every three seconds, and at each round of the guard when no server runs: the new facts become events of the machine
(source `runtime`), each once; the caps and the count are given back when they changed; an account at its limit or
signed out has the accounts read again now; a session that waits for a yes in another app is shown waiting in the list.

New events: `agent.messaged`, `agent.turn.failed`, `approval.asked`, `approval.closed`, `automation.done`,
`automation.failed`. `agent.messaged` counts as a message of the day (`via: "agent"`), so one count holds the engine's
messages and the runtime's. A flow may start on any of them.

### 4. Keeping the link

A runtime needs a piece of its own to write these facts down. The check `runtime { id, state: "linked" }` says whether
it is there, in the version the adapter ships, and loaded. The repair kind `runtime.link` puts it there. Alta OS
declares both, so the link is made by itself after the install, and remade after an upgrade:

```json
{ "id": "runtime-link", "when": { "value": "agent", "is": ["openclaw"] },
  "check": { "type": "runtime", "id": "openclaw", "state": "linked" },
  "every": "5m", "repair": ["link-runtime"], "part": "agents" }
```

**OpenClaw**: a plugin, `alta-link` (`runtimes/openclaw/plugin/`), installed with OpenClaw's own command. The Gateway
loads it while it runs; no restart. It writes the facts in one file of OpenClaw's home, which the adapter reads.

## Rules

No new rule id. `check.type` accepts the state `linked`; `repair.kind` accepts `runtime.link`; `repair.target` refuses
it outside a chart of kind `system`.

## Compatibility

The two verbs are left out by an adapter that has nothing to listen to: the server then neither listens nor holds
inside, and the engine's own cap is unchanged. An older reader refuses the new state and the new repair kind; only the
system chart uses them, and it ships with the engine that knows them.

## Security and privacy

The plugin asks OpenClaw for no access to conversations, and OpenClaw gives none to a plugin that does not ask. It
opens no network connection. Its files are in OpenClaw's home, mode 600, facts only, one megabyte and one older file at
most. The adapter runs no program to read them. A limit that cannot be read holds nothing back: the cap never stops the
work by mistake.

## How it is shown

The proof's title: "What happens in the agents' runtime" / « Ce qui se passe dans le runtime des agents ». The repair:
"Link Alta to OpenClaw" / « Relier Alta à OpenClaw », listed under "Fixed without asking, and reported" in the consent
step and in `alta template`. The plan card says what the plugin tells, what it holds, and that it never sees the words
of a conversation.

## Alternatives

- **Reading the runtime's lists more often.** Each reading runs a program or a request, sees only the last run, and
  holds nothing back.
- **A connection held open to the Gateway.** It needs a paired device and its token, ends with every restart, and
  cannot refuse a tool's call.
- **Hooks written in the runtime's configuration.** They see fewer events, and a hand edit of the file loses them.
- **Counting the turns of an agent instead of its messages.** The owner's own conversations would then be held back.
