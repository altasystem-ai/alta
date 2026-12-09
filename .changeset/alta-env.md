---
"@altasystem/cli": minor
---

Breaking: the environment variables are named after Alta, not after the game. Every `WORLD_*` variable is now `ALTA_*`: `alta` reads `ALTA_TOKEN` and `ALTA_PORT` to reach a machine's server, `ALTA_CHARTS` for more chart folders, and `ALTA_SANDBOX`, `ALTA_BIN_PATH` and `ALTA_OPENCLAW` in the sandbox. `WORLD_HOME`, the home folder used in place of yours, becomes `ALTA_USER_HOME` (`ALTA_HOME` keeps its meaning). The old names are no longer read.
