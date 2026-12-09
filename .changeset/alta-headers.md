---
"@altasystem/cli": minor
"@altasystem/ui-core": minor
---

Breaking: the server's HTTP headers are named after Alta, not after the game. The token header `X-World-Token` is now `X-Alta-Token` (`alta` and `createAltaClient` send it), the signed header of hosted mode `X-World-Auth` is now `X-Alta-Auth` (same value, same signed string), and the page keeps its token in `sessionStorage["alta.token"]` instead of `"world.token"`. The old names are no longer read.
