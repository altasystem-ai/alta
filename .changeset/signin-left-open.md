---
"@altasystem/ui-core": patch
"@altasystem/ui": patch
---

A sign-in left open by a setup page that was closed or loaded again no longer refuses the install that follows. The page stops it as it leaves, and the setup stops one that is still going. A refused agreement names the run going (`AltaError.run`, `RunS.holder`).
