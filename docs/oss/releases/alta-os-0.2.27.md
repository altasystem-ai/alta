# Alta OS 0.2.27 (alpha)

The text of the GitHub release, prepared; the release itself is not published. The last public version is 0.2.24:
0.2.25 and 0.2.26 were test builds. How to publish: [Release process](../RELEASE-PROCESS.md).

## What is new since 0.2.24

**It reads the charts of today.** Charts are now written in `alta.chart/0.2`. An app of version 0.2.24 or older answers
"no chart here" to a chart made with the current `alta` command: this version reads it.

**An install that says what it does**
- The free disk an install needs is said before it starts.
- Downloads show how far they are and how long is left, and an install stopped halfway goes on where it was.
- An account already signed in on the Mac is shown, asked to answer, then kept or changed.

**It repairs more by itself**
- A Postgres that no longer starts after a power cut, a full disk, lost settings, services that stopped, a chat channel that gave up after an outage.
- A repair that failed is tried again later, and what cannot be repaired is told.
- An account its provider refuses is said signed out, and the sign-in is asked for again.

**Settings › This Mac**
- Backup: a disk chosen, a backup every night, a restore tested each Friday.
- Restart after a power cut: the four settings of macOS it takes, and its updates held.

**Channels**: Telegram with one topic per agent, WhatsApp with one group per agent, Slack and Discord in three steps.

**Agents and charts**: an agent made by talking, a chart changed in a conversation, Agent Plugins, charts that take their new versions by themselves.

**Memory**: a page of its own (graph, path, timeline, questions, sources, voice), where the owner corrects what is kept.

**Alerts**: agents always write, and the owner decides what alerts at once and what waits for the next brief.

## To play to the end on the installed app before publishing

The flows of `scripts/ci/app-release-gate.sh` and of the release tester, and these, which no release has played yet:

1. A chart made by the current `@altasystem/cli`, installed on the app.
2. An install on a Mac with less than 20 GB free: said on the list, then room made.
3. A Claude account whose token is revoked: said signed out, the alert received, signed in again.
4. Backup: a disk chosen, a first backup, the night's one, a restore test.
5. An update from 0.2.24 with charts installed.
