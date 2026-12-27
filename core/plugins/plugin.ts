// An Agent Plugin (docs/standards/alta-plugin-0.1.md): what a folder in the open format of agent-plugins.org gives, read as data.
// Pure: no disk, no network, nothing is run. The files are given by `server/lib/plugin-files.mjs`, which resolves the
// links and says which ones leave the folder. Both published versions are read (1.0.0 and 1.1.0), whatever the runtime
// of the machine reads itself. A mistake stays where it is: a bad manifest refuses the plugin, a bad `mcp.json` its
// servers, a bad server or skill only itself. Everything left out is said, in `left`.

import { MAX_SKILL_DESCRIPTION, skillFront } from "../skills/store";

/** One sentence in both languages. */
export interface Said { en: string; fr: string }

export const PLUGIN_FILE = "plugin.json";
export const PLUGIN_MCP_FILE = "mcp.json";
export const PLUGIN_ICON = "assets/icon.png";
export const PLUGIN_VERSIONS = ["1.0.0", "1.1.0"] as const;
export type PluginSpec = (typeof PLUGIN_VERSIONS)[number];
/** The namespace of Alta's own data in a plugin's `extensions`. */
export const PLUGIN_NAMESPACE = "ai.altasystem";
export const pluginSchema = (v: PluginSpec, file: "plugin" | "mcp"): string => `https://agent-plugins.org/schemas/${v}/${file}.schema.json`;

/** The most a plugin may give (its skills, its servers' file, its icon), whatever else its folder holds: many plugins are the root of a whole repository. */
export const MAX_PLUGIN_FILES = 2000;
export const MAX_PLUGIN_BYTES = 20 * 1024 * 1024;
/** The most paths its folder may have. */
export const MAX_PLUGIN_PATHS = 50000;
/** Is this path one Alta takes from a plugin? The rest of the folder is listed, never read. */
export const isTaken = (path: string): boolean => path === PLUGIN_FILE || path === PLUGIN_MCP_FILE || path === PLUGIN_ICON || path.startsWith("skills/");

/**
 * One path of the plugin's folder, as the disk shows it. A link that stays in the folder is what it points at; one that
 * leaves it, or points at nothing, is `outside` and never read. `text`: the content of a taken text file of 1 MB at most.
 */
export interface PluginEntry {
  path: string; kind: "file" | "dir" | "outside" | "other"; bytes: number; text?: string;
  /** Its first bytes are those of a program (`#!`, ELF, Mach-O, PE), or a file of text that is not text. Its name then says nothing. */
  runs?: boolean;
}

export interface PluginSkill {
  /** Its folder's name, which is its `name`. */
  slug: string;
  description: string;
  /** Its folder in the plugin: `skills/<slug>`. */
  path: string;
  /** Its files that a program could run (paths in the skill's folder). Empty: a skill of text only. */
  programs: string[];
}
interface ServerBase { id: string }
export interface PluginStdio extends ServerBase { type: "stdio"; command: string; args: string[]; env: Record<string, string>; cwd?: string }
export interface PluginOnline extends ServerBase { type: "streamable-http" | "sse"; url: string; headers: Record<string, string> }
export type PluginServer = PluginStdio | PluginOnline;

export interface Plugin {
  spec: PluginSpec;
  name: string;
  /** Its name for people (1.1.0). */
  title?: string;
  version?: string;
  description?: string;
  author?: { name?: string; email?: string; url?: string };
  homepage?: string; repository?: string; license?: string; privacyPolicyUrl?: string; termsOfServiceUrl?: string;
  keywords: string[];
  /** `assets/icon.png`, when the plugin has one. */
  icon?: string;
  skills: PluginSkill[];
  servers: PluginServer[];
  /** `extensions["ai.altasystem"]`, not checked here. */
  alta?: Record<string, unknown>;
}

/** Why something of the plugin is not taken: `invalid`, a mistake of its author; `ignored`, a thing Alta does not use. */
export const PLUGIN_LEFT = ["manifest", "skill", "mcp", "server", "hooks", "extension", "other"] as const;
export interface PluginLeft { what: (typeof PLUGIN_LEFT)[number]; name: string; why: "invalid" | "ignored"; msg: Said }
export type PluginRead = { ok: true; plugin: Plugin; left: PluginLeft[] } | { ok: false; problems: Said[] };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const t = (en: string, fr: string): Said => ({ en, fr });
/** A word of the plugin quoted in a message: one line, short. */
const q = (v: unknown): string => String(v).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").slice(0, 80);

export const PLUGIN_NAME = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]{0,62}[a-z0-9])?$/;
/** A skill's name in the Agent Skills format: 1 to 64, no dash at an end, no two dashes in a row. */
export const PLUGIN_SKILL = /^(?!.*--)[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
/** A server's name: one Alta can show and keep as a key. */
const SERVER_ID = /^[\p{L}\p{N}@][\p{L}\p{N} @/._:()-]{0,127}$/u;
const TEXTS = ["version", "description", "homepage", "repository", "license"] as const;
const TEXTS_11 = ["displayName", "privacyPolicyUrl", "termsOfServiceUrl"] as const;

/** What a skill may hold and stay a skill of text: what an agent reads or looks at. Anything else counts as a program. */
const READ_ONLY = /\.(md|markdown|mdx|txt|rst|json|jsonl|ya?ml|toml|csv|tsv|xml|html?|css|svg|tmpl|j2|pdf|png|jpe?g|gif|webp|ttf|otf|woff2?|drawio|sig|asc)$/i;
const READ_ONLY_NAMES = /^(LICEN[CS]E|NOTICE|README|CHANGELOG|AUTHORS|COPYING|\.gitignore|\.gitkeep)$/i;
const PICTURES = /\.(pdf|png|jpe?g|gif|webp|ttf|otf|woff2?)$/i;
/** How many of a file's first bytes `runs` needs. */
export const HEAD_BYTES = 8192;
/** Do these first bytes make a program of a file, whatever its name says: `#!`, ELF, Mach-O, PE, or a "text" that is not one? */
export function runs(path: string, head: Uint8Array): boolean {
  const hex = [...head.subarray(0, 4)].map(b => b.toString(16).padStart(2, "0")).join("");
  if (hex.startsWith("2321") || hex === "7f454c46" || /^(cafebabe|feedfac[ef]|c[ef]faedfe)$/.test(hex)) return true;
  return PICTURES.test(path) ? hex.startsWith("4d5a") : head.includes(0);
}
/** Could a program run this file? By its first bytes, then by its name. */
export const isProgram = (e: PluginEntry): boolean => {
  const name = e.path.split("/").at(-1)!;
  return e.runs === true || e.text?.startsWith("#!") === true || !(READ_ONLY.test(name) || READ_ONLY_NAMES.test(name));
};

/** The path a plugin-relative `./…` names, or null when it is not one or leaves the folder. "" is the folder itself. */
export function insidePath(p: string): string | null {
  if (!p.startsWith("./") || p.includes("\\") || p.includes("\0")) return null;
  const out: string[] = [];
  for (const s of p.split("/")) {
    if (s === "" || s === ".") continue;
    if (s !== "..") out.push(s);
    else if (!out.length) return null;
    else out.pop();
  }
  return out.join("/");
}

const loopback = (host: string) => host === "localhost" || host === "[::1]" || /^127\.\d+\.\d+\.\d+$/.test(host);
const HEADER_NAME = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;
const HEADER_VALUE = /^[\t\x20-\x7e\x80-\xff]*$/;
const textMap = (v: unknown): Record<string, string> | null => (v === undefined ? {} : isObj(v) && Object.values(v).every(x => typeof x === "string") ? (v as Record<string, string>) : null);

/** One entry of `mcpServers`: the server, or why it is left out. */
function readServer(id: string, s: unknown, spec: PluginSpec, at: Map<string, PluginEntry>): PluginServer | Said {
  if (!SERVER_ID.test(id) || id in {}) return t("its name is not letters, digits, dots, dashes and spaces", "son nom n'est pas fait de lettres, chiffres, points, tirets et espaces");
  if (!isObj(s)) return t("it is not an object", "ce n'est pas un objet");
  const online = s.type === "streamable-http" || s.type === "sse";
  if (!online && s.type !== "stdio") return t(`its type is ${q(s.type)}, not stdio, streamable-http or sse`, `son type est ${q(s.type)}, et non stdio, streamable-http ou sse`);
  const keys = ["type", ...(online ? ["url", "headers"] : ["command", "args", "env", "cwd"]), ...(spec === "1.0.0" ? [] : ["extensions"])];
  const odd = Object.keys(s).find(k => !keys.includes(k));
  if (odd !== undefined) return t(`it has a field the format does not have: ${q(odd)}`, `il a un champ que le format n'a pas : ${q(odd)}`);
  if (s.extensions !== undefined && !(isObj(s.extensions) && Object.values(s.extensions).every(isObj))) return t("its extensions are not objects by namespace", "ses extensions ne sont pas des objets par domaine");
  if (online) {
    let url: URL | undefined;
    try { url = new URL(String(s.url)); } catch { /* said below */ }
    if (typeof s.url !== "string" || !url || !/^https?:\/\//i.test(s.url)) return t("its address is not an http or https address", "son adresse n'est pas une adresse http ou https");
    if (url.protocol === "http:" && !loopback(url.hostname)) return t("its address is not https", "son adresse n'est pas en https");
    if (url.username || url.password || s.url.includes("#")) return t("its address holds a user name or a fragment", "son adresse contient un nom d'utilisateur ou un fragment");
    const headers = textMap(s.headers);
    const names = Object.keys(headers ?? {}).map(h => h.toLowerCase());
    if (!headers || new Set(names).size !== names.length || Object.entries(headers).some(([k, v]) => !HEADER_NAME.test(k) || !HEADER_VALUE.test(v))) return t("its headers are not valid", "ses en-têtes ne sont pas valides");
    return { id, type: s.type as PluginOnline["type"], url: s.url, headers };
  }
  if (typeof s.command !== "string" || !s.command) return t("it names no command", "il ne nomme aucune commande");
  if (/[/\\]/.test(s.command)) {
    const p = insidePath(s.command);
    if (p === null) return t(`its command is outside the plugin: ${q(s.command)}`, `sa commande est hors du plugin : ${q(s.command)}`);
    if (at.get(p)?.kind !== "file") return t(`its command is not a file of the plugin: ${q(s.command)}`, `sa commande n'est pas un fichier du plugin : ${q(s.command)}`);
  } else if (/\s/.test(s.command) || s.command === "." || s.command === "..") return t(`its command is not one program: ${q(s.command)}`, `sa commande n'est pas un seul programme : ${q(s.command)}`);
  if (s.args !== undefined && !(Array.isArray(s.args) && s.args.every(a => typeof a === "string"))) return t("its args are not a list of texts", "ses args ne sont pas une liste de textes");
  const env = textMap(s.env);
  if (!env) return t("its env is not made of texts", "son env n'est pas fait de textes");
  if (Object.keys(env).some(k => /^PLUGIN_(ROOT|DATA)$/i.test(k))) return t("its env sets PLUGIN_ROOT or PLUGIN_DATA", "son env fixe PLUGIN_ROOT ou PLUGIN_DATA");
  if (s.cwd !== undefined) {
    const m = typeof s.cwd === "string" ? /^(?:\.|\$\{PLUGIN_(ROOT|DATA)\})(\/.*)?$/.exec(s.cwd) : null;
    const p = m && s.cwd !== "." ? insidePath(`.${m[2] ?? "/"}`) : null;
    if (p === null || (m?.[1] !== "DATA" && p !== "" && at.get(p)?.kind !== "dir")) return t(`its folder is not one of the plugin: ${q(s.cwd)}`, `son dossier n'est pas un dossier du plugin : ${q(s.cwd)}`);
  }
  return { id, type: "stdio", command: s.command, args: (s.args as string[] | undefined) ?? [], env, ...(s.cwd !== undefined ? { cwd: s.cwd as string } : {}) };
}

/** Folders and files of the plugins of one program only: named so that nobody expects them to be used. */
const NATIVE = /^(\.[a-z]+-plugin|[a-z]+\.plugin\.json|plugin\.ya?ml|\.mcp\.json|agents|commands|hooks)$/;

/** The plugin of a folder. `ok: false`: the folder is not a plugin Alta can read, and why. */
export function readPlugin(entries: PluginEntry[]): PluginRead {
  const at = new Map(entries.map(e => [e.path, e]));
  const no = (en: string, fr: string): PluginRead => ({ ok: false, problems: [t(en, fr)] });
  const file = at.get(PLUGIN_FILE);
  if (!file) return no("There is no plugin.json at the root of the folder.", "Il n'y a pas de plugin.json à la racine du dossier.");
  if (file.kind !== "file" || file.text === undefined) return no("plugin.json is not a readable file of the folder.", "plugin.json n'est pas un fichier lisible du dossier.");
  const files = entries.filter(e => e.kind === "file" && isTaken(e.path));
  const bytes = files.reduce((n, e) => n + e.bytes, 0);
  if (entries.length > MAX_PLUGIN_PATHS || files.length > MAX_PLUGIN_FILES || bytes > MAX_PLUGIN_BYTES)
    return no(`The plugin is too big: its skills are ${MAX_PLUGIN_FILES} files and ${MAX_PLUGIN_BYTES / 1024 / 1024} MB at most.`, `Le plugin est trop gros : ses skills font ${MAX_PLUGIN_FILES} fichiers et ${MAX_PLUGIN_BYTES / 1024 / 1024} Mo au plus.`);
  let m: unknown;
  try { m = JSON.parse(file.text.replace(/^\ufeff/, "")); } catch { return no("plugin.json is not valid JSON.", "plugin.json n'est pas du JSON valide."); }
  if (!isObj(m)) return no("plugin.json is not a JSON object.", "plugin.json n'est pas un objet JSON.");
  const spec = PLUGIN_VERSIONS.find(v => m.$schema === pluginSchema(v, "plugin"));
  if (!spec) return no(`plugin.json is not in a version of Agent Plugins that Alta reads (${PLUGIN_VERSIONS.join(", ")}): its $schema is ${q(m.$schema ?? "missing")}.`,
    `plugin.json n'est pas dans une version d'Agent Plugins qu'Alta lit (${PLUGIN_VERSIONS.join(", ")}) : son $schema est ${q(m.$schema ?? "absent")}.`);

  const problems: Said[] = [];
  const bad = (field: string) => problems.push(t(`plugin.json: ${field} is not valid.`, `plugin.json : ${field} n'est pas valide.`));
  if (typeof m.name !== "string" || !PLUGIN_NAME.test(m.name)) bad("name");
  const texts: readonly string[] = spec === "1.0.0" ? TEXTS : [...TEXTS, ...TEXTS_11];
  for (const k of texts) if (m[k] !== undefined && typeof m[k] !== "string") bad(k);
  if (m.author !== undefined && !(isObj(m.author) && Object.entries(m.author).every(([k, v]) => ["name", "email", "url"].includes(k) && typeof v === "string"))) bad("author");
  if (m.keywords !== undefined && !(Array.isArray(m.keywords) && m.keywords.every(k => typeof k === "string"))) bad("keywords");
  if (isObj(m.extensions) && !Object.values(m.extensions).every(isObj)) bad("extensions");
  if (problems.length) return { ok: false, problems };

  const left: PluginLeft[] = [];
  const leave = (what: PluginLeft["what"], name: string, why: PluginLeft["why"], en: string, fr: string) => left.push({ what, name: q(name), why, msg: t(en, fr) });
  const known = new Set(["$schema", "name", "author", "keywords", "extensions", ...texts]);
  for (const k of Object.keys(m)) if (!known.has(k)) leave("manifest", k, "invalid", `plugin.json has a field the format does not have: ${q(k)}.`, `plugin.json a un champ que le format n'a pas : ${q(k)}.`);
  if (m.extensions !== undefined && !isObj(m.extensions)) leave("manifest", "extensions", "invalid", "The extensions of plugin.json are not an object.", "Les extensions de plugin.json ne sont pas un objet.");
  const ext = isObj(m.extensions) ? m.extensions : {};

  // Skills: each folder right under skills/ that holds a SKILL.md, never deeper.
  const skills: PluginSkill[] = [];
  const dir = at.get("skills");
  if (dir && dir.kind !== "dir") leave("skill", "skills", "invalid", "skills is not a folder of the plugin: no skill is taken.", "skills n'est pas un dossier du plugin : aucun skill n'est repris.");
  for (const e of entries) {
    const slug = /^skills\/([^/]+)\/SKILL\.md$/.exec(e.path)?.[1];
    // A skill whose whole folder is a link out of the plugin shows as that link.
    const gone = e.kind === "outside" ? /^skills\/([^/]+)$/.exec(e.path)?.[1] : undefined;
    if (slug === undefined && gone === undefined) continue;
    const skip = (en: string, fr: string) => leave("skill", (slug ?? gone)!, "invalid", `The skill ${q(slug ?? gone)} is left out: ${en}.`, `Le skill ${q(slug ?? gone)} est écarté : ${fr}.`);
    if (slug === undefined || e.kind === "outside") { skip("it is outside the plugin", "il est hors du plugin"); continue; }
    if (e.kind !== "file" || e.text === undefined) { skip("its SKILL.md is not a readable file", "son SKILL.md n'est pas un fichier lisible"); continue; }
    const front = skillFront(e.text);
    if (!front) { skip("its SKILL.md has no front matter", "son SKILL.md n'a pas d'en-tête"); continue; }
    if (!front.name || !PLUGIN_SKILL.test(front.name)) { skip("its name is not valid", "son nom n'est pas valide"); continue; }
    if (front.name !== slug) { skip(`its name is ${q(front.name)}, not the name of its folder`, `son nom est ${q(front.name)}, et non celui de son dossier`); continue; }
    if (!front.description || front.description.length > MAX_SKILL_DESCRIPTION) { skip(`its description is missing or longer than ${MAX_SKILL_DESCRIPTION} characters`, `sa description manque ou dépasse ${MAX_SKILL_DESCRIPTION} caractères`); continue; }
    const under = entries.filter(x => x.path.startsWith(`skills/${slug}/`));
    const out = under.find(x => x.kind === "outside" || x.kind === "other");
    if (out) { skip(`one of its files is outside the plugin (${q(out.path)})`, `un de ses fichiers est hors du plugin (${q(out.path)})`); continue; }
    skills.push({ slug, description: front.description, path: `skills/${slug}`, programs: under.filter(x => x.kind === "file" && isProgram(x)).map(x => x.path.slice(`skills/${slug}/`.length)) });
  }

  // MCP servers: mcp.json at the root, of the same version as plugin.json.
  const servers: PluginServer[] = [];
  const mcp = at.get(PLUGIN_MCP_FILE);
  if (mcp) {
    const off = (en: string, fr: string) => leave("mcp", PLUGIN_MCP_FILE, "invalid", `No MCP server is taken: ${en}.`, `Aucun serveur MCP n'est repris : ${fr}.`);
    let j: unknown;
    try { j = mcp.kind === "file" && mcp.text !== undefined ? JSON.parse(mcp.text.replace(/^\ufeff/, "")) : undefined; } catch { /* said below */ }
    if (!isObj(j)) off("mcp.json is not a readable JSON object of the plugin", "mcp.json n'est pas un objet JSON lisible du plugin");
    else if (j.$schema !== pluginSchema(spec, "mcp")) off(`the $schema of mcp.json is not the one of version ${spec}, the version of plugin.json`, `le $schema de mcp.json n'est pas celui de la version ${spec}, celle de plugin.json`);
    else if (!isObj(j.mcpServers) || Object.keys(j).some(k => k !== "$schema" && k !== "mcpServers")) off("mcp.json holds $schema and mcpServers, nothing else", "mcp.json contient $schema et mcpServers, rien d'autre");
    else for (const [id, s] of Object.entries(j.mcpServers)) {
      const r = readServer(id, s, spec, at);
      if ("id" in r) servers.push(r);
      else leave("server", id, "invalid", `The MCP server ${q(id)} is left out: ${r.en}.`, `Le serveur MCP ${q(id)} est écarté : ${r.fr}.`);
    }
  }

  // What Alta does not use, said by name.
  if (at.has("hooks.json")) leave("hooks", "hooks.json", "ignored", "Its hooks are not run.", "Ses hooks ne sont pas lancés.");
  const roots = new Set(entries.map(e => e.path.split("/")[0]));
  const spaces = new Set([...Object.keys(ext), ...[...roots].filter(r => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(r) && at.get(r)?.kind === "dir")]);
  for (const ns of spaces) if (ns !== PLUGIN_NAMESPACE) leave("extension", ns, "ignored", `What it says to ${q(ns)} is for another program.`, `Ce qu'il dit à ${q(ns)} est pour un autre logiciel.`);
  for (const n of [...roots].sort()) if (NATIVE.test(n)) leave("other", n, "ignored", `${n} is not part of the open format: it is not used.`, `${n} ne fait pas partie du format ouvert : ce n'est pas utilisé.`);

  const has = (k: string) => (typeof m[k] === "string" && texts.includes(k) ? { [k]: m[k] as string } : {});
  const icon = at.get(PLUGIN_ICON);
  return {
    ok: true, left,
    plugin: {
      spec, name: m.name as string,
      ...(spec !== "1.0.0" && typeof m.displayName === "string" && m.displayName.trim() ? { title: m.displayName } : {}),
      ...has("version"), ...has("description"), ...has("homepage"), ...has("repository"), ...has("license"), ...has("privacyPolicyUrl"), ...has("termsOfServiceUrl"),
      ...(isObj(m.author) ? { author: m.author as Plugin["author"] } : {}),
      keywords: (m.keywords as string[] | undefined) ?? [],
      ...(icon?.kind === "file" ? { icon: PLUGIN_ICON } : {}),
      skills, servers,
      ...(isObj(ext[PLUGIN_NAMESPACE]) ? { alta: ext[PLUGIN_NAMESPACE] as Record<string, unknown> } : {}),
    },
  };
}
