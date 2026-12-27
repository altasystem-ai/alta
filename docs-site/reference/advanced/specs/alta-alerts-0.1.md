---
title: "alta.alerts/0.1: when a message alerts the owner"
type: "reference"
---

# alta.alerts/0.1: when a message alerts the owner

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-alerts-0.1.md"><code>docs/standards/alta-alerts-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/alerts/modes.ts`](/reference/advanced/core-api/alerts-modes) (`alertsProblems`, `modeAt`, `nextBrief`, `decide`, `settle`, `planAhead`). Tests:
[`tests/alerts-modes.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/alerts-modes.test.ts). Proposal: RFC 0095 (`rfcs/0095-alert-modes.md`).

Status: **alpha, being built**. The format and its rules are coded; nothing on a machine reads the file yet.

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
  modes: Mode[]                  1 to 20
}
Mode {
  id, title                      the owner's words (60 characters)
  briefs: HH:MM[]                at most 12; one at least unless `interrupt` is "all"
  interrupt: "all" | "none" | { words?, always?: Rule[], never?: Rule[] }     words (1000 characters) or a rule of
                                 `always`, one at least
}
Rule { source?, from?, contains? }   one key at least; each key given must match
```

`source` is one of `agent`, `automation`, `guard`, `decisions`, `gateway`. `from` is the id or the name of the sender,
`contains` a part of the text; case and accents do not count. Hours and days are the owner's, in their time zone. An unknown key is a
problem. Without a file, everything alerts.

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

`settle` ends a `judge`: `yes` is `now` (`judged-yes`), `no` is `brief` (`judged-no`), any other answer or none is `brief`
with `first: true` (`unsure`): the message is at the head of the brief.

## 4. The days ahead

`planAhead` gives the modes of the next days as segments that touch (`{ from, to, mode, interrupt }`), for a program that sends messages while the
engine may be stopped. After the last segment, every message alerts.
