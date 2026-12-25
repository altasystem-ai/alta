# RFC 0078: A need kept apart from another one

| | |
|---|---|
| State | accepted |
| Format | one field of a need (`apart`), `alta.chart/0.1` |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart may ask for two providers of one kind that must differ: a second mind that reads again what the first one
read is worth something only when it is another provider's. Nothing in a need says so. Left to the rules, a second,
optional mind was bound by itself to whatever was connected: the first one's provider on a machine that has only that
one, or the local model, with its download. And a second provider is more data sent, which nobody had chosen.

## Proposal

1. **`apart: "<need id>"`** on a need: another need of the chart, of the same kind. The need is decided after the one
   it names, and the provider that one goes with is not one of its candidates: it is neither bound nor offered.
2. **An optional need kept apart is bound only by the owner's pick.** With no pick it is left out, unticked, whatever
   is connected; its need step still offers its candidates.
3. Lint (`chart.need-apart`): `apart` names another need of the chart, of the same kind, which is itself kept apart
   from none (no chain), and which is not optional when this need is not.

## Alternatives

- **`accept` without the first one's provider.** `accept` lists providers; which one the first need goes with is the
  owner's choice, not the chart's.
- **Check it in the chart's scripts.** A script can refuse a second reading by the same model, and the one that
  needed this does; the binding, the plan and the consent would still show and connect the wrong provider.

## Compatibility

A new, optional field: a chart without it is read as before.
