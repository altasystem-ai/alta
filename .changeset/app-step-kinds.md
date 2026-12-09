---
"@altasystem/sdk": minor
---

Breaking: the protocol's step kinds are its own (RFC 0009): `manual`, `choice`, `check`, `action`, `command` and `link`. `mission` is Alta World's: `@altasystem/sdk/world` registers it on import, with its field (`mission`, no longer on the protocol's `Step` nor in its step schema), its rules (`step.mission-brief`, `step.mission-kind`, now on World's errors page with `mission.agent` and `mission.text`, checked by the validator itself) and its proof (the check `mission`); `@altasystem/sdk` alone refuses a `mission` step with the entry to import (`step.kind`). An app adds its own step kinds in code with `registerStepKind(def, info?)` (`AppStepKind`: `kind`, `app`, `entry`, `field`, `problems`, `proof`); nothing from a file adds one. `STEP_KIND_INFO` is now a list of `{ kind, means, space, field? }`, with the protocol's kinds and the registered ones; `stepProof(step)` says what proves a step; `MissionSpec` moves to the World entry.
