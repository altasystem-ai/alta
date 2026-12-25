# Operator (core) system agent template

Rendered into the agent's own workspace (`~/.openclaw/workspace-operator`) by the `agents` part of Alta OS (MANIFEST module
`agent-operator`; hands `agents/operator/operator-act`). Holder of RUN (Fire, R-050): restores service through named runbook
steps, never improves. The owner's fillers (`agents/operator/hooks.json` of the owner OS repo) add to these files; nothing is
replaced silently.

| Placeholder | Meaning | Default |
|---|---|---|
| `{{owner_slug}}` | owner slug (`~/.config/alta/system.toml` `owner`) | none |
| `{{template_ref}}` | Alta Engine tag the agent was rendered from | the installed tag |
| `{{engine}}` | absolute path of the engine runtime checkout (`~/.config/alta/system.toml` `engine`); engine tools and this agent's own script resolve there | none |
| `{{model_primary}}` | model, an owner decision (decision-cache id `operator-model`) | none |
| `{{os_repo}}` | absolute path of the owner OS repo's runtime checkout (also the exec allowlist entry: approvals match the resolved `{{agents}}/operator/operator-act`, not the `~/.local/bin` link) | none |
| `{{home}}` | owner home directory (absolute; the trigger and the wake message do no `~` expansion) | none |
| `{{language}}` | language the agent uses with the owner | owner's language |
| `{{telegram_group}}`, `{{telegram_topic}}` | owner group chat id and the Operator topic id (automation message only; never committed) | none |

The display name is fixed, `Operator (core)` (R-048: core agents are not renamed).

Requirements: `agents/operator/operator-act` linked in `~/.local/bin`; the lifecycle module (`pulse.py` writes status.json, the
anomaly list and the Operator activity budget, and wakes main when the Operator's run fails); the program `alta-protocol`
(idle verdict, heavy jobs; not part of Alta OS); the task board (Workboard); the Reviewer (core) writes the daily report that runbook
`audit-run-missed` looks for.

`runbooks/` holds the seven runbooks (installed as a copied folder, `[link] files`). `automation/` holds the two job
definitions (`alta-bootstrap` agent step 6 creates them disabled; main exports them into the OS repo's
`automations/` with `scripts/sync/export-automations.sh`):
- `pulse-anomaly.json` + `pulse-anomaly.trigger.js` + `pulse-anomaly.message.md`: every 5 min, condition trigger on
  `operator-act anomalies --json`, fires only on a new anomaly (6 h dedupe), no model call otherwise; anomalies about
  the Operator itself go to main (pulse.py), never to the Operator.
- `disk-cleanup.json` + `disk-cleanup.trigger.js` + `disk-cleanup.message.md`: hourly condition trigger on
  `operator-act disk-clean --nightly --background --json`, which starts one cleanup a night inside `disk.window`
  (default 03:00-05:00, after the backup window) on its own, since OpenClaw stops a trigger after 30 s, and gives its
  outcome to a later hour. It deletes the safe class (temp files, package download caches, Xcode build products,
  git-ignored `.preview` test output, logs older than 30 days) and writes the uncertain rest (stale clean and pushed
  worktrees, node_modules, app caches over 1 GB, old user temp, unused `~/.cache` stores, temp folders holding
  unpushed git work) as one proposal A1..An. The agent wakes only when that proposal has items not asked in 7 days: it
  asks the owner in its topic and runs `operator-act disk-approve` on the owner's yes. Every path, both classes, passes
  the Guardian veto (`guardian-act veto-delete`): user data, Tailscale, secrets, backups, Alta state and Ollama models
  are refused; work that exists only on this Mac (uncommitted, unpushed, no remote) needs the owner's yes. Config:
  `disk` key of the lifecycle config (`window`, `ask_min_mb`, `max_ask_items`, `extra_caches`, `repo_roots`).

Creation: the `agents` part of Alta OS (`alta-step agents apply`), or for this agent alone
`alta-bootstrap apply --part agents --agent operator`. Its eight steps:
1. render these files, then the owner's fillers, into the workspace;
2. link `operator-act` in `~/.local/bin`;
3. add the Gateway entry from the team chart `agents/chart.json` (name, identity, model, tools);
4. add the allowlist entries of `exec-approvals.json` (`allow`) to the exec approvals store;
5. bind a Telegram topic to `agent:operator:main` (skipped when there is no group);
6. create the two automations of `automation/`, disabled (the `modules` part turns every automation on once);
7. run the posture probe (an allowed command runs, any other is refused);
8. check that the owner's model decision (`operator-model`) is there.

**Mandatory install step: the exec approvals floor** (`../EXEC-APPROVALS-FLOOR.md`). Security `allowlist`, ask
`off`, askFallback `deny` on both layers (agent entry and host approvals). The allowlist holds `operator-act` only.
A miss is refused with no prompt, and more rights means one more allowlisted binary. Known limits: a session opened
in mode `full` bypasses the floor (no automation may start an Operator session that way), and "Always allow" on an
automation approval mints a standing grant (never used for the Operator; the check lists grants).
