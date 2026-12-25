---
"@altasystem/sdk": patch
"@altasystem/cli": patch
---

A chart already pulled is no longer installed, updated or gone back to once its repository withdraws or blocks that version: the page and `alta install` say why. A chart of another author that says `"origin": "alta"` is refused by `alta repo index`, `alta pull` and the server. An installed chart is updated from the repository it came from only, and `alta install` and `alta upgrade` name the repository and the author.
