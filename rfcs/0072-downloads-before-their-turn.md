# RFC 0072: Downloads before their turn

| | |
|---|---|
| State | accepted |
| Format | one field of an install line of `alta.onboarding/0.3` (`ahead`), one script of a module in `alta.chart/0.1` (`download`), one executor (`module.download`), one field of the table of executors (`ahead`) |
| Issue | none |
| Authors | the maintainers |

## Problem

An install does one line after the other, and each line downloads, then installs. While the agents are set up nothing is
downloaded, and on a fast network the large files at the end wait for no reason. A second action cannot simply start: two
that change the machine must not cross ([RFC 0033](0033-a-lock-per-target.md)).

## Proposal

1. **`ahead: { after, do, args }`** on an install line: once the step `after` is done, the interface starts the download
   beside the line being installed. `do` is an executor that only downloads.
2. **`ahead: true`** in the table of executors marks those: they bring files, change no program and no setting, and hold
   one thing of their own. `model.pull` is one.
3. **`module.download { id }`** is the other: it runs the `download` script a module declares beside `install` and
   `check`, and holds only that module.
4. **One installation at a time**, as before. The line's own steps run in their turn and find the files there. A script
   that finds its download still going waits for it.
5. **Nothing starts ahead on a slow network** (under 180 MB a minute, as seen on the lines before), so the first agent and
   its memory never come later than they did.

## What does not change

The single agreement, which already covers these files; the plan and the proof of each step; the order of installation.

## Alternatives

- **Installing several lines at once.** Homebrew, the runtime's settings and the services would cross.
- **A queue of downloads in the server.** The table's locks already say what may go on together.
- **Downloading before the agreement.** It would change the rule that nothing happens before it; not part of this.
