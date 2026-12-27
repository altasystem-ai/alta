---
title: "core/system/signins.ts"
type: "reference"
outline: [2,3]
---

# `core/system/signins.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/signins.ts"><code>core/system/signins.ts</code></a> · <code>npm run docs:gen</code></p>

The sign-ins of a machine's connections (RFC 0038 §3, docs/standards/alta-system-1.md §3b): for each connection of the document, the sign-ins that keep it, with their state, when they were done, until when a session is kept, and the step a page opens to sign in again. Pure: the server gives the releases, the readings of the sign-ins' proofs (server/system/signins.mjs) and the spaces' sites; a page reads the rows and never computes a state or a date.

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `sitesSpace` <Badge type="info" text="const" />

The space whose sites an instance's browser keeps: a chart of the machine scope signs in for `default`.

```ts
const sitesSpace = (scope: string) => …
```

### `SIGNIN_STATES` <Badge type="info" text="const" />

Where a sign-in stands (closed).

```ts
const SIGNIN_STATES = ["ok", "expiring", "expired", "missing", "unknown"] as const
```

### `SigninState` <Badge type="info" text="type" />

```ts
type SigninState = (typeof SIGNIN_STATES)[number];
```

### `EXPIRING_DAYS` <Badge type="info" text="const" />

A session that ends within this many days is `expiring` (the runtime adapter's own value is tested equal).

```ts
const EXPIRING_DAYS = 7
```

### `MAX_SIGNINS` <Badge type="info" text="const" />

The most sign-ins one connection lists.

```ts
const MAX_SIGNINS = 16
```

### `SIGNIN_STEP` <Badge type="info" text="const" />

A sign-in's step: `signin-<id>`, as the install plan names it (core/charts/plan.ts).

```ts
const SIGNIN_STEP = /^signin-[a-z0-9][a-z0-9-]{0,63}$/
```

### `ConnectionSignin` <Badge type="info" text="interface" />

```ts
interface ConnectionSignin {
  /** The step of the instance's plan: `signin-need-claude`, `signin-google`, `signin-need-browser-site-1`. */
  id: string;
  title: Text;
  state: SigninState;
  /** When it was last done: its proof passing since then, or the site's record. */
  at?: string;
  /** Until when its session is kept, when its proof can tell (a site of the agent's browser). */
  expires?: string;
  /** When its proof was last read. */
  readAt?: string;
  /**
   * The sign-in's own action, played alone from the page (RFC 0038 §5): its executor and arguments, the same the
   * install's step runs, with a plan card the owner agrees to. Absent for a channel's (its own page signs it in).
   */
  renew?: SigninAction;
}
```

### `SIGNIN_USES` <Badge type="info" text="const" />

The executors a sign-in is played with (closed): an account's tool, a connector's access, a site in the agent's browser.

```ts
const SIGNIN_USES = ["signin.cli", "signin.refresh", "connector.connect", "browser.signin"] as const
```

### `SigninAction` <Badge type="info" text="interface" />

```ts
interface SigninAction { use: (typeof SIGNIN_USES)[number]; args: Record<string, unknown> }
```

### `SigninReading` <Badge type="info" text="interface" />

What the server read of a sign-in's proof (server/system/signins.mjs): its status, when, since when it is so.

```ts
interface SigninReading {
  status: "pass" | "fail" | "unverifiable"; readAt: string; since?: string; expires?: string;
  /** What the account allowed, when its proof says it (the check `account`). */
  grants?: Direction[];
}
```

### `SigninRelease` <Badge type="info" text="interface" />

A release, as the sign-ins read it.

```ts
interface SigninRelease {
  chart: string; space: string; project?: string;
  /** Its chart is a connector (`connects`): its own sign-ins are its connection's. */
  connector?: boolean;
  title?: Text;
  /** need id → provider id (its record's bindings). */
  bindings: Record<string, string>;
  /** need id → the channel group of its space it goes to (its record's `talk`, RFC 0020 §8). */
  talk?: Record<string, string>;
  /** Its chart's own sign-ins that hold (their `when`), in the chart's order. */
  signins: readonly { id: string; use: string; args: Record<string, unknown>; proof?: unknown }[];
  /** Each browser need's sites, in the need's order. */
  sites: readonly { need: string; sites: readonly string[] }[];
}
```

### `SigninInput` <Badge type="info" text="interface" />

```ts
interface SigninInput {
  releases: readonly SigninRelease[];
  /** Each space's sites signed in to (alta-spaces-0.1 §3). */
  spaces: readonly { id: string; sites?: readonly { host: string; at: string; expires?: string }[] }[];
  /** The readings, by `signinKey`. */
  readings: Readonly<Record<string, SigninReading>>;
  now: string;
}
```

### `providerSignins` <Badge type="info" text="function" />

The sign-ins of a provider an instance keeps: its row's, but no DM pairing for a channel that goes to a group of the
space (the group's people are allowed by its group step, core/charts/plan.ts placeSignin).

```ts
function providerSignins(r: Pick<SigninRelease, "bindings" | "talk">, providerId: string): Provider["signins"]
```

### `signinKey` <Badge type="info" text="const" />

The key a reading of one instance's sign-in is kept under.

```ts
const signinKey = (r: { chart: string; space: string; project?: string }, step: string) => …
```

### `accountSigninKey` <Badge type="info" text="const" />

The key a reading of an account's sign-in, or of the sign-in that connects a channel, is kept under: one per machine, whatever uses it (RFC 0038 §5).

```ts
const accountSigninKey = (providerId: string, step: string) => …
```

### `accountSignins` <Badge type="info" text="function" />

The sign-ins with a proof of the accounts and parts of the machine of the table: read for each, used or not.

```ts
function accountSignins(carries?: (p: Provider) => boolean): { provider: string; step: string; proof: unknown }[]
```

### `channelSignins` <Badge type="info" text="function" />

The channels of the table and their sign-ins with a proof (the one that connects it, then the pairing): what the
server reads for every channel this machine can take, used or not, under the same key as an account's. A channel is
connected once all of them pass (RFC 0041 §6: someone paired, not only a bot that answers).

```ts
function channelSignins(carries?: (p: Provider) => boolean): { provider: string; step: string; proof: unknown }[]
```

### `channelHeld` <Badge type="info" text="function" />

Does the machine hold this channel's account, as last read (the sign-in that connects it passes)? (Not read: no.)

```ts
function channelHeld(providerId: string, readings: Readonly<Record<string, SigninReading>>): boolean
```

### `channelToPair` <Badge type="info" text="function" />

Does this channel's bot answer while its pairing, as last read, is still to do? (A pairing not read: no.)

```ts
function channelToPair(providerId: string, readings: Readonly<Record<string, SigninReading>>): boolean
```

### `accountSignedIn` <Badge type="info" text="function" />

Is every sign-in of this account in place, as last read? (None read: no.)

```ts
function accountSignedIn(providerId: string, readings: Readonly<Record<string, SigninReading>>): boolean
```

### `signinState` <Badge type="info" text="function" />

A sign-in's state: its proof's reading first (passing: `ok`, or `expiring`/`expired` by its session's end; failing:
`expired` once it was done, else `missing`), then what is known without a reading (a session's end, a record).

```ts
function signinState({ reading, done, expires, now }: { reading?: SigninReading; done: boolean; expires?: string; now: string }): SigninState
```

### `withSignins` <Badge type="info" text="function" />

The connections with their sign-ins (RFC 0038 §3): a provider's connection lists its row's sign-ins, through the
first instance bound to it; a connector chart's, its own sign-ins and the `connector.connect` sign-ins of the other
installed charts that name it; a space's sites, one per site its instances ask for or its record keeps. A row with
none keeps no `signins`. A connected channel whose first sign-in was read and never done has the health `missing` and the
reason `SigninMissing`. A connector whose own sign-in is proven by an `account` check is used for what that account
allowed (`uses`), never for all its chart could do.

```ts
function withSignins(rows: readonly SystemConnection[], input: SigninInput): (SystemConnection & { signins?: ConnectionSignin[] })[]
```

### `signinsProblems` <Badge type="info" text="function" />

The problems of a connection's `signins` (rule `system.connection`).

```ts
function signinsProblems(list: unknown, at: string): { field: string; msg: string }[]
```
