// The layers of the repository, declared once: tests/layers.test.ts checks the imports against them, and the docs
// generators place each generated page of the core API in the space of its file's layer (docs-site/scripts/
// gen-reference.mjs): the protocol's and the engine's in the global space, the apps' in their product's space.
//
//   1. protocol (Agent Charts): steps and checks, the chart, choices, proofs, executors, needs, the index, attestation,
//      the runtime interface (its session verbs and what they carry, core/sessions, and its automation verbs, core/automations), flows (alta.flow), the id of a space,
//      threads between agents (alta.thread).
//   2. engine (Alta OS): install, prove, repair, the machine's document, the CLI, the server (its flow engine included),
//      the manifest of an app for Alta OS (core/apps, rfcs/0017), Alta OS's extension of a chart (core/os: the tabs of
//      the page of an instance), the memory a chart keeps for its owner (core/memory).
//   3. apps for Alta OS (Alta World, Alta Company): quests, universes, cinematics, onboarding, the world model, World's extension
//      of a chart and its check types (core/world), the game client, the World commands of the CLI (tools/cli/src/world).

/** The rank of each layer: a file knows only its own layer and the ones below it. */
export const RANK = { protocol: 1, engine: 2, apps: 3 };

/**
 * Folders, by layer. A file belongs to the longest folder that holds it; a file in none of them is not placed. Not
 * placed: the SDK and the UI kits (packages/), which carry the standards of every layer to authors and pages, the
 * engine's shell scripts (engine/, no import to read), the Mac app of Alta OS (desktop/: its Setup page still reads
 * World's onboarding format until that format moves to the engine, rfcs/0017 §9) and the build and docs scripts.
 */
export const LAYERS = {
  protocol: ["core/steps", "core/charts", "core/platform", "core/runs", "core/runtimes", "core/flows", "core/events", "core/spaces", "core/projects", "core/knowledge", "core/threads", "core/skills", "core/phones", "core/sessions", "core/dashboards", "core/automations", "core/agents", "core/plugins"],
  engine: ["core/system", "core/install", "core/telemetry", "core/apps", "core/os", "core/memory", "server", "tools/cli", "core/decisions", "core/activity", "core/alerts"],
  apps: [
    "core/quests", "core/cinematics", "core/universe", "core/onboarding", "core/missions", "core/worldmodel", "core/world", "core/layout",
    "client", "content", "universes", "tools/cli/src/world",
  ],
};

/** The layer of a file (a path relative to the repository), or undefined when no folder of LAYERS holds it. */
export function layerOf(file) {
  let best;
  for (const [layer, dirs] of Object.entries(LAYERS))
    for (const d of dirs) if ((file === d || file.startsWith(`${d}/`)) && d.length > (best?.len ?? -1)) best = { layer, len: d.length };
  return best?.layer;
}
