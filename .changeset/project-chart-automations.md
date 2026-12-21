---
"@altasystem/sdk": minor
---

A chart of scope `project` may declare `automations`: each names a role of its space as its agent (`"agent": "role:lead"`, the role in `space.requires`) and a part `automation.enable` creates it in the project. `chart.project-scope` checks both (RFC 0047).
