---
title: "Use with an AI agent"
type: guide
split: true
aside: false
description: "Give your coding agent the docs and Alta's tools: llms.txt, Markdown pages, the author MCP and the JSON outputs of the CLI."
---

# Use with an AI agent

By the end of this page, your coding agent (Claude Code, Codex or any other) reads these docs and checks every chart it writes with the rules of the engine.

<Prereqs time="5 minutes">

- The `alta` command on your path: see [Install the CLI](/start/install).
- An agent that can run commands or connect to an MCP server.

</Prereqs>

<Steps>

<Step title="Point it at the docs" id="docs">

The docs are published for agents too. `https://docs.altasystem.ai/llms.txt` opens with the rules an agent follows to write or install a chart, then lists every public page with one line each. Every page is also served as plain Markdown: add `.md` to its address. For a tool that reads whole files, `llms-full.txt` holds the site in one file, and one smaller file holds each section (`llms-start.txt`, `llms-charts.txt`, `llms-store.txt`, `llms-extend.txt`, `llms-reference.txt`).

Give your agent the address of `llms.txt` and let it pick the pages it needs.

<template #code>

```text [Prompt]
Read https://docs.altasystem.ai/llms.txt,
then the pages you need. Write an Agent Chart
in ./morning-brief. Run `alta lint morning-brief`
after every change, and fix every problem it
reports before you stop.
```

</template>
</Step>

<Step title="Connect the author MCP" id="mcp">

`alta mcp --author --root <dir>` starts an MCP server on standard input and output. It gives your agent tools to create, read, write and check content inside one folder, and nothing else: no command, no network, no file outside the root.

Its eleven tools: `docs` (the guides, standards and examples), `schema`, `executors` and `checks` (the closed lists of actions and proofs), `step` (check steps on their own while writing them), `scaffold`, `list`, `read`, `write`, `check` and `pack` (a dry run that writes nothing). Each one is described in [Tools of the author MCP](/reference/mcp/tools).

The author server is not in the npm package yet: it runs from a checkout of the repository (`git clone https://github.com/altasystem-ai/alta.git`, then `npm install` in it). Without a checkout, go to the next step: the CLI checks the same rules.

<template #code>

```sh [Terminal]
claude mcp add alta-author -- node ~/alta/tools/cli/bin/alta.mjs mcp --author --root .
```

</template>
</Step>

<Step title="Or let it use the CLI" id="cli">

Without MCP, the agent runs `alta` like you do. Two outputs are made for it: `alta help --json` describes every command, its options, examples and exit codes, and the versions of every standard; `alta lint --json` gives each problem with its rule, its field, its message and the link to its section of the errors page, where the fix is.

<template #code>

```sh [Terminal]
alta help --json
alta lint morning-brief --json
```

</template>
</Step>

<Step title="Check its work" id="verify">

Whatever the agent wrote, `alta lint` is the judge: what it accepts, the engine installs. Then read the install plan yourself: `alta template` prints every part, sign-in and proof, and writes nothing.

<template #code>

```sh [Terminal]
alta lint morning-brief
alta template morning-brief
```

</template>
</Step>

</Steps>

## Pitfalls

| Do | Avoid |
|---|---|
| Give the agent one folder as its root | A root that holds other projects or secrets |
| Ask it to run `alta lint` until it passes | Trusting a chart that was never checked |
| Let it read the examples through `docs` | Fields invented from memory |

The author tools never touch the machine outside their root folder. An agent working on an owner's machine can only propose actions; the owner agrees to each plan. See [Tokens, capabilities and consent](/reference/mcp/consent).

<NextSteps :items="[
  { title: 'Quickstart', text: 'A first chart in 5 minutes, on any machine.', link: '/start/quickstart', kind: 'tutorial' },
  { title: 'MCP', text: 'The author tools, and what comes next.', link: '/reference/mcp/', kind: 'reference' },
  { title: 'Package an agent', text: 'A real agent, with a sign-in, a schedule and a repair.', link: '/charts/guides/agent', kind: 'guide' },
]" />
