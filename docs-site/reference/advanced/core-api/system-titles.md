---
title: "core/system/titles.ts"
type: "reference"
outline: [2,3]
---

# `core/system/titles.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/titles.ts"><code>core/system/titles.ts</code></a> · <code>npm run docs:gen</code></p>

Words, not ids (RFC 0004 §7): the title of a proof and the words of a state of alta.system/1, in English and French. The texts are in content/copy/&lt;lang&gt;/system.json; the words of the condition reasons stay in content/copy/&lt;lang&gt;/conditions.json (`condition.reason.<Reason>`). Pure: the copy tables are given by the caller. proofTitle a proof's own `title` (an alive proof, alta-chart §12), else the standard sentence of its check type with the check's fields filled in ("The automation morning-brief ran in the last 80 h") statusWords the words of a sync or health status reasonWords the words of a reason (a new reason of §2, or a condition reason of alta-chart §14) alertWords the words of where the guard tells the owner outside the apps (the document's `alert`)

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `Copy` <Badge type="info" text="type" />

Copy tables by language (content/copy/&lt;lang&gt;/system.json, with conditions.json for the condition reasons).

```ts
type Copy = Partial<Record<"en" | "fr", Record<string, string>>>;
```

### `CHECK_SENTENCES` <Badge type="info" text="const" />

The sentences of each check type of the protocol: "" is the plain sentence; a variant says what an optional field
adds. Every check type of the protocol is here (tests/system-titles.test.ts), and every variant has a sentence in each
language. An app's check type brings its own variants when it is registered (AppCheckType.sentences).

```ts
const CHECK_SENTENCES: Readonly<Record<string, readonly string[]>>
```

### `sentencesOf` <Badge type="info" text="function" />

The sentence variants of a check type: the protocol's, or those a registered app gave; undefined when unknown here.

```ts
function sentencesOf(type: string): readonly string[] | undefined
```

### `checkVariant` <Badge type="info" text="function" />

The variant of a check's sentence, from the optional fields it has (one of CHECK_SENTENCES[type]).

```ts
function checkVariant(c: CheckLike): string
```

### `checkSentenceKey` <Badge type="info" text="const" />

```ts
const checkSentenceKey = (type: string, variant = "") => …
```

### `checkSentence` <Badge type="info" text="function" />

The standard sentence of a check, its fields filled in; undefined for an unknown type or a field that is missing.

```ts
function checkSentence(c: CheckLike | null | undefined, copy: Copy): Text | undefined
```

### `proofTitle` <Badge type="info" text="function" />

A proof's title: its own `title` (English and French), else the standard sentence of its check, else undefined.

```ts
function proofTitle(proof: { title?: unknown; check?: CheckLike | null } | null | undefined, copy: Copy): Text | undefined
```

### `statusKey` <Badge type="info" text="const" />

```ts
const statusKey = (type: "sync" | "health", status: SyncStatus | HealthStatus) => …
```

### `statusWords` <Badge type="info" text="const" />

The words of a status of one axis.

```ts
const statusWords = (type: "sync" | "health", status: SyncStatus | HealthStatus, copy: Copy): Text => …
```

### `reasonKey` <Badge type="info" text="const" />

The copy key of a reason: `system.reason.<Reason>` for a reason of §2, `condition.reason.<Reason>` (conditions.json) else.

```ts
const reasonKey = (reason: Reason) => …
```

### `reasonWords` <Badge type="info" text="const" />

The words of a reason; `copy` holds system.json and conditions.json.

```ts
const reasonWords = (reason: Reason, copy: Copy): Text => …
```

### `alertKey` <Badge type="info" text="const" />

```ts
const alertKey = (status: AlertStatus) => …
```

### `alertWords` <Badge type="info" text="function" />

The words of the document's `alert`: "Alerts go to Telegram, …" for `ready` (the provider's name from the provider
table, else its id as is), "No alert channel: …" for `none`.

```ts
function alertWords(alert: Alert, copy: Copy): Text
```
