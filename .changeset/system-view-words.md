---
"@altasystem/ui-core": patch
"@altasystem/ui": patch
---

The System view says a status and a reason of `alta.system/1` in the standard's words (`content/copy/<lang>/system.json`
through the core's `statusWords` and `reasonWords`: "As wanted", "Not as wanted", "Not read"), the same as the game
and the command line (`statusWord`, `syncReasonWords` in ui-core); its marks are hidden from screen readers, the words
beside them say the state. Checked against the document the server writes once a runtime is observed: modified,
missing, extra, wanted and seen, the revision the objects carry, what is outside any chart.
