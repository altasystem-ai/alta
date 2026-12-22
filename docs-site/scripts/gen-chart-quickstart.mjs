#!/usr/bin/env node
// The files and outputs the chart quickstart shows (docs-site/start/quickstart.md), produced by running its commands
// with the real `alta` in a temporary folder: `alta chart new`, `alta lint` (then a broken copy), `alta template`,
// `alta package`, the consent step (`alta template --json`, its `consent`), and `alta install` (the plan only, without --yes) against a sandboxed server in a temporary home
// with the fake programs. Nothing on the machine is changed. Output: docs-site/.generated/chart-quickstart/.
// Also the tables the chart pages include, read from core/charts/ (never typed by hand): the repair kinds, the
// conditions (with the words of content/copy/<lang>/conditions.json) and how the game renders a chart, in
// docs-site/.generated/charts/<table>.<lang>.md.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck, WORLD_SITE } from "./lib.mjs";
import { bundle } from "./load.mjs";

export const CHART = "morning-brief";
const ALTA = join(ROOT, "tools/cli/bin/alta.mjs");
const FAKES = join(ROOT, "tests", "fakes");

/** Runs `alta <args>` in `cwd`; stdout and stderr together, the exit code, and the temporary folder written as `.`. */
export function alta(args, cwd, env = {}) {
  let out, code = 0;
  try {
    out = execFileSync(process.execPath, [ALTA, ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NO_COLOR: "1", ...env } });
  } catch (e) { out = `${e.stdout ?? ""}${e.stderr ?? ""}`; code = e.status ?? 1; }
  return { out: out.split(realpathSync(cwd)).join(".").split(cwd).join("."), code };
}

/** The step "break it": the part names an action that is not in the closed list. */
export const breakIt = text => text.replace('"do": "agent.create"', '"do": "shell.run"');

/**
 * A sandboxed server (temporary home, fake programs) that offers the charts of `charts`; resolves once it listens, with
 * the port the system gave it (`--port 0`: never a port drawn at random, which another server may hold). `extra`: more
 * of its environment, such as the machine it answers as when a page's output must not depend on who replays it.
 */
export function startServer(home, charts, extra = {}) {
  const env = {
    ...process.env, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"),
    FAKE_LOG: join(home, "calls.jsonl"), ALTA_TOKEN: "docs-token", ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1", ALTA_CHARTS: charts, ...extra,
  };
  const proc = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", "0", "--allow-install", "--allow-setup"], { env, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => { proc.kill(); reject(new Error(`the sandbox server did not start:\n${log}`)); }, 20000);
    const read = c => { log += c; const port = /Alta server on 127\.0\.0\.1:(\d+)/.exec(log)?.[1]; if (port) { clearTimeout(t); resolve({ port: Number(port), stop: () => proc.kill() }); } };
    proc.stdout.on("data", read); proc.stderr.on("data", read);
    proc.on("exit", c => { clearTimeout(t); reject(new Error(`the sandbox server ended (${c}):\n${log}`)); });
  });
}

export async function generate() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-chart-quickstart-")));
  const home = mkdtempSync(join(tmpdir(), "alta-chart-quickstart-home-"));
  try {
    const created = alta(["chart", "new", CHART, "--kind", "agent"], dir);
    const file = join(dir, CHART, "chart.json");
    const chart = readFileSync(file, "utf8");
    const linted = alta(["lint", CHART], dir);
    writeFileSync(file, breakIt(chart));
    const broken = alta(["lint", CHART], dir);
    writeFileSync(file, chart);
    const template = alta(["template", CHART], dir, { ALTA_USER_HOME: home });
    const rendered = alta(["world", "template", CHART], dir, { ALTA_USER_HOME: home });
    // The consent step, first: what the chart asks for, and what it needs online (the protocol's own rendering).
    const consent = JSON.parse(alta(["template", CHART, "--json"], dir, { ALTA_USER_HOME: home }).out).consent.text;
    const packaged = alta(["package", CHART], dir);
    // The machine: alta-os is installed (its chart comes with the engine), the server offers the charts of `dir`.
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.5.0", revision: 1, installedAt: "2026-01-01T00:00:00.000Z", conditions: {}, folder: join(ROOT, "engine") }));
    const server = await startServer(home, dir);
    let install;
    try { install = alta(["install", CHART], dir, { ALTA_USER_HOME: home, ALTA_TOKEN: "docs-token", ALTA_PORT: String(server.port) }); }
    finally { server.stop(); }
    install.out = install.out.split(String(server.port)).join("8790");
    const bad = [created, linted, template, rendered, packaged, install].find(r => r.code) ?? (broken.code !== 1 ? broken : null);
    if (bad) throw new Error(`the chart quickstart does not run as written:\n${[created, linted, broken, template, packaged, install].map(r => r.out).join("\n---\n")}`);
    return {
      ".generated/chart-quickstart/new.txt": created.out,
      ".generated/chart-quickstart/chart.json": chart,
      ".generated/chart-quickstart/lint.txt": linted.out,
      ".generated/chart-quickstart/lint-broken.txt": broken.out,
      ".generated/chart-quickstart/template.txt": template.out,
      ".generated/chart-quickstart/template-game.txt": rendered.out,
      ".generated/chart-quickstart/consent.en.txt": consent.en + "\n",
      ".generated/chart-quickstart/consent.fr.txt": consent.fr + "\n",
      ".generated/chart-quickstart/package.txt": packaged.out,
      ".generated/chart-quickstart/install.txt": install.out,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

/** The core's chart modules (repairs, conditions, how the game renders a chart), bundled for Node. */
async function loadCore() {
  const entry = join(mkdtempSync(join(tmpdir(), "alta-chart-tables-")), "entry.ts");
  writeFileSync(entry, ["charts/repairs", "charts/conditions", "quests/from-chart"].map(m => `export * from ${JSON.stringify(join(ROOT, "core", m))};`).join("\n"));
  const b = await bundle(entry, "charts");
  try { return await import(`file://${b.file}`); } finally { b.done(); rmSync(dirname(entry), { recursive: true, force: true }); }
}

const W = {
  en: {
    kind: "Kind", does: "Runs", cls: "Class", alone: "Under auto (the default)", grant: "Under ask: may be allowed in advance", cap: "Runs per day at most",
    aloneWords: { yes: "fixed without asking, and reported", no: "always asked" },
    grantWords: { yes: "yes, by the owner, one box per repair", "not-yet": "not yet: always asked", never: "never: always asked" },
    state: "State", shows: "What the owner reads", reason: "Reason",
    chart: "In the chart", game: "In the game", how: "How",
  },
  fr: {
    kind: "Type", does: "Lance", cls: "Classe", alone: "Avec auto (par défaut)", grant: "Avec ask : peut être autorisée d'avance", cap: "Lancements par jour, au plus",
    aloneWords: { yes: "réparé sans demander, et signalé", no: "toujours demandée" },
    grantWords: { yes: "oui, par la personne, une case par réparation", "not-yet": "pas encore : toujours demandée", never: "jamais : toujours demandée" },
    state: "État", shows: "Ce que la personne lit", reason: "Raison",
    chart: "Dans le chart", game: "Dans le jeu", how: "Comment",
  },
};
/** French words of the game's rendering, by chart word (the generator fails when the core's table changes without them). */
const RENDER_FR = {
  "release (install)": ["installation (release)", "quête", "<branche>.<chart>.install : ton oui (la release est écrite à ce moment), les charts requis, puis chaque partie précédée des besoins, connexions et valeurs qu'elle attend, puis les preuves"],
  "uninstall": ["désinstallation", "quête", "<branche>.<chart>.remove : le retour arrière de chaque partie, dans l'ordre inverse"],
  "rollback": ["retour à une révision", "quête", "<branche>.<chart>.rollback : l'accord du propriétaire, puis les parties et les preuves de la révision retrouvée"],
  "part": ["partie", "étape de quête", "une étape d'action : la carte de plan de son exécuteur, puis ton oui"],
  "sign-in": ["connexion", "étape de quête", "une étape d'action qui demande le secret ou le code à son étape, jamais comme une valeur"],
  "proof": ["preuve", "succès", "une étape de vérification qui passe au vert quand la preuve tient"],
  "requires": ["requires", "arbre de talents", "une étape de vérification par chart requis : l'arbre montre ce qui débloque quoi"],
  "capability": ["capacité", "compétence", "ce que le chart permet aux agents de faire, montré comme une compétence une fois ses preuves tenues"],
  "value": ["valeur", "étape de quête", "`value-<id>` : un choix (une valeur à choix ou oui/non) ou un champ (tout autre genre), gardé dans la release ; remplie par `from`, elle montre la réponse et « changer »"],
  "need": ["besoin", "une ligne à l'étape d'accord, une étape de choix, puis des étapes de connexion", "l'étape d'accord dit à quel fournisseur chaque besoin est lié (« Réflexion avec l'abonnement Claude · changer ») ; `need-<id>` liste les fournisseurs que cette machine peut porter, répondue sans question quand ton choix, ton réglage par défaut ou le seul candidat convient (« changer » s'il y en a un autre), posée sinon ; puis les connexions du fournisseur s'il n'est pas encore connecté, et le branchement d'un esprit dans le runtime"],
  "locality, services": ["localité, services", "une ligne et une liste à l'étape d'accord", "à quel point il a besoin du réseau, puis chaque service en ligne qui s'applique : pourquoi, compte ou non, ce qui sort de la machine"],
};
const row = cells => `| ${cells.map(c => c.replace(/(<[a-z]+>\.<[a-z]+>\.[a-z]+)/g, "`$1`")).join(" | ")} |`;
const table = (head, rows) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n") + "\n";

export async function tables() {
  const core = await loadCore();
  const out = {};
  for (const lang of ["en", "fr"]) {
    const w = W[lang];
    const copy = JSON.parse(readFileSync(join(ROOT, "content/copy", lang, "conditions.json"), "utf8"));
    out[`.generated/charts/repair-kinds.${lang}.txt`] = table([w.kind, w.does, w.cls, w.alone, w.grant, w.cap],
      core.REPAIR_KINDS.map(k => [`\`${k.kind}\``, k.executor === "part" || k.executor === "signin" ? `\`${k.executor}\`` : `[\`${k.executor}\`](${lang === "fr" ? "/fr" : ""}/reference/standards/executors)`, `\`${k.class}\``, w.aloneWords[k.class === "safe" ? "yes" : "no"], w.grantWords[k.grant], String(k.dailyCap)]));
    out[`.generated/charts/conditions.${lang}.txt`] = table([w.state, w.shows], core.CONDITION_STATES.map(s => [`\`${s}\``, copy[`condition.state.${s}`]]))
      + "\n" + table([w.reason, w.shows], core.CONDITION_REASONS.map(r => [`\`${r}\``, copy[`condition.reason.${r}`]]));
    const rows = core.GAME_RENDERING.map(r => {
      if (lang === "en") return [r.chart, r.game, r.how];
      const fr = RENDER_FR[r.chart];
      if (!fr) throw new Error(`gen-chart-quickstart: no French words for "${r.chart}" of GAME_RENDERING`);
      return fr;
    });
    out[`.generated/charts/game-rendering.${lang}.txt`] = table([w.chart, w.game, w.how], rows);
  }
  out[".generated/charts/module-drive.json"] = readFileSync(join(ROOT, "modules/external-drive-ingest/chart.json"), "utf8");
  out[".generated/charts/alta-os.json"] = readFileSync(join(ROOT, "engine/chart.json"), "utf8");
  return out;
}

/** How the game renders a chart is a page of the World docs: its table goes to docs-world/.generated/. */
const forWorld = f => f.startsWith(".generated/charts/game-rendering.");

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const all = { ...(await generate()), ...(await tables()) };
  const pick = world => Object.fromEntries(Object.entries(all).filter(([f]) => forWorld(f) === world));
  writeOrCheck(pick(false), process.argv.includes("--check"), "chart-quickstart");
  writeOrCheck(pick(true), process.argv.includes("--check"), "chart-quickstart (World docs)", WORLD_SITE);
}
