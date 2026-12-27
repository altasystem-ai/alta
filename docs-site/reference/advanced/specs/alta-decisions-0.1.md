---
title: "alta.decisions/0.1: the owner's queue of decisions, standing agreements, and a budget of messages"
type: "reference"
---

# alta.decisions/0.1: the owner's queue of decisions, standing agreements, and a budget of messages

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-decisions-0.1.md"><code>docs/standards/alta-decisions-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/decisions/queue.ts`](/reference/advanced/core-api/decisions-queue) (the types, the closed lists, the ids, `decisionsProblems` and `checkDecisions`, the
builder `decisionQueue` and `buildDecisions`, `putAside`), [`core/decisions/agreements.ts`](/reference/advanced/core-api/decisions-agreements) (`alta.agreements/0.1`:
`checkAgreements`, `agreementProblems`, `agreementDue`, `approvalText`), [`core/decisions/notify.ts`](/reference/advanced/core-api/decisions-notify) (the budget:
`nextMessage`, `notifyState`, `digestOf`, `digestText`), [`core/flows/pick.ts`](/reference/advanced/core-api/flows-pick) (a pick's `items.json`, its answer and
`picked.json`), [`core/charts/owner-channel.ts`](/reference/advanced/core-api/charts-owner-channel) (`chart.owner-channel`), `packages/sdk/src/schemas.ts` (the JSON Schemas
[`docs/standards/schemas/alta.decisions.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.decisions.schema.json) and `alta.agreements.schema.json`). Tests:
[`tests/decisions.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/decisions.test.ts), [`tests/agreements.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/agreements.test.ts), [`tests/flows-pick.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/flows-pick.test.ts). Examples:
[`examples/decisions/decisions.json`](https://github.com/altasystem-ai/alta/blob/main/examples/decisions/decisions.json), [`examples/decisions/agreements.json`](https://github.com/altasystem-ai/alta/blob/main/examples/decisions/agreements.json), [`examples/flow/weekly-posts`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/weekly-posts). Proposal: RFC
0022 (`rfcs/0022-decisions-queue.md`).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog. The server builds, writes and serves the queue, keeps the agreements and sends the
digests ([`server/decisions/`](https://github.com/altasystem-ai/alta/tree/main/server/decisions), [`server/routes/decisions.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/decisions.mjs), §7); tests: [`tests/decisions-server.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/decisions-server.test.ts).

A machine may hold several spaces, each with its agents. Each of them may need the owner: a person's step of a flow,
a step of a chart's install plan to do again, a profile block to confirm. This page says how they make **one queue**,
every space together, each item tagged with its space; how the owner says a **standing yes with limits** to one review
of one flow; and how many **messages** about them leave the machine.

## 1. The queue

One queue per machine. The server builds it with one pure function, `decisionQueue(sources, previous, now)`, from the
sources below and the queue it wrote last, writes it to `~/.local/state/alta/decisions.json` (mode 600, atomically)
when a source moves (once per burst within a second), and serves it at `GET /api/decisions`, never recomputed by the
route. A page and the command line show it; they never merge the sources themselves.

```
Decisions {
  format: "alta.decisions/0.1"
  at: ISO date                         when it was built
  target: <machine name>               alta-system-1 §5
  open: Decision[]                     oldest first
  closed: Closed[]                     the last 7 days, newest first, 200 at most
  waiting: { total, spaces: { <space id>: n } }
                                       the open items not put aside (no later): every one, and those of each
                                       space that has one (waitingOf); a page reads them, never counts
  notify: Notify                       §4
}
Decision {
  id: string                           stable, from its source: step:<run>:<key>, todo:<instance>:<step>,
                                       block:<space>:<block key>; the instance is <space>/<chart>, or
                                       machine/<chart> for the machine scope
  kind: "step" | "todo" | "block"      DECISION_KINDS
  space?: <space id>                   absent: the machine scope
  chart?: <chart id>
  title: Text                          words of the chart: the step's, the todo's or the block's title; en, fr?
  subject?: string                     a step: the run's title, one line, 80 characters at most
  ask: "review" | "pick" | "files" | "text" | "card" | "confirm"
  count?: 1…50                         pick: how many items are proposed
  needs?: "person" | "money" | "data"  todo, and only a todo: alta-system-1 §6
  agreeable?: true                     a review marked agreeable (§3)
  since: ISO date
  reminded: 0 | 1 | 2                  how many digests named it again (§4)
  later?: ISO date                     put aside by the owner until then, 7 days at most: no reminder before
  ref: { run, flow, key } | { chart, step } | { space, block }    where its detail is read and answered
}
Closed {
  id, kind, space?, chart?, title, subject?
  outcome: "yes" | "no" | "picked" | "given" | "confirmed" | "declined" | "done" | "gone"
  by: "owner" | "cli" | "agreement" | "engine"
  agreement?: <agreement id>           when, and only when, by is agreement
  at: ISO date
}
```

**Where each kind comes from, and who closes it.**

| Kind | Source | `ask` | Closed by (`by`) | Outcome |
|---|---|---|---|---|
| `step` | an `asking` step instance of a run that has not ended (the `asking` rows of the flows API, [alta-flow-0.1](alta-flow-0.1) §12), except one that waits for a block | the step's `ask` | the owner's page (`owner`), the command line (`cli`), a standing agreement (`agreement`, yes only) | `yes`, `no`, `picked`, `given` |
| | | | the run ends or moves past it without an answer (`engine`) | `gone` |
| `todo` | a todo of the machine's document ([alta-system-1](alta-system-1) §6) | `card` | itself, when its cause is gone (`engine`) | `done` |
| `block` | a profile block with a proposal, or a confirmed block a current document disputes | `confirm` | only the owner (`owner`) | `confirmed`, `declined` |
| | | | the proposal and the dispute are gone without that gesture (`engine`) | `gone` |

`KIND_RULES` holds this table; `checkDecisions` refuses an ask, an outcome or a closer the kind does not allow, and
`engine` closes exactly the items whose outcome is `done` or `gone`. A newer proposal of the same block keeps its item
(same id). A step that waits for a block is not an item of its own: the block's item stands for it. An agent never
closes an item: no tool answers a step, confirms a block or agrees to a card.

**What the queue holds.** Ids, titles written in the chart or the flow, the run's title, counts, dates. Never the
items of a pick, a draft, a block's proposed text, a comment, an answer or anything an agent wrote: the detail is read
from its source, with the rights that source has. `queueOfSpace(q, space)` is the filter of
`GET /api/decisions?space=<id>`: the same queue with only that space's items.

**The builder** (`buildDecisions`, and `decisionQueue` for the queue alone) takes the sources as parameters:

```
DecisionSources {
  target
  steps: StepSource[]       { run, key, flow, step, title, ask, runTitle?, chart?, space?, count?, agreeable?, since, waitsForBlock? }
  todos: TodoSource[]       { space?, chart, step, title, needs }
  blocks: BlockSource[]     { space, key, title, chart?, since }
  settled?: Settled[]       { id, outcome, by, agreement?, at, picked? }: the answers given since the last build
  notify: Notify            §4, `notifyState`
}
```

An item keeps its id, `since`, `reminded` and `later` from one build to the next (a `later` that passed is dropped).
An item that left the sources is closed with its `settled` answer when that answer fits the kind (the table above),
else by the engine: `done` for a todo, `gone` for a step or a block. Closed items older than 7 days are dropped, and
200 are kept at most. The build also returns the events its changes say (§5).

**Putting aside.** `putAside(q, id, until, now)`: an open item's `later`, after now and 7 days ahead at most;
`not-open` for an id the queue does not hold open.

**What waits.** `waiting` is `waitingOf(open)`, written with every build, every item put aside and every queue of one
space (`queueOfSpace`): the open items with no `later` (a build drops a `later` that passed, so between two builds,
a minute apart at most, an item put aside counts again only at the next one). It is what a page or a command line
shows as "decisions that wait": they read it, never count `open`. A `waiting` that is not `waitingOf(open)` is
refused (`decisions.format`).

## 2. Accepting a subset: `ask: "pick"`

A human step may ask a person to keep some of the items an earlier step proposed ([alta-flow-0.1](alta-flow-0.1)
§4, `ask: "pick"`, `items`, `pick { min?, max? }`). The step named by `items` leaves one file `items.json` in its
folder:

```json
{ "items": [
  { "id": "idea-1", "title": "Behind the scenes of the spring collection", "file": "idea-1.md" },
  { "id": "idea-2", "title": "Three ways to wear the linen shirt" }
] }
```

`items`: 1 to 50; `id` matches `^[a-z][a-z0-9-]{0,31}$`, once each; `title` one line, 120 characters at most;
`file` optional, a relative path of that folder (the rules of a file view, alta-flow-0.1 §12). `itemsProblems` says
what is wrong; a missing or malformed file fails the step that wrote it (`itemsError`: `<step instance> wrote no
valid items.json under <name>`), so the owner is never asked to choose among nothing. It is the file of a list a
step's `each` runs over (alta-flow-0.1 §4, `listItems`), with the same grammar; a pick adds its bounds (1 to 50 items,
each with a title) and takes no other key in an item than `id`, `title` and `file`.

The answer is `{ picked: [<id>], comment? }`. `pickProblem` refuses an unknown or repeated id, fewer than `min`, more
than `max` (default 0 and all the items). With a `verdict`, keeping nothing is a no: the comment is required, and
`pickOutcome` sends the work back to `back`; keeping one or more is a yes. The step writes `picked.json` in its first
`writes` folder (`pickedOf`): the items kept in the order of `items.json`, the ids left, and the comment:

```json
{ "picked": [{ "id": "idea-1", "title": "Behind the scenes of the spring collection", "file": "idea-1.md" }], "left": ["idea-2"] }
```

The event `person.answered` carries the number kept as the fact `picked` ([alta-event-0.1](alta-event-0.1) §2).

## 3. Standing agreements: `alta.agreements/0.1`

A standing agreement answers **yes** to one human `review` of one flow of one chart instance, within a count per
window, until a date. It follows the rules of the repair grant (explicit, scoped, visible, revocable, logged;
[alta-chart-extensions-0.2](alta-chart-extensions-0.2) §13 "Grants") and adds a space, a count and an end. It is a file of its own, so a
repair grant and its decision function are not touched.

File: `~/.config/alta/agreements.json`, mode 600, written only by the server after the owner's gesture, atomically.

<!-- example: examples/decisions/agreements.json -->
```json
{
  "schema": "alta.agreements/0.1",
  "paused": false,
  "agreements": [
    {
      "id": "a_7hq2m4",
      "space": "acme",
      "chart": "social-posts",
      "flow": "weekly-posts",
      "step": "review-drafts",
      "answer": "yes",
      "limits": { "uses": 3, "per": "7d" },
      "until": "2027-01-31T23:59:59Z",
      "digest": "9c56cc51b374c3ba189210d5b6d4bf57790d351c96c47c02190ecf1e430635ab",
      "givenAt": "2026-12-14T10:02:00Z"
    }
  ]
}
```

```
Agreements { schema: "alta.agreements/0.1", paused: boolean, agreements: Agreement[] }
Agreement {
  id: ^a_[a-z0-9]{6,16}$
  space?: <space id>                    with chart, it names the instance; absent: the machine scope
  chart: <chart id>, flow: <flow id>, step: <step id>
  answer: "yes"                         the only value
  limits: { uses: 1…20, per: "1d" | "7d" | "30d" }    at most `uses` answers in any window of `per`
  until: ISO date                       required; 90 days after givenAt at most
  digest: 64 hex                        sha256 of approvalText(the files of the flow's approval, alta-flow-0.1 §7)
  givenAt: ISO date
}
```

`approvalText(files)` is one line `<path> <sha256>` per approved file, sorted by path: a new version of the flow, or
any file of it approved again, changes the digest and voids the agreement. The files are those of the flow's approval
([alta-flow-0.1](alta-flow-0.1) §7, `scriptDigests`); a flow that needs no approval (no script, no `on`) is covered
by every file of its folder, so that a new version still changes the digest. A flow with a file that waits for the
owner's approval has no digest: no agreement is given on it, and one given before is void.

**When it answers.** `agreementDue(agreement, { uses, now, digest, paused })`: not while `paused` (`paused`), not once
the digest differs from the flow's approval now (`void`), not after `until` (`ended`), not once it answered `uses`
times in the last `per` (`over`, `usedInWindow`). Over its limit, the item is asked as any other; nothing waits for the
window to roll. When it may, the server answers the item `yes` as the owner's answer would, with `by: "agreement"` on
the step (`StepRun.by`, alta-flow-0.1 §6) and on the closed item.

**What can never run under an agreement.** The list of alta-chart-extensions-0.2 §13 ("What can never run under a grant") holds
as it is, and `agreementProblems` (at the give and at each use) adds `NEVER_UNDER_AGREEMENT`:

- a step that is not a human `review` marked `agreeable` by the author: a `pick`, `files` or `text` asks a person to
  choose or write, and a review the author left unmarked is a check the author wants a person to make;
- a step whose run goes on, before the next human step, into a step that spends on a paid online service (its
  `spends: "service"`, or its service's), or into a service whose `data` the flow did not list when it was approved;
- a round after a no: a step whose own no sent work back, and a step instance sent back, are asked again;
- an answer other than yes: an agreement never refuses, never comments, never picks;
- a `todo` (a plan card is its own yes; a repair has its grant), a `block` (only the owner confirms), a sign-in, a
  secret, a code;
- an item of another space or another instance; a removed instance loses its agreements, and so does a removed space
  (every agreement that names it, journaled `ended`).

**Rules.** Explicit: given from the item by the owner, who opens the limits (no default is ticked); the page sends back
the digest it was shown. A chart cannot give one; `agreeable` only lets the owner offer it. Visible: each with its
space, its limits, what it answered in the current window and when it ends. Revocable: one gesture takes one back;
`paused: true` stops them all. Logged: each give, use, refusal and end is one line of
`~/.local/state/alta/decisions/journal.jsonl` (mode 600) `{ at, verb: "agreement", result: "given" | "used" | "over" |
"void" | "ended" | "revoked", agreement, space?, chart, flow, step, run?, key? }`, with no comment, item or text.

`checkAgreements(doc, env)` checks the file; with `env.flowOf(space, chart, flow)` (the flow of an instance as it is
now, and its digest) it also refuses an unknown instance, flow or step, a step that is not an agreeable review, and a
digest that no longer matches. A file that fails is never used: every step is asked.

## 4. The budget of messages to the owner

One budget per machine, so per owner and across spaces: what the engine sends **outside the apps** about decisions.
The queue in the apps has no limit. `[notify]` of `~/.config/alta/system.toml`, each key optional (`notifyProblems`,
defaults `NOTIFY_DEFAULTS`):

```toml
[notify]
per_day = 4               # messages a day about decisions, 0 to 12 (0: the apps only)
quiet = "21:00-08:00"     # owner's time zone: nothing leaves then (equal ends: no quiet hours)
gap = "2h"                # at least this long between two messages (1m to 24h)
```

- **One message is a digest, never an item.** `nextMessage(settings, queue, { sent, now, tz })`: a message is due when
  something waits (an open item not put aside) and there is something to say: an item opened since the last message,
  a reminder due, or no message yet since the quiet hours ended (the day's digest). It leaves once `gap` has passed,
  outside `quiet`, under `per_day` (the owner's day, in their time zone); else `at` says when it may.
- **What a message holds** (`digestOf`): how many items wait, per space with the spaces' titles, the reminders, and the
  chart's words of the oldest item. Never a run's title, an agent's words, an item a run wrote or a comment.
  `digestText(digest, "en" | "fr")` says it, addressing nobody: "3 decisions are waiting: 2 for Acme, 1 for Studio."
  / « 3 décisions en attente : 2 pour Acme, 1 pour Studio. »; a reminder: "Waiting for 3 days: Review (Acme)." /
  « En attente depuis 3 jours : Relire (Acme). »
- **Bounded reminders** (`reminderDue`): an open item is named again at most twice, after one day, then after three;
  never before its `later`. `digestOf` returns the queue with `reminded` counted.
- **`Notify { perDay, quiet, gap, used, next? }`** in the queue (`notifyState`) says the budget, so a page shows "Next
  message at 08:00" without computing it.
- **Agents.** An agent asks the owner through a flow's human step, so its question is counted here. What an agent
  writes on a channel itself does not pass through the engine: in a chart that gives roles, an agent that does not
  hold `lead` and may write on a channel is flagged (`chart.owner-channel`, a warning).

The guard's own messages about the machine (alta-chart-extensions-0.2 §13 "Telling") are not counted and keep their rules.

## 5. Events

Two names of the catalog ([alta-event-0.1](alta-event-0.1) §2), computed by the build, said with the source
`decisions`, never by a program or an agent (`saidByEngine`). Facts, never content.

| Name | When | Always | May carry |
|---|---|---|---|
| `decision.opened` | an item enters the queue | `decision`, `kind`, `ask` | `chart`, `run`, `flow`, `step`, `count` |
| `decision.closed` | an item leaves it | `decision`, `kind`, `outcome`, `by` | the same, and `agreement`, `picked`, `ms` |

## 6. On the machine

[`server/decisions/build.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/decisions/build.mjs) builds the queue at the server's start, when a source moves in its process (a run saved,
the machine's document written, an answer, an agreement given or taken back, the budget changed; once per burst within
a second) and every minute (a run saved by another process, a digest whose time came), one build at a time. Each build:

1. reads the sources: the `asking` instances of the runs that have not ended (with the run's `space`, the flow's
   `chart`, a pick's `count` from its `items.json`), the `todo` of the machine's document, the profile blocks that wait
   (given by the knowledge store); a source whose `space` is no longer in the spaces file is left out, so its item
   closes as `gone` (or `done` for a todo) by the engine;
2. builds the queue from them and the queue it wrote last, closing an item with the answer noted for it
   (`~/.local/state/alta/decisions/answered.jsonl`: `{ id, outcome, by, agreement?, picked?, at }`, written by the
   flows route, `alta-flow answer`, the owner's gestures on a block and the agreements, taken by the build; a note whose item is still open waits for
   the next build, a day at most);
3. applies the agreements: each due agreement answers its step yes through the same path as the owner's answer, with
   `by: "agreement"`, and the queue is built again without that step, so its item opens and closes in the same build;
   a use over the limit (`over`, once per step instance), a void and an end (once each) are journaled;
4. sends a digest when `nextMessage` says one may leave, through the owner's alert channel and the engine's sender
   (alta-chart-extensions-0.2 §13 "Telling"; with none, nothing leaves and no reminder is counted); `notify.json` keeps when
   messages left;
5. writes the queue when `checkDecisions` finds nothing, and says its events.

An agreement whose flow changed is shown `void` (`GET /api/agreements`, `alta agreements list`) and journaled once; it
never answers again, and the others are not touched. A run of an older version of the flow than the one agreed is asked
as usual.

## 7. Routes and command line

All behind the server's token and exact Host and Origin checks ([`server/routes/decisions.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/decisions.mjs)).

```
GET  /api/decisions[?space=<id>]                    the queue as last written; 404 { reason: "NoQueue" } before the first build;
                                                    503 { reason: "QueueInvalid", problems } when no valid queue can be served
POST /api/decisions/later { id, until }             puts an open item aside, 7 days at most; 404 for an item not open
POST /api/decisions/notify { perDay?, quiet?, gap? } writes [notify] of system.toml, nothing else of the file
GET  /api/agreements                                { paused, agreements: [{ …Agreement, used, void?, ended? }], problems? }
GET  /api/agreements/offer?chart=&flow=&step=[&space=]   { digest?, problems }: the digest a give sends back, and why
                                                    an agreement may not be given on this step (agreementProblems)
POST /api/agreements/give { space?, chart, flow, step, limits, until, digest }   capability flows; 400 for a malformed
                                                    body; 409 { problems }, or { error: "changed", digest } when the
                                                    flow's approval changed since it was shown
POST /api/agreements/revoke { id } | /pause | /resume   never a capability
```

Both forms carry the whole document, `waiting` included (with `?space=`, the open items and the count of that space).
The server never serves a file that fails `decisionsProblems` (§8): a queue an earlier version wrote (without
`waiting`, say) or a damaged file is built again at once, and that build is served; when no build makes a valid
queue, the answer is 503 `QueueInvalid` with the first problems, and a page says the queue cannot be read.

Answers keep their own routes: the flows API (`POST /api/flows/runs/<run>/answer`, `by` set by the server; what a
pick offers is read from `GET /api/flows/runs/<run>/pick?key=`, [alta-flow-0.1](alta-flow-0.1) §12), the plan cards, the profile of a space. A file of agreements that fails
`agreementsProblems` is never used and never written over (409). With `--demo`, the queue is
[`content/demo/decisions.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/decisions.demo.json) and every action answers 403 `turned off`.

`alta decisions [--space <id>] [--json]`, `alta decisions later <id> <1d…7d>`, `alta decisions notify [--per-day n]
[--quiet HH:MM-HH:MM] [--interval 2h]`, `alta agreements list | give <space>/<chart> <flow> <step> --uses n --per 7d
--until <date> | revoke <id> | pause | resume` (`machine/<chart>` for the machine scope). `give` reads the digest from
`/api/agreements/offer` first.

## 8. Validator

`checkDecisions` and `checkAgreements` give `<field>: <message> (<rule>)`; `alta lint` detects the queue by its
`format` and the agreements by their `schema`.

| Rule | Says |
|---|---|
| `decisions.format` | a field's shape: `format`, a date, a space or chart id, a title, a subject, a count, `needs`, `agreeable`, `reminded`, `later`, a `ref`, `notify` |
| `decisions.key` | a key the queue, an item, a closed item, a `ref` or `notify` does not have |
| `decisions.status` | a value outside its closed list, or one its kind does not allow |
| `decisions.id` | an id that does not match its kind, its space or its `ref`, or an id open twice |
| `agreements.schema` | the file's `schema`, `paused` or `agreements` |
| `agreements.agreement` | an agreement's shape, an `until` past 90 days, an answer other than yes, an unknown instance, flow or step, a step that is not an agreeable review |
| `agreements.digest` | a digest that no longer matches the flow's approval |
| `flow.pick`, `flow.agreeable` | [alta-flow-0.1](alta-flow-0.1) §11 |
| `chart.owner-channel` | a warning, above (§4) |
