---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
"@altasystem/cli": patch
---

A chart's own skill reaches an agent: in a chart with agents, a skill that no agent lists in its `skills` and no part
`workflow.install` installs is refused (new rule `chart.skill-unlisted`). The check `skill` takes an optional `agent`,
and the step of `agent.create` is proven only when the agent has each skill its entry lists. A todo of `alta.system/1`
names the objects it is about (`objects`); `InstanceRow.todos` carries them for a page. `alta status --todo` says what
each todo is about, and `alta status --space <id>` lists that space's releases.
