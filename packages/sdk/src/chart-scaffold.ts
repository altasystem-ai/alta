// Skeletons of Agent Charts (alta.chart/0.2): `alta chart new <dir> --kind <kind>` writes a chart folder that passes
// `alta lint` as written (tested for every kind), and says in its texts what to change.  `content` writes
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

/** The head of a new chart.json: its name, its version, the texts to replace, its author and its licence. */
export function chartHead(id: string, kind: string) {
  return {
    schema: "alta.chart/0.2", name: id, version: "0.1.0", displayName: title(id),
    description: L(`A new ${kind} chart: its author has not described it yet.`, "Un nouveau chart : son auteur ne l'a pas encore décrit."),
    author: { name: "you" }, license: "MIT",
  };
}
const instructions = (name: string) => `# ${name}\n\nReplace this text: who this agent is, what it does and how, what it never does.\n\nIt works for {{owner}}, in {{language}}.\n`;
/** The README.md of a new chart folder. */
export const chartReadme = (id: string) => `# ${title(id)}\n\nAn Agent Chart (alta.chart/0.2). Check it with \`alta lint ./${id}\`, then install it on this machine with\n\`alta install ./${id}\` (it shows the plan; \`--yes\` runs it).\n`;

/** The files of a new chart folder (paths relative to it). */
export function chartScaffold(id: string, kind: ChartScaffoldKind): ScaffoldFile[] {
  if (!ID_RE.test(id)) throw new Error(`id must match ${ID_RE} (lower case, digits and dashes): ${id}`);
  if (id === "main") throw new Error("main is the machine's own agent: choose another id");
  if (!(CHART_SCAFFOLD_KINDS as readonly string[]).includes(kind)) throw new Error(`unknown chart kind ${kind}: ${CHART_SCAFFOLD_KINDS.join(", ")}`);
  const files: ScaffoldFile[] = [{ path: "README.md", content: chartReadme(id) }];
  const add = (path: string, content: string) => files.push({ path, content });
  const chart: Record<string, unknown> = chartHead(id, kind);
  switch (kind) {
    case "agent":
      chart.agent = { instructions: "AGENTS.md" };
      add("AGENTS.md", instructions(title(id)));
      break;
    case "team":
      chart.agents = {
        writer: { instructions: "agents/writer.md", displayName: "Writer", tools: ["agent.send"] },
        editor: { instructions: "agents/editor.md", displayName: "Editor", tools: ["agent.send"] },
      };
      for (const [a, n] of [["writer", "Writer"], ["editor", "Editor"]]) add(`agents/${a}.md`, instructions(n));
      break;
    case "module":
      chart.questions = { hour: { ask: L("At what time?", "À quelle heure ?"), type: "time", default: "08:00" } };
      chart.automations = { daily: { title: L("Every morning", "Chaque matin"), schedule: { daily: "$hour" }, prompt: { file: "daily.md" } } };
      add("daily.md", "Replace this text: what the agent is asked every morning.\n");
      break;
    case "skill":
      add(`plugins/${id}/plugin.json`, json({ $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json", name: id, version: "0.1.0", description: "Replace this text: what the plugin adds to an agent." }));
      add(`plugins/${id}/skills/${id}/SKILL.md`, `---\nname: ${id}\ndescription: Replace this text with what the skill does and when to use it.\n---\n\n# ${title(id)}\n\nReplace this text: how to do it, step by step.\n`);
      break;
    case "content":
      // Data for an app, never run: its extension names the app that reads it (an app this machine does not run is
      // left out with a warning, and the chart installs without it).
      chart.platforms = ["macos", "linux", "windows"];
      chart.extensions = {
        "ai.altasystem.engine": { kind: "content" },
        "example.app": { note: "Replace example.app with the id of the app that reads this data, and this object with its data." },
      };
      break;
  }
  return [{ path: "chart.json", content: json(chart) }, ...files];
}
