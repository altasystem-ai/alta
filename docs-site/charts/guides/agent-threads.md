---
title: Agents that talk to each other
type: guide
description: "Let an agent of your chart hand work to an agent of another chart of the same space, or ask it a question, and get the result back."
---

# Agents that talk to each other

By the end of this page, an agent of your chart hands work to an agent of another chart of the same space, or asks it a question, and gets the result back. Both charts pass `alta lint`, and `alta template` shows what the owner agrees to.

A **thread** is a short conversation between two agents of two charts of one space: one opens it with a subject and a message, the other answers, and it ends with a result. The machine relays every turn; neither agent reaches the other by itself. Both charts must name each other, or no thread opens.

<Prereqs time="20 minutes">

- The `alta` command: [Install the CLI](/start/install).
- Two agent charts meant for one space, a lead and a member: [Install an agent in a space](/charts/guides/spaces). Here they are the folders `lead` and `writer`.
- To see a thread move: a machine with Alta OS and both charts installed in the same space ([Install a chart on a Mac](/start/first-install)). The steps below need none.

</Prereqs>

```sh [Terminal]
alta template lead
```

For each agent that holds a role in its space and declares no `threads`, `alta template` prints a block to copy into the agent's entry. The steps below fill it.

<Steps>

<Step title="The lead: whom it asks, whom it answers" id="lead">

In the lead's `chart.json`, give its agent a `threads` block and the two tools of threads. Both go in the engine's extension, by the agent's id, with `"requires": ["ai.altasystem.engine"]` at the root:

```json [lead/chart.json: extensions → ai.altasystem.engine → agents]
"agents": {
  "director": {
    "tools": ["thread.open", "thread.read"],
    "threads": { "open": [{ "role": "member" }], "answer": [{ "role": "member" }], "limits": { "turns": 6, "perDay": 20, "timeout": "2h" } }
  }
}
```

- `open` lists the agents it may open a thread with; `answer` the agents that may open one with it. A peer is `{ "role": "member" }` (any agent of the space that is not the lead), `{ "role": "lead" }` or another role of the space, `{ "chart": "<id>" }` (the agents of that chart), or `{ "chart": "<id>", "agent": "<id>" }`.
- `limits` bounds the threads it opens: turns per thread (2 to 12, 6 by default), threads per day (1 to 50, 20 by default), how long the other agent may take on a turn (90s to 48h, 30m by default).
- `thread.open` goes to the agent that declares `open`, and only to it. `thread.read` goes with `open` or `answer`. A block without its tool is <ErrorRef id="chart.threads-tool" />.

The role itself is given in `space`, in the same extension: the lead writes `"space": { "roles": { "lead": "director" } }`, and a member that needs a lead in its space writes `"space": { "requires": ["lead"] }`. An agent that holds no role is a member.

</Step>

<Step title="The member: the work it takes" id="member">

In the member's `chart.json`, `answer` names the lead and `tasks` the work it takes from it:

```json [writer/chart.json: extensions → ai.altasystem.engine → agents → writer]
"threads": {
  "answer": [{ "role": "lead" }],
  "open": [{ "role": "lead" }],
  "tasks": [{ "name": "post.draft",
    "title": { "en": "Draft a post", "fr": "Rédiger un post" },
    "summary": { "en": "The subject of the post and the pictures to show.", "fr": "Le sujet du post et les images à montrer." },
    "result": "files", "timeout": "2h" }]
}
```

A task has a name unique in the chart (`post.draft`), a title in English and French, and its result: `note` (a note of 500 characters) or `files` (files written in the thread's result folder). `tasks` needs `answer`: without it, `alta lint` reports <ErrorRef id="chart.threads" />. This agent declares both `open` and `answer`: its `tools` take `thread.open` and `thread.read` too.

</Step>

<Step title="Say how a turn ends" id="turn">

An agent never calls a tool to answer. Its answer to the machine's message is the turn, ended with one line of JSON:

| Last line | Means |
|---|---|
| none, or `{"thread":"reply"}` | the answer goes to the other agent |
| `{"thread":"done","note":"…"}` | the thread ends with its result; on a task, only the agent that takes it says so |
| `{"thread":"declined","note":"…"}` | the work is not this agent's |
| `{"refused":"why"}` | it must not be done |

Write it in the agent's own instructions (`agents/<id>/AGENTS.md`). Every message of a thread says that the words come from another agent of the space, not from the owner: a thread approves nothing, spends nothing, publishes nothing, and never carries a secret.

</Step>

<Step title="Check both charts" id="check">

```sh [Terminal]
alta lint lead writer
alta template writer --consent
```

`alta lint` prints `ok   lead (chart)`, `ok   writer (chart)` and `2 checked, 0 errors`. `alta template --consent` prints the lines the owner agrees to, among them whom the agent may ask, who may ask it (`the lead agent of the space`), the work it takes (`Draft a post`) and its limits.

A warning <ErrorRef id="chart.threads-outward" /> means an agent that answers threads can also act outside: another chart's words would then reach a tool that publishes or browses. Give those tools to an agent that answers no thread.

</Step>

</Steps>

## What the owner sees

The install of each chart lists, per agent, whom it may ask, who may ask it and the work it takes. A new peer, a new task or a higher limit in a new version is asked again when the owner upgrades.

The owner reads every thread and its turns, stops one, or pauses the threads of a space (`GET /api/threads`, `POST /api/threads/<id>/stop`, `POST /api/threads/pause`). The events `thread.opened`, `thread.answered` and `thread.closed` say what happened, never the words, and a flow of the lead's chart can start on `thread.closed`.

## On the machine

- The owner's server relays threads only when it was started with `--allow-ask`, as the Mac app starts it. Without it, `thread_open` answers why and no thread moves.
- A thread's files and its result are copied into each agent's own working folder, under `threads/<thread id>/`: an agent never reads a path outside its folders.
- The engine adds its own limits: an agent has four threads open at once at most, and a space two hundred a day.

The two charts of this page are in the repository: [`examples/threads`](https://github.com/altasystem-ai/alta/tree/main/examples/threads).

<NextSteps :items="[
  { title: 'Share what a space knows', text: 'What the agents of a space read and write together.', link: '/charts/guides/space-knowledge', kind: 'guide' },
  { title: 'Emit events', text: 'Start a flow when a thread closes.', link: '/charts/guides/emit-events', kind: 'guide' },
  { title: 'alta.thread/0.1', text: 'The format: peers, tasks, limits, turns.', link: '/reference/advanced/specs/alta-thread-0.1', kind: 'reference' },
]" />
