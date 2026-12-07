---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

The System view, provisional: `<alta-system-list>` (tabs by kind with their counts, rows grouped to do, installed,
available and, with `outside`, outside any chart) and `<alta-system-drawer>` (one drawer for every kind: the two states
sync and health, why, the last repair, and "Comes from" and the contents that navigate), over `systemView()` of ui-core
and the `alta.system/1` document (its shapes re-exported from the core); `systemSource()` reads GET /api/system and
GET /api/charts, `liveOrDemo()` shows the demo until the route answers; `systemDemo()` in `@altasystem/ui-core/testing`
serves the standard's example. ui-core's conditions are
now the core's: `REASONS` gains `NeedUnmet`, `RuntimeMissing`, `RuntimeLacks` and `RuntimeDegraded`, with their words,
and the words of the reasons RFC 0004 adds (`ObjectMissing`, `ObjectModified`, `ObjectExtra`, `PartDrift`, `NotObserved`).
