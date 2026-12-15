---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
"@altasystem/cli": minor
---

The machine's main agent can lead the space `default` (RFC 0032). A system chart's `main.roles: { "default": "<role>" }`
gives it that role (rule `chart.main-role`); a chart of space scope's `space.main` names a role of its own whose agent
is the main agent where the main agent holds it. The machine's document says `spaces[].roles.<role>.through` and
`spaces[].idle` (schema and descriptions). `spacesView` gives each space its `mainLead` and `idle`, and each instance
`through`; a row of the catalog of a space says `onMain`. `alta status` names the main agent as the lead and whether
its directing is on.
