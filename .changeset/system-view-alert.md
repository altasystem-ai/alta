---
"@altasystem/ui-core": patch
"@altasystem/ui": patch
---

System view: the alert channel. `SystemView.alert` is the document's `alert`; `alta-system-list` says it in a line above the list (part `alert`, `data-status="none | unusable"`) with the standard's words (`alertText`), and nothing while it is `ready`. `syncReasonWords` becomes `systemReasonWords`: any reason that is not a condition reason, one the standard adds later included (`Unreadable`), says the standard's words, never blank.
