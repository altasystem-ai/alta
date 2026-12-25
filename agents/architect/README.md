# Architect (core) system agent template

Rendered into the agent's own workspace (`~/.openclaw/workspace-architect`) by the `agents` part of Alta OS (MANIFEST module
`agent-architect`; charter `agents/architect/ARCHITECT.md`, an Engine file of the same module; owner approvals and sources in the
owner addendum `architect/owner.md` of the owner OS repo, module `architect-os`). Design side of BUILD
(Wood, R-050): conventions, consults, proposals. The owner's fillers (`agents/architect/hooks.json` of the owner OS repo) add to these files; nothing is
replaced silently.

| Placeholder | Meaning | Default |
|---|---|---|
| `{{owner_slug}}` | owner slug (`~/.config/alta/system.toml` `owner`) | none |
| `{{template_ref}}` | Alta Engine tag the agent was rendered from | the installed tag |
| `{{model_primary}}` | model, an owner decision (decision-cache id `architect-model`) | none |
| `{{engine}}`, `{{agents}}` | absolute paths of the engine and of the core agents' folder; the exec allowlist names them | the engine the bootstrap runs from |
| `{{os_repo}}` | absolute path of the owner OS repo's runtime checkout | none |
| `{{language}}` | language the agent uses with the owner | owner's language |

The display name is fixed, `Architect (core)` (R-048: core agents are not renamed).

Requirements: the Engine charter `agents/architect/ARCHITECT.md`; the owner OS repo with `architect/rules-registry.md`,
`architect/owner.md`, `architect/inbox/` and
the pre-commit hook installed; `scripts/checks/alta-os-check` and `scripts/run/decision-cache.py` linked in `~/.local/bin`; the task
board (Workboard); the Reviewer (core) merges its `arch/` branches. It has no script of its own: it is
woken by consults (`sessions_send`), its Telegram topic and the improvement passes (automations of the module
`improve`, `engine/templates/automations/improve/`).

Creation: the `agents` part of Alta OS (`alta-step agents apply`), or for this agent alone
`alta-bootstrap apply --part agents --agent architect`. Its eight steps:
1. render these files, then the owner's fillers, into the workspace;
2. link nothing: it has no script of its own;
3. add the Gateway entry from the team chart `agents/chart.json` (name, identity, model, tools);
4. add the allowlist entries of `exec-approvals.json` (`allow`) to the exec approvals store;
5. bind a Telegram topic to `agent:architect:main` (skipped when there is no group);
6. create nothing: it has no automation of its own;
7. run the posture probe (an allowed command runs, any other is refused);
8. check that the owner's model decision (`architect-model`) is there.

**Mandatory install step: the exec approvals floor** (`../EXEC-APPROVALS-FLOOR.md`). Security `allowlist`, ask `off`,
askFallback `deny` on both layers; the allowlist is exactly the 24 `allow` entries of `exec-approvals.json`
(each `~/.local/bin` link also by its resolved path, `argPattern`s kept), nothing more. Git is allowed only for
read-only subcommands, a worktree on a new `arch/` branch, `add` without `--force` and `commit` with the trailer
`Agent: architect` and without `--no-verify`, `-n` or `--amend`; no merge, push, rebase, reset or checkout of `main`.
Known limits there: a `full` session bypasses the floor, and "Always allow" mints a standing grant. The tool policy
keeps write/edit/apply_patch (its output is files) and cannot scope their paths: the commit path above, the
pre-commit privacy guard and the Reviewer's merge gate are the scope.
