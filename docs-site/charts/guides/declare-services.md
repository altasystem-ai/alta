---
title: Declare online services
type: guide
description: "Say which online services a chart talks to when the engine cannot see them, let alta lint say what is missing, then read what the owner sees."
---

# Declare online services

By the end of this page, a chart says which online services it talks to, `alta lint` agrees, and it is clear what the owner sees before installing.

Most charts declare nothing: the engine reads the services of the model, the channel and the MCP servers by itself, and works out how much the chart needs the network. A service only the author knows about is written in `external`, in the engine's extension. `alta lint` then says what is missing.

<Prereqs time="10 minutes">

- The `morning-brief` chart of the [Quickstart](/start/quickstart), or any agent chart made with `alta chart new --kind agent`.
- [Needs](/charts/concepts/needs), and the three levels and the fields of a service: [Locality and online services](/charts/concepts/locality).

</Prereqs>

<Steps>

<Step title="Try to say less than the truth" id="floor">

Nothing in the skeleton speaks of the network: the level is worked out. A chart may promise one, and lint then holds it to that. Give the agent a tool that searches the web, and promise `local`:

```json [morning-brief/chart.json]
"agent": { "instructions": "AGENTS.md", "tools": ["web.search"] },
"requires": ["ai.altasystem.engine"],
"extensions": { "ai.altasystem.engine": { "locality": "local" } }
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-local.txt -->
```text [Output]
(drawn from the CLI)
```

The `detail` line names what reaches the network: here the tool `web.search` (<ErrorRef id="chart.locality-floor" />). Another word does not lower that floor; only removing what reaches the network does. Remove `locality`, and the tool.

</Step>

<Step title="Add an account of the chart" id="channel">

Let the agent work with GitHub: the owner signs in with GitHub's own command.

<!-- example: docs-site/.generated/services/signin.json -->
```json [morning-brief/chart.json: requires, extensions]
(drawn from the CLI)
```

This passes: the engine knows which address that sign-in reaches, and says so to the owner in general words.

</Step>

<Step title="Declare the service" id="declare">

To say why, and what leaves the machine, write the service beside `signins`. From then on the chart answers for the whole list. Here it forgets `github.com`, where the sign-in happens:

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-signin.txt -->
```text [Output, with "hosts": ["api.github.com"]]
(drawn from the CLI)
```

With both hosts:

<!-- example: docs-site/.generated/services/external.json -->
```json [morning-brief/chart.json: extensions → ai.altasystem.engine]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-ok.txt -->
```text [Output]
(drawn from the CLI)
```

Every owner of this chart needs GitHub. For an extra the chart works without, add `"required": false`.

</Step>

<Step title="Let the owner choose a channel" id="need">

A chat app is never declared here: it is a need, and the owner picks theirs. Undo the changes above and add one:

<!-- example: docs-site/.generated/services/needs.json -->
```json [morning-brief/chart.json: needs]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-need.txt -->
```text [Output]
(drawn from the CLI)
```

The owner's channel is Telegram, WhatsApp, Slack, Discord or the local inbox, and the service, the sign-ins and the repairs come with it.

</Step>

<Step title="Read what the owner sees" id="consent">

The first step of the install is the consent step. It says which provider each need is bound to, then the risk and the services. `alta template` prints the same plan, with nothing installed:

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/services/template.txt -->
```text [Output]
(drawn from the CLI)
```

Under `needs`, each line is a need with its provider. With nothing chosen yet, the engine proposes the first provider of each kind, with "change". An owner who chose "100% local":

```sh [Terminal]
alta template morning-brief --local-only
```

<!-- example: docs-site/.generated/services/template-local.txt -->
```text [Output]
(drawn from the CLI)
```

Claude and Telegram are gone, and so are their sign-ins: the same chart, bound to a model on the machine and the local inbox. `--bind mind=local,channel=inbox` picks them one by one.

</Step>

</Steps>

## The level of a chart

| Level | When |
|---|---|
| `local` | once installed, nothing reaches the network |
| `local-first` | it works offline, and some extras are online: each of those services has `"required": false` |
| `cloud` | it needs a service to do its job |

A download at install time only (a model, a package) has `"phase": ["install"]` and does not change the level. Write `locality` only to promise a level: the engine works out the same one.

The store lists a chart with needs at the worst case of its providers, and says "can run 100% local" when every need has a local provider.

## Pitfalls

| Do | Avoid |
|---|---|
| A need for a channel: `"needs": { "channel": {} }` | A question that asks "Claude or local?", or Claude written in `external` |
| One service per company or product, with every host it reaches | One service per host |
| A purpose that says what leaves the machine, and addresses nobody: "The town of the forecast goes to the weather service." | A purpose that sells ("powered by the best AI"), or that says "you": <ErrorRef id="chart.texts-address" /> |
| An account in `account`, and the credential in a sign-in | A key, a token or a password anywhere in the chart |

<NextSteps :items="[
  { title: 'Needs', text: 'A model, a channel: what the owner binds.', link: '/charts/concepts/needs', kind: 'concept' },
  { title: 'Locality and online services', text: 'The levels, the floor, and what is not checked.', link: '/charts/concepts/locality', kind: 'concept' },
  { title: 'Errors of alta lint', text: 'external.undeclared, chart.locality-floor and the others.', link: '/reference/errors#external-undeclared', kind: 'reference' },
]" />
