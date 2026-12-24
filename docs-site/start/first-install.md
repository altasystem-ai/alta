---
title: Install a chart on a Mac
type: tutorial
description: "Install Alta OS, read the plan of the chart from the Quickstart, install it, check that it works, then upgrade, roll back and uninstall it."
---

# Install a chart on a Mac

By the end of this page, the chart of the [Quickstart](/start/quickstart) runs as an agent on your Mac, and `alta status` shows that it works.

<Prereqs time="10 minutes, plus the Setup of Alta OS">

- A Mac with Apple silicon, macOS 13 or later.
- The folder `morning-brief/` and the `alta` command, both from the [Quickstart](/start/quickstart).

</Prereqs>

<Steps>

<Step title="Install Alta OS" id="install-alta-os">

Download the app from the [Alta OS 0.2.24 release](https://github.com/altasystem-ai/alta/releases/tag/v0.2.24), drag it to Applications and open it.

The app opens on its **Setup** page. **Start** begins it: answer its questions and let the install finish. The app gives its own estimate for the whole install: 20 minutes to 1 hour. The app opens once everything it needs is there; one last download, a model that sorts the memory, goes on in the background. The app can be quit meanwhile: the install goes on by itself when it is opened again.

Keep the app open: `alta` installs charts through it. To check that `alta` finds it:

```sh [Terminal]
alta status
```

The first line says when the machine was last read; below it, the charts the Setup installed. If `alta` says `no server of this machine is running`, open the app. Details: [Install Alta OS](/start/alta-os).

</Step>

<Step title="Read the plan" id="read-the-plan">

In the folder that holds `morning-brief/`, give `alta install` the folder, with `./` in front. Without `--yes`, it prints the plan and installs nothing.

```sh [Terminal]
alta install ./morning-brief
```

The first line starts with `copied morning-brief 0.1.0`: `alta` checked the folder, then copied it where the server reads it. The plan follows. Here it is as a test server prints it for a machine that thinks with the Claude subscription:

<!-- example: docs-site/.generated/chart-quickstart/install.txt -->
```text [Output]
(drawn from the CLI)
```

It is the plan `alta template` printed in the Quickstart, now computed by the server of your Mac. On your Mac:

- the address after `on` is the one of your app;
- `needs`, `risk`, `network`, `sign-ins` and `repairs` follow the AI chosen in the Setup. With a model on the Mac, `needs` says `Thinking with a model on this machine` and there is no `sign-ins` section;
- the last line starts with `Nothing installed (only the copy above was made)`.

</Step>

<Step title="Install it" id="install-it">

```sh [Terminal]
alta install ./morning-brief --yes
```

`alta` prints the plan again, then runs each part in order and checks each proof. On a Mac that thinks with a model on the machine, the output ends like this:

```text
release morning-brief 0.1.0, revision 1: recorded
  part-bind-need-mind: already there
  part-agent: Create the agent morning-brief
      openclaw agents add morning-brief --workspace ~/.openclaw/workspace-morning-brief --non-interactive --json
      done
proofs:
  ok      chart morning-brief
  ok      chart morning-brief: need mind
  ok      model
  ok      agent morning-brief
```

A part shows its command, then `done`; it says `already there` when its proof already holds. The install worked when every line under `proofs:` starts with `ok`. A line that starts with `not yet` is a proof `alta status` keeps following.

</Step>

<Step title="Check that it works" id="check-it">

```sh [Terminal]
alta status morning-brief
openclaw agent --agent morning-brief --message "Who are you?"
```

In the output of `alta status`, the line to read is the release's. When all is well, it says `morning-brief 0.1.0, revision 1: As wanted, Works`: the first words answer "is it as installed?", the last one "does it work?".

The second command asks the agent a question through OpenClaw, the runtime the Setup installed. The app counts the new chart too: **System**, page **Overview**, under **What runs**.

</Step>

<Step title="Upgrade it" id="upgrade-it">

Edit `morning-brief/agents/morning-brief/SOUL.md`, then raise `"version"` in `chart.json` to `0.1.1`. [`alta upgrade`](/reference/cli/upgrade) makes a new revision of the release:

```sh [Terminal]
alta upgrade ./morning-brief --yes
alta status --history morning-brief
```

The upgrade says `upgrade morning-brief: revision 1 (0.1.0) → revision 2 (0.1.1)`, then runs like an install: parts already there are kept, and an agent whose files changed is written again. The history lists both revisions, the current one marked with `*`.

</Step>

<Step title="Roll it back" id="roll-it-back">

[`alta rollback`](/reference/cli/rollback) goes back to the revision before. It takes the chart's id, not the folder:

```sh [Terminal]
alta rollback morning-brief --yes
```

Going back is a new revision, never a deletion: the output says `release morning-brief 0.1.0, revision 3 (back to revision 1): recorded`. Without `--yes`, the command prints its plan and changes nothing.

</Step>

<Step title="Uninstall it" id="uninstall-it">

[`alta uninstall`](/reference/cli/uninstall) runs each part's undo in reverse order, then archives the release record:

```sh [Terminal]
alta uninstall ./morning-brief --yes
```

The last line is `release morning-brief: uninstalled, its record archived`. `alta status morning-brief` now answers `no release of morning-brief on this machine`. The folder `morning-brief/` is untouched.

</Step>

</Steps>

## If something fails

| What `alta` says | What to do |
| --- | --- |
| `no server of this machine is running` | Open the Alta OS app, then run the command again. |
| `a folder morning-brief/ with a chart.json is here` | Add `./` in front of the folder: `alta install ./morning-brief`. |
| `morning-brief requires alta-os, not installed here` | Finish the Setup in the Alta OS app. |
| `alta-os is Alta OS itself: … a folder does not replace it` | Alta OS changes with its own updates only. Any other chart it carries can be replaced by a folder. Nothing was copied. |
| `not installed: fix the problems first` | The folder does not pass `alta lint`: fix what it reports. Nothing was copied. |
| `morning-brief 0.1.0 is installed here (revision 1)` | The chart is installed already. `alta upgrade ./morning-brief` makes a new revision. |
| `is recorded here (revision 1) but does not work yet` | A part did not end well. `alta status --todo` says what is left; then `alta upgrade morning-brief --yes` runs the parts again. |

More cases: [Troubleshooting](/troubleshooting).

<NextSteps :items="[
  { title: 'Package an agent', text: 'A real agent, with a sign-in, a schedule and a repair.', link: '/charts/guides/agent', kind: 'guide' },
  { title: 'Find and install a chart', text: 'Search the store and install a chart someone else published.', link: '/marketplace/find-and-install', kind: 'tutorial' },
  { title: 'How Alta works', text: 'From a folder on a disk to an agent on a machine.', link: '/start/how-it-works', kind: 'concept' },
]" />
