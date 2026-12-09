---
title: "Étapes qui le font"
type: "reference"
outline: [2,2]
---


# Étapes qui le font {#top}

Construire des étapes (champs, `run`, `check`, `human`) et les vérifier seules, avant de les mettre dans un fichier.

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

## Exemple {#example}

<!-- example: examples/sdk/steps.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/steps.txt -->
```text [Sortie]
(drawn from the run)
```

## Fonctions {#functions}

### `actionStep` {#actionstep}

```ts
function actionStep(o: ActionStepOptions): Step
```

A step the engine does: inputs (a form in the plan card) → `run` → a read-only `check`.

### `humanStep` {#humanstep}

```ts
function humanStep(o: HumanStepOptions): Step
```

A step only the owner can do, with why (`human`), and how the engine still helps (a helper, a proof).

### `fromInput` {#frominput}

```ts
const fromInput = (id: string): { input: string }
```

`{ "input": id }`: the value of one of the step's inputs.

### `fromAnswer` {#fromanswer}

```ts
const fromAnswer = (key: string): { answer: string }
```

`{ "answer": "answers.<key>" }`: an answer already given (the prefix is added when missing).

### `stepProblems` {#stepproblems}

```ts
function stepProblems(steps: Step | Step[]): Problem[]
```

The problems of steps on their own, with the rules of the steps standard (the same as `alta lint` on any file that holds steps), and a step kind that is neither the protocol's nor a registered app's. `provenBy` may name any of the steps given; the fields are `steps[<i>]…`.

### `executorParams` {#executorparams}

```ts
function executorParams(id: string): ParamInfo[] | undefined
```

The arguments an executor takes from a step's `run.args`, in order. Undefined for an unknown executor.

### `executorTable` {#executortable}

```ts
function executorTable(): (ExecutorInfo & { does: string; params: ParamInfo[] })[]
```

The executors as a table: each executor of the closed list, with what it does in one sentence and its arguments.

### `registerCheckType` {#registerchecktype}

```ts
function registerCheckType(def: AppCheckType, info?: CheckTypeInfo): void
```

Registers an app's check type, in code: the step rules accept it, `answeredBy` says who answers it, and its `info` (optional) describes it in CHECK_TYPES. A protocol type, a type another app holds, or an app id that is not dotted (`example.app`) is refused. Nothing from a file adds a check type, and a chart's proof never uses one.

## Voir aussi

- [SDK](/fr/reference/sdk/)
- [Erreurs](/fr/reference/errors)
