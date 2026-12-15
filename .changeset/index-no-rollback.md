---
"@altasystem/cli": patch
---

`alta repo update` refuses an index generated before the one already cached, even when its signature holds: an old
signed index can no longer bring back a version withdrawn since.
