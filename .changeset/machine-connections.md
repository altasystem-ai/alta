---
"@altasystem/sdk": minor
"@altasystem/cli": minor
"@altasystem/ui-core": minor
---

The connections of a machine (RFC 0031): a module chart may say it is a connector (`connects { kind, directions? }`, rule `chart.connects`), and a catalog row says `listed`, `connects` and what the chart uses (`uses`); a space keeps what it uses each channel for and its layout (`channels`, rule `spaces.channels`, route `POST /api/spaces/<space>/channels/<provider>` and `alta space channel`); the machine's document lists its channels, sources and accounts (`connections`, `todo[].connection`, rule `system.connection`) and how far its first setup is (`setup`, rule `system.setup`). The demo machine's document has them.
