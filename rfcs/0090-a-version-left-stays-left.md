# RFC 0090: A version left stays left

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.2` §14 (the release record, the automatic updates) |
| Issue | none (seen while trying the app) |
| Authors | the maintainers |

## Problem

`alta rollback` puts an earlier version of a chart back. The catalog still offers the version left, so the next automatic
update installs it again, within six hours. The person went back because that version did not suit them; only pinning
the release kept their choice, and it also stops the version that would repair it.

## Proposal

The release record keeps `left`: the version the owner went back from.

- An automatic update never installs `left`, nor a version below it. A version above it is installed as any other.
- The owner's own update (`alta upgrade`, the button of the chart's page) installs `left` when they ask for it.
- After several rollbacks in a row, `left` is the highest version left.
- Each new revision keeps `left` while its own version is below it. It goes once that version, or a newer one, is installed.
- The catalog says `update: "left"`, and the page of the chart says why the version does not come.

## Compatibility

`left` is an optional field of a record the machine writes. No file of an author changes.

## Left out

- A list of versions to skip: the highest one is enough, since versions come in order.
- Skipping a version without having installed it: pinning does it.
