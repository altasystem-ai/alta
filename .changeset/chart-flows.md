---
"@altasystem/sdk": minor
---

A chart ships its flows: `flows: ["flows/<flow id>"]` (rule `chart.flows`), each added to the machine by a part of the new executor `flow.add { flow }`, whose plan card lists the flow's files with their sha256 and what starts it; the owner's agreement is the approval of those files. New check type `flow { id }`: the flow is on the machine, valid and approved as it is now.
