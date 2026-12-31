---
title: "alta.system/1: the state of a machine"
type: "reference"
---

# alta.system/1: the state of a machine

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-system-1.md"><code>docs/standards/alta-system-1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/system/document.ts`](/reference/advanced/core-api/system-document) (the types, the closed lists, the table from the conditions to health, the roll-up,
the object ids, `systemProblems` and `checkSystem`), `packages/sdk/src/schemas.ts` (the JSON Schema
[`docs/standards/schemas/alta.system.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.system.schema.json)), [`core/system/connections.ts`](/reference/advanced/core-api/system-connections) (the machine's connections and its
first setup, RFC 0031), [`core/system/defaults.ts`](/reference/advanced/core-api/system-defaults) (the machine's default provider of each kind of account). Tests: [`tests/system-document.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/system-document.test.ts), [`tests/system-lint.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/system-lint.test.ts), [`tests/connections.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/connections.test.ts), [`tests/system-binding.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/system-binding.test.ts).
Examples: [`examples/system/system.json`](https://github.com/altasystem-ai/alta/blob/main/examples/system/system.json), [`examples/system/system-spaces.json`](https://github.com/altasystem-ai/alta/blob/main/examples/system/system-spaces.json) (a machine of two spaces).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

A chart and its release record say what is **wanted** on a machine. This document says what is **seen**: per
installed chart and per object, on two axes, **sync** (does what is seen match what the release wants?) and
**health** (does it work?), and what is left to do. There is one document per machine. The apps built on Alta OS and
the command line (`alta status`, which prints the document's `at` with it, and the document itself with `--json`) read
it; an interface never computes a state, it shows the document's.

It follows Argo CD for the two axes and their words, and Kubernetes for the state of an object (`status`, `reason`,
`message`, a time) and for the observed revision (`observedGeneration`). It borrows no API per kind of object, no
database and no history: the document is the present; the past is the repairs journal and the release history
([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §13 and §14).

The machine's server builds it from the release records, the guard's readings and the runtime's answer to `observe`
([alta-runtime-0.1](alta-runtime-0.1) §3.2). It never serves a document that `checkSystem` refuses.
Each round of the guard loop ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §13) writes it to `~/.local/state/alta/system.json`,
mode 600, atomically ([`server/system/document.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/system/document.mjs)); nothing is written while the machine has no name (section 5).
The guard keeps each object's `{ sync, health, reason, since }` in its own state (`objects`), so that `since` moves
only when a status or its reason changes.
The server writes it again, from the guard's last state, when a release record changes (an install, an upgrade, a
rollback, an uninstall) and when a run that wrote ends (a chart's part, a repair the owner ran; once for a burst within
a second), and serves it at `GET /api/system` ([runs-routes-checks](runs-routes-checks), Routes). After a release
record changes, it writes it at once with the last observation kept, then again with a fresh one in the background:
a request never waits for a runtime. Every fresh observation, the guard's or the server's, is kept in
`~/.local/state/alta/observed.json` (mode 600, the names the runtime answered, nothing else), so that a server that has
just started writes what the guard last saw, not objects that were never observed. The server writes one document at a time; a write never replaces one that started
after it. The guard is another process, and reading the sign-ins may take it a minute: just before it writes, each
goes by the newest observation that either of them kept, and by the releases as they are then.
Each time it is built, the server asks each runtime the releases are bound to (and the machine's runtime) what it holds,
with the read-only verb `observe` (or takes its last answer, as above), and compares the answer with what each release wants (section 2, "Sync";
[`core/system/sync.ts`](/reference/advanced/core-api/system-sync)). Where the runtime answers `"unknown"`, agents, automations and skills are `sync: unknown`
(`NotObserved`). Their health comes from the proofs that name them, the alive proofs and the checks of the parts'
`check` (`agent { id }`, `automation { key }`, `skill { name }`); `missing` when they are not there; one that no
proof names is `unknown` (with `NotObserved` while it was not observed): never `healthy` without a proof. An
`identity` check names the main agent. An automation's last run is a proof too: failed, it is `degraded`
(`LastRunFailed`), whatever its other proofs say; ended well, with no other proof, `healthy`. A
connection takes its health from its provider's alive proof, which its chart carries or the installed system chart
(kind `system`) does. An alive proof that has read `unverifiable` at every reading for 24 hours is `unknown` with
the reason `Unreadable` and a `message` that says since when (`unreadable since <ISO date>`; alta-chart §13, "The
decision"); a `pass` or a `fail` clears it. Each guard round also reads the `check` of every part whose install is done (its `proof`
list, read only, every 15 minutes, and at every round while its last reading is a drift) and keeps the reading in its state (`parts`); a reading that answers `unverifiable`
leaves the last one in place for an hour, tried again at every round, then the part is `unknown`. Done means the part's step ran: its
condition is there and no longer under way. A part with no condition (its step never ran through the run engine) is read
at every round, when this install applies it here (its `when` holds and its executor runs on this machine's system):
when every check passes it is there already (the install found it "already there", or an installer applied it), and the
guard writes it `Ready`; when a check fails it is not as the chart wants it now (an installer applied it with other
inputs, or it was never applied): `out-of-sync` and `degraded` (`PartDrift`), with its todo, and no condition is
written. While the machine installs something (an apply holds the engine's lock, or a job runs), such a failing check is
not judged: the part may be the one being installed, and it is read again at the next round. A part this install does not apply here is not listed. A part whose last run left it `Failed` (its apply, its job or its proof failed) or `Unknown` (its
proof unverifiable, its job lost) is read at every round, whatever applied it since (the install, a repair, the
engine's own command), and the guard writes its condition by the reading: every check passes, `Ready`; one fails,
`Failed` (its reason kept when it was `Failed`, else `ProofFails`); unverifiable, unchanged. Its `part/<id>` proof
carries the reading's `readAt`. One failed run never leaves a part `Failed` once its proof passes.
While an install goes on, the release record's conditions ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §14, one per part,
`part-<id>`, written by the run engine as the part's step runs) give health by the table of section 2: a part that is not
`Ready` is listed as a `part/<id>` proof (its sync `unknown`, or `out-of-sync` with `PartDrift` when its condition is
`Drifted`) and gives its health, its reason and, when its run failed, why (`message`, the condition's `detail`) to what it creates (the agent of `agent.create`, the main agent of
`agent.render-main`, the automation of `automation.enable`, the skill of `skill.install`, the connection of its
`runtime.bind` part, an alive proof that names the part). A part whose install is done and that
has a `proof` list is listed as a `part/<id>` proof with its `check` as last read (by the guard, or its `Ready`
condition when newer: the run engine writes it when the part's proof passed): every check passes, `synced` and
`healthy`; one fails, `out-of-sync` and `degraded` (`PartDrift`), its `message` what the first failing check said (a `module` check: the system map's answer, its check's result and when it was measured, or what the module misses); not checked yet, `unknown` (`NotObserved`). A part with no `proof` has nothing to read and is not listed once done.
A reading older than an install that replaced nothing (the chart was removed, then added again) is not used.
With `--demo`, the route serves the demo document [`content/demo/system.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/system.demo.json) (the demo machine's charts), its
`at` set to the moment it is served, and reads nothing of the machine; the static public demo serves the same file.

## 1. The document

```json
{ "format": "alta.system/1", "at": "2026-12-07T13:40:00Z", "target": "mac-mini", "repair": "auto",
  "alert": { "status": "ready", "provider": "telegram" }, "spaces": [ … ], "releases": [ … ], "connections": [ … ],
  "setup": { "done": true, "at": "2026-11-28T10:42:00Z", "steps": 8, "left": 0 }, "defaults": [ … ], "outside": [ … ], "todo": [ … ] }
```

| Field | Required | Rule |
|---|---|---|
| `format` | yes | exactly `alta.system/1` |
| `at` | yes | when it was computed, an ISO date and time; a reader never shows an old document as fresh |
| `target` | yes | the machine's name (section 5) |
| `repair` | yes | the machine's repair policy: `auto` (the default) or `ask` ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §13), set by the owner with `alta repairs policy auto\|ask` |
| `alert` | yes | where the guard tells the owner outside the apps: `{ status, provider? }` (below) |
| `spaces` | yes | the machine's spaces ([alta-spaces-0.1](alta-spaces-0.1)), `default` first (section 3a) |
| `releases` | yes | one entry per installed chart instance (section 3), possibly empty |
| `connections` | yes | what the machine is connected to: its channels, sources and accounts (section 3b), possibly empty |
| `setup` | yes | how far the machine's first setup is, and whether it was ever done (section 3c) |
| `defaults` | yes | which provider each kind of account goes to by default, who follows it and who keeps their own (section 3d), possibly empty |
| `outside` | no | what the runtime holds with no owner label (section 7) |
| `todo` | yes | what is left to do (section 6), possibly empty |
| `ownerVoice` | no | what the machine knows of the owner's voice (section 3f) |
| `phones` | no | the phones paired to the machine's runtime (section 3e); absent when it reaches none or cannot tell |

`alert` is read from the owner's alert file (`~/.config/alta/alert.json`, [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §13
"Telling"), its channel only, never the destination nor where the token is kept:

```
alert: { status: "ready" | "none" | "unusable", provider?: string }
```

`status` is a closed list (`ALERT_STATUSES`, rule `system.status`). `provider` is the id of the provider the alert
channel goes with, from the provider table (`alertProvider`, [`core/charts/needs.ts`](/reference/advanced/core-api/charts-needs): the file's `telegram-bot` is
`telegram`), or the file's channel word as is when no provider has it. It is an open list: the format never lists the
providers, so a new alert provider changes no reader. It is required with `ready`, possible with `unusable` (when the
file names a channel) and absent with `none` (rule `system.format`). A reader says it with its words (`alertWords`,
[`core/system/titles.ts`](/reference/advanced/core-api/system-titles); `system.alert.<status>` in `content/copy/<lang>/system.json`, `{provider}` replaced by the
provider's name):

| `status` | When | Words |
|---|---|---|
| `ready` | the engine's sender can use the file | "Alerts go to Telegram, even when the agents are down." / « Les alertes partent sur Telegram, même quand les agents sont arrêtés. » |
| `none` | no alert channel: the need `alert` of `alta-os` is left out (only the local inbox) or the file is absent | the words `system.alert.none` of `content/copy/<lang>/system.json` |
| `unusable` | the file is there but the sender would refuse it (not mode 600, unreadable, a token in it, a field missing) | "The alert channel cannot be used: nothing leaves the machine until it is set again." / « Le canal d'alerte est inutilisable : rien ne quitte la machine tant qu'il n'est pas réglé à nouveau. » |

No other key (rule `system.key`, on every object of the document). The whole example is
[`examples/system/system.json`](https://github.com/altasystem-ai/alta/blob/main/examples/system/system.json): one chart, an automation turned off by hand, a
chat channel whose sign-in expired, two todos and one agent outside any chart.

## 2. The two axes

### The one state shape

The apps built on Alta OS and the command line say a state with one shape:

```
State { type: "sync" | "health", status, reason?: Reason, message?: string, since: ISO date }
```

`reason` is one word of the closed list below; `message` is one short plain line with no secret, account or model
name; `since` is when `status` last changed, not when it was last read. The `message` is a technical detail, in English, for
the journal and for debugging: it is not text for a person. A view shows the reason's words (`condition.reason.<Reason>`
in `conditions.json`, `system.reason.<Reason>` in `system.json`) and the date (`since`), never the `message`,
but for a run that failed (`ApplyFailed`, `JobFailed`): the reason's words alone do not say what to do, so a view also
shows its `message`, what the program said when it stopped, apart and as such.

| Axis | Question | Status (closed) | Meaning |
|---|---|---|---|
| `sync` | does what is seen match what is wanted? | `synced` | what the runtime holds is what the release record asks for |
| | | `out-of-sync` | it differs: the object says what was wanted and what was seen |
| | | `unknown` | it could not be read (the runtime answers `"unknown"`, or is down) |
| `health` | does it work? | `healthy` | its proofs pass |
| | | `progressing` | an install, an upgrade, a job or a repair runs, or a proof waits for its settle time |
| | | `degraded` | a proof fails (after its `grace`; an update due, alta-chart §13, only once the guard stops on it or asks for it: `UpdateAsks`, until the part that gives the agreement is applied), or the last apply failed |
| | | `missing` | the object the release asks for is not there |
| | | `unknown` | a proof answered `unverifiable`, or was never read |

The two axes are independent: an automation can be installed as asked and broken (`synced`, `degraded`); an agent
whose permissions were changed by hand is `out-of-sync` and `healthy`; an agent removed in the runtime is
`out-of-sync` and `missing`.

### From the conditions to health

The ten condition states of [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §14 stay what a part, a sign-in and a run use while
an install goes on. Health is derived from them by one table (`CONDITION_HEALTH`, `healthOf`):

| Condition | Health |
|---|---|
| `Ready` | `healthy` |
| `Planned`, `Running`, `Repairing`, `NeedsInput`, `Blocked` | `progressing` |
| `Drifted`, `Failed` | `degraded` |
| `Unknown`, `Unsupported` | `unknown` |

`Drifted` keeps its meaning (a proof fails after having passed); a difference with the release is `out-of-sync`.

### Reasons

A reason (`SYSTEM_REASONS`) is one of the closed list of alta-chart §14 (`CONDITION_REASONS`), one of the five
reasons of a difference (`SYNC_REASONS`), or the reason of a failed run (`RUN_REASONS`, `LastRunFailed`):

| Reason | When | Health |
|---|---|---|
| `ObjectMissing` | wanted, not seen | `missing` |
| `ObjectModified` | seen, with a compared field that differs | from its proofs |
| `ObjectExtra` | seen with this chart's owner label, wanted by no revision in place | from its proofs |
| `PartDrift` | a part's `check` answers `drift` | from its proofs |
| `NotObserved` | the runtime answered `"unknown"` for it: `sync` is `unknown`, never `synced` | from its proofs |
| `LastRunFailed` | an automation whose last run failed: a health reason, its `sync` is not touched | `degraded` |

### Sync: what is wanted against what is seen

*Wanted* is what the release record says at its revision: the kept copy of the chart, its values and its bindings,
resolved as for an install. *Seen* is the answer of the release's bound runtime to `observe`
([alta-runtime-0.1](alta-runtime-0.1) §3.2), and for a part its `check`. Each object is compared on a closed list
of fields (`compareObject`, [`core/system/sync.ts`](/reference/advanced/core-api/system-sync)), and on nothing else (an agent's files, tools and model are not
compared):

| Kind | Wanted | Compared | `wanted`, `seen` |
|---|---|---|---|
| `agent` | each agent of the chart whose `when` holds, and the main agent (`main`) of a `system` chart | present; its owner label names this chart and this revision | `true`, `false` when missing |
| `skill` | each skill of the chart, by its id (its `slug`, or the `name` of a `@scope/name` ref) | present: a skill an agent's entry lists (`agents[].skills`, RFC 0027) among the skills of each such agent whose `when` holds (the runtime's entries with that `agent`, by its runtime name; for the main agent, those with no `agent` too), any other among the main agent's (entries with no `agent`); its version, when the chart pins one | the two versions when they differ |
| `automation` | each automation of the chart whose `when` holds | present; `on` or `off`: `on` only when a part of the chart turns it on (`automation.enable`) and that part ran, and its owner did not turn it off (the release's `paused`); in a project instance, or for the main agent, present only when such a part is wanted (alta-chart-extensions-0.2 §3b, §9) | always its `on` or `off` |
| `connection` | each need of the chart | the release has a binding for it | `true`, `false` when missing |
| `proof part/<id>` | each part with a `proof` list | its `check` (section 2 above) | none |

- An object is found by its name in the runtime; among several entries of one name (one per agent, as Hermes keeps a
  skill per profile), the one labelled for this chart, else one present.
- Not listed, or listed `present: false`: `out-of-sync`, `ObjectMissing`, health `missing`. A runtime that omits an
  object it lost (OpenClaw drops a labelled automation whose cron job is gone) says the same.
- A list the runtime answers `"unknown"` (it cannot read it, or holds two entries of one name), or a field it cannot
  tell (an automation's state `"unknown"`, a skill's version it does not give): `unknown`, `NotObserved`.
- An agent labelled for another chart or another revision: `ObjectModified`, with a `message` that says which. A
  skill's or an automation's label is not compared: OpenClaw installs a skill once for every chart that wants it.
- An object listed with no owner label that a release wants by its name (the runtime's main agent, a label not written
  yet) is that release's: it is compared, and it is not `outside`.
- What the runtime lists, present, with this chart's owner label and that the release does not want is an object of
  the release too: `out-of-sync`, `ObjectExtra`, `wanted: false`, `seen: true`, health from its proofs.
- An automation of the chart whose `when` does not hold is created `off` with its agent (`agent.create` creates every
  automation of its agent, off: a value changed later turns another one on). While it is `off` it is the release's:
  not an object of the document, not `ObjectExtra`, not `outside`. Turned `on`, it is an `ObjectExtra`.
- **`observedRevision`** is the oldest revision, other than the release's, that this chart's labels carry on the
  objects present (`observedRevision`); absent when every label names the release's revision or nothing was read.
- When an object's health has no reason of its own (no proof names it) and its sync is not fine, the object's
  `reason` and `message` are the difference's.

The five reasons of a difference are a list of their own: they are not reasons of a condition, and the rule
`condition.reason` of alta-chart §14 does not cover them.

**Words.** An interface shows words, not these ids ([`core/system/titles.ts`](/reference/advanced/core-api/system-titles)): each status of the two axes and each
reason of a difference has English and French words in `content/copy/<lang>/system.json` (`system.sync.<status>`,
`system.health.<status>`, `system.reason.<Reason>`); a condition reason keeps its words in `conditions.json`
(`condition.reason.<Reason>`).

## 3. Releases

| Field | Required | Rule |
|---|---|---|
| `chart` | yes | the chart's id |
| `space` | yes | the instance's scope: a space id of `spaces`, or `machine` for a chart of the machine scope ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §3b) |
| `project` | no | a project instance's project (scope `project`, [alta-spaces-0.1](alta-spaces-0.1) §9): a project of its space's `projects`; never a path |
| `version` | yes | the installed version (semver), from the release record |
| `revision` | yes | the release record's revision, an integer from 1 |
| `pinned` | no | `true` when the release is pinned; absent otherwise |
| `observedRevision` | no | the revision the runtime's objects carry, an integer from 1, **only** when it is not `revision` |
| `members` | no | a bundle's members (RFC 0037): one entry per chart it lists, in its order, `{ chart, optional?, installed, version?, sync?, health? }`; `installed` says whether the machine has that chart's instance in the bundle's space (or the machine scope), and then its version and axes. Absent for any other chart |
| `target` | yes | the machine the release is on (section 5) |
| `sync`, `health` | yes | the roll-up of its objects (below) |
| `objects` | yes | what the release put on the machine (section 4), possibly empty |

A chart is listed once per space, once per project of a space and once in the machine scope: two releases with the
same `chart`, `space`, `project` and `target` are refused (`system.id`). A
release's `target` is the document's today; it is not required to be, so that documents of several machines can be
put side by side.

**The roll-up** (`rollUp`, `withAxes`): a release's axes are the worst of its objects'.

- `sync` in the order `out-of-sync`, `unknown`, `synced`. An object with no sync (an `alive`, `ready` or `installed`
  proof) counts for health only.
- `health` in the order `degraded`, `missing`, `progressing`, `unknown`, `healthy`. An agent, a skill or an automation
  that was read, is `synced`, and that nothing proves yet (`unknown` with no reason: no proof names it, it never ran)
  does not count when another object does.
- With no object to count (an empty release, or no object with a sync), the axis is `unknown`: nothing was read.
- An `observedRevision` lower than `revision` (an upgrade or a rollback under way, its objects still those of the
  older revision) counts as one more `progressing` in health: a `degraded` or `missing` object still wins. A higher
  one changes nothing in the roll-up.

**The chart's own sign-ins** (RFC 0070): each entry of the chart's `signins` whose `when` holds and that has a `proof` is a
`connection` object, `signin-<id>`, read as the sign-ins of section 3b are. Its proof passes: `synced`, `healthy`. It fails:
`out-of-sync` and `missing`, reason `SigninMissing`, with its todo, so a chart installed with no account connected is never
said to work. Not read yet, or unreadable: `unknown`, reason `NotObserved`. An optional sign-in is listed only once done.

A release whose `sync` or `health` is not its roll-up is refused (`system.status`).

## 3a. Spaces

```
spaces: [ { id, title, sync, health, roles: { <role>: { chart, agent, through? } }, missing?: [ { chart, role } ],
            idle?: [ { chart, role } ], knowledge?,
            talk?: [ { id, title, provider, for } ],
            projects?: [ { id, title, sync, health } ] } ]
```

| Field | Required | Rule |
|---|---|---|
| `id` | yes | a space id ([alta-spaces-0.1](alta-spaces-0.1) §2); `default` is always listed, first; each once |
| `title` | yes | the owner's own name for it, as the spaces file writes it: one line, 1 to 60 characters |
| `sync`, `health` | yes | the worst of the space's releases', in the roll-up order of section 3; `unknown` with no release |
| `roles` | yes | who holds each role an instance of the space declares (`space.roles`): its chart and agent, possibly empty. In `default`, the role the machine chart's main agent holds (`main.roles`, [alta-spaces-0.1](alta-spaces-0.1) §4) names that chart and the agent `main` (a release of the machine scope), with `through`: the release of the space whose agent works as the main agent (its `space.main`), absent while none does |
| `missing` | no | a role an instance of the space requires (`space.requires`) and no instance holds; absent when none |
| `idle` | no | a role an instance of the space requires that the main agent holds with no `through`: the main agent leads by role, but no release gives it the work of that role (a thread to it is refused, `LeadIdle`); a page says so and offers the release that would give it; absent when none |
| `knowledge` | no | what the space knows ([alta-knowledge-0.1](alta-knowledge-0.1) §9): the states of its blocks and counts of its documents, never a text; absent when no chart of the space declares knowledge and the space keeps no block or document |
| `talk` | no | its channel groups, as the spaces file names them ([alta-spaces-0.1](alta-spaces-0.1) §3): 1 to 4, each `{ id, title, provider, for }` (`for`: `lead`, `members` or `all`), never a group's address; absent when the space has none. A page offers them where a channel need of an instance of the space goes to a group |
| `projects` | no | its projects ([alta-spaces-0.1](alta-spaces-0.1) §9), in the spaces file's order: 1 to 32, each `{ id, title, sync, health }`, the axes the worst of its project instances' (`unknown` with none); **never a path**; absent when the space has none. A project's instances count in its space's axes too |

A release, a todo or an object of a space that is not listed, a holder or a missing role whose chart is no release
of that space (a holder `main` may name a release of the machine scope), a `through` that is no release of the space
or not on the main agent, an `idle` role not held by the main agent without `through`, one agent holding two roles, or a space whose axes are not the roll-up of its releases is refused
(`system.space`). A page shows a space's state, its lead and its missing roles from here, never from the spaces file.
The releases of the machine scope belong to no space and count in none.

```
knowledge: {
  blocks: [ { key, title: { en, fr }, scope: "space" | "chart", state: "empty" | "proposed" | "confirmed",
              change?: true, reason?: "SealInvalid" | "NoDeclarer", since } ]
  documents: { total, stale, disputed, bytes }
  search: "words" | "meaning"
  meaning?: { provider: "ollama" | "openai" | "voyage", since?, pending }   with search meaning only
  full?: true
}
```

`search` is `meaning` once the owner turned the search by meaning of the space on (alta-knowledge-0.1 §4); `meaning`
then says its provider, since when, and how many documents still wait to be sent to it (`pending`). `state` is `blockState` of the profile ([`core/knowledge/profile.ts`](/reference/advanced/core-api/knowledge-profile)), the seal checked: a confirmed text whose seal does
not hold is `proposed` with `reason: "SealInvalid"`; `NoDeclarer` is a block no chart of the space declares any more.
`change` is only on a confirmed block a newer proposal waits beside. `since` is when the block came to its state (the
confirmation, the proposal, the last decline or clear, else when the space's knowledge was made). `documents` counts
the index with the statuses of alta-knowledge-0.1 §5 (`stale` and `disputed` among `total`); `full` says a limit of
the space is reached. A closed list out of its values is `system.status`; a key twice is `system.id`.

## 3b. Connections

Proposal: RFC 0031 (`rfcs/0031-machine-connections.md`). Code: [`core/system/connections.ts`](/reference/advanced/core-api/system-connections) (`connectionRows`,
`todoConnection`, `connectionsProblems`).

What the machine is connected to, for a settings page that lists its channels, its sources and its accounts (only what
asks a sign-in), and the parts of the machine its charts use (a local model, database, browser or service: nothing to
sign in to), each with what uses it. The server builds the rows; a page never computes them.

```
connections: [ {
  id: "provider/<provider id>" | "chart/<chart id>[@<space>]" | "sites/<space>"
  kind: "channel" | "source" | "account" | "machine"
  provider?: <provider id>                                 a provider of the table: its id says it
  chart?: <chart id>                                       a connector chart: its id says it
  title: Text
  directions: { can: Direction[], uses: Direction[] }      uses within can
  status: "connected" | "available" | "soon"
  waits?: "pairing"                                        a channel not in use yet: what a person still does
  health?: <health>, reason?: <reason>                     connected only
  from?: "owner" | "setup" | <chart id>                    connected only, required there
  usedBy: [ "<space or machine>/<chart>[@<project>]" ]     the instances that use it; empty unless connected
  space?: <space id>                                       a connector installed in a space, a space's sites
  detail?: Text                                            one sentence of the server
  signins?: [ Signin ]                                     a connected row's, or an account's or a part of the machine's: the sign-ins that keep it (below)
  accounts?: [ Account ]                                   an account of a provider: its logins, in their order of use (below)
} ]
Account {
  id: "<runtime provider>:<name>"                          the runtime's own login (OpenClaw: its auth profile)
  who: string                                              the account as its provider names it, 80 characters at most; never a token or a whole key
  plan?: string                                            as the runtime says it, 40 characters at most
  state: "in-use" | "ready" | "limited" | "signed-out"     one in use at a time
  until?: ISO date                                         limited only: when its limit resets
  usage?: [ { window: "5h" | "day" | "week" | "month", used: 0..1, resets?: ISO date } ]   shown only
}
```

| Field | Required | Rule |
|---|---|---|
| `id` | yes | `provider/<provider id>` for a provider of the table ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §4a), `chart/<chart id>` for a connector chart ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §3c), `chart/<chart id>@<space>` for one installed in a space, `sites/<space>` for the sites a space's browser is signed in to; each once (`CONNECTION_ID`) |
| `kind` | yes | `channel`, `source`, `account` or `machine`: a provider's from its row (`providerConnection`: a channel provider is a `channel`, one that runs on the machine (`local`) a `machine`, any other an `account`), a chart's from its `connects` (or from the provider of the table it puts on the machine), a space's sites `source` |
| `provider`, `chart` | one of them, as the id says | the provider or the chart the id names; neither for a space's sites |
| `title` | yes | the provider's name, the chart's title, or the fixed words "Sites of the agents' browser" / « Sites du navigateur des agents » |
| `directions` | yes | `can`: what it can be used for (`read`, `send` for a source; none for a channel, an account or a part of the machine); `uses`: what it is used for, within `can`, empty unless connected; a page shows `uses` on a connected row, `can` on one that is not |
| `status` | yes | `connected`, `available` (it can be set up on this machine) or `soon` (an announced connector chart only) |
| `health`, `reason` | no | connected only: the worst of the objects bound to it, or the release's for a chart; a reason only with a health that is not `healthy` |
| `waits` | no | a channel only, never with the health `healthy`: its bot answers, and a person still has something to do. `pairing`: nobody is paired on it yet. A page says that, never that the channel is not connected |
| `from` | connected: yes | who set it up: `setup` (the system chart), `owner`, or the id of the chart that brought it; absent on a row that is not connected |
| `usedBy` | yes | the instances that use it, each once, each a release of the document; empty unless connected |
| `space` | no | the space of a connector installed in a space, or of a space's sites; a space of the document |
| `detail` | no | one sentence, 160 characters at most in each language: where a provider runs when it runs on the machine ("On this machine: nothing leaves it." / « Sur cette machine : rien n'en sort. »), a connector's `summary`, how many sites a browser keeps ("3 sites." / « 3 sites. »); never an `@`, a `://`, a token-like word or a long number |

How the server builds them:

- **A provider bound by a release**: `connected`. `usedBy`: the instances
  bound to it. `from`: `setup` when the system chart binds it, else `owner` when a space's `bindings`
  name it, else the first chart, by id, bound to it.
- **An account bound by none whose sign-in is in place** (its proof as last read, `accountSignedIn`): `connected`,
  `from: "owner"`, used by none: it was signed in from System.
- **A channel bound by none whose account the machine holds** (the proof of the sign-in that connects it, read once
  for the machine, `channelHeld`): `connected`, `from: "owner"`, used by none: it is there, no agent
  talks on it yet. Its `health` and `reason` are those of its proof, which the installed system chart carries
  (`need-<id>`, [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §13): a channel that stopped is `degraded`, never only `connected`.
- **A channel whose bot answers with nobody paired on it** (the sign-in that connects it passes and its pairing fails,
  as last read, `channelToPair`): `waits: "pairing"`, bound or not. A pairing that could not be read says nothing.
- **A provider that is the absence of a service** (`none`: the memory's own order) is never listed. One that works beside
  another kind and shares its sign-in with a provider bound (the ranking of a memory indexed with Voyage AI) is that
  provider's row, not a second one.
- **A provider bound by none**: `available` only when this machine can carry it (`hostCarries`); an opt-in provider is
  never offered here; a part of the machine is not listed (a chart that needs it puts it there); an account whose
  sign-in another row already shows (the OpenAI key serves embeddings, a voice and a transcription) is not listed again.
- **A provider a connector chart puts on the machine** (a provider row's `chart`: the voice of `local-voice`, the
  transcription of `local-transcription`) is that chart's row, never one of its own; the instances bound to it are in
  the chart's `usedBy`.
- **A connector chart installed**: `connected`, one row per instance, its health the release's, `uses` all its
  `directions` (for a chart whose own sign-in is proven by an `account` check, only those the account allowed, as its
  last reading says: a Google account connected to read is never shown as one that sends), `usedBy` the instances that require it (in its space, or anywhere for one of the machine scope),
  `from` the first of them (`setup` for the system chart), else `owner`.
- **A connector chart of the catalog with no release**: `available`, or `soon` when it is announced.
- **A space's sites**: `connected`, `uses: ["read"]`, `from: "owner"`, used by the instances of the space bound to a
  browser; `detail` says how many sites; its sign-ins name each site (below).

Order: channels, then sources, then accounts, then the parts of the machine; in each, the connected first, then the available, then those to come;
providers in the table's order before charts.

### The sign-ins of a connection

Proposal: RFC 0038 (`rfcs/0038-account-sign-ins.md`). Code: [`core/system/signins.ts`](/reference/advanced/core-api/system-signins) (`withSignins`, `signinState`,
`signinsProblems`), [`server/system/signins.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/system/signins.mjs) (the readings).

A connected row, and every account, lists the sign-ins that keep it, so a page shows where each stands and plays the
sign-in again (Renew), or for the first time (Connect on an available account), from the page itself.

```
Signin = {
  id: "signin-<id>"                         the step of the instance's install plan
  title: Text
  state: "ok" | "expiring" | "expired" | "missing" | "unknown"
  at?: <ISO date>                           when it was last done
  expires?: <ISO date>                      until when its session is kept, when its proof can tell
  readAt?: <ISO date>                       when its proof was last read
  renew?: { use, args }                     the sign-in's own action: a page plays it alone, with its plan card
}
```

| Field | Rule |
|---|---|
| `accounts` | optional: an account of a provider only (RFC 0039 §1, [`core/system/accounts.ts`](/reference/advanced/core-api/system-accounts)), 0 to 8 (empty: the runtime keeps this AI's logins and holds none, so the account is not connected and an account is added with `account.add`; absent: the runtime keeps no login of it): the runtime's answer to `accounts` ([alta-runtime-0.1](alta-runtime-0.1) §3.4) in the owner's order (the machine's accounts file `~/.config/alta/accounts.json`, `alta.accounts/0.1`, `{ schema, providers: { <provider>: { order: [ids] } } }`), then the logins it does not name; `signed-out`, `limited` while the runtime will not use it, the first of the others `in-use`, the rest `ready`. The runtime switches to the next at the limit and comes back to the first as soon as its limit resets. Rule `system.connection` |
| `signins` | 1 to 16 entries (`MAX_SIGNINS`), only on a connected row, an account or a part of the machine; the same `id` and `renew` once |
| `id` | `signin-<id>` (`SIGNIN_STEP`): `signin-need-<need>` for a provider's, `signin-<id>` for a chart's own `signins`, `signin-need-<need>-site-<n>` for a site |
| `title` | the provider's name; a chart's sign-in, its connection's title, with the services a `connector.connect` adds ("Google: Search Console and Analytics"); a site, its host |
| `state` | from its proof's reading: passing is `ok`, `expiring` when its session ends within 7 days (`EXPIRING_DAYS`), `expired` once ended; failing is `expired` once it was done, else `missing`; with no reading, the session's end or `unknown` once done |
| `renew` | the executor (`use`: `signin.cli`, `signin.refresh`, `connector.connect`, `browser.signin`, `SIGNIN_USES`) and its `args`, as the install's step runs it; absent on a channel's sign-ins (its own page signs it in). No chart and no step: the same plan card, the owner agrees, the run, its proof |

Which sign-ins a row lists:

- **An account**: the sign-ins of its table row, once for the machine, connected or not (their readings are the
  machine's, `provider/<id>#<step>`).
- **A channel**: the sign-ins of its table row, through the first instance (by id) bound to it (no DM pairing for a
  channel that goes to a group of the space). A channel whose first sign-in was read and never done (`missing`, with a
  `readAt`) is not in place yet: its row's `health` is `missing` and its `reason` `SigninMissing`, whatever the proofs
  of the instances bound to it last said.
- **A connector chart**: its own `signins`, then those of the other installed charts that `connector.connect` it, each
  once (a chart in two spaces asks the same service once).
- **A space's sites**: one per site that its instances' browser needs ask, when the need is bound to the agent's own
  browser (`agent-chrome`); the space's record (`sites`, [alta-spaces-0.1](alta-spaces-0.1) §3) says when each was
  done and until when.

The server reads each sign-in's proof (a read-only check, [runs-routes-checks](runs-routes-checks)), every account's
whether a chart uses it or not, at most once every 30 minutes, the same check of a space once for every instance, and keeps the readings in
`~/.local/state/alta/signins.json` (mode 600). An unverifiable reading keeps what was known. Once a run that signs in, connects something or changes the
runtime (`runtime.link`, `runtime.update`, …) ended well, the owner's or a repair of the guard, every
reading made before it is read again at the next document, whatever its age; while it cannot be read, at each document. A sign-in run that ended
well (`signin.cli`, `llm.signin`, `connector.connect`) is noted there too: the next reading of that account that passes
dates from it (`at`), so a renewal shows its own date even when the account was already signed in. `POST
/api/system/signins/check` reads them all again and writes the document; the button that checks the sign-ins has each
account asked to its provider first (`ask: true`), since a tool still says "signed in" for a token its provider revoked.

A todo about a connection says which (`connection`, section 6). Every problem is `system.connection`; a value outside
a closed list is `system.status`, an unknown key `system.key`.

## 3c. Setup

```
setup: { done: boolean, at?: ISO date, steps: number, left: number, behind?: true }
```

| Field | Rule |
|---|---|
| `steps` | the parts of the system chart's install: its own `parts` whose `when` holds against its release's values (before it is installed, against the defaults of the catalog's system chart) |
| `left` | those whose condition in the release record ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §14, `part-<id>`) is not `Ready`; all of them with no release; never more than `steps` |
| `done` | true once every part was `Ready` at once and the setup screen waits for no other line of its install (the automations, the voice; [alta-onboarding-0.3](/world/reference/specs/alta-onboarding-0.3), `background`), and true from then on, whatever drifts later |
| `at` | when it was first done; required when `done`, absent otherwise |
| `behind` | true while an install line nothing waits for still goes on ([alta-onboarding-0.3](/world/reference/specs/alta-onboarding-0.3), `background`): the menu says how far it is |

The server keeps the moment in its own state, `~/.local/state/alta/setup.json` (`{ doneAt }`, mode 600), written once,
the first time it writes a document whose setup is done, and never rewritten (`setupState`, `readSetupDone`). A menu
hides the first setup when `setup.done` is true, without computing anything. Every problem is `system.setup`.

## 3d. Defaults

Proposal: RFC 0031 §6, RFC 0040 §2. Code: [`core/system/defaults.ts`](/reference/advanced/core-api/system-defaults) (`defaultRows`, `machineDefault`, `bindingChoices`,
`defaultsProblems`).

Which provider each kind of account, and the channel, goes to by default on this machine, which instances follow that default and which
keep their own, and why: what a settings page shows as "which does what" and "an agent on its own". The server builds
the rows from the release records, the owner's answers file and the spaces file; a page never computes them.

```
defaults: [ {
  kind: "mind" | "channel" | "browser" | "embeddings" | "rerank" | "database" | "speech" | "transcription"
  provider?: <provider id>                       the machine's default of the kind; absent: none chosen yet
  tier?: "light" | "mid" | "strong" | "strongest" a mind: the tier every need that follows asks for, when they agree
  follow: [ { instance, need, provider, tier? } ]   the needs that follow the default
  own: [ { instance, need, provider, tier?, why } ] the needs that keep their own provider
} ]
```

| Field | Required | Rule |
|---|---|---|
| `kind` | yes | a need kind whose connections are accounts, or `channel` (`DEFAULT_KINDS`, RFC 0040 §2: the channels connected add up, and the default channel is where an agent writes when nobody wrote to it first); each kind once, in the order of the need kinds |
| `provider` | no | a provider of the kind: the owner's answer ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §4a, the answers file), else the binding of the kind the `default` space keeps ([alta-spaces-0.1](alta-spaces-0.1)); for `channel` that binding first, then the answer (the answers file has no word for WhatsApp, Slack nor Discord); else what is bound already: the one provider the system chart's needs of the kind are bound to, else the one provider every need of the kind of the machine scope and `default` is bound to |
| `tier` | no | a mind only: the tier of `MIND_TIERS` every need of `follow` asks for, when there is one |
| `follow` | yes | each need bound to a provider that neither keeps its own nor pins it; bound to `provider` when there is one |
| `own` | yes | each need bound to a provider that keeps its own, with `why` (below) |
| `instance` | yes | `<space or machine>/<chart>[@<project>]`, a release of the document |
| `need` | yes | the need's id in its chart; an instance and a need listed once in a row |
| `provider` (of a need) | yes | the provider its release is bound to, of the row's kind |
| `tier` (of a need) | no | a mind that asks for a tier (no pinned `model`): the tier it asks for, `mid` when it says none |
| `why` | `own` only | `pinned` its chart allows one provider of the whole table or pins a `model`; `ask` its chart says `reuse: "ask"`; `space` its space (other than the machine) has its own default of the kind, or `default` has another than the machine's; `picked` it is bound to another provider than the default |

A row is listed when the kind has a default or a need bound to one of its providers. A kind whose providers work beside
another kind's (the ranking, beside the embeddings: [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §4a) has a row only when the
default of that other kind leaves a choice. A need bound to `none` (an
optional need left out) is in neither list.

A change of a default is planned and agreed to by the owner, never computed by a page
([runs-routes-checks](runs-routes-checks), `POST /api/system/binding/plan`, `POST /api/system/binding`; the CLI
`alta system bind <kind> <provider>`): the owner's answer is written when the engine has a word for the provider (and
the `default` space's binding of the kind, when it keeps one; for `channel`, always), then every instance of `follow` gets a new revision bound to the new provider, through the same
plan as a change of one chart's need ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §14). The defaults that work beside the one changed
follow it in the same plan, which says so. Each step of a plan says what it
runs (`run: { do, args }`): a page plays them once the owner agreed, a sign-in first, so that the change is in effect at
once. A key kept from before is not asked again. The instances of `own` keep theirs.

Every problem is `system.defaults`; a value outside a closed list (`kind`, `tier`, `why`) is `system.status`, an
unknown key `system.key`.

## 3e. Phones

Proposal: RFC 0036 (`rfcs/0036-phones.md`). Code: [`core/phones/phone.ts`](/reference/advanced/core-api/phones-phone) (`phoneRows`, `phonesProblems`),
[`server/system/document.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/system/document.mjs) (`observePhones`).

The devices paired to the machine's runtime whose screen an agent of a step may drive (alta-flow-0.1 §4.1), for a
settings page that lists them. The server reads them through the adapter's verb `phones`
([alta-runtime-0.1](alta-runtime-0.1) §3.3, read only) at each round; a page never asks the runtime.

```
phones: [ { id, name, model?, connected: boolean, accessibility: boolean, files?: true, lastSeen?: ISO date } ]
```

| Field | Rule |
|---|---|
| `id` | the runtime's id of the device, 128 characters at most, each once |
| `name` | its name, as the owner gave it on the device or the runtime, 64 characters at most |
| `model` | its model, as the device says it |
| `connected` | reachable now |
| `accessibility` | it can be seen and acted on: the owner turned its screen control on (OpenClaw: the Android app's Accessibility Control) |
| `files` | the owner linked it to adb on this machine (the executor `phone.link`): a step may put files in its gallery (alta-flow-0.1 §4.1 `phone.files`, RFC 0036 §7). Its serial, which may be an address of the local network, is never here |
| `lastSeen` | when it was last connected or seen |

Absent when the runtime has no verb `phones`, fails, or cannot tell; `[]` when it answers none. Never an address, an
account or what the screen shows. Every problem is `system.phone`, an unknown key `system.key`.

## 3f. The owner's voice

Proposal: RFC 0082 (`rfcs/0082-the-voice-of-the-owner.md`). Code: [`core/system/owner-voice.ts`](/reference/advanced/core-api/system-owner-voice) (`ownerVoiceRow`,
`ownerVoiceProblems`), [`server/exec/owner-voice.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/owner-voice.mjs) (`ownerVoiceState`).

How far the machine knows the owner's voice, for the page where the owner records it (the executors
`owner-voice.learn` and `owner-voice.forget`, [runs-routes-checks](runs-routes-checks), "Recordings and voices").

```
ownerVoice: { state: "absent" | "none" | "learning" | "ready", takes, seconds, recordings, at?: ISO date }
```

| Field | Rule |
|---|---|
| `state` | `absent`: the module `owner-voice` is not installed; `none`: nothing learnt; `learning`: too little speech, or too few takes, to recognise the voice; `ready` |
| `takes` | the takes of the microphone that were kept |
| `seconds` | the seconds of speech the voiceprint is made from |
| `recordings` | the recordings of a connected account it was learnt from |
| `at` | when something was last learnt; given with `learning` and `ready` only |

Counts only: never the voiceprint, a recording or its name. Every problem is `system.owner-voice`, an unknown key
`system.key`.

## 4. Objects

| Field | Required | Rule |
|---|---|---|
| `kind` | yes | `agent`, `skill`, `automation`, `connection` (one per need of the chart, and one per sign-in of its own) or `proof` |
| `id` | yes | `<target>/<space or machine>/<chart>/<kind>/<local id>` (section 5) |
| `title` | yes | what it is, in words: `{ "en": …, "fr": … }`, both written; like a chart's texts, it addresses nobody: no tu or vous, no you or your ([alta-chart-extensions-0.2](alta-chart-extensions-0.2), "Texts address nobody") |
| `summary` | no | what it does, in one sentence: `{ "en": …, "fr": … }`, both written, addressing nobody; filled for an agent from its chart's `agents[].summary` ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §9), absent when the chart gives none |
| `sync` | see below | `synced`, `out-of-sync` or `unknown` |
| `health` | yes | `healthy`, `progressing`, `degraded`, `missing` or `unknown` |
| `reason` | no | a reason (section 2) |
| `message` | no | one line, 200 characters at most, not blank |
| `since` | yes | when its status last changed, an ISO date and time |
| `wanted`, `seen` | no | the compared field, as the release wants it and as the machine has it: `true`, `false`, or one short word (a letter or digit, then letters, digits, `.`, `_`, `+` or `-`, 64 at most: `on`, `off`, a version) |
| `lastRun` | no | an automation's last run: `{ at: ISO date, ok: true \| false \| "unknown" }` |
| `readAt` | no | when this object was last read, an ISO date and time |
| `repairs` | no | the ids of the chart's repairs that can be tried for it |
| `lastRepair` | no | its last line of the repairs journal: `{ at: ISO date, repair: <repair id>, kind: <repair kind>, result }`, `result` one of `ran`, `failed`, `fixed`, `asked`, `gave-up`, `paused`, `todo`, `told` |

- **Which objects have a sync** (`hasSync`): every kind, except a proof that is not a part's. An `agent`, `skill`,
  `automation`, `connection` and a `part/…` proof must have `sync`; an `alive/…`, `ready/…` or `installed/…` proof must
  not (`system.status`).
- **The state flattened** (`objectState`): an object carries the two states of section 2 in its fields. `sync` and
  `health` are their two statuses; `reason`, `message` and `since` are those of the axis that is not fine, health
  first when both are not. When both are fine, `since` is the later of the two (when the object last changed).
- **The title** (`titles.ts`). An agent: its `name`. An automation: its `title`. A connection: its provider's name.
  A skill: its `title`, else the `name:` its `SKILL.md` writes, else its id. A proof: an alive proof's own `title`,
  else the standard sentence of its check type with the check's fields filled in ("The automation morning-brief ran in
  the last 80 h"; `system.check.<type>[.<variant>]` in `system.json`, one per check type of
  [runs-routes-checks](runs-routes-checks)), else its id. The texts address nobody.
- **What differs.** `wanted` and `seen` hold a compared field only (present or not, `on` or `off`, a version), never a
  value of the release, a file's content, a secret, an account or a model name. On a `synced` object they are equal
  when either is given (`system.diff`).
- **What a summary holds.** An agent's `summary` is its chart's sentence, as written: never the agent's files, its
  prompt or its model.

## 5. Names and ids

**The machine's name** (`target`, `TARGET_ID`): a lower-case letter, then lower-case letters, digits or `-`, 32
characters at most (the grammar of a target, [alta-runtime-0.1](alta-runtime-0.1) §3.1). Never a serial number or
a user name. It is `target = "…"` in `~/.config/alta/system.toml`: the server writes it on first start when absent
(`m-` and six random lower-case letters or digits; again at a guard round if it went missing), never in `--demo`; the
owner may rename it, and a value that is there, valid or not, is never rewritten.

**An object id** (`objectId`, `parseObjectId`) is `<target>/<space or machine>/<chart>/<kind>/<local id>`: unique per
machine, scope, chart and object, so two documents can be put side by side with no clash. The second segment is the
release's `space`: a space id, or `machine` for a chart of the machine scope. An object of a project instance names its
project in the chart's segment: `<target>/<space>/<chart>@<project>/<kind>/<local id>`
(`mac-mini/atelier-nord/alta-architecture@site/proof/part/kit`); never in the machine scope.

| Kind | Local id | Example |
|---|---|---|
| `agent` | the agent's id | `mac-mini/machine/morning-brief/agent/brief`, `mac-mini/atelier-nord/social-posts/agent/writer` |
| `automation` | the automation's key | `mac-mini/machine/morning-brief/automation/morning-brief` |
| `skill` | the skill's id | `mac-mini/machine/notes/skill/summarize` |
| `connection` | the need's id; for a sign-in of the chart's own `signins`, `signin-<id>` (RFC 0070) | `mac-mini/machine/morning-brief/connection/channel`, `mac-mini/machine/google/connection/signin-google` |
| `proof` | `<role>/<id>` (`proofLocalId`): `alive/<proof id>`, `ready/<n>`, `installed/<n>` (n from 1, in the chart's order) or `part/<part id>`, a part read by its `check` mode | `mac-mini/machine/morning-brief/proof/alive/ran`, `…/proof/ready/1`, `…/proof/part/schedule` |

A segment of a local id is a letter or digit, then letters, digits, `.`, `_`, `:` or `-`, 64 characters at most; `n`
is 1 to 9999. An object's id must follow this grammar, start with its release's `target`, `space` and `chart`, name the
object's own `kind`, and appear once in the document (`system.id`).

## 6. `todo`

```
todo: [ { chart, space, project?, step, title: Text, why: Reason, message?: string, needs: "person" | "money" | "data", objects?: [ <object id> ],
          connection?: <connection id> } ]
```

A todo is a step of the chart's install plan to do again (`installPlan`, [alta-chart-extensions-0.2](alta-chart-extensions-0.2)
§15): the same plan card, the same inputs, the same proof. Nothing new can be run through a todo.

| Field | Rule |
|---|---|
| `chart` | the chart's id |
| `space` | the release's `space`: a space id, or `machine` |
| `project` | the release's `project`, for a project instance; absent otherwise |
| `step` | a step id of the chart's install plan (`TODO_STEP`, `isTodoStep`): `need-<id>`, `value-<id>`, `part-<id>` (with `part-bind-need-<id>` and `part-main`), `signin-<sign-in id>` (such as `signin-need-telegram`), `ready-<n>`, or `project` (a project instance's folder) |
| `title` | what to do, in words, in English and French; it addresses nobody ("Relier la tablette", not "Relier ta tablette") |
| `why` | a reason (section 2) |
| `message` | optional: the last run of this step failed (its condition is `Failed`), and this is what the program said, the condition's `detail`: one line, 200 characters at most, never a secret. A page shows it under the words of `why`, as the program's own |
| `needs` | why it is not done by itself: a `person` must act, it costs `money`, or it touches `data` |
| `connection` | optional: the connection the todo is about (section 3b), an id of `connections`: every todo of a connector chart; a sign-in step of a provider of the table (`signin-need-telegram`); a `need-<id>` or `part-bind-need-<id>` step whose need is bound to a provider (`todoConnection`). A settings page shows the todo beside its connection (`system.connection` when it is no id of `connections`) |
| `objects` | optional: what the todo is about, the ids of its release's objects that make it one (missing, changed or failing), in the order of the causes, 1 to 64 (`TODO_OBJECTS_MAX`); absent when no object does (a value with no answer, an unfinished step). A page shows what is missing by these objects' titles, never by computing it (`system.id` when one is not an object of the todo's release, or is listed twice) |

Where a todo comes from (`releaseTodos`, [`core/system/todo.ts`](/reference/advanced/core-api/system-todo)), in this order; the first cause of a step gives its
`why` and `needs`:

| Cause | `step` | `why` | `needs` |
|---|---|---|---|
| the guard stopped: an `alive` proof is `degraded` with `RepairGaveUp`, `RepairFlapping` or `RepairsPaused` | the proof's `part-<part id>`; for a need's provider proof (`need-<provider>`), the provider's first sign-in step (`signin-need-telegram`), or the need's step when the provider has no sign-in | the stop's reason | `person` |
| the guard asks for a repair (under `auto` one that is not `safe`, under `ask` one not granted, the machine switch off, the daily cap, no repair declared) | the same step | `SigninMissing` for a sign-in step, else the object's reason | the class of the first repair of the proof that is not `safe`, else `person` |
| an object is `out-of-sync` with `ObjectModified`, `PartDrift` or `ObjectMissing` | `part-<id>` of the part that creates it (a part's own `proof part/<id>`, the agent of `agent.create` and the skills its entry lists, the main agent of `agent.render-main`, the automation of `automation.enable`, the skill of `skill.install`, the skills of a `workflow.install` part that no agent lists, the connection of a `runtime.bind` part) | the object's reason | `money` to re-create an automation with `spends: "model"`, else `person`. A missing object the guard puts back by itself (alta-chart §13, "The sync repair": `safe`, not tried yet in 24 h, policy `auto`, switch on, not paused) has no todo |
| a connection has no provider | `need-<need id>` | `NeedUnmet` | `person` |
| a sign-in of the chart's own is not done (its `connection` is `missing` with `SigninMissing`) | that `signin-<id>` | `SigninMissing` | `person` |
| the install is not finished: a part's condition in the release record (alta-chart §14, `part-<id>`, written by the run engine) is `NeedsInput`, `Blocked` (not `Busy`), `Planned`, `Failed` or `Drifted` | that `part-<id>` | the condition's reason, else `PartFirst` | as above for a part |
| a required value has no answer and no default | `value-<id>` | `ValueMissing` | `person` |

- A step the chart's install plan does not have is never a todo. An `alive` proof that names no `part` and is not a
  need's proof has no step: no todo; the object is shown `degraded` with its reason.
- While the guard runs a repair or waits for one (grace, settle, backoff), there is no todo for its proof.
- One todo per space, chart and step: two objects of one part make one todo (`system.todo-step`).
- A todo closes by itself when its cause is gone; it is never ticked by hand.

## 7. `outside`

What the runtime's `observe` returned with no chart's owner label: an agent made by hand in the runtime, for
example (`outsideObjects`, [`core/system/sync.ts`](/reference/advanced/core-api/system-sync)). It has no state; reconciliation never repairs nor deletes it.
Only what is present is listed, once per kind and name (a skill in two of Hermes' profiles is one line), agents then
skills then automations, by name; an entry a release claims by its name (section 2) is not. The list is left out when
it is empty.

| Field | Rule |
|---|---|
| `kind` | `agent`, `skill` or `automation` |
| `id` | the runtime's id of it, 128 characters at most, not blank |
| `name` | optional: its name, 128 characters at most, not blank |

## 8. What the document holds, and never holds

Chart ids, object ids and titles, statuses, an automation's last run, the machine's name, the names of what runs
outside any chart, and the machine's connections by provider, chart and instance ids. Never a value of a release, a
file's content, a secret, an account, an e-mail, a model name, a group's or a site's address (a space's sites are
counted, never named).

## 9. Validator

`systemProblems(doc)` returns the problems, `{ rule, field, msg }`, empty when the document is valid; `checkSystem(doc)`
returns them as lines `<field>: <msg> (<rule>)`, as `checkGrants` does for a grants file. `alta lint` detects a
document by its `format` and checks it with the same function.

### Rules

| Id | Says |
|---|---|
| `system.format` | a field of the wrong shape: the document is not an object, `format`, a date, a list, a chart id, a version, a revision (an integer from 1), `observedRevision` equal to `revision`, `pinned` other than `true`, a title or a summary that is not English and French, a `message` (one line, 200 characters at most), `wanted` or `seen`, `lastRun`, `repairs`, `lastRepair` (its shape, its repair id), an `outside` entry's `id` or `name` |
| `system.key` | a key the document, a release, an object, `lastRun`, `lastRepair`, an `outside` entry, a todo or a text does not have |
| `system.status` | a value outside its closed list: `repair`, a `sync` or `health`, a `reason` or a todo's `why`, an object's `kind`, `lastRun.ok`, `lastRepair.kind` or `result`, an `outside` kind, a todo's `needs`; a `sync` missing on an object that has one, or given on a proof that has none; a release's `sync` or `health` that is not its roll-up |
| `system.id` | the document's or a release's `target` that is not a machine's name; an object id that does not follow the grammar, does not start with its release's target, space and chart, names another kind, or appears twice; one chart listed twice in one space (or in the machine scope) on one target; a todo's `objects` entry that is not an object of its release, or is listed twice |
| `system.space` | the document's `spaces`: their shape, a space listed twice, `default` missing or not first; a release's or a todo's `space` that is not `machine` nor a listed space; a holder or a missing role that names no release of that space, one agent holding two roles, a missing role that is held; a space's `sync` or `health` that is not the roll-up of its releases |
| `system.project` | a space's `projects`: their shape, a key other than `id`, `title`, `sync`, `health` (a `path` above all), an id twice, a title, a status, axes that are not the roll-up of its instances; a release's or a todo's `project` that is no project of its space; an object id whose project is not its release's |
| `system.todo-step` | a `step` that is not a generated step id, or one space, chart and step listed twice |
| `system.diff` | a `synced` object whose `wanted` and `seen` differ |
| `system.connection` | the document's `connections` (section 3b): an id that does not follow the grammar or is listed twice, a `provider`, `chart` or `space` the id does not name, a provider's kind or `can` that is not its row's, a direction its kind does not have or listed twice, `uses` outside `can`, `health`, `reason`, `from`, `uses` or `usedBy` on a row that is not connected, `from` missing on one that is, an instance that is no release of the document, a `detail` too long or that looks like an address or a token; a todo's `connection` that is no id of `connections` |
| `system.phone` | the document's `phones` (section 3e): not a list, an id missing or listed twice, a name or a model too long, `connected` or `accessibility` not a boolean, `files` other than true, `lastSeen` not a date |
| `system.owner-voice` | the document's `ownerVoice` (section 3f): a `state` outside its list, a count that is not a number from 0, `at` missing once something was learnt, or given before |
| `system.setup` | the document's `setup` (section 3c): `done` not a boolean, `steps` or `left` not a whole number, `left` above `steps`, `at` missing when done or given when not |
| `system.defaults` | the document's `defaults` (section 3d): not a list, a row that is not an object, a kind listed twice, a `provider` that is not of the row's kind, a `tier` on a kind other than a mind, `follow` or `own` not a list, an `instance` that does not follow the grammar or is no release of the document, a `need` that is not a need id, an instance and a need listed twice in a row, a need bound to a provider of another kind, a need of `follow` bound to another provider than the row's |

Each rule has its fix and its section on the errors page of the docs (`packages/sdk/src/rules.ts`).

## 10. JSON Schema

[`docs/standards/schemas/alta.system.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.system.schema.json), generated from the SDK (`alta schemas`), checks
the shape of one document: the closed lists, the grammars, the required fields, and which objects have a sync. What
needs more than one field (an id that starts with its release's target and chart, ids and todos listed once, a
release's axes as the roll-up of its objects, `wanted` equal to `seen` on a synced object) is checked by
`checkSystem` only: `alta lint` is the reference.
