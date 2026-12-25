---
"@altasystem/sdk": patch
---

`alta lint` refuses a flow whose schedule cannot exist (a value out of its field, an unknown time zone) and a step's `timeout` or `retry.wait` above 24 days, which the engines cannot hold.
