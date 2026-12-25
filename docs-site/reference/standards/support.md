---
title: "Support"
type: reference
outline: [2, 3]
description: "The support block: where a chart can be installed; every field and rule."
---

# Support {#top}

The `support` block says where a chart can be installed: on which systems, whether on a hosted machine, and what it needs from the machine. Without it, the chart is installable everywhere; with it, the engine greys out what cannot be installed here and says why.

| | |
|---|---|
| **Standard** | a block of `alta.chart/0.2`, defined by the [platform standard](/reference/advanced/specs/platform) |
| **Where** | `support` of a chart |
| **Check it** | `alta lint` on the chart |

## Minimal example

An agent for recent Macs with Apple chips and for Linux, `limited` on a hosted machine, with a note that says what changes there.

<!-- example: examples/chart-agent/teaser-editor/chart.json#/extensions/ai.altasystem.engine/support -->
```json [chart.json]
(drawn from the example)
```

## Fields

### Support {#support}

<FieldTable schema="alta.chart" object="support" />

A hosted machine runs on Linux and has no screen, sound, keychain or device of its own: `hosted: "ok"` needs `linux` in the platforms, and a need of that list makes the chart local only.

A part that differs from one system to another says so in its own fields: a part whose executor runs on only some of the platforms is left out on the others, and `host` limits a part to some hosts. See [Agent Chart](/reference/standards/chart).

## Rules and errors

Each rule `alta lint` applies to a support block, with its section on the [errors page](/reference/errors#standard-support).

<StandardRules standard="support" />

## Full example

<details class="alta-full-example">
<summary>The chart around it</summary>

<!-- example: examples/chart-agent/teaser-editor/chart.json -->
```json [chart.json]
(drawn from the example)
```

</details>

## Versions

| Version | What it adds | Read by the engine |
|---|---|---|
| `alta.chart/0.2` | The `support` block | yes |

## Guides that use it

- [Build a business agent](/charts/guides/business-agent)
