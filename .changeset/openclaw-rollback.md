---
"@altasystem/sdk": patch
"@altasystem/cli": patch
---

A runtime that stops answering after a new version goes back to the last one that worked: the repair `runtime.rollback` (RFC 0050). While OpenClaw works, its data is copied once a day; when a new version no longer starts after three restarts, the guard puts the earlier version back, with data it can read, and keeps the current data aside.
