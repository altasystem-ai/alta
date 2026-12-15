---
"@altasystem/sdk": minor
"@altasystem/cli": patch
---

A chart's own skill (`skills[]` `{ slug, path }`) may carry a `when`: it is given to its agents only while its value
holds (a mission turned on), and is neither checked nor wanted otherwise; a `when` on a pinned skill is `chart.when`.
`alta uninstall` prints the removal's own summary, which names the folder of the archive, and `alta install --yes`
prints a step's notice under it, also when the step is already there.
