# RFC 0053: A time of day

| | |
|---|---|
| State | accepted |
| Format | one kind of value of `alta.chart/0.1` (`time`), one field of an ask of the `screens` of `alta.onboarding/0.3` (`when`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart that does something every day at an hour the owner picks had only a text for it: typed by hand, checked with a
pattern, and shown as a text field. What a switch turns on, an evening edition, had its hour on another screen.

## Proposal

1. **`kind: "time"`**, `HH:MM` on 24 hours. An interface draws it with an hour picker. `schedule.daily: "$<id>"` names a
   value of this kind only (`chart.ref-kind`).
2. **`screens.questions[].asks[].when`**, the condition of RFC 0052 for one question of a screen: the hour appears on the
   same screen once the switch before it is on.

## What does not change

`daily: "HH:MM"` written in the chart, `cron` and `every`. The time zone, the owner's.
