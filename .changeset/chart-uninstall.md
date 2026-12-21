---
"@altasystem/ui-core": patch
"@altasystem/ui": patch
---

The page of a chart offers "Uninstall" ("Désinstaller"): a chart is installed on the machine or in a workspace, never in an agent. `<alta-chart-detail>` no longer takes an `agent` attribute, and `charts.detail.removePlain` is gone.
