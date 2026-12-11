---
"@altasystem/cli": patch
---

The consent step's lines no longer take the chart's title as their subject, so they read right for a plural title:
"Asked by The core agents: …", "- Thinking with the Claude subscription", "- Messages sent to the local inbox"
(French: « Demandé par … », « Réflexion avec … », « Messages envoyés … »). The `bindingLines` helper no longer takes a
title.
