---
"@altasystem/cli": patch
---

`alta flow` names a flow of a space by the key it is started with: `alta flow list` shows `<space>--<flow>` and the space, `show`, `start`, `runs` and `approve` take the key or the flow's id with `--space <space>`, and every command it prints (start a run, approve, show) works as printed.
