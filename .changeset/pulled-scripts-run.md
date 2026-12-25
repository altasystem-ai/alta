---
"@altasystem/cli": patch
---

`alta pull` writes a script (a file that begins with `#!`) with the right to run. The archive keeps no rights, so a module downloaded from a repository could not be installed: the engine refused its scripts.
