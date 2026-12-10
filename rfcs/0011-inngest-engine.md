# RFC 0011: Inngest is the engine of flows; other workflow tools are services

| | |
|---|---|
| State | draft |
| Format | `alta.flow/0.1` (§8: the engines are a closed list of two; `Service.limit`, new), `alta.flow-engine/0.1` (no change of shape), a module chart `flows-inngest` |
| Issue | none (asked by the owner on 2026-12-10) |
| Authors | the maintainers |

## Problem

RFC 0006 made the engine of a flow a **workflow runtime** with an adapter and a manifest, as agent runtimes are, and
planned n8n as the next one. Three things say this promise costs more than it gives:

1. **The smallest common part.** An engine is described by seven yes-or-no capabilities. What Inngest adds for work
   done by agents (limits on how many calls run at once, scores, traces of each step, a person waited for while other
   steps run) fits none of them. Each engine added is one more reason not to use these. The two engines already differ
   on one point (RFC 0006, open question 6).
2. **n8n's licence.** Its Sustainable Use License does not allow a product to let its users build or configure
   workflows through it, by an interface, an API or an agent, without an Enterprise licence. An adapter that writes an
   n8n workflow from a person's flow, on a machine hosted for them, is that case. Calling n8n from one's own program is
   allowed.
3. **What n8n was for.** Its only capability the others lack was `edit.visual`, and §8 already said that what is
   arranged in n8n is not written back to the flow. The flows console (RFC 0010) draws the flow and its runs.

Meanwhile Inngest is not installed by anything: an owner starts `inngest start` and the worker by hand, with keys
exported in a shell (`runners/inngest/README.md`), and a flow added later is not served until the worker is started
again with its folder.

## Proposal

### 1. Two engines, a closed list

The engines of a flow are `local` and `inngest`, a closed list in code like executors and check types. No adapter is
loaded from a file or a download. `alta.flow-engine/0.1` keeps its shape: it is how the API and a page say what the
engine of a run can do, not a contract for third parties.

- **Inngest** runs the flows of a machine that is installed: durable, waits days, limits, traces, its own dashboard.
  It is the engine a run starts on when it is installed and answers.
- **The local engine** stays: no dependency, in the server's process. It is what a first try, a test and a machine
  without Inngest use. Both follow the run rules of §6 and the same doers, so a flow gives the same result on both.

The flow file still names no engine. This is what keeps a flow checkable by `alta lint` and readable by a page, and
it is what would let another durable engine replace Inngest one day: the Inngest runner is about a hundred lines over
the run rules.

### 2. Other workflow tools are services

n8n, Make, Zapier or a client's own orchestrator are **services** of a flow (§3), called by a script step: the
service names the hosts and what leaves the machine, the step gets its secret. In the other direction, such a tool
starts a run or answers a step through the flows API (§12). The row "n8n (planned)" of §8 is removed.

```
"services": [{ "id": "crm-sync", "title": { "en": "CRM sync (n8n)" }, "hosts": ["n8n.example.com"], "data": ["messages"], "secret": "N8N_WEBHOOK_TOKEN" }],
"steps":    [{ "id": "notify-crm", "by": "script", "run": "scripts/notify-crm.mjs", "service": "crm-sync", … }]
```

### 3. Inngest is installed by a chart

A module chart `flows-inngest` (`modules/flows-inngest/`), installed like every module (`workflow.install`), so an
app's onboarding can show it as a step. An onboarding places it after the memory part, so that Inngest finds the
machine's Postgres:

- the Inngest server at a pinned version, checked by its digest;
- its state in the machine's Postgres when the memory part installed one: a database of its own, `inngest`, on
  `127.0.0.1:5432` (never the brain's database, never a table in it). Inngest creates and migrates its tables itself.
  Without that Postgres: its SQLite file under `~/.local/state/alta/flows/inngest/`;
- its queue and its runs in progress in a queue of its own: Valkey (BSD), installed with Homebrew unless the machine
  has it or a Redis, kept running on 127.0.0.1 with a password and an append-only file in the flows home. Inngest
  needs it to keep a run across a restart: without a Redis it holds its queue in memory, and version 1.53.0 does not
  write it to its store (seen on a real install: the table for the snapshots stays empty);
- an event key and a signing key made on the machine, in `~/.local/state/alta/flows/inngest.env` (0600), read by the
  services and by the server; never in a plist, an argv or a log;
- three services kept running (LaunchAgents on macOS): the queue, the Inngest server with `--host 127.0.0.1` (it
  listens on every address otherwise) and the worker, which serves **the flows of the machine** (`alta-flow add`)
  instead of folders given on its command line, and serves a flow added or approved later without a restart by hand;
- proofs: the three services answer on 127.0.0.1, the worker is synced, the database is the expected one.

### 4. What the runner uses of Inngest

| Inngest | In a flow |
|---|---|
| `step.run`, `step.sleep`, `cancelOn` | agent and script steps, the wait of a retry, cancel (today) |
| `step.waitForEvent` | a person's step (today). **Change:** people are waited for while agents and scripts run, as on the local engine: the first of "a step ended" and "a person answered" moves the run. Closes RFC 0006, question 6 |
| concurrency | **New:** `Service.limit` (below). Steps of one service run at most `atOnce` at a time, over every run of the flow on the machine |
| scores (beta in the SDK) | **New:** each verdict writes a score on the Inngest run (`<step>`: yes or no, `rounds`: how many rounds the item took), so the dashboard compares versions of a flow or of a brief. Nothing of a flow depends on it; an SDK or a server without scores is skipped |
| `timeouts` | the run's function ends with the run; a step's `timeout` stays the doer's |
| traces, dashboard | the page of the run in Inngest's interface (RFC 0010) |

Not used, and why:

- **Realtime.** A page follows a run from this machine's server, which reads `run.json`: the same on both engines, no
  token of Inngest in a page.
- **Sandboxes.** Still in beta, they run in Inngest's cloud (a paid plan) and do not see the machine's files; a flow's scripts work on
  large local files and are approved by the owner. A step that needs isolation is a script that calls a sandbox as a
  service.
- **Agent loops and delegation (AgentKit, `step.invoke` between agents).** An agent thinks and delegates inside its
  agent runtime (alta-runtime-0.1); a flow sends it one brief and reads one outcome. Putting the loop in the engine
  would tie agents to Inngest, which is the lock-in the runtime contract avoids.

### 5. `Service.limit`

```
Service { …, limit?: { atOnce: 1…64 } }     how many steps may call this service at the same time, over every run of the flow
```

Both engines hold it: the local engine starts a ready step of that service only when fewer than `atOnce` run; the
Inngest runner makes each of the service's steps an invocation of the service's own function, whose concurrency is
the limit (Inngest's concurrency is per function). The limit is per flow and service: a service's id is the flow's own
name for it, so two flows are not known to call the same account. Without `limit`, nothing changes.

## Rules

- `flow.service-limit` (error): `limit.atOnce` is an integer from 1 to 64. Fix: write a number in that range, or
  remove `limit`.

## Compatibility

- `Service.limit` is optional: additive, a flow without it is unchanged. A reader that does not know it refuses the
  unknown key, as for every new field.
- A run keeps the engine it started on (`Run.engine`); nothing moves a run from one to the other.
- Nothing valid today becomes invalid. No n8n adapter was ever released.

## Security and privacy

- The queue (8287), Inngest's API and dashboard (8288) and the worker (3939) listen on 127.0.0.1 only; another machine
  reaches them through a private network. In version 1.53 three ports of the Inngest server still listen on every
  address, with no option to bind them: its connect gateway (8289) and two internal gRPC ports (50052, 50053). Until
  a version can bind them, the machine's firewall or a private network must keep them closed, and the module's plan
  card says so (open question 5).
- The keys never leave the machine and are never shown; the database is reached by the owner's own Postgres role on
  the loopback, as the brain's is.
- Inngest's server is under the Server Side Public License (Apache 2.0 after a delay); its SDK is Apache 2.0. Alta
  runs the server as a separate program it downloads, and does not offer it to others as a service. A hosted offer
  that would do so needs a review of that licence first.
- The Inngest server is started with `DO_NOT_TRACK=1`.

## How it is shown

The module is a step of an onboarding ("Flows engine" / « Moteur des flows ») with its plan card (what is downloaded,
the three services, the database, the ports that stay open). In the system document it is one module with its proofs; a service that stopped is a
repair (`service.restart`).

## Alternatives

- **Keep engines open and write the n8n adapter.** See the problem.
- **Inngest only, no local engine.** A first try and the tests would need a server and a database; `alta lint` and the
  examples would not run offline.
- **No queue next to Postgres.** The first version of the module did this, since Inngest's documentation says it
  snapshots its queue into its database. On a real install it never did, and a restart lost the runs in progress.
- **Tables in the brain's database.** One backup, but a fresh start renames that database and gbrain owns its schema.
  A database of its own on the same server gives one Postgres to run and two things that never touch.

## Implementation and examples

1. This RFC and §8 of the format page (this pull request).
2. `modules/flows-inngest/` (chart, install, check, selftest), the worker serving the machine's flows.
3. `runners/inngest/function.mjs`: people waited for while steps run; scores. `Service.limit` in `core/flows/flow.ts`,
   the SDK rule, the schema, both engines, `examples/flow/course-localization`.
4. An app's onboarding lists the module (Alta Company).

## Open questions

1. Linux: the same module with systemd user services.
2. A fresh start (`core.clean`): dump and rename the `inngest` database as it does the brain's.
3. Retention: the Inngest server does not delete old rows; a job that trims events and traces older than N days.
4. Hosted mode: one Inngest per machine, or one shared with an environment per owner. Either needs the review of the
   SSPL first (Security and privacy).
5. With `--host 127.0.0.1`, Inngest 1.53 serves its API and dashboard on the loopback, but its connect gateway (8289)
   and its two internal gRPC ports (50052, 50053) still listen on every address. The module says so in its plan card
   and its README; closing them (a flag of a later version, or the machine's firewall) is still to do.

## Changes during comment

- 2026-12-10: three services, not two (the queue was added after the first install lost its runs in progress); the
  three ports that stay open on every address are named, and the plan card says so; sandboxes are still in beta; an
  onboarding places the module after the memory part.
