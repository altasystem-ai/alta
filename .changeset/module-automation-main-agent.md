---
"@altasystem/sdk": patch
"@altasystem/cli": patch
---

An automation a chart gives the machine's main agent (`agent: "main"`, what `alta chart new --kind module` writes) is made by the step that turns it on, and taken away with the chart: it had nothing to turn on, so the install failed. `alta lint` refuses such an automation when no part turns it on.
