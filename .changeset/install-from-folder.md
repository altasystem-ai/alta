---
"@altasystem/cli": minor
---

alta install, upgrade and uninstall take a chart folder: `alta install ./morning-brief` lints it, copies it to
`~/.local/share/alta/charts/local/<id>/` and installs it through the machine's server; an id the server already reads
from another folder is refused before anything is copied.
