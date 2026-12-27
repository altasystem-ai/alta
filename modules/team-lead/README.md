# team-lead: the director of a space

An agent chart (`kind: "agent"`, installed once per space, `space.roles.lead: "director"`): the one agent of a space
that speaks to the owner for it. It holds the profile of the space with the owner, hands work to the other agents of
the space (its members) through threads, and writes the weekly report from what the members write.

```sh
alta lint --strict modules/team-lead
alta install modules/team-lead     # the plan first; --yes runs it (in the space default)
```

## What the chart ships

| | |
|---|---|
| `agents/director/` | the director (`SOUL.md`, `IDENTITY.md`, `AGENTS.md`): knowledge, thread and event tools, the channel of the space; no web, no command, no `channel.send` |
| `plugins/workspace-lead/` | the four skills of the director, as an Agent Plugin: it can be installed alone |
| … `skills/lead-interview/` | the interview: read first, propose blocks, ask only what blocks work, one question at a time; "later" is an answer |
| … `skills/lead-handover/` | handing work to a member with `thread.open`, and using its result |
| … `skills/lead-weekly-report/` | the request of the week, then the report |
| … `skills/lead-decisions/` | what waits for the owner, and how to speak of it without deciding |
| `automations/report-<day>.message.md` | the request of the week; one automation per day, only the one of the chosen day is installed |
| `flows/weekly-report/` | the report, two hours after the request |
| `flows/ask-owner/` | a question of the director to the owner, through the queue of decisions |

## The contract with the members

A member chart of the space (`space.requires: ["lead"]`) may rely on these ids; `tests/team-lead.test.ts` keeps them.

- **Blocks** of the profile, scope `space`: `offer`, `audience`, `positioning`, `goals`, `voice`, `material`. A
  member lists the ones it reads in `knowledge.reads`.
- **Documents** it writes: `team-lead.weekly-report`, `team-lead.decision-note`, `team-lead.handover`.
- **Threads**: the director opens a thread with `role:member` (a task the member declares, or a plain question) and
  answers any member's question. It takes no task.
- **Events**: `chart.team-lead.brief.completed` (fact `blocks`: every block at least proposed),
  `chart.team-lead.report.requested` (fact `week`, an ISO week such as `2026-W51`), `chart.team-lead.report.sent`
  (fact `week`), and, for its own flow, `chart.team-lead.decision.needed` (facts `file`, `block`).

## The weekly report

1. On the day the owner chose (value `report-day`, Monday by default), at 06:00 owner's time, the automation of that
   day asks the director to say `report.requested` with the week.
2. Each member starts its own flow on `chart.team-lead.report.requested`, writes a document of its own kind
   `<member chart>.week`, and says its own `report.ready`.
3. Two hours after the request (the `quiet` of the trigger of `weekly-report`), the director reads the space's
   documents of the week (kinds ending in `.week`) and writes the `weekly-report`, then the flow says `report.sent`.

A member installed later needs no change here. The flows start on events, which needs Inngest (module
`flows-inngest`).

## Asking the owner

The director never sends a message on its own. What waits for the owner reaches the owner through the queue of
decisions and its budget of messages and reminders (alta-decisions-0.1 §4):

- a block the director proposed is an item of the queue until the owner confirms or declines it;
- a question that needs an answer goes through `ask-owner`: the director writes it in a file, says
  `decision.needed`, and the flow asks the owner (a person's text step), at most once a day, then keeps the answer as a
  `decision-note`.

## Limits of this version

- The report's time is fixed (06:00 for the request, about 08:00 for the report): an automation's `cron` takes no
  value, so only the day is the owner's choice.
- The director's name is the chart's (Ada): no field gives an agent of an agent chart a name chosen at install.
- The director answers threads, so it has no tool that reaches outside (`chart.threads-outward`): it reads the site
  through the documents of the space and through the members, and the report reaches the owner in the documents of
  the space, not on the channel.

## Tests

`tests/team-lead.test.ts`: lint with no warning, the contract's ids, the flows' validity, the install plan per day,
the consent.
