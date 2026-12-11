// Skeletons of Agent Charts (alta.chart/0.1): `alta chart new <dir> --kind <kind>` writes a chart folder that passes
// `alta lint` as written (tested for every kind), and says in its texts what to change. A community chart is
// pinned on a commit: the placeholders (zeros) are replaced with what `alta package` and git print. `content` writes
// a content chart: data for an app in one extension (`extensions["<app id>"]`, alta-chart §3a), here a placeholder
// app id to replace with the app's own.

/** One file of a skeleton: its path in the new folder and its text. */
export interface ScaffoldFile { path: string; content: string }
/** A content's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter. */
export const ID_RE = /^[a-z][a-z0-9-]{1,31}$/;

export const CHART_SCAFFOLD_KINDS = ["agent", "team", "module", "skill", "content"] as const;
export type ChartScaffoldKind = (typeof CHART_SCAFFOLD_KINDS)[number];

const L = (en: string, fr: string) => ({ en, fr });
const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
const title = (id: string) => id.split("-").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");

/** The head of a new chart.json: its id, version, kind, texts to replace, author, licence and placeholder source. */
export function chartHead(id: string, kind: string) {
  return {
    schema: "alta.chart/0.1", id, version: "0.1.0", kind,
    title: L(title(id), title(id)),
    summary: L("Replace this summary: what the owner gets, in one sentence.", "Résumé à remplacer : ce que le propriétaire obtient, en une phrase."),
    author: "you", license: "MIT", price: "free",
    origin: "community",
    ...(kind === "agent" || kind === "team" ? { privacy: "personal" } : {}),
    source: { git: `https://example.invalid/you/${id}`, commit: "0".repeat(40), sha256: "0".repeat(64) },
  };
}
const SUPPORT = { platforms: [{ os: "macos" }, { os: "linux" }], hosted: "ok" };
const ALTA_OS = { charts: [{ id: "alta-os", version: ">=0.1.0 <1.0.0" }] };

function agentEntry(id: string, name: string) {
  return {
    id, name: L(name, name), files: ["SOUL.md", "AGENTS.md"],
    model: "need:mind",
    permissions: { tools: { allow: ["fs.read", "channel.send"], deny: ["fs.write", "fs.edit", "shell.run", "web.browse"] } },
  };
}
/** The id of the agent of a new agent chart: the chart's id ("main" is the runtime's own agent: "main-agent"). */
export const agentIdFor = (chartId: string) => (chartId === "main" ? "main-agent" : chartId);
/** An agent or a team thinks with the owner's own mind (a need): Claude, ChatGPT or a model on this machine. */
const NEEDS = { mind: {} };
const soul = (name: string) => `# ${name}\n\nReplace this text: who this agent is, what it does, what it never does.\n\nIt works for {{owner_display}}, in {{language}}.\n`;
const agentsMd = (name: string) => `# How ${name} works\n\nReplace this text: its routine, the tools it may use, when it asks first.\n`;
/** The README.md of a new chart folder. */
export const chartReadme = (id: string) => `# ${title(id)}\n\nAn Agent Chart (alta.chart/0.1). Check it with \`alta lint ./${id}\`, then install it on this machine with\n\`alta install ./${id}\` (it shows the plan; \`--yes\` runs it).\n`;

/** The files of a new chart folder (paths relative to it). */
export function chartScaffold(id: string, kind: ChartScaffoldKind): ScaffoldFile[] {
  if (!ID_RE.test(id)) throw new Error(`id must match ${ID_RE} (lower case, digits and dashes): ${id}`);
  if (!(CHART_SCAFFOLD_KINDS as readonly string[]).includes(kind)) throw new Error(`unknown chart kind ${kind}: ${CHART_SCAFFOLD_KINDS.join(", ")}`);
  const files: ScaffoldFile[] = [{ path: "README.md", content: chartReadme(id) }];
  const add = (path: string, content: string) => files.push({ path, content });
  let chart: Record<string, unknown>;
  switch (kind) {
    case "agent": {
      // The agent is named after the chart: an agent belongs to one installed chart, so a second chart made the same
      // way does not take the first one's agent ("main" is the runtime's own agent).
      const a = agentIdFor(id), name = title(a);
      chart = {
        ...chartHead(id, "agent"), support: SUPPORT, requires: ALTA_OS, capabilities: ["install"],
        locality: "local-first", needs: NEEDS,
        agents: [agentEntry(a, name)],
        parts: [{ id: "agent", do: "agent.create", args: { agent: a }, requires: ["need:mind"], undo: "archive", proof: [{ type: "agent", id: a }] }],
        proofs: { ready: [{ type: "agent", id: a }], alive: [{ id: "agent-there", check: { type: "agent", id: a }, every: "1h" }] },
      };
      add(`agents/${a}/SOUL.md`, soul(name)); add(`agents/${a}/AGENTS.md`, agentsMd(name));
      break;
    }
    case "team": {
      chart = {
        ...chartHead(id, "team"), support: SUPPORT, requires: ALTA_OS, capabilities: ["install"],
        locality: "local-first", needs: NEEDS,
        agents: [agentEntry("writer", "Writer"), { ...agentEntry("editor", "Editor"), permissions: { tools: { allow: ["fs.read", "agent.send"], deny: ["fs.write", "fs.edit", "shell.run", "web.browse"] } } }],
        parts: [
          { id: "writer", do: "agent.create", args: { agent: "writer" }, requires: ["need:mind"], undo: "archive", proof: [{ type: "agent", id: "writer" }] },
          { id: "editor", do: "agent.create", args: { agent: "editor" }, requires: ["writer"], undo: "archive", proof: [{ type: "agent", id: "editor" }] },
        ],
        proofs: { ready: [{ type: "agent", id: "writer" }, { type: "agent", id: "editor" }] },
      };
      for (const [a, n] of [["writer", "Writer"], ["editor", "Editor"]]) { add(`agents/${a}/SOUL.md`, soul(n)); add(`agents/${a}/AGENTS.md`, agentsMd(n)); }
      break;
    }
    case "module": {
      chart = {
        ...chartHead(id, "module"), support: SUPPORT, requires: ALTA_OS, capabilities: ["install"], locality: "local",
        values: { hour: { kind: "text", label: L("At what time?", "À quelle heure ?"), default: "08:00", pattern: "^([01][0-9]|2[0-3]):[0-5][0-9]$" } },
        automations: [{ key: `${id}.daily`, title: L("Every morning", "Chaque matin"), agent: "main", schedule: { daily: "$hour" }, message: `automations/${id}.daily.message.md`, spends: "model" }],
        parts: [{ id: "schedule", do: "automation.enable", args: { key: `${id}.daily` }, undo: "auto", proof: [{ type: "automation", key: `${id}.daily`, enabled: true }] }],
        proofs: { ready: [{ type: "automation", key: `${id}.daily`, enabled: true }] },
      };
      add(`automations/${id}.daily.message.md`, "Replace this text: what the agent is asked every morning.\n");
      break;
    }
    case "skill": {
      chart = {
        ...chartHead(id, "skill"), support: SUPPORT, requires: ALTA_OS, capabilities: ["install"], locality: "local",
        external: { services: [{ id: "clawhub", name: "ClawHub", purpose: L("The skill is downloaded from there once.", "La compétence est téléchargée de là une fois."), hosts: ["clawhub.ai"], phase: ["install"] }] },
        skills: [{ ref: `@you/${id}`, version: "0.1.0", sha256: "0".repeat(64) }],
        parts: [{ id: "skill", do: "skill.install", args: { ref: `@you/${id}` }, proof: [{ type: "skill", name: id }] }],
        proofs: { installed: [{ type: "skill", name: id }], ready: [{ type: "skill", name: id }] },
      };
      break;
    }
    case "content": {
      // Data for an app, never run: its extension names the app that reads it (an app this machine does not run is
      // left out with a warning, and the chart installs without it).
      chart = {
        ...chartHead(id, "content"), support: { platforms: [{ os: "macos" }, { os: "linux" }, { os: "windows" }], hosted: "ok" },
        capabilities: [],
        parts: [],
        proofs: { ready: [{ type: "chart", id }] },
        extensions: { "example.app": { note: "Replace example.app with the id of the app that reads this data, and this object with its data." } },
      };
      break;
    }
  }
  return [{ path: "chart.json", content: json(chart!) }, ...files];
}
