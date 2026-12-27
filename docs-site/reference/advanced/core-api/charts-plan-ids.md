---
title: "core/charts/plan-ids.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/plan-ids.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/plan-ids.ts"><code>core/charts/plan-ids.ts</code></a> · <code>npm run docs:gen</code></p>

The ids of the steps an install plan generates (core/charts/plan.ts). On their own, with no import, so that any layer above reads them without loading the plan.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `isGeneratedStepId` <Badge type="info" text="const" />

Is this a step id the install plan generates (RFC 0003 §2): `consent`, `project` (a project instance's folder, RFC 0029 §4), `requires-<chart>`, `member-<chart>` (a bundle's, RFC 0037), `need-<id>`, `value-<id>`,
`signin-<id>` (and `signin-need-…`), `part-<id>` (and `part-bind-need-<id>`, `part-main`), `place-<agent>` (its own place on its channel, RFC 0087), `retire-<id>` (a part an upgrade takes away), `ready-<n>`? These ids
are a contract: the machine's todos, the saves and the renderers name them.

```ts
const isGeneratedStepId = (id: unknown): boolean => …
```
