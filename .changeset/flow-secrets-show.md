---
"@altasystem/cli": patch
---

`alta flow show` lists the secrets a flow's script steps need and whether each is set on the machine (never its value),
and `alta flow start` refuses a flow whose secret is missing before anything starts, naming each secret and the file
it goes in (`~/.local/state/alta/flows/secrets.env`, a line NAME=value, mode 600).
