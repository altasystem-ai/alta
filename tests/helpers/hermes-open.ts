// This repository as it is, except that Hermes can be chosen: `engine/chart.json` announces it (`soon`) until its
// install was played on a real Mac, and an announced choice is refused by the server. What installs Hermes is still
// tested through the real chart, server and runtimes: a copy of what the server runs, the rest linked.
import { cpSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..", "..");
const COPIED = ["core", "server", "runtimes", "engine", "package.json"];

export function hermesOpen(dir: string): string {
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(ROOT)) if (!f.startsWith(".")) { if (COPIED.includes(f)) cpSync(join(ROOT, f), join(dir, f), { recursive: true }); else symlinkSync(join(ROOT, f), join(dir, f)); }
  const file = join(dir, "engine", "chart.json"), chart = JSON.parse(readFileSync(file, "utf8"));
  const announced = chart.extensions["ai.altasystem.engine"].values.agent;
  chart.questions.agent.choices.hermes = { label: announced.soon.hermes };
  announced.choices.hermes = { icon: "hermes" };
  delete announced.soon.hermes;
  writeFileSync(file, JSON.stringify(chart, null, 2));
  return dir;
}
