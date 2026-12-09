// The tools of the author MCP server: everything an author needs to create and validate content through the SDK
// (packages/sdk) and the check of the `alta` command (tools/cli), inside one root. It serves two spaces, each tool
// tagged with its own (`space`, and the reference of the docs follows it):
//
//   protocol (Alta OS)
//   schema, docs                    read only: the JSON Schema of a file, the guides, standards and examples
//   executors, checks               read only: what a step can run (arguments, card, undo, secret ways) and what it
//                                   can prove (every check type, its fields, who answers it)
//   step                            read only: checks steps on their own (inputs, run, check, human, provenBy)
//   scaffold                        writes a valid chart skeleton under the root, then checks it
//   list, read, write               the root's files (write: .json, .md, .txt only; a JSON file must parse)
//   check                           validates any file the check recognises, every problem explained (field, rule, page)
//   pack                            dry run: checks, then gives the archive's sha256 and the tree digest; writes nothing
//
//   world (Alta World)
//   world_genres                    read only: the genres of game content, their files, guides and examples
//   world_scaffold                  writes a valid skeleton of a genre (quest pack, guide, universe…), then checks it
//
// No tool takes a command, an argv, a URL or an absolute path; none opens a connection; none writes outside the root.

import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  chartScaffold, CHART_SCAFFOLD_KINDS, ID_RE, SCHEMAS, SDK_VERSION, KINDS, pack as sdkPack,
  executorTable, CHECK_TYPES, HUMAN_INFO, INPUT_KINDS, stepProblems, ruleInfo, ruleUrl, DOCS_URL, SIGNIN_FLOWS, SIGNIN_TOOL_IDS,
  type ChartScaffoldKind, type ScaffoldFile, type Space, type Step,
} from "../../../../packages/sdk/src/index";
import { scaffold as worldScaffold, GENRES, GENRE_ALIASES, RESERVED_GENRES, CARRIES, WORLD_DOCS_URL, type Genre } from "../../../../packages/sdk/src/world/index";
import { readTree } from "../../../../packages/sdk/src/node";
import { check as cliCheck, formatCheck } from "../../../cli/src/check";
import { repoRoot } from "../../../cli/src/repo";
import { registerWorldLint } from "../../../cli/src/world/lint";

// The check knows World's files (quest packs, universe folders…) as `alta lint` does.
registerWorldLint();
import { AuthorError, makeJail, MAX_READ, MAX_WRITE, WRITABLE, type Jail } from "./jail";

/** The MCP server speaks with the version of `alta` (one number for both). */
export const AUTHOR_VERSION = SDK_VERSION;

export interface ToolOutput { structured: unknown; text?: string; isError?: boolean }
export interface AuthorTool {
  name: string; title: string; description: string;
  /** The docs space that describes it: the protocol's (Alta OS) or World's. */
  space: Space;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean; openWorldHint: false };
  handler: (args: any) => Promise<ToolOutput> | ToolOutput;
}

/** What each World genre is, the files `world_scaffold` makes, and where to learn it. */
export const GENRE_INFO: Readonly<Record<Genre, { title: string; kind: string; files: string; guide: string; standard: string; example: string }>> = {
  "content-chart": { title: "content chart: a chart of kind content whose alta.world extension carries quests or a universe (carry quests|universe)", kind: "chart", files: "chart.json, README.md", guide: "standards/alta-world-extension-0.1", standard: "standards/alta-world-extension-0.1", example: "examples/chart-content/" },
  "quest-pack": { title: "quest pack: quests added to a branch of the game (alta.quests/0.3: steps that do it, with inputs, run, check, human)", kind: "quests", files: "quests.json", guide: "site/guides/quests/do-it-step", standard: "standards/alta-game-0.3", example: "examples/quest-pack/" },
  onboarding: { title: "onboarding guide, or a variant for an axis (onboarding.<axis>.json)", kind: "onboarding", files: "onboarding.json (onboarding.<axis>.json with axis)", guide: "site/guides/onboarding/variant", standard: "standards/alta-onboarding-0.2", example: "examples/axes/" },
  cinematics: { title: "cinematics: trailers and scenes", kind: "cinematics", files: "cinematics.json", guide: "site/guides/cinematics/scene", standard: "standards/alta-cinematics-0.1", example: "examples/cinematics/" },
  universe: { title: "universe pack (data only, written as a folder)", kind: "universe", files: "universe.json, vocabulary.json, palette.json, art.json, onboarding.json, cinematics.json, copy/en.json, copy/fr.json", guide: "site/guides/universes/create", standard: "standards/alta-universe-0.1", example: "examples/universe/" },
  signin: { title: "sign-in: a quest whose step signs the player in to a tool (claude, codex, gh…) from their own browser, with its proof; one template per flow (link-code, device-code, email-link, secret, tool-browser)", kind: "quests", files: "quests.json", guide: "site/guides/quests/sign-in-step", standard: "standards/runs-routes-checks", example: "examples/signin/" },
  mission: { title: "mission: a quest whose step sends an agent away", kind: "quests", files: "mission.json", guide: "site/guides/missions/send-agent", standard: "standards/missions", example: "examples/mission/" },
};

const PATH = { type: "string", maxLength: 512, description: "Path relative to the root (\"/\" between folders). Absolute paths, \"..\", hidden names and symbolic links are refused." };
const ANN = (readOnly: boolean, idempotent = readOnly) => ({ readOnlyHint: readOnly, destructiveHint: false, idempotentHint: idempotent, openWorldHint: false as const });
const json = (v: unknown) => JSON.stringify(v, null, 2);

/** The pages an agent may read, by name: guides (docs/guides), standards (docs/standards), examples (examples/). */
export function docPages(repo: string | undefined): Map<string, string> {
  const pages = new Map<string, string>();
  if (!repo) return pages;
  const add = (prefix: string, dir: string, ext: string[]) => {
    const walk = (d: string, rel: string) => {
      if (!existsSync(d)) return;
      for (const name of readdirSync(d).sort()) {
        if (name.startsWith(".")) continue;
        const p = join(d, name), r = rel ? `${rel}/${name}` : name;
        const st = lstatSync(p);
        if (st.isSymbolicLink()) continue;
        if (st.isDirectory()) walk(p, r);
        else if (ext.some(e => name.endsWith(e)) && st.size <= MAX_READ) pages.set(`${prefix}/${ext.length === 1 && ext[0] === ".md" ? r.slice(0, -3) : r}`, p);
      }
    };
    walk(dir, "");
  };
  add("guides", join(repo, "docs", "guides"), [".md"]);
  for (const name of readdirSync(join(repo, "docs", "standards")).sort()) {
    if (name.endsWith(".md") && name !== "GAPS.md") pages.set(`standards/${name.slice(0, -3)}`, join(repo, "docs", "standards", name));
  }
  add("examples", join(repo, "examples"), [".json", ".md"]);
  // The published docs (English): guides, concepts, reference, recipes, of the Alta OS docs (docs-site) and of the
  // World docs (docs-world, the quest and world guides), under one name space; a name both have is the Alta OS docs'
  // page. The generated core API and specifications stay out.
  const walkSite = (d: string, rel: string, skip: string[]) => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d).sort()) {
      if (name.startsWith(".") || name.startsWith("_") || ["fr", "public", "scripts", "node_modules", ...skip].includes(name)) continue;
      const p = join(d, name), r = rel ? `${rel}/${name}` : name;
      const st = lstatSync(p);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) walkSite(p, r, skip);
      else if (name.endsWith(".md") && !["README.md", "GLOSSARY.md"].includes(name) && st.size <= MAX_READ) {
        const key = `site/${r.slice(0, -3).replace(/(^|\/)index$/, "$1").replace(/\/$/, "") || "home"}`;
        if (!pages.has(key)) pages.set(key, p);
      }
    }
  };
  walkSite(join(repo, "docs-site"), "", ["advanced"]);
  walkSite(join(repo, "docs-world"), "", ["specs"]);
  return pages;
}

export interface AuthorOptions { root: string; repo?: string }

/** The author profile's tools, bound to one root. */
export function authorTools(opts: AuthorOptions): { jail: Jail; tools: AuthorTool[]; instructions: string } {
  const jail = makeJail(opts.root);
  const repo = opts.repo ?? repoRoot();
  const pages = docPages(repo);

  const runCheck = async (rel: string, strict = false) => {
    const abs = jail.resolve(rel, "path");
    if (!existsSync(abs)) throw new AuthorError(`not found: ${rel}`);
    jail.assertNoLinks(abs);
    return cliCheck([abs], { cwd: jail.root, strict });
  };

  // Writes a skeleton's files into a folder of the root, then checks it.
  const writeFiles = async (files: ScaffoldFile[], folder: string, overwrite: boolean | undefined, what: { id: string; genre?: string; kind?: string }): Promise<ToolOutput> => {
    const base = jail.resolve(folder, "dir");
    const at = (p: string) => (jail.show(base) === "." ? p : `${jail.show(base)}/${p}`);
    const taken = files.filter(f => existsSync(join(base, f.path)));
    if (taken.length && !overwrite) throw new AuthorError(`not overwriting ${taken.map(f => at(f.path)).join(", ")} (pass overwrite: true, or another dir)`);
    const written = files.map(f => jail.write(at(f.path), f.content, !!overwrite));
    const report = await runCheck(jail.show(base));
    return {
      structured: { ...what, dir: jail.show(base), files: written.map(w => w.path), check: report },
      text: `created ${written.map(w => w.path).join(", ")} (${what.genre ?? `chart, kind ${what.kind}`}, id ${what.id})\n${formatCheck(report)}\nnext: read the files, change the texts (write with overwrite: true), then check ${jail.show(base)}`,
    };
  };

  const tools: AuthorTool[] = [
    {
      name: "schema", title: "JSON Schema of a content file", space: "protocol",
      description: "Returns the JSON Schema (draft 2020-12) of a content file, by name (alta.chart, alta.catalog, alta.license, alta.index, alta.flow…, and the formats of an app, those of alta.world included). Without a name, lists them. The schema gives the shape; check gives the full rules.",
      inputSchema: { type: "object", properties: { name: { type: "string", enum: Object.keys(SCHEMAS) } }, additionalProperties: false },
      annotations: ANN(true),
      handler: ({ name }: { name?: string }) => {
        if (!name) return { structured: { schemas: Object.keys(SCHEMAS).map(n => ({ name: n, title: (SCHEMAS[n] as { title?: string }).title })) } };
        return { structured: { name, schema: SCHEMAS[name] } };
      },
    },
    {
      name: "docs", title: "Guides, standards and examples", space: "protocol",
      description: "Reads a page of the documentation, read only: a guide, a standard (standards/alta-chart-0.1, …) or an example file (examples/chart-agent/chart.json, …). Without a name, lists the pages. Copy from the examples: they are valid.",
      inputSchema: { type: "object", properties: { name: { type: "string", maxLength: 200, ...(pages.size ? { enum: [...pages.keys()] } : {}) } }, additionalProperties: false },
      annotations: ANN(true),
      handler: ({ name }: { name?: string }) => {
        if (!pages.size) throw new AuthorError("no documentation: the server runs outside the Alta OS repository (set ALTA_ROOT)");
        if (!name) {
          const list = [...pages.keys()];
          return { structured: { pages: list }, text: `Pages (give one as name):\n${list.join("\n")}` };
        }
        const p = pages.get(name);
        if (!p) throw new AuthorError(`unknown page ${name}`);
        const text = readFileSync(p, "utf8");
        return { structured: { name, text }, text };
      },
    },
    {
      name: "executors", title: "What a step can run", space: "protocol",
      description: "The closed list of executors a step may name in run.do: what each does on the owner's machine, the arguments it takes from run.args (kind, closed list, bounds, required), whether it shows a plan card, how it is undone, how a secret reaches it, where it runs (systems, hosted) and the capability the owner must allow. Give id for one executor.",
      inputSchema: { type: "object", properties: { id: { type: "string", maxLength: 64, description: "One executor, e.g. agent.render-main." } }, additionalProperties: false },
      annotations: ANN(true),
      handler: ({ id }: { id?: string }) => {
        const rows = executorTable().map(e => ({
          id: e.id, does: e.does, args: e.params, card: e.card ?? "plan", undo: e.undo ?? null, writes: e.writes,
          secret: e.secret?.via ?? [], os: e.os, hosted: e.hosted, needs: e.needs ?? [], capability: e.cap,
        }));
        const list = id ? rows.filter(r => r.id === id) : rows;
        if (id && !list.length) throw new AuthorError(`unknown executor ${id}: call executors without id for the list`);
        const line = (r: typeof rows[number]) => `- ${r.id}: ${r.does} Args: ${r.args.length ? r.args.map(a => `${a.name} (${a.values ? a.values.join("|") : a.kind}${a.required ? "" : ", optional"})`).join(", ") : "none"}. Card: ${r.card}${r.secret.length ? `; secret via ${r.secret.join(", ")}` : ""}; ${r.os.join("/")}${r.hosted ? ", hosted too" : ""}.`;
        return { structured: { executors: list, docs: `${DOCS_URL}/reference/standards/executors` }, text: [
          "A step that does it: \"kind\": \"action\", \"inputs\" (a form), \"run\": { \"do\": <executor>, \"args\": { <name>: literal | { \"input\": id } | { \"answer\": \"answers.<key>\" } } }, and a read-only \"check\" that proves it.",
          ...list.map(line),
        ].join("\n") };
      },
    },
    {
      name: "checks", title: "What a step can prove", space: "protocol",
      description: "Every check type a step may declare in check: its fields, when it passes (read only), who answers it, the version that added it, and an example. Also the input kinds a step may ask for and the reasons a step stays with the owner (human). Give type for one check.",
      inputSchema: { type: "object", properties: { type: { type: "string", maxLength: 32, description: "One check type, e.g. permission." } }, additionalProperties: false },
      annotations: ANN(true),
      handler: ({ type }: { type?: string }) => {
        const list = (type ? CHECK_TYPES.filter(c => c.type === type) : CHECK_TYPES).filter(c => c.declarable || type);
        if (type && !list.length) throw new AuthorError(`unknown check type ${type}: call checks without type for the list`);
        return {
          structured: { checks: list, inputKinds: INPUT_KINDS, human: HUMAN_INFO, docs: `${DOCS_URL}/reference/standards/checks` },
          text: [
            ...list.map(c => `- ${c.type}${c.fields.length ? ` { ${c.fields.map(f => `${f.name}${f.required ? "" : "?"}`).join(", ")} }` : ""}: passes when ${c.passes} (${c.answeredBy}, since ${c.since}) e.g. ${JSON.stringify(c.example)}`),
            `Input kinds: ${INPUT_KINDS.join(", ")}. A secret input has no default, from, saves or pattern, and only feeds an argument of kind secret.`,
            `human (why only the owner can do a step; required on a manual step): ${Object.entries(HUMAN_INFO).map(([k, v]) => `${k} (${v.means})`).join("; ")}`,
          ].join("\n"),
        };
      },
    },
    {
      name: "step", title: "Check steps on their own", space: "protocol",
      description: "Checks one step, or a list of steps, with the rules of a step (inputs, run.args references, executor arguments, secrets, human, provenBy, check fields) without a file. Each problem has its rule, the validator's words (detail), a hint read from the step (the inputs it has, the arguments its executor takes) and the fix. Use it while you write a step, then write the file and check it.",
      inputSchema: {
        type: "object",
        properties: { steps: { type: "array", minItems: 1, maxItems: 40, items: { type: "object" }, description: "The steps, as they go in a list of steps (provenBy may name one of them)." } },
        required: ["steps"], additionalProperties: false,
      },
      annotations: ANN(true),
      handler: ({ steps }: { steps: Step[] }) => {
        const problems = stepProblems(steps).map(p => ({ ...p, field: p.field, summary: ruleInfo(p.rule)?.summary, fix: ruleInfo(p.rule)?.fix, docs: ruleUrl(p.rule) }));
        const text = problems.length
          ? problems.map(p => [`error: ${p.field}: ${p.context?.detail ?? p.message} [${p.rule}]`, p.context?.hint ? `  hint: ${p.context.hint}` : "", p.fix ? `  fix: ${p.fix}` : ""].filter(Boolean).join("\n")).join("\n")
          : `ok: ${steps.length} step${steps.length === 1 ? "" : "s"}, no problem`;
        return { structured: { ok: !problems.length, problems }, text, isError: problems.length > 0 };
      },
    },
    {
      name: "scaffold", title: "New chart from a skeleton", space: "protocol",
      description: `Writes the skeleton of a chart (alta.chart/0.1: what it asks, its parts, its proofs, its repairs) into a folder of the root (default: a folder named after the id), valid as written, then checks it. kind: ${CHART_SCAFFOLD_KINDS.join(", ")}. Edit the texts afterwards (read, write) and check again. The content of the app alta.world is world_scaffold.`,
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string", pattern: ID_RE.source, description: "Lower-case id of the chart: letters, digits, dashes; 2 to 32 characters." },
          kind: { type: "string", enum: [...CHART_SCAFFOLD_KINDS], description: "The chart's kind (default agent)." },
          dir: { ...PATH, description: "Folder of the root to write in (default: the id). " + PATH.description },
          overwrite: { type: "boolean", description: "Replace files that are already there (default false)." },
        },
        required: ["id"], additionalProperties: false,
      },
      annotations: ANN(false),
      handler: async ({ id, kind = "agent", dir, overwrite }: { id: string; kind?: string; dir?: string; overwrite?: boolean }) => {
        let files: ScaffoldFile[];
        try { files = chartScaffold(id, kind as ChartScaffoldKind); } catch (e) { throw new AuthorError((e as Error).message); }
        return writeFiles(files, dir ?? id, overwrite, { kind, id });
      },
    },
    {
      name: "list", title: "Files of the root", space: "protocol",
      description: "Lists the files and folders under a folder of the root (default the root), without hidden names; symbolic links are shown, not followed.",
      inputSchema: { type: "object", properties: { dir: PATH, depth: { type: "integer", minimum: 1, maximum: 8, description: "How deep to go (default 4)." } }, additionalProperties: false },
      annotations: ANN(true),
      handler: ({ dir = ".", depth = 4 }: { dir?: string; depth?: number }) => {
        const abs = jail.resolve(dir, "dir");
        if (!existsSync(abs)) throw new AuthorError(`not found: ${dir}`);
        const entries: { path: string; type: "file" | "dir" | "link"; bytes?: number }[] = [];
        let truncated = false;
        const walk = (d: string, level: number) => {
          for (const name of readdirSync(d).sort()) {
            if (name.startsWith(".") || name === "node_modules") continue;
            if (entries.length >= 1000) { truncated = true; return; }
            const p = join(d, name), st = lstatSync(p);
            if (st.isSymbolicLink()) entries.push({ path: jail.show(p), type: "link" });
            else if (st.isDirectory()) { entries.push({ path: jail.show(p), type: "dir" }); if (level < depth) walk(p, level + 1); }
            else if (st.isFile()) entries.push({ path: jail.show(p), type: "file", bytes: st.size });
          }
        };
        if (lstatSync(abs).isDirectory()) walk(abs, 1); else throw new AuthorError(`not a folder: ${dir}`);
        return { structured: { dir: jail.show(abs), entries, truncated }, text: entries.length ? entries.map(e => `${e.type === "dir" ? "d" : e.type === "link" ? "l" : "f"} ${e.path}${e.type === "dir" ? "/" : ""}`).join("\n") + (truncated ? "\n…" : "") : "(empty)" };
      },
    },
    {
      name: "read", title: "Read a file of the root", space: "protocol",
      description: `Reads a text file of the root (at most ${MAX_READ} bytes). Hidden names, key files and symbolic links are refused.`,
      inputSchema: { type: "object", properties: { path: PATH }, required: ["path"], additionalProperties: false },
      annotations: ANN(true),
      handler: ({ path }: { path: string }) => {
        const r = jail.read(path);
        return { structured: r, text: r.text };
      },
    },
    {
      name: "write", title: "Write a file of the root", space: "protocol",
      description: `Writes a ${WRITABLE.join(", ")} file inside the root (at most ${MAX_WRITE} bytes), creating its folders. A .json file must parse, and its folder is checked right after (the report is in the result). An existing file is replaced only with overwrite: true.`,
      inputSchema: {
        type: "object",
        properties: { path: PATH, content: { type: "string", maxLength: MAX_WRITE, description: "The whole text of the file." }, overwrite: { type: "boolean", description: "Replace the file if it exists (default false)." } },
        required: ["path", "content"], additionalProperties: false,
      },
      annotations: ANN(false, true),
      handler: async ({ path, content, overwrite }: { path: string; content: string; overwrite?: boolean }) => {
        let doc: unknown;
        if (path.toLowerCase().endsWith(".json")) {
          try { doc = JSON.parse(content); } catch (e) { throw new AuthorError(`not written: the content is not valid JSON (${(e as Error).message})`); }
        }
        const w = jail.write(path, content, !!overwrite);
        if (doc === undefined) return { structured: w, text: `${w.created ? "created" : "replaced"} ${w.path} (${w.bytes} bytes)` };
        // A JSON file is checked with its folder: a guide needs its sibling scenes, a universe folder its other files.
        const folder = w.path.includes("/") ? w.path.slice(0, w.path.lastIndexOf("/")) : ".";
        const report = await runCheck(folder);
        const own = report.files.find(f => f.path === w.path || f.path === folder);
        return {
          structured: { ...w, check: report },
          text: `${w.created ? "created" : "replaced"} ${w.path} (${w.bytes} bytes)\n${formatCheck(report)}`,
          isError: own ? !own.ok : false,
        };
      },
    },
    {
      name: "check", title: "Validate content", space: "protocol",
      description: "Validates content files (a .json with a \"schema\", or a folder an app recognises) under a path of the root, as alta lint does. Every problem names the file, the field, the rule and the page of the standard that states it; fix them and check again until ok is true. Warnings do not fail unless strict.",
      inputSchema: { type: "object", properties: { path: { ...PATH, description: "File or folder to check (default the root). " + PATH.description }, strict: { type: "boolean", description: "Warnings fail too." } }, additionalProperties: false },
      annotations: ANN(true),
      handler: async ({ path = ".", strict }: { path?: string; strict?: boolean }) => {
        const report = await runCheck(path, !!strict);
        const text = formatCheck(report) + (report.ok ? "" : "\nfix each problem at its field (the guide page says the rule), then check again");
        return { structured: report, text, isError: !report.ok };
      },
    },
    {
      name: "pack", title: "Pack (dry run)", space: "protocol",
      description: "Dry run of `alta package`: checks a folder of the root, then computes its deterministic archive in memory and returns the archive's sha256, the tree digest (alta.tree/1, what an item's source.sha256 carries) and the files. Writes nothing, sends nothing.",
      inputSchema: { type: "object", properties: { dir: { ...PATH, description: "Folder to pack. " + PATH.description } }, required: ["dir"], additionalProperties: false },
      annotations: ANN(true),
      handler: async ({ dir }: { dir: string }) => {
        const report = await runCheck(dir);
        if (!report.ok || !report.files.length) {
          return { structured: { packed: false, check: report }, text: `${report.files.length ? formatCheck(report) : `no content file in ${dir}`}\nnot packed: fix the problems first`, isError: true };
        }
        const abs = jail.resolve(dir, "dir");
        if (!lstatSync(abs).isDirectory()) throw new AuthorError(`not a folder: ${dir}`);
        const p = sdkPack(readTree(abs));
        const structured = {
          packed: true, dryRun: true, dir: jail.show(abs), bytes: p.archive.length, sha256: p.sha256, tree: p.tree, files: p.files,
          source: { git: "https://<your repository>", commit: "<full commit of the push>", sha256: p.tree },
        };
        return { structured, text: `dry run: ${p.files.length} file${p.files.length === 1 ? "" : "s"}, ${p.archive.length} bytes, nothing written\n  archive sha256: ${p.sha256}\n  tree digest (source.sha256): ${p.tree}` };
      },
    },
    {
      name: "world_genres", title: "Genres of Alta World content", space: "world",
      description: "Lists the genres of Alta World content an author can make (quest pack, onboarding and its axis variants, cinematics, universe, mission, sign-in, content chart), the files each one is made of, the kind check reports, and the guide, standard and example to read. Start here for game content.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      annotations: ANN(true),
      handler: () => {
        const genres = GENRES.map(g => ({ genre: g, ...GENRE_INFO[g] }));
        const structured = {
          sdk: SDK_VERSION, genres,
          aliases: GENRE_ALIASES,
          reserved: RESERVED_GENRES,
          kinds: KINDS.filter(k => k.space === "world").map(k => ({ kind: k.kind, schemas: k.schemas, title: k.title, standard: k.guide })),
          docs: WORLD_DOCS_URL,
          idRule: String(ID_RE),
          next: "world_scaffold a genre, edit with read/write, then check; read a guide with docs",
        };
        return { structured, text: [
          `Alta World content genres (SDK ${SDK_VERSION}):`,
          ...genres.map(g => `- ${g.genre}: ${g.title}. Files: ${g.files}. Guide: docs ${g.guide}; standard: docs ${g.standard}; example: ${g.example}`),
          `Made another way: ${Object.entries(RESERVED_GENRES).map(([g, how]) => `${g} (${how})`).join("; ")}.`,
          `Ids: ${ID_RE}. Next: world_scaffold, then read/write, then check.`,
        ].join("\n") };
      },
    },
    {
      name: "world_scaffold", title: "New Alta World content from a skeleton", space: "world",
      description: "Writes the skeleton of an Alta World genre (see world_genres) into a folder of the root (default: a folder named after the id), valid as written, then checks it. For an onboarding variant of an axis, give axis: the file is onboarding.<axis>.json. Edit the texts afterwards (read, write) and check again.",
      inputSchema: {
        type: "object",
        properties: {
          genre: { type: "string", enum: [...GENRES], description: "What to make (see world_genres)." },
          id: { type: "string", pattern: ID_RE.source, description: "Lower-case id of the new content: letters, digits, dashes; 2 to 32 characters." },
          dir: { ...PATH, description: "Folder of the root to write in (default: the id). " + PATH.description },
          branch: { type: "string", pattern: "^[a-z][a-z0-9-]{0,31}$", description: "Branch a quest pack, mission or item joins (default core)." },
          axis: { type: "string", pattern: ID_RE.source, description: "Onboarding only: the axis of the variant (play, agent, fleet, open, store, cockpit, or your own)." },
          template: { type: "string", enum: [...SIGNIN_FLOWS], description: "signin only: the sign-in template (default link-code)." },
          tool: { type: "string", enum: [...SIGNIN_TOOL_IDS], description: "signin only: the tool (default: the template's own); it must offer the template." },
          carry: { type: "string", enum: [...CARRIES], description: "content-chart only: what its alta.world extension carries (default quests)." },
          overwrite: { type: "boolean", description: "Replace files that are already there (default false)." },
        },
        required: ["genre", "id"], additionalProperties: false,
      },
      annotations: ANN(false),
      handler: async ({ genre, id, dir, branch, axis, template, tool, carry, overwrite }: { genre: Genre; id: string; dir?: string; branch?: string; axis?: string; template?: string; tool?: string; carry?: string; overwrite?: boolean }) => {
        if (axis && genre !== "onboarding") throw new AuthorError("axis is for the onboarding genre only");
        if ((template || tool) && genre !== "signin") throw new AuthorError("template and tool are for the signin genre only");
        if (carry && genre !== "content-chart") throw new AuthorError("carry is for the content-chart genre only");
        let files: ScaffoldFile[];
        try { files = worldScaffold(genre, { id, branch, template, tool, carry }); } catch (e) { throw new AuthorError((e as Error).message); }
        if (axis) files = files.map(f => (f.path === "onboarding.json" ? { ...f, path: `onboarding.${axis}.json` } : f));
        return writeFiles(files, dir ?? id, overwrite, { genre, id });
      },
    },
  ];

  const instructions = [
    "Alta OS author tools: create and validate charts inside one root folder; the world_ tools do the same for Alta World content (quest packs, onboarding guides, cinematics, universe packs, missions).",
    "Workflow: docs (read the guide and an example) -> scaffold (a valid chart skeleton; world_genres then world_scaffold for game content) -> read / write (change the texts; every text is {\"en\": ..., \"fr\": ...}) -> check until ok -> pack (dry run).",
    "A step the machine can do is an action (inputs -> run with an executor of the closed list -> a read-only check that proves it); a manual step says why only the owner can do it (human), and may be proven by another step (provenBy). executors and checks list what exists; step checks steps on their own while you write them.",
    "Paths are relative to the root; nothing outside it can be read or written. No tool runs a command or uses the network.",
  ].join("\n");
  return { jail, tools, instructions };
}
