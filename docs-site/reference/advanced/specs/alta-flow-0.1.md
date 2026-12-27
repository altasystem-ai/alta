---
title: "alta.flow/0.1: a flow of work"
type: "reference"
---

# alta.flow/0.1: a flow of work

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-flow-0.1.md"><code>docs/standards/alta-flow-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/flows/flow.ts`](/reference/advanced/core-api/flows-flow) (types, `checkFlow`, `flowWarnings`), [`core/flows/run.ts`](/reference/advanced/core-api/flows-run) (`alta.run/0.1`: the run and the
only rules that move it), [`core/flows/pick.ts`](/reference/advanced/core-api/flows-pick) (a pick's `items.json`, its answer and `picked.json`, §5.4), [`server/flows/`](https://github.com/altasystem-ai/alta/tree/main/server/flows) (the doers, the store, the local engine, the `alta-flow` command),
`runners/inngest/` (the same rules on Inngest), [`server/routes/flows.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/flows.mjs) and [`server/flows/views.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/views.mjs) (the API, §12),
[`docs/standards/schemas/alta.flow.schema.json`](https://github.com/altasystem-ai/alta/blob/main/docs/standards/schemas/alta.flow.schema.json). Tests: [`tests/flows.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/flows.test.ts), [`tests/flows-inngest.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/flows-inngest.test.ts),
[`tests/flows-api.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/flows-api.test.ts). Examples: [`examples/flow/translate-review`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/translate-review), [`examples/flow/course-localization`](https://github.com/altasystem-ai/alta/tree/main/examples/flow/course-localization). Demo:
[`content/demo/flows.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/flows.demo.json), built by [`scripts/flows-demo.mjs`](https://github.com/altasystem-ai/alta/blob/main/scripts/flows-demo.mjs). Proposals: RFC 0006 (`rfcs/0006-flows.md`), RFC 0010
(`rfcs/0010-flows-console.md`: the flows on the machine, `title`, `to`, the API), RFC 0011 (`rfcs/0011-inngest-engine.md`:
the engines are Inngest and the local one), RFC 0013 (`rfcs/0013-events.md`: events, `on`, a refusal), RFC 0024
(`rfcs/0024-each-over-a-list.md`: a step per item of a list a step writes).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project
and is announced in the changelog.

An Agent Chart ([alta-chart-0.2](alta-chart-0.2)) installs agents and proves they are there. A **flow** says how
one piece of work (a course, a video, a report) goes from its inputs to its outputs through several steps: who does
each step (an agent, a script, a person), what it reads and writes, where someone says yes or no, and where a no sends
the work back. A flow names no runtime and no engine:

- its **agents** run on the runtime their chart is bound to (OpenClaw, Hermes, any adapter of
  [alta-runtime-0.1](alta-runtime-0.1)), reached by the verb `send`;
- the flow runs on an **engine** that follows the run rules of §6: Inngest (`runners/inngest/`) on an installed
  machine, and the local engine of this repository, with no dependency, for offline use, a first try and tests. Both
  run a flow the same way (§8). The flow file and the run rules are the contract; the engine is not.

## 1. Words

| Word | Meaning |
|---|---|
| flow | the folder and its `flow.json` |
| input | what a person gives to start a run: a file, files, a text, a choice, choices |
| step | one stage of the work, done by an agent, a script or a person |
| instance | one run of a step; a step with `each` has one instance per item (`translate@en`) |
| list | the items a step found and wrote (`items.json`), for the steps that run once per item of it |
| name | what a step writes and another reads (`draft`, `video-out`): a folder of the run |
| verdict | a step that says yes or no; a no sends the work back to an earlier step, with a comment |
| round | how many times a step was sent back, plus one |
| run | one piece of work going through the flow (`alta.run/0.1`) |
| engine | what moves runs: starts steps, waits for people, keeps the run |

## 2. Layout on disk

```
<id>/
  flow.json            required
  README.md            for people; never parsed
  briefs/<step>.md     the instructions of an agent step, or what a person is shown
  scripts/…            the programs of script steps (.mjs, .js, .py, .sh) and the files they import
```

JSON, UTF-8, no comments; `"$comment"` is allowed, and ignored, on the flow, an input, a
trigger, a service, a step, an event of `emits` and a `phone`; nowhere else. Paths are relative, with `/`, never `..`.

## 3. The flow

```
Flow {
  schema: "alta.flow/0.1"
  id: ^[a-z][a-z0-9-]{1,40}$
  version: semver
  title: Text, summary?: Text            Text: { en, fr?, … }
  chart?: <chart id>                     the chart whose agents do the agent steps
  inputs: { <name>: Input }
  on?: Trigger[]                         1 to 8: the events and the times that start a run without a person (§3.1)
  services?: Service[]
  steps: Step[]                          1 to 64
  outputs?: <name>[]                     what the run delivers
  requires?: Requires                    the blocks of the space's profile a run waits for (§3.2)
  skills?: <name>[]                      names steps write that are skill folders the machine keeps (below)
}
Input {
  kind: "file" | "files" | "text" | "choice" | "choices"
  label: Text, hint?: Text
  required?: boolean                     default true; an input left out is "absent" for `when`
  accept?: string[]                      file, files: extensions, lower case, no dot
  choices?: { id, label: Text }[]        choice, choices
}
Trigger {                                an event, or a schedule: one of the two
  event?: <event name>                   a name of the catalog of alta-event-0.1, custom.<name>, or a chart's
                                         event chart.<chart id>.<name>
  schedule?: <cron>                      five fields, minute hour day month weekday: "0 8 * * 1-5"
  tz?: <time zone>                       of the schedule: "Europe/Paris"
  when?: { <fact>: string | number | boolean }   only an event that holds these facts, each one equal
  inputs?: { <name>: string | string[] | { from: <fact> } }   what the run starts with, per input
  batch?: { max: 2…100, wait: Duration (1s to 60s) }   one run for several events
  quiet?: Duration (1s to 7d)            one run once no such event came for this long, with the last one's facts
  limit?: { runs: 1…1000, per: Duration, over?: "wait" | "drop" }   at most `runs` starts per `per`
  key?: <fact>                           each value of this fact has its own quiet, limit and batch
}
Service {                                an online service a step calls (an external API)
  id, title: Text
  hosts: string[]                        host names, no scheme, port or path
  data: ("prompts" | "files" | "messages" | "media")[]   what leaves the machine
  secret?: ^[A-Z][A-Z0-9_]{1,63}$        the NAME of the secret the step gets in its environment; never its value
  spends?: "none" | "model" | "service"
  limit?: { atOnce: 1…64 }               how many steps may call it at the same time
}
```

Names (`<name>`: inputs, what steps write) and step ids match `^[a-z][a-z0-9-]{0,31}$`; a step id is never an input's
name.

**A skill the run delivers (`skills`).** A name of `skills` is written by one step with no `each`: its folder holds a
`SKILL.md` and the text files beside it. When the run ends `done`, the engine itself (never a step) checks each folder
and keeps it in the machine's store of skills, as a new revision of the skill its `SKILL.md` names
([alta-skill-0.1](alta-skill-0.1)); the run then lists them in `skills` (§6). A folder that cannot be kept (no
front matter, a file that is not text, a link, too large) ends the run `failed` with the reason; what the steps wrote
stays in the run's folder. A name whose step was skipped is not kept. The same run never adds two revisions. Nothing
is given to an agent by a flow: that is the executor `skill.give`, with the owner's agreement.

### 3.2 Waiting for the profile of a space (`requires`)

A flow, or an agent step, may wait for blocks of the profile of its space ([alta-knowledge-0.1](alta-knowledge-0.1)
§7):

```
Requires { blocks: { <block>: "proposed" | "confirmed" } }   1 to 8; proposed means at least proposed
```

The blocks are ones the flow's `chart` declares or reads (`knowledge`, alta-chart-extensions-0.2 §9): its id, or `<chart id>/<id>`
for a chart block. A flow with `requires` names its `chart`; a step's `requires` is on an agent step only
(`flow.requires`). A flow whose requirement does not hold does not start: a person's start is refused with one line
per block ("Waits for the block offer to be confirmed." / « Attend que le bloc offer soit confirmé. »); a start by an
event or a time starts nothing and says why in the server's log of triggers. A step whose requirement does not hold
when it would start is `asking` (§6) with `block: "<key>"`, and starts once the block holds. Every engine reads
the profile through the same pure function, `blocksHold` ([`core/knowledge/profile.ts`](/reference/advanced/core-api/knowledge-profile)).

```json
"requires": { "blocks": { "offer": "confirmed", "voice": "proposed" } }
```
### 3.1 Starting on an event (`on`)

A flow starts when a person starts it. With `on`, it also starts by itself when an event of the machine
([alta-event-0.1](alta-event-0.1)) happens: a recording was transcribed, an agent refused its work, another run
ended.

```json
"on": [
  { "event": "audio.transcribed", "when": { "lang": "fr" },
    "inputs": { "memo": { "from": "file" }, "kind": "voice" } }
]
```

- `event` is a name of the catalog, a `custom.<name>`, or an event a chart declares, `chart.<chart id>.<name>`
  (alta-chart-extensions-0.2 §9); `when` and `from` name facts that event carries (any short key for a `custom.` or a chart's
  event: the flow's file does not know which charts a machine has).
- `inputs` gives the run its inputs: a value written in the flow, or `{ "from": "<fact>" }` to take a fact of the
  event. A `file` input takes a path from the event only (never a path written in the flow); the file is copied into
  the run as at any start. Every required input is given; an event that does not give one starts nothing.
- **`batch`: one run for several events.** The run starts once `max` events came, or `wait` after the first one,
  whichever comes first, with the events that may start it. An input of kind `files` or `choices` given `from` gets
  the fact of every event, each value once, in the order they came (five recordings: five files); an input that takes
  one value gets the first event's. The run's `cause` names the first event and says how many there were (`events`).
- **`quiet`: wait for the end of a burst.** The run starts once no event of the trigger came for that long, with
  the facts of the last one: thirty saves of the same file start one run, after the last save. Never with `batch`
  (a batch keeps every event, `quiet` keeps the last).
- **`limit`: no more than so many starts.** At most `runs` runs start per `per` (1s to 7d). The events beyond wait
  their turn, oldest first (`over: "wait"`, the default), or start nothing (`over: "drop"`, with `per` of 24h at
  most, never with `batch`).
- **`key`: one count per value.** With `"key": "customer"`, each customer has its own `quiet`, its own `limit` and
  its own `batch`. The key is a fact of the event.
- **`schedule`: a time instead of an event.** `{ "schedule": "0 8 * * 1-5", "tz": "Europe/Paris", "inputs": { … } }`
  starts a run at 8:00 from Monday to Friday. Five cron fields (numbers, names, `*`, lists, ranges, steps); a value a
  field cannot hold and a time zone there is not are refused, since such a flow would never start. The
  inputs are values written in the flow, so a flow that needs a file does not start at a time. The run's `cause`
  names the event `schedule`. None of `when`, `batch`, `quiet`, `limit`, `key` goes with it.
- **The owner approves it.** A flow with `on` is approved as a flow with scripts is (§7), scripts or not, and any
  change asks again: nothing starts work on the machine without the owner's yes.
- **Loops end.** The run keeps `cause: { event, id, depth }` (§6). An event of a run of this flow never starts it
  again, and after five runs that started one another, nothing more starts (`fromEvent` of [`core/flows/run.ts`](/reference/advanced/core-api/flows-run)).
- **An engine listens, or nothing does.** Only an engine with the capability `start.event` (§8) starts runs on events
  and at times, and holds `quiet`, `limit` and `key`:
  Inngest does, with one function per trigger (§8.2); the local engine does not. A flow with `on` is still started
  by a person on any engine.

## 4. Steps

```
Step {
  id, title: Text
  by: "agent" | "script" | "human"
  agent?: <agent id of the chart>        by agent
  brief?: "briefs/<step>.md"             by agent: required; by human: what the person is shown
  run?: "scripts/<file>.mjs|.js|.py|.sh" by script
  ask?: "review" | "files" | "text" | "pick"   by human
  items?: <name>                         ask pick: a name an earlier step writes (in its `after`, directly or not)
  pick?: { min?: 0…50, max?: 1…50 }      ask pick: how many may be kept; default min 0, max all
  agreeable?: true                       ask review: a standing agreement of the owner may answer it
                                         (alta-decisions-0.1 §3)
  to?: Text                              by human: who is asked ("the client"); shown to people, never read by an engine
  service?: <service id>                 by agent or script: the online service it calls
  after?: <step id>[]                    what must be done (or skipped) first
  each?: <input of kind choices> | <name a step writes>   one instance per chosen item, or per item of a list
  partial?: true                         a join (no `each`, right after a step with `each`): it goes on without the
                                         items whose steps failed for good
  when?: { input, is: "given" | "absent" }   on an input with required: false
  reads?: <name>[]                       inputs, or what a step before it writes
  writes?: <name>[]                      each name is written by one step only
  verdict?: { back: <step id>, max?: 1…10 (default 3) }
  retry?: { times: 0…5, wait?: Duration }    by agent or script
  emits?: Emit[]                         1 to 4: the events said when the step is done
  needs?: RuntimeCapability[]            by agent: alta-runtime §2.1
  tools?: AltaTool[]                     by agent: alta-runtime §6, the tools it must be allowed for this step
  spends?: "none" | "model" | "service"
  timeout?: Duration                     90s, 30m, 2h, 7d, 24d at most (`retry.wait` too); default 1h for an agent or a script
  requires?: Requires                    by agent: the blocks it waits for before it starts (§3.2)
  phone?: Phone                          by agent: the one phone the agent drives during the step (§4.1)
}
Phone {
  node: <the phone's id or name> | { from: <a text or choice input> } | { item: <key> }
                                         item: a key of the step's item, in the list its `each` names
  apps: <Android package id>[]           1 to 8: where the agent may act
  acts?: 1…200                           how many acts the step lends; default 40
  covers?: <name>                        a name of `reads` holding covers.json: the only texts it may type
  files?: <name>                         a name of `reads` whose videos and pictures go in the phone's gallery first
}
Emit {
  event: chart.<chart id>.<name> | custom.<name>      never a name of the catalog: the engine says those itself
  data?: { <fact>: string | number | boolean | { from: <input> } }
}
```

**Three kinds of step, one contract.** An agent step thinks with a mind (the LLM steps); a script step runs code of
the flow's folder (transcoding, a file format, a call to an online service); a human step waits for a person. Each
reads names and writes names; the engine never looks inside what they write.

- **Order.** A step starts when every step of its `after` is done or skipped. `reads` must name inputs or names written
  by a step that comes before it (in its `after`, directly or not). `after` has no cycle: going back is a verdict.
- **Items.** A step with `each: "languages"` runs once per chosen language, as `translate@en`, `translate@nl`, …; it
  writes `work/<name>@<item>/`. A step of the same `each` after it waits for the same item only; a step without `each`
  after it waits for every item (a join) and reads one folder per item.
- **A list a step writes.** `each` may also name what an earlier step writes: that step found the items (the books
  on a subject, the pages of a site, the invoices of a month), and the steps after it run once per item, as with a
  chosen input. The step that writes the list is an agent's or a script's, runs once (no `each` of its own) and comes
  before; it leaves `items.json` in the folder of that name, with whatever else it writes there:

  ```json
  { "items": [ { "id": "tao-of-health", "title": "The Tao of Health" }, { "id": "eight-brocades" } ] }
  ```

  At most 100 items (a list with none is a list too); each `id` matches `^[a-z][a-z0-9-]{0,31}$` (it names a folder of the run:
  `work/<name>@<id>/`), each once; `title` is one line of 120 characters at most, shown to people in place of the id;
  `file`, optional, a relative path of that folder (the rules of a file view, §12). A pick reads the same file
  (§5.4), with its own bounds on top: 1 to 50 items, each with a title, and no other key.
  An item of a list no pick reads may carry other keys (an author, a year): they are the flow's own, read by its steps,
  never by the engine.
  A step done without that file, or with a file that is not such a list, failed (a retry, or a round more, may write
  it right). The run keeps the list in `lists` (§6); until it is written, the steps of its items have no instance and
  what comes after them waits. An empty list, or a list whose step was skipped, gives them no instance: what comes
  after goes on. A step of a list reads the list's folder like any name (`reads`), to find what its item is. A
  verdict that sends the work back to the step that writes the list, or before it, takes the items' instances away:
  the step writes the list again, and they start again from the new one. A step of a list sends work back only to a
  step of the same list (`flow.each`).
- **Skipping.** A step whose `when` does not hold is skipped at start (`transcribe` when a script was given); a step
  after it does not wait for it, and a name it would write is left out of what a reader gets.
- **Verdicts: the loop back.** A step with `verdict` says yes or no. On no, the step `back` (the same item) runs again,
  one round more, with the comment; it and every step after it go back to waiting and run again. After `max` rounds
  without a yes, that instance fails (below). A human `review` always has a verdict; `back` is never a review. A step that is sent back
  sees every comment of the earlier rounds. When `back` was skipped, nothing can be done again: the step that said no
  fails, with its comment.
- **Retry.** A failed agent or script step is tried again `retry.times` times, `retry.wait` apart, then it fails.
  A failure no retry can fix (a missing secret, a missing file of the flow) fails at once.
- **An account at its limit.** When what an agent thinks with says that its account is at a limit until a time, nothing
  of the work went wrong: the instance goes back to `waiting` with `until`, and begins again by itself, at that time at
  the latest. A limit may be lifted before the end it announced: one waiting step of the run asks again sooner, after an
  eighth of the time left (ten minutes at least, two hours at most), and once an agent has worked the others begin at once. It is
  not a failed try, whatever `retry` says, and `error` holds what was said. The other steps go on. The end is read in the
  words of the agent's program, the same however the agent is reached: Claude Code ("resets 5:10pm (Asia/Bangkok)"), Codex
  ("try again at Dec 27th, 2026 3:05 PM"), Antigravity and Gemini ("Resets in 3h32m36s"), a runtime's own sentence for any of
  them ("retry in 4 hours (Dec 26, 2026, 6:42 PM GMT+7)"). A limit that says no end is asked again half an hour later.
- **What a try cut short wrote is kept.** When an instance goes back to `waiting` with `until`, `cutAt` keeps when that try
  began (the first of the round). The files written since stay: the next try is told of them (§5.1), and they count as what
  the step wrote, so a step whose files were complete ends without writing them again. The steps already done never run again.
- **An agent at its cap of the day.** When the engine holds a message back because the agent, or its space, reached its
  cap of messages of the day (alta-activity-0.1 §3), the same holds, with `until` the start of the owner's next day. A
  cap of 0 is lifted by no day: the step fails at once.
- **A service out of reach.** When what an agent thinks with says that its service cannot be reached (the Internet is cut),
  the same holds: the instance goes back to `waiting`, with `until` five minutes later, as many times as it takes. It is
  said in `error`, and the run is stopped like any other.
- **A failure holds back only what waits for it.** An instance that fails for good leaves the steps after it waiting;
  everything else goes on: the other items, the other branches, and the people asked still answer. The run's `error`
  is the first failure, at once, and `failedStep` the instance it comes from; the run becomes `failed` when nothing else runs, can start or waits for a person.
  With `each: "languages"`, one language that fails never stops the others.
- **A join that goes on without what failed (`partial`, RFC 0061).** A step after every item waits for all of them, so
  one item that fails for good holds it back. With `"partial": true` the join starts once every item is done or lost
  (one of its steps failed for good, so nothing more of it can be done), as long as one is done; with none left, the
  run fails as before. The items lost are not in what the join reads, and it is told which and why (§5.1, §5.2: `left`).
  The run then ends `done`, and the failed instances stay in its state with their errors, for people to see. `partial`
  is `true` only, on a step with no `each` that comes directly after a step with one (`flow.partial`).
- **Saying an event.** A step with `emits` says each of its events once it is done (never when it fails, never for a
  skipped step; a step with `each` says them once per item). A fact is a value written in the flow, or
  `{ "from": "<input>" }`: a text or choice input of the run, or the step's own item with the input or the list of its `each`;
  never a file, never what a step wrote (an event holds facts, not work). The engine adds `run`, `flow`, `step` and
  `depth`, so a flow that starts on the event (§3.1) is never the one that said it, and loops end. A chart's event is
  kept only while a chart that declares it is installed, with the facts it lists
  ([alta-event-0.1](alta-event-0.1) §2); an event that cannot be said never stops the run.
- **Services.** A step that calls an online service names it: the service says the hosts and what leaves the machine,
  and the engine gives the step the service's secret, and only that one, in its environment.
- **A service's limit.** With `limit.atOnce`, at most that many steps call the service at the same time, over every
  run of the flow on the machine: an account that allows two calls at once is never asked for a third. A step whose
  turn has not come stays `waiting`; its `timeout` starts when it runs. Both engines hold the limit (§8). Without
  `limit`, nothing is held back.

### 4.1 A step that drives a phone (`phone`)

Proposal: RFC 0036 (`rfcs/0036-phones.md`). An agent step may drive **one phone** paired to the runtime
([alta-runtime-0.1](alta-runtime-0.1) §3.3), through the engine's guards only:

```json
{ "id": "post", "title": { "en": "Post the video", "fr": "Publier la vidéo" }, "by": "agent", "agent": "social",
  "brief": "briefs/post.md", "after": ["approve"], "reads": ["caption"], "tools": ["phone.see", "phone.act"],
  "phone": { "node": { "from": "phone" }, "apps": ["com.example.video"], "acts": 40, "covers": "caption" },
  "timeout": "20m" }
```

- **The tools.** The step names `phone.see` and `phone.act` in `tools`, and only a step with `phone` names them
  (`flow.phone`). Both are served by Alta's own server of the instance (alta-runtime §6); the agent's chart allows
  them, and they are floor tools.
- **The lease.** When the step starts, the engine writes a lease for the agent of its instance (its space, its chart,
  its agent): the phone, the apps, the acts left, the texts of `covers`, the run and the step's instance, until the
  step's `timeout`. It removes the lease when the step ends, whatever the outcome. A lease holds while its run says the
  instance runs. One lease per agent and one per phone at a time: a step whose agent or phone is already lent fails
  that attempt (`retry` may try again). `phone.see` and `phone.act` answer only under a lease.
- **One act per look.** Every act names the look it was drawn from (`snapshotId`), the last one, and needs a new look
  after it. Each act takes one of `acts`; none left, none goes through.
- **Where it may act.** In an app of `apps`, any act of the closed list (alta-runtime §3.3). On the phone's home screen
  (a package that says `launcher`, or the one seen first after a `home` act), only what moves toward an app: open an
  icon, scroll, swipe, wait, back, home. Anywhere else (another app, a system window, a screen with no app) the act is
  refused, the step stops and fails with the reason once the agent ends: the owner is asked, by the run, before it
  goes on.
- **Which phone** (`node`). Written in the flow, taken from a text or choice input of the run, or, for a step that
  runs once per item of a list a step writes (`each`), from a key of its item: `{ "item": "phone" }` reads the
  item's `phone` in that list's `items.json` (the phone of each account). Such a list says which phone is driven, so
  it is written by a script (code the owner approved) or by a step that a person's review or pick comes after, before
  this step (`flow.phone`); the key is never `id`, `title` or `file`. An item without it fails the step at once.
- **What it may type** (`covers`). A name the step reads whose folder holds `covers.json`, `{ "texts": [ … ] }` (1 to
  20 texts of 2200 characters at most), or an input of kind `file` that is one. It holds what the owner agreed: a name
  written by a step that a person's `review` or `pick` comes after, before this step, or an input given at start (`flow.phone`).
  An act types one of its texts exactly as written, never into a field that looks like a password or a code. Without
  `covers`, nothing is typed. A `covers` that cannot be read fails the step before the agent is asked.
- **Files put on the phone** (`files`, RFC 0036 §7). Before the agent is asked, the engine puts the videos and
  pictures the name holds (a file input; a files input; or the files at the top of a folder, `.mp4`, `.mov`, `.m4v`,
  `.webm`, `.jpg`, `.jpeg`, `.png`, `.webp`; 1 to 4, 4 GB each at most) in the phone's gallery, each with two
  commands of constant argv: `adb -s SERIAL push FILE /sdcard/Movies/Alta/RUN-NAME`, then
  `adb -s SERIAL shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Movies/Alta/RUN-NAME`
  (the media scan, so that the apps' pickers see it). `NAME` keeps letters, digits, dots, dashes and underscores only;
  when two files of the step come to one name, the second is numbered (`clip-2.mp4`). What it
  puts is what the owner agreed, as for `covers` (`flow.phone`), on a phone the owner linked to adb on this machine
  (the executor `phone.link`, capability `phone-files`, a plan card): a phone not linked, a file that is not a video
  or a picture, or adb that fails, fails the step before the agent is asked. The lease names the files as they are on
  the phone (`files`); the journal's first line says them, never the serial.
- **The journal.** Every look and every act, done or refused, is a line of `logs/<instance>.r<round>.phone.jsonl` in
  the run's folder (mode 600): the act, its outcome, the acts left; a typed text only by its index in `covers`.

## 5. How a step is done

### 5.1 An agent step

The engine sends the agent one message, through the bound runtime (`send`, [alta-runtime-0.1](alta-runtime-0.1)
§3) or Claude Code on the machine: the brief, then a block it writes itself, never templated in the flow:

```
---
Flow: <id> <version> · run <run id> · step <step> (<item>) · round <n>
Choices of this run: - <input>: <value>
Read:  - <name>: <absolute path>  (files: <file>, <file>, … and <n> more)
       - <name>:                      a step of each item, read by a join: one line per item
         - <item>: <absolute path>  (files: …)
Write your results as files in these folders (create them): - <name>: <absolute path>
An earlier try of this step was cut short, not by the work. What it wrote is still there: check it, keep what is right as it is, and do only what is missing: - <name>: <absolute path>  (files: …)      after `cutAt` (§4)
Left out, because one of their steps failed (go on without them, and say so): - <item>: <why>      a `partial` join
This step is done again. What was said about the earlier rounds: - round <n>, <instance>: <comment>
This work was done again. What this step asked in the earlier rounds: - round <n>: <comment>      a step with `verdict`
End your answer with one line of JSON: {"verdict":"yes"} … | {"note":{"en":"…","fr":"…"}}
When this work cannot or must not be done, do none of it and end with this line instead: {"refused":{"en":"…","fr":"…"}}.
```

Each folder a step reads comes with the files in it when the message is sent: relative names, sorted, dot files left
out, at most 50 per folder (`… and <n> more` beyond), `(empty)` for an empty folder; a file input is its path alone.
An agent's tools read files, not folders: it reads what is listed.

**One session per instance.** Each instance is sent in an agent session of its own, never the agent's main session:
the session key `flow:<run id>:<step>[@<item>]:r<round>:a<attempt>` (the `session` of `send`, alta-runtime §3). An
agent then never reads what another step, another run or an earlier attempt said to it, and two instances sent to
the same agent at once never share a session. The key is the same when an engine replays the same attempt. The session
works in the run's folder (`dir`, alta-runtime §3 and §6): an agent held to its own folder opens the run's files, and none
of the owner's others.

The last line of the answer is its outcome (§5.3). The agent is allowed the step's `tools`; a runtime that cannot give
them, or lacks a capability of `needs`, cannot run the step.

**Through Claude Code** (`ALTA_FLOW_AGENTS=claude`, no runtime needed). The engine runs `claude -p` in the run's
folder, the message on standard input, its tools limited to the step's `tools` (`fs.read` → `Read`, `Glob`, `Grep`;
`fs.write` → `Write`; `fs.edit` and `fs.patch` → `Edit`; `shell.run` → `Bash`; `web.fetch`, `web.search`; a step that
lists none has `fs.read` and `fs.write`). The agent is the one of
the flow's chart, read from the copy of the chart the run's flow carries (§7): its `files` come first in the message,
under `# Who you are: <id>` and one `## <file>` heading each, then `---`, then the message above. Its model is the
model its need pins (`"need:<id>"` with `model`) or its own (`{ "id": "provider/model" }`), given as `--model`; an
agent on an `anthropic/` model runs on it, an agent left free runs on Claude Code's default. Only the step's tools
exist in the session (`--tools`, and `--allowedTools` so that they run without a prompt); the file tools stay in the
run's folder, and no settings file, MCP server, hook or CLAUDE.md of the machine's Claude Code is loaded
(`--restricted`, `--strict-mcp-config`): an agent does the same on every machine. Its session is not kept
(`--no-session-persistence`): what an agent read stays in the run's folder. Claude Code is started
with only what reaches its model from the engine's environment: `PATH`, `HOME`, `USER`, `LOGNAME`, `SHELL`, `LANG`,
`LC_*`, `TERM`, `TZ`, `TMPDIR`, `XDG_*`, the proxy and certificate variables, every `ANTHROPIC_*`, the `CLAUDE_*` that set
Claude Code's login, provider and limits (`CLAUDE_CONFIG_DIR`, `CLAUDE_CODE_OAUTH_TOKEN`, `CLAUDE_CODE_USE_BEDROCK`,
`CLAUDE_CODE_USE_VERTEX`, `CLAUDE_CODE_USE_FOUNDRY`, their `CLAUDE_CODE_SKIP_*_AUTH`, `CLAUDE_CODE_MAX_OUTPUT_TOKENS`,
`CLAUDE_CODE_API_KEY_HELPER_TTL_MS`, `CLAUDE_CODE_CLIENT_CERT`, `CLAUDE_CODE_CLIENT_KEY`,
`CLAUDE_CODE_CLIENT_KEY_PASSPHRASE`, `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`, `CLAUDE_CODE_SUBAGENT_MODEL`), never
the other `CLAUDE_*` of a Claude Code session the engine itself was started from,
`AWS_*` when `CLAUDE_CODE_USE_BEDROCK` is set, `GOOGLE_*`, `CLOUD_ML_*` and `VERTEX_*` when `CLAUDE_CODE_USE_VERTEX`
is set, and the names listed in `ALTA_FLOW_AGENT_ENV` (comma-separated). A service's secret or another token of the
engine never reaches an agent, nor the shell it may be given. What Claude Code cannot
do is refused before any step runs (`alta-flow check`, and the start): a step tool outside that list (an MCP server's,
`web.browse`, `agent.send`, `media.see`), never dropped silently, and an agent pinned to another provider (Claude Code
runs Claude models only). A flow with no chart next to it sends the message alone.

### 5.2 A script step

`<interpreter> <flow folder>/<run>`, in the run's folder, with a constant argv (`node` for `.mjs`/`.js`, `python3` for
`.py`, `sh` for `.sh`). Standard input is one JSON document:

```
{ "schema": "alta.flow-step/0.1", "run", "flow": { id, version }, "space"?, "step", "item"?, "round",
  "inputs": { <choice and text inputs> }, "reads": { <name>: path | paths | { <item>: path } },
  "writes": { <name>: folder }, "comments": [ { round, from, text, at } ], "left"?: { <item>: why }, "dir" }
```

What a name of `reads` gives: a name another step writes is the **folder** that step wrote (`work/<name>[@<item>]/`;
a join gets one folder per item); an input is its value: a `file` input the **file's own path**
(`inputs/<name>/<file>`), a `files` input a list of paths, a `text` its text, a choice its id. A name left out (a
skipped writer, an input not given) is absent. `left` holds the items a `partial` join goes on without (§4), each with
the error of the step that failed.

`space` is the run's space (§6), absent for the machine scope.

Its environment holds `PATH`, `HOME`, `LANG`, `ALTA_FLOW_RUN`, `ALTA_FLOW_STEP`, `ALTA_FLOW_ITEM`, `ALTA_FLOW_DIR`,
`ALTA_SPACE` (the run's space, when it has one: `alta-event emit` and the SDK's `emit` take it), and
the secret of its service when it has one, and the engine's variables named `FLOW_*` (the flow's own settings, never a
secret): nothing else of the engine's environment. Exit 0 is success; its last line
may be the outcome (§5.3). Its output is kept in `logs/` of the run. Any other exit is a failure, and
its reason, which people read, is the last line of its output when it is `{"error": Said}` (§5.3), else the end of its
standard error, else that last line as it is.

### 5.3 The outcome

The last line of an agent's answer or a script's output: `{"verdict": "yes" | "no", "comment": "…", "note": Said}`. An object written over several lines, or inside a code fence, at the end of the answer is read the same way.
A step with a verdict must give one, else it failed; any other step may give a short `note` shown to people.

**What people read (`Said`, RFC 0096).** A `note`, a `refused` and an `error` are shown to people in their language, so
each is `{ "en": "…", "fr": "…" }`, both given. One string is for words that are the same in both: a name, a path, an
address, what a program or a service answered. Anything else (one language alone, an empty text) is no note. The rules
are `readSaid`, `saidIn`, `mapSaid` and `cutSaid` of [`core/flows/said.ts`](/reference/advanced/core-api/flows-said); an agent, an event and a log read the
English. A `comment` is said to the step that does the work again: it is one string, in the language of who wrote it.

```json
{ "note": { "en": "14 pages read", "fr": "14 pages lues" } }
{ "error": { "en": "The query names no town.", "fr": "La requête ne nomme aucune ville." } }
```

An agent's or a script's step that names `writes` must leave in each of them a file written since it began, else it
failed (`the step wrote nothing new under <name>`): a step is never done with nothing in it. A step sent back finds
its last round's files in place, to start from them; leaving them untouched is not doing the work again.

**A refusal.** A step that will not do its work (it is not allowed to, the request is not its own to carry out) ends
with `{"refused": Said}` instead. The step fails at once with that reason and `refused: true`, and is never tried
again, whatever its `retry`: asking again does not change a no. Its `error` is that reason (an agent's
refusal adds `(whole answer: logs/<file>)`, the agent's full answer kept in the run's `logs/`, §7), the run's is the
same, with the instance in `failedStep` (a log says `<instance> refused: <why>`, `runError`), and the event `agent.refused` says it (alta-event-0.1 §2).

### 5.4 A human step

The run waits (`asking`). `review`: the person says yes, or no with a comment (required). `files`: the person gives
files, copied into the step's first `writes` folder. `text`: the person writes a text, kept as `text.md` there.
`pick`: the person keeps some of the items the step named by `items` proposed in its `items.json` (1 to 50 items,
each `{ id, title, file? }`, the grammar of a list, §4); the step writes `picked.json` (`{ picked, left, comment? }`) in its first `writes` folder,
and a step after it reads that folder like any other. A missing or malformed `items.json` fails the step that wrote it
(`<step instance> wrote no valid items.json under <name>`): both engines check it when that step says it is done
([`server/flows/execute.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/execute.mjs)), and the step's `picked` says how many were kept, as its note does (`pickNote`);
`person.answered` carries it. With a `verdict`, keeping nothing is a no, with a comment:
the step `back` runs again. The rules are `itemsProblems`, `pickProblem`, `pickedOf` and `pickOutcome`
([alta-decisions-0.1](alta-decisions-0.1) §2).

**`agreeable`.** On a `review` only, and never on one whose run goes on, before the next human step, into a step
that spends on a paid service (`spends: "service"`, its own or its service's; `untilNextHuman`, `spendsService`): it
lets the owner offer a standing agreement that answers the review yes, within limits
([alta-decisions-0.1](alta-decisions-0.1) §3). It changes nothing by itself, and adding it is no widening.

## 6. The run (`alta.run/0.1`)

```
Run {
  schema: "alta.run/0.1", id: ^[a-z0-9][a-z0-9-]{5,63}$
  flow: { id, version }, inputs: { <name>: string | string[] }
  title?: string                         a few words given at start ("Fire safety course"), one line, ≤ 80 characters;
                                         shown instead of the id
  state: "running" | "asking" | "done" | "failed" | "cancelled"
  engine?: string                        the engine that moves it; another never touches it
  steps: { <step>[@<item>]: StepRun }
  lists?: { <name>: { id, title?, file? }[] }   the lists its steps wrote (§4), once written: the items, in their order
  skills?: { name, skill, revision }[]   the skills the engine kept when the run ended done (§3): the name written,
                                         the skill's name in the store, the revision it became
  cause?: { event, id, depth, events? }  the event that started it, when no person did (§3.1); events: how many, in a batch
  space?: SpaceId                        the space of the instance whose flow it is (RFC 0020 §7, alta-spaces-0.1); its
                                         events carry it; absent: the machine scope
  error?: Said, failedStep?              why it failed, and the step instance that comes from (absent when no step
                                         failed: the engine stopped, a skill was not kept)
  startedAt, endedAt?
}
StepRun {
  step, item?, state: "waiting" | "running" | "asking" | "done" | "skipped" | "failed"
  round, tries, attempt                  attempt: how many times it began; an engine names each attempt by it
  comments: { round, from, text, at }[], verdict?, note?: Said, error?: Said, startedAt?, endedAt?
  block?: string                         asking: held until this block of its space holds (`requires.blocks`, §3)
  picked?: number                        a `pick`: how many items the person kept (§5.4)
  until?: string                         waiting for the agents' account, cap or service (§4)
  cutAt?: string                         when the first try of the round cut short that way began: what it wrote since
                                         is kept (§4)
  refused?: true                         the step said it will not do the work (§5.3); `error` holds why
  by?: "owner" | "cli" | "agreement"     a human step: who answered it, set by the server from where the answer
                                         came (the page, the command line, a standing agreement); absent in a run
                                         kept before: not said
}
```

The rules are the functions of [`core/flows/run.ts`](/reference/advanced/core-api/flows-run), pure: `startRun` (instances, skips, the title: `titleProblem`), `ready` (what may start),
`listItems` of [`core/flows/flow.ts`](/reference/advanced/core-api/flows-flow) (what a list holds; the engine reads `items.json` once the step ended and gives the items with its outcome, `Outcome.items`),
`fromEvent` (what an event starts, §3.1), `begin`, `settle` (an outcome: done, retried, failed, refused, or sent back; ignored once the run ended, so a step stopped by a
cancel leaves the run cancelled), `retryAfter`, `cancel`, `stop` (the engine itself cannot go on: the run ends
`failed` with what the engine says), `retryRun` (below), `ioOf` and `scriptInput`
(where an instance reads and writes), `agentMessage` and `parseAnswer` (§5). An engine keeps the run, calls them, and
does the steps; it decides nothing else. `asking` means the run waits for people only.

**A run that ended stops its steps.** `cancel` changes only the run's `state` (and `endedAt`): an instance that was
`running` or `asking` keeps that state in the document. A page
never shows such an instance as moving: in a run that ended (`done`, `failed`, `cancelled`), an instance `running`
or `asking` is shown **stopped** ("Stopped", "Arrêtée"), a quiet state, not a failure (`shownState` of
`@altasystem/ui-core`, used by `flowGraph` and the step panel), and it is never counted as waiting for someone: a run
that ended has `asking: 0` in its summary and no row in the index's `asking` (§12).

**A run that ended refuses an answer.** A person's answer to an instance of a run that is `done`, `failed` or
`cancelled` is refused with the run's state (the command line exits non-zero, the API answers 409), never kept: a
failed run is taken up again first.

**A run is taken up again from the steps that failed** (`retryRun`, `retryProblem`; `alta-flow retry <run>`,
`alta flow retry <run>`, `POST /api/flows/runs/<run>/retry`). A failed run can be; so can a run that waits for people
while one of its instances failed, so a language that failed goes again while the others wait for their review. A run
with steps still running is taken up once they end; a done or cancelled run never. Each failed instance (and, in a
run that failed, each one stopped while it ran) waits again with its tries back to 0; what was done stays done, so a
paid step is not done twice, and what waits for a person still waits. The run goes on on the engine it started on.
On Inngest, a failed run is a new `alta/flow.start` for the same run, whose function reads the run as it is; a run
that waits for people is held by its function, so the command line leaves `_retry.json` with the run's answers (§7) and sends
`alta/flow.answer` with the key `_retry` (never a step's key), and the function takes the run up itself.

**A corrected flow** (`alta-flow retry <run> --flow <folder | id>`): a run with a failed step (`retryProblem`) takes the
flow of `<folder>` in place of its copy, also while other items wait for people (a run that waits for people with no
failed step takes it too, for its next steps and the rounds sent back), so a script corrected and approved again runs on the next try. Only the same flow (same id), with the same
steps (same ids, same `each`), approved as it is now; the run's `flow.version` becomes the new one.

## 7. On the machine

`ALTA_FLOWS_HOME`, else `~/.local/state/alta/flows/`:

```
ledger/<run id>/                       what the engines go by. An agent works in runs/<run id>/ and is never given this
                                       folder, so it cannot answer for the owner nor change what was approved:
ledger/<run id>/run.json               the Run, written whole and atomically
ledger/<run id>/flow.json              the flow of the run
ledger/<run id>/flow.sha256.json       the sha256 of every file of the run's copy of the flow, written when the run takes it; before
                                       each agent or script step the copy is checked against it, and a step of a copy changed
                                       since (by hand, or by an agent writing in the run's folder) fails at once and is
                                       not tried again: what runs is only what the owner approved
ledger/<run id>/holder.json            the process that moves the run on the local engine: another one leaves the run to it
ledger/<run id>/answers/               a person's answer waiting for an engine that runs elsewhere, with the attempt it answers
ledger/<run id>/outcomes/              what a step of a limited service gave (§8.2)
ledger/<run id>/engine.json            what an engine that runs elsewhere said of the run (Inngest: its event and run ids)
runs/<run id>/run.json                 a copy of the Run, for the flow's scripts to read: no engine reads it
runs/<run id>/flow/                    the flow's folder, copied at start: a run never changes flow midway (but by
                                       `retry --flow`, §6)
runs/<run id>/flow/.chart/             its chart's chart.json and agents/, when the flow sits in its chart (<chart>/flows/<id>/,
                                       the chart's id the flow's `chart`) or its copy already holds them: who each agent is
runs/<run id>/inputs/<name>/           the files given at start, copied (cloned where the disk can: APFS, Btrfs, XFS); every
                                       file is checked first, and a start that fails leaves no folder
runs/<run id>/work/<name>[@<item>]/    what the steps write
runs/<run id>/logs/                    the output of each script and agent, mode 600: <step>[@<item>].r<round>.<script | agent>.<ms>.log
                                       (the message sent, the script's input or the agent's message, then the output, the reply or the error)
inngest.env                            written by the module flows-inngest (§8.2): Inngest's address and its two keys, mode 600
flows/<flow id>/                       the flows the owner added (`alta-flow add`): a copy of each flow's folder, with its .chart/
spaces/<space>/<flow id>/              the same for the flows of a space other than default
replaced/<key>/<random>/               the flow a part `flow.add` took the place of, kept for the undo of that part
uploads/<random>/<name>                files a page sent to the server (§12), given then as inputs or answers
approvals.json                         the flows whose scripts the owner agreed to run, file by file (sha256), per flow
                                       version and per folder: approving a corrected copy elsewhere never takes the yes
                                       from the copy the machine serves; `add` of a folder approved as it is now keeps
                                       its yes for the machine's copy
secrets.env                            NAME=value, 0600: the services' secrets when not in the environment
                                       (written by hand, or by a chart's sign-in `flow.secret`)
spaces/<space>/secrets.env             the same for the flows of a space other than default: they never use another's
```

**The engine's own variables are never a secret of a flow.** A `secret` that starts with `ALTA_` or `INNGEST_` (the
page's token, the host's key, the Inngest keys) is refused by the check (`flow.service-secret`), and the engine never
gives one to a step, whatever the flow says.

**Secrets are checked at start.** A script step whose service names a `secret` gets it from the
`secrets.env` of its run's space (a line `NAME=value`, mode 600), else from the engine's environment. A run of a flow whose secret is in neither (the
starting process's environment, or the file, which every engine reads) does not start: the command line, the API and
the local engine refuse it with one line per missing secret, its service and where to put it. A secret that went
missing after the start still fails its step with the same words.

**The flows on the machine.** `alta-flow add <folder>` copies a flow's folder into `flows/<id>/` (it replaces the flow
of the same id; symbolic links and dot files are left out; the ids `runs`, `uploads` and `spaces` are kept for the API's paths),
`alta-flow remove <id>` takes it off (its runs stay), `alta-flow list` lists them. Every command that takes a folder
takes the id of a flow of the machine too. A run still copies the flow it starts with.

**Scripts are code: the owner approves them.** A flow with a script step runs only once the owner approved its folder
as it is (`alta flow approve <id>`, or `alta-flow approve <folder>`: the sha256 of every file, since a script may import its neighbours). Any change
asks again (`flow.approve`). A flow from someone else is read before it is approved, as a program would be. A flow
that starts on an event (`on`, §3.1) is approved the same way, even with no script.

**A flow a chart ships.** A chart lists its flows in `flows` and adds each one with a part `flow.add`
([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §9): the part's plan card lists the flow's files with their sha256 and what
starts it, and the owner's agreement there is the approval. The check `flow { id }` holds while the flow is on the
machine, valid and approved as its files are now, and, for a flow an installed chart ships, while the machine's copy
is the one the release's chart ships (the same files, by sha256, compared with the release's kept copy of the chart).
So an upgrade that changes the flow runs its `flow.add` part again: the plan card shows the files as they are now,
and the yes replaces the machine's copy and approves it; its undo puts the copy before back, approved if it was, and is refused when the machine's copy is no longer the one that part put there. The Inngest worker follows the flows of the machine (§8.2):
the next run reads the new copy, without a restart.

**A run says what happens.** Each time a run is saved, what moved since is said as events (alta-event-0.1 §3): the
run started, a step started, an agent answered, failed or refused, a person is asked, the run ended.

## 8. Engines

A flow never names its engine; a run starts on one (`--engine`) and keeps it (`Run.engine`). The engines are a closed
list of two, in code (RFC 0011): **Inngest**, which runs the flows of an installed machine, and the **local engine**,
with no dependency, for offline use, a first try, a test or a machine without Inngest (it is not durable: §8.1). No
adapter is loaded from a file. Every engine:

- keeps the run and moves it only with the functions of §6 (it decides nothing else);
- does agent and script steps with the same doers ([`server/flows/execute.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/execute.mjs)), so a step behaves the same everywhere;
- answers four commands: **start** (a prepared run), **answer** (a person's answer, kept in `answers/` first),
  **cancel**, **status** (the `run.json` it writes);
- says what it can do in a manifest `alta.flow-engine/0.1`, for the API and a page ([`core/flows/engine.ts`](/reference/advanced/core-api/flows-engine), `checkEngine`).
  The manifest describes the engine of a run; it is not a contract for other engines:

```
FlowEngine {
  schema: "alta.flow-engine/0.1", id, title: { en, fr }, adapter: semver
  needs?: { program, version }           what it needs outside Alta
  capabilities: { durable, wait.people, sleep, parallel, cancel, dashboard, edit.visual, start.event }   each true or false
  hosts: ("local" | "server")[]
}
```

| Engine | Manifest | durable | wait.people | sleep | parallel | cancel | dashboard | edit.visual | start.event |
|---|---|---|---|---|---|---|---|---|---|
| `local` | [`server/flows/engine.json`](https://github.com/altasystem-ai/alta/blob/main/server/flows/engine.json) | no (state on disk, `resume`) | yes | no | yes | yes | no | no | no |
| `inngest` | `runners/inngest/engine.json` | yes | yes | yes | yes | yes | yes | no | yes |

`start.event`: the engine starts a run by itself when an event the flow names in `on` happens, or at the time of a
`schedule`, and paces the starts as the trigger says (§3.1).

**Other workflow tools.** n8n, Make, Zapier or a client's own orchestrator are not engines: a flow calls one as a
**service** (§3) from a script step, and such a tool starts a run or answers a step through the API (§12).

### 8.1 The local engine

[`server/flows/local.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/local.mjs): in the process that runs it, no dependency. It starts each instance as soon as it is ready,
several at once, and stops at people's steps; the state is on disk, so a later command goes on (`resume()` picks up
runs a stopped process left: a step that was running runs again, so a step must be safe to run twice).
A service's limit is held in that process, over the runs it moves: a ready step of the service starts when fewer than
`limit.atOnce` of them run.

### 8.2 Inngest

`runners/inngest/`: one durable Inngest function per flow, `alta-flow-<id>`, started by the event `alta/flow.start`
`{ run, flow }` once the run's folder is prepared. As on the local engine, the first thing that ends moves the run:

- each agent or script step is one `step.run`, named by instance and attempt (`do-<key>#<attempt>`), started as soon
  as it is ready and kept until it ends, beside the others: a fast branch goes on while a slow step runs;
- a retry waits with `step.sleep`, beside the others;
- while a person is asked, one `step.waitForEvent("alta/flow.answer", { if: run })` waits beside the steps, after the
  answers already given were read (`answers/`), and `answers/` is read again 1 s, 5 s and 30 s after the wait is
  armed (an answer sent between the first read and the moment Inngest armed the wait is an event nobody waits for;
  its file is not lost): an early answer is never lost and a person is heard while agents and scripts run;
- the loop runs inside the SDK's `group.parallel` in race mode, so that Inngest calls the function again when any of
  them ends (its default waits for all the steps found together);
- a step of a service that has a limit is one `step.invoke` of the service's own function,
  `alta-flow-<id>-service-<service id>`, whose concurrency is `limit.atOnce`: Inngest holds the limit over every run
  of the flow, and shows the steps that wait for their turn;
- `alta/flow.cancel` stops the function, and the calls that wait for a service. The run file is written only by the
  function's `save-*` steps;
- **a run Inngest lost is taken up again** ([`server/flows/heal.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/flows/heal.mjs), by the worker at start then every minute): Inngest
  gives up on a function after its retries, so a worker away for a few minutes leaves a run that still goes on with
  no function behind it. For each such run of a flow it serves, the worker asks Inngest (`GET /v1/events/<id>/runs`
  for the run's start event, `engine.json`; a run listed with no end is asked itself, `GET /v1/runs/<id>`, since
  `inngest start` lists a run that goes on as completed there): when none of its runs goes on (failed, cancelled or
  completed and ended) or Inngest never started one within 3 minutes, it sends `alta/flow.start` again for the same
  run. The new function reads the run as it is; what was done stays done. A run whose function goes on is never
  started twice. A run the engine only stopped (`stop`, no step of its own failed: the function gave up while the
  worker was away) is taken up the same way, its running steps waiting again, at most 3 times before a person runs
  `retry`; a function that fails after a newer one took its run up leaves the run alone (its start event is not the
  one in `engine.json`). An answer still in `answers/` 3 minutes after it was given (Inngest did not answer then) is
  told again to the function that goes on. `ALTA_FLOW_WORKER_HEAL` sets how often, in seconds (60; 0 never);
- the service's function also keeps what a step gave in the run's ledger (`outcomes/<key>#<attempt>.json`), and the
  flow's function looks there while it waits (after 1, 2, 5, then every 10 minutes): Inngest tells that an invoked
  function ended with an event, which is lost when Inngest stops at that moment. A step that ended is never done twice;
- Inngest calls a function again (3 times) when a call to the worker fails, so a run goes on after the worker
  restarts: a step that was running runs again. When the flow's function fails for good, the run ends `failed` with
  what Inngest said (`stop`, §6): a run is never left `running` with nothing behind it. A run that ends `failed` is
  also a function that failed in Inngest's own interface (its error is the run's), never one shown as completed;
- **the worker follows an update of Alta**: the app refreshes the copy the worker runs from; once the copy is whole, the
  worker ends between two steps and its service starts it again on the new code (`runners/inngest/update.mjs`).

- a flow that names events in `on` (§3.1) has one more function per trigger, `alta-flow-<id>-on-<n>`, triggered by
  the event `alta/<event name>` with the trigger's `when` as Inngest's own filter and its `batch` as Inngest's
  `batchEvents` (`maxSize`, `timeout`), its `quiet` as Inngest's `debounce` (`period`), its `limit` as Inngest's
  `throttle` (the events beyond wait) or `rateLimit` (`over: "drop"`), each with `key` as `event.data.<fact>`, and a
  `schedule` as a `cron` trigger (`TZ=<tz> <schedule>`): it prepares a run as a start by a
  person does, then sends `alta/flow.start`. It starts nothing for a flow that is not approved as it is now.

The worker also gives Inngest the events of the machine it has not taken yet (alta-event-0.1 §4), each time it looks.

A verdict is also written as a score on the Inngest run when the SDK has scores (a beta: `<step>.yes`, and
`<step>.rounds` on a yes), so Inngest's own interface can compare the versions of a flow or of a brief. Nothing of a
run depends on it.

It runs on `inngest dev` while building, and on a self-hosted `inngest start --host 127.0.0.1` on a server or a Mac
mini (`runners/inngest/README.md`): without `--host`, Inngest listens on every address. Even with it, version 1.53
keeps three ports open on every address (its connect gateway, 8289, and two internal gRPC ports, 50052 and 50053): the
machine's firewall or a private network keeps them closed.

**The worker** (`runners/inngest/worker.mjs`) serves one function per flow of the machine (`alta-flow add`) and follows
them: a flow added, changed, approved or removed is served or dropped within a few seconds, and the worker registers
again with the Inngest server by itself, and tries again until it is known there (Inngest may start after it). A flow that is not valid, or whose scripts are not approved as they are now,
is not served. With folders on its command line it serves those only. `GET /health` on its port answers
`{ worker: "alta-flows", flows: [ids], versions: { id: version } }`: the flows the Inngest server was told of, and
the version of each; the worker's log says `served: <id> <version>` when a new version of a flow is added. Inngest starts nothing for an
event no function answers, so a **start** first waits for the worker to serve its flow (15 s at most) and is refused
when it does not (`flow not served`): a run is never left waiting for a function that is not there.

**Installed by a module.** The module chart `flows-inngest` (`modules/flows-inngest/`, RFC 0011) installs Inngest at a
pinned version checked by its sha256, and keeps three services running on 127.0.0.1: a queue (Valkey), the Inngest
server and the worker. The chart declares the need `database`: Inngest keeps its history in the Postgres that need is bound to
(a database of its own, `inngest`, next to the brain's), a database that does not answer is said as such and never
replaced by another store, and its queue and the state of its runs in progress are in
the queue's own file: without a queue Inngest holds them in memory and a restart loses the runs in progress. The address and the two
keys are in `<state>/inngest.env` (mode 600): the server, `alta-flow` and the worker read them when their environment
has none (`INNGEST_BASE_URL`, `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`). On such a machine a run starts on Inngest
when no engine is asked and Inngest answers; everywhere else on the local engine.

Inngest's server is under the Server Side Public License (its SDK is Apache 2.0): it runs as a separate program
downloaded from its own release, for the owner of the machine. Offering it to others as a hosted service needs a
review of that licence first. Inngest's sandboxes (in beta, in its cloud) are not used: a step that needs isolation is
a script that calls a sandbox as a service (§3).

## 9. Command line

`alta-flow` (`node server/flows/cli.mjs`): `add <folder>`, `remove <id>`, `list`, `check <folder | id>`,
`approve <folder | id>`, `start <folder | id> name=value… [--title "<a few words>"] [--engine local|inngest]` (without `--engine`: §8.2),
`status [run [--watch]]`, `answer <run> <step> yes | no "<comment>" | --files <path>… | --text "<text>" | --pick <id,id> ["<comment>"]`, `retry <run> [--flow <folder | id>]`,
`cancel <run>`, `resume`. A choices or files input takes `name=a,b`.

`alta flow` (the CLI, through the machine's server and the routes of §12) names a flow by its key: its id, or
`<space>--<id>` for the flow of an instance of a space other than default. `alta flow list` shows that key and the
space; `show`, `start`, `runs` and `approve` take the key, or the id with `--space <space>`; every command the CLI
prints names the flow by its key, so it can be typed as printed.

## 10. What a flow is not

- Not an install: what a flow's agents and programs need is installed by a chart (its parts, needs, sign-ins).
- Not a scheduler of its own: a run starts when a person, a program of the owner, an automation of a chart, an event
  the flow names or a `schedule` trigger (`on`, §3.1) starts it; the engine keeps the clock of a schedule, never the
  flow's steps.
- Not code: a flow is data; its scripts are files the owner approved, run with a constant argv.

## 11. Validator

`checkFlow(flow, { files?, agents?, blocks? })`: every message ends with its rule id, `(flow.<rule>)`; the rules and their fixes
are in `packages/sdk/src/rules.ts` (errors page of the docs). `alta lint flow.json` reads it like any content file.
A pick says what it keeps (`flow.pick`: `items` naming what an earlier step writes, `min` not above `max`, a
`writes`; `items` and `pick` on a pick only); `agreeable` is on a review whose next steps spend no paid service
(`flow.agreeable`).
`flowWarnings`: no chart or folder given, a step's title without French, an agent or script step without timeout, no outputs.

## 12. Over HTTP: the flows API

The server ([`server/routes/flows.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/flows.mjs)) serves the flows of the machine and their runs to a page, under `/api/flows`,
behind its token and its exact Host and Origin checks. JSON; an error is `{ error, reason? }` with 404 (unknown flow or
run), 400 (bad input, with `problems: string[]`), 403 (`turned off`), 409 (a state that does not allow it),
413 (an upload too large), 502 (Inngest did not take it). Reading
never needs a capability; every action needs **`flows`**, given when the server starts (`--allow-flows`).

```
GET  /api/flows                          FlowsIndex { flows: FlowSummary[], engines, asking: AskingRow[], can: { write }, demo? }
GET  /api/flows/<id>                     FlowDetail { flow, files, problems, warnings, unapproved, secrets, secretsPlace, summary }
                                         (<id> in these routes: the flow's key, FlowSummary.key; summary carries key and space)
GET  /api/flows/<id>/file?path=<path>    FileView { path, size, text?, truncated?, binary? }: a file of the flow's folder
GET  /api/flows/<id>/digests             { files: { <path>: sha256 } }: what an approval covers
GET  /api/flows/runs?flow=<id>           RunsIndex { runs: RunSummary[] }, newest first; <id>: the flow's key
GET  /api/flows/runs/<run>               RunDetail { run, flow, summary, files, dashboard? }
GET  /api/flows/runs/<run>/file?path=    FileView of flow/…, work/… or inputs/… of the run's folder
GET  /api/flows/runs/<run>/pick?key=     PickView { key, folder, items, min, max, verdict }: what a pick instance offers;
                                         404 for an instance that is not a pick or whose items.json is not valid
POST /api/flows/<id>/runs                { inputs, title?, engine? } → 201 { run: RunSummary }; 409 { error: "not approved", unapproved }
                                         or { error: "engine not available", engine }
                                         or { error: "flow not served", engine, why }: the engine's worker does not serve
                                         this flow yet (a few seconds after it is added or approved); nothing started
                                         or { error: "secret not set", secrets: FlowSecret[], problems, place }: a secret
                                         its script steps need is not set on the machine (§7); nothing started
                                         or { error: "waits for blocks", reason: "BlocksWaiting", lines, problems }: a
                                         block of the space it requires is not confirmed; nothing started
PUT  /api/flows/uploads/<file name>      the file as it is, streamed to uploads/<random>/<name>, ≤ 8 GB → 201 { path, size }
POST /api/flows/runs/<run>/answer        { key, decision?, comment?, text?, files?, picked? } → { run: RunSummary }, with
                                         `held` when the engine is stopped: the answer is kept;
                                         400 for a `by` in the body: who answered is the server's to say
POST /api/flows/runs/<run>/cancel        → { run: RunSummary }
POST /api/flows/runs/<run>/retry         → { run: RunSummary }: a failed run goes on from where it failed; 409 when no step failed, or while
                                         other steps still run
POST /api/flows/<id>/approve             { files } as /digests gave them → { unapproved: [] }; 409 { error, files } when the folder
                                         changed since: `files` are its digests now
```

```
FlowSummary { id, version, title, summary?, key?, space?, chart?, steps, by: { agent, script, human }, problems,
              unapproved, runs: { total, running, asking, failed, done, cancelled }, last?: RunSummary }
                                                   key: `<space>--<id>`, its id in these routes, for a flow of a space
                                                   other than default; space: that space; chart: the flow's `chart`
                                                   (with space, the instance whose flow it is)
RunSummary  { id, title?, flow: { id, version }, space?, state, engine?, error?: Said, failedStep?, startedAt, endedAt?,
              progress: { done, total }            instances done or skipped / all instances
              asking,                              instances waiting for a person; space: the run's, a space other
                                                   than default (its flow's key is `<space>--<flow.id>`)
              held?,                               instances answered, whose answer the engine has not taken yet (it is
                                                   stopped, or busy): they wait for nobody, so neither `asking` nor an
                                                   AskingRow counts them, and the run goes on once the engine takes it
              again? }                             why an instance failed that will be tried again (`retry`, a limit of use):
                                                   the run goes on, and waits for that
AskingRow   { run, runTitle?, flow, flowTitle, key, step, item?, title, ask?, block?, to?, since, count?, space? }
                                                   oldest first; count: a pick, how many items are proposed; block: an
                                                   agent step held for a block of its space (§3.2, the key it waits
                                                   for), no ask; space: the run's
FlowSecret  { name, service, set }                 a secret a script step's service names; `set`: in the server's
                                                   environment or secrets.env; never its value. secretsPlace: that file
Engine      { id, title, available, default?, dashboard? }   default: the engine a run starts on when none is asked;
                                                          dashboard: the engine's own interface, when it answers
```

- **Who answered.** The server sets `StepRun.by` (§6) from where the answer came, never from the body: a page of a
  browser (it always sends `Sec-Fetch-Site`, which a page cannot take off) is `owner`, any other program holding the
  token (`alta flow answer`) is `cli`; `alta-flow answer` writes `cli` itself, and a standing agreement of the owner
  `agreement` ([alta-decisions-0.1](alta-decisions-0.1) §3). This tells a page from the command line; it is not a
  proof of the owner's gesture.
- **A pick** takes `picked` (the ids kept) and `comment?`; the server reads the items from the `items.json` the step
  chooses among, refuses an answer `pickProblem` refuses (400), and writes `picked.json` (§5.4). A page reads what it
  offers from `/pick`, never from the folder itself: `items` as the engine reads them (`pickItemsOf`), `folder` the
  run's relative folder they are in (`work/<items>`, or `work/<items>@<item>` when the step that wrote it went through
  the same list; an item's `file` is read with the file view at `<folder>/<file>`), `min` and `max` as `pickBounds`
  gives them, `verdict` true when keeping nothing is a no that needs a comment. With `--demo` it answers from the demo's `picks`.
- **Files stay in their folder.** A file view takes a relative path, never `..`, an absolute path, a dot folder or a
  symbolic link on the way; it gives the text of a UTF-8 file, at most 256 KB (`truncated` beyond), else `binary`.
- **A file a page gives is a file it sent.** A file input of a run and a person's `files` are paths the server gave
  out from `PUT /api/flows/uploads/…`, never another path of the machine. The upload is removed once copied into the run.
- **Approval is of what was shown.** `approve` takes back the digests of `/digests`; if a file changed meanwhile, it
  answers 409 with the new digests, and nothing is approved.
- **Engines.** A run started here moves on the local engine inside the server (several at once; the runs a stopped
  server left go on when it starts again), or on Inngest when `engine: "inngest"` and it answers (409 `engine not
  available` otherwise), with the same events as `alta-flow`. Without `engine`, the run starts on the engine marked
  `default`: Inngest where its module is installed and it answers, else the local engine. Each engine's own interface is a link the page may embed:
  for Inngest, `dashboard` is `<INNGEST_BASE_URL>/runs?showAllRuns=true`, and a run's `dashboard` is
  `<base>/run?runID=<Inngest's run id>` (read from Inngest's API by the event that started it), or
  `<base>/runs?showAllRuns=true&last=30d&search=event.data.run == "<run id>"` while that id is not known. The local
  engine has no interface of its own. The server's Content-Security-Policy lets its pages frame exactly the origins
  of the engines' interfaces it was configured with (`frame-src 'self' <origin of INNGEST_BASE_URL>`, read when it
  starts), never an origin from a request or a flow's file.
- **Demo.** With `--demo`, every read comes from [`content/demo/flows.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/flows.demo.json)
  (`{ index, flows, files, runs, runFiles, picks, digests }`, keyed by flow id (its key for a flow of a space),
  `"<id>:<path>"`, run id, `"<run>:<path>"`, `"<run>:<key>"`), built by [`scripts/flows-demo.mjs`](https://github.com/altasystem-ai/alta/blob/main/scripts/flows-demo.mjs) with the functions of
  §6 on a fake clock: two example flows, and two flows of the demo's example space, each with a run that waits on a
  pick (what the demo's queue of decisions points to); every action answers 403 `turned off`.
  The UI library's `flowsDemo()` serves the same document and plays the actions in memory with the same refusals.
