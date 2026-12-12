---
"@altasystem/cli": patch
"@altasystem/sdk": patch
---

An installed chart no longer shows "Not read" because of a part that was already there when it was installed: the guard
reads it. An automation whose last run failed shows as broken (`LastRunFailed`). A new chart's summary says that its
author has not described it yet, instead of an instruction.
