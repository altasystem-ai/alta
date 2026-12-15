# Roadmap

Where the project is going, in the order we expect to work on it. Nothing here has a date. Items move when an RFC is
accepted or when the work lands; follow the issues and the [RFC index](rfcs/README.md) for detail.

## Where it stands

- **The protocol**: the Agent Charts formats in [`docs/standards/`](docs/standards/README.md), their validators, the
  JSON Schemas, the SDK and the `alta` CLI (lint, template, package, publish, repositories, attestations and
  `alta verify`).
- **Alta OS on a Mac** (Apple silicon): one desktop app with its local server. It installs charts with a plan card the
  owner agrees to, proves each part with read-only checks, repairs what drifts, and updates itself once the owner agrees.
- **Workspaces**: a team of agents per workspace, what the workspace knows, one queue of decisions with standing
  agreements, threads between agents, projects (the folders a workspace works on), and the machine's main agent
  leading the default workspace.
- **Agents and skills**: a chart's agents get their skills and their own model tier; skills learned on the machine are
  kept by revision.
- **Flows** on Inngest, with a step per item of a list.
- **Runtimes**: the OpenClaw adapter in daily use, the Hermes adapter, and a conformance suite every adapter runs.

## Now: make what exists reliable

- **See failures**: every server error and every failed executor written to a log that holds no secret, and a
  diagnostic command that gathers versions, state and the last errors.
- **Check against the real thing**: every commit of `main` checked on its own, and a nightly run on a Mac with a real
  runtime in a temporary `HOME`, playing the conformance suite.
- **Several actions at once**: a lock per target (the machine, a workspace, a project) instead of one run at a time,
  so that a long task in one place does not hold an install elsewhere. Through an RFC on the runs standard.
- **What a workspace knows, without a ceiling**: pagination and search by meaning, as
  [`alta-knowledge-0.1`](docs/standards/alta-knowledge-0.1.md) already describes.
- **One menu**: the chart catalogue on one side, the machine's settings (channels, sources, accounts) on the other,
  each changeable after the install.
- **Published packages** kept in step with `main`.

## Next: show the owner what the agents do

- **Activity**: per workspace, what each agent did today (runs, flows, decisions, threads, events), from data the
  machine already keeps.
- **Cost and use**: messages and calls per agent and per workspace, with a cap the code holds.
- **Learned skills** in the app, and a new revision given to its agent once the owner agrees.
- **State pushed by the server** instead of pages that poll it.
- **A typed server**: `tsc` over the server and the runtime adapters, folder by folder, then a linter in CI.

## Later: a wider team, more channels, more machines

- **More agents as charts**: sales, social media, support, on the same skeleton as the marketing agent; every message
  to a third party goes through the owner's agreement.
- **Channels**: Slack, Discord and WhatsApp beside Telegram.
- **Third-party charts**: signatures required, a public charts repository with automated review (lint, digest,
  file-type gate, text heuristics, a network-off install test for charts that say they are local; see
  [docs/oss/MARKETPLACE-MODERATION.md](docs/oss/MARKETPLACE-MODERATION.md)), the computed risk level shown when the
  owner agrees.
- **Other machines**: a Linux server, a hosted mode, the Hermes adapter at parity with OpenClaw (a team of agents).
- **From a phone**: decisions and activity readable away from the machine.
- **`alta.chart/0.2`**: `locality` required on every kind that installs something, `author` as an object,
  `publisher/id` chart ids, SPDX licence expressions required. Through RFCs.
- **Paid charts and author payouts**: design only for now, see
  [docs/oss/MARKETPLACE-PAID.md](docs/oss/MARKETPLACE-PAID.md).

## Not planned

Templating inside charts, scripts run from a downloaded chart, an option that removes the consent step, telemetry or
update checks the person did not ask for ([docs/oss/TELEMETRY.md](docs/oss/TELEMETRY.md)), installs or updates
that happen in the background.
