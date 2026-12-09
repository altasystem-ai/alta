# The OpenClaw adapter

The adapter of the runtime OpenClaw ([alta.runtime/0.1](../../docs/standards/alta-runtime-0.1.md)): `adapter.mjs`
answers the verbs, each writing one over an executor of `exec/`, each check over a file of `checks/`. Its manifest is
`runtime.json`; its runtime chart is `runtime-openclaw/`.

## The owner label and `observe` (alta-runtime §3.2)

The server gives each object a chart creates an owner label, `{ chart, revision }`: in `agent.render` (the agent and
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

**`observe {}`** reads three commands of OpenClaw, read only, in parallel: `openclaw agents list --json`,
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
