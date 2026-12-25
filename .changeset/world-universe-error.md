---
"@altasystem/sdk": minor
---

`@altasystem/sdk/world` no longer exports `UniverseError`: nothing ever threw it. Remove it from your imports; `checkUniverse` returns the list of problems.
