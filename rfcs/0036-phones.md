# RFC 0036: Phones: an agent step drives one phone, through the engine's guards

| | |
|---|---|
| State | draft |
| Format | `alta.runtime/0.1` (the capability `phones`, the verbs `phones`, `phone.see`, `phone.act`, the Alta tools `phone.see` and `phone.act`, `devices.use` a floor tool), `alta.flow/0.1` (a step's `phone`), `alta.system/1` (`phones`), the executors `phone.link` and `phone.push` (capability `phone-files`) |
| Issue | none (from the owner's request: agents that publish through the apps of a phone) |
| Authors | the maintainers |

## Problem

Some work is only done in the app of a phone: a network that offers no API to publish, or one whose API does not give
what its app gives. An agent can write the text and prepare the file, but the last mile is a person's thumb.

The runtime can reach a phone today. OpenClaw pairs an Android phone to its Gateway as a node (its Android app); with
the app's Accessibility Control on, the node declares two commands, `mobile.ui.observe` (the screen as a tree of
nodes) and `mobile.ui.act` (one act on it). OpenClaw gives its agents a tool for them (`mobile_ui`), which asks
`confirmed=true` before a state-changing act, and the raw `nodes` tool.

Neither is enough for the owner's agreement. A phone holds the owner's accounts: an agent that drives it may publish,
write to someone, follow, buy, or type a password where a page asks one. What the owner agreed to (this video, this
caption, this account, now) must be what happens, and nothing else: the runtime's own confirmation is the agent's
word, not the owner's.

## Proposal

### 1. Phones, a resource of the machine

A **phone** is a device paired to the machine's runtime whose screen can be seen and acted on. The runtime holds the
pairing; Alta lists the phones in the machine's document and holds every guard.

- The capability `phones` (alta-runtime §2.1, closed list): the runtime lists its phones and, on one whose owner turned
  its screen control on, sees the screen and does one act. OpenClaw: `native`; Hermes: `none`.
- Three verbs an adapter with `phones` answers (alta-runtime §3.3), called by the server only, never by a chart, a step
  or an agent:

| Verb | Writes | Input | Output |
|---|---|---|---|
| `phones` | no | `{}` | `{ phones: Phone[] }` or `"unknown"` |
| `phone.see` | no | `{ node }` | `Screen`, or `{ error, code }` |
| `phone.act` | the phone, never the machine | `{ node, snapshotId, action }` | `{ code, message? }`, or `{ error, code }` |

`Phone { id, name, model?, connected, accessibility, lastSeen? }`; `Screen { snapshotId, package, windowTitle?,
nodes[] }`; `Action` the closed list of the phone's own command: `activate`, `set_text`, `scroll`, `tap`, `swipe`,
`global_action` (`back`, `home`, `recents`, `notifications`), `wait`. There is no "open an app" act: an app is opened
from the home screen, by its icon.

OpenClaw: `openclaw nodes status --json` (a node whose platform or device family is Android is a phone;
`accessibility` when it declares both `mobile.ui.*` commands), `openclaw nodes invoke --node <id> --command
mobile.ui.observe | mobile.ui.act --params <json> --invoke-timeout 15000`: a constant argv, the JSON one argument.

- The machine's document gains `phones` (alta-system-1 §3e): the rows of `phones`, read at each round. A page lists them
  without asking the runtime.

### 2. Two Alta tools

| Alta tool | The agent can | Floor | Net |
|---|---|---|---|
| `phone.see` | see the screen of the phone its step lends it | ✓ | |
| `phone.act` | do one act on that screen, within the step's apps and acts | ✓ | ✓ |

Both are served by Alta's own MCP server of the instance (`ALTA_SERVED`: `phone_see`, `phone_act`; OpenClaw units
`alta__phone_see`, `alta__phone_act`, written per instance). They take no phone, no app and no text limit as
arguments: all of it comes from the step's lease (§4).

- **Floor.** A phone holds the owner's accounts, as the screen of `computer.use` does: a community chart never allows
  them. Alta's own charts may; widening to community charts is an open question.
- **Net** on `phone.act`: what it does reaches outside the machine through the phone's apps (a post), as
  `channel.send` does. `phone.see` reads a screen and sends nothing.
- **The runtime's own units stay off.** OpenClaw's `nodes` and `mobile_ui` become the units of `devices.use`, which
  becomes a floor tool: a community chart never allows it, Alta's own agents deny it, and every agent's deny list now
  names `mobile_ui` beside `nodes`. An agent reaches a phone only through Alta's two tools.
- An agent that allows either needs the capability `phones` (alta-runtime §5.2).

### 3. A step's `phone`

An agent step may drive one phone (alta-flow-0.1 §4.1):

```
phone?: {
  node: <the phone's id or name> | { from: <a text or choice input> } | { item: <key> }
  apps: <Android package id>[]           1 to 8
  acts?: 1…200                           default 40
  covers?: <name>                        a name of `reads` whose folder holds covers.json
  files?: <name>                         a name of `reads` whose videos and pictures go in the phone's gallery (§7)
}
```

`covers.json` is `{ "texts": [ … ] }`, 1 to 20 texts of 2200 characters at most: the only texts the agent may type,
exactly as written. It holds what the owner agreed: an input of kind `file` given at start, or a name written by a step
that a person's `review` or `pick` comes after, before this step (a pick is the owner's choice among what a step
proposed: the captions of the accounts kept).

`node: { item: <key> }` is for a step that runs once per item of a list a step writes (`each`, alta-flow-0.1 §4): the
phone is the item's key in that list's `items.json`, so each account is posted from the phone that holds it. The list
says which phone is driven: it is written by a script (code the owner approved), or by a step that a person's review
or pick comes after, before this step. The usual shape: an agent writes the caption, the owner
reviews it (a no sends it back), then the step that posts reads it as its `covers`.

### 4. The lease

When a step with `phone` starts, the engine (both engines: `server/flows/execute.mjs`, the bridge they share) writes a
**lease** for the agent of its instance, before the agent is asked, and removes it when the step ends, whatever the
outcome:

```
~/.local/state/alta/phones/leases/<space | machine>/<chart>/<agent>.json     mode 600
{ format: "alta.phone-lease/0.1", scope, chart, agent, node, apps, acts, left, covers?: { texts }, run, step, dir,
  journal, startedAt, expires, launcher?, homed?, snapshot?, stopped? }
```

- `expires` is the step's `timeout` from its start; a lease holds only while it has not expired and its run says the
  instance runs (`run.json`). A file left behind by an engine that stopped lends nothing.
- One lease per agent of an instance, one per phone: a step whose agent or phone is already lent fails that attempt
  (its `retry` may try again).
- `phone.see` and `phone.act` answer only under a live lease of the caller's instance and agent (`NoLease`): an agent
  outside such a step cannot reach a phone, even if its chart allows the tools.
- `covers` is read when the lease is written: what the agent writes during the step never widens it. A `covers` that
  cannot be read fails the step before the agent is asked.

### 5. The guards

`actRefusal` (`core/phones/phone.ts`, pure), in this order, each with its code:

| Code | When |
|---|---|
| `NoLease` | no live lease for this agent |
| `Stopped` | the step stopped (below): nothing goes through any more |
| `NotSeen` | no look yet |
| `StaleSnapshot` | the act names another look than the last, or the last look was already used: **one act per look** |
| `NoActsLeft` | the step's `acts` are used |
| `BadAction` | not an act of the closed list, or malformed |
| `UnexpectedScreen` | the phone shows neither an app of `apps` nor the home screen: **the step stops** |
| `AppNotAllowed` | on the home screen, an act that does not move toward an app (typing, `recents`, `notifications`) |
| `NotCovered` | `set_text` without `covers`, or a text that is not exactly one of its texts |
| `SecretField` | `set_text` into a field that looks like a secret's |
| `UnknownTarget` | a `ref` the last look does not have |

- **The home screen** (the "launcher") is a package whose id says `launcher` (most Android home screens:
  `com.android.launcher3`, `…nexuslauncher`, `com.sec.android.app.launcher`), or the package seen on the first look
  after a `home` act (a home screen named otherwise, `com.miui.home`). On it, only `activate`, `tap`, `scroll`,
  `swipe`, `wait`, `back` and `home`.
- **A secret's field**: the node's flags (`password`) or role say so; when the phone says neither, its view id, its
  description or its hint name a password, a PIN, a one-time or verification code (words between letters only:
  `pin_code` yes, `spinner` no). Its text is also left out of what `phone.see` gives the agent.
- **A step stopped.** An act refused with `UnexpectedScreen` marks the lease `stopped`; every later act is refused. When
  the agent ends, the step fails with the reason, whatever the agent said, and is not tried again
  (`<step>: the phone stopped: the phone shows <package>, not an app of the step`): the owner reads it in the run and
  decides (retry, change the flow).
- The phone's own outcome codes that ask for a new look (`target_stale`, `target_not_found`, `secure_content`,
  `package_changed`) are returned as they are: the agent looks again. An act counts once sent; an act that fails on the
  way is not tried twice.

### 6. The journal

Every look and every act, done or refused, is a line of `logs/<instance>.r<round>.phone.jsonl` in the run's folder
(mode 600): the look's id and package; the act (a typed text only by its index in `covers`), its code and the acts
left; a refusal and its code.

### 7. Putting a file on a phone (decided: adb from the machine)

A video must be in the phone's gallery before an app can post it. OpenClaw's Android node has no command to write a
file, and the act list has none: the machine does it, through adb over the phone's USB or wireless debugging.

- **The link.** The executor `phone.link { phone, serial }` (capability `phone-files`, `--allow-phone-files`, off by
  default, never hosted; a plan card; `undo: auto`) keeps which device adb sees is which phone of the runtime:
  `adb devices` must list the serial as `device`. The link is a file of the machine,
  `~/.local/state/alta/phones/links.json` (`alta.phone-links/0.1`, mode 600). A serial may be an address of the local
  network (`192.168.1.20:37211`): it stays in that file, never in the machine's document, which says `files: true` for
  a linked phone (alta-system-1 §3e). Pairing the phone with adb (wireless debugging's code, typed on the phone and in
  `adb pair`) and installing adb (`android-platform-tools`) are the owner's, before the link.
- **A step's `files`.** Before the agent is asked, the engine (`server/flows/execute.mjs`, both engines) puts the
  files the name holds in the gallery of the step's phone: 1 to 4 videos or pictures, 4 GB each at most,
  `adb -s <serial> push <file> /sdcard/Movies/Alta/<run>-<name>` then `adb -s <serial> shell am broadcast -a
  android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Movies/Alta/<run>-<name>`, a constant argv each. The
  name is what the owner agreed, as `covers` is (an input of kind file, or a name a person's review or pick comes
  after): the publish decision of the run is the owner's yes for this push, and the link is the owner's yes for the
  phone, given once on its own plan card under the capability. A phone not linked, a file that is not a video or a
  picture, or adb that fails, fails the step before the agent is asked. The lease and the journal's first line name
  the files as they are on the phone, never the serial.
- **The owner's own push.** The executor `phone.push { phone, file }` (capability `phone-files`, a plan card,
  `undo: auto`: `adb -s <serial> shell rm -f …`) puts one video or picture of the home on a linked phone, from a page
  or the command line, outside any flow.

Why not an executor step in a flow: a flow has no step kind that runs an executor, and adding one would make every
executor reachable from a flow's file. Putting a file is part of what the step that drives the phone needs, on the
phone it leases, with what the owner agreed: it belongs to the step's `phone`, held by the engine, as `covers` is.

The other way (the server serves the file on the local network behind a one-time link and the phone downloads it)
stays possible later; it needs no program on the machine but sends the file over the local network.

## Rules

- `flow.phone` (error): a step's `phone` is malformed (its node, 1 to 8 Android packages, 1 to 200 acts), on a step
  that is not an agent's, its `covers` or `files` is not a name the step reads, or names what no person agreed, its
  `node.item` is on a step that does not run per item of a list a step writes, or that list is neither a script's nor
  agreed by a person; its `tools` do
  not name both `phone.see` and `phone.act`, or a step without `phone` names one of them. Fix: write `"phone": {
  "node": { "from": "phone" }, "apps": ["com.example.app"], "covers": "caption" }` on an agent step whose `tools` hold
  both, `caption` written by a step a review comes after.
- `system.phone` (error, the server's document): `phones` malformed.
- `chart.capabilities`: `phone-files` is refused in a chart (the owner links a phone from its own card).
- `chart.tools-floor` now also names `devices.use`, `phone.see` and `phone.act` for a community chart.

## Compatibility

Additive for flows and the document (an optional field each). Not additive for a community chart that allows
`devices.use`: none in this repository does, and the tool gave a node's raw commands, which a community chart should
never have had. Every agent's deny list on OpenClaw gains `mobile_ui` beside `nodes` (the golden lists are updated).
A runtime manifest lists the new capability (`phones`), as every capability is listed.

## Security and privacy

- The owner agrees to what happens: the step's `apps`, `acts` and `covers`, in a flow the owner approved; the texts it
  may type were agreed by a person's review, or given at start. A tool call carries no limit of its own.
- The agent never gets the runtime's own node tools; Alta's tools answer only during the step, for its agent.
- What an agent sees of a secret's field is never its text, and it never types into one. Nothing of the screen is
  kept: the lease keeps the refs of the last look and which are secret fields, never their texts.
- Open: an act on a button that likes, follows, writes to someone or buys, inside an app of `apps`, is not refused by
  a rule (a tap by coordinates names nothing). It is held by the apps the step names, the budget of acts, the texts it
  may type, and the step's brief. A list of refused words on a node (`like`, `follow`, `send`) is possible later.

## How it is shown

A run's step shows its phone's failure as any failure ("the phone stopped: …"). The machine's document lists the
phones, for a page System › Phones (a later change): each phone, connected or not, its screen control on or off, when
it was last seen, and how to pair one.

## Alternatives

- **OpenClaw's own `mobile_ui` tool** with its `confirmed=true`: the confirmation is the agent's, not the owner's, and
  nothing limits the apps or the texts.
- **An executor per post** (`phone.post { app, file, caption }`): a closed recipe per app, in the engine; the protocol
  would name apps, and every change of an app's screens would need a release.
- **A computer-use agent on a phone mirror**: the same guards would be needed, with less structure (pixels, not nodes).

## Implementation and examples

- `core/phones/phone.ts`: the field's words, `coversOf`, `secretNode`, `screenForAgent`, `snapshotOf`, `isLauncher`,
  `actRefusal`, `actLine`, `phoneRows`, `phonesProblems`.
- `core/flows/flow.ts`: `phone` on a step, `flow.phone`; the SDK's rule, schema and descriptions.
- `core/runtimes/{runtime,tools,capabilities}.ts`, `runtimes/lib/tools.mjs`, `engine/lib/alta_runtime.py`, the two
  manifests: the capability, the tools, `devices.use`.
- `server/phones/lease.mjs`, `server/flows/execute.mjs` (`withPhone`), `server/alta-mcp/tools/phone.mjs`.
- `runtimes/openclaw/lib/phones.mjs` and the adapter's three verbs.
- `server/system/document.mjs` (`observePhones`), `core/system/document.ts` (`phones`, `system.phone`).
- `server/phones/adb.mjs` (the links, the argv), `server/exec/phone-link.mjs`, `server/exec/phone-push.mjs`; the
  fake `tests/fakes/bin/adb`.
- `tests/fakes/openclaw/commands/nodes.mjs` and `tests/fakes/openclaw/lib/phone.mjs`: an Android node and a phone of
  screens; `tests/phones.test.ts`.

## Open questions

1. **Putting a file on a phone** (§7): decided, adb from the machine. A download by the phone stays possible later.
2. **The OpenClaw version.** The commands were read on OpenClaw 2026.12.10 and 2026.12.12; the earliest version that
   declares them is not known. The capability `phones` may need its own range beside the adapter's `runtime`.
3. **A page System › Phones**: pairing a phone (OpenClaw's Android app, its Gateway's address and code), turning its
   Accessibility Control on, testing a look. It reads the document's `phones`.
4. **Phones assigned to a space.** Today a step names any phone of the machine. A space could own its phones (the
   owner's work phone for one space only), with the lease refused for a phone of another space.
5. **Community charts.** The two tools are floor tools; they could open to community charts once the guards have been
   used for a while.
6. **Refused words** on a node an act targets (§Security).

## Changes during comment

- §7 decided: adb from the machine, the executors `phone.link` and `phone.push` (capability `phone-files`), and a
  step's `phone.files`. A step's `node` may be a key of its item (`{ item }`), and a pick is a person's agreement for
  `covers` and `files` as a review is (asked by the first chart that publishes through phones: one account per item,
  each on its own phone).
