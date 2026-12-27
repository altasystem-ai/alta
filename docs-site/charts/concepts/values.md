---
title: Questions
type: concept
description: "What the owner chooses when installing a chart: the types of question, two ways to use an answer, and why a chart has no templates and never holds a secret."
---

# Questions

A question is what a chart asks its owner: at what time, which folder. The chart declares the question, the answer is kept with the release, and one chart fits every owner. Which model or which channel is not a question: it is a [need](/charts/concepts/needs), bound once for every chart.

<!-- example: examples/chart-agent/morning-brief/chart.json#/questions -->
```json [chart.json: questions]
(drawn from the example)
```

This question has a `default`, so the install answers it by itself: its step shows `07:30` and offers "change". Only a question with no default and nothing to read is asked.

## What a question is made of

| Field | Rule |
|---|---|
| its id (the key) | a lowercase letter, then lowercase letters, digits or `-`: 32 characters at most |
| `ask` | the question itself; required |
| `type` | `text`, `number`, `boolean`, `time` or `choice`; required. A `time` is an hour picked, never typed: `"07:30"` |
| `hint` | a sentence of help |
| `choices` | for a `choice`: each id with its text, or with `{ "label", "hint" }`. `hint` is the sentence of help shown under that choice |
| `default` | the answer when the owner changes nothing |
| `optional` | `true` when the question may be left empty |
| `when` | asked only after that answer to another question |

Every field is in the [field reference](/reference/standards/chart#value).

## Using an answer

There are two places, and two ways of writing it:

- **In a text the agent reads**, its instructions or a prompt, `{{answers.city}}` becomes the answer. `{{owner}}`, `{{language}}` and `{{timezone}}` work there too.
- **In `chart.json`**, the whole string `"$hour"` stands for the answer: the hour of a `daily` schedule, and the arguments of a step, a sign-in or a proof of the engine's extension. They are resolved before the plan is shown, so the owner always reads what will run.

A name that is not a question of the chart is refused (<ErrorRef id="chart.core" />, <ErrorRef id="chart.ref-unknown" />), and so is an answer that does not fit the place (<ErrorRef id="chart.ref-kind" />).

`when` uses something only for some answers: a question, an automation, a plugin or a check. It has one question and the answer needed, or a list of them. There is no *and*, no *or*, no *not*.

```json
"questions": {
  "evening": { "ask": "A message in the evening too?", "type": "boolean", "default": false },
  "evening-time": { "ask": "At what time in the evening?", "type": "time", "default": "18:30", "when": { "evening": true } }
}
```

With another answer, the chart runs as if it did not ask the question.

## More, with the engine's extension

`extensions["ai.altasystem.engine"].values` adds to a question, by its id. `kind` makes a text an `email` or a `path`; `min`, `max` and `pattern` bound it. Three fields save the owner some typing:

- `suggest` fills the field, and the question is still asked: the owner keeps the suggestion or types something else. Only a text without `default` may have one.
- `from` answers without asking, with what the machine already knows. The answer is shown with "change".
- `ideas` proposes names of the machine under a text: `{ "folders": "remarkable" }` lists the folders of the tablet. Another name can still be typed.

This question of the chart of Alta OS itself uses the first two:

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/values/display-name -->
```json [chart.json: extensions → ai.altasystem.engine → values.display-name]
(drawn from the CLI)
```

| Source | What it reads | Where |
|---|---|---|
| `computer.first_name`, `computer.full_name` | The name of the account open on the computer, read on the machine and sent nowhere | `suggest` |
| `answers.<key>` | What the engine already knows from the setup of the machine: `slug`, `language`, `timezone`, `display_name` | `suggest`, `from` |
| `owner.<key>` | The owner's profile: `slug`, `display_name`, `language`, `timezone` | `suggest`, `from` |
| `values.<id>` | Another question of the chart: its answer as it is when it fits, else its first word in lowercase letters and digits | `from` |

In a list, the first source whose answer fits the rules of the question wins. With none, the field starts empty.

## Questions on one screen

`groups`, in the same extension, puts questions asked together on one screen, under one title. An app shows the group where its first question stands; `ask` asks them even when they have a default.

```json [chart.json: extensions → ai.altasystem.engine]
"groups": [
  { "id": "when", "ask": true, "title": { "en": "At what time?", "fr": "À quelle heure ?" }, "values": ["morning-time", "evening", "evening-time"] }
]
```

## Giving the answers

- In an app, each question is a step of the install.
- From a terminal, `alta install <chart> --values values.json`. `alta upgrade` keeps the answers of the release unless `--values` changes them.
- `alta template <chart> --values values.json` shows the result without installing.

## Why no templates

A template is a program hidden in a text: the owner cannot read what it will produce. When a chart seems to need one, what is missing is an action of the [closed list](/reference/standards/executors) that does the work, so that the owner sees it on a plan.

## Never a secret, never a provider

An answer is kept in the release record and shown on plans. A password, a token or a key is never asked by a question: a plugin asks for its own with `asks`, a [sign-in](/charts/concepts/sign-ins) in its step, and it goes straight to the program that needs it. A default that looks like a secret is refused (<ErrorRef id="chart.value-secret" />).

A question never picks a provider either. A choice "Claude or local?" is a need, and lint says so (<ErrorRef id="chart.need-instead" />).

<NextSteps :items="[
  { title: 'Needs', text: 'What the owner binds once, for every chart.', link: '/charts/concepts/needs', kind: 'concept' },
  { title: 'Sign-ins', text: 'Where a secret goes instead.', link: '/charts/concepts/sign-ins', kind: 'concept' },
  { title: 'Parts', text: 'How answers reach the actions.', link: '/charts/concepts/parts', kind: 'concept' },
]" />
