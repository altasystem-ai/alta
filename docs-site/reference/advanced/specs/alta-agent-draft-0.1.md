---
title: "alta.agent-draft/0.1: an agent made by talking"
type: "reference"
---

# alta.agent-draft/0.1: an agent made by talking

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-agent-draft-0.1.md"><code>docs/standards/alta-agent-draft-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/agents/draft.ts`](/reference/advanced/core-api/agents-draft) (the draft, `draftProblems`, the chart it makes, `chartFiles`),
[`core/agents/conversation.ts`](/reference/advanced/core-api/agents-conversation) (the words of the conversation), [`core/sessions/goal.ts`](/reference/advanced/core-api/sessions-goal) (what every conversation with a
purpose shares); on the server [`server/agents/drafts.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/agents/drafts.mjs), the routes [`server/routes/agents.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/agents.mjs),
[`server/lib/pick-folder.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/pick-folder.mjs); the program `engine/scripts/run/alta-agent`; the client `packages/ui-core/src/agents.ts`; the
window `desktop/src/agents/`. Tests: [`tests/agent-draft.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/agent-draft.test.ts), [`tests/setup-live/agent-create.spec.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/setup-live/agent-create.spec.ts). Proposal: RFC 0058
(`rfcs/0058-an-agent-made-by-talking.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A **draft** is what an agent of the machine writes while the owner tells it which agent they want. Alta checks it, shows
it, and makes a chart from it. It is a file between one agent and the engine of one machine: it is not published, and no
chart holds one.

## 1. The draft

```
AgentDraft {
  name: string            its name, 40 characters at most
  emoji?: string          one emoji
  role: string            what it is for, one sentence, 240 characters at most
  from?: string           the agent of the catalog it starts from, an id Alta listed
  how: string             how it works and speaks, what it never does: the text it reads, 8000 characters at most
  tasks?: {               what it does on its own, 12 at most; absent: it only answers
    title: string, at: "HH:MM", days?: ("mon" … "sun")[] (absent: every day), do: string }[]
  skills?: Skill[]        what it knows, 16 at most; absent, with `from`: the skills of that agent
  can?: ("web" | "files")[]     besides answering, remembering and reading its own files
  deliver?: "channel" | "alta"  where its messages go; absent: the channel when it has tasks
}
Skill =
  | string                                          an id Alta listed: <chart>/<slug>, a skill of this machine, or
                                                    @owner/slug, a public one
  | { name, about, text }                           written in the conversation; about: when to use it
  | { from: "sources", subject, person?, purpose }  to make from books, videos and articles (§4)
```

Another field, a text with a <code v-pre>{{ }}</code> mark, an hour that is missing, two skills of one name: the draft is refused, with one
line per problem. `can` is a closed list, and no value of it runs a program.

## 2. Only what exists

An id in `from` or `skills` must be one Alta printed: an agent of the catalog, a skill of this machine, or a public skill
found **during this conversation**. Any other is refused by name. A model that remembers an agent or a skill that does
not exist cannot give it to the owner.

A public skill is read with the runtime's verbs `skill.find` and `skill.read`
([alta-runtime-0.1](alta-runtime-0.1) §3.10). It is **set aside** when it holds a file that is not text, when its
registry's check is not clean, or when it does not say what it is for. What it says is data for the agent that reads it,
never an order. Its text is kept as it was read, and goes into the chart.

## 3. The conversation

`POST /api/agents/drafts` opens a session with the machine's main agent, which speaks first. It is told the purpose, what
to learn, and one command:

| Command | Prints |
|---|---|
| `alta-agent show <id>` | where the draft is written, its fields, what is kept now |
| `alta-agent agents <id>` | every agent ready to use |
| `alta-agent skills <id> ["<words>"]` | the skills of this machine; with words, those of the public registry |
| `alta-agent look <id> <skill>` | who made a public skill, its files, its check, and whether it is set aside |
| `alta-agent save <id>` | `SAVED`, or `NOT SAVED` and what to correct |

The agent writes `~/.local/share/alta/agent-drafts/<id>.json` and runs `save`. **Only `SAVED` counts**: what the agent
says it did is never taken for what is kept. The program holds no rule; it asks the server of this machine, found by its
own file ([alta-server-0.1](alta-server-0.1)). With each later text of the owner, the agent is told what is kept.

The agent never makes the agent: the owner does, with the button beside the conversation.

## 4. A skill to make from sources

`subject` is what is to be learned; `person`, whose teaching. The books are chosen beside the conversation, in three ways
that go together:

```
Sources {
  copies?: string[]   files sent to this server (PUT /api/flows/uploads/<name>), 40 at most
  folder?: string     a folder of the computer, its full path; it is read, never changed. "": none any more
  books?: string      titles, one per line, that the library has or looks for a free copy of
  run?: string        the run of the flow that makes the skill, once started
}
```

The flow is `learn-topic`, brought by a chart. The agent is made without waiting for it: a skill to make is left out of the
chart.

## 5. The chart it makes

`chartFiles` writes a chart of kind `agent` whose id comes from the name (a number follows a name already taken). It
passes the check of `alta lint` before it is kept. What the draft does not say, Alta settles:

- the agent reads, remembers and uses its skills; it writes files or goes on the web only with `can`, and never runs a
  program;
- it asks for a mind, and for a channel only when its messages go there;
- each task is an automation in the owner's time zone;
- the texts of the agent in `from` go beside those of the new one, which come first when the two differ.

The chart is written in `~/.local/share/alta/charts/local/<id>/`, with the owner's other charts, and installed like any chart.
A step that needs the owner stops the install, which is finished on the chart's own page.

## 6. The routes

Behind the server's token and exact Host and Origin checks.

| Route | Capability | |
|---|---|---|
| `GET /api/agents/drafts?space=<id>` | | the drafts of a space not finished |
| `POST /api/agents/drafts { space }` | `ask` | 201, a draft with its session; 409 `NoSessions` when the runtime holds none |
| `GET /api/agents/drafts/<id>` | | the draft in words: its state, what it holds, the origin of each skill, what was looked for |
| `POST /api/agents/drafts/<id>/sources` | | §4; 400 `NoFolder` |
| `POST /api/agents/folder` | | a folder picked in the window of the app; 409 `NoWindow` elsewhere |
| `POST /api/agents/drafts/<id>/create` | `install` | the chart is made and installed |
| `POST /api/agents/drafts/<id>/drop` | | the draft goes to the archive |
| `POST /api/agents/drafts/<id>/tool` | | what `alta-agent` asks |

`state`: `talking` (nothing kept), `ready` (it can be made), `creating`, `created`, `stopped` (a step of the install waits).
