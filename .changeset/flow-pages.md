---
"@altasystem/ui-core": patch
"@altasystem/ui": patch
---

The pages of a flow of a space other than `default` start it, list its runs and open its files: they name it by its key (`<space>--<id>`). "Approve and start" approves the folder as it was shown, not as it is when the button is pressed. A file of a run written again by another round is read again, what was typed for one item is not kept for the next one, and a pick has a button that opens it (`alta-flow-pick`) in place of a file field. A run that could not be read once is read again by itself.
