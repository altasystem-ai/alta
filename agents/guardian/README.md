# Guardian (core) system agent template

Rendered into the agent's own workspace (`~/.openclaw/workspace-guardian`) by the `agents` part of Alta OS (MANIFEST module
`agent-guardian`; hands `agents/guardian/guardian-act`). Holder of RESERVE (Water, R-050): judgement over the guard scripts,
never a brake. The owner's fillers (`agents/guardian/hooks.json` of the owner OS repo) add to these files; nothing is
replaced silently.

| Placeholder | Meaning | Default |
|---|---|---|
| `{{owner_slug}}` | owner slug (`~/.config/alta/system.toml` `owner`) | none |
| `{{template_ref}}` | Alta Engine tag the agent was rendered from | the installed tag |
| `{{engine}}` | absolute path of the engine runtime checkout (`~/.config/alta/system.toml` `engine`); engine tools and this agent's own script resolve there | none |
| `{{model_primary}}` | model, an owner decision (decision-cache id `guardian-model`) | none |
| `{{os_repo}}` | absolute path of the owner OS repo's runtime checkout (also the exec allowlist entry: approvals match the resolved `{{agents}}/guardian/guardian-act`, not the `~/.local/bin` link) | none |
| `{{home}}` | owner home directory (absolute; the exec allowlist and triggers do no `~` expansion) | none |
| `{{timezone}}` | owner time zone for the night-plan cron | none |
| `{{language}}` | language the agent uses with the owner | owner's language |
| `{{telegram_group}}`, `{{telegram_topic}}` | owner group chat id and the Guardian topic id (automation messages only; never committed) | none |

The display name is fixed, `Guardian (core)` (R-048: core agents are not renamed).

Requirements: `agents/guardian/guardian-act` linked in `~/.local/bin`; the lifecycle module (`pulse.py`, writes status.json and
the Operator activity budget); the task board (Workboard); the backup module (restore tests) for `restore-report`;
the Reviewer (core) reads the guardian ledger daily.

The updates of macOS (`guardian-act macos-updates`) are read on the nightly wake: no automation of their own. When they are
held on this Mac, the Guardian says which version waits, what it brings and when to install it; a person installs it.

`automation/` holds the two job definitions (`alta-bootstrap` agent step 6 creates them disabled; main exports them
into the OS repo's `automations/` with `scripts/sync/export-automations.sh`):
- `night-plan.json` + `night-plan.message.md`: cron 00:15 owner time, isolated, agent turn.
- `over-budget.json` + `over-budget.trigger.js` + `over-budget.message.md`: every 10 min, condition trigger on
  `guardian-act status --json --no-board` (`status_json.operator_budget.over`), 6 h dedupe, no model call otherwise.

Creation: the `agents` part of Alta OS (`alta-step agents apply`), or for this agent alone
`alta-bootstrap apply --part agents --agent guardian`. Its eight steps:
1. render these files, then the owner's fillers, into the workspace;
2. link `guardian-act` in `~/.local/bin`;
3. add the Gateway entry from the team chart `agents/chart.json` (name, identity, model, tools);
4. add the allowlist entries of `exec-approvals.json` (`allow`) to the exec approvals store;
5. bind a Telegram topic to `agent:guardian:main` (skipped when there is no group);
6. create the two automations of `automation/`, disabled (the `modules` part turns every automation on once);
7. run the posture probe (an allowed command runs, any other is refused);
8. check that the owner's model decision (`guardian-model`) is there.

**Mandatory install step: the exec approvals floor** (`../EXEC-APPROVALS-FLOOR.md`). Security `allowlist`, ask
`off`, askFallback `deny` on both layers (agent entry and host approvals). The allowlist holds `guardian-act` only.
A miss is refused with no prompt, and more rights means one more allowlisted binary. Known limits: a session opened
in mode `full` bypasses the floor (no automation may start a Guardian session that way), and "Always allow" on an
automation approval mints a standing grant (never used for the Guardian; the check lists grants).
