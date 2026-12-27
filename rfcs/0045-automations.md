# RFC 0045: Automations: what the agents do on their own, seen, made and kept by project

| | |
|---|---|
| State | accepted |
| Format | `alta.runtime/0.1` (four optional automation verbs, §3.6), the table of routes (`/api/automations`), a file of the server (`alta.automations/0.1`) |
| Issue | none (from the owner's request: see the automations and the time they run, and have automations in a project) |
| Authors | the maintainers |

## Problem

A chart declares automations, and the runtime starts them at their time. Once installed, they are out of sight:

- **Nothing says when.** `observe` names each automation with its state, its last run and its next one, for the
  engine's sync. No page shows them: an owner does not know what runs tonight, nor what ran this morning.
- **A failure is silent.** An automation whose run failed looks the same as one that worked until somebody opens the
  runtime's own page.
- **An owner cannot make one.** "Every morning at 8, say which loaves ran out yesterday" needs a chart today. The
  runtime's scheduler takes such a job in one command; no page of this server offers it.
- **A project has none.** A session started in a project works in its folder with its context (RFC 0042). An
  automation cannot: "check the broken links of the site every Monday" has no way to say *of this project*.

## Proposal

### 1. Four automation verbs, all of them or none

An **automation** is what an agent does on its own, at a time the runtime keeps. The runtime starts it; the server
only reads and asks. Four verbs are added to `alta.runtime/0.1`, called by the server only, with one mode (as the
session verbs). An adapter answers all four or none: with one missing, the server answers `support: "none"`.

| Verb | Input | Output |
|---|---|---|
| `automation.list` | `{}` | `{ automations: RuntimeAutomation[] }`: every automation of the runtime, from a chart or not |
| `automation.runs` | `{ key, n? }` (`n`: 1 to 100, 20 when absent) | `{ runs: RuntimeRun[] }`, the newest first |
| `automation.write` | `{ key?, agent, title, when, text, deliver? }` | `{ key }`: made (no `key`; it is on) or changed (`key`) |
| `automation.remove` | `{ key }` | `{}` |

```
When = { cron: string, tz?: string }        five fields (minute hour day month weekday); numbers, *, lists, ranges, steps
     | { every: string }                    a number and m, h or d: "30m", "2h", "1d"
     | { at: string }                       one time, ISO with its zone
RuntimeAutomation {
  key: string                               the name `observe` gives it
  agent?: string                            the runtime name of its agent
  owner?: { chart, revision, space? }       the owner label, when a chart made it
  fixed?: true                              something declares it (a chart, the engine's install, a part of the
                                            runtime): `automation.write` and `automation.remove` refuse it
  title?: string                            one line, 80 characters at most
  when?: When                               absent when something else than the clock starts it
  text?: string                             what the agent is told, 16000 characters at most
  state: "on" | "off" | "unknown"
  next?: ISO date                           only when it is on
  lastRun?: { at, status, ms? }             status: "ok" | "failed" | "skipped" | "unknown"
  running?: true
  deliver?: boolean                         whether the result is sent to the agent's channel
}
RuntimeRun { at: ISO date, status, ms?, summary?, session? }   summary: one line of 300 characters at most;
                                                               session: the runtime's id of the session it ran in
```

`automation.write` and `automation.remove` refuse an automation that is `fixed` (`code: "ChartOwned"`): its text and
its times are whoever declares it's, and a chart's next sync would write them again. The verb `automation.set` (on, off,
once) is unchanged and takes any automation, a chart's included.

### 2. The routes `/api/automations`

A page never talks to the runtime. It calls:

| Route | Cap | Answers |
|---|---|---|
| `GET /api/automations?space=<id>[&project=<id>][&from=<ISO>&to=<ISO>]` | | `{ automations: AutomationRow[], support, zone, times? }` |
| `POST /api/automations { space, agent: { chart, agent }, project?, title, when, text, deliver? }` | ask | `201 { automation }` |
| `GET /api/automations/<id>[?n=1..100]` | | `{ automation, text?, runs, zone }` |
| `POST /api/automations/<id>/change { title, when, text, deliver?, agent?, project? }` | ask | `200 { automation }`; `409` for a chart's |
| `POST /api/automations/<id>/state { state: "on" \| "off" }` | | `200 { automation }` |
| `POST /api/automations/<id>/run {}` | ask | `202 {}`: started, not waited for |
| `POST /api/automations/<id>/remove {}` | | `200 {}`; `409` for a chart's |

An `AutomationRow` is the runtime's automation as a page reads it: its `id` (the key in base64url), its `space` and
its `agent` (`{ chart, agent, title }`, found as a session's agent is, RFC 0044), `title`, `when`, `state`, `next`,
`lastRun`, `running`, `deliver`, its `project` when it has one, the `chart` that made it, and `mine` (no chart made it:
it can be changed and removed). `zone` is the machine's time zone; a cron with no `tz` is read and written in it.
`times`, asked with `from` and `to` (a month apart at most), gives by id the times each automation that is on runs in
between, computed by the server from `when`: a page computes no time.

Making, changing and running an automation send words to an agent: they go with the capability `ask`. Turning one on
or off and removing one send none.

### 3. An automation of a project

The server keeps the one thing a runtime does not know, in `~/.local/state/alta/automations.json` (mode 600):

```json
{ "format": "alta.automations/0.1", "automations": { "openclaw/alta-3f9a1c2b7d": { "space": "bakery", "project": "site" } } }
```

No word of an automation is written there. The text the runtime is given for an automation of a project is the
project's context and its folder, framed as the context of a session's first turn is (RFC 0042 §3), then the owner's
instruction; a page is given the instruction alone. When the project's context changes, the server writes its
automations again with the new context. A project that is removed leaves its automations in the space, with the last
context they were given.

### 4. Charts

The chart format does not change: a chart declares `automations[]` as before, and they are listed with the others,
marked with their chart. A job the engine's own install or a part of the runtime declares is neither a chart's nor the owner's: it is listed, and
can be turned on, off and run only. A chart made for a project declares none here; RFC 0047 lets it.

## Examples

An owner writes "Read yesterday's orders and say which loaves ran out", picks "Every day, 08:00", the agent Iris:

```
POST /api/automations
{ "space": "bakery", "agent": { "chart": "marketing-machine", "agent": "marketer" },
  "title": "Yesterday's sales", "when": { "cron": "0 8 * * *" }, "text": "Read yesterday's orders…", "deliver": true }
→ 201 { "automation": { "id": "YWx0YS0zZjlh…", "state": "on", "next": "2026-12-22T07:00:00.000Z", "mine": true, … } }
```

The week of 21 December: `GET /api/automations?space=bakery&from=2026-12-20T23:00:00Z&to=2026-12-27T23:00:00Z` answers
`times: { "YWx0YS0zZjlh…": ["2026-12-21T07:00:00.000Z", "2026-12-22T07:00:00.000Z", …] }`.

## Compatibility

Additive. An adapter without the four verbs is unchanged: the routes answer `support: "none"` and a page says the
runtime lists no automation. `observe` and `automation.set` are unchanged. No chart, lockfile or save changes.

## Security and privacy

- Every route is behind the server's token and exact Host and Origin checks. The writes that send words to an agent
  need `--allow-ask`.
- An adapter's argv is constant in shape, and nothing goes through a shell. With OpenClaw, the instruction is an
  argument of `openclaw cron add --message`, as a chart's automation already is: the program takes it no other way.
  It is visible to the owner's own processes for the time of the command. An instruction is not a secret, and a page
  says nothing else of it.
- The instruction is never logged, never in a URL nor in the run journal, and is kept by the runtime alone.
- A summary of a run is the runtime's words: shown as text, one line.

## Alternatives considered

- **Only `observe`.** It has no text, no schedule, no runs, and is read by the sync: a page would show a name and a
  date.
- **A chart per owner's automation.** A chart is something to share and version; "every morning at 8" is not.
- **The project in the runtime's job.** No runtime has a field for it, and a name would have to carry it.
- **The page computes the times.** Two computations of one schedule drift, and a page must not compute what the
  machine does.

## Unresolved questions

- Turning a chart's automation off from a page is a difference the sync may report as drift.
- An interval (`every`) has no time of its own: its times of a week are counted from its next run.
- A chart made for a project that declares automations: answered by RFC 0047.

## Implementation

`core/automations/automation.ts` (types, cron, times), `runtimes/openclaw/lib/automations.mjs`,
`server/automations/`, `server/routes/automations.mjs`, `content/demo/automations.demo.json`,
`packages/ui-core/src/flows/automations.ts`, `desktop/src/automations/`. Tests: `tests/automations.test.ts`,
`tests/automations-server.test.ts`, `desktop/tests/automations.test.ts`, `tests/e2e/automations.spec.ts`.

## Changes

- First version.
