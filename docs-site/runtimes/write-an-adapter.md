---
title: Write an adapter
type: guide
description: "Add a runtime to Alta OS: alta runtime new writes a skeleton adapter, you fill its manifest and write its verbs, and alta runtime test checks it."
---

# Write an adapter

By the end of this page, a skeleton adapter for your runtime passes the conformance charts, and you know what to write next: its manifest, its verbs, its chart. An adapter lets every chart run on one more runtime, with no change to any chart.

An adapter is code of the Alta OS repository, reviewed like every closed list: you write it in a checkout and send it as a pull request.

<Prereqs time="30 minutes">

- A checkout of the [Alta OS repository](https://github.com/altasystem-ai/alta), with Node 22.18 or later and `npm install` done; run the commands below at its root ([Open a first pull request](/contribute/pull-request)).
- The words of [Runtimes](/runtimes/), and the [reference](/runtimes/reference) open next to you.

</Prereqs>

<Steps>

<Step title="Write the skeleton" id="new">

```sh [Terminal]
alta runtime new my-runtime
```

<!-- example: docs-site/.generated/runtimes/new.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the first line: the four files written. An id already in the registry, or a folder that already exists, is refused: nothing is overwritten. The last line names the command that adds your adapter to the registry: it is the last step of this guide.

</Step>

<Step title="Fill the manifest honestly" id="manifest">

The skeleton's manifest says the runtime can do nothing: every capability is `none`.

<!-- example: docs-site/.generated/runtimes/skeleton/runtime.json -->
```json [runtimes/my-runtime/runtime.json]
(drawn from the CLI)
```

Set each capability to the level the runtime really has: `native` when it does it itself, `assisted` when your adapter does it for it, `none` when it cannot. A capability your runtime cannot **enforce** stays `none`: an agent's denied tools (`permissions.tools`) and its list of programs (`exec.allowlist`) are never degraded, so a runtime that cannot refuse a tool is refused for every chart with an agent. Then fill `runtime` (the versions you tested), `hosts`, `local`, `provides` and `repairs`.

Last, the tools and the folders. A chart's permissions name [Alta tools](/runtimes/reference#tools) (`fs.read`, `shell.run`, `web.browse`…), never your runtime's own.

| Field | What to write |
|---|---|
| `tools.map` | For each Alta tool, the units of your runtime that give it: one tool, or a toolset that gives several. Leave out a tool your runtime does not have. |
| `tools.always` | The inner tools your runtime gives every agent and cannot take away. |
| `tools.mcp` | How it names an MCP tool, with `{server}` and `{tool}`. |
| `bin` | The folder where your runtime installs programs, if it has one of its own. |
| `home` | Where your runtime keeps its state (`~/.my-runtime`). |
| `profile` | How it keeps a named second install, if it can ([where the runtime lives](/runtimes/reference#home)). |

Build every path of that state from `runtimeHome` (`runtimes/lib/home.mjs`), never from the folder's name.

```json [runtimes/my-runtime/runtime.json: tools]
{
  "tools": {
    "map": { "fs.read": "file", "fs.write": "file", "shell.run": "terminal", "web.browse": "browser" },
    "always": ["memory.use"],
    "mcp": "mcp__{server}__{tool}"
  }
}
```

You never write which tools are the floor, reach the network or reach another agent: that comes from the list of Alta tools. When a unit gives several Alta tools, an agent allowed only some of them is installed without that unit; the consent step names what is left out. Never widened.

</Step>

<Step title="Run the conformance charts" id="test">

```sh [Terminal]
alta runtime test my-runtime
```

<!-- example: docs-site/.generated/runtimes/test-new.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the last line: `conformant: 0 failed`. Four sets of conformance charts are linted, then bound to your manifest:

| Charts | What they hold |
|---|---|
| `hello` | One agent with its files |
| `clock` | An agent and an optional daily automation |
| `drill` | Two agents, a required automation, a channel |
| `threads` | Two charts, `threads-lead` and `threads-member`: the first opens a thread with the second (`thread.open`, `thread.read`) |

Each result must be the one the manifest's levels promise: with every capability `none`, every chart is blocked, and the skeleton is conformant. As you raise a level, the result moves: `clock` is installed without its automation on a runtime with no `schedule`, `drill` is blocked there.

The same test on the adapter `openclaw`:

```sh [Terminal]
alta runtime test openclaw
```

<!-- example: docs-site/.generated/runtimes/test-first.txt -->
```text [Output]
(drawn from the CLI)
```

</Step>

<Step title="Write the verbs" id="verbs">

The skeleton's `adapter.mjs` answers `describe` and `detect`; every other verb answers "not yet".

<!-- example: docs-site/.generated/runtimes/skeleton/adapter.mjs -->
```js [runtimes/my-runtime/adapter.mjs]
(drawn from the CLI)
```

Write `detect` first: read only, the runtime's version and whether it answers, never a model call. Then `locate`: where your runtime keeps its state (`runtime: { home, profile? }`) and, for an agent, where its folder, its working folder and each of its chart files are. Then each writing verb, its `plan` before its `apply`: `plan` reads the live state and returns the card the owner agrees to, and writes nothing. Keep to the rules of the [reference](/runtimes/reference#verbs): idempotent, nothing deleted, no secret in any answer, every input and output in JSON.

- `agent.render` gets a `RenderInput`: the agent's files, its model, its tools as Alta tools, its skills and its automations, all resolved by the server. Your adapter never reads Alta's own files.
- A secret is never in a verb's input: read it from `ctx.secrets`, and give it to the runtime on its standard input or its own secret store, never in its arguments or a log.
- `runtime.install` and `runtime.update` run as jobs. If your install takes more than a few seconds, answer `apply` with `{ ok: true, job }`.
- `automation.set` names the agent and the automation's key: keep your own map from them to the runtime's job.

With the sandbox on, `alta runtime test` also loads your code: it checks the verbs, that `describe` answers the manifest, and calls `detect` on the fake programs only. Run it with `ALTA_SANDBOX=1`, a temporary `ALTA_USER_HOME` and the fakes of the repository on `ALTA_BIN_PATH`; the skeleton's own test runs with `node --test runtimes/my-runtime/adapter.test.mjs`.

When the verbs are written, `alta runtime test my-runtime --live` drives them through the server on the runtime itself: for each conformance chart it can run, it renders each agent, checks it, locates its files, turns its automations on and off, then removes it. It also checks that two instances of one space are kept apart.

The live test writes to the runtime in the home `ALTA_USER_HOME` names, so run it in a test machine (a virtual machine), or with the sandbox on and the fakes.

</Step>

<Step title="Give the owner its sessions" id="sessions">

This step is optional. Without it, the owner still installs charts on your runtime, and sees no session of its agents.

A session is a conversation with one agent that the owner follows live. The contract is ACP, the [Agent Client Protocol](https://agentclientprotocol.com): if your runtime has a program that speaks ACP on standard input and output, the seven session verbs are that program's argv and the names of its sessions. `runtimes/lib/acp.mjs` is the client: `connect({ program, args, onUpdate, onAsk })` starts the program with a constant argv and gives you `request` and `notify`; `initializeParams` says the client reads no file and opens no terminal for the agent.

Answer `session.list`, `session.new`, `session.load`, `session.prompt`, `session.mode`, `session.cancel` and `session.close`, all seven. Pass each ACP update to `ctx.update` unchanged, and each permission request to `ctx.ask`; when nobody can be asked, answer `{ outcome: "cancelled" }`, never a yes. The [reference](/runtimes/reference#session-verbs) lists each verb's input and output; `runtimes/openclaw/lib/sessions.mjs` is a complete example.

</Step>

<Step title="Give the owner its automations" id="automations">

This step is optional. Without it, the automations of a chart still run on the runtime, and no page lists them.

An automation is what an agent does on its own, at a time the runtime keeps. Answer `automation.list`, `automation.runs`, `automation.write` and `automation.remove`, all four, over the runtime's own scheduler. Name each automation by the key `observe` gives it, give its owner label when a chart made it, and refuse to write or remove such an automation (`code: "ChartOwned"`) unless the input carries the same `owner`. Translate the runtime's schedule to `when`: five cron fields, an interval or one time; leave `when` out for what the clock does not start. Build every argv from constants and checked values, never a shell string. The [reference](/runtimes/reference#automation-verbs) lists each verb's input and output; `runtimes/openclaw/lib/automations.mjs` is a complete example.

</Step>

<Step title="Write its chart, then register it" id="chart">

The skeleton wrote the runtime chart, `runtime-my-runtime`, the chart of kind `runtime` that installs your runtime and proves it alive:

<!-- example: docs-site/.generated/runtimes/skeleton/runtime-my-runtime/chart.json -->
```json [runtimes/my-runtime/runtime-my-runtime/chart.json]
(drawn from the CLI)
```

Add its repairs, its online services and its support notes. When `alta runtime test my-runtime` passes, run `npm run runtimes:gen`. It writes the registry again from every `runtimes/*/runtime.json`, so you never edit it by hand; a test fails while the registry is stale.

From then on `alta runtime list` shows the adapter, `alta lint` says which charts run on it, and the engine can bind a machine to it.

</Step>

</Steps>

<NextSteps :items="[
  { title: 'Adapter reference', text: 'The manifest, the verbs, the routing.', link: '/runtimes/reference', kind: 'reference' },
  { title: 'alta runtime', text: 'list, new and test, every option.', link: '/reference/cli/runtime', kind: 'reference' },
  { title: 'Propose a change to a standard', text: 'When a runtime needs a capability the list does not have.', link: '/contribute/standards', kind: 'guide' },
]" />
