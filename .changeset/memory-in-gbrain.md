---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
---

The memory of a space is in GBrain (`alta.memory/0.2`, RFC 0084, replaces `alta.memory/0.1`): its pages are read as GBrain keeps them, and `alta lint` checks the state a chart writes beside them (`memory/state.json`: the source of GBrain, how far the reading is, the sources followed, the questions).
