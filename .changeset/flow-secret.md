---
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

A chart asks the passwords and keys its flows need at install: the sign-in `flow.secret`, proven by the check `flow-secret`. `alta lint` refuses a chart whose flow needs a secret no sign-in asks.
