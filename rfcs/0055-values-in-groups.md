# RFC 0055: Values in groups

| | |
|---|---|
| State | accepted |
| Format | one field of `alta.chart/0.1` (`groups`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart with many settings showed one long list, and asked on separate screens what a person decides at once, such as the
hours of the morning and of the evening.

## Proposal

**`groups: { id, title, lead?, values, ask?, advanced? }[]`**, 12 at most. A group gives its values one title. `ask`: an
add asks them on one screen. `advanced`: the chart's page keeps them apart, and an add asks none of them. A value is in
one group at most; a value asked for the answer of another comes after it (`chart.groups`).

## What does not change

A value in no group. What is asked and what has a default. The id of a value, its answer in the release.
