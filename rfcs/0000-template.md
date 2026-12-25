# RFC 0000: Title in a few words

| | |
|---|---|
| State | draft |
| Format | e.g. `alta.chart/0.1` |
| Issue | link to the issue |
| Authors | your handle(s) on the repository host |

## Problem

What an author or a program cannot do or say today. One real example, with the file you wanted to write.

## Proposal

The change, as it would appear on the format page: fields with their types, defaults, closed lists, and what each
value means. Use the same notation as the page in `docs/standards/`.

## Rules

Each new rule of `alta lint`: its id (`chart.something`), its level (error or warning), what it says, and the fix
the message will give.

## Compatibility

- Is it additive (an optional field, a chart without it stays valid)? Then it fits in a minor version.
- What does an older reader do with a file that uses it? (Validators refuse unknown keys: say which `requires.alta`
  the author must set.)
- Does it widen what a chart can do? Then the consent step must show it again on upgrade: say how.

## Security and privacy

What can a malicious author do with it? What does it reveal about the person who installs? What stays refused for
community charts?

## How it is shown

What the consent step, `alta template` and the docs say, in English and in French (words that address nobody).

## Alternatives

What else was considered and why it was not chosen. "Do nothing" is one.

## Implementation and examples

Where the code goes (`core/`, the SDK, the CLI, the engine), which examples are added under `examples/`, which tests.

## Open questions

## Changes during comment
