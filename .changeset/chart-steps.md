---
"@altasystem/sdk": minor
---

A chart's generated install has a step per need (`need-<id>`, a choice of provider ids, answered with no question
when the player's own pick, default or only candidate fits) and per value (`value-<id>`, kept in the release), in the
install order of RFC 0003 (each part preceded by what it waits for). A part may carry `host` (rule `chart.part-host`);
`chart.part-os` is a warning when the executor runs on some of the chart's systems only. The check `chart` takes
`value` or `need` (rule `check.chart`); `saves: "values.<id>"` is refused in a file (rule `step.saves`).
