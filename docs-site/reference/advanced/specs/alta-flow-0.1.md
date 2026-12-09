---
title: "alta.flow/0.1: a flow of work"
type: "reference"
---

# alta.flow/0.1: a flow of work

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-flow-0.1.md"><code>docs/standards/alta-flow-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/flows/flow.ts`](/reference/advanced/core-api/flows-flow) (types, `checkFlow`, `flowWarnings`), [`core/flows/run.ts`](/reference/advanced/core-api/flows-run) (`alta.run/0.1`: the run and the
only rules that move it), [`server/flows/`](https://github.com/altasystem-ai/alta/tree/main/server/flows) (the doers, the store, the local engine, the `alta-flow` command),
`runners/inngest/` (the same rules on Inngest), [`docs/standards/schemas/alta.flow.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.flow.schema.json). Tests:
[`tests/flows.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/flows.test.ts), [`tests/flows-inngest.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/flows-inngest.test.ts). Examples: [`examples/flow/translate-review`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/translate-review),
[`examples/flow/course-localization`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/course-localization). Proposal: RFC 0006 (`rfcs/0006-flows.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

An Agent Chart ([alta-chart-0.1](alta-chart-0.1)) installs agents and proves they are there. A **flow** says how
one piece of work (a course, a video, a report) goes from its inputs to its outputs through several steps: who does
each step (an agent, a script, a person), what it reads and writes, where someone says yes or no, and where a no sends
the work back. A flow names no runtime and no engine:

- its **agents** run on the runtime their chart is bound to (OpenClaw, Hermes, any adapter of
  [alta-runtime-0.1](alta-runtime-0.1)), reached by the verb `send`;
- the flow runs on any **engine** that follows the run rules of §6: the local engine of this repository, Inngest
  (`runners/inngest/`), another one later. Two engines that follow them run a flow the same way.

## 1. Words

| Word | Meaning |
|---|---|
| flow | the folder and its `flow.json` |
| input | what a person gives to start a run: a file, files, a text, a choice, choices |
| step | one stage of the work, done by an agent, a script or a person |
| instance | one run of a step; a step with `each` has one instance per chosen item (`translate@en`) |
| name | what a step writes and another reads (`draft`, `video-out`): a folder of the run |
| verdict | a step that says yes or no; a no sends the work back to an earlier step, with a comment |
| round | how many times a step was sent back, plus one |
| run | one piece of work going through the flow (`alta.run/0.1`) |
| engine | what moves runs: starts steps, waits for people, keeps the run |

## 2. Layout on disk

```
<id>/
  flow.json            required
  README.md            for people; never parsed
  briefs/<step>.md     the instructions of an agent step, or what a person is shown
  scripts/…            the programs of script steps (.mjs, .js, .py, .sh) and the files they import
```

JSON, UTF-8, no comments; `"$comment"` is allowed on every object and ignored. Paths are relative, with `/`, never `..`.

## 3. The flow

```
Flow {
  schema: "alta.flow/0.1"
  id: ^[a-z][a-z0-9-]{1,40}$
  version: semver
  title: Text, summary?: Text            Text: { en, fr?, … }
  chart?: <chart id>                     the chart whose agents do the agent steps
  inputs: { <name>: Input }
  services?: Service[]
  steps: Step[]                          1 to 64
  outputs?: <name>[]                     what the run delivers
}
Input {
  kind: "file" | "files" | "text" | "choice" | "choices"
  label: Text, hint?: Text
  required?: boolean                     default true; an input left out is "absent" for `when`
  accept?: string[]                      file, files: extensions, lower case, no dot
  choices?: { id, label: Text }[]        choice, choices
}
Service {                                an online service a step calls (an external API)
  id, title: Text
  hosts: string[]                        host names, no scheme, port or path
  data: ("prompts" | "files" | "messages" | "media")[]   what leaves the machine
  secret?: ^[A-Z][A-Z0-9_]{1,63}$        the NAME of the secret the step gets in its environment; never its value
  spends?: "none" | "model" | "service"
}
```

Names (`<name>`: inputs, what steps write) and step ids match `^[a-z][a-z0-9-]{0,31}$`; a step id is never an input's
name.

## 4. Steps

```
Step {
  id, title: Text
  by: "agent" | "script" | "human"
  agent?: <agent id of the chart>        by agent
  brief?: "briefs/<step>.md"             by agent: required; by human: what the person is shown
  run?: "scripts/<file>.mjs|.js|.py|.sh" by script
  ask?: "review" | "files" | "text"      by human
  service?: <service id>                 by agent or script: the online service it calls
  after?: <step id>[]                    what must be done (or skipped) first
  each?: <input of kind choices>         one instance per chosen item
  when?: { input, is: "given" | "absent" }   on an input with required: false
  reads?: <name>[]                       inputs, or what a step before it writes
  writes?: <name>[]                      each name is written by one step only
  verdict?: { back: <step id>, max?: 1…10 (default 3) }
  retry?: { times: 0…5, wait?: Duration }    by agent or script
  needs?: RuntimeCapability[]            by agent: alta-runtime §2.1
  tools?: AltaTool[]                     by agent: alta-runtime §6, the tools it must be allowed for this step
  spends?: "none" | "model" | "service"
  timeout?: Duration                     90s, 30m, 2h, 7d; default 1h for an agent or a script
}
```

**Three kinds of step, one contract.** An agent step thinks with a mind (the LLM steps); a script step runs code of
the flow's folder (transcoding, a file format, a call to an online service); a human step waits for a person. Each
reads names and writes names; the engine never looks inside what they write.

- **Order.** A step starts when every step of its `after` is done or skipped. `reads` must name inputs or names written
  by a step that comes before it (in its `after`, directly or not). `after` has no cycle: going back is a verdict.
- **Items.** A step with `each: "languages"` runs once per chosen language, as `translate@en`, `translate@nl`, …; it
  writes `work/<name>@<item>/`. A step of the same `each` after it waits for the same item only; a step without `each`
  after it waits for every item (a join) and reads one folder per item.
- **Skipping.** A step whose `when` does not hold is skipped at start (`transcribe` when a script was given); a step
  after it does not wait for it, and a name it would write is left out of what a reader gets.
- **Verdicts: the loop back.** A step with `verdict` says yes or no. On no, the step `back` (the same item) runs again,
  one round more, with the comment; it and every step after it go back to waiting and run again. After `max` rounds
  without a yes, the run fails. A human `review` always has a verdict; `back` is never a review. A step that is sent back
  sees every comment of the earlier rounds.
- **Retry.** A failed agent or script step is tried again `retry.times` times, `retry.wait` apart, then the run fails.
  A failure no retry can fix (a missing secret, a missing file of the flow) fails at once.
- **Services.** A step that calls an online service names it: the service says the hosts and what leaves the machine,
  and the engine gives the step the service's secret, and only that one, in its environment.

## 5. How a step is done

### 5.1 An agent step

The engine sends the agent one message, through the bound runtime (`send`, [alta-runtime-0.1](alta-runtime-0.1)
§3) or Claude Code on the machine: the brief, then a block it writes itself, never templated in the flow:

```
---
Flow: <id> <version> · run <run id> · step <step> (<item>) · round <n>
Choices of this run: - <input>: <value>
Read:  - <name>: <absolute path>
Write your results as files in these folders (create them): - <name>: <absolute path>
This step is done again. What was said about the earlier rounds: - round <n>, <instance>: <comment>
End your answer with one line of JSON: {"verdict":"yes"} … | {"note":"…"}
```

The last line of the answer is its outcome (§5.3). The agent is allowed the step's `tools`; a runtime that cannot give
them, or lacks a capability of `needs`, cannot run the step.

### 5.2 A script step

`<interpreter> <flow folder>/<run>`, in the run's folder, with a constant argv (`node` for `.mjs`/`.js`, `python3` for
`.py`, `sh` for `.sh`). Standard input is one JSON document:

```
{ "schema": "alta.flow-step/0.1", "run", "flow": { id, version }, "step", "item"?, "round",
  "inputs": { <choice and text inputs> }, "reads": { <name>: path | paths | { <item>: path } },
  "writes": { <name>: folder }, "comments": [ { round, from, text, at } ], "dir" }
```

Its environment holds `PATH`, `HOME`, `LANG`, `ALTA_FLOW_RUN`, `ALTA_FLOW_STEP`, `ALTA_FLOW_ITEM`, `ALTA_FLOW_DIR`, and
the secret of its service when it has one, and the engine's variables named `FLOW_*` (the flow's own settings, never a
secret): nothing else of the engine's environment. Exit 0 is success; its last line
may be the outcome (§5.3). Its output is kept in `logs/` of the run.

### 5.3 The outcome

The last line of an agent's answer or a script's output: `{"verdict": "yes" | "no", "comment": "…", "note": "…"}`.
A step with a verdict must give one, else it failed; any other step may give a short `note` shown to people.

### 5.4 A human step

The run waits (`asking`). `review`: the person says yes, or no with a comment (required). `files`: the person gives
files, copied into the step's first `writes` folder. `text`: the person writes a text, kept as `text.md` there.

## 6. The run (`alta.run/0.1`)

```
Run {
  schema: "alta.run/0.1", id: ^[a-z0-9][a-z0-9-]{5,63}$
  flow: { id, version }, inputs: { <name>: string | string[] }
  state: "running" | "asking" | "done" | "failed" | "cancelled"
  engine?: string                        the engine that moves it; another never touches it
  steps: { <step>[@<item>]: StepRun }
  error?, startedAt, endedAt?
}
StepRun {
  step, item?, state: "waiting" | "running" | "asking" | "done" | "skipped" | "failed"
  round, tries, attempt                  attempt: how many times it began; an engine names each attempt by it
  comments: { round, from, text, at }[], verdict?, note?, error?, startedAt?, endedAt?
}
```

The rules are the functions of [`core/flows/run.ts`](/reference/advanced/core-api/flows-run), pure: `startRun` (instances, skips), `ready` (what may start),
`begin`, `settle` (an outcome: done, retried, failed, or sent back), `retryAfter`, `cancel`, `ioOf` and `scriptInput`
(where an instance reads and writes), `agentMessage` and `parseAnswer` (§5). An engine keeps the run, calls them, and
does the steps; it decides nothing else. `asking` means the run waits for people only.

## 7. On the machine

`ALTA_FLOWS_HOME`, else `~/.local/state/alta/flows/`:

```
runs/<run id>/run.json                 the Run, written whole and atomically
runs/<run id>/flow/                    the flow's folder, copied at start: a run never changes flow midway
runs/<run id>/inputs/<name>/           the files given at start, copied
runs/<run id>/work/<name>[@<item>]/    what the steps write
runs/<run id>/logs/                    the output of each script and agent
runs/<run id>/answers/                 a person's answer waiting for an engine that runs elsewhere
approvals.json                         the flows whose scripts the owner agreed to run, file by file (sha256)
secrets.env                            NAME=value, 0600: the services' secrets when not in the environment
```

**Scripts are code: the owner approves them.** A flow with a script step runs only once the owner approved its folder
as it is (`alta-flow approve <folder>`: the sha256 of every file, since a script may import its neighbours). Any change
asks again (`flow.approve`). A flow from someone else is read before it is approved, as a program would be.

## 8. Workflow runtimes (engines)

As agents run on an agent runtime through its adapter ([alta-runtime-0.1](alta-runtime-0.1)), flows run on a
**workflow runtime** through its adapter. A flow never names one; the owner picks it when a run starts
(`--engine`), and a run keeps the one it started on (`Run.engine`). Every engine:

- keeps the run and moves it only with the functions of §6 (it decides nothing else);
- does agent and script steps with the same doers ([`server/flows/execute.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/execute.mjs)), so a step behaves the same everywhere;
- answers four commands: **start** (a prepared run), **answer** (a person's answer, kept in `answers/` first),
  **cancel**, **status** (the `run.json` it writes);
- declares a manifest `alta.flow-engine/0.1` ([`core/flows/engine.ts`](/reference/advanced/core-api/flows-engine), `checkEngine`):

```
FlowEngine {
  schema: "alta.flow-engine/0.1", id, title: { en, fr }, adapter: semver
  needs?: { program, version }           what it needs outside Alta
  capabilities: { durable, wait.people, sleep, parallel, cancel, dashboard, edit.visual }   each true or false
  hosts: ("local" | "server")[]
}
```

| Engine | Manifest | durable | wait.people | sleep | parallel | cancel | dashboard | edit.visual |
|---|---|---|---|---|---|---|---|---|
| `local` | [`server/flows/engine.json`](https://github.com/altasystem-ai/alta/blob/main/server/flows/engine.json) | no (state on disk, `resume`) | yes | no | yes | yes | no | no |
| `inngest` | `runners/inngest/engine.json` | yes | yes | yes | yes | yes | yes | no |
| `n8n` (planned) | | yes | yes (Wait node, resumed by a webhook) | yes | yes | yes | yes | yes |

**n8n, planned.** Its adapter would turn a flow into an n8n workflow (one node per step, the loops back as edges),
each node calling the flow's worker to do its step with the same doers, and a Wait node resumed by `answer` for people.
Its interest is `edit.visual`: a person sees the flow in n8n's editor. The flow stays the source: what is arranged in
n8n is not written back.

### 8.1 The local engine

[`server/flows/local.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/local.mjs): in the process that runs it, no dependency. It starts each instance as soon as it is ready,
several at once, and stops at people's steps; the state is on disk, so a later command goes on (`resume()` picks up
runs a stopped process left: a step that was running runs again, so a step must be safe to run twice).

### 8.2 Inngest

`runners/inngest/`: one durable Inngest function per flow, `alta-flow-<id>`, started by the event `alta/flow.start`
`{ run, flow }` once the run's folder is prepared. Agent and script steps are `step.run`, named by instance and attempt
(`do-<key>#<attempt>`), in parallel when several are ready; a retry waits with `step.sleep`; people are waited for with
`step.waitForEvent("alta/flow.answer", { if: run })`, after reading the answers already given (`answers/`), so an
early answer is never lost; `alta/flow.cancel` stops the function. The run file is written only by the function's
`save-*` steps. It runs on `inngest dev` while building, and on a self-hosted `inngest start` on a server or a Mac
mini (`runners/inngest/README.md`).

## 9. Command line

`alta-flow` (`node server/flows/cli.mjs`): `check <folder>`, `approve <folder>`, `start <folder> name=value…
[--engine local|inngest]`, `status [run]`, `answer <run> <step> yes | no "<comment>" | --files <path>… | --text "<text>"`,
`cancel <run>`, `resume`. A choices or files input takes `name=a,b`.

## 10. What a flow is not

- Not an install: what a flow's agents and programs need is installed by a chart (its parts, needs, sign-ins).
- Not a schedule: an automation of a chart, or the owner, starts a run.
- Not code: a flow is data; its scripts are files the owner approved, run with a constant argv.

## 11. Validator

`checkFlow(flow, { files?, agents? })`: every message ends with its rule id, `(flow.<rule>)`; the rules and their fixes
are in `packages/sdk/src/rules.ts` (errors page of the docs). `alta lint flow.json` reads it like any content file.
`flowWarnings`: no chart or folder given, a title without French, an agent or script step without timeout, no outputs.
