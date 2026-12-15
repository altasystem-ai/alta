---
"@altasystem/sdk": patch
"@altasystem/cli": patch
---

`alta lint` warns (`chart.render-skill`) when a skill file of a chart holds a render mark such as `{{owner_display}}`: a skill is copied as it is, so the mark would reach the agent as written. `alta install <chart> --values <file>` no longer stops on "a value is needed" when the chart asks values (alta-os): its first read of what is installed takes the values as partial.
