# spirit-guide

An agent to talk with about meditation, yoga, qigong and Joe Dispenza's work. It helps keep a daily practice and follows
the cycles of the moon.

- **In a conversation**: a question answered simply, or one practice to do now, with its length and its steps.
- **Each morning** (07:00 unless changed): one practice proposed for the day, and a line on the moon when a new or a full
  moon is near.
- **Each evening** (off unless chosen, 21:30): one question on the day's practice; the answer adjusts the next days.

What is practised, planned or to be avoided is kept in the agent's memory. The channel is optional: without one, the
conversation is held in the runtime's own page.

The skills are in `plugins/inner-practices/`: `spiritual-routine`, `meditation`, `yoga`, `qigong`, `joe-dispenza` and
`lunar-cycles`. The dates of the phases come from the table of `lunar-cycles`, which goes to 2031; they are never computed
by the agent.

## Install

`alta install spirit-guide` shows the plan and changes nothing; with `--yes` it installs.

## Tests

`tests/selftest.sh`: compares the table of the moon's phases with what the engine computes. Offline, writes nothing.
