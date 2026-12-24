# RFC 0052: A question asked for one answer only

| | |
|---|---|
| State | accepted |
| Format | one field of a value of `alta.chart/0.1` (`when`), one field of a question of the `screens` of `alta.onboarding/0.3` (`when`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart that offers an optional part, such as an audio read aloud, asks where it goes and which voice reads it. The
second question means nothing when the answer to the first is "none", and it was asked all the same. A part, a sign-in,
a service and a required chart already have a `when`; a value had none.

## Proposal

1. **`values.<id>.when`**, `{ value, is }`, the condition the other fields use. The value is asked, kept and required
   only while another value of the chart has one of these answers. With another answer the chart runs as if it did not
   declare it: it has no step, no answer in the release, not even its default, and a condition on it does not hold.
   The value it names is always asked: it has no `when` itself, and there is one level, with no and, or, not.
2. **`screens.questions[].when`**, the same for the guide that draws the questions as screens: it names a question asked
   before it.

## What does not change

A value with no `when`. The questions of a chart installed. What a `when` may test.
