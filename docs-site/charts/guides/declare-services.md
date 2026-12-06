---
title: Say what your chart needs online
type: guide
description: "Declare your chart's locality, its needs and each online service it uses, with alta lint telling you exactly what is missing, then read what the owner sees before installing."
---

# Say what your chart needs online

You tell the people who install your chart how much it needs the network, and what it talks to. A mind or a channel is a **need**: the player picks the provider, and you write nothing about it. A service your chart always uses is declared in `external`. `alta lint` sees every network use your chart names and tells you what is missing; the owner reads the result on the first step of the install.

<Prereqs time="10 minutes">

- The `morning-brief` chart of [your first chart](/charts/quickstart), or any agent chart made with `alta chart new --kind agent`.
- [Needs](/charts/concepts/needs), the three levels and the fields of a service: [Locality and online services](/charts/concepts/locality).

</Prereqs>

<Steps>

<Step title="Read what the skeleton declares" id="read">

`alta chart new` already wrote the agent's level and its one need, a mind:

<!-- example: docs-site/.generated/chart-quickstart/chart.json#/needs -->
```json [morning-brief/chart.json: needs]
(drawn from the CLI)
```

The agent thinks with `"model": "need:mind"`. Next to it, `"locality": "local-first"`: the mind may be a model on the machine, and the agent may use the `message` tool, which reaches the network where it chooses. There is no Claude service to write: if the player binds Claude, the game adds it.

</Step>

<Step title="Try to say less than the truth" id="floor">

Change `"locality": "local-first"` to `"locality": "local"` and lint:

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-local.txt -->
```text [Output]
(drawn from the CLI)
```

Lint lists every field that reaches the network. You cannot lower that floor by writing a different word; only by removing what reaches the network. Put `"local-first"` back.

</Step>

<Step title="Name a channel" id="channel">

Let the agent write to its owner on Telegram, by name: add a channel to the agent in `agents[0]`.

<!-- example: docs-site/.generated/services/channel.json -->
```json [morning-brief/chart.json: agents[0]]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-channel.txt -->
```text [Output]
(drawn from the CLI)
```

The message names the phase (`run`) and the host (`api.telegram.org`) to declare, and the level the chart now has.

</Step>

<Step title="Declare the service" id="declare">

Add the service to `external.services`. Write the purpose for the owner, in both languages; say an account is needed, and what leaves the machine. Set `"locality": "cloud"`: the chart does not work without it.

<!-- example: docs-site/.generated/services/telegram.json -->
```json [morning-brief/chart.json: external.services[0]]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-ok.txt -->
```text [Output]
(drawn from the CLI)
```

The remaining warning is the placeholder source, filled when you [publish](/marketplace/publish). This is the **pinned** form: every owner needs Telegram. Keep it for a service your chart cannot do without (a weather service, your own API).

</Step>

<Step title="Or let the player choose" id="need">

A channel is a need like a mind. Remove the service, put `"locality"` back to `"local-first"`, add a channel need, and point the agent at it:

<!-- example: docs-site/.generated/services/needs.json -->
```json [morning-brief/chart.json: needs, agents[0].channel]
(drawn from the CLI)
```

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/services/lint-need.txt -->
```text [Output]
(drawn from the CLI)
```

Nothing to declare: the player's channel is Telegram or the game's own inbox, and the service, the sign-ins and the repairs come with it.

</Step>

<Step title="Read what the owner sees" id="consent">

The first step of the install is the owner's yes. It says which provider each need is bound to, then the services. `--renderer game --json` prints the install as the game shows it; the consent step is the first step of the first quest:

```sh [Terminal]
alta template morning-brief --renderer game --json
```

<!-- example: docs-site/.generated/services/consent.en.txt -->
```text [The consent step]
(drawn from the CLI)
```

With nothing chosen yet, the game proposes the first provider of each kind, with "change". An owner who chose "100% local":

```sh [Terminal]
alta template morning-brief --renderer game --json --local-only
```

<!-- example: docs-site/.generated/services/consent-local.en.txt -->
```text [The consent step]
(drawn from the CLI)
```

Claude and Telegram are gone, and so are their sign-ins: the same chart, bound to a model on the machine and the game's inbox. `--bind mind=local,channel=world` picks them one by one.

</Step>

</Steps>

## Choosing the level

- Everything works offline, nothing at run time reaches the network: `local`.
- The chart works offline and some extras are online: `local-first`, and mark each of those services `"required": false`. A need whose providers include a local one stays here.
- It needs a service to do its job: `cloud`.
- A download at install time only (a model, a package): `"phase": ["install"]`, which does not change the level.

The store lists a chart with needs at the worst case of its providers, and says "can run 100% local" when every need has a local provider.

## Pitfalls

| Do | Avoid |
|---|---|
| A need for a mind or a channel: `"needs": { "mind": {} }` | A value that asks "Claude or local?", or Claude written in `external` |
| One service per company or product, with every host it reaches | One service per host |
| A purpose that says what the owner gives: "what you ask goes to the weather service" | A purpose that sells: "powered by the best AI" |
| An account in `account`, and the credential in a sign-in | A key, a token or a password anywhere in the chart |

<NextSteps :items="[
  { title: 'Needs', text: 'A mind, a channel: what the player binds.', link: '/charts/concepts/needs', kind: 'concept' },
  { title: 'Locality and online services', text: 'The levels, the floor, and what is not checked.', link: '/charts/concepts/locality', kind: 'concept' },
  { title: 'Errors of alta lint', text: 'external.undeclared, chart.locality-floor and the others.', link: '/reference/errors#external-undeclared', kind: 'reference' },
]" />
