---
"@altasystem/ui": patch
---

An element moved elsewhere in the page (disconnected, then connected again) takes the page's children once: what it
drew itself is no longer taken for the page's extra children, so a part it stops drawing goes away.
