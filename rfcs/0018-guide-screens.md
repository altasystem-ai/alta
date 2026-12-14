# RFC 0018: A setup as a few screens, and choices that show what is coming

| | |
|---|---|
| State | draft |
| Format | `alta.chart/0.1` (choices, `from`), the choice rules shared by every format, `alta.onboarding/0.3` (`screens`). All optional fields |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

A chart declares values, needs and parts, and an interface draws one step per thing to do: about thirty for `alta-os`.
Someone who installs an agent for the first time meets a list of cards, each with its own agreement, and questions
spread between downloads. Four things could not be said in a file:

1. An option that exists but is not ready. `alta-os` runs OpenClaw today and other agents later; an author could only
   leave them out, or write the list in the page.
2. A picture for an option, so a person recognizes the product they already use.
3. A value made from another one. The owner's short name (`slug`) was asked right after their name.
4. The order a person needs: every question first, then one list of what is installed, agreed to once.

## Proposal

### Choices: `icon` and `soon`

```
Choice { …, icon?: string, soon?: boolean }
```

- `icon` is the name of an icon of the interface (`openclaw`, `claude`, `memory`): a lowercase id, never a path or an
  address. An interface that does not have it shows the first letter of the label.
- `soon: true` announces an option that is not ready. It is shown greyed with "Soon", can never be picked, and the
  server refuses it as an answer. A choice that is `soon` is never `recommended`, and a list needs at least one option
  that is ready.

The same two fields hold wherever a format has choices: a chart's value, a step of a quest. The options of a need come
from the provider table: the interface gets the provider's id as `icon`.

### Needs: an option too big for the machine stays visible

`bind` proposes the first provider of `prefer` the machine can carry. The providers it cannot carry are no longer
dropped from the question: they come last, greyed, with what is missing ("needs 16 GB of memory"). So `alta-os` writes
`"embeddings": { "prefer": ["ollama", "openai"] }`: searched on the machine from 16 GB of memory, online under that.

### Values: `from` takes a list, and another value

```
from?: Source | Source[]
Source = "answers.<key>" | "owner.<key>" | "values.<id>"
```

The first source that has an answer fitting the value's rules wins. `values.<id>` reads another value of the chart and
makes it fit: as it is, else its first word in plain lowercase letters and digits ("Zoé Martin" gives `zoe`). A value
made this way follows its source until the owner answers it directly.

### A guide's `screens`

`screens` of `alta.onboarding/0.3` says how an interface draws the guide: `questions`, `install`, `card`, `answers`,
`time`. The fields are on the format page, [alta-onboarding-0.3](../docs/standards/alta-onboarding-0.3.md#screens). It
names steps the guide already plays, so nothing in it runs or grants anything.

## Rules

| Id | Level | Says |
|---|---|---|
| `choice.soon` | error | `soon` is not true or false |
| `choice.icon` | error | `icon` is not the name of an icon |
| `chart.value-from` | error | a source that is unknown, or `values.<id>` that names no value, itself, or a value that is not a text |
| `onboarding.screens` | error | a screen that names a step the guide does not play, asks twice, or installs nothing |

## Compatibility

Every field is optional: a chart or a guide without them stays valid. Validators refuse unknown keys, so a file that
uses them needs a reader of this version.

## Security and privacy

- `icon` is a name looked up in the interface's own set: no file or address comes from a chart.
- `screens` cannot hide what a chart from a catalog asks for: its `consent` step is shown as before. One agreement for
  the whole list exists only for the charts an interface ships itself, which it names in code (`shipped`). The server
  still plans and checks each action, and runs none that its owner has not enabled.
- A sign-in or a key that an answer brings is asked right after that answer, on its own screen; the password of the
  machine is asked by the system, in its own window, when the install needs it.

## How it is shown

"Soon" / "Bientôt" on an option that is announced; "Recommended" / "Recommandé" on the one proposed. An install line
names the programs it installs, never "a few apps".

## Alternatives

- The list of agents in the page. Every interface would repeat it, and the chart would not say what it runs on.
- One chart per agent, with the choice between charts. Useful later; the question is the same and needs `soon` too.
- Nothing: an author who wants a short setup writes a page of their own, and the standard says less than the page.

## Implementation and examples

`core/steps/step.ts` (choices), `core/charts/values.ts` (`from`), `core/charts/needs.ts` (`tooBig`),
`core/onboarding/onboarding.ts` (`screens`), `packages/ui-core/src/flows/screens.ts` and `<alta-setup>`
(`packages/ui`). Examples: `engine/chart.json` (the values `agent` and `memory`), `desktop/setup/journey.json`
(`screens`). Tests: `tests/setup-screens.test.ts`, `tests/charts.test.ts`.

## Open questions

- Whether a catalog may announce a whole chart that is not published yet.

## Changes during comment

- `suggest` on a text value: what the field starts with, the question still asked. Sources: `computer.first_name` and
  `computer.full_name` (the account open on the computer), `answers.<key>`, `owner.<key>`. `alta-os` suggests the
  owner's name this way. `computer.<key>` is not a `from`: a chart never takes a person's name without showing it.
