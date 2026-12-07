# RFC 0004: Reconciliation: two axes, one document per machine, automatic repair

| | |
|---|---|
| State | accepted (decided by the owner on 2026-12-07) |
| Format | `alta.system/1` (new), `alta.chart/0.1` (§9, §11 to §14), `alta.runtime/0.1` (a verb, a label), the route `GET /api/system`, the removal of `alta.map/1` (all unreleased: changed in place) |
| Issue | none (asked by the owner on 2026-12-07, after a comparison of RFC 0003 with Kubernetes and Argo CD) |
| Authors | the maintainers |

## Decided and proposed

The owner decided the points D1 to D12 below on 2026-12-07 (times in UTC, his words quoted). **Everything else in
this RFC is a proposal of its authors**: the exact field names, lists and numbers. Each section title says which
it is. The points the review of the draft settled are marked **authors' choices (reviewed)**: they are not the
owner's decisions, and are listed at the end of "Open questions".

| | What | Status |
|---|---|---|
| D1 | The state of an installed chart has **two axes**, as in Argo CD: **sync** (the machine matches the chart and its values, or not, and what differs) and **health** (its proofs pass: healthy, progressing, degraded, missing). « Les 2 axes au lieu d'un avec Argo CD, c'est super intéressant […] je veux qu'on reprenne effectivement ce type-là » (13:18 UTC) | **Decided** |
| D2 | **Automatic repair** is part of the product, and **what happened is always told**. « La boucle de réparation automatique, elle est importante » ; « les gens veulent que ça marche et OK, on doit leur dire ce qui s'est passé » (13:18 UTC) | **Decided** |
| D3 | **One document per machine** is enough: no API per kind of object with its own database. Several machines will be needed later. « OK, si tu penses qu'un document suffit, ça va, mais à un moment, on va avoir besoin d'avoir du multi-machine » (13:18 UTC) | **Decided** |
| D4 | **The repair policy is `auto` or `ask`, and `auto` is the default**, as Argo CD's self-heal. « La réparation automatique avec auto ask, en auto comme argocd, c'est parfait » (13:20 UTC) | **Decided** |
| D5 | **The single state document is in the standard**, read by World and the Company app (`alta.system/1`, `GET /api/system`). « Je valide tout ça » (13:27 UTC, on the questions put to him) | **Decided** |
| D6 | **All of it before the release**: the five lots of "Implementation", the verb `observe` and the owner label included. « Je valide tout ça » (13:27 UTC) | **Decided** |
| D7 | **The default is `auto` everywhere**, in World as in the Company app. « Je valide tout ça » (13:27 UTC) | **Decided** |
| D8 | **The World map in its present form (`alta.map/1`) is removed and rebuilt on the document**, after the onboarding work under way is out. « Je valide tout ça » (13:27 UTC) | **Decided** |
| D9 | **What runs outside any chart** is shown in the Company app's System view and not in World; it is never repaired nor deleted. « Ok je valide, oui dans Company non dans World » (13:28 UTC) | **Decided** |
| D10 | **At the end, the specifications are published to `agent-charts`, and the docs and the command line are updated.** « yes a la fin tu publie dans agent-charts, tu met a jour la doc, le cli etc » (13:28 UTC). That each lot updates the docs and the command line as it goes is the authors' reading | **Decided** |
| D11 | **The installer turns automatic repair on.** It writes `allow_repair = true` on the owner's machine and in a hosted world; this replaces the rule of 5 December ("every box is unticked") for the `safe` class. « je valide » (13:40 UTC, answering this choice put to him) | **Decided** |
| D12 | **How the owner is told.** Every repair is visible at once in the game and the Company app; on the external channel, an immediate message only when a person must act or the guard gives up or pauses, and one daily summary of the repairs that succeeded. « je valide » (13:40 UTC, answering this choice put to him) | **Decided** |
| P | The exact fields of the document, of `observe` and of the label; how each axis is computed; where the policy is written; a part's `ask`; the safety classes; the stop after N failures; `todo`; readable titles; the multi-machine reserves; the rules; the split into pull requests | **Proposed** |

## Problem

Three things already exist, and they do not meet.

1. **The guard loop** (`server/charts/guard.mjs`, alta-chart §12 and §13) reads the `alive` proofs of every installed
   chart, decides with `decideRepair` and runs a repair. But every repair needs a box the owner ticked one by one
   and a machine switch nobody turns on (`--allow-repair`): by default it repairs nothing. When it gives up, only
   its ledger knows ("the release's condition is not written yet", §13), and no interface reads its state file.
2. **The release record** (alta-chart §14, RFC 0003) says what the owner agreed to: the chart, its values, its
   bindings, its revision. Nothing compares it with what the runtime really holds. An agent removed in the runtime,
   an automation switched off there: no screen shows it. The runtime interface has twelve verbs and none says what
   runs. The only comparison is the engine's own (`alta-step <part> check` answers `drift`), for its own parts.
3. **The system map** (`alta.map/1`, written by the engine's `alta-map`, read by the server for the World map) is a
   second description of the machine, built from other sources, with its own states (`running`, `degraded`,
   `incomplete`, …). It is outside the standard, knows nothing of releases, and repair quests are opened from it
   (`core/quests/sources/repair.ts`), not from the guard.

So one question, "is what I installed still there and does it work?", has three partial answers in three shapes,
and one state (`Drifted`) mixes two facts: *it is not what I asked for* and *it does not work*. A person sees an
amber dot and cannot tell which, nor whether Alta is already fixing it. The Company app would have to compute a
fourth answer.

## Proposal

### 1. In one paragraph (D1 to D10 decided; the details proposed)

Each round, the guard loop reads two things for every installed chart: whether its proofs pass (as today) and what
the runtime holds (a new read verb, `observe`). The proofs give **health**. Comparing what the runtime holds with
the release record gives **sync**. Both are written, per object, into **one document for the machine**
(`alta.system/1`, served by `GET /api/system`), which the game, the Company app and the command line read: an
interface never computes a state, it shows the document's. Under the policy `auto` (the default) the guard repairs
by itself what can be redone without a person, then says what it did. What needs a person, costs money or removes
data is never done by itself: it becomes a **`todo`**, a step of the chart's own install quest to do again. There
is still one loop, one decision function (`decideRepair`) and one journal: this RFC extends them.

### 2. The two axes (the axes and the four health values: decided, D1; the rest proposed)

**One state shape**, for the game, the Company app and the command line:

```
State { type: "sync" | "health", status, reason?: Reason, message?: string, since: ISO date }
```

`reason` is one word of the closed list of alta-chart §14 (with English and French words in `content/copy`);
`message` is one short plain sentence with no secret, account or model name; `since` is when `status` last changed
(not when it was last read). The Company app can write "broken for 2 h, token refused" without deducing anything.

| Axis | Question | Status (closed) | Meaning |
|---|---|---|---|
| `sync` | does what is seen match what is wanted? | `synced` | what the runtime holds is what the release record asks for |
| | | `out-of-sync` | it differs: the object says what was wanted and what was seen |
| | | `unknown` | it could not be read (the runtime answers `"unknown"`, or is down) |
| `health` | does it work? | `healthy` | its proofs pass |
| | | `progressing` | an install, an upgrade, a job or a repair runs, or a proof waits for its settle time |
| | | `degraded` | a proof fails (after its `grace`), or the last apply failed |
| | | `missing` | the object the release asks for is not there |
| | | `unknown` (not in D1; authors' choice, reviewed) | a proof answered `unverifiable`, or was never read |

The two axes are independent: an automation can be installed as asked and broken (`synced`, `degraded`); an agent
whose permissions were changed by hand is `out-of-sync` and `healthy`; an agent removed in the runtime is
`out-of-sync` and `missing`. The two are not repaired the same way.

**Health: the proofs.** Unchanged readings (alta-chart §12): the `alive` proofs on their period, the `ready` and
`installed` proofs after an apply. Each proof is one object of kind `proof`. An agent, a skill, an automation and a
connection take their health from the proofs that name them (`agent { id }`, `automation { key }`, `skill`,
`need { id }`); `missing` when sync says the object is not there; else `unknown` until observed. A connection's state comes from
the `alive` proof of its need's provider, already in place: it needs no new verb.

**Sync: the release record against the runtime.**

- *Wanted* is what the release record says at its current revision: the kept copy of the chart (alta-chart §14), its
  values and its bindings, resolved exactly as for an install (`RenderInput`, alta-runtime §3). Nothing is computed
  from a file of the runtime.
- *Seen* is the answer of `observe` (section 3), and for a part the answer of its `check` mode.
- The comparison is per object, on a closed list of fields:

| Kind | Wanted (from the release) | Seen | Compared |
|---|---|---|---|
| `agent` | each agent of the chart whose `when` holds, and the main agent of a `system` chart | `observe.agents` | it is present; its owner label names this chart and revision |
| `skill` | each skill of the chart | `observe.skills` | it is present; its version, when the chart pins one |
| `automation` | each automation of the chart whose `when` holds | `observe.automations` | it is present; `on` or `off` (on only when a part ran `automation.enable`) |
| `connection` | each need of the chart | the release's `bindings` | the need has a binding: `synced` |
| `proof` | each part of the chart (`part/<id>`) | the part's `check` (for an engine part: `alta-step <part> check`) | status `drift` is `out-of-sync`; an `alive` or `ready` proof has no `sync` |

- What differs is said with one reason and the two sides:

| Reason (new) | When | Health |
|---|---|---|
| `ObjectMissing` | wanted, not seen | `missing` |
| `ObjectModified` | seen, with a compared field that differs | from its proofs |
| `ObjectExtra` | seen with this chart's owner label, wanted by no revision in place | from its proofs |
| `PartDrift` | a part's `check` answers `drift` | from its proofs |
| `NotObserved` | the runtime answered `"unknown"` for it: `unknown`, never `synced` | from its proofs |

- Not compared in this RFC: an agent's files, tools and model (Known limits). The refusal `FilesEdited` of an
  upgrade (alta-chart §14) and the proof `model { mind }` cover them today.

**From the conditions of alta-chart §14.** The ten condition states stay what a part, a sign-in and a run use while
an install goes on. The axes are derived by one table (`core/system/document.ts`):

| Condition | Health |
|---|---|
| `Ready` | `healthy` |
| `Planned`, `Running`, `Repairing`, `NeedsInput`, `Blocked` (install not finished) | `progressing` |
| `Drifted`, `Failed` | `degraded` |
| `Unknown`, `Unsupported` | `unknown` |

`Drifted` keeps its meaning (a proof fails after having passed) and is no longer used for a difference: a
difference is `out-of-sync`.

**The release's axes** are the worst of its objects': sync in the order `out-of-sync`, `unknown`, `synced`; health
in the order `degraded`, `missing`, `progressing`, `unknown`, `healthy`.

### 3. The verb `observe` and the owner label (the verb and the label: decided, D6; their exact shape: proposed)

A thirteenth verb of the runtime interface (alta-runtime §3), read only:

```
observe {} → {
  agents:      "unknown" | [ { agent, owner?: Owner, present: boolean } ]
  automations: "unknown" | [ { key, agent?, owner?: Owner, state: "on" | "off" | "unknown",
                               lastRun?: { at: ISO date, ok: boolean | "unknown" }, next?: ISO date } ]
  skills:      "unknown" | [ { id, agent?, owner?: Owner, present: boolean, version?: string } ]
}
Owner { chart: "<chart id>", revision: number }
```

- **A closed answer.** These keys and no other. A runtime that cannot tell answers `"unknown"`, for a list or for a
  field; it invents nothing. The object is then `sync: unknown` (`NotObserved`), never `synced`. The conformance
  suite checks it on OpenClaw and Hermes.
- **The runtime returns all it has.** It lists every agent, automation and skill, from a chart or not. It does not
  know charts' contents and never reads a release record: the server does the comparison.
- **An owner label.** Each agent, automation or skill a chart created carries the chart's id and the release
  revision it was last written for. The adapter writes it when it creates or changes the object (`agent.render`, an
  automation of `RenderInput`, `automation.set`, a skill install) and returns it in `observe`. Where it is kept is
  the adapter's matter: a field of the runtime when it has one, else the adapter's own map (the OpenClaw adapter
  already keeps a map from `(chart, key)` to the runtime's job). A chart cannot write a label. What has no label is
  **outside any chart**: an agent made by hand in the runtime, for example. Reconciliation never touches it.
- **It costs nothing**, like an `alive` proof: local state or the runtime's own status command, no model call, no
  network beyond `127.0.0.1`.
- **No secret, no account, no model name, no file content** (the rule of every verb, alta-runtime §3.1). The
  sketch shown to the owner had `model?` on an agent: it is left out for that rule.
- It is called through the dispatcher with its target in `ctx.target` and answers for that target only.
- The check `automation { key, ranWithinHours }` reads `lastRun.at` from it (today it reads the system map).
- The label's `revision` gives the release's **observed revision** (section 4).

### 4. The document `alta.system/1` and `GET /api/system` (the document, in the standard, and its route: decided, D3 and D5; its fields: proposed)

The chart and the release say what is wanted. The document says what is seen.

```
{
  format: "alta.system/1"
  at: ISO date                          when it was computed
  target: string                        the machine's name (section 8)
  repair: "auto" | "ask"                the machine's repair policy (section 5)
  releases: [ {
    chart, version, revision            the release record's
    pinned?: true                       the release is pinned (alta-chart §14)
    observedRevision?: number           the revision the runtime's objects carry, when it is not `revision`
    target: string                      the machine this release is on (the document's, today)
    sync, health                        the worst of its objects' (section 2)
    objects: [ {
      kind: "agent" | "skill" | "automation" | "connection" | "proof"
      id: string                        "<target>/<chart>/<kind>/<local id>": unique across machines
      title: Text                       section 7
      sync?: "synced" | "out-of-sync" | "unknown"          absent on an `alive` or `ready` proof
      health: "healthy" | "progressing" | "degraded" | "missing" | "unknown"
      reason?: Reason, message?: string, since: ISO date
      wanted?, seen?                    the compared field, when out-of-sync; an automation's "on" | "off" always
      lastRun?: { at, ok }              an automation's last run
      readAt?: ISO date                 when this object was last read
      repairs?: [ "<repair id>" ]       the chart's repairs that can be tried for it
      lastRepair?: { at, repair, kind, result }            its last journal line (section 5)
    } ]
  } ]
  outside?: [ { kind: "agent" | "skill" | "automation", id, name?: string } ]      objects with no owner label
  todo: [ { chart, step, title: Text, why: Reason, needs: "person" | "money" | "data" } ]      section 6
}
```

- An object carries the one state shape of section 2 flattened: `sync` and `health` are the two `status`; `reason`,
  `message` and `since` are those of the axis that is not fine, health first when both are not.
- `wanted` and `seen` hold a compared field only (present or not, `on` or `off`, a version). Never a value of the
  release, a file's content, a secret, an account or a model name.
- `observedRevision` lower than `revision` means an upgrade or a rollback is under way: the release is
  `progressing`, and its objects are still those of the older revision.
- `outside` lists what `observe` returned with no owner label. It has no state, and it is never repaired nor
  deleted. The Company app's System view shows it as a line "outside any chart"; World does not (D9).
- **How it is made.** One function of the core (`core/system/document.ts`, pure) computes it from three sources:
  the release records (what is installed, with which values), the guard's readings (the proofs, its incidents, its
  journal) and the runtime's answer (`observe`). The guard round writes it to `~/.local/state/alta/system.json`
  (mode 600, atomically, like its state); the server computes it again after an install, an upgrade, a rollback, an
  uninstall and a repair it ran. No database, no history: it is the present. The past is the journal and the
  release history.
- **`GET /api/system`** returns that document, behind the server's token and exact Host and Origin checks, with no
  capability and no parameter. There is no route per kind of object and no write route: what changes the machine
  stays the install, the upgrade and the repairs (alta-chart §13 to §15). The columns "Installed" and "Available"
  of an interface read `releases` and the catalog, which exists.
- It is checked by `checkSystem`, as a grants file is by `checkGrants`; the server never serves a document that
  fails it.
- Until a runtime's adapter has `observe`, its agents, automations and skills are `sync: unknown`, and their health
  comes from the proofs: the document is useful before the verb exists.

Example (shortened):

```json
{ "format": "alta.system/1", "at": "2026-12-07T13:40:00Z", "target": "mac-mini", "repair": "auto", "alert": { "status": "ready", "provider": "telegram" },
  "releases": [ { "chart": "morning-brief", "version": "1.2.0", "revision": 3, "target": "mac-mini",
    "sync": "synced", "health": "degraded",
    "objects": [
      { "kind": "agent", "id": "mac-mini/morning-brief/agent/brief", "title": { "en": "Morning brief", "fr": "Point du matin" },
        "sync": "synced", "health": "healthy", "since": "2026-12-01T08:00:00Z" },
      { "kind": "automation", "id": "mac-mini/morning-brief/automation/daily",
        "title": { "en": "Every morning at 8", "fr": "Chaque matin à 8 h" },
        "sync": "synced", "health": "healthy", "since": "2026-12-01T08:00:00Z", "wanted": "on", "seen": "on",
        "lastRun": { "at": "2026-12-07T07:00:04Z", "ok": true } },
      { "kind": "proof", "id": "mac-mini/morning-brief/proof/alive/channel", "title": { "en": "Telegram answers", "fr": "Telegram répond" },
        "health": "degraded", "reason": "SigninMissing", "message": "token refused", "since": "2026-12-07T11:35:00Z",
        "repairs": [ "reconnect-channel" ] } ] } ],
  "todo": [ { "chart": "morning-brief", "step": "signin-need-telegram", "why": "SigninMissing", "needs": "person",
              "title": { "en": "Reconnect Telegram", "fr": "Rebrancher Telegram" } } ] }
```

### 5. The guard loop, extended (automatic repair, telling, `auto | ask`, `auto` by default everywhere: decided, D2, D4 and D7; the mechanics below: proposed)

**What exists and stays** (alta-chart §13): one process without a model (`node server/server.mjs --guard-once`,
run every 5 minutes by the job `ai.altasystem.guard`; each `alive` proof read every 15 minutes unless it says
`every`); the pure decision `decideRepair` with its table (grace 2; 3 attempts per repair with the delays 0,
1 minute, 5 minutes; daily cap 6; flapping at 3 incidents in 24 h; circuit breaker at 10 runs in 24 h; never while
an apply or a job runs); the closed list of repair kinds; success only by the proof passing again; the state
`~/.local/state/alta/guard/state.json`; the journal `~/.local/share/lifecycle/guardian/actions.jsonl`;
`GET /api/repairs`; the pause.

**What this RFC adds.** No second loop, no second decision function, no second journal.

*a. The policy* (decided: the two values, and `auto` by default everywhere; proposed: where it is written, and a
part's `ask`).

| Policy | What the guard does |
|---|---|
| `auto` (default) | repairs by itself everything that can be redone without a person, then writes it in the journal and shows it: "Gateway stopped, restarted at 14:02" |
| `ask` | opens a step "to repair" and waits for a yes, as today |

- The machine has one policy: `repair = "auto" | "ask"` in `~/.config/alta/system.toml`, `auto` when absent, shown
  as `repair` on the document. `alta repairs policy auto|ask` writes it. The default is the same in World and in
  the Company app (D7).
- A part of a chart may be more careful than the machine, never less (authors' choice, reviewed):
  `parts[].repair?: "ask"`: what that part installed is asked, unless the owner gave a standing grant. There is no `off`: a broken object that is
  never repaired and has no todo would be a silent state; it can be added if an author asks for it. An `alive`
  proof names the part it watches with `proofs.alive[].part?: "<part id>"`; without it the machine's policy applies.
- Under `ask`, a standing grant (alta-chart §13) still lets one repair run without a question, as today:
  `alta repairs grant` and `revoke` stay, as the owner's overrides of `ask` for one repair of one chart. Under
  `auto` a grant adds nothing to the `safe` class and cannot allow another class. `alta repairs list` shows, per
  chart, the policy that applies to each repair and its class; `pause`, `resume` and `log` are unchanged.

*b. Three cases are always a request, even in `auto`:* what needs a person, what costs money, what removes data.
They appear in `todo` with their cause. The classes are closed and in code, on the repair kinds of
`core/charts/repairs.ts`; a chart cannot change one:

| Class | What | Kinds | Runs by itself in `auto` |
|---|---|---|---|
| `safe` | puts back something the chart owns, with nothing typed, nothing paid, nothing removed; doing it twice is doing it once | `service.restart`, `model.pull`, `runtime.recover`; `part.reapply` **only** for an `ObjectMissing` object whose executor is marked `repair: "auto"` and that spends nothing (a skill, an agent, an automation with `spends: "none"`) | yes |
| `person` | a person must type, choose or look: a code, a key, a pairing, or a change the owner may have made on purpose | `signin.again`, `channel.pair`; `signin.refresh` and `channel.reconnect` (until verified on a machine, as today); `part.reapply` for `ObjectModified` and `PartDrift` | never: `todo`, `needs: "person"` |
| `money` | may cost money or model calls | `automation.rerun`, re-creating an automation with `spends: "model"`, anything with `pay` | never: `todo`, `needs: "money"` |
| `data` | removes, archives or writes over the owner's data | writing over agent files the owner edited (`FilesEdited`), removing an `ObjectExtra` object, an uninstall | never: `todo`, `needs: "data"` (an extra object has no todo yet: Known limits) |

The list "what can never run under a grant" of §13 is unchanged and holds under `auto`.

*c. What "allowed to run" means.* In `decideRepair`, a repair runs when **either** the policy is `auto` and its
class is `safe`, **or** the owner gave a standing grant for it (today's rule). The consent step says it in one
block per chart ("Fixed without asking, and reported: …", section "How it is shown"). The machine switch
(`--allow-repair`, `allow_repair = true` in `system.toml`) is written by the installer, on the owner's machine
and in a hosted world alike (D11, decided: the direct consequence of D4 and D7, `auto` everywhere);
`paused` stays the one button that stops every automatic repair at once. This replaces the rule of 5 December
("every box is unticked", "the installer never writes it") for the `safe` class.

*d. The round also reads sync.* After the proofs, the round calls `observe` once per runtime and the parts' `check`
(at most once an hour for a part, and after each apply), compares (section 2) and writes the document.

*e. Stop and alert after N failures* (authors' choice, reviewed: today's numbers are kept). A guard against going
round in circles. The numbers are those of `REPAIR_RULES` today and do not change: **3 attempts** of one repair in one incident, then the next repair of the
proof's list, then give up; 3 incidents of one proof in 24 h; 10 automatic runs on the machine in 24 h. What
changes is what a stop does. Today it writes one journal line. With this RFC it also:

- sets the object to `degraded` with the reason `RepairGaveUp`, `RepairFlapping` or `RepairsPaused` in the document;
- opens a `todo` (section 6);
- tells the owner once (below).

No further automatic attempt is made for that incident, as today.

*f. The guard's state* gains, next to `proofs` and `incidents`: `objects: { "<object id>": { sync, health, reason,
since } }`, so that `since` is the moment a status changed and not the last round.

*g. The journal.* Same file, same line. New optional fields: `object` (the object id), `class`, `policy`, `target`.
New values of `result`: `todo` (a todo was opened, with its `step`), `told` (the owner was told, with `where`). A
sync repair is a line with `kind: "part.reapply"` and its `object`. Still no value, no argument beyond the declared
ones, no output of a program.

*h. How the person is told* (D12, decided). One record, the journal line; the same facts everywhere:

| Where | What | When |
|---|---|---|
| The document (`lastRepair`, `todo`) | the last journal line of each object; the open todos | every round |
| The game, the Company app, `alta status` | read the document: the two states, "Ollama had stopped, restarted at 14:02, works again", the todos as steps; `GET /api/repairs` gives the journal's last lines | when they read |
| The game's inbox (`world`) | one line per repair that ran, per todo that opens, per stop. Written by the guard itself (no model) | as it happens |
| The owner's alert channel (`~/.config/alta/alert.json`: Telegram or ntfy), independent of the runtime; with no alert channel configured, the message exists only in the game, Company and the journal | **at once**: a todo opens (a person must act), the guard gives up, or the circuit breaker pauses. **Once a day**: one summary of the repairs that succeeded | at once, or daily |

Rule: **nothing is repaired silently**, and it holds through display: in the game and in the Company app every
repair is always visible (the document, the journal, the game's inbox). A `ran` or `fixed` line with no `told`
line is shown as new by every reader until it is seen. Only the external channel waits for the daily summary, and
only for what succeeded. The Guardian agent keeps its role (alta-chart §13): it reads the same journal and speaks
about it in its own words; it still cannot grant or run anything.

Why the alert channel and not a chat channel of the runtime: an alert must not depend on what it watches. The guard
works when the Gateway is down, so its message goes by a path that does not pass through the runtime: the engine's
own sender, direct HTTPS to the channel of `alert.json`.

Who writes `alert.json` (lot 2h): the chart `alta-os`, through the needs rule and not a step of its own. It declares
a second need `alert` (a channel with `push`, optional), bound with no question to the owner's Telegram when it is
connected (or connected by the same install), left out when the owner has only the game's inbox; its part `alert`
(`alert.connect`) writes the file from the binding, the token a reference to where Alta keeps it, never the token. An
optional need never asks for a connection of its own, and does not lower the chart's declared locality (`alta-os`
stays `local`; a release bound to Telegram is `local-first`). The chart names no provider: the part runs whenever the
need is bound, and the executor knows the alert forms (a provider without one: `Unsupported`). The document says where
alerts go (`alert: { status: "ready" | "none" | "unusable", provider? }`), so "no alert channel" is said, not guessed.

### 6. `todo`: what is left to do (proposed)

The core already turns a chart into install steps (`chartToQuests`, RFC 0003). `todo` carries those same steps:
the ones left to do, plus what the guard could not repair by itself. World plays them as quests; the Company app
lists them in its column "To do".

```
todo: [ { chart, step, title: Text, why: Reason, needs: "person" | "money" | "data" } ]
```

`step` is a step id of `chartToQuests` (RFC 0003, section 2), so doing a todo is doing that step again: the same
plan card, the same inputs, the same proof. Nothing new can be run through a todo. The ids are those
`core/charts/quests.ts` produces: `need-<need id>`, `value-<value id>`, `part-<part id>`, `part-bind-need-<need
id>`, `part-main`, `ready-<n>`, and `signin-<sign-in id>`, where the sign-in ids of a provider are those of its
row (`signin-need-claude`, `signin-need-codex`, `signin-need-telegram`, `signin-need-telegram-pair`). A sign-in
step is generated only while its provider is not connected: a todo for a failed sign-in renders the quest with
that provider not connected, which is what its failing proof says.

| Cause | `step` | `why` |
|---|---|---|
| an install is not finished: a value or a need has no answer, a part is not applied | that `value-<id>`, `need-<id>`, `signin-…`, `part-<id>` | `ValueMissing`, `NeedUnmet`, `SigninMissing`, `PartFirst` |
| the proof of a need's provider fails (a session expired, a channel lost) | the provider's sign-in step, `signin-need-<provider>[-<suffix>]` (or its site step) | `SigninMissing` |
| an object is `ObjectModified`, or a part answers `drift`: always asked, never put back by itself (authors' choice, reviewed) | `part-<part id>` | `ObjectModified`, `PartDrift` |
| an object is `ObjectMissing` and its class is not `safe`, or the policy is `ask` | `part-<part id>` | `ObjectMissing` |
| a repair gave up, flaps, or repairs are paused | `part-<part id>` of the proof's `part` | `RepairGaveUp`, `RepairFlapping`, `RepairsPaused` |

- One entry per `(chart, step)`: two objects of one part make one todo.
- A todo closes by itself when its cause is gone at the next round. It is never ticked by hand.
- In the game, the todos replace the repair quests opened from the system map
  (`core/quests/sources/repair.ts`, check `entity`): one quest per todo, whose step is the chart's generated step,
  done when the document no longer lists it. The reward rule (once per incident) stays.
- An `alive` proof that names no `part` and is not a need's proof has no step to offer: no todo, the object is
  shown `degraded` with its reason and the Guardian asks, as today (rule `chart.alive-part`).

### 7. Words, not ids (proposed)

Every object of the document has a `title`, so an interface shows words. Three small additions to `alta.chart/0.1`,
none of which makes a chart of today invalid:

| Object | Today | Added | Work for a chart's author |
|---|---|---|---|
| Skill | an id | an optional `title: Text`; without it, the name written in its `SKILL.md` | none in English |
| Proof | an id | a standard sentence per check type ("The automation ran in the last 80 h"), in `content/copy`; on an `alive` proof, an optional `title: Text` replaces it (`installed` and `ready` are bare checks, with no title of their own) | none |
| Agent | a name and a role of the game | an optional `summary: Text` | one sentence |

`alta lint` checks these texts in English and French as it does for a chart's title and summary. How a chart's
texts address the reader is another decision, not part of this RFC.

### 8. Several machines (needed later: decided, D3; the two reserves now and what waits: proposed)

The document is made for one machine and carries its name. The day an owner has several:

- **What is seen does not change.** Each machine produces its document. A service gathers them, hosted or in the
  Company app, with its own database. That is an implementation, not a change of the standard.
- **What is wanted will have to grow.** Installing a chart on several machines and choosing which (placement) does
  not exist. It will be an addition, by another RFC.

Two reserves are set **now**, so that the addition breaks nothing:

- **The machine's name** on the document and on each release: `target`, an id of the grammar of alta-runtime §3.1
  (`^[a-z][a-z0-9-]{0,31}$`), kept in `system.toml` (`target = "…"`). The server writes it on first start when
  absent (`m-` and six random letters or digits), so a hosted world is named too; the owner may rename it. Never a serial number or a user name. The target `local` of
  alta-runtime §3.1 stays the word for "this machine" in a verb's context.
- **Object ids unique per machine, chart and object**: `<target>/<chart>/<kind>/<local id>`. Two documents can be
  put side by side with no clash.

The guard's state, the journal lines and the todos are per target; the rules "on a machine" already are
(alta-runtime §3.1).

**Deferred, additive:** the aggregator; a chart placed on several machines; a need on one machine met by a provider
on another; a repair decided on one machine and run on another; the state of a machine that is off.

### 9. The removal of `alta.map/1` (decided, D8; what each reader becomes: proposed)

`alta.map/1` (`~/.local/share/galaxy/system-map.json`) is produced by the engine and has no page in
`docs/standards/`. It is removed once the onboarding work under way is out, so the two changes do not touch the
same files at the same time. The World map reads the document instead; what belongs to the game (elements, roles)
comes from the universe. Its readers, and what each becomes:

| Reader today | After |
|---|---|
| `server/game.mjs` → `core/worldmodel/normalize.ts` → `WorldState` (`/api/world`, the World map) | `normalize` reads `alta.system/1`: an object is an entity (`agent`, `automation`; a `skill` and a release as `module`; a `connection` as `account` or `interface`); its state comes from the two axes; `measuredAt` is `readAt` |
| `core/quests/sources/repair.ts` (repair quests, check `entity`) | the todos (section 6) |
| the check `automation { ranWithinHours }` (`last_run_at` on the map) | `observe.automations[].lastRun` |
| `server/sources.mjs` (probe `map`: the file exists and is fresh) | the document's `at` |
| `server/charts/guard.mjs` (`env.map` given to the checks) | removed |
| `content/demo/system-map.demo.json`, the fake `alta-step` | a demo document `content/demo/system.demo.json` |
| `--map`, `WORLD_MAP` (`server/lib/paths.mjs`) | removed |

The engine's `alta-map` and its own pages built on that file (`engine/views/`) are removed with the format, with
no legacy (authors' choice, reviewed; lot 5d). The part `map` of
`alta-os`, which installs the guard's job, keeps its id in this RFC.

### 10. What is borrowed from Kubernetes and Argo CD, and what is not (proposed, for the record)

| Idea | From | Here |
|---|---|---|
| Two axes, sync and health, and their words | Argo CD | **borrowed** (D1) |
| Self-heal as a policy, on by choice | Argo CD (`selfHeal`) | **borrowed** (D4), **narrower**: only what can be redone without a person; a change a person may have made on purpose is asked, never undone silently |
| `prune` | Argo CD | **not borrowed**: an extra object is shown, never removed by the loop |
| Sync waves and hooks | Argo CD | **not borrowed**: the order is the parts' `requires` (alta-chart §11), the steps are the chart's own |
| Wanted state against observed state, in a loop | Kubernetes controllers | **borrowed**: the release record against `observe`, by the guard loop that exists |
| `observedGeneration` | Kubernetes | **borrowed**: `observedRevision` |
| Conditions (`type`, `status`, `reason`, `message`, time) | Kubernetes | **borrowed** as the one state shape |
| Owner references | Kubernetes | **borrowed as a label**: who installed it. **Not** the garbage collection that follows them, nor finalizers: nothing is deleted by a loop |
| An API server with one resource per kind, a database, watches | Kubernetes | **not borrowed** (D3): one document, one read route |
| A controller per kind, custom resources | Kubernetes operators | **not borrowed**: one loop, closed lists in code |
| Templates with logic (Helm's Go templates) | Helm | **not borrowed**, as before (alta-chart §17): values and plain replacement only |

### 11. Known limits (proposed)

- **An agent's files, tools and model are not compared.** A file edited by hand, a permission widened in the
  runtime: sync does not see it yet. Adding compared fields to `observe` (digests of files, the Alta tools) is an
  addition to its closed answer.
- **Extra objects** are shown (`ObjectExtra`) and have no todo: `chartToQuests` has no step that removes one
  object. Removing goes through an upgrade or an uninstall, with their plan cards.
- **"Keep my change."** A person who changed an object on purpose sees `out-of-sync` and its todo until they
  put it back. There is no way yet to accept a change into the release.
- **Devices, peers, the market, proposed modules** were entities of the map from other sources. They are not the
  state of an installed chart and are not in the document.
- **The document is as old as the last round**: `at` and `readAt` say it. A reader never shows an old document as
  fresh.
- A run the owner has open in the game is still not seen by the separate guard process (§13, unchanged).
- **The alert channel of an owner who connected Telegram through the terminal** (5h): the part `alert` of `alta-os`
  writes a reference to the bot token where Alta keeps it (`ai.altasystem.telegram-bot/default`), never the token.
  When the token was typed in a Terminal window, only the runtime has it: the part's card is blocked ("Alta does not
  keep your bot's token yet") until the agents part keeps the token in that item. Nothing is sent meanwhile; the
  document says `alert: { "status": "none" }`.

## Rules

New or changed rules of `alta lint` (SDK `rules.ts`, each with its fix and its errors-page anchor), all proposed:

- `chart.part-repair` (error): `repair` on a part that is not `"ask"`. Fix: `"repair": "ask"`, or remove it (the
  machine's policy applies).
- `chart.alive-part` (error): `part` on an `alive` proof that names no part of the chart. (warning): an `alive`
  proof with a `repair` list, no `part`, and that is not a need's proof: a failure will have no step to offer. Fix:
  name the part the proof watches.
- A skill's `title`, an agent's `summary` and an `alive` proof's `title` are checked by the existing rule
  `chart.texts` (error), like the chart's title and summary: a Text with English and French. Fix: both languages,
  or remove it.
- `repair.class` (error, on the tables in code, `executorTableProblems`): a repair kind without a class; a kind of
  the class `safe` whose executor is not marked `repair: "auto"`, needs a secret, pays, widens or removes. Fix: the
  class `person`.
- `condition.reason` (widened): the new reasons `ObjectMissing`, `ObjectModified`, `ObjectExtra`, `PartDrift`,
  `NotObserved` have English and French words.
- `system.*` (`checkSystem`, the document's own check): `system.format`, `system.key` (an unknown key),
  `system.status` (a status outside the closed lists), `system.id` (an object id that does not start with its
  release's target and chart, or appears twice), `system.todo-step` (a `step` that is not a generated step id),
  `system.diff` (`wanted` and `seen` that differ on an object that is `synced`).
- Adapter conformance (`tests/runtimes`): `observe` returns the closed keys only; `"unknown"` where it cannot read;
  no model name, account or file content; twice in a row gives the same answer.

## Compatibility

- Nothing of these formats is released: they change in place, with **no migration**. No reader of `alta.map/1`
  stays, no alias for `--map`, no `alta.status/1`.
- No chart of today becomes invalid: `parts[].repair`, `proofs.alive[].part`, a skill's `title`, a proof's `title`
  and an agent's `summary` are optional.
- Under `auto`, an installed chart's `safe` repairs run without a box ticked one by one. This replaces, for that
  class, the rule of alta-chart §13 written on 5 December (every box unticked, the switch never written by the
  installer), by the owner's decision D4. Standing grants (`alta.grants/0.1`) are unchanged and still work under
  `ask`.
- The consent step shows what a chart repairs by itself; an upgrade that adds a `safe` repair shows it again, as a
  widening (alta-chart §8).
- `observe` is a new verb: for an adapter without it the dispatcher answers `"unknown"` everywhere, so its
  objects are `sync: unknown` and nothing else changes.

## Security and privacy

- **No new power.** `observe` and `GET /api/system` only read. Everything that writes is an executor that exists,
  with its constant argv; a todo replays a step of the chart, with its plan card.
- **A chart cannot widen automatic repair.** The classes are in code. A part can only make the policy more careful
  (`ask`). Nothing that needs a secret, pays, widens or removes runs by itself, whatever a chart says: the
  list of §13 stands.
- **A chart cannot claim another chart's objects.** Only the adapter writes the owner label, from the release the
  server gave it. An object without a label is never touched.
- **No loop of repairs.** The attempts, the daily cap, the flapping rule and the circuit breaker are unchanged and
  cover sync repairs too (they are `part.reapply` runs in the same journal).
- **What the document reveals.** Chart ids, object ids and titles, statuses, an automation's last run, the
  machine's name, and the names of what runs outside any chart. Never a value, a file's content, a secret, an
  account, an e-mail or a model name. It is a file of mode 600 and a route behind the server's token; it leaves the
  machine only when the owner connects a service that gathers documents, which must be shown at a consent.
- **A message to the owner** holds the chart's and the repair's titles and a time, never a value or an output.
- **Hosted worlds**: the same route behind HTTPS and the same token; the guard runs in the world's own container
  and reads nothing of another world.

## How it is shown

All proposed. The words below are the interface's (`content/copy`), in English and French.

- **An object, anywhere**: two short words, sync then health, and one sentence.
  "In sync · Works" / « Conforme · Fonctionne »; "Different · Works" / « Différent · Fonctionne »;
  "In sync · Broken" / « Conforme · En panne »; "Missing" / « Absent »; "Being fixed" / « Réparation en cours »;
  "Not read yet" / « Pas encore lu ».
- **A repair that ran**: "Ollama had stopped. Restarted at 14:02; it works again." / « Ollama s'était arrêté.
  Relancé à 14 h 02 ; il fonctionne de nouveau. »
- **A repair that gave up**: "Three tries to restart Ollama failed. To do: …" / « Trois essais pour relancer Ollama
  ont échoué. À faire : … », with the todo's step.
- **A todo**: its title and the reason in words: "Sign in to Claude again: the session expired." /
  « Se reconnecter à Claude : la session a expiré. »
- **The consent step** gains one block per chart: "Fixed without asking, and reported" / « Réparé sans demander,
  et signalé », one line per `safe` repair, and what is always asked.
- **The World map** draws the document's objects; `out-of-sync` has a mark of its own, different from the amber of
  `degraded`; an object under repair moves. Each universe gives its words to the statuses.
- **The Company app** reads the same `GET /api/system`: its System view shows the two columns, its column "To do"
  the todos, and a line "outside any chart" (D9).
- **`alta status`** reads `GET /api/system`: one line per release (`chart  version  rev  SYNC  HEALTH`, and its
  pin), `alta status <chart>` one line per object with what differs, `alta status --todo` the todos; `--json`
  prints the document (`alta.system/1`). The output `alta.status/1` is removed, with no alias; `--history <chart>`
  (`alta.history/1`) is unchanged.
- **`alta template <chart>`** lists what the chart repairs by itself and what it always asks.

## Alternatives

- **Do nothing**: the loop repairs nothing by default, a difference with the release is invisible, the map stays a
  second truth, the Company app computes a fourth. Refused by the owner's decisions.
- **No repair without a person** (the authors' first proposal): refused by the owner (D2, D4).
- **One axis** (the conditions of §14 alone, `Drifted` for both facts): refused by the owner (D1).
- **An API per kind of object with a database** (agents, automations, skills as resources with watches): refused by
  the owner (D3). One document can be read whole, kept in a test, and compared by eye.
- **A second loop for sync** next to the guard: two schedulers, two journals, two sets of limits. The guard already
  has the lock rules, the backoff and the journal.
- **Automatic prune** of extra objects: removes data; never by itself.
- **Undo every difference automatically** (Argo CD's full self-heal): a change made on purpose would be written
  over. Kept for a later change, with "keep my change".
- **The policy per repair id** (the grain of grants) or **per chart only**: more boxes for the owner, or no way for
  an author to say "this part is tuned by hand". One machine policy, lowered per part.
- **Keep `alta.map/1` beside the document**: two descriptions that must agree. Refused.
- **Compute the document at each request**: a page that polls would run `observe` and the proofs every few
  seconds. The round's period is the proofs' own.

## Implementation and examples

All five lots come before the release (D6). Each lot is a few small pull requests: one per coherent set of files,
with its tests and the checks of AGENTS.md §4, so that one agent can take one pull request. None touches
`content/branches.json`, the journeys, `universes/`, `client/` or the quests of the onboarding before lot 5, which
waits for the onboarding work under way (D8). None is in this pull request. A pull request needs those listed in
"After".

In every pull request (D10): the standard page it touches, the generated reference (`npm run docs:ref`), the
guides of `docs-site/` that mention what changes, and the command line when a command shows it. At the end, the
specifications (`alta.system/1`, the changed pages of `alta.chart/0.1` and `alta.runtime/0.1`, their schemas and
examples) are published to `agent-charts` (lot 5e).

**Lot 1. The state document and its route, with the two axes.** The Company app's System view plugs in here.

| PR | What | Files | After |
|---|---|---|---|
| 1a | The format, pure: types, the state shape, the roll-up, the condition table, object ids, `checkSystem` | `core/system/document.ts`, `tests/system-document.test.ts` | |
| 1b | The schema, the standard page, an example document | `packages/sdk/src/schemas.ts`, `docs/standards/alta-system-1.md`, `docs/standards/README.md`, `examples/system/` | 1a |
| 1c | The machine's name (`target` in `system.toml`, written at install) | `server/lib/target.mjs`, the engine's installer, their tests | |
| 1d | The server builds the document from the release records and the guard's state (agents, automations, skills `sync: unknown` until lot 4); the guard round writes it | `server/system/document.mjs`, `server/charts/guard.mjs` (the write only), `tests/system-server.test.ts` | 1a, 1c |
| 1e | `GET /api/system` | `server/routes/system.mjs`, `server/routes/index.mjs`, `docs/standards/runs-routes-checks.md` | 1d |
| 1f | `alta status [<chart>] [--todo] [--json]` reads `GET /api/system` and prints sync and health; `alta.status/1` is removed with no alias; `--history` unchanged | `tools/cli/src/main.ts`, `tools/cli/src/release.ts`, the CLI's tests and its docs page | 1e |

**Lot 2. The repair policy in the guard, and the journal shown.**

| PR | What | Files | After |
|---|---|---|---|
| 2a | The classes on `REPAIR_KINDS`, the policy in `decideRepair` (pure; one table test per row of section 5), `repair.class` | `core/charts/repairs.ts`, `core/runs/executors.ts`, `tests/charts-repairs.test.ts` | |
| 2b | `parts[].repair`, `proofs.alive[].part`, the rules `chart.part-repair` and `chart.alive-part` | `core/charts/chart.ts`, `packages/sdk/src/rules.ts` and `schemas.ts`, alta-chart §11 to §13 | |
| 2c | The guard reads the policy (`repair` in `system.toml`), keeps `objects` and `since`, writes the new journal fields; a stop sets the object and its reason | `server/charts/guard.mjs`, `server/charts/grants.mjs`, `tests/guard.test.ts` | 2a, 2b, 1d |
| 2d | `todo` in the document, from the unfinished steps and the guard's stops | `core/system/todo.ts`, `server/system/document.mjs` | 2c |
| 2e | Telling: the guard's lines in the game's inbox; on the external channel an immediate message for a todo or a stop and the daily summary; the `told` lines, `lastRepair` | `server/charts/tell.mjs`, `server/routes/repairs.mjs` | 2c |
| 2f | `alta repairs policy auto\|ask`; `alta repairs list` shows the policy and the class of each repair; `grant` and `revoke` stay as overrides under `ask`; `GET /api/repairs` gains `policy` | `tools/cli/src/repairs.ts`, `server/routes/repairs.mjs`, their tests and docs page | 2c |
| 2g | The consent block, `alta template`, `allow_repair = true` written by the installer (local and hosted), the author guide "say how your chart repairs itself" | `server/lib/releases.mjs` (`template`), the engine's installer, `docs-site/` | 2c |
| 2h | The alert channel is a need: `alta-os` declares `alert` (channel, `push`, optional) and a part `alert` (`alert.connect`) that writes `alert.json` from the binding; an optional need never asks for a connection of its own; an optional need does not lower the declared locality; `when: { need }` without `is`; the card's `unsupported`; the check `alert { provider? }`; `alert: { status, provider? }` in the document | `core/charts/needs.ts`, `engine/chart.json`, `server/exec/alert-connect.mjs`, `server/checks/alert.mjs`, `server/lib/alert.mjs`, `core/system/document.ts`, `server/system/document.mjs`, `engine/scripts/run/pulse.py` (the keychain on Linux) | 2e |

**Lot 3. The texts.**

| PR | What | Files | After |
|---|---|---|---|
| 3a | A skill's `title`, an agent's `summary`, a proof's `title`, with their rules | `core/charts/chart.ts`, `packages/sdk/src/rules.ts` and `schemas.ts`, alta-chart §9 and §12 | |
| 3b | The standard sentence per check type; the words of the statuses and of the new reasons, in English and French | the copy files of `content/copy` (no quest), `core/system/titles.ts` | 1a, 3a |
| 3c | An agent's `summary` served: `summary?: Text` on an object of `alta.system/1`, filled from the chart's `agents[].summary`; `agents: [{ id, name, summary? }]` per chart in `GET /api/charts` | `core/system/document.ts`, `packages/sdk/src/schemas.ts`, `docs/standards/alta-system-1.md`, `examples/system/`, `server/system/document.mjs`, `server/lib/releases.mjs` (`catalog`), `docs/standards/runs-routes-checks.md` | 3a, 1d |

**Lot 4. The verb `observe` and the owner label, on OpenClaw then Hermes.** Agents and automations go from
`unknown` to their real state.

| PR | What | Files | After |
|---|---|---|---|
| 4a | The verb and the label in the standard, the dispatcher (an adapter without the verb: `"unknown"`), the conformance tests | `docs/standards/alta-runtime-0.1.md`, `server/runtimes/`, `runtimes/conformance/` | |
| 4b | OpenClaw: the label written by `agent.render`, the automations and the skill install; `observe` | `runtimes/openclaw/`, `tests/fakes` | 4a |
| 4c | Hermes: the same, `"unknown"` where it cannot read | `runtimes/hermes/`, `tests/fakes` | 4a |
| 4d | The comparison of section 2 (the reasons, `wanted` and `seen`, `observedRevision`, `outside`), the parts' `check` read by the guard | `core/system/sync.ts`, `server/system/document.mjs` | 4a, 1d |
| 4e | The safe sync repair: `part.reapply` of a missing object under `auto` | `core/charts/repairs.ts`, `server/charts/guard.mjs` | 4d, 2c |
| 4f | The check `automation { ranWithinHours }` reads `observe` | `server/checks/automation.mjs` | 4b |

**Lot 5. The World map reads the document; the old map is removed.** After the onboarding work under way.

| PR | What | Files | After |
|---|---|---|---|
| 5a | `WorldState` from `alta.system/1` (without `outside`, D9), the demo document | `core/worldmodel/`, `content/demo/system.demo.json`, `server/game.mjs` | lots 1, 4 |
| 5b | The repair quests from the todos | `core/quests/sources/repair.ts`, its tests | 2d |
| 5c | The map draws the two axes; each universe's words for the statuses | `client/world/`, `universes/` | 5a |
| 5d | The removal: `--map`, `WORLD_MAP`, the probe `map`, `env.map`, the fake's map file, the engine's `alta-map` and its pages | `server/lib/paths.mjs`, `server/sources.mjs`, `server/charts/guard.mjs`, `tests/fakes`, `engine/views/` | 5a, 5b, 4f |
| 5e | The specifications published to `agent-charts`; this RFC set to `implemented` | the export of `docs/standards/`, `rfcs/` | all |

## Open questions

None. The owner answered the questions put to him (D5 to D9, D11, D12).

**Authors' choices (reviewed).** Settled by the review of the draft, not by the owner; each can be reopened:

- A part may say `repair: "ask"`; there is no `off` (section 5a).
- The stop keeps today's numbers: 3 attempts per repair and per incident, 3 incidents of a proof in 24 h, 10
  automatic runs in 24 h (section 5e).
- A changed object (`ObjectModified`) is always asked, never put back by itself (sections 5b and 6).
- Health has `unknown` as a fifth value (section 2).
- The engine's pages built on `alta-map` are removed with the format (section 9).

## Changes during comment

- 2026-12-07, while drafting: the owner decided the policy `auto | ask` with `auto` by default (D4, 13:20 UTC); the
  draft was aligned with the summary given to the owner (lower-case statuses, `repair` and `outside` on the
  document, `needs` on a todo, the texts of section 7, five lots, the five open questions). The owner then answered
  them (13:27 and 13:28 UTC): D5 to D10, the verb `observe` and the owner label included. "Implementation" is
  split into pull requests; `alta status` moves onto the document and `alta repairs grant` stays an override.
- 2026-12-07, review of the draft: accepted. D3 and D10 quote the owner's exact words. `off` is removed from a
  part's `repair`; the stop's numbers, `ObjectModified` always asked, health `unknown`, the installer's
  `allow_repair = true` (hosted too) and the removal of the engine's map pages are settled as authors' choices; the
  external channel gets an immediate message only for a todo or a stop, and a daily summary of the repairs that
  succeeded. The step ids of `todo` were checked against `chartToQuests` on `engine/chart.json`.
- 2026-12-07, 13:40 UTC: the owner decided the installer's `allow_repair = true` (D11) and how he is told (D12),
  until then authors' choices.
- 2026-12-07, implementing 3a: the three texts of section 7 are checked by the existing rule `chart.texts`, not by
  three new rule ids; a proof's `title` is on `alive` proofs only (`installed` and `ready` are bare checks).
- 2026-12-07, review of 2c (#70): a part's `repair: "ask"` puts its proof's repairs under `ask`, so a standing grant
  still applies: "asked, unless the owner gave a standing grant" replaces "always asked" (section 5a). Until
  `alta repairs policy` (2f), a `repair` value in `system.toml` that is neither `auto` nor `ask`, or a file that
  cannot be read, is read as `ask`; the guard writes the problem once in its journal and `GET /api/repairs` shows it.
- 2026-12-07, review of lot 1: an agent, a skill or an automation that no proof names is `unknown` until observed,
  never `healthy` without a proof (section 2); while an install goes on, a part that is not `Ready` gives its
  condition's health to what it creates and is listed as a `part/<id>` proof; a connection reads its provider's proof
  from the installed system chart, not from a chart named in code; `GET /api/system` serves the example document in
  demo.
- 2026-12-07, implementing 2d: a repair the guard asks for opens a todo like a stop does (the request is the guard's
  "a person must act"); its `needs` is the class of the first repair of the proof that is not `safe`, `person` when
  none is, and a stop needs a `person`. A need's provider proof offers the provider's first sign-in step, or the need's
  step when the provider has none. An unfinished install step is one the release record's `conditions` show waiting
  for the owner or failed (`NeedsInput`, `Blocked` but not `Busy`, `Planned`, `Failed`, `Drifted`). The guard forgets
  its request when a repair runs, so the todo closes while the repair is tried.
- 2026-12-07, requested by the Company thread (3c): an agent's `summary` (3a) is served. An object of `alta.system/1`
  gains an optional `summary: Text`, filled today for an agent from its chart's `agents[].summary`; `GET /api/charts`
  gives each chart's `agents: [{ id, name, summary? }]` for the Company app's list of what can be installed (a system
  chart's main agent last, with fixed words for a name given by a value). Never an agent's files, prompt or model.
- 2026-12-07, review of 2e (#77): the external channel of section 5h is the owner's alert channel
  (`~/.config/alta/alert.json`), independent of the runtime, and no longer the channel bound to `need:channel` of
  `alta-os`: an alert must not depend on what it watches, and the guard works when the Gateway is down. With no alert
  channel configured, the message exists only in the game, Company and the journal.
- 2026-12-08, implementing 2h (authors' choice, to tell Cedric): nothing wrote `~/.config/alta/alert.json`, so a new
  owner was never told outside the game. `alta-os` now declares a need `alert` (`kind: channel`, `features: ["push"]`,
  `optional: true`) with a part `alert` (executor `alert.connect`, `when` the need is bound to `telegram`) that writes
  the file from the binding: the owner's Telegram group the engine recorded (`telegram_group`), the token as
  `token_source: "keychain:ai.altasystem.telegram-bot/default"` (the item Alta already keeps; `pulse.py` resolves it,
  now through the Secret Service on Linux too). The needs rule gains one sentence: an optional need never asks for a
  connection of its own (bound only to what is connected or what another need of the same chart goes with; else left
  out). With only the game's inbox, the need is left out and the document's new field `alert` says `none` ("no alert
  channel").
- 2026-12-08, review of 2h (#88): an optional need does not lower the declared locality floor, because the chart
  works without it: `alta-os` stays `local` ("can run 100% local" is a promise), and a release whose `alert` is bound
  to Telegram is `local-first`, its consent step says so as for any provider (alta-chart §8). The document's `alert`
  is `{ status: "ready" | "none" | "unusable", provider? }`, `provider` an open list (the bound provider's id): the
  format never lists providers. The chart names no provider for the alert: its part says `when: { "need": "alert" }`
  (a `when` on a need without `is`: whenever it is bound) and `alert.connect { provider: "need:alert" }`; the executor
  holds the alert forms in code, and for a provider without one its card says `unsupported`: the part is
  `Unsupported`, not a failure. Its proof is `{ "type": "alert" }` (`provider` is now optional).
- 2026-12-07, review of lot 1, the parts' conditions: the run engine writes a release record's `conditions`, one per
  part (`part-<id>`, the id of its install step): `Running` when the step's run starts, then `Ready` when the step's
  proof passes, `Failed` with its reason otherwise (alta-chart §14). A need, a value, a sign-in step and the release
  itself have no stored condition: they are derived from the release and the checks.
- 2026-12-08, implementing 4d: the comparison is `core/system/sync.ts`. An object listed with no owner label that a
  release wants by its name (the runtime's main agent, a label not written yet) is that release's and is compared, not
  `outside`. Only an agent's label is compared (a skill's and an automation's are not: OpenClaw installs a skill once
  for every chart). A skill's pinned version the runtime does not give is `unknown`. `observedRevision` is the oldest
  other revision the chart's labels carry on objects present. An object present that no proof names stays health
  `unknown` (no reason once observed); its `reason` is the difference's when its sync is not fine. A part's checks are
  proofs that name objects (an agent's health from `agent { id }` of its part); the guard reads a part's `check` every
  15 minutes once its install is done (a newer `Ready` condition counts as a reading that passed): `drift` is
  `out-of-sync` and `degraded` (`PartDrift`). `outside` lists what is
  present, once per kind and name. After a release record changes, the server writes the
  document at once with its last observation, then with a fresh one in the background; one write at a time.
- 2026-12-07, after lot 1: the server writes the machine's name on first start when absent (and at a guard round),
  instead of the installer, whose step O4 runs only in the Mac's `agents` part, so a hosted world had no name and
  `GET /api/system` answered `NoTarget`. A name that is there, valid or not, is never rewritten; a `system.toml`
  holding only the name is no install for the fresh start and the installer.
