---
"@altasystem/ui-core": patch
---

The flows client sends a file with the token header `X-Alta-Token`: it still sent `X-World-Token`, which the server no longer reads, so a file given to a flow from a page was refused.
