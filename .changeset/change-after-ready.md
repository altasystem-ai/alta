---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
"@altasystem/cli": patch
---

A need's provider changes after the release is Ready by a new revision, by plan then agreement: `AltaClient.chartChangePlan`
(POST /api/charts/change/plan, read only) and `chartChange` (POST /api/charts/change). `<alta-step-chain>` keeps the
**Change** button of a need step after Ready; another provider picked there shows the plan of the new revision under
the choice (the new binding, the steps that run again, what leaves the machine), then "Agree to this revision" or
"Keep". A release history record keeps its revision's `bindings`, and `alta status --history` shows the reason
`change`.
