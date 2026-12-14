---
"@altasystem/sdk": minor
---

Threads between agents of one space (RFC 0023) now run: the consent step lists, per agent, whom it may ask, who may ask it and the work it takes (`threadsConsentLines`, `PlanConsent.threads`); `alta template` suggests a `threads` block for each agent that holds a role in its space; `alta runtime test` checks the conformance charts of threads.
