---
title: Values
type: concept
description: "What the owner chooses when installing a chart: kinds, defaults, references by name, and why a chart has no templates and never holds a secret."
---

# Values

A value is what the owner chooses for one chart: at what time, which folder. Values exist so that one chart fits every owner without a template: the chart declares the question, and the answer is kept with the release. Which mind or which channel is not a value: it is a [need](/charts/concepts/needs), bound once for every chart.

<!-- example: examples/chart-agent/morning-brief/chart.json#/values -->
```json [chart.json: values]
(drawn from the example)
```

This value has a `default`, so the install answers it without a question: its step shows `07:30` and offers "change". Only a value with no default and nothing to read is asked.

## What a value is made of

| Field | Rule |
|---|---|
| its id (the key) | a lowercase letter, then lowercase letters, digits or `-`: 32 characters at most |
| `kind` | `text`, `choice`, `time`, `email`, `path`, `number` or `boolean`. A `time` is an hour picked, never typed: `"07:30"` |
| `label`, `hint` | what the owner reads, in English and French |
| `required` | `true` unless the chart says `false` |
| `default` | the answer when the owner changes nothing |
| `min`, `max`, `pattern` | the limits of a `text` (`pattern` is anchored) or of a `number` (`min`, `max`) |
| `choices` | the options of a `choice`, each with an `id` and a `label` |

Every field is in the [field reference](/reference/standards/chart#value).

## Using a value

A chart refers to a value by name: the whole string is `"$hour"`. It is never pasted inside another text, and there are no loops or expressions. A part's arguments are resolved to literals before its plan is shown, so the owner always reads what will run.

- A reference is allowed in the arguments of a part or a sign-in, in an automation's schedule and in the parameters of a proof. An unknown id is refused (<ErrorRef id="chart.ref-unknown" />), and so is a value whose kind does not fit the place (<ErrorRef id="chart.ref-kind" />).
- Any `{{`, `${` or `<%` in `chart.json` is refused (<ErrorRef id="chart.no-template" />).

`when` shows or uses something only for some answers: `"when": { "value": "voice", "is": [true] }`, or for a need, `"when": { "need": "mind", "is": ["local"] }`. It takes one value and one list: no `and`, no `or`, no `not`.

On a value, `when` asks the question only after that answer of another one: the hour of an evening message, once an evening message is wanted. With another answer, the chart runs as if it did not declare the value.

## Questions on one screen

`groups` puts values asked together on one screen, under one title. An app shows the group where its first value stands; `ask` asks its values even when they have a default.

```json
"groups": [
  { "id": "when", "ask": true, "title": { "en": "At what time?", "fr": "À quelle heure ?" }, "values": ["morning-time", "evening", "evening-time"] }
]
```

## Filling an answer from the computer

Three fields save the owner some typing:

- `suggest` fills the field, and the question is still asked: the owner keeps the suggestion or types something else. Only a `text` value without `default` may have one.
- `from` answers without asking, with what the machine already knows. The answer is shown with "change".

- `ideas` proposes names of the machine under a `text`: `{ "folders": "remarkable" }` lists the folders of the tablet. Another name can still be typed.

This value of the chart of Alta OS itself uses both:

<!-- example: docs-site/.generated/charts/alta-os.json#/values/display-name -->
```json [chart.json: values.display-name]
(drawn from the CLI)
```

| Source | What it reads | Where |
|---|---|---|
| `computer.first_name`, `computer.full_name` | The name of the account open on the computer, read on the machine and sent nowhere | `suggest` |
| `answers.<key>` | What the engine already knows from the setup of the machine: `slug`, `language`, `timezone`, `display_name` | `suggest`, `from` |
| `owner.<key>` | The owner's profile: `slug`, `display_name`, `language`, `timezone` | `suggest`, `from` |
| `values.<id>` | Another value of the chart: as it is when it fits, else its first word in lowercase letters and digits | `from` |

In a list, the first source whose answer fits the value's rules wins. With none, the field starts empty.

## Giving values

- In an app, each value is a step of the install.
- From a terminal, `alta install <chart> --values values.json`. `alta upgrade` keeps the values of the release unless `--values` changes them.
- `alta template <chart> --values values.json` shows the result without installing.

## Why no templates

A template is a program hidden in a text: the owner cannot read what it will produce. When a chart seems to need one, what is missing is an action of the [closed list](/reference/standards/executors) that does the work, so that the owner sees it on a plan.

## Never a secret, never a provider

A value is kept in the release record and shown on plans. A password, a token or a key is never a value: it is asked at the [sign-in](/charts/concepts/sign-ins) step and goes straight to the program that needs it. A default that looks like a secret is refused (<ErrorRef id="chart.value-secret" />).

A value never picks a provider either. A choice "Claude or local?" is a need, and lint says so (<ErrorRef id="chart.need-instead" />).

<NextSteps :items="[
  { title: 'Needs', text: 'What the owner binds once, for every chart.', link: '/charts/concepts/needs', kind: 'concept' },
  { title: 'Sign-ins', text: 'Where a secret goes instead.', link: '/charts/concepts/sign-ins', kind: 'concept' },
  { title: 'Parts', text: 'How values reach the actions.', link: '/charts/concepts/parts', kind: 'concept' },
]" />
