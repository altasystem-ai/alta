---
"@altasystem/sdk": patch
---

The system chart is found by its kind `system`, never by its id: `ROOT_CHARTS` is replaced by `rootFolder(chart)`, which lets an Alta chart of kind `system` live in the folder `engine/` whatever its id.
