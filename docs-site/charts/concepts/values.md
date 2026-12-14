---
title: Values
type: concept
description: "What the owner chooses when installing a chart: kinds, defaults, references by name, and why a chart has no templates and never holds a secret."
---

# Values

Values are what the owner chooses: at what time, which folder. They are asked once, at install, and kept with the release. Which mind or which channel is not a value: it is a [need](/charts/concepts/needs), bound once for every chart.

<!-- example: examples/chart-agent/morning-brief/chart.json#/values -->
```json [chart.json: values]
(drawn from the example)
```

## Using a value

A chart refers to a value by name: the whole string is `"$hour"`. It is never pasted inside another text, and there are no loops or conditions. A part's arguments are resolved to literals before its plan is shown, so the owner always reads what will run.

`when` shows or uses something only for some answers: `"when": { "value": "voice", "is": [true] }`, or for a need, `"when": { "need": "mind", "is": ["local"] }`.

## Filling an answer from the computer

Two fields save the owner some typing:

- `suggest` fills the field, and the question is still asked: the owner keeps the suggestion or types something else.
- `from` answers without asking, with what the machine already knows. The answer is shown with "change".

```json
"values": {
  "display-name": { "kind": "text", "label": { "en": "My name is", "fr": "Je m'appelle" }, "suggest": "computer.first_name" },
  "timezone": { "kind": "text", "label": { "en": "Time zone", "fr": "Fuseau horaire" }, "from": "owner.timezone" }
}
```

| Source | What it reads | Where |
|---|---|---|
| `computer.first_name`, `computer.full_name` | The name of the account open on the computer | `suggest` |
| `owner.language`, `owner.timezone` | The language and the time zone of the owner, else of the computer | `suggest`, `from` |
| `owner.display_name` | The name already given to another chart | `suggest`, `from` |

In a list, the first source that has an answer wins. With none, the field starts empty. All the sources are in the [reference](/charts/reference).

## Giving values

- In an app, each value is a question of the install.
- From a terminal, `alta install <chart> --values values.json`. `alta upgrade` keeps the values of the release unless `--values` changes them.
- `alta template <chart> --values values.json` shows the result without installing.

## Why no templates

A template is a program hidden in a text. When you think you need one, the answer is an action that does it, from the closed list, so the owner sees it on a plan. Ask for it.

## Never a secret

A value is kept in the release record and shown on plans. A password, a token or a key is never a value: it is asked at the [sign-in](/charts/concepts/sign-ins) step and goes straight to the program that needs it.

<NextSteps :items="[
  { title: 'Sign-ins', text: 'Where a secret goes instead.', link: '/charts/concepts/sign-ins', kind: 'concept' },
  { title: 'Parts', text: 'How values reach the actions.', link: '/charts/concepts/parts', kind: 'concept' },
]" />
