---
"@altasystem/ui-core": minor
"@altasystem/ui": patch
---

An answer, a plan or a choice never goes back to an older one. The client's `changeSave(changes)` replaces `storeSave`: it sends only what changed (`POST /api/save/changes`), so two windows no longer erase each other's answers. A plan made for an older answer is stale, and an undo whose end is not known says so. In the setup, Back gives the earlier answers back, and an answer reopened by Change keeps the focus.
