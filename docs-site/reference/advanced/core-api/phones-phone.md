---
title: "core/phones/phone.ts"
type: "reference"
outline: [2,3]
---

# `core/phones/phone.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/phones/phone.ts"><code>core/phones/phone.ts</code></a> · <code>npm run docs:gen</code></p>

Phones (RFC 0036): a device paired to the runtime whose screen an agent of a flow's step may see and act on, through the engine's guards only. Pure: the words of a step's `phone` (alta-flow-0.1 §4), the file of the texts the owner agreed (`covers.json`), the lease a step lends its agent (written and removed by the engine, server/phones/lease.mjs), and the rules that let one act through or refuse it (`actRefusal`), used by Alta's own MCP server (server/alta-mcp/tools/phone.mjs). The protocol names no app and no network: apps are Android package ids a chart writes as values.

**Standards that cite this file**: [alta.system/1: the state of a machine](/reference/advanced/specs/alta-system-1)

## Exports

### `PHONE_NODE` <Badge type="info" text="const" />

A phone as a step names it: the runtime's id of the device, or its name (as the runtime resolves it).

```ts
const PHONE_NODE = /^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$/
```

### `ANDROID_PACKAGE` <Badge type="info" text="const" />

An Android package id: two words or more, joined by dots (`com.example.app`).

```ts
const ANDROID_PACKAGE = /^[a-zA-Z][a-zA-Z0-9_]{0,63}(\.[a-zA-Z][a-zA-Z0-9_]{0,63}){1,7}$/
```

### `MAX_PHONE_APPS` <Badge type="info" text="const" />

How many apps a step may name; how many acts it lends by default, and at most.

```ts
const MAX_PHONE_APPS = 8
```

### `DEFAULT_PHONE_ACTS` <Badge type="info" text="const" />

```ts
const DEFAULT_PHONE_ACTS = 40
```

### `MAX_PHONE_ACTS` <Badge type="info" text="const" />

```ts
const MAX_PHONE_ACTS = 200
```

### `COVERS_FILE` <Badge type="info" text="const" />

The file of a name `covers` reads: the texts the owner agreed, the only ones an act may type.

```ts
const COVERS_FILE = "covers.json"
```

### `MAX_COVERS` <Badge type="info" text="const" />

```ts
const MAX_COVERS = 20
```

### `MAX_COVER_TEXT` <Badge type="info" text="const" />

```ts
const MAX_COVER_TEXT = 2200
```

### `MAX_SCREEN_NODES` <Badge type="info" text="const" />

The most nodes of one screen given to an agent.

```ts
const MAX_SCREEN_NODES = 400
```

### `LEASE_FORMAT` <Badge type="info" text="const" />

```ts
const LEASE_FORMAT = "alta.phone-lease/0.1"
```

### `ITEM_KEY` <Badge type="info" text="const" />

A key of a list's item that names the phone (`node: { item: "phone" }`): a key of items.json, never `id` or `title`.

```ts
const ITEM_KEY = /^[a-z][a-zA-Z0-9_-]{0,31}$/
```

### `PHONE_FILES_DIR` <Badge type="info" text="const" />

Where a file goes on the phone: a folder of the gallery, the same on every phone.

```ts
const PHONE_FILES_DIR = "/sdcard/Movies/Alta"
```

### `MAX_PHONE_FILES` <Badge type="info" text="const" />

How many files one step puts on its phone, and how large each may be.

```ts
const MAX_PHONE_FILES = 4
```

### `MAX_PHONE_FILE_BYTES` <Badge type="info" text="const" />

```ts
const MAX_PHONE_FILE_BYTES = 4 * 1024 ** 3
```

### `PHONE_FILE_EXT` <Badge type="info" text="const" />

The kinds of file a phone's gallery shows: a video or a picture, by extension.

```ts
const PHONE_FILE_EXT = /\.(mp4|mov|m4v|webm|jpg|jpeg|png|webp)$/i
```

### `ADB_SERIAL` <Badge type="info" text="const" />

The serial adb knows a phone by: its USB serial, or the address of its wireless debugging (`192.168.1.20:37211`).

```ts
const ADB_SERIAL = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/
```

### `ADB_LINKS_FORMAT` <Badge type="info" text="const" />

The file of the links between a phone of the runtime and adb (mode 600, never in the machine's document).

```ts
const ADB_LINKS_FORMAT = "alta.phone-links/0.1"
```

### `phoneFileName` <Badge type="info" text="function" />

The name a file takes on the phone: the run's id (so two runs never write the same file), then the file's own name
with only letters, digits, dots, dashes and underscores (its end, when it is long); null when the file is not a video
or a picture. `n`: the number a second file of the same name takes before its extension (`clip-2.mp4`).

```ts
function phoneFileName(run: string, name: string, n = 1): string | null
```

### `linksOf` <Badge type="info" text="function" />

The links of `alta.phone-links/0.1`: `{ format, phones: { <node>: { serial, at } } }`, or a problem.

```ts
function linksOf(doc: unknown): { phones: Record<string, { serial: string; at: string }> } | { problem: string }
```

### `FlowPhone` <Badge type="info" text="interface" />

A step's `phone` (alta-flow-0.1 §4).

```ts
interface FlowPhone {
  /**
   * The phone: its id or name; `{ from: <input> }`, a text or choice input of the run; or `{ item: <key> }`, a key of
   * the step's item in the list its `each` names (the phone of each account).
   */
  node: string | { from: string } | { item: string };
  /** The Android packages the agent may act in (and, to reach them, the home screen). */
  apps: string[];
  /** How many acts the step lends (default 40, at most 200). */
  acts?: number;
  /** A name of the step's `reads` whose folder holds `covers.json` (or a file input that is one): the texts it may type. */
  covers?: string;
  /**
   * A name of the step's `reads` (a file input, or a folder) whose videos and pictures the engine puts in the phone's
   * gallery before the agent is asked (RFC 0036 §7): only to a phone the owner linked to adb.
   */
  files?: string;
}
```

### `ACT_TYPES` <Badge type="info" text="const" />

The closed list of acts (the phone's own command, alta-runtime §3.3).

```ts
const ACT_TYPES = ["activate", "set_text", "scroll", "tap", "swipe", "global_action", "wait"] as const
```

### `ActType` <Badge type="info" text="type" />

```ts
type ActType = (typeof ACT_TYPES)[number];
```

### `GLOBAL_ACTIONS` <Badge type="info" text="const" />

```ts
const GLOBAL_ACTIONS = ["back", "home", "recents", "notifications"] as const
```

### `PhoneAction` <Badge type="info" text="interface" />

```ts
interface PhoneAction {
  type: ActType; ref?: string; text?: string; direction?: "forward" | "backward";
  x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number; durationMs?: number;
  name?: (typeof GLOBAL_ACTIONS)[number]; ms?: number;
}
```

### `LeaseSnapshot` <Badge type="info" text="interface" />

What the lease keeps of the last screen the agent saw: never its texts.

```ts
interface LeaseSnapshot {
  id: string;
  package: string | null;
  at: string;
  /** The refs of the screen's nodes. */
  refs: string[];
  /** The refs of the nodes that look like a secret's field (a password, a code). */
  secret: string[];
  /** An act was done on it: the next act needs a new look. */
  used?: true;
}
```

### `PhoneLease` <Badge type="info" text="interface" />

What a step lends its agent while it runs (RFC 0036 §4): the engine writes it at start and removes it at the end.

```ts
interface PhoneLease {
  format: typeof LEASE_FORMAT;
  /** The scope of the instance: its space, or `machine`. */
  scope: string;
  chart: string;
  agent: string;
  node: string;
  apps: string[];
  acts: number;
  left: number;
  covers?: { texts: string[] };
  run: string;
  /** The step's instance (`post`, `post@first`). */
  step: string;
  /** Where the engine keeps the run's `run.json` (out of its agents' reach): the lease holds while it says the instance runs. */
  dir: string;
  /** The run's journal of the phone (`logs/<instance>.r<round>.phone.jsonl`), absolute. */
  journal: string;
  startedAt: string;
  expires: string;
  /** The home screen, learnt from the first look after a `home` act. */
  launcher?: string;
  /** The last act was `home`: the next look tells the launcher. */
  homed?: true;
  snapshot?: LeaseSnapshot;
  /** The step stopped on a screen it did not expect: no act goes through, the step fails and the owner is told. */
  stopped?: { code: string; reason: string; at: string };
  /** The names of the files the engine put in the phone's gallery for this step (`phone.files`). */
  files?: string[];
}
```

### `coversOf` <Badge type="info" text="function" />

The texts of a `covers.json` (`{ texts: [..] }`, 1 to 20 texts of 2200 characters at most), or a problem.

```ts
function coversOf(doc: unknown): { texts: string[] } | { problem: string }
```

### `phoneNode` <Badge type="info" text="function" />

The phone a step names, resolved against the run's inputs, or the step's item (the entry of the list its `each`
names, as items.json holds it): the node's word, or null when it cannot be (an input left out, an item without it).

```ts
function phoneNode(phone: FlowPhone, inputs: Record<string, unknown> = {}, item?: Record<string, unknown> | null): string | null
```

### `secretNode` <Badge type="info" text="function" />

Does a node of a screen look like a secret's field? Its flags say so (`password`), its role does, or, when the phone
says neither, its view id, its description or its hint name a password, a PIN or a one-time code. A field that looks
like one is never typed into, and its text never leaves the engine.

```ts
function secretNode(n: unknown): boolean
```

### `screenForAgent` <Badge type="info" text="function" />

The screen as the agent gets it: 400 nodes at most, a secret field's text left out.

```ts
function screenForAgent(screen: unknown): Record<string, unknown>
```

### `snapshotOf` <Badge type="info" text="function" />

What the lease keeps of a screen.

```ts
function snapshotOf(screen: unknown, at: string): LeaseSnapshot | null
```

### `isLauncher` <Badge type="info" text="const" />

Is a package the phone's home screen? The one the lease learnt from the first look after a `home` act, else a
package whose id says `launcher` (most Android home screens: `com.android.launcher3`, `…nexuslauncher`).

```ts
const isLauncher = (pkg: string | null | undefined, lease: Pick<PhoneLease, "launcher">): boolean => …
```

### `actionProblem` <Badge type="info" text="function" />

The problem of an act's shape, or null.

```ts
function actionProblem(a: unknown): string | null
```

### `Refusal` <Badge type="info" text="interface" />

```ts
interface Refusal { code: string; message: string; stop?: true }
```

### `actRefusal` <Badge type="info" text="function" />

Why one act does not go through (null: it does), RFC 0036 §5. In order: no live lease, the step stopped, no look
yet, an old look (every act needs a look of its own), no act left, a malformed act; then where the phone is: in one
of the step's apps, anything of the closed list; on the home screen, only what moves toward an app (open an icon, go
back, go home, scroll, wait), never typing; anywhere else, the step stops (`stop`). Typing needs the texts the owner
agreed: exactly one of them, never into a secret's field.

```ts
function actRefusal(lease: PhoneLease | null, snapshotId: unknown, action: unknown, now: string): Refusal | null
```

### `actLine` <Badge type="info" text="function" />

The line of the run's journal for one act: what was done, never a text typed (only which agreed text, by its index)
nor a coordinate's meaning.

```ts
function actLine(lease: Pick<PhoneLease, "covers">, a: PhoneAction): Record<string, unknown>
```

### `SystemPhone` <Badge type="info" text="interface" />

A phone of the machine's document: what the runtime says of a device paired to it, never its address. 
 `files`: the owner linked the phone to adb on this machine, so a step may put files in its gallery (RFC 0036 §7).

```ts
interface SystemPhone { id: string; name: string; model?: string; connected: boolean; accessibility: boolean; files?: true; lastSeen?: string }
```

### `PHONE_KEYS` <Badge type="info" text="const" />

```ts
const PHONE_KEYS = ["id", "name", "model", "connected", "accessibility", "files", "lastSeen"] as const
```

### `phoneRows` <Badge type="info" text="function" />

The rows of the document from the adapter's answer to `phones` (alta-runtime §3.3), or undefined when it cannot tell.
`linked`: the phones the owner linked to adb (their ids or names), said as `files: true`, never their serial.

```ts
function phoneRows(answer: unknown, linked: readonly string[] = []): SystemPhone[] | undefined
```

### `phonesProblems` <Badge type="info" text="function" />

Problems of the document's `phones` (rule system.phone; an unknown key system.key).

```ts
function phonesProblems(phones: unknown): { rule: string; field: string; msg: string }[]
```
