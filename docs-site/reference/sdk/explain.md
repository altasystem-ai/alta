---
title: "explain"
type: "reference"
outline: [2,2]
---


# `explain` {#top}

Turn a validator's message into a problem an author can act on, and print it as `alta lint` does.

## Example {#example}

<!-- example: examples/sdk/explain.mjs -->
```js [example.mjs]
(drawn from the example)
```

Run it from a folder where the package is installed: `node example.mjs`.

<!-- example: docs-site/.generated/sdk/explain.txt -->
```text [Output]
(drawn from the run)
```

## Functions {#functions}

### `explain` {#explain}

```ts
function explain(kind: string, messages: string[], doc: unknown, level: Problem["level"] = "error"): Problem[]
```

Explains the messages of a validator for a document of this kind.

### `formatProblem` {#formatproblem}

```ts
function formatProblem(p: Problem, file?: string): string
```

One line for a terminal: `file › field: message [rule] (see <the rule on the errors page>)`.

### `ruleInfo` {#ruleinfo}

```ts
const ruleInfo = (id: string): RuleInfo | undefined
```

The rule of an id, or undefined.

### `ruleUrl` {#ruleurl}

```ts
const ruleUrl = (id: string)
```

The page that explains a rule: the errors page of its space.

## See also

- [SDK](/reference/sdk/)
- [Errors](/reference/errors)
