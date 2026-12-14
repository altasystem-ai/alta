# RFC 0022: One queue of decisions, standing agreements with limits, and a budget of messages to the owner

| | |
|---|---|
| State | draft |
| Format | `alta.decisions/0.1` (new: the queue, `GET /api/decisions`); `alta.agreements/0.1` (new: standing agreements); `alta.flow/0.1` (`ask: "pick"`, `items`, `pick`, `agreeable`, new); `alta.run/0.1` (`StepRun.by`, new); `alta.event/0.1` (`decision.opened`, `decision.closed`, new in the catalog); the flows API (`AskingRow.count`; the answer's `picked`; `by` set by the server; `AskingRow.space` is RFC 0020's) |
| Issue | none (asked by the owner on 2026-12-14) |
| Authors | the maintainers |

## Problem

The owner runs several spaces on one machine (RFC 0020), each with a lead and members. Each of them may need the
owner: a review in a flow, a profile block to confirm (RFC 0021), a plan card that waits, a repair the guard may not
run alone. Today these live in four places, and none says which space it belongs to:

- the people asked by flows: `asking` rows of `GET /api/flows` (alta-flow-0.1 §12, `AskingRow { run, runTitle?,
  flow, flowTitle, key, step, item?, title, ask, to?, since }`), answered with `POST /api/flows/runs/<run>/answer`;
- the install steps to do again: `todo` of the machine's document (alta-system-1 §6), which already covers a part
  `Planned` (a plan card waiting), a repair asked by the guard, and a sign-in to give again;
- the repairs' local inbox (`GET /api/repairs` `inbox`, alta-chart-0.1 §13 "Telling");
- the profile proposals RFC 0021 adds.

Three things the owner asked for cannot be said at all:

1. **Accept part of a proposal.** The marketing agent proposes ten post ideas; the owner keeps four. A human step
   asks `review` (yes, or no with a comment), `files` or `text` (alta-flow-0.1 §5.4): a choice among items the step
   before wrote does not exist, so the agent gets "no" and a comment to parse.
2. **A standing yes with limits.** "Posts of this space need no review, three a week, until the end of January."
   The only standing yes is the repair grant (alta-chart-0.1 §13 "Grants"): one repair id of one chart, only a `safe`
   kind, no limit, no end (`expiresAt` is always `null`). Nothing like it exists for a step of a flow.
3. **Fewer messages.** Every agent with a channel may write to the owner as often as it likes. The guard is the only
   writer with a rule (once per incident, one summary a day from 08:00; alta-chart-0.1 §13 "Telling"). With four
   agents in each of three spaces, the owner's phone is the queue.

An example: the space `acme` installs the chart `social-posts` (a member). Each Monday its agent writes ideas; the
owner keeps some; the agent drafts the kept ones; the owner reviews the drafts, or lets them go under an agreement.
Today the second step is a `review` of the whole list and the third has no way to go without the owner.

## Proposal

### 1. What needs no change

- **A question an agent puts to the owner is a human step of a flow its chart ships.** The agent says one of its
  chart's events (alta-event-0.1 §7, `mcp.alta.event_emit`, served by its instance's Alta server, RFC 0020 §6); a
  flow of the chart starts on it (`on`, alta-flow-0.1 §3.1), its first step is the human step, and the next agent step
  gets the answer in its message (§5.1). The flow's files were approved at install by the part `flow.add`
  (alta-chart-0.1 §9). No new tool, no new declaration: the consent already shows the flows a chart ships and what
  starts them. This way needs Inngest: only an engine with `start.event` starts a flow on an event (alta-flow-0.1 §8),
  so on a machine without the module `flows-inngest` an agent cannot ask the owner (open question 1).
- **A plan card is a `todo`.** A part that waits for the owner's yes is `Planned`, and a todo with its step
  (alta-system-1 §6); its answer is the plan card itself (`POST /api/runs/plan`, then `run` with `agree: true`). A todo
  still closes by itself and is never ticked by hand.
- **Repair grants** (`alta.grants/0.1`) stay as they are: the standing yes of a repair. This RFC does not touch
  `decideRepair`.
- **The guard's own messages** (a stop, a todo, the daily summary of repairs) keep their rules and their channel.

### 2. The queue: `alta.decisions/0.1`

One queue per machine says what the owner is asked, every space together, each item tagged with its space. The
server builds it with one pure function (`decisionQueue(sources, previous, now)`, `core/decisions/queue.ts`) from
the sources above, writes it to `~/.local/state/alta/decisions.json` (mode 600, atomically) when a source moves (a run
saved, the machine's document written, a block proposed or settled, an agreement given or taken back; once per burst
within a second), and serves it at `GET /api/decisions`, never recomputed by the route. A page and `alta decisions`
show it; they never merge the sources themselves.

```
Decisions {
  format: "alta.decisions/0.1"
  at: ISO date                         when it was built
  target: <machine name>               alta-system-1 §5
  open: Decision[]                     oldest first
  closed: Closed[]                     the last 7 days, newest first, 200 at most
  waiting: { total, spaces: { <space id>: n } }   the open items not put aside, counted by the server (a page's
                                       count of decisions that wait, in all and by space, is read here, never counted)
  notify: Notify                       §5
}
Decision {
  id: string                           stable, from its source: step:<run>:<key>, todo:<instance>:<step> (the
                                       instance as RFC 0020 §3 writes it, machine/<chart> for the machine scope),
                                       block:<space>:<block key> (RFC 0021 §1)
  kind: "step" | "todo" | "block"      closed (DECISION_KINDS)
  space?: <space id>                   RFC 0020; absent: the machine scope
  chart?: <chart id>
  title: Text                          words of the chart: the step's title, the todo's title, the block's title
  subject?: string                     the run's title (alta-run §6), one line, 80 characters at most
  ask: "review" | "pick" | "files" | "text" | "card" | "confirm"
  count?: 1…50                         pick: how many items are proposed
  needs?: "person" | "money" | "data"  todo: alta-system-1 §6
  agreeable?: true                     a standing agreement may answer it (§4)
  since: ISO date
  reminded: 0 | 1 | 2                  how many digests named it again (§5)
  later?: ISO date                     the owner put it aside until then: no reminder before
  ref: { run, flow, key } | { chart, step } | { space, block }    where its detail is read and where it is answered;
                                       block: the block key
}
Closed {
  id, kind, space?, chart?, title, subject?
  outcome: "yes" | "no" | "picked" | "given" | "confirmed" | "declined" | "done" | "gone"
  by: "owner" | "cli" | "agreement" | "engine"
  agreement?: <agreement id>
  at: ISO date
}
```

**Where each kind comes from, and who closes it.**

| Kind | Source | `ask` | Closed by | Outcome |
|---|---|---|---|---|
| `step` | an `asking` step instance of a run that has not ended (`askingRows`, `server/flows/views.mjs`), except one that waits for a block (below) | the step's `ask` | the owner's answer (`POST /api/flows/runs/<run>/answer`, capability `flows`), `alta-flow answer` (`by: "cli"`), or a standing agreement (§4) | `yes`, `no`, `picked`, `given` |
| | | | the run ends (cancelled, failed, retried past it): the engine | `gone` |
| `todo` | a todo of the machine's document | `card` | itself, when its cause is gone (alta-system-1 §6) | `done` |
| `block` | a profile block with a proposal, or a confirmed block a current document disputes (RFC 0021 §1, §5) | `confirm` | only the owner's gesture, `POST /api/spaces/<space>/profile/<key>` (RFC 0021 §9): `confirm` or `write`, `decline` | `confirmed`, `declined` |
| | | | the proposal and the dispute are gone without that gesture (the block cleared, the space removed) | `gone` |

A newer proposal of the same block keeps its item open (same id; the page shows the newest text). A step that waits
for a block (`note: "block:<key>"`, RFC 0021 §7) is not an item of its own: the block's item stands for it, and the
step starts once the block holds. An agent never closes an item: no tool answers a step, confirms a block or agrees to
a card. A standing agreement
answers only `step` items, only `yes` (§4). The repairs' inbox stays the guard's record of what was done; what it asks
is already a todo.

**What the queue holds.** Ids, titles written in the chart or the flow, the run's title, counts, dates. Never the
items of a pick, a draft, a block's proposed text, a comment, an answer or anything an agent wrote: the detail is read
from its source (`GET /api/flows/runs/<run>` and its files, RFC 0021's profile route), with the rights that source
has. A filter by space is the server's: `GET /api/decisions?space=acme` answers the same queue with only that space's
items.

**The space of an item** is the space of the instance it comes from: the release's for a todo, the run's `space` for a
step (RFC 0020 §7 carries it on a release, a run and an `AskingRow`), the block's for a block. `AskingRow` gains
`count?` for a pick.

### 3. Accepting a subset: `ask: "pick"`

alta-flow-0.1 §4 gains:

```
Step {
  …
  ask?: "review" | "files" | "text" | "pick"    by human
  items?: <name>                         ask pick: a name an earlier step writes (in its `after`, directly or not)
  pick?: { min?: 0…50, max?: 1…50 }      ask pick: how many may be kept; default min 0, max: all
  agreeable?: true                       ask review: a standing agreement may answer it (§4)
}
```

The step named by `items` leaves in its folder one file `items.json`:

```json
{ "items": [
  { "id": "idea-1", "title": "Behind the scenes of the spring collection", "file": "idea-1.md" },
  { "id": "idea-2", "title": "Three ways to wear the linen shirt" }
] }
```

`items`: 1 to 50; `id` matches `^[a-z][a-z0-9-]{0,31}$`, once each; `title` one line, 120 characters at most;
`file` optional, a relative path of that folder (the rules of a file view, alta-flow-0.1 §12). A missing or malformed
`items.json` fails the step that wrote it (`<step instance> wrote no valid items.json under <name>`), so the owner is
never asked to choose among nothing. The page shows the titles and opens a file on demand; the queue shows only
`count`.

The answer is `POST /api/flows/runs/<run>/answer { key, picked: [<id>], comment? }` (and `alta-flow answer <run>
<step> --pick idea-1,idea-4 ["<comment>"]`). `answerProblem` refuses an unknown or repeated id, fewer than `min`, more
than `max`. The step writes `picked.json` in its first `writes` folder:

```json
{ "picked": [{ "id": "idea-1", "title": "…", "file": "idea-1.md" }], "left": ["idea-2"], "comment": "…" }
```

A step after it reads that folder like any other (alta-flow-0.1 §5.1, §5.2). With `verdict`, keeping nothing is a no:
the comment is required and the step `back` runs again (§4 "Verdicts"). The event `person.answered` carries the
number kept as a new optional fact `picked` (alta-event-0.1 §2).

### 4. Standing agreements: `alta.agreements/0.1`

A standing agreement answers **yes** to one human step of one flow of one instance, within limits, until a date.
It follows the rules of the repair grant (explicit, scoped, visible, revocable, logged; alta-chart-0.1 §13 "Grants")
and adds what a grant lacks: a space, a count and an end. It is a file of its own, so that a repair grant and its
decision function are not touched.

File: `~/.config/alta/agreements.json`, mode 600, written only by the server after the owner's gesture, atomically.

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
Agreement {
  id: ^a_[a-z0-9]{6,16}$
  space?: <space id>                    RFC 0020; with chart, it names the instance; absent: the machine scope
  chart: <chart id>, flow: <flow id>, step: <step id>
  answer: "yes"                         the only value
  limits: { uses: 1…20, per: "1d" | "7d" | "30d" }    at most `uses` answers in any window of `per`
  until: ISO date                       required; 90 days after givenAt at most
  digest: 64 hex                        sha256 of approvalText(the files of the flow's approval, alta-flow-0.1 §7,
                                        approvals.json): one line "<path> <sha256>" per file, sorted by path
  givenAt: ISO date
}
```

**When it answers.** When the queue is built and a `step` item matches an agreement (same space, chart, flow, step;
`agreeable` on the step; the digest equal to the flow's approval now; `until` not passed; fewer than `uses` answers in
the last `per`; `paused` false), the server answers it `yes` as the owner's answer would, with `by: "agreement"` kept
on the step (`StepRun.by`, below) and on the closed item. Over its limit, the item stays open and is asked as any other;
nothing waits for the window to roll.

**What can never run under an agreement.** The list of alta-chart-0.1 §13 ("What can never run under a grant")
holds as it is, and `agreementProblems` (`core/decisions/agreements.ts`, pure) adds, at the give and at each use:

- a step that is not a human `review` marked `agreeable` by the author: a `pick`, `files` or `text` asks a person to
  choose or write, and a review the author left unmarked is a check the author wants a person to make;
- a step whose run goes on, before the next human step, into a step with `spends: "service"` (a paid online service)
  or a service whose `data` the flow did not list when it was approved: no agreement pays or sends data somewhere new;
- a round after a no: a step instance sent back (`round` above 1) is asked again, whatever the agreement;
- an answer other than yes: an agreement never refuses, never comments, never picks;
- a `todo` (a plan card is its own yes; a repair has its grant), a `block` (only the owner confirms, RFC 0021), a
  sign-in, a secret, a code;
- an item of another space or another instance. An agreement never moves to another space or machine; a removed
  instance loses its agreements.

**Rules of the agreement.**

- **Explicit.** Given from the item, by the owner: "Answer yes from now on" opens the limits (uses, window, end
  date; no default is ticked), and the page sends back the digest it was shown, like an approval (alta-flow-0.1 §12).
  A chart cannot give one; `agreeable` only lets the owner offer it. There is no "allow all".
- **Scoped and void on change.** A new version of the flow, or any file of it approved again, changes the digest: the
  agreement is void, the next step instance is asked, and the owner is told once ("The agreement on … ended: the flow
  changed.").
- **Visible.** `GET /api/agreements` and `alta agreements list`: each with its space, its limits, what it answered in
  the current window and when it ends. The weekly digest (§5) says how many items agreements answered.
- **Revocable.** One gesture takes one back; `paused: true` stops them all at once. Nothing it already answered is
  undone.
- **Logged.** Each give, use, refusal and end is one line of `~/.local/state/alta/decisions/journal.jsonl` (mode 600):
  `{ at, verb: "agreement", result: "given" | "used" | "over" | "void" | "ended" | "revoked", agreement, space?, chart,
  flow, step, run?, key? }`. No comment, no item, no text.

**`StepRun.by`** (alta-flow-0.1 §6): `"owner" | "cli" | "agreement"`, on a step instance a person or an agreement
answered. The server sets it from where the answer came: the page's route (`owner`), the command line (`cli`), the
server itself (`agreement`). The `by` a page sends today in the answer's body is refused (400).

### 5. The budget of messages to the owner

One budget per machine, so per owner and across spaces: what the engine sends **outside the apps** about decisions.
The queue in the apps is read when the owner looks, and has no limit.

`~/.config/alta/system.toml`, table `[notify]`, written by the server (`POST /api/decisions/notify`,
`alta decisions notify …`), each key optional:

```toml
[notify]
per_day = 4               # messages a day about decisions, 0 to 12 (0: the apps only)
quiet = "21:00-08:00"     # owner's time zone: nothing leaves then
gap = "2h"                # at least this long between two messages
```

- **One message is a digest, never an item.** When an item opens and `gap` has passed, outside `quiet` and under
  `per_day`, one message says how many items wait, per space, by the spaces' titles (RFC 0020): "3 decisions are
  waiting: 2 for Acme, 1 for Studio." The first message after `quiet` ends is the day's digest. It goes through the
  owner's alert channel and the engine's sender (alta-chart-0.1 §13 "Telling"); with none, nothing leaves.
- **Bounded reminders.** An open item is named again in a digest at most twice: after one day, then after three
  (`reminded`). Then it stays in the queue in silence. An item put aside (`later`, at most 7 days) is not named
  before its date. A reminder is never a message of its own.
- **What a message never holds.** An agent's words, a run's title, an item's title written by a run, a comment: only
  counts, the spaces' titles and the chart's words of the oldest item.
- **Over the budget,** what is left waits for the next digest. `Notify { perDay, quiet, gap, used, next? }` in the
  queue says it, so a page shows "Next message at 08:00" without computing it.
- **Agents.** An agent asks the owner through a flow (§1), so its question is counted here; a thread between agents
  never reaches the owner (RFC 0023 §6) and is not counted. What an agent writes on a channel with the runtime's own
  tool (`channel.send`, an agent's `channel`, alta-chart-0.1 §8 and §9) does not pass through the engine and cannot be
  counted by it. RFC 0020 §8 binds the lead's channel to the space's group for the lead, and a member's to a group the
  owner made for members (`members` or `all`), else to the owner's own channel; a new warning (`chart.owner-channel`,
  below) flags a member's agent that may write to the owner directly.

The guard's messages about the machine (alta-chart-0.1 §13) are not counted and keep their rules: a machine that
stops must be said even on a full day.

### 6. Events

Two names join the catalog (alta-event-0.1 §2), computed by the engine when the queue is built, refused at
`POST /api/events` and to agents like every engine name (§6, §7):

Said with the source `decisions`; the space is the envelope's `space` (RFC 0020 §7), absent for the machine scope,
never a fact.

| Name | When | Always | May carry |
|---|---|---|---|
| `decision.opened` | an item enters the queue | `decision`, `kind`, `ask` | `chart`, `run`, `flow`, `step`, `count` |
| `decision.closed` | an item leaves it | `decision`, `kind`, `outcome`, `by` | the same, and `agreement`, `picked`, `ms` |

Facts, never content: no title, no comment, no item. `person.asked` and `person.answered` stay the run's; a flow that
waits for the owner reads its own step, and a lead that writes the weekly report counts `decision.closed` of its
space. Which events a flow of one space may start on is RFC 0020's rule (§7): a `decision.*` event of one space never
starts a flow of another space.

### 7. Routes and command line

All behind the server's token and exact Host and Origin checks.

| Route | Cap | Does |
|---|---|---|
| `GET /api/decisions[?space=<id>]` | | the queue, as last written; `404 { reason: "NoQueue" }` before the first build |
| `POST /api/decisions/later { id, until }` | | puts an open item aside, at most 7 days; 404 for an item not open |
| `POST /api/decisions/notify { perDay?, quiet?, gap? }` | | writes `[notify]`, nothing else of the file |
| `GET /api/agreements` | | `{ paused, agreements: [{ …Agreement, used, void?, ended? }], problems? }` |
| `GET /api/agreements/offer?chart=&flow=&step=[&space=]` | | `{ digest?, problems }`: the digest a give sends back, and why one may not be given |
| `POST /api/agreements/give { space?, chart, flow, step, limits, until, digest }` | `flows` | 409 `{ problems }` from `agreementProblems`, or `{ error: "changed", digest }` when the flow's approval changed since |
| `POST /api/agreements/revoke { id }`, `/pause`, `/resume` | | takes back; never needs a capability |

Answers keep their routes (flows, runs, RFC 0021). `alta decisions [--space <id>] [--json]`, `alta decisions later
<id> <1d…7d>`, `alta decisions notify [--per-day n] [--quiet HH:MM-HH:MM] [--gap 2h]`, `alta agreements list | give
<space>/<chart> <flow> <step> --uses n --per 7d --until <date> | revoke <id> | pause | resume`. A demo serves
`content/demo/decisions.demo.json` and refuses every action (403 `turned off`).

## Rules

| Id | Level | Says | Fix |
|---|---|---|---|
| `flow.ask` (widened) | error | a human step does not say what it asks (review, files, text, pick), or an agent step has `ask` | Write `"ask": "review"`, `"files"`, `"text"` or `"pick"` on a human step. |
| `flow.pick` | error | a `pick` step without `items`, `items` naming no name an earlier step writes, `min` above `max`, a pick with no `writes`, or `items` or `pick` on another step | Write `"ask": "pick", "items": "ideas", "pick": { "max": 5 }, "writes": ["kept"]`. |
| `flow.agreeable` | error | `agreeable` on a step that is not a human `review`, or on a review whose run goes on, before the next human step, into a step that `spends: "service"` | Mark only a review whose next steps spend no paid service, or remove `agreeable`. |
| `chart.owner-channel` | warning | in a space chart that gives roles (`space.roles`), an agent that does not hold the role `lead` (a member, RFC 0020 §4) allows `channel.send`, has a `channel` or lists `permissions.channels` | Let the lead speak to the owner; ask through a flow's human step. |
| `agreements.schema`, `agreements.agreement`, `agreements.digest` | error | the file: its schema; an agreement's shape, an `until` past 90 days, an answer other than yes, an unknown instance, flow or step, a step that is not agreeable; a digest that no longer matches | Give agreements from the queue, never by hand; take back the one named. |
| `decisions.format`, `decisions.key`, `decisions.status`, `decisions.id` | error | the queue file: a field's shape, an unknown key, a value outside its closed list, an id that does not match its kind or appears twice | Built by the server only: report it. |

Each rule has its fix and its anchor on the errors page (`packages/sdk/src/rules.ts`); `alta lint` detects the two
files by `schema` and `format`. A file that fails `checkAgreements` is never used: every step is asked, and the server
refuses to write over it (409) until the owner repairs or removes it, as for grants.

## Compatibility

- **Additive for charts and flows:** `pick`, `items`, `agreeable` are optional; a flow without them is unchanged. A
  reader of an older version refuses the keys (`flow.unknown-key`): a chart that ships such a flow sets
  `requires.alta`. No older reader is supported.
- **Not a widening.** `agreeable` gives the owner a choice and changes nothing by itself; a new version that adds it
  needs no consent again. A flow that changes voids the agreements on it (§4).
- **The answer route changes:** `by` from the body is refused; the server sets `StepRun.by`. Runs kept before have no
  `by`, read as "not said". No shim.
- **The event catalog grows** by two names; `person.answered` may carry `picked`.
- **An existing install:** no agreements file (none given), `[notify]` absent (the defaults above), the queue built at
  the server's first start from what exists. On a machine of one space (RFC 0020), every item carries the space
  `default` and the page shows no grouping.
- **The flows API:** `AskingRow` gains `count?` (and `space?`, RFC 0020 §7). The flows console keeps its rows; the
  queue is the owner's one list.

## Security and privacy

- **Nothing new runs from a yes.** A `step` answered lets the run go on with steps the owner approved at install; a
  todo's yes is its own plan card; a block's confirm writes a block. An agreement adds no executor, no tool, no
  capability, and its floor is the grant's (alta-chart-0.1 §13) plus §4.
- **A malicious author** may mark every review `agreeable`: the owner still gives each agreement, bounded in count
  and time, and never past a paid service or a new destination of data. A longer `items.json` (more than 50 items, a title
  over 120 characters) is refused and fails the step that wrote it; its titles are shown as text, never as markup, and never leave the machine.
- **No content in the queue, the events or the messages:** the queue holds the chart's words and counts; a message to
  the phone holds counts and spaces' titles. An agent cannot put words on the owner's phone through the queue.
- **Spaces stay apart.** An item, an agreement and an event carry their space; an agreement answers only its own
  instance; a `decision.*` event never starts another space's flow. An agent reads no queue: no tool lists it.
- **Who answers.** The answer routes need the server's token, which any program of the owner's account can read
  (`server/lib/handshake.mjs`): an agent allowed `shell.run` could call them as the owner. This RFC does not make that
  worse, and `by` tells a page (`owner`) from the command line (`cli`); a stronger proof of the owner's gesture is an
  open question.

## How it is shown

The words address nobody (no "you", no "tu", no "vous"), in English and French, with no engine word.

- The list: "Decisions" / « Décisions »; "3 waiting" / « 3 en attente »; grouped by space: "Acme · 2" / « Acme · 2 »;
  "Nothing waiting." / « Rien en attente. »
- A row: "Review: Drafts for week 51" / « Relire : Brouillons de la semaine 51 »; "Choose among 10 ideas" /
  « Choisir parmi 10 idées »; "Confirm: Brand voice" / « Confirmer : Ton de la marque »; a todo by its own title.
- A pick: "Keep the ones that go ahead. The others are set aside." / « Garder celles qui continuent. Les autres sont
  mises de côté. »; the button "Keep 4" / « En garder 4 »; "Keep none" / « N'en garder aucune ».
- Later: "Later" / « Plus tard », then "1 day", "3 days", "7 days" / « 1 jour », « 3 jours », « 7 jours ».
- An agreement, offered on an agreeable review: "Answer yes from now on for this step" / « Répondre oui désormais à
  cette étape »; its limits: "At most 3 times every 7 days, until 31 January." / « Au plus 3 fois tous les 7 jours,
  jusqu'au 31 janvier. »; below: "Never covered: payments, sign-ins, removals, changes to a chart." / « Jamais
  couvert : paiements, connexions, suppressions, changements d'un chart. »; "Can be taken back at any time." /
  « Révocable à tout moment. »
- Answered by one: "Answered yes by an agreement (2 of 3 this week)." / « Oui, par un accord (2 sur 3 cette
  semaine). »; at its limit: "The agreement's limit is reached: asked as usual." / « Limite de l'accord atteinte :
  demandé comme d'habitude. »
- A message outside the apps: "3 decisions are waiting: 2 for Acme, 1 for Studio." / « 3 décisions en attente : 2
  pour Acme, 1 pour Studio. »; a reminder inside it: "Waiting for 3 days: Review (Acme)." / « En attente depuis
  3 jours : Relire (Acme). »
- The setting: "Messages outside the apps: at most 4 a day, none between 21:00 and 08:00." / « Messages hors des
  apps : 4 par jour au plus, aucun entre 21 h et 8 h. »; "Next message at 08:00." / « Prochain message à 8 h. »

## Alternatives

- **Do nothing.** Each app merges the flows' rows, the todos and the blocks itself: forbidden (a page never computes
  the machine's state), and the space would be guessed.
- **Put the queue in `alta.system/1`.** The machine's document is the present of the charts' objects, written each
  guard round and when a release changes; a person's step opens and closes between rounds, and the queue needs
  `closed` and `notify`, which are not state of an object. The todo stays there, as the queue's source.
- **A tool for agents to ask the owner (`decision.ask`) with declared `asks` in a chart.** Lighter for an author than
  a flow, and it works without Inngest. Alta's server already knows the space and the instance that call it (RFC 0020
  §6). Not chosen for now: it needs a new declaration, a new store of agents' words and an answer path back into an
  agent's session, which a flow already has. Open question 1.
- **Extend `alta.grants/0.1`** with agreements. The grant has no space, no limit and no end, and `decideRepair`
  reads it; mixing two kinds in one file would change the repair path for nothing.
- **Count every message an agent sends.** The runtime's channel tool does not pass through the engine; counting it
  needs each adapter to proxy channels. Left to an open question.
- **`owner.ask`** (alta-runtime-0.1 §6): an inner tool that asks within the turn, mapped by Hermes only (`clarify`);
  it is synchronous and leaves no item. It stays for a conversation.

## Implementation and examples

`core/decisions/queue.ts` (`decisionQueue`, `checkDecisions`), `core/decisions/agreements.ts` (`agreementProblems`,
`checkAgreements`, `agreementDue`), `core/decisions/notify.ts` (the digest, `nextMessage`, reminders),
`core/flows/flow.ts` (`pick`, `items`, `agreeable`, `flow.pick`, `flow.agreeable`), `core/flows/run.ts` (`StepRun.by`),
`core/flows/pick.ts` (`items.json`, `pickProblem`, `picked.json`; `server/flows/execute.mjs` `answerProblem` calls it),
`core/charts/owner-channel.ts` (`chart.owner-channel`), `docs/standards/alta-decisions-0.1.md`, `core/events/events.ts` (the two names, `picked`), `server/decisions/` (build, store,
agree, notify through `pulse.py tell`), `server/routes/decisions.mjs`, `server/flows/views.mjs` (`space`, `count`),
`server/routes/flows.mjs` (`by`), the SDK (rules, schemas `alta.decisions`, `alta.agreements`), the CLI. Example:
`examples/flow/weekly-posts` (ideas, a pick, drafts, an agreeable review). Tests: `tests/decisions.test.ts`,
`tests/agreements.test.ts`, `tests/flows-pick.test.ts`, with a temporary `HOME` and a fake clock.

This RFC assumes from RFC 0020: the space id, a space's title, the space carried on a release, a run, an `AskingRow`
and an event's envelope (§7), the instance `<space>/<chart>` (§3), roles lead and member (§4), the channel groups
(§8), a machine of one space `default`, removal (§10), and the rule that keeps events of one space from starting
another space's flow. From RFC 0021: a block's states and key, the route `POST /api/spaces/<space>/profile/<key>`
that confirms, writes or declines, disputes of a block (§5), a step that waits for a block (§7), and the events
`knowledge.block.proposed`, `knowledge.block.confirmed`, `knowledge.block.declined`.

## Open questions

1. **Should an agent ask the owner without a flow?** A flow needs `start.event`, which only Inngest has
   (alta-flow-0.1 §8): without it, a chart's question cannot start. Recommended: not in this RFC; the space and the
   instance of the caller are known (RFC 0020 §6), so a later RFC may add an Alta tool `decision.ask` over a chart's
   declared asks, served by the instance's Alta server, with the same kinds, the same queue and the same budget.
2. **May an agreement answer a pick?** "Keep all, at most 3" is a natural rule. Recommended: not in the first version;
   a pick is a choice a person makes.
3. **Should the guard's messages share the budget?** Recommended: no; share the quiet hours only, and only for the
   daily summary (a stop is said at once).
4. **A proof of the owner's gesture.** Recommended: the answer routes and `agreements/give` accept the app's frame only
   (its exact Origin and a session token the app holds, not the handshake file's), and the command line asks for the
   owner's confirmation on the terminal; `by` says which.
5. **Can a lead see its space's queue?** For the weekly report, a read-only tool scoped to the agent's space by its
   instance's token (RFC 0020 §6). Recommended: yes, with open question 1, counts and titles only, for the lead.
6. **Counting agents' own channel messages.** Recommended: an optional adapter verb that reports messages sent to the
   owner's channels, counted against `per_day` as information first, enforced later.

## Changes during comment

Wave 1 (the format layer) was implemented on 2026-12-14; the code differed from the text in these places, and the text
above now says what was built:

- **A step's `ref` names its flow:** `{ run, flow, key }`, not `{ run, key }`. The events' `flow` fact (§6) and the
  match of an agreement (same space, chart, flow, step, §4) need the flow, and a run id alone does not give it without
  reading the run.
- **`chart.owner-channel` warns only in a chart that gives roles (`space.roles`).** As first written, every agent or
  team chart with a channel was a "space chart" with no lead, so every single agent with a channel was warned, and the
  repository's example charts failed `alta lint --strict`. A chart that gives no role is installed as before (its
  channel binds to the owner's own, RFC 0020 §8). `permissions.channels` counts too, beside `channel.send` and `channel`.
- **`answerProblem` is not in `core/flows/run.ts`:** it lives in `server/flows/execute.mjs`. The pure rules of a pick
  are in `core/flows/pick.ts` (`itemsProblems`, `readItems`, `itemsError`, `pickProblem`, `pickedOf`, `pickOutcome`);
  calling them from `answerProblem`, the routes and `alta-flow answer --pick` is wave 2.
- **A long `items.json` is refused, not cut** (Security), so that §3's "1 to 50" and "a malformed file fails the step"
  hold; `file` is relative to the folder of the step that wrote the file (`idea-1.md`, not `ideas/idea-1.md`).
- **The digest is defined:** the sha256 (hex) of `approvalText`, one line `<path> <sha256>` per approved file, sorted.
- **The budget:** `quiet` with equal ends means no quiet hours; `gap` is 1m to 24h; an item put aside is not counted in
  a digest until its date; `Notify.next` is absent when nothing waits for a message.
- **`decision.*` names join `saidByEngine`** (refused at `POST /api/events` and to agents, as §6 says).
- **"Spends on a paid service"** (`flow.agreeable`, §4) is the step's `spends: "service"`, or, when the step says no
  `spends`, the `spends: "service"` of the service it calls.
- The page is `docs/standards/alta-decisions-0.1.md` (both formats and the budget); the pick, `agreeable` and
  `StepRun.by` are in alta-flow-0.1, the two events and `picked` in alta-event-0.1.

Wave 2 (the server, the engines, the command line) was implemented on 2026-12-14; it changed these places:

- **`by` is told from where the answer came by `Sec-Fetch-Site`.** The flows route and `alta flow answer` are both
  HTTP with the token and an Origin; a page of a browser always sends `Sec-Fetch-Site` and cannot take it off, so the
  server sets `owner` when it is there and `cli` otherwise; `alta-flow answer` sets `cli` itself, an agreement
  `agreement`. `alta flow answer --by` is gone (its `by` would be refused). Not a proof of the gesture (open question 4).
- **`GET /api/agreements/offer`** joins the routes: the page and `alta agreements give` read there the digest a give
  sends back (and why an agreement may not be given on the step), since `/api/flows/<id>/digests` gives only the files
  of an approval and nothing for a flow that needs none.
- **The digest of a flow that needs no approval** (no script, no `on`) is over every file of its folder, so that a new
  version still voids an agreement; a flow with a file waiting for approval has no digest.
- **Who answered and how reaches the build through `answered.jsonl`** (`~/.local/state/alta/decisions/`), written by
  whatever took the answer: a review's no sends the step back and leaves nothing of the answer on the step, so the run
  alone cannot say it.
- **"The owner is told once" when an agreement is void** is the agreement shown `void` in `GET /api/agreements` and one
  `void` line of the journal; no message of its own leaves the machine (it would be outside the budget).
- **A run of an older version of the flow** than the one agreed is asked as usual, even when the digest matches now.
- **`person.answered`'s `picked`** is read from the pick's note (`<kept> of <proposed> kept`, `pickNote`, `keptOf`).
- **The space of a step item** is the run's `space`, when the run carries it (RFC 0020 §7); the queue and `AskingRow`
  take it as it is.
- **`alta decisions notify --interval 2h`**, not `--gap`: the command line's words stay clear of the word the help
  test keeps out of an author's view; the key of `[notify]` and of the route stays `gap`.

Merged with RFC 0024 (a step's `each` over a list another step writes), which names the same file:

- **One `items.json`, one grammar.** A list (`listItems`, `core/flows/flow.ts`) and a pick's items (`itemsProblems`,
  `core/flows/pick.ts`) are the same file in the folder of a name: `{ "items": [{ "id", "title"?, "file"? }] }`, each
  id a name (`^[a-z][a-z0-9-]{0,31}$`, once each), `file` a relative path of the folder. The pick's id was
  `^[a-z0-9][a-z0-9-]{0,63}$`; it takes the list's grammar, because a list's id names a folder of the run
  (`work/<name>@<id>/`), so that one file can be both picked from and gone through. A pick keeps its own bounds on top:
  1 to 50 items, each with a title; a list takes 0 to 100, titles optional.

Wave 3, spaces:

- **Removing a space ends its agreements.** `POST /api/spaces/<space>/remove` ends every standing agreement of that
  space (journaled `ended`), even one an instance's removal left, and the next build of the queue closes the open
  decisions whose source is in a space no longer on the machine as `gone`.
