---
"@altasystem/ui-core": patch
---

The queue of decisions is read only as `alta.decisions/0.1` writes it: `spacesSource().decisions()` checks the answer with core's own check and refuses any other as `bad-queue` with its first problems, so a page shows a notice instead of reading a field that is not there. The server never serves a queue file that fails the standard (a file an earlier version wrote without `waiting`): it builds the queue again and serves that build, or answers 503 `QueueInvalid`.
