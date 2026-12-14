---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
---

A flow's step may run once per item of a list an earlier step writes: `each` names what that step writes, and its
folder holds `items.json`. The run keeps the items in `lists`; `itemLabel` takes them to show an item by its title,
and `eachWords` gives the words of what a step runs for.
