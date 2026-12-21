---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
---

A project carries a context (`projects[].context` of `alta.spaces/0.1`: instructions, context files of its folder,
its agents), given to the agent with the first turn of a session started in the project (`session.prompt`'s `context`).
The spaces client reads and writes it (`projectContext`, `setProjectContext`, `projectFolder`).
