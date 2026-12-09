// Skeletons of Agent Charts (alta.chart/0.1): `alta chart new <dir> --kind <kind>` writes a chart folder that passes
// `alta lint` as written (tested for every kind), and says in its texts what to change. A community chart is
// pinned on a commit: the placeholders (zeros) are replaced with what `alta package` and git print. `content`,
// `quest-pack` and `universe` write a content chart: data for Alta World in its extension (`extensions["alta.world"]`,
// docs/standards/alta-world-extension-0.1.md), quests or a universe pack.

import type { ScaffoldFile } from "./scaffold";

export const CHART_SCAFFOLD_KINDS = ["agent", "team", "module", "skill", "content", "quest-pack", "universe"] as const;
export type ChartScaffoldKind = (typeof CHART_SCAFFOLD_KINDS)[number];

const L = (en: string, fr: string) => ({ en, fr });
const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
const title = (id: string) => id.split("-").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");

function head(id: string, kind: string) {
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
/** An agent or a team thinks with the player's own mind (a need): Claude, ChatGPT or a model on this machine. */
const NEEDS = { mind: {} };
const soul = (name: string) => `# ${name}\n\nReplace this text: who this agent is, what it does, what it never does.\n\nIt works for {{owner_display}}, in {{language}}.\n`;
const agentsMd = (name: string) => `# How ${name} works\n\nReplace this text: its routine, the tools it may use, when it asks first.\n`;
const readme = (id: string) => `# ${title(id)}\n\nAn Agent Chart (alta.chart/0.1). Check it with \`alta lint ${id}\`, see the quests it becomes with\n\`alta template ${id}\`.\n`;

/** The files of a new chart folder (paths relative to it). */
export function chartScaffold(id: string, kind: ChartScaffoldKind, o: { universe?: unknown } = {}): ScaffoldFile[] {
  const files: ScaffoldFile[] = [{ path: "README.md", content: readme(id) }];
  const add = (path: string, content: string) => files.push({ path, content });
  let chart: Record<string, unknown>;
  switch (kind) {
    case "agent": {
      chart = {
        ...head(id, "agent"), support: SUPPORT, requires: ALTA_OS, capabilities: ["install"],
        locality: "local-first", needs: NEEDS,
        agents: [agentEntry("helper", "Helper")],
        parts: [{ id: "agent", do: "agent.create", args: { agent: "helper" }, requires: ["need:mind"], undo: "archive", proof: [{ type: "agent", id: "helper" }] }],
        proofs: { ready: [{ type: "agent", id: "helper" }], alive: [{ id: "agent-there", check: { type: "agent", id: "helper" }, every: "1h" }] },
      };
      add("agents/helper/SOUL.md", soul("Helper")); add("agents/helper/AGENTS.md", agentsMd("Helper"));
      break;
    }
    case "team": {
      chart = {
        ...head(id, "team"), support: SUPPORT, requires: ALTA_OS, capabilities: ["install"],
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
        ...head(id, "module"), support: SUPPORT, requires: ALTA_OS, capabilities: ["install"], locality: "local",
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
        ...head(id, "skill"), support: SUPPORT, requires: ALTA_OS, capabilities: ["install"], locality: "local",
        external: { services: [{ id: "clawhub", name: "ClawHub", purpose: L("The skill is downloaded from there once.", "La compétence est téléchargée de là une fois."), hosts: ["clawhub.ai"], phase: ["install"] }] },
        skills: [{ ref: `@you/${id}`, version: "0.1.0", sha256: "0".repeat(64) }],
        parts: [{ id: "skill", do: "skill.install", args: { ref: `@you/${id}` }, proof: [{ type: "skill", name: id }] }],
        proofs: { installed: [{ type: "skill", name: id }], ready: [{ type: "skill", name: id }] },
      };
      break;
    }
    case "content": case "quest-pack": case "universe": {
      const quests = {
        schema: "alta.quests/0.3", branch: "core",
        quests: [{
          id: `${id}-welcome`, uid: `core.${id}.welcome`, act: 1, giver: "daemon", main: false,
          title: L(`${title(id)}: first steps`, `${title(id)} : premiers pas`),
          summary: L("Replace this text: what the player learns here.", "Remplace ce texte : ce que le joueur apprend ici."),
          reward: { xp: 30 },
          steps: [{ id: "read", kind: "manual", human: "judge", title: L("Read what this pack is about", "Lire de quoi parle ce pack") }],
        }],
      };
      if (kind === "universe" && !o.universe) throw new Error("alta chart new --kind universe: no universe pack given");
      chart = {
        ...head(id, "content"), support: { platforms: [{ os: "macos" }, { os: "linux" }, { os: "windows" }], hosted: "ok" },
        capabilities: [],
        parts: [],
        proofs: { ready: [{ type: "chart", id }] },
        extensions: { "alta.world": kind === "universe" ? { universe: o.universe } : { quests } },
      };
      break;
    }
  }
  return [{ path: "chart.json", content: json(chart!) }, ...files];
}
