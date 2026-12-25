---
title: Sign-ins
type: concept
description: "The accounts a chart connects: each one is an action from a closed list, proven by a read-only check, and its secret goes only to the program that needs it."
---

# Sign-ins

A sign-in is an account or a device the chart connects. It exists so that the owner sees, before anything else, which accounts a chart asks for, and so that "connected" is a check the machine reads, never a box the owner ticks. Each sign-in names the action that connects the account and the check that proves it.

The accounts of a model or a channel (Claude, ChatGPT, Telegram) are not written in a chart: they come with the provider the owner binds to a [need](/charts/concepts/needs), and the engine adds their steps only when that provider is not connected yet. The key of an MCP server is asked by its plugin ([Give an agent MCP tools](/charts/guides/mcp-servers)). `extensions["ai.altasystem.engine"].signins` is for the other accounts of the chart: a calendar, a repository. Here, an agent that reads its owner's GitHub issues:

```json [chart.json: extensions → ai.altasystem.engine → signins]
"signins": {
  "github": {
    "use": "signin.cli",
    "args": { "tool": "gh", "flow": "device-code", "hosts": "github.com" },
    "proof": { "type": "signin", "tool": "gh" },
    "why": {
      "en": "To read the issues of the repositories.",
      "fr": "Pour lire les tickets des dépôts."
    }
  }
}
```

A part that needs the account waits for it: `"requires": ["signin:github"]`.

## What each field does

| Field | Meaning |
|---|---|
| `use` | The action that connects the account. A closed list of seven: `signin.cli`, `setup.other-signin`, `channel.connect`, `channel.pair-approve`, `connector.connect`, `tablet.pair`, `flow.secret` (a password or a key a script of the chart's flow needs) |
| `args` | Its arguments, never a secret. For `signin.cli`: the `tool`, the `flow` and the `hosts` a link may point at |
| `proof` | The read-only check that shows the account is connected. For `signin.cli`, always `{ "type": "signin", "tool": "<the same tool>" }`; for `flow.secret`, `{ "type": "flow-secret", "name": "<the same name>" }` |
| `why` | One sentence the owner reads |
| `optional` | `true` when the chart works without this account |
| `when` | Asked only for some answers to a question, or some providers of a need |
| `requires` | Another sign-in that comes first (`"signin:<id>"`: pairing comes after the channel) |

The tools of `signin.cli`, with the flows and the hosts of each, are a [closed table](/reference/standards/executors#signin-tools).

## The flows of `signin.cli`

| `flow` | What the owner does | Works without a screen |
|---|---|---|
| `link-code` | opens the link in their own browser, pastes the code in the page | yes |
| `page-code` | opens the provider's page, signs in there, pastes the one-time code it shows | yes |
| `device-code` | types a short code on the provider's page | yes |
| `email-link` | clicks the link they receive | yes |
| `secret` | pastes a key in a password field | yes |
| `tool-browser` | follows the tool's own flow in a Terminal window | no |

`hosts` is required for the four flows that show a link. A flow that works without a screen also works on a server: the server shows the link, the owner opens it in their own browser.

## The service behind it

A sign-in reaches an online account. The engine works out which hosts, and shows the service on the consent step. A chart that lists its own services in `external.services`, or that writes parts, declares this one too, with `"signin": "<id>"` (<ErrorRef id="external.signin" />): [Declare online services](/charts/guides/declare-services).

A chart never gives a secret argument (`token`, `key`, `code`, `password`): the step adds the secret field itself (<ErrorRef id="chart.signin-secret" />).

## Where the secret goes

A token or a code is asked at its own step, never by a question. It goes from the page to the owner's own server, then straight to the program (its standard input or its own secret store). It is never written in the release, a log, a URL or the chart, and never shown again.

With `device-code`, `email-link` and `tool-browser`, nothing secret passes through Alta OS at all: the owner signs in on the provider's page or in the tool.

<NextSteps :items="[
  { title: 'Parts', text: 'The changes that wait for the sign-ins.', link: '/charts/concepts/parts', kind: 'concept' },
  { title: 'Locality and online services', text: 'Declare the service a sign-in reaches.', link: '/charts/concepts/locality', kind: 'concept' },
  { title: 'Sign an agent in to a site', text: 'A browser need, for a site with no tool of its own.', link: '/charts/guides/browser-signin', kind: 'guide' },
]" />
