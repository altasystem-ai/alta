---
"@altasystem/sdk": minor
---

`alta lint` checks the state of a machine, `alta.system/1` (named by its `format` field): every problem of the
document's own check gets its rule (`system.format`, `system.key`, `system.status`, `system.id`, `system.todo-step`,
`system.diff`), its fix and its section on the errors page. The JSON Schema `alta.system.schema.json` describes its
fields; the standard page is `docs/standards/alta-system-1.md`, with an example in `examples/system/`.
