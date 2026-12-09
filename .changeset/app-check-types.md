---
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

Breaking: the protocol's check types are its own (RFC 0008). `entity`, `world`, `mission`, `seen` and `item` are Alta World's: `@altasystem/sdk/world` registers them on import, with their rules (`check.entity`, `check.world`, `check.seen`, now on World's errors page) and their descriptions; `@altasystem/sdk` alone refuses them with the entry to import (`check.type`). An app adds its own check types in code with `registerCheckType(def, info?)` (`AppCheckType`: `type`, `app`, `entry`, `answeredBy`, `problems`, …); nothing from a file adds one, and a chart's proof never uses one. `CHECK_TYPES` lists the protocol's types and the registered ones, each with its `space`. The executor `item.data`, which never ran, is removed.

In `@altasystem/cli`, `alta template` shows the consent of a chart's install as the protocol gives it: `--consent` prints its words, and `--json` carries `consent` (title, text, asks, risk, needs, online services, repairs). The page of `alta lint` in the protocol's reference no longer lists World's `--game` option.
