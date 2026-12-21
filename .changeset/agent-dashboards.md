---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
---

A new format, `alta.dashboard/0.1`: the manifest of a dashboard an agent writes beside its page
(`dashboards/<name>.html` and `<name>.json`). `alta lint` checks it (`dashboard.schema`, `dashboard.field`), and the
client lists the dashboards of a space (`dashboardsSource`).
