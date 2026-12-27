// The public API of the library, one entry per component (docs/ui/DESIGN.md §2.5): its tag, its states (the closed
// list `data-state` takes), its other data attributes and their values, its events, its parts and slots, the string
// keys it reads and its files. The Tailwind variants, the registry of `alta ui add` and the docs reference are
// generated from it; tests/ui-contract.test.ts checks the CSS, the strings and the elements against it.

export interface ComponentEntry {
  /** `plan-card`: written on `data-aui`. */
  name: string;
  tag: `alta-${string}`;
  mvp: boolean;
  /** The closed list of `data-state` on the host. */
  states: readonly string[];
  /** Other attributes, each with its closed list (`data-kind`, `data-size`…), on the host or on a part (`part:attr`). */
  data?: Readonly<Record<string, readonly string[]>>;
  /** Event names, `alta-…`. */
  events: readonly string[];
  parts: readonly string[];
  slots?: readonly string[];
  /** Components it draws inside itself (its stylesheet may place their parts). */
  nests?: readonly string[];
  /** Prefixes of the string keys it reads (`plan.`). */
  strings: readonly string[];
  /** Its files, relative to packages/ui. */
  files: readonly string[];
}

/**
 * The chart conditions as `data-condition` writes them. This file imports nothing (packages/ui/gen.mjs reads it with
 * Node alone), so the list is written here and tests/ui-contract.test.ts checks it equals CONDITION_WORDS of
 * @altasystem/ui-core (and, at the chart merge, the core's CONDITION_STATES).
 */
export const CONDITIONS = ["unknown", "unsupported", "blocked", "needs-input", "planned", "running", "ready", "drifted", "repairing", "failed"] as const;
export const THEMES = ["galaxy", "alta"] as const;

export const MANIFEST: ComponentEntry[] = [
  {
    name: "provider", tag: "alta-provider", mvp: true, states: [], events: [], parts: [], strings: [],
    data: { "aui-theme": ["galaxy", "alta"], "aui-scheme": ["light", "dark"], motion: ["off"] },
    files: ["src/elements/provider.ts"],
  },
  {
    name: "plan-card", tag: "alta-plan-card", mvp: true,
    states: ["idle", "planning", "planned", "stale", "blocked", "already", "missing", "unavailable", "off", "error"],
    data: { going: [""], density: ["brief"], "row:done": [""], "todo-item:state": ["done", "now", "later"], "chip:chip": ["size", "duration", "resource"] },
    events: ["alta-plan", "alta-plan-error", "alta-details-toggle", "alta-install-first"],
    parts: ["title", "note", "skeleton", "rows", "row", "row-mark", "row-name", "row-what", "kept", "kept-title", "foot", "cost", "chip", "blocked", "stale", "already", "missing", "unavailable", "off", "error", "problems", "problem", "install-first", "retry", "details-toggle", "details", "body", "writes", "command", "copy", "undo",
      "lead", "facts", "notice", "other-way", "terminal", "todo", "todo-item", "todo-title", "todo-text", "todo-acts", "todo-link", "todo-next", "todo-back", "todo-look"],
    slots: ["before-rows", "after-cost", "actions"],
    nests: ["agreement", "terminal"],
    strings: ["plan.", "ui.details", "ui.copy", "ui.copied"],
    files: ["src/elements/plan-card.ts", "styles/components/step.css"],
  },
  {
    name: "agreement", tag: "alta-agreement", mvp: true,
    states: ["idle", "ready", "invalid", "agreeing", "queued", "agreed", "declined", "refused", "disabled"],
    data: { density: ["brief"], "ask:ask": ["capability", "permission", "signin", "service", "repair"], "ask:new": [""] },
    events: ["alta-agree", "alta-agreed", "alta-decline", "alta-refused"],
    parts: ["action", "again", "alternative", "decline", "note", "summary", "title", "lead", "asks", "ask", "ask-kind", "ask-name", "ask-why", "actions"],
    slots: ["before-action", "legal"],
    strings: ["agree.", "secret.unavailable", "run.retry"],
    files: ["src/elements/agreement.ts", "styles/components/step.css"],
  },
  {
    name: "run-progress", tag: "alta-run-progress", mvp: true,
    states: ["idle", "starting", "running", "waiting", "stopping", "proving", "done", "failed", "cancelled", "lost", "undoing", "undone"],
    data: { progress: ["known", "unknown"], job: [""], density: ["brief"], "log-line:mark": ["ok", "warn", "fail", "todo", "note"], "part:state": ["done", "running", "todo"] },
    events: ["alta-run-state", "alta-run-done", "alta-run-failed", "alta-cancel", "alta-undo", "alta-retry", "alta-show-dialog"],
    parts: ["head", "mark", "line", "percent", "elapsed", "bar", "bar-fill", "live", "device", "code", "copy", "link", "qr", "scan", "scan-img", "scan-cap", "scan-lead", "scan-renew", "waiting", "show", "fail", "fail-title", "fail-line", "needs", "note", "bottom", "foot", "stop", "undo", "retry", "log-toggle", "log", "log-line",
      "meta", "left", "parts", "part", "close-hint", "nothing", "terminal"],
    nests: ["terminal"],
    strings: ["run.", "signin.link.open", "signin.device.lead"],
    files: ["src/elements/run-progress.ts", "styles/components/step.css"],
  },
  {
    name: "proof-badge", tag: "alta-proof-badge", mvp: true,
    states: ["unread", "checking", "pass", "fail", "unverifiable", "word", "late"],
    data: { role: ["installed", "ready", "alive"], fresh: [""] },
    events: ["alta-proof", "alta-check"],
    parts: ["seal", "mark", "label", "detail", "recheck"],
    strings: ["proof."],
    files: ["src/elements/proof-badge.ts", "styles/components/step.css"],
  },
  {
    name: "condition", tag: "alta-condition", mvp: true,
    states: CONDITIONS,
    data: { size: ["dot", "tag", "line"], reason: [] },
    events: ["alta-condition-action"],
    parts: ["mark", "word", "reason", "since", "action"],
    strings: ["condition."],
    files: ["src/elements/condition.ts", "styles/components/step.css"],
  },
  {
    name: "secret-field", tag: "alta-secret-field", mvp: true,
    states: ["empty", "filled", "invalid", "sending", "sent", "unavailable"],
    data: { focus: [""] },
    events: ["alta-secret-change", "alta-secret-enter"],
    // Shadow parts (::part()), inside a closed shadow root.
    parts: ["label", "input", "hint", "error", "reveal"],
    strings: ["secret."],
    files: ["src/elements/secret-field.ts"],
  },
  {
    name: "choice-group", tag: "alta-choice-group", mvp: true,
    states: ["idle", "picking", "picked", "locked"],
    data: { columns: ["1", "2", "3"], density: ["brief"], "choice:state": ["available", "recommended", "picked", "dimmed", "off"], "choice:off": ["resources", "host", "os", "hosted"], "choice:short": [] },
    events: ["alta-pick", "alta-picked", "alta-choice-off"],
    parts: ["group", "choice", "choice-heading", "medallion", "icon", "choice-text", "choice-label", "choice-hint", "choice-why", "tag", "tick", "note", "continue"],
    slots: ["choice:<id>"],
    strings: ["choice.", "panel.continue"],
    files: ["src/elements/choice-group.ts", "styles/components/forms.css"],
  },
  {
    name: "resource-gate", tag: "alta-resource-gate", mvp: true,
    states: ["ok", "short", "unmeasured"],
    data: { as: ["sentence", "chips"], "chip:key": ["cpu", "memory", "disk", "gpu", "arch"], "chip:short": [""] },
    events: [],
    parts: ["sentence", "chip"],
    strings: ["gate."],
    files: ["src/elements/resource-gate.ts", "styles/components/forms.css"],
  },
  {
    name: "values-form", tag: "alta-values-form", mvp: true,
    states: ["pristine", "editing", "invalid", "valid", "submitting", "submitted"],
    data: { "field:kind": ["text", "choice", "email", "path", "number", "boolean", "secret"], "field:state": ["empty", "filled", "invalid", "prefilled"], "field:required": [""] },
    events: ["alta-values-change", "alta-values-valid", "alta-values-submit"],
    parts: ["form", "field", "source", "source-how", "source-link", "source-note", "label", "control", "hint", "error", "optional", "prefilled-note", "submit"],
    slots: ["field:<id>"],
    nests: ["choice-group", "secret-field"],
    strings: ["values.", "ui.optional", "signin.link.open", "signin.opensIn"],
    files: ["src/elements/values-form.ts", "styles/components/forms.css"],
  },
  {
    name: "signin", tag: "alta-signin", mvp: true,
    states: ["idle", "planning", "ready", "starting", "waiting", "checking", "proving", "done", "failed", "expired", "cancelled", "blocked", "unavailable"],
    data: {
      kind: ["link-code", "page-code", "device-code", "email-link", "secret", "tool-browser"], wait: ["link", "code", "device", "email", "tool"],
      problem: ["refused", "incomplete", "local", "address", "verification"], block: ["screen", "missing", "first", "card", "off"],
      "kind:state": ["picked"], "kind:index": [], density: ["brief"],
    },
    events: ["alta-signin-state", "alta-open-link", "alta-signin-done", "alta-signin-failed", "alta-signin-switch"],
    parts: [
      "why", "tool", "title", "product", "kind-switch", "kind", "lead", "link-row", "link", "link-host", "link-more", "link-copy", "qr", "device", "code", "copy",
      "code-form", "code-row", "code-field", "submit", "problem", "timer", "foot", "stop", "email", "terminal", "show-window",
      "alternative", "progress", "proof", "plan", "agreement", "note", "again", "waiting-you", "phone-toggle", "phone", "qr", "phone-lead",
    ],
    slots: ["help", "after"],
    nests: ["plan-card", "agreement", "proof-badge", "secret-field"],
    strings: ["signin.", "ui.copy", "ui.copied"],
    files: ["src/elements/signin.ts", "styles/components/signin.css"],
  },
  {
    name: "step-chain", tag: "alta-step-chain", mvp: true,
    states: ["idle", "active", "complete"],
    data: {
      "step:state": ["done", "current", "next", "locked", "skipped"], "step:kind": ["consent", "value", "signin", "part", "proof", "require"],
      "step:proof": ["machine", "word"], "step:open": [""], "step:fresh": [""], "release-note:refused": [""], "held-note:refused": [""], density: ["brief"], line: ["plain"],
      "brief:step": [], "brief:kind": ["consent", "value", "signin", "part", "proof", "require"],
      "proof:state": ["unread", "checking", "pass", "fail", "unverifiable", "word", "late"],
      "progress:state": ["idle", "starting", "running", "waiting", "stopping", "proving", "done", "failed", "cancelled", "lost", "undoing", "undone"],
    },
    events: ["alta-step-open", "alta-step-done", "alta-step-change", "alta-chain-complete", "alta-require-open", "alta-step-need"],
    parts: [
      "list", "step", "track", "mark", "connector", "step-main", "step-headrow", "step-head", "step-words", "step-title", "step-value", "step-seal",
      "change", "step-body", "step-why", "locked-reason", "values", "plan", "progress", "proof", "signin", "choices", "consent", "consent-text",
      "action", "release-note", "revision", "revision-title", "revision-line", "revision-lead", "revision-steps", "revision-step",
      "revision-services", "revision-service", "revision-actions", "revision-agree", "revision-keep",
      "held", "held-title", "held-account", "held-note", "held-actions", "held-keep", "held-other", "held-try",
      "require", "confirm", "check-row", "check", "check-note", "brief", "brief-title", "brief-lead",
    ],
    slots: ["step:<id>", "after"],
    nests: ["narrator-line", "plan-card", "agreement", "run-progress", "proof-badge", "signin", "choice-group", "values-form", "secret-field"],
    strings: ["chain.", "setup.held.", "setup.other", "setup.again"],
    files: ["src/elements/step-chain.ts", "styles/components/chain.css"],
  },
  {
    name: "narrator-line", tag: "alta-narrator-line", mvp: true,
    states: ["idle", "typing", "said"],
    data: { tone: ["plain", "good", "warn"], "text:typing": [""] },
    events: ["alta-said"],
    parts: ["avatar", "main", "head", "speaker", "bubble", "text", "caret"],
    slots: ["avatar", "actions"],
    strings: ["narrator."],
    files: ["src/elements/narrator-line.ts", "styles/components/chain.css"],
  },
  {
    name: "unlock-tags", tag: "alta-unlock-tags", mvp: true,
    states: ["locked", "partial", "unlocked"],
    data: { "tag:state": ["locked", "unlocked"], "tag:kind": ["skill", "agent", "automation", "chart", "quest"] },
    events: ["alta-unlock-open"],
    parts: ["label", "list", "tag", "tag-text", "tag-button", "tag-mark", "more"],
    strings: ["unlock."],
    files: ["src/elements/unlock-tags.ts", "styles/components/chain.css"],
  },
  {
    name: "achievement-toast", tag: "alta-achievement-toast", mvp: true,
    states: ["hidden", "entering", "shown", "leaving"],
    data: { kind: ["proof", "quest", "chart"] },
    events: ["alta-toast-shown", "alta-toast-closed"],
    parts: ["icon", "body", "heading", "text", "close"],
    strings: ["toast.", "ui.close"],
    files: ["src/elements/achievement-toast.ts", "styles/components/chain.css"],
  },
  {
    name: "quest-rail", tag: "alta-quest-rail", mvp: true,
    states: ["collapsed", "normal", "wide", "full"],
    data: {
      layout: ["side", "sheet"], sheet: ["peek", "half", "full"], dragging: [""], empty: [""], side: ["end", "start"],
      placement: ["fixed", "inline"], "size-button:size": ["normal", "wide", "full"],
      mode: ["on-demand"], panel: ["closed", "open", "sealing"], view: ["brief", "chain"],
      need: ["none", "agree", "choose", "input", "failed", "running", "done"],
      "mark:state": ["done", "current", "next", "skipped"], "chip-bar:progress": ["known", "unknown"],
    },
    events: ["alta-rail-size", "alta-rail-toggle", "alta-panel"],
    parts: [
      "handle", "header", "top", "eyebrow", "progress", "progress-text", "progress-bar", "progress-fill", "controls", "sizes",
      "size-button", "collapse", "title", "body", "empty", "chain", "footer", "tags", "tab", "tab-ring", "tab-title", "sheet-grip",
      "marks", "mark", "close", "step-count", "all-steps", "run-chip", "chip-head", "chip-title", "chip-percent", "chip-bar", "chip-fill",
      "chip-line", "seal", "seal-head", "seal-mark", "seal-title", "seal-text", "seal-label", "seal-tags", "seal-bar", "seal-fill", "seal-note",
    ],
    slots: ["header-extra", "body", "footer", "empty"],
    nests: ["step-chain", "unlock-tags"],
    strings: ["rail.", "panel.", "run.percent", "run.left"],
    files: ["src/elements/quest-rail.ts", "styles/components/rail.css"],
  },
  {
    name: "journey", tag: "alta-journey", mvp: false,
    states: ["loading", "ready", "complete", "error"],
    data: {
      "step:state": ["done", "current", "todo", "locked", "skipped"], "step:kind": ["consent", "value", "signin", "part", "proof", "require"],
      "step:failing": [""], "step:off": [""], "step:already": [""], "step:step": [], "step:quest": [],
    },
    events: ["alta-journey-change", "alta-journey-complete"],
    parts: [
      "header", "title", "progress", "progress-text", "progress-bar", "progress-fill", "loading", "error", "retry", "list", "step", "mark",
      "step-words", "step-title", "step-note", "change", "step-state", "complete", "status", "play", "panel",
    ],
    nests: ["step-chain", "quest-rail"],
    strings: ["journey.", "chain.change"],
    files: ["src/elements/journey.ts", "styles/components/journey.css"],
  },
  {
    name: "setup", tag: "alta-setup", mvp: false,
    states: ["loading", "start", "questions", "review", "install", "done", "error"],
    data: {
      "drawer:screen": ["question", "review", "install", "signin"], "segment:on": [""], "row:state": ["done", "now", "todo", "bad"], "row:row": [],
      "card-icon:empty": [""], "card-name:empty": [""], "fact-words:empty": [""], "field-hint:bad": [""],
    },
    events: ["alta-setup-change", "alta-setup-need", "alta-setup-rest"],
    parts: [
      "note", "retry", "made", "heading", "card", "card-icon", "card-name", "card-kind", "facts", "fact", "fact-label", "fact-value", "fact-words", "fact-icon",
      "machine", "machine-name", "machine-size", "sizer", "drawer", "segments", "segment", "count", "title", "lead", "body", "foot", "next", "back",
      "subhead", "choices", "field", "field-switch", "field-words", "time-hour", "time-minutes", "field-label", "field-input", "field-hint", "ideas", "idea", "rows", "row", "row-icon", "row-words", "row-title", "row-why", "row-bar", "row-fill",
      "row-state", "switch", "asked", "asked-title", "asked-line", "asked-talks", "getting", "getting-bar", "getting-fill", "refused", "install", "weight", "meter", "percent", "left", "bar", "fill", "wait",
      "trouble", "trouble-title", "trouble-why", "trouble-text", "try", "settle", "details", "log", "signin", "after", "uses", "use-side", "change", "keep", "other", "without", "signin-play",
    ],
    slots: ["made"],
    nests: ["choice-group", "signin", "step-chain"],
    strings: ["setup.", "journey.loading", "journey.error", "journey.retry", "run.percent"],
    files: ["src/elements/setup.ts", "styles/components/setup.css"],
  },
  {
    name: "terminal", tag: "alta-terminal", mvp: false,
    states: ["idle", "live", "ended"],
    data: { "line:mark": ["ok", "fail", "warn", "cmd", "plain"] },
    events: [],
    parts: ["head", "prompt", "command", "copy", "output", "line", "link", "empty"],
    strings: ["terminal.", "ui.copy", "ui.copied"],
    files: ["src/elements/terminal.ts", "styles/components/panel.css"],
  },
  {
    // PROVISIONAL: the System view reads a proposed alta.system/1 document (packages/ui-core/src/flows/system.ts).
    name: "system-list", tag: "alta-system-list", mvp: false,
    states: ["loading", "ready", "error"],
    data: {
      drawer: ["open", "closed"],
      "tab:tab": ["chart", "agent", "skill", "automation", "connection", "proof"], "tab:selected": [""],
      "group:group": ["todo", "installed", "available", "outside"], "row:group": ["todo", "installed", "available", "outside"], "row:key": [], "row:selected": [""],
      "mark:available": [""],
      "row-word:sync": ["synced", "out-of-sync", "unknown"], "row-word:health": ["healthy", "progressing", "degraded", "missing", "unknown"],
      "row-word:available": [""], "read:flag": ["stale", "demo"], "alert:status": ["none", "unusable"],
    },
    events: ["alta-system-open", "alta-system-tab"],
    parts: [
      "tabs", "tab", "tab-word", "tab-count", "panel", "loading", "error", "retry", "empty", "read", "unread", "alert", "group", "group-title", "rows", "row-item", "row",
      "mark", "row-words", "row-name", "row-role", "row-word", "drawer",
    ],
    nests: ["system-drawer", "condition"],
    strings: ["system."],
    files: ["src/elements/system-list.ts", "styles/components/system.css"],
  },
  {
    name: "system-drawer", tag: "alta-system-drawer", mvp: false,
    states: ["closed", "open"],
    data: {
      kind: ["chart", "agent", "skill", "automation", "connection", "proof"], group: ["todo", "installed", "available", "outside"],
      "axis:axis": ["sync", "health"], "axis:value": ["synced", "out-of-sync", "healthy", "progressing", "degraded", "missing", "unknown"],
      "action:do": ["step", "install"], "section:section": ["todo", "contents", "details", "repaired"], "link:key": [],
    },
    events: ["alta-system-open", "alta-system-close", "alta-system-action"],
    parts: [
      "head", "eyebrow", "close", "title", "lead", "axes", "axis", "axis-label", "axis-value", "axis-mark", "axis-word", "condition",
      "why", "why-words", "since", "note", "act", "action-note", "section", "section-title", "section-rows",
      "section-row", "row-mark", "row-label", "row-value", "row-note", "link", "row-word",
    ],
    nests: ["condition"],
    strings: ["system.", "condition."],
    files: ["src/elements/system-drawer.ts", "styles/components/system.css"],
  },
  {
    // PROVISIONAL: the connections of the machine, as alta.system/1 says them (RFC 0031; packages/ui-core/src/flows/connections.ts).
    name: "connection-list", tag: "alta-connection-list", mvp: false,
    states: ["loading", "ready", "error"],
    data: {
      kind: ["channel", "source", "account"],
      "group:group": ["connected", "available"], "row:group": ["connected", "available"], "row:status": ["connected", "available", "soon"], "row:id": [],
      "legend-dir:dir": ["read", "send"], "dir:dir": ["read", "send"], "dir:used": [""],
      "state-word:health": ["healthy", "progressing", "degraded", "missing", "unknown"], "row-action:do": ["step", "open", "add"],
      "signin:state": ["ok", "expiring", "expired", "missing", "unknown"], "signin-state:state": ["ok", "expiring", "expired", "missing", "unknown"],
    },
    events: ["alta-connection-action"],
    parts: [
      "legend", "legend-dir", "legend-note", "panel", "loading", "error", "retry", "empty", "unread", "group", "group-title", "rows", "row", "icon",
      "row-words", "row-name", "row-detail", "dirs", "dir", "state", "mark", "state-word", "state-todo", "who", "more", "from", "used", "user", "act", "row-action", "tag",
      "signins", "signin", "signin-name", "signin-state", "signin-when", "signin-action",
    ],
    nests: ["condition"],
    strings: ["connection."],
    files: ["src/elements/connection-list.ts", "styles/components/connection.css"],
  },
  // The Flows console (packages/ui-core/src/flows/flows.ts): the routes of /api/flows; the graph is drawn by the page from flowGraph().
  {
    name: "flow-list", tag: "alta-flow-list", mvp: false,
    states: ["loading", "ready", "empty", "error"],
    data: {
      readonly: [""], "note:note": ["demo", "readonly"], "asking-row:run": [], "asking-row:key": [], "row:flow": [], "row-item:flow": [],
      "mark:state": ["running", "asking", "done", "failed", "cancelled"],
    },
    events: ["alta-flow-open", "alta-run-open", "alta-flow-start"],
    parts: [
      "title", "lead", "note", "loading", "error", "retry", "empty", "asking", "asking-title", "asking-count", "asking-rows", "asking-item", "asking-row",
      "asking-mark", "asking-step", "asking-run", "asking-ask", "asking-since", "asking-answer", "flows", "columns", "column", "rows", "row-item", "row",
      "row-name", "row-title", "row-space", "row-summary", "row-steps", "row-last", "row-last-state", "row-last-when", "mark", "row-runs", "start", "add", "add-command",
    ],
    strings: ["flows."],
    files: ["src/elements/flow-list.ts", "styles/components/flows.css"],
  },
  {
    name: "run-list", tag: "alta-run-list", mvp: false,
    states: ["loading", "ready", "empty", "error"],
    data: {
      "row:run": [], "row:state": ["running", "asking", "done", "failed", "cancelled"], "row:selected": [""],
      "cell:col": ["state", "run", "started", "duration", "progress", "waiting", "engine"], "column:col": ["state", "run", "started", "duration", "progress", "waiting", "engine"],
      "mark:state": ["running", "asking", "done", "failed", "cancelled"], "bar:state": ["running", "asking", "done", "failed", "cancelled"],
    },
    events: ["alta-run-open"],
    parts: [
      "loading", "error", "retry", "empty", "columns", "column", "rows", "row-item", "row", "cell", "mark", "state-word", "run-title", "run-id", "bar", "bar-fill",
      "progress-count", "waiting", "waiting-mark", "none",
    ],
    strings: ["flows."],
    files: ["src/elements/run-list.ts", "styles/components/flows.css"],
  },
  {
    name: "flow-header", tag: "alta-flow-header", mvp: false,
    states: ["loading", "ready", "error"],
    data: { readonly: [""] },
    events: ["alta-flow-start", "alta-flows-home"],
    parts: [
      "crumbs", "crumb", "crumb-sep", "crumb-here", "error", "retry", "top", "words", "title", "version", "summary", "action", "problems", "notice-lead",
      "problem-list", "problem", "unapproved", "approve",
    ],
    strings: ["flows."],
    files: ["src/elements/flow-header.ts", "styles/components/flows.css"],
  },
  {
    name: "run-header", tag: "alta-run-header", mvp: false,
    states: ["loading", "ready", "error"],
    data: {
      readonly: [""], "run-state": ["running", "asking", "done", "failed", "cancelled"],
      "state:state": ["running", "asking", "done", "failed", "cancelled"], "mark:state": ["running", "asking", "done", "failed", "cancelled"],
    },
    events: ["alta-run-update", "alta-flow-open", "alta-flows-home"],
    parts: [
      "crumbs", "crumb", "crumb-sep", "crumb-here", "loading", "error", "retry", "top", "words", "title", "state", "mark", "facts", "run-id", "acts", "open-engine",
      "cancel", "meta", "progress", "waiting", "waiting-mark", "run-error",
    ],
    strings: ["flows."],
    files: ["src/elements/run-header.ts", "styles/components/flows.css"],
  },
  {
    name: "flow-step", tag: "alta-flow-step", mvp: false,
    states: ["closed", "loading", "ready", "error"],
    data: {
      "facts:facts": [], "fact-value:fact": [], "tab:selected": [""], "tab:state": ["waiting", "running", "asking", "done", "skipped", "failed", "stopped"],
      "instance:key": [], "instance:state": ["waiting", "running", "asking", "done", "skipped", "failed", "stopped"], "mark:state": ["waiting", "running", "asking", "done", "skipped", "failed", "stopped"],
      "answer:ask": ["review", "pick", "text", "files"], "file-chosen:empty": [""], "files:files": ["read", "written"], "answer:key": [], "decide:value": ["yes", "no"], "decide:selected": [""], "approval:approved": [""],
    },
    events: ["alta-flow-answer", "alta-flow-step-close", "alta-flow-step-item"],
    parts: [
      "head", "eyebrow", "close", "title", "loading", "error", "facts", "fact-label", "fact-value", "code", "code-head", "code-label", "code-path", "approval",
      "code-view", "code-text-block", "code-line", "code-num", "code-text", "file-note", "inputs", "section-title", "tabs", "tab", "tab-word", "tab-state",
      "instance", "instance-state", "mark", "comments", "comment-list", "comment", "comment-from", "comment-text", "answer", "answer-title", "answer-lead",
      "decision", "decide", "field-label", "field", "field-error", "file-input", "file-row", "file-pick", "file-chosen", "hint", "pick-items", "pick-item", "option", "pick-box", "answer-sent", "files", "file-list", "file", "engine-note",
      "engine-link", "step-toggle",
    ],
    strings: ["flows."],
    files: ["src/elements/flow-step.ts", "styles/components/flows.css"],
  },
  {
    name: "flow-start", tag: "alta-flow-start", mvp: false,
    states: ["loading", "ready", "starting", "blocked", "readonly", "error"],
    data: { "input:input": [], "input:kind": ["file", "files", "text", "choice", "choices"], "file-chosen:empty": [""] },
    events: ["alta-run-open", "alta-flow-start-cancel"],
    parts: [
      "title", "loading", "error", "form", "input", "field-label", "optional", "hint", "options", "option", "field", "file-input", "file-row", "file-pick", "file-chosen", "unapproved", "notice-lead",
      "unapproved-list", "unapproved-file", "file-path", "read", "code-text-block", "code-line", "code-num", "code-text", "file-note", "blocked", "problem-list",
      "problem", "refused", "acts", "cancel",
    ],
    strings: ["flows."],
    files: ["src/elements/flow-start.ts", "styles/components/flows.css"],
  },
  // The Charts view (packages/ui-core/src/flows/charts.ts): the catalog of GET /api/charts (RFC 0019), the preview
  // beside the questions that add a chart, the page of a chart added.
  {
    name: "chart-catalog", tag: "alta-chart-catalog", mvp: false,
    states: ["loading", "ready", "error"],
    data: {
      "section:section": ["suggested"], "mac:chart": [], "mac-word:health": ["healthy", "progressing", "degraded", "missing", "unknown"],
      "hero:chart": [], "tile:size": ["large"], "filter:category": ["assistant", "writing", "research", "media", "home", "work", "developer", "system"],
      "card:chart": [], "card:soon": [""], "card:off": [""], "line:line": ["off", "signins", "size", "service", "local"],
      tab: ["discover", "added", "updates"], "tab:tab": ["discover", "added", "updates"], "chip:connected": [""], "update:update": ["due", "asks", "pinned"],
    },
    events: ["alta-chart-add", "alta-chart-open", "alta-chart-system", "alta-chart-filter"],
    parts: [
      "loading", "error", "retry", "section", "section-title", "mac-list", "mac-item", "mac", "tile", "mac-words", "mac-name", "mac-word", "see-system",
      "hero", "hero-body", "badge", "hero-name", "hero-why", "hero-act", "add", "line", "bar", "filters", "filter", "search", "search-icon", "search-input",
      "cards", "card-item", "card", "card-words", "card-name", "card-summary", "soon", "empty",
      "tabs-bar", "tabs", "tab", "tab-word", "tab-n", "uses", "uses-label", "uses-all", "chip", "chip-tick", "chip-name", "legend", "legend-on", "legend-dot",
      "legend-words", "update",
    ],
    strings: ["charts."],
    files: ["src/elements/chart-catalog.ts", "src/elements/charts-common.ts", "styles/components/charts.css"],
  },
  {
    name: "chart-preview", tag: "alta-chart-preview", mvp: false,
    states: ["previews", "takes", "empty"],
    data: { "gauge:resource": ["disk", "memory"], "gauge:short": [""] },
    events: [],
    parts: [
      "preview-title", "stage", "media", "caption", "caption-words", "pick", "pick-one", "takes", "takes-title", "gauge", "gauge-label", "gauge-amount", "gauge-track", "gauge-fill",
      "gauge-have", "online", "online-item", "agent-name", "agent-said",
    ],
    strings: ["charts.preview", "charts.preview.of", "charts.preview.contents"],
    files: ["src/elements/chart-preview.ts", "src/elements/charts-common.ts", "styles/components/charts.css"],
  },
  {
    name: "chart-detail", tag: "alta-chart-detail", mvp: false,
    states: ["empty", "ready"],
    data: {
      "state:health": ["healthy", "progressing", "degraded", "missing", "unknown"], "row-words:health": ["healthy", "progressing", "degraded", "missing", "unknown"],
      "section:section": ["settings", "comes-with", "lately", "version"], "late:kind": ["install", "upgrade", "change", "rollback", "repair"],
      "row:update": ["due", "asks", "pinned"],
    },
    events: ["alta-chart-change", "alta-chart-update", "alta-chart-updates", "alta-chart-remove"],
    parts: [
      "head", "tile", "head-words", "title", "state", "summary", "columns", "column", "section", "section-title", "rows", "group", "group-title", "row", "row-label", "row-value",
      "row-words", "change", "update-now", "switch", "none", "lately", "late", "late-icon", "late-words", "late-what", "late-at", "remove",
    ],
    strings: ["charts."],
    files: ["src/elements/chart-detail.ts", "src/elements/charts-common.ts", "styles/components/charts.css"],
  },
];

export const byName = (name: string) => MANIFEST.find(c => c.name === name);
