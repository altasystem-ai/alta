---
"@altasystem/sdk": minor
---

A step of a flow that joins the items of a list may go on without the ones that failed (`"partial": true`, RFC 0052): it is told which are missing and why, and the run ends done with their errors kept.
