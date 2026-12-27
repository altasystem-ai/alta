---
title: "alta.alerts/0.1: when a message alerts the owner"
type: "reference"
---

# alta.alerts/0.1: when a message alerts the owner

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-alerts-0.1.md"><code>docs/standards/alta-alerts-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/alerts/modes.ts`](/reference/advanced/core-api/alerts-modes) (`alertsProblems`, `modeAt`, `nextBrief`, `briefDue`, `decide`, `settle`, `planAhead`),
[`core/alerts/words.ts`](/reference/advanced/core-api/alerts-words) (the question, the alert, the brief), [`core/alerts/view.ts`](/reference/advanced/core-api/alerts-view), [`server/alerts/`](https://github.com/altasystem-ai/alta/tree/main/server/alerts), [`server/routes/alerts.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/alerts.mjs); in a runtime, the
verbs `alerts.set`, `alerts`, `judge`, `alerts.ask` and `alerts.places` ([alta-runtime-0.1](alta-runtime-0.1) §3.11). Tests: `tests/alerts-*.test.ts`.
Proposal: RFC 0095 (`rfcs/0095-alert-modes.md`).

Status: **alpha**.

An agent always writes in its channel. The owner's **mode** decides only whether the message **alerts**: now, at the
next brief, or not at all. The file is the owner's, one per machine, every space together:
`~/.config/alta/alerts.json`, mode 600. A chart never carries one.

## 1. The file

```
Alerts {
  schema: "alta.alerts/0.1"
  mode: <mode id>                the mode when nothing below says another
  now?: { mode, until? }         the mode chosen by hand; `until`, an ISO date and time with its zone; absent: until changed
  week?: { days, from, to, mode }[]   days: 1 (Monday) to 7; from, to: HH:MM, to may be 24:00; `to` before `from`
                                 ends the next day
  dates?: { from, to, mode }[]   whole days, both included, YYYY-MM-DD
  people?: Person[]              at most 20: who a mode can name in `before`, beside the agents
  modes: Mode[]                  1 to 20
}
Person {
  id, name                       the owner's name for them (60 characters)
  channel: "telegram"
  to: <group id>                 a group where they may answer, a negative number; never a person's own chat
  share                          the owner's words on what may be passed on to them (1000 characters)
}
Mode {
  id, title                      the owner's words (60 characters)
  briefs: HH:MM[]                at most 12; one at least unless `interrupt` is "all"
  before?: { agent, minutes } | { person, minutes }[]   1 to 3, each once: who tries to settle what the words let through, one
                                 after the other, before it alerts: an agent's runtime name or the id of a person, 1 to 240
                                 minutes; only with `words`
  interrupt: "all" | "none" | { words?, always?: Rule[], never?: Rule[] }     words (1000 characters) or a rule of
                                 `always`, one at least
}
Rule { source?, from?, contains? }   one key at least; each key given must match
```

`source` is one of `agent`, `automation`, `guard`, `decisions`, `gateway`. `from` is the name of the sender: an agent (its id or its name) or an automation,
`contains` a part of the text; case and accents do not count. Hours and days are the owner's, in their time zone. An unknown key is a
problem. Without a file, or with one that has a problem, everything alerts, and four modes are ready to be chosen
(`alertsDefault`): `normal`, `deep-focus`, `holidays`, `offline`.

## 2. The mode at a time

`modeAt`: `now` until it ends, else the first of `dates` that holds the day, else the first of `week` that holds the hour
(`to` left out), else `mode`.

`nextBrief`: the next hour of `briefs` of the mode it falls in, or of the mode that ends at that hour: a mode from 08:00
to 18:00 with a brief at 18:00 gives it.

## 3. A message

`decide` answers `alert`, with `why`:

| The mode | The message | `alert` | `why` |
|---|---|---|---|
| `all` | any | `now` | `mode-all` |
| `none` | any | `brief` | `mode-none` |
| a criterion | a rule of `always` matches | `now` | `always` |
| | else a rule of `never` matches | `read` | `never` |
| | else, with `words` | `judge` | absent |
| | else | `brief` | `no-rule` |

`settle` ends a `judge`: `yes` is `now` (`judged-yes`), `no` is `brief` (`judged-no`), any other answer or none is `now`
(`unjudged`): a judge that fails never hides a message.

## 4. The days ahead

`planAhead` gives the modes of the next days as segments that touch (`{ from, to, mode, interrupt }`), for a program that sends messages while the
engine may be stopped. After the last segment, every message alerts.

The server gives seven days, from the start of the owner's day, each time they change: to the runtime (`alerts.set`) and to
the engine's own sender (`~/.local/state/alta/alerts/plan.json`, `alta.alert-plan/0.1`: `{ segments, owner }`, `owner` the
owner's address per channel). Without an alert channel (alta-chart §13), or without the engine's own sender, nothing could ring later: the segments are then
empty, and every message alerts where it is written.

## 5. What leaves without a sound

A message to the owner that `always` does not name leaves its channel without a sound, and is written down. Every few
seconds, and at each round of the guard when no server runs, the server decides each one (§3):

- `judge`: the runtime's model is asked (`judge`), with no tool, no conversation and nothing else of the owner's. It gets
  the mode's `words`, the time of the next brief, and the message between two marks drawn at random, as text by someone
  else. Only `yes` or `no` alone is an answer. Anything else (a failure, no answer in a minute, an odd one, as a limit reached said in words) is asked
  once more, 20 seconds later; then, as with a runtime that has no such verb, the message is `unjudged` and alerts at once, saying so. After two
  failures in a row the judge is down: each new message alerts without asking it, and it is asked again after five minutes.
- While the mode of now has `words`, the judge is also asked a question whose answer is known, as soon as the mode holds and then every six hours: the
  owner is told that it does not answer before a message needs it (`judge`, §6).
- `now` judged `yes`, in a mode with `before`: the message is `asked`, and goes to each one named, in order, for its minutes. One who settles it
  puts it in the brief; anything else gives it to the next one, and after the last one it alerts, with what each of them said.
  - **An agent** (`send`, a session of its own) gets the owner's `words` and the message between two marks, as text by someone else to check, with
    what it is already allowed to do, no more. The last line of its answer says it: `HANDLED: <what was done>` settles the message (`handled`);
    `OWNER: <what is left>`, any other answer, a failure or a turn that still runs does not. It is passed over when the message is its own, and on a
    server that may ask no agent (without `--allow-ask`).
  - **A person** (`alerts.ask`) gets the message in their group, and what the agents before them said, with two answers: they take it (`taken`), or not
    (`refused`). First, the runtime's model is asked whether **all that would leave** may be passed on, by the owner's `share`: only `yes` alone
    sends it. A `no`, an odd answer, none, or a runtime with no `judge`: nothing leaves (`private`). An answer given in time counts, even read later;
    one given too late does not. `silent`: none came; `unsent`: the message could not be sent.
  - Nobody is asked, and it alerts at once: five messages are asked already, or the guard's round runs alone. A rule of `always` never waits.
    A server that stops leaves nobody waiting: the next one, or the guard's round, goes on from what is written down.
- `now`: who said it and its words go to the alert channel, with a sound, tried again for six hours while it fails.
- `brief`: it waits. **The brief** is one message to the alert channel, with a sound, that names each message that waited (its hour, who, its
  first line), the oldest first, 20 at most. It leaves at the first hour of brief after the oldest of them, and as
  soon as everything alerts again. Nothing waits: no brief.
- `read`: nothing more. It is in its channel, and on the page.

Never without a sound: an answer to the owner in a conversation, a message to someone else, a message on a channel that has
no silent sending (WhatsApp, Slack). What the machine says itself follows the same rules: the guard's messages
(`guard`), the digest of the decisions (`decisions`), a gateway that stopped (`gateway`).

## 6. The API and the command line

```
GET  /api/alerts                        { at, tz, file, own, problems, now, nextBrief?, lastBrief?, channel, silent, agents, places, judge?, waiting, messages }
POST /api/alerts { file }               writes the whole file; 400 { problems } when it is not one
POST /api/alerts/mode { mode, until? }  a mode by hand; `mode` null: back to the week
POST /api/alerts/rule { id, alert }     a judgment corrected: from now on the sender of that message always alerts (true), or
                                        never does (false), in the mode that decided it
POST /api/alerts/brief                  the brief now: { count, sent }
```

`now`: `{ mode, title, all, until?, chosen }`: `all` when everything alerts, `chosen` when it was chosen by hand. `own`: the owner has a
file. `channel`: the alert channel, or null. `silent`: the channels of the runtime where a message can leave without a sound. `messages`: those of the owner's day, those since the last brief and those that wait, the
newest first, 200 at most: `{ id, at, source, who, title, alert, why?, rule?, mode?, channel?, briefed?, tried?, until? }`; `alert` is `new`
while it is judged, `asked` while the last of `tried` has it, until `until`. `tried`: `{ by, did?, answer? }`, in order: the name, an agent's sentence, what became of
it with a person (`taken`, `refused`, `silent`, `private`, `unsent`). `agents`: those a mode can name, `{ id, title }`. `places`: the groups where a person
can be asked, `{ channel, to, title? }`. `judge`: `{ ok, at, error? }`, whether the model judges, as it answered last; absent until it was asked. The four POST answer the new view, except the brief.

`alta alerts [--json] | mode <id> [--until <date>] | mode week | brief`.

## 7. Where it is kept

`~/.config/alta/alerts.json` (the file), and in `~/.local/state/alta/alerts/`, mode 600: `plan.json` (§4), `log.jsonl` (the
messages that left without a sound, with their words, and what became of them: 500 at most, 30 days) and `heard.json` (the last one read
of each runtime). No event, journal or document of the machine holds a message, a rule or the owner's words.
