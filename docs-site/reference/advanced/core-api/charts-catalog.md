---
title: "core/charts/catalog.ts"
type: "reference"
outline: [2,3]
---

# `core/charts/catalog.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/charts/catalog.ts"><code>core/charts/catalog.ts</code></a> · <code>npm run docs:gen</code></p>

The catalog a reader offers (alta.catalog/0.2), the right of use of a paid chart (alta.license/0.2) and the pinned git source of a community chart (docs/standards/alta-chart-extensions-0.2.md §16). Pure: the signatures themselves are checked by the store with the embedded public key. Also the history of a release on a machine (§14): its records, the refusals of a new revision (pinned, lower version) and the revision a rollback goes back to.

**Standards that cite this file**: [The extensions of Alta to the Agent Chart](/reference/advanced/specs/alta-chart-extensions-0.2)

## Exports

### `CHART_ID` <Badge type="info" text="const" />

```ts
const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/
```

### `LOCAL_REPO_FOLDERS` <Badge type="info" text="const" />

The folders of this repository a machine installs charts from (each holds chart folders, or is one). The server and `alta repo list` read the same list. `announced` holds the
 charts that are soon: listed with their card, never installed.

```ts
const LOCAL_REPO_FOLDERS = ["modules", "agents", "engine", "announced"] as const
```

### `ChartSource` <Badge type="info" text="interface" />

Where a community chart comes from: a git repository pinned on a full commit, with the digest of the chart tree.

```ts
interface ChartSource { git: string; ref?: string; commit: string; sha256: string }
```

### `CatalogEntry` <Badge type="info" text="interface" />

```ts
interface CatalogEntry {
  id: string; version: string; kind: string; price: "free" | "paid"; amount?: number; currency?: string;
  /** The digest of the chart tree (file paths and contents, sorted): `alta package`. */
  sha256: string;
  /** The chart folder, relative to the catalog. */
  path: string;
  default?: boolean; origin?: "alta" | "community"; source?: ChartSource;
}
```

### `Catalog` <Badge type="info" text="interface" />

```ts
interface Catalog { schema: "alta.catalog/0.2"; generatedAt: string; charts: CatalogEntry[]; signature?: string }
```

### `License` <Badge type="info" text="interface" />

Right of use of a paid chart, verifiable offline.

```ts
interface License { schema: "alta.license/0.2"; chart: string; version: string; holder: string; issuedAt: string; signature: string }
```

### `checkSource` <Badge type="info" text="function" />

Problems of a git source (empty = pinned and well formed).

```ts
function checkSource(s: unknown): string[]
```

### `checkCatalog` <Badge type="info" text="function" />

Problems of a catalog (empty = valid).

```ts
function checkCatalog(c: unknown, opts: { remote?: boolean; kinds?: readonly string[] } = {}): string[]
```

### `checkLicense` <Badge type="info" text="function" />

Problems of a right of use, by its form.

```ts
function checkLicense(l: unknown, chart?: { id: string; version: string }): string[]
```

### `ChartPlace` <Badge type="info" text="interface" />

One folder of this machine that holds a chart. `by`: `developer` (a folder the owner named: the copy of `alta
install <folder>`, or ALTA_CHARTS), `shipped` (carried by Alta OS), `alta` (pulled, listed under an official
publisher in an index signed with Alta's key, its files the ones that index lists), `other` (any other pulled chart).
`off`: why this pulled copy is not installed (its repository withdrew or blocked the version, or it says it is Alta's).

```ts
interface ChartPlace { folder: string; from: string; version: string; by: "developer" | "shipped" | "alta" | "other"; soon?: boolean; off?: string }
```

### `pickPlace` <Badge type="info" text="function" />

The folder a chart id is read from, among those that hold it (in the order they were found). The developer's folder
first; then Alta's own chart, the higher version of the one Alta OS carries and the one its registry signed (the
carried one at the same version; one only announced gives way to any). An id of Alta's (`altaId`) is never read from
another author's repository. `fixed`: the chart comes with Alta OS and only with it: nothing replaces it.
`repos`: the repositories the chart is installed from here: another author's chart is then read from these only, so
that a repository added later never takes over its updates.

```ts
function pickPlace(places: readonly ChartPlace[], { altaId = false, fixed = false, repos = [] as readonly string[] } = {}): ChartPlace | undefined
```

### `RELEASE_REASONS` <Badge type="info" text="const" />

Why a revision of a release was made: `change` binds a need to another provider after the release is Ready.

```ts
const RELEASE_REASONS = ["install", "upgrade", "rollback", "change"] as const
```

### `ReleaseReason` <Badge type="info" text="type" />

```ts
type ReleaseReason = (typeof RELEASE_REASONS)[number];
```

### `ReleaseRecord` <Badge type="info" text="interface" />

One revision of a release, as `~/.local/state/alta/charts/<id>/releases/<revision>.json` keeps it (mode 600). The
current revision is the one of `release.json`. `values` are the owner's choices (never a secret: a chart cannot
declare one); `valuesDigest` lets two revisions be compared without reading them; `kept` is the copy of the chart
folder this revision was installed from (~/.local/share/alta/charts/.versions/&lt;id&gt;/&lt;version&gt;/), what a rollback
installs again. `bindings`: the provider bound to each need in this revision (need id → provider id), absent for a
chart with no need or a record written before they were kept. `migrated`: read from an older record (release.json or
the archive), never written.

```ts
interface ReleaseRecord {
  chart: string; revision: number; version: string; digest: string; valuesDigest: string; values?: Record<string, unknown>;
  bindings?: Record<string, string>; date: string; reason: ReleaseReason; from?: number; kept?: string; migrated?: true;
  /** An upgrade the automatic updates made, not the owner. */
  auto?: true;
}
```

### `canonicalJson` <Badge type="info" text="function" />

JSON with sorted keys: one text per value, whatever the order it was written in.

```ts
function canonicalJson(v: unknown): string
```

### `releaseHistory` <Badge type="info" text="function" />

The history of one release, oldest first, one record per revision. `records` are the files of releases/; a revision
missing there is read from the current release.json or from the archived release records (releases installed
before the history existed): migrated by reading, nothing is written or deleted.

```ts
function releaseHistory(id: string, records: unknown[], current?: unknown, archived: unknown[] = []): ReleaseRecord[]
```

### `UPGRADE_REFUSALS` <Badge type="info" text="const" />

Why a new revision is refused before anything is written: a pinned release, or a lower version outside a rollback.

```ts
const UPGRADE_REFUSALS = ["Pinned", "Downgrade", "FilesEdited"] as const
```

### `UpgradeRefusal` <Badge type="info" text="type" />

```ts
type UpgradeRefusal = (typeof UPGRADE_REFUSALS)[number];
```

### `PIN_REASON_MAX` <Badge type="info" text="const" />

The longest reason a pin keeps.

```ts
const PIN_REASON_MAX = 200
```

### `pinReasonProblem` <Badge type="info" text="function" />

The problem of a pin reason, or undefined: one line of plain words, 1 to PIN_REASON_MAX characters.

```ts
function pinReasonProblem(s: unknown): string | undefined
```

### `revisionRefusal` <Badge type="info" text="function" />

Can a release go from `installed` to `target`: null, or the refusal and one line. A pinned release never changes,
not even forced (unpin it first); a lower version is refused outside a rollback (`alta rollback`); the same version
again is allowed (new values, or the files written again).

```ts
function revisionRefusal(installed: { version: string; pinned?: boolean; pinReason?: string } | null | undefined, target: string, reason: ReleaseReason): { refusal: UpgradeRefusal; detail: string } | null
```

### `updateDue` <Badge type="info" text="function" />

Whether automatic updates take this release to the catalog's version: a newer version, a release neither pinned
(updates turned off) nor being removed, and a version above the one the owner went back from (`left`). The upgrade
keeps the release's values and bindings.

```ts
function updateDue(installed: { version: string; pinned?: boolean; removing?: boolean; left?: string } | null | undefined, offered: unknown): boolean
```

### `wasLeft` <Badge type="info" text="function" />

Whether the owner went back from this version, or from one above it (RFC 0090): only their own update installs it.

```ts
function wasLeft(installed: { left?: string } | null | undefined, offered: string): boolean
```

### `leftVersion` <Badge type="info" text="function" />

The `left` of a new revision (RFC 0090): the highest version the owner went back from, while it is above the
revision's own; undefined once that version, or a newer one, is installed again.

```ts
function leftVersion(before: { version: string; left?: string } | null | undefined, version: string, reason: ReleaseReason): string | undefined
```

### `rollbackTarget` <Badge type="info" text="function" />

The revision a rollback goes back to: the one asked, or the one before the current.

```ts
function rollbackTarget(history: readonly ReleaseRecord[], current: number, wanted?: number): { record: ReleaseRecord } | { error: string }
```
