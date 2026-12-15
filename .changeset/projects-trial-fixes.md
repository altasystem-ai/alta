---
"@altasystem/cli": patch
---

`alta upgrade` and `alta rollback` take `--space` and `--project`; a failed step prints its reason (the run's `message` or `error`) instead of "see the run journal"; a release whose steps did not all end well is said "recorded, not installed", never "installed".
