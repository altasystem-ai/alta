---
title: "Resources in the World app's formats"
type: "reference"
---

# Resources in the World app's formats

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/world-resources.md"><code>docs/standards/world-resources.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/quests/standard.ts`](https://docs.altasystem.ai/reference/advanced/core-api/quests-standard) (`StepView.short`). The type, the probe and the rules: [resources](https://docs.altasystem.ai/reference/advanced/specs/resources).
Author guide: `docs-world/guides/quests/resources.md`.

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

- `Step.resources` is read in `alta.game/0.2` and later, and in quest fragments of any version the game reads. The
  client shows the step's `short` line instead of the step's "Do it" or "I did it".
- `resources` on a step or a choice needs `alta.game/0.2` (`game.v2-field`). JSON schema: `$defs.resources` of the
  game, quests and item schemas.
- "Wake your Daemon" greys its local model below `memory: "16Gi"` or `disk: "10Gi"`, the resources of the provider
  `local`; a test keeps the quest's copy equal to it. The step "Give it a local model" says the same.
- The server's `Host.machine` reaches the page in `/api/game.host.machine` ([world-routes](world-routes)).
