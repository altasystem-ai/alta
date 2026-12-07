---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

The System view, provisional: `<alta-system-list>` (tabs by kind with their counts, rows grouped to do, installed and
available) and `<alta-system-drawer>` (one drawer for every kind, where "Comes from" and the contents navigate), over
`systemView()` of ui-core and a proposed `alta.system/1` document; `systemDemo()` in `@altasystem/ui-core/testing`.
ui-core's conditions are now the core's: `REASONS` gains `NeedUnmet`, `RuntimeMissing`, `RuntimeLacks` and
`RuntimeDegraded`, with their words.
