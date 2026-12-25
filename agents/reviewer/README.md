# Reviewer (core) system agent template

Rendered into the agent's own workspace (`~/.openclaw/workspace-reviewer`) by the `agents` part of Alta OS (MANIFEST module
`agent-reviewer`; charter `agents/reviewer/REVIEWER.md`, an Engine file; review input `agents/reviewer/reviewer-daily.sh`). Holder of AUDIT (Metal, R-050).
The owner's fillers (`agents/reviewer/hooks.json` of the owner OS repo) add to these files; nothing is
replaced silently.

| Placeholder | Meaning | Default |
|---|---|---|
| `{{owner_slug}}` | owner slug (`~/.config/alta/system.toml` `owner`) | none |
| `{{template_ref}}` | Alta Engine tag the agent was rendered from | the installed tag |
| `{{model_primary}}` | model for merge reviews and the daily review, an owner decision (decision-cache id `reviewer-model`) | none |
| `{{model_long_review}}` | payload model of the weekly and monthly review automations | none |
| `{{os_repo}}` | absolute path of the owner OS repo's runtime checkout | none |
| `{{engine}}` | absolute path of the engine runtime checkout (`~/alta_system/alta-os/engine` on {{OWNER_NAME}}'s Mac); the second merge-gate entry fixes `-C` to it | the engine the bootstrap runs from |
| `{{agents}}` | absolute path of the core agents' folder, for the Reviewer's own scripts in the exec allowlist | next to the engine |
| `{{workflows}}` | absolute path of the modules checkout; the third merge-gate entry fixes `-C` to it, and its `tests/run.sh` and `agent-precommit.sh --scan-tree` entries are bound to it | `~/alta_system/alta-os/modules` (`~/.config/alta/system.toml` `workflows` overrides) |
| `{{language}}` | language the agent uses with the owner | owner's language |
| `{{timezone}}` | time zone of the review schedules (`automation/*.json`) | owner's time zone |
| `{{owner_name}}` | the owner's display name (`~/.config/alta/system.toml` `display_name`), in the weekly and monthly messages | none |

The display name is fixed, `Reviewer (core)` (R-048: core agents are not renamed).

Requirements: the Engine charters `agents/architect/ARCHITECT.md` and `agents/reviewer/REVIEWER.md`; the owner OS repo with
`architect/rules-registry.md`, `architect/owner.md` (flip commit record) and `scripts/checks/alta-os-check`; `agents/reviewer/reviewer-daily.sh` and `agents/reviewer/reviewer-act` linked in `~/.local/bin`; the task board (Workboard) for cards; the
lifecycle module (`scripts/run/pulse.py check`) for the Reserve read; the RUN agent (Operator (core)) re-queues a missed review.

Creation: the `agents` part of Alta OS (`alta-step agents apply`), or for this agent alone
`alta-bootstrap apply --part agents --agent reviewer`. Its eight steps:
1. render these files, then the owner's fillers, into the workspace;
2. link `reviewer-act`, `reviewer-daily.sh` and `reviewer-fresh.sh` in `~/.local/bin`;
3. add the Gateway entry from the team chart `agents/chart.json` (name, identity, model, tools);
4. add the allowlist entries of `exec-approvals.json` (`allow`) to the exec approvals store;
5. bind a Telegram topic to `agent:reviewer:main` (skipped when there is no group);
6. create the three review automations of `automation/{daily,weekly,monthly}.*`, disabled (the `modules` part turns every automation on once); weekly and monthly deliver their summary to the owner;
7. run the posture probe (an allowed command runs, any other is refused);
8. check that the owner's model decision (`reviewer-model`) is there.

Hand-off: main runs `reviewer-fresh.sh` (linked from `agents/reviewer/`) right before every review hand-off. It archives the
Reviewer's idle sessions so each review starts fresh, never touches a session still working, and never blocks the
hand-off (`OK fresh` | `OK reset <n>` | `SKIP busy ...` | `FAIL ...`).

**Mandatory install step: the exec approvals floor** (`../EXEC-APPROVALS-FLOOR.md`). Security `allowlist`, ask `off`,
askFallback `deny` on both layers; the allowlist is exactly the 34 `allow` entries of `exec-approvals.json`
(each `~/.local/bin` link also by its resolved OS-repo path, `argPattern`s kept), nothing more. Known limits there: a `full` session
bypasses the floor, and "Always allow" mints a standing grant.
