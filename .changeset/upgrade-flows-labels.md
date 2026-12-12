---
"@altasystem/cli": patch
---

`alta upgrade` of a chart that ships a flow runs its `flow.add` part again when the flow's files changed (the proof
`flow` compares the machine's copy with the release's chart), so the machine gets the new flow, approved. Agents an
upgrade keeps stay "As wanted" at the new revision instead of "written for revision 1, not 2". The plan says, part by
part, what is kept, changed, new or removed against the installed revision.
