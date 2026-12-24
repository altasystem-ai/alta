---
"@altasystem/ui-core": minor
"@altasystem/ui": patch
---

The minutes left of an install start from the network's speed already seen when the page is opened again and when the app opens: `installClock(seen)` takes it, `clock.seen()` gives it, `networkText()` and `networkSeen()` write and read it in the save (`answers.network.<chart>`).
