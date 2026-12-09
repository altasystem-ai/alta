---
title: "scaffold"
type: "reference"
outline: [2,2]
---


# `scaffold` {#top}

The files `alta chart new` writes, as data: a valid start for each kind of chart.

## Example {#example}

<!-- example: examples/sdk/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

Run it from a folder where the package is installed: `node example.mjs`.

<!-- example: docs-site/.generated/sdk/scaffold.txt -->
```text [Output]
(drawn from the run)
```

## Functions {#functions}

### `chartScaffold` {#chartscaffold}

```ts
function chartScaffold(id: string, kind: ChartScaffoldKind): ScaffoldFile[]
```

The files of a new chart folder (paths relative to it).

## See also

- [SDK](/reference/sdk/)
- [Errors](/reference/errors)
