// A plugin installed alone (docs/standards/alta-plugin-0.1.md §8): read from a folder of this machine or from a Git address, judged,
// its versions fixed, then written as a chart in the folder of the charts the owner added themselves
// (~/.local/share/alta/charts/local/<id>/). From there it is installed like any other chart. Nothing of it is run.
import { execFile } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, isAbsolute, join, sep } from "node:path";
import { archiveSlot, instances, instanceFile } from "./charts.mjs";
import { catalogFrom, LOCAL_COPIES } from "./catalog.mjs";
import { digest } from "./chart-tree.mjs";
import { core } from "./core.mjs";
import { pulledRoot } from "./market.mjs";
import { pluginEntries, readPluginFolder } from "./plugin-files.mjs";
import { fixVersions } from "./registry.mjs";

const { chartOfPlugin, PLUGIN_SELF } = await core("plugins/chart.ts");
const { isTaken } = await core("plugins/plugin.ts");
const { judgePlugin } = await core("plugins/policy.ts");

const CLONE_MS = 120_000;
const refuse = (status, reason, en, fr, more = {}) => Object.assign(new Error(en), { status, body: { error: en, reason, said: { en, fr }, ...more } });

/** A Git address with, after `#`, the folder of the plugin in it; a page of a folder on github.com is one too. */
export function gitAddress(source) {
  let u;
  try { u = new URL(source); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  const path = decodeURIComponent(u.hash.slice(1)).replace(/^\/+|\/+$/g, "");
  u.hash = "";
  const page = u.hostname === "github.com" ? /^(\/[^/]+\/[^/]+)\/tree\/([^/]+)(?:\/(.+?))?\/?$/.exec(u.pathname) : null;
  if (page) return { git: `https://github.com${page[1]}`, ref: decodeURIComponent(page[2]), path: decodeURIComponent(page[3] ?? path) };
  return { git: u.href.replace(/\/$/, ""), path };
}

const git = (args, cwd) => new Promise((resolve, reject) => execFile("git", ["-c", "core.hooksPath=/dev/null", "-c", "protocol.allow=never", "-c", "protocol.https.allow=always", ...args],
  { cwd, timeout: CLONE_MS, maxBuffer: 1 << 20, encoding: "utf8", env: { PATH: process.env.PATH ?? "", HOME: cwd, GIT_TERMINAL_PROMPT: "0", GIT_CONFIG_NOSYSTEM: "1", GIT_LFS_SKIP_SMUDGE: "1", ...Object.fromEntries(["HTTPS_PROXY", "https_proxy", "NO_PROXY", "no_proxy", "SSL_CERT_FILE", "GIT_SSL_CAINFO"].flatMap(k => (process.env[k] ? [[k, process.env[k]]] : []))) } },
  (e, out, err) => (e ? reject(Object.assign(e, { said: String(err).trim().split("\n").at(-1) })) : resolve(String(out).trim()))));

/** The folder of the plugin `source` names; `done` puts away what was downloaded. */
async function fetched(source) {
  const local = source === "~" || source.startsWith("~/") ? join(process.env.ALTA_USER_HOME ?? homedir(), source.slice(1)) : source;
  if (isAbsolute(local)) return { dir: local, done: () => {} };
  const at = gitAddress(source);
  if (!at) throw refuse(400, "PluginSource", "A plugin comes from a folder (its whole path) or from an https Git address.", "Un plugin vient d'un dossier (son chemin complet) ou d'une adresse Git en https.");
  if (at.path.split("/").includes("..") || at.ref?.startsWith("-")) throw refuse(400, "PluginSource", "This is not a folder of the repository.", "Ce n'est pas un dossier du dépôt.");
  const top = realpathSync(mkdtempSync(join(tmpdir(), "alta-plugin-"))), done = () => rmSync(top, { recursive: true, force: true });
  try {
    const repo = join(top, "repo");
    await git(["clone", "--quiet", "--depth", "1", "--single-branch", "--no-tags", ...(at.ref ? ["--branch", at.ref] : []), "--", at.git, repo], top);
    const commit = await git(["rev-parse", "HEAD"], repo);
    const dir = join(repo, at.path);
    if (existsSync(dir) && realpathSync(dir) !== repo && !realpathSync(dir).startsWith(repo + sep)) throw refuse(400, "PluginSource", "This folder leaves the repository.", "Ce dossier sort du dépôt.");
    return { dir, done, repo, from: { git: at.git, commit, ...(at.path ? { path: at.path } : {}) } };
  } catch (e) {
    done();
    if (/** @type {any} */ (e).status) throw e;
    const why = /** @type {any} */ (e).said || "git did not answer";
    // Without an account, a host asks for one when the repository is private or does not exist.
    if (/could not read Username|Authentication failed|not found/i.test(why)) throw refuse(404, "PluginFetch", `No public repository at ${at.git}.`, `Aucun dépôt public à l'adresse ${at.git}.`);
    throw refuse(502, "PluginFetch", `The repository could not be read: ${why}`, `Le dépôt n'a pas pu être lu : ${why}`);
  }
}

/** The folders of a repository that hold a plugin, when its root does not. */
function pluginsUnder(root) {
  const out = [];
  const walk = (d, rel, depth) => {
    if (out.length >= 20 || depth > 4) return;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (!e.isDirectory() || e.name.startsWith(".") || e.name === "node_modules") continue;
      const at = rel ? `${rel}/${e.name}` : e.name;
      if (existsSync(join(d, e.name, "plugin.json"))) out.push(at); else walk(join(d, e.name), at, depth + 1);
    }
  };
  walk(root, "", 0);
  return out.sort();
}

/** The names the skills of the main agent and the servers of this machine already have, those of `chart` left out. */
function taken(chart) {
  const skills = new Set(), servers = new Set();
  for (const { id, scope } of instances()) {
    if (id === chart) continue;
    const c = instanceFile(id, scope)?.chart;
    for (const s of c?.skills ?? []) if (typeof s?.slug === "string") skills.add(s.slug);
    for (const s of Object.keys(c?.mcp ?? {})) servers.add(s);
  }
  return { skills, servers };
}

/**
 * The plugin `source` names, as the chart it is installed by: `{ id, version, title, chart, left, risk, asks }`. With
 * `write`, the chart is put in the owner's own folder, and an earlier one of that id goes to the archive.
 * @param {{ source: string, write?: boolean }} req
 * @param {{ versions?: typeof fixVersions }} [deps]
 */
export async function addPlugin({ source, write = false }, { versions = fixVersions } = {}) {
  if (typeof source !== "string" || !source.trim() || source.length > 1000) throw refuse(400, "PluginSource", "source: a folder or a Git address", "source : un dossier ou une adresse Git");
  const at = await fetched(source.trim());
  try {
    if (at.repo && !existsSync(join(at.dir, "plugin.json"))) {
      const found = pluginsUnder(at.repo);
      if (found.length === 1) { at.dir = join(at.repo, found[0]); at.from = { ...at.from, path: found[0] }; }
      else if (found.length) throw refuse(409, "PluginChoice", `This repository holds several plugins. Add the folder of one after #: ${found.join(", ")}`, `Ce dépôt contient plusieurs plugins. Ajouter le dossier de l'un d'eux après # : ${found.join(", ")}`, { folders: found });
    }
    const r = readPluginFolder(at.dir);
    if (!r.ok) throw refuse(422, "PluginInvalid", r.problems.map(p => p.en).join(" "), r.problems.map(p => p.fr).join(" "));
    const open = judgePlugin(r.plugin);
    if (!open.ok) throw refuse(422, "PluginRefused", open.refused.map(p => p.en).join(" "), open.refused.map(p => p.fr).join(" "));
    const fixed = await versions(open.pins);
    if (fixed.errors.length) throw refuse(502, "PluginVersion", `A version could not be fixed: ${fixed.errors.join("; ")}`, `Une version n'a pas pu être fixée : ${fixed.errors.join(" ; ")}`);

    const top = mkdtempSync(join(tmpdir(), "alta-plugin-chart-"));
    try {
      const files = join(top, "plugins", PLUGIN_SELF);
      for (const e of pluginEntries(at.dir)) if (e.kind === "file" && (isTaken(e.path) || /^(LICEN[CS]E|NOTICE)(\.\w+)?$/i.test(e.path))) {
        mkdirSync(dirname(join(files, e.path)), { recursive: true });
        copyFileSync(join(at.dir, e.path), join(files, e.path));
      }
      const plugin = readPluginFolder(files);
      if (!plugin.ok) throw refuse(422, "PluginInvalid", plugin.problems.map(p => p.en).join(" "), plugin.problems.map(p => p.fr).join(" "));
      const chart = chartOfPlugin(plugin.plugin, { versions: fixed.pins, ...(at.from ? { from: { ...at.from, sha256: digest(files) } } : {}), taken });
      const from = catalogFrom(chart.name);
      if (from && from !== LOCAL_COPIES) throw refuse(409, "PluginName", `A chart is already named ${chart.name}.`, `Un chart s'appelle déjà ${chart.name}.`);
      writeFileSync(join(top, "chart.json"), JSON.stringify(chart, null, 2) + "\n");
      const verdict = judgePlugin(plugin.plugin, { pins: fixed.pins });
      const out = { id: chart.name, version: chart.version, title: same(chart.displayName ?? plugin.plugin.name), left: r.left, risk: verdict.risk, reasons: verdict.reasons, asks: verdict.asks.map(a => ({ name: a.name, label: a.label, secret: a.secret, optional: a.optional })), digest: digest(top) };
      const replaced = write ? keep(top, chart.name) : undefined;
      return replaced ? { ...out, replaced } : out;
    } finally { rmSync(top, { recursive: true, force: true }); }
  } finally { at.done(); }
}

const same = s => ({ en: s, fr: s });
/** Puts a chart folder in the owner's own (`local`): a copy beside it, then one rename. The one before goes to the archive: where, returned. */
function keep(folder, id) {
  const root = join(pulledRoot(), LOCAL_COPIES), dest = join(root, id), staging = join(pulledRoot(), `.plugin-${process.pid}-${Date.now()}`);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const walk = (from, to) => { mkdirSync(to, { recursive: true }); for (const n of readdirSync(from)) { const f = join(from, n), t = join(to, n); if (statSync(f).isDirectory()) walk(f, t); else writeFileSync(t, readFileSync(f), { mode: 0o644 }); } };
  try {
    walk(folder, staging);
    let before;
    if (existsSync(dest)) { const slot = archiveSlot("charts"); mkdirSync(slot.dir, { recursive: true, mode: 0o700 }); before = join(slot.dir, `local-${id}.${slot.stamp}`); renameSync(dest, before); }
    renameSync(staging, dest);
    return before;
  } finally { rmSync(staging, { recursive: true, force: true }); }
}
