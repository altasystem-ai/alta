# Roadmap

Where the project is going, in the order we expect to work on it. Nothing here has a date. Items move when an RFC is
accepted or when the work lands; follow the issues and the [RFC index](rfcs/README.md) for detail.

The project is in alpha. "Where it stands" is what the code does today; the sections after it are not available yet.

## Where it stands

- **The protocol**: the Agent Charts formats in [`docs/standards/`](docs/standards/README.md), their validators, the
  JSON Schemas, the SDK and the `alta` CLI (lint, template, package, repositories, attestations and `alta verify`;
  `alta publish` is a dry run). The CLI and the SDK are on npm.
- **Alta OS on a Mac** (Apple silicon, macOS 13 or later): one desktop app with its local server. It installs charts
  with a plan card the owner agrees to, proves each part with read-only checks, repairs what drifts, and updates
  itself once the owner agrees; an installed chart follows its new versions by itself, unless it is pinned or the new
  version asks for more. Its menu holds the sessions, the automations and the projects, then the charts and the
  machine's settings (channels, sources, accounts), each changeable after the install.
- **The store**: the public listing of charts at [registry.altasystem.ai](https://registry.altasystem.ai), which
  `alta` knows by default. Its charts are free. They come from the community registry,
  [altasystem-ai/registry](https://github.com/altasystem-ai/registry): a pull request there passes an automated
  review (lint, digest, file types, text heuristics), a moderator reads it, and the index is signed.
- **Workspaces**: a team of agents per workspace, what the workspace knows (its documents read page by page, a search
  by words and by meaning), one queue of decisions with standing agreements, threads between agents, projects (the
  folders a workspace works on), and the machine's main agent leading the default workspace.
- **Activity**: per workspace, what each agent did on a day and how many messages the engine gave it, with a cap on
  those messages that the code holds.
- **Agents and skills**: a chart's agents get their skills and their own model tier; skills learned on the machine are
  kept by revision, listed in the app, and a version can be given to another agent.
- **Flows**, on the machine or on Inngest, with a step per item of a list.
- **Channels**: Telegram, WhatsApp, Slack and Discord with OpenClaw, Telegram with Hermes.
- **Runs**: a lock per target, so that the team of a project at work does not hold an install elsewhere.
- **Runtimes**: the OpenClaw adapter in daily use, the Hermes adapter, and a conformance suite every adapter runs.
- **Checks**: the CI workflow gives every commit of `main` a run of its own, and its nightly run plays the
  conformance charts on a real OpenClaw on a Mac, in a throwaway home.
- **A Linux server**, in alpha.

## Now: make what exists reliable

- **See failures**: every server error and every failed executor written to a log that holds no secret, and a
  diagnostic command that gathers versions, state and the last errors.
- **Published packages** kept in step with `main`. The UI kit (`@altasystem/ui`, `@altasystem/ui-core`) is not on npm
  yet.

## Next: show the owner what the agents do

- **Cost and use**: calls per agent and per workspace, beside the messages already counted.
- **State pushed by the server** instead of pages that poll it.

## Later: a wider team, more machines

- **More agents as charts**: support, on the same skeleton as the sales, marketing and social media agents; every
  message to a third party goes through the owner's agreement.
- **Third-party charts**: a publisher's signature required and checked on each chart (today the index is signed, and
  a chart's own attestation is optional), and a network-off install test for charts that say they are local (see
  [docs/oss/MARKETPLACE-MODERATION.md](docs/oss/MARKETPLACE-MODERATION.md)).
- **Other machines**: the cloud (a hosted mode), and the Hermes adapter at parity with OpenClaw (the team of
  agents, voice messages, more channels).
- **From a phone**: decisions and activity readable away from the machine.
- **`alta.chart/0.2`**: `locality` required on every kind that installs something, `author` as an object,
  `publisher/id` chart ids, SPDX licence expressions required. Through RFCs.
- **Paid charts and author payouts**: design only for now, see
  [docs/oss/MARKETPLACE-PAID.md](docs/oss/MARKETPLACE-PAID.md).

## Not planned

Templating inside charts, install scripts in a downloaded chart, an option that removes the consent step, telemetry the
person did not agree to ([docs/oss/TELEMETRY.md](docs/oss/TELEMETRY.md)), installs nobody asked for.
