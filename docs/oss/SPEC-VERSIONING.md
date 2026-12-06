# How the formats are versioned

The formats of [`docs/standards/`](../standards/README.md) are versioned apart from the code that reads them. This
page says what a version number promises to an author and to anyone writing a reader.

## Schema strings

Every file says which format it is written in: `"schema": "name/MAJOR.MINOR"`, for example `alta.chart/0.1`,
`alta.game/0.3`, `alta.catalog/0.2`, `alta.license/0.2`, `alta.universe/0.1`. The name never changes meaning; the
version moves when the format does.

- **Minor** (`0.1` → `0.2` while the major is 0; `1.0` → `1.1` after): may only **add**: an optional field, a new
  value in an open list, a new kind, a new rule that is a warning. A file valid under the previous minor stays
  valid, with the same meaning.
- **Major** (`1.x` → `2.0`), and **any** step while the major is `0` that is not additive: may remove or rename a
  field, make an optional field required, change a default, turn a warning into an error, change a meaning. Such a
  change gets a new schema string, goes through an [RFC](../../rfcs/README.md), and the readers keep reading the old
  string for at least the deprecation period below.
- Closed lists (executors, check types, routes, actions, data kinds, ...) grow only in code. A new entry is additive
  for files, but a reader that does not know it refuses a file that uses it: the reader rule below applies.

While the major is `0`, a format may still change shape between minors, through an RFC and with a reader for the old
string. From `1.0`, the rules above are strict.

## The reader rule

Validators refuse unknown keys (for example the rule `chart.unknown-key`). That is a feature: a typo in a field
name is caught instead of being silently ignored. Its cost is that a file using a field newer than the reader is
refused by that reader. So:

> **A reader accepts files written for its own minor or older. An author who uses a field added in a newer version
> sets `requires.alta` to the first version that reads it.**

Planned, not built yet: `alta lint` warning when a file uses a field newer than its `requires.alta`.

## Deprecation

- A field or a value to be removed is first **deprecated**: it stays valid, `alta lint` gives a warning that names
  the replacement, and the format page marks it.
- It stays deprecated for at least **two minor versions** of the format, or six months, whichever is longer, before
  the major that removes it.
- A reader of the new major keeps reading files of the old schema string for the same period, and `alta` offers a
  migration when it can be done mechanically.

## What a conforming validator is

The conformance set lives in this repository:

- every file under `examples/` (outside `examples/_wanted/`) is **valid**: a conforming validator accepts it;
- `examples/_wanted/` holds forms that the formats **cannot say yet**, each with the result today's validator gives
  (`examples/_wanted/cases.json`: refused, accepted but should be refused, ignored). It documents the edges, and a
  case moves out when the format changes;
- the JSON schemas of `docs/standards/schemas/` describe the shapes; the rules that a schema cannot express (floors,
  widenings, privacy rules) are on each format page with their rule id.

A validator written in another language conforms when it accepts every valid example, refuses with the same rule ids
what the reference validator (`core/` and `packages/sdk`) refuses, and gives the results of `cases.json` for the
wanted forms. The tests of this repository run the reference validator against the whole set.

## Package versions

The npm packages (`@altasystem/sdk`, `@altasystem/cli`, `@altasystem/ui-core`, `@altasystem/ui`) follow
[semantic versioning](https://semver.org/) **independently** of the format versions. A package's README says which
schema strings it reads and writes. The game and the desktop app have their own version and changelog.

A package that starts reading a new minor of a format is a minor release of that package. A package that stops
reading an old schema string is a major release of that package.
