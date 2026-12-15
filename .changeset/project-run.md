---
"@altasystem/cli": minor
"@altasystem/sdk": patch
---

A project's development team started on a request: `alta project ask <id> --space <space> "<request>"` (or `--file
<path>`) shows the plan card of the new executor `project.run`, asks the owner's yes (or `--yes`), follows the run and
prints the team's answer, whether it ends on a question, and the git state after. The server needs `--allow-projects`.
The executors' reference describes `project.run`.
