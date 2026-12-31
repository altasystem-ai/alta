---
title: "core/platform/platform.ts"
type: "reference"
outline: [2,3]
---

# `core/platform/platform.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/platform/platform.ts"><code>core/platform/platform.ts</code></a> · <code>npm run docs:gen</code></p>

Compatibility by operating system: one type and one decision function for steps, charts, an app's content and server executors. A value is either the same for every system or given per system (PerOS); a thing says which systems it supports (Support); the server describes the machine it runs on (Host).

**Standards that cite this file**: [Platform support (per OS, local or hosted)](/reference/advanced/specs/platform)

## Exports

### `OS` <Badge type="info" text="type" />

```ts
type OS = "macos" | "linux" | "windows";
```

### `OSES` <Badge type="info" text="const" />

```ts
const OSES: readonly OS[]
```

### `Arch` <Badge type="info" text="type" />

```ts
type Arch = "arm64" | "x64";
```

### `ARCHES` <Badge type="info" text="const" />

```ts
const ARCHES: readonly Arch[]
```

### `Platform` <Badge type="info" text="interface" />

```ts
interface Platform { os: OS; arch?: Arch[]; min?: string /* minimal OS version, dotted */ }
```

### `PerOS` <Badge type="info" text="type" />

One value for every system, or one value per system.

```ts
type PerOS<T> = T | Partial<Record<OS, T>>;
```

### `Need` <Badge type="info" text="type" />

```ts
type Need = "gui" | "audio" | "gpu" | "keychain" | "sudo" | "terminal" | "local-device";
```

### `NEEDS` <Badge type="info" text="const" />

```ts
const NEEDS: readonly Need[]
```

### `Found` <Badge type="info" text="type" />

What a machine may be found to hold (closed). `postgres`: a Postgres that is not Alta's own answers on the loopback (RFC 0015).

```ts
type Found = "postgres";
```

### `FOUND` <Badge type="info" text="const" />

```ts
const FOUND: readonly Found[]
```

### `HOLDS` <Badge type="info" text="const" />

What the machine is asked for by name (closed): commands, then models of Ollama.

```ts
const HOLDS: readonly string[]
```

### `FoundFacts` <Badge type="info" text="interface" />

What is known of something found, for the words that name it (never a path, a user or a password). `by`: what installed it.

```ts
interface FoundFacts { port?: number; version?: string; by?: string }
```

### `LOCAL_ONLY_NEEDS` <Badge type="info" text="const" />

Needs a hosted machine can never offer: a thing that has one of them cannot be "ok" when hosted.

```ts
const LOCAL_ONLY_NEEDS: readonly Need[]
```

### `Support` <Badge type="info" text="interface" />

```ts
interface Support {
  /** Not empty; a single element means "only on this system", and is shown as such. */
  platforms: Platform[];
  /** Default: "ok" when linux is listed and needs is empty, else "no". */
  hosted?: "ok" | "limited" | "no";
  needs?: Need[];
  notes?: Partial<Record<OS, Text>>;
}
```

### `Host` <Badge type="info" text="interface" />

The machine the server runs on, as the server describes it.

```ts
interface Host {
  os: OS; arch: Arch; version?: string; mode: "local" | "hosted"; has: Need[];
  /** What was found on this machine, read only (closed, `FOUND`): a provider may ask for one (`Provider.found`). Absent: nothing. */
  found?: Found[];
  /** What is known of each thing found: its port, its version, what installed it. Each one absent when it is not known. */
  facts?: Partial<Record<Found, FoundFacts>>;
  /** The programs and local AI models an install line may name that are there already (`HOLDS`): not downloaded again. Absent: unknown. */
  holds?: string[];
  /** The providers something installed here goes with already (`hostHolding`, core/charts/needs.ts): their `resources` are not asked again. */
  kept?: string[];
  /** Hosted only: the trial ("free") or a kept machine ("paid"). Absent: unknown. */
  tier?: "free" | "paid";
  /** The marketing axis this machine was opened from (a closed list, checked by core/axes once it exists). */
  axis?: string;
  /** Hosted: the experiment arm drawn by the control plane (ALTA_ARM), "control" by default. */
  arm?: string;
  /** Hosted: the store item of a store landing (ALTA_ITEM): the machine opens on that item. */
  item?: string;
  /** What the server measured of the machine (core/platform/resources.ts): cores, memory, free disk, GPU. Absent: unknown. */
  machine?: Measured;
}
```

### `HostCond` <Badge type="info" text="type" />

Where a step, a choice or an app's own item applies. Absent = everywhere.
`hosted-free` holds only when the tier is known to be "free", `hosted-paid` only when it is "paid": an unknown tier
shows neither the trial's text nor the kept machine's.

```ts
type HostCond = "local" | "hosted" | "hosted-free" | "hosted-paid";
```

### `HOST_CONDS` <Badge type="info" text="const" />

```ts
const HOST_CONDS: readonly HostCond[]
```

### `isHostCond` <Badge type="info" text="const" />

```ts
const isHostCond = (x: unknown): x is HostCond => …
```

### `onHost` <Badge type="info" text="function" />

Does this condition hold on this host? No host described = local (the 0.1 default host).

```ts
function onHost(c: HostCond | undefined | null, h: Host | undefined | null): boolean
```

### `RefHostId` <Badge type="info" text="type" />

The reference hosts, shared by the client (?host=), the validators and the tests.

```ts
type RefHostId = "local" | "hosted-free" | "hosted-paid";
```

### `REF_HOST_IDS` <Badge type="info" text="const" />

```ts
const REF_HOST_IDS: readonly RefHostId[]
```

### `REF_HOSTS` <Badge type="info" text="const" />

```ts
const REF_HOSTS: Readonly<Record<RefHostId, Host>>
```

### `refHost` <Badge type="info" text="function" />

`?host=` values of the demo and the tests: "hosted" is the free tier.

```ts
function refHost(id: string | null | undefined): Host | undefined
```

### `Unsupported` <Badge type="info" text="type" />

```ts
type Unsupported = { ok: false; reason: "os" | "arch" | "version" | "hosted" | "needs"; detail: string };
```

### `Supported` <Badge type="info" text="type" />

```ts
type Supported = { ok: true } | Unsupported;
```

### `compareVersions` <Badge type="info" text="function" />

Compares dotted versions: negative when a &lt; b. Missing parts count as 0; non-numeric parts as 0.

```ts
function compareVersions(a: string, b: string): number
```

### `hostedLevel` <Badge type="info" text="function" />

The hosted level of a support, with its default.

```ts
function hostedLevel(s: Support): "ok" | "limited" | "no"
```

### `supports` <Badge type="info" text="function" />

Can this thing run on this host? No support declared means "everywhere" (0.1 behaviour).

```ts
function supports(s: Support | undefined | null, h: Host): Supported
```

### `isPerOSTable` <Badge type="info" text="function" />

True when a PerOS value is written as a table by system (and not as one value for all).

```ts
function isPerOSTable(v: unknown): v is Partial<Record<OS, unknown>>
```

### `pick` <Badge type="info" text="function" />

The value for this system: the single value, or the one of its row. Generalises command() of 0.1.

```ts
function pick<T>(v: PerOS<T> | null | undefined, os: OS): T | null
```

### `checkSupport` <Badge type="info" text="function" />

Problems of a support declaration (empty = valid). `perOS` lists the PerOS values of the same thing (install,
verify, scripts…): written as a table, each must cover exactly the declared systems.

```ts
function checkSupport(s: unknown, perOS: Record<string, unknown> = {}): string[]
```

### `hostOf` <Badge type="info" text="function" />

The host of a Node process (used by the server and by tests).

```ts
function hostOf(platform: string, arch: string, mode: "local" | "hosted", has: Need[], version?: string): Host
```
