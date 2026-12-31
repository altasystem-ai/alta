# RFC 0099: The room an install takes on the disk (`disk`)

| | |
|---|---|
| State | accepted |
| Format | [alta.onboarding/0.3](../docs/standards/alta-onboarding-0.3.md), the lines of `screens.install` |
| Issue | none |
| Authors | the maintainers |

## Problem

A line of the install says what it downloads (`size`). The setup showed that total with no word for it, "About 8 GB",
and a machine measured before and after had lost 14 GB: programs are downloaded compressed.

## Proposal

- `disk` (optional, megabytes): the room the line takes once installed. Left out, it is the line's `size`.
- The setup says both totals before the install: "About 8 GB to download, 14 GB on the disk".
- What the machine has already (`saves`) counts in neither.

## What does not change

A guide without `disk` is valid. The free disk a step needs before it starts stays its `resources`.

## Security and privacy

Nothing: a number shown.

## Alternatives

- **One total, the larger**: the time to wait depends on the download.
- **A factor applied to `size`**: a model takes the size of its download, a program several times that.

## Implementation and examples

`core/onboarding/onboarding.ts`, `packages/ui-core/src/flows/screens.ts` (`weightOf`), `packages/ui/src/elements/setup.ts`,
`desktop/setup/journey.json`; `tests/setup-screens.test.ts`.
