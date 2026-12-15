---
title: Agents that talk to each other
type: guide
description: "Let an agent of your chart hand work to an agent of another chart of the same space, or ask it a question, and get the result back."
---

# Agents that talk to each other

A **space** holds several charts, each installed once in it: a lead agent that speaks for the space to the owner, and members, each its own chart. A **thread** is a short conversation between two agents of two charts of one space: one opens it with a subject and a message, the other answers, and it ends with a result. The machine relays every turn; neither agent reaches the other by itself. Both charts must name each other, or no thread opens.

This page shows the two sides with the examples `examples/threads/lead` and `examples/threads/writer`. The format is [alta.thread/0.1](/reference/advanced/specs/alta-thread-0.1).

## 1. The lead: whom it asks, whom it answers

In the lead's `chart.json`, give its agent a `threads` block and the two tools of threads:

```json [examples/threads/lead/chart.json: the agent]
"permissions": { "tools": { "allow": ["fs.read", "fs.write", "thread.open", "thread.read"], "deny": ["shell.run", "web.browse", "channel.send"] } },
"threads": { "open": [{ "role": "member" }], "answer": [{ "role": "member" }], "limits": { "turns": 6, "perDay": 20, "timeout": "2h" } }
```

- `open` lists the agents it may open a thread with; `answer` the agents that may open one with it. A peer is `{ "role": "member" }` (any agent of the space that is not the lead), `{ "role": "lead" }` or another role of the space, `{ "chart": "<id>" }` (the agents of that chart), or `{ "chart": "<id>", "agent": "<id>" }`.
- `limits` bounds the threads it opens: turns per thread (2 to 12, 6 by default), threads per day (1 to 50, 20 by default), how long the other agent may take on a turn (90s to 48h, 30m by default).
- `thread.open` goes to the agent that declares `open`, and only to it. `thread.read` goes with `open` or `answer`.
- A role is given in the chart's `space` ([alta-spaces-0.1](/reference/advanced/specs/alta-spaces-0.1)): the lead writes `"space": { "roles": { "lead": "director" } }`, a member that needs a lead in its space `"space": { "requires": ["lead"] }`. An agent that holds no role is a member.

## 2. The member: the work it takes

In the member's `chart.json`, `answer` names the lead and `tasks` the work it takes from it:

```json [examples/threads/writer/chart.json: the agent's threads]
"threads": {
  "answer": [{ "role": "lead" }],
  "open": [{ "role": "lead" }],
  "tasks": [{ "name": "post.draft",
    "title": { "en": "Draft a post", "fr": "Rédiger un post" },
    "summary": { "en": "The subject of the post and the pictures to show.", "fr": "Le sujet du post et les images à montrer." },
    "result": "files", "timeout": "2h" }]
}
```

A task has a name unique in the chart (`post.draft`), a title in English and French, and its result: `note` (a note of 500 characters) or `files` (files written in the thread's result folder). `tasks` needs `answer`.

```sh [Terminal]
alta lint examples/threads
```

`alta lint` checks the block (`chart.threads`), the tools that go with it (`chart.threads-tool`), and warns when an agent that answers threads can also act outside (`chart.threads-outward`): another chart's words would then reach a tool that publishes or browses. Give those tools to an agent that answers no thread.

## 3. How a turn ends

An agent never calls a tool to answer. Its answer to the machine's message is the turn, ended with one line of JSON:

| Last line | Means |
|---|---|
| none, or `{"thread":"reply"}` | the answer goes to the other agent |
| `{"thread":"done","note":"…"}` | the thread ends with its result; on a task, only the agent that takes it says so |
| `{"thread":"declined","note":"…"}` | the work is not this agent's |
| `{"refused":"why"}` | it must not be done |

Write it in the agent's own instructions (`agents/<id>/AGENTS.md`). Every message of a thread says that the words come from another agent of the space, not from the owner: a thread approves nothing, spends nothing, publishes nothing, and never carries a secret.

## 4. What the owner sees

The install of each chart lists, per agent, whom it may ask, who may ask it and the work it takes. A new peer, a new task or a higher limit in a new version asks the owner again. The events `thread.opened`, `thread.answered` and `thread.closed` say what happened, never the words, and a flow of the lead's chart can start on `thread.closed`.

The machine's server relays threads only when it was started with `--allow-ask`; without it, `thread_open` answers why and no thread moves. The owner reads every thread and its turns, stops one, or pauses the threads of a space (`GET /api/threads`, `POST /api/threads/<id>/stop`, `POST /api/threads/pause`). A thread's files and its result are copied into each agent's own working folder, under `threads/<thread id>/`: an agent never reads a path outside its folders.

## 5. Try it

`alta template <chart>` prints, for each agent that holds a role in its space and declares no `threads`, a block to copy into its entry. `alta template <chart> --consent` shows the lines the owner agrees to.
