---
"@altasystem/cli": minor
---

`alta flow` starts, follows and answers the runs of a machine's flows from a terminal, through the machine's server (its flows API): `list`, `show`, `start <flow> name=value…` (a file input is a local path, streamed to the server first), `runs`, `status <run> [--watch]` (each step with its mark, what a waiting step asks and the exact command that answers it), `answer <run> <step[@item]> yes | no "<comment>" | --text | --files`, `cancel`, and `approve <flow> [--yes]` for a flow whose files changed since they were approved. `--json` prints the server's document.
