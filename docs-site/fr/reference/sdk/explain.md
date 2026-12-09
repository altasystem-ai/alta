---
title: "explain"
type: "reference"
outline: [2,2]
---


# `explain` {#top}

Transformer un message du validateur en problème qu'un auteur peut réparer, et l'afficher comme `alta lint`.

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

## Exemple {#example}

<!-- example: examples/sdk/explain.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/explain.txt -->
```text [Sortie]
(drawn from the run)
```

## Fonctions {#functions}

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

## Voir aussi

- [SDK](/fr/reference/sdk/)
- [Erreurs](/fr/reference/errors)
