---
"@altasystem/sdk": patch
---

`alta lint` warns (`chart.render-engine`) when an agent file of a community chart holds an engine render mark
(`agents`, `engine`, `os_repo`, `model_primary`, `template_ref`, `telegram_group`, `telegram_topic`): only a machine the
engine set up fills it. The owner marks (`owner_slug`, `owner_display`, `language`, `timezone`, `home`) are now filled
on every machine when a revision is installed, upgraded or rolled back, and kept in its release record.
