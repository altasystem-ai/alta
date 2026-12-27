// The marks the engine fills in the texts of a chart.

/**
 * `{{name}}` marks the engine replaces in an agent's text files when it renders the workspace (alta-chart §9, "Render
 * marks"): the owner marks always get a value on any machine; an engine mark only on a machine the engine set up, else
 * it stays as written (`chart.render-engine`, a warning in a community chart).
 */
export const OWNER_RENDER_NAMES = ["owner_slug", "owner_display", "language", "timezone", "home", "space", "space_title"] as const;
export const ENGINE_RENDER_NAMES = ["agents", "engine", "os_repo", "model_primary", "template_ref", "telegram_group", "telegram_topic"] as const;
/** The marks of a project instance (RFC 0029 §3): `project`, `project_title`; `project_path` only for executors (`chart.project-mark`). */
export const PROJECT_RENDER_NAMES = ["project", "project_title", "project_path"] as const;
export const RENDER_NAMES = [...OWNER_RENDER_NAMES, ...ENGINE_RENDER_NAMES, ...PROJECT_RENDER_NAMES] as const;
