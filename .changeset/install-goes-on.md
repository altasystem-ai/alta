---
"@altasystem/ui-core": minor
"@altasystem/ui": patch
---

An install goes on when its page goes away: `AltaClient.chartDrive(id)` asks the server to run the steps left of an
install the owner agreed to (`POST /api/charts/drive`), and `<alta-setup>` calls it when it leaves its install phase
before the end.
