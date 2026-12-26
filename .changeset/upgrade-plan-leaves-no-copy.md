---
"@altasystem/cli": patch
---

`alta upgrade <folder>` without `--yes` only shows the plan: the copy of the folder it reads is taken back, so an automatic update no longer installs that version without a yes.
