---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

The System view, provisional: `<alta-system-list>` (tabs by kind with their counts, rows grouped to do, installed,
available and, with `outside`, outside any chart) and `<alta-system-drawer>` (one drawer for every kind: the two states
sync and health, why and since when, its todos with why and what they need, the last repair in words, and "Comes from"
and the contents that navigate), over `systemView()` of ui-core and the `alta.system/1` document (its shapes
re-exported from the core): "to do" is "has a todo", a todo goes to the object its step names exactly, no repair is
picked; when the document was read, "demo" or "out of date". `systemSource()` reads GET /api/system and GET
/api/charts, `liveOrDemo()` shows the demo until the route answers; `systemDemo()` in `@altasystem/ui-core/testing`
serves the demo world's document as it is. ui-core's conditions are
now the core's: `REASONS` gains `NeedUnmet`, `RuntimeMissing`, `RuntimeLacks` and `RuntimeDegraded`, with their words,
and the words of the reasons RFC 0004 adds (`ObjectMissing`, `ObjectModified`, `ObjectExtra`, `PartDrift`, `NotObserved`).
