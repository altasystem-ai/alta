---
title: "core/system/accounts.ts"
type: "reference"
outline: [2,3]
---

# `core/system/accounts.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/system/accounts.ts"><code>core/system/accounts.ts</code></a> · <code>npm run docs:gen</code></p>

The accounts of a provider (RFC 0039 §1, alta-system-1 §3b): several logins of one provider, used in their order. The runtime keeps the logins and switches to the next one at a limit; the owner keeps the order, in the machine's accounts file (`alta.accounts/0.1`). Pure: the shapes, the closed lists, the rows the server builds from the runtime's answer and that file (`accountsOf`), and the problems of both (`accountsProblems`, `accountsFileProblems`). A page reads these rows; it never computes a state.

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `ACCOUNT_STATES` <Badge type="info" text="const" />

Where an account stands: the one in use, ready to take over, at a limit until it resets, or signed out.

```ts
const ACCOUNT_STATES = ["in-use", "ready", "limited", "signed-out"] as const
```

### `AccountState` <Badge type="info" text="type" />

```ts
type AccountState = (typeof ACCOUNT_STATES)[number];
```

### `USAGE_WINDOWS` <Badge type="info" text="const" />

The windows a provider reports a usage for.

```ts
const USAGE_WINDOWS = ["5h", "day", "week", "month"] as const
```

### `UsageWindow` <Badge type="info" text="type" />

```ts
type UsageWindow = (typeof USAGE_WINDOWS)[number];
```

### `MAX_ACCOUNTS` <Badge type="info" text="const" />

The most accounts a provider lists.

```ts
const MAX_ACCOUNTS = 8
```

### `ACCOUNT_ID` <Badge type="info" text="const" />

An account's id: the runtime's own login (`anthropic:default`, `openai:someone@example.com`).

```ts
const ACCOUNT_ID = /^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$/
```

### `WHO_MAX` <Badge type="info" text="const" />

```ts
const WHO_MAX = 80
```

### `ACCOUNTS_SCHEMA` <Badge type="info" text="const" />

```ts
const ACCOUNTS_SCHEMA = "alta.accounts/0.1"
```

### `AccountUsage` <Badge type="info" text="interface" />

```ts
interface AccountUsage { window: UsageWindow; used: number; resets?: string }
```

### `Account` <Badge type="info" text="interface" />

```ts
interface Account {
  id: string;
  /** The account as its provider names it: an address, "Key ••••7Q2". Never a token, never a whole key. */
  who: string;
  /** As the provider reports it ("Max", "Pro", "API key"). */
  plan?: string;
  state: AccountState;
  /** Limited only: when its limit resets, when the runtime says it. */
  until?: string;
  /** Shown only, where the provider reports it; never decides a switch. */
  usage?: AccountUsage[];
}
```

### `RuntimeAccount` <Badge type="info" text="interface" />

One login as the runtime reports it (the adapter's answer to `accounts`): no secret, ever.

```ts
interface RuntimeAccount {
  id: string;
  who?: string;
  plan?: string;
  /** Until when the runtime will not use it (a cooldown, a block, a limit), when it says so. */
  limitedUntil?: string;
  /** Its sign-in has ended (an expired token the runtime cannot renew). */
  signedOut?: boolean;
  usage?: AccountUsage[];
}
```

### `RuntimeAccounts` <Badge type="info" text="type" />

The adapter's answer to `accounts`: the logins of each provider, by Alta's provider id, in the runtime's order.

```ts
type RuntimeAccounts = Record<string, readonly RuntimeAccount[]>;
```

### `AccountsFile` <Badge type="info" text="interface" />

The machine's accounts file: the owner's order of each provider's accounts.

```ts
interface AccountsFile { schema: typeof ACCOUNTS_SCHEMA; providers: Record<string, { order: string[] }> }
```

### `accountsOf` <Badge type="info" text="function" />

A provider's accounts (RFC 0039 §1), from the runtime's logins and the owner's file, at `now`:
- in the owner's order; the logins it does not name after, in the runtime's order; an id of the file the runtime no
  longer has is dropped;
- `signed-out` when its sign-in has ended; `limited` (with `until`) while the runtime will not use it; the first of
  the others is `in-use`, the rest `ready` (the runtime goes back to the first as soon as its limit resets);
- at most MAX_ACCOUNTS.

```ts
function accountsOf(logins: readonly RuntimeAccount[] | undefined, file: AccountsFile | undefined, provider: string, now: string): Account[]
```

### `AccountProblem` <Badge type="info" text="interface" />

```ts
interface AccountProblem { rule: "system.account" | "system.key" | "system.status"; field: string; msg: string }
```

### `accountsProblems` <Badge type="info" text="function" />

The problems of a connection's `accounts` (rule `system.account`).

```ts
function accountsProblems(accounts: unknown, at: string): AccountProblem[]
```

### `accountsFileProblems` <Badge type="info" text="function" />

The problems of the machine's accounts file (rule `accounts.file`).

```ts
function accountsFileProblems(f: unknown): { field: string; msg: string }[]
```

### `withOrder` <Badge type="info" text="function" />

The file with one provider's order changed: a new object, the others kept.

```ts
function withOrder(file: AccountsFile | undefined, provider: string, order: string[]): AccountsFile
```
