# Resources in the World app's formats

Code: `core/quests/standard.ts` (`StepView.short`). The type, the probe and the rules: [resources](resources.md).
Author guide: `docs-world/guides/quests/resources.md`.

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

- `Step.resources` is read in `alta.game/0.2` and later, and in quest fragments of any version the game reads. The
  client shows the step's `short` line instead of the step's button (the one that runs it, or "I did it").
- `resources` on a step or a choice needs `alta.game/0.2` (`game.v2-field`). JSON schema: `$defs.resources` of the
  game and quests schemas.
- "Wake your Daemon" greys its local model below `memory: "16Gi"` or `disk: "10Gi"`, the resources of the provider
  `local`; a test keeps the quest's copy equal to it. The step "Give it a local model" says the same.
- The server's `Host.machine` reaches the page in `/api/game.host.machine` ([world-routes](world-routes.md)).
