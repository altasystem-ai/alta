# RFC 0095: Alert modes: agents always write, a mode decides what alerts

| | |
|---|---|
| State | draft |
| Format | `alta.alerts/0.1` (new), `alta.runtime/0.1` (five verbs, `alerts.set`, `alerts`, `judge`, `alerts.ask` and `alerts.places`), `alta.decisions/0.1` (`quiet` goes away) |
| Issue | none (asked by an owner) |
| Authors | the maintainers |

## Problem

Every message of an agent alerts its owner the moment it is written. The engine has quiet hours, but only for its
digests of decisions; the guard has its own rules, a brief its own hour. An owner who wants three points a day and
nothing else in between, except what is urgent by their own definition, has no place to say it once.

Asking each agent to hold its messages back is no answer: the agents of a chart are shared by its authors, and an
owner's rest is their own. A message held back is also a message nobody can read.

## Proposal

**An agent always writes in its channel. The owner's mode decides only the alert**: now, at the next brief, or none (the
message is there to be read). One file on the owner's machine, `~/.config/alta/alerts.json`, says it:

```json
{
  "schema": "alta.alerts/0.1",
  "mode": "normal",
  "week": [{ "days": [1, 2, 3, 4, 5], "from": "08:00", "to": "18:00", "mode": "focus" }],
  "modes": [
    { "id": "normal", "title": "Normal", "briefs": ["08:00"], "interrupt": "all" },
    { "id": "focus", "title": "Deep focus", "briefs": ["08:00", "12:00", "18:00"],
      "interrupt": { "words": "A customer can no longer order or pay.", "always": [{ "from": "Bank" }] } }
  ]
}
```

The whole format is on its page, [alta-alerts-0.1](../docs/standards/alta-alerts-0.1.md).

1. **Exact rules first, then the owner's words.** `always` alerts, `never` leaves the message to be read. What no rule
   names is judged against `words` by the main agent's model, asked with no tool and no conversation, which answers yes or no. Without a clear answer,
   asked twice, the message alerts, and says that it was not judged: a model that fails never leaves a silence behind. A mode with words is checked as soon as
   it holds, so that the owner knows of a judge that does not answer before a message needs it.
2. **Silence is the channel's.** A message that does not alert is sent with the channel's own silent sending. A channel
   without one alerts at each message, and the page says so.
3. **The runtime holds the plan alone.** The engine gives it the modes of the days ahead. After the last of them, every message
   alerts: a stopped engine never leaves a silence behind.
4. **A reply to the owner alerts always.** The owner is there and waits for it.
5. **An agent may try first.** A mode can name one, and its minutes (`before`): what the words let through goes to it before it
   alerts. Settled, it is in the brief with what was done; if not, it alerts. The time is a limit the agent cannot move.
6. **Then a person.** After the agent, or alone, a mode can name someone: a group of a channel where they may already answer, and the owner's words on what may be
   passed on to them. Before anything leaves, the model is asked whether all of it may; a doubt keeps it private and the owner is alerted. The person answers with a
   button: they take it, and it waits for the brief; if not, or without an answer in time, it alerts.
7. **The brief takes what waited**, at the hours of the mode.

The quiet hours of the decisions (`[notify] quiet`) are replaced by the modes; `per_day` and `gap` stay.

## Rules

None of `alta lint`: the file is the owner's, never an author's. A chart cannot carry one, read one or ask for one.

## Compatibility

A new file and five verbs a runtime may leave out. `quiet` in `[notify]` is no longer read.
Without a file, a message about decisions alerts at any hour, as the agents' messages do: a mode for the night says otherwise.

## Security and privacy

The file names the owner's rules and dates. It is of mode 600, on the owner's machine, and no agent, chart, log or event
carries it. A message judged against the owner's words is text by someone else: the answer is read as yes or no and
nothing else, the model that gives it has no tool and nothing of the owner's before it, and the worst a message can win is an alert, or its place in the brief. That a text says "urgent" proves
nothing. The agent of `before` has its usual tools: it gets the message as a report to check, gains no permission by it, and works only when the
owner named it. The worst it can do about the alert is delay it by its minutes, or wrongly say it is settled: the brief then says who said so.

A message passed on to a person leaves the owner's hands: it cannot be taken back. So the judgment is on the exact text that leaves, the note of the agent included; only a plain yes
sends it; and everything else is private. A message may try to win that yes: it can only show itself, to someone the owner chose. The answer comes from a group the owner opened to that person: no new access is
given, and a tap from anyone else is refused by the runtime.

## How it is shown

A page Notifications in the settings: the mode of now, the modes, the week, and for each message why it alerted or not.
« Au prochain brief : rien ne presse avant midi. » / "At the next brief: nothing presses before noon."

## Alternatives

- **Hold the messages back.** The owner can no longer look by themselves, and a stopped engine loses them.
- **A rule per agent.** The owner says the same thing as many times as there are agents, and again at each new one.
- **Do nothing.** Owners mute the channel, and miss the one message that mattered.

## Implementation and examples

`core/alerts/modes.ts` (the file, the mode at a time, the briefs, a message, the days ahead); then the server, the
engine's sender, the plugins of the runtimes, the brief, the page.

## Open questions

- A person asked in their own chat, or on another channel: the runtimes take a button there only from someone who may command the agents.
- The notifications of the owner's phone, beside those of the agents.
