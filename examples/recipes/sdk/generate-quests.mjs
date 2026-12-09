// Writes one quest per row of a table into a quest file, checks it, and saves it only if it passes.
// Usage: node generate-quests.mjs my-pack/tools.json
import { writeFileSync } from "node:fs";
import "@altasystem/sdk/world"; // registers the quest format with validate
import { formatProblem, validate } from "@altasystem/sdk";

// One row per program: its command, then its name in English and in French.
const TABLE = [
  ["git", "Git", "Git"], ["node", "Node.js", "Node.js"], ["python3", "Python", "Python"], ["jq", "jq", "jq"],
  ["rg", "ripgrep", "ripgrep"], ["fd", "fd", "fd"], ["ffmpeg", "FFmpeg", "FFmpeg"], ["gh", "GitHub CLI", "la CLI GitHub"],
  ["tmux", "tmux", "tmux"], ["htop", "htop", "htop"], ["wget", "wget", "wget"], ["tree", "tree", "tree"],
  ["bat", "bat", "bat"], ["fzf", "fzf", "fzf"], ["sqlite3", "SQLite", "SQLite"], ["pandoc", "Pandoc", "Pandoc"],
  ["yt-dlp", "yt-dlp", "yt-dlp"], ["imagemagick", "ImageMagick", "ImageMagick"], ["uv", "uv", "uv"], ["deno", "Deno", "Deno"],
];

const quest = ([bin, en, fr]) => ({
  id: `tool-${bin}`,
  uid: `core.my-pack.tool-${bin}`,
  act: 1,
  giver: "operator",
  title: { en: `Have ${en} at hand`, fr: `Avoir ${fr} sous la main` },
  reward: { xp: 20 },
  steps: [{
    id: "installed",
    kind: "check",
    title: { en: `${en} is installed`, fr: `${fr} est installé` },
    check: { type: "bin", name: bin },
  }],
});

const file = process.argv[2] ?? "my-pack/tools.json";
const doc = { schema: "alta.quests/0.3", branch: "core", quests: TABLE.map(quest) };
const result = validate(doc);

for (const p of result.problems) console.log(formatProblem(p, file));
if (result.ok) {
  writeFileSync(file, JSON.stringify(doc, null, 2) + "\n");
  console.log(`wrote ${doc.quests.length} quests to ${file}`);
} else process.exitCode = 1;
