---
"@altasystem/sdk": patch
"@altasystem/cli": patch
---

`alta lint` names a field of the wrong type (a number where a list goes, an empty entry) where it is written, in the
extensions Alta OS reads as in the core, instead of stopping on an exception. A folder with a link that loops is read
once. An archive that is not one is refused.
