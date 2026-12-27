// The four @altasystem packages are ready to publish; the CLI and the SDK are published (release.yml): each manifest
// says where it comes from and what it ships, each README's example runs as written, versions move through Changesets.
// The tarballs themselves are checked by scripts/oss/pack-check.mjs (it builds and packs, so it is not run here).
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it, vi } from "vitest";

const ROOT = join(__dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const text = (p: string) => readFileSync(join(ROOT, p), "utf8");
const PACKAGES = { "packages/sdk": "@altasystem/sdk", "packages/ui-core": "@altasystem/ui-core", "packages/ui": "@altasystem/ui", "tools/cli": "@altasystem/cli" } as const;
/** Opened to npm (no `"private"`), published by release.yml (docs/oss/RELEASE-PROCESS.md). */
const PUBLISHED = new Set<string>(["@altasystem/cli", "@altasystem/sdk"]);
/** In the tests the examples run on the sources (vitest compiles them), so no build is needed and none is raced. */
const SOURCE: Record<string, string> = {
  "@altasystem/sdk": "packages/sdk/src/index.ts",
  "@altasystem/ui-core": "packages/ui-core/src/index.ts",
  "@altasystem/ui": "packages/ui/src/index.ts",
  "@altasystem/ui/register": "packages/ui/src/register.ts",
};
const releaseWorkflow = () => text(".github/workflows/release.yml");
const tmp = mkdtempSync(join(tmpdir(), "alta-readme-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

/** The first fenced block of a language in a README. */
function example(readme: string, lang: string): string {
  const m = new RegExp("```" + lang + "\\n([\\s\\S]*?)```").exec(readme.slice(readme.indexOf("## Example")));
  if (!m) throw new Error(`no ${lang} example`);
  return m[1];
}
/** Runs a README's js example on the sources and returns what it logged. */
async function replay(dir: string): Promise<string[]> {
  let code = example(text(`${dir}/README.md`), "js");
  code = code.replace(/(from |import )"(@altasystem\/[^"]+)"/g, (_, kw, spec) => {
    if (!SOURCE[spec]) throw new Error(`no source for ${spec}`);
    return `${kw}${JSON.stringify(pathToFileURL(join(ROOT, SOURCE[spec])).href)}`;
  });
  const file = join(tmp, `${dir.replace(/\W/g, "-")}.mjs`);
  writeFileSync(file, code);
  const lines: string[] = [];
  const spy = vi.spyOn(console, "log").mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(" ")); });
  try { await import(/* @vite-ignore */ pathToFileURL(file).href); } finally { spy.mockRestore(); }
  return lines;
}

describe("the package manifests", () => {
  for (const [dir, name] of Object.entries(PACKAGES)) it(name, () => {
    const pkg = json(`${dir}/package.json`);
    expect(pkg.name).toBe(name);
    if (PUBLISHED.has(name)) expect(pkg.private).toBeUndefined();
    else expect(pkg.private).toBe(true); // ready to publish, not published
    expect(pkg.license).toBe("Apache-2.0");
    expect(text(`${dir}/LICENSE`)).toBe(text("LICENSES/Apache-2.0.txt"));
    expect(pkg.version).toMatch(/^0\.\d+\.\d+$/);
    expect(pkg.type).toBe("module");
    expect(pkg.repository).toEqual({ type: "git", url: "git+https://github.com/altasystem-ai/alta.git", directory: dir });
    expect(pkg.bugs?.url).toBe("https://github.com/altasystem-ai/alta/issues");
    expect(pkg.homepage).toMatch(/^https:\/\//);
    expect(pkg.keywords?.length).toBeGreaterThan(2);
    expect(pkg.engines?.node).toBe(">=20");
    expect(pkg.publishConfig).toEqual({ access: "public", provenance: true });
    expect(pkg.dependencies ?? {}).toEqual({});
    for (const f of ["README.md", "LICENSE", "CHANGELOG.md"]) expect(pkg.files, f).toContain(f);
    expect(pkg.files.some((f: string) => f === "src" || f.startsWith("src/"))).toBe(false);
    expect(text(`${dir}/LICENSE`)).toBe(text("LICENSES/Apache-2.0.txt"));
    expect(text(`${dir}/CHANGELOG.md`).startsWith(`# ${name}\n`)).toBe(true);
    expect(pkg.scripts?.prepack).toBeTruthy();
    for (const s of Object.keys(pkg.scripts ?? {})) expect(s).not.toMatch(/publish|release/);
    // Conditional exports name their types first.
    for (const v of Object.values(pkg.exports ?? {})) if (v && typeof v === "object") expect(Object.keys(v)[0]).toBe("types");
    const readme = text(`${dir}/README.md`);
    expect(readme.startsWith(`# ${name}\n`)).toBe(true);
    expect(readme).toMatch(/## Install[\s\S]*## Example[\s\S]*## Links/);
    expect(readme).not.toMatch(/PLAN-V\d|\blot [A-Z]\d|\bWP-\d/);
  });
  it("the CLI ships its bundle and its bin, not its sources", () => {
    const pkg = json("tools/cli/package.json");
    expect(pkg.bin).toEqual({ alta: "bin/alta.mjs" }); // without "./": npm 11 drops such a bin entry at publish
    expect(pkg.files).toEqual(["bin", "dist/alta.js", "README.md", "LICENSE", "CHANGELOG.md"]);
  });
});

describe("the README examples run as written", () => {
  it("@altasystem/sdk", async () => {
    const out = await replay("packages/sdk");
    expect(out[0]).toBe("true");
    expect(out[1]).toMatch(/^false \S+/);
    expect(out[2]).toBeTruthy();
  });
  it("@altasystem/ui-core", async () => {
    const out = await replay("packages/ui-core");
    expect(out).toEqual(["the rail is now wide", "720", "Drifted drifted", "Wide / Large"]);
  });
  it("@altasystem/ui (with a stand-in for the browser)", async () => {
    const defined = new Map<string, unknown>();
    const added: string[] = [];
    vi.stubGlobal("HTMLElement", class {});
    vi.stubGlobal("customElements", { define: (n: string, c: unknown) => defined.set(n, c), get: (n: string) => defined.get(n) });
    vi.stubGlobal("document", { dispatchEvent: () => true, body: { insertAdjacentHTML: (_: string, html: string) => added.push(html) } });
    try {
      const out = await replay("packages/ui");
      expect(out).toEqual(["true"]);
      expect(added.join("")).toContain("<alta-plan-card");
      expect(defined.has("alta-provider")).toBe(true);
    } finally { vi.unstubAllGlobals(); }
  });
  it("@altasystem/cli, in an empty folder", () => {
    const dir = mkdtempSync(join(tmp, "cli-"));
    const lines = example(text("tools/cli/README.md"), "sh").trim().split("\n");
    expect(lines.length).toBeGreaterThan(2);
    for (const line of lines) {
      const args = line.replace(/^npx alta /, "").split(" ");
      expect(line.startsWith("npx alta "), line).toBe(true);
      const r = spawnSync(process.execPath, [join(ROOT, "tools/cli/bin/alta.mjs"), ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, HOME: dir } });
      expect(r.status, `${line}\n${r.stdout}${r.stderr}`).toBe(0);
    }
  }, 60000);
});

describe("versioning and publishing", () => {
  it("the root links the packages as workspaces and versions them with Changesets, with no publish script", () => {
    const root = json("package.json");
    expect(root.private).toBe(true);
    // desktop/: Alta OS's page, a private workspace for its own dependencies (React), never published.
    expect(root.workspaces).toEqual(["packages/*", "tools/cli", "desktop"]);
    expect(json("desktop/package.json").private).toBe(true);
    expect(Object.keys(root.devDependencies)).toContain("@changesets/cli");
    expect(root.scripts.changeset).toBe("changeset");
    for (const s of Object.keys(root.scripts)) expect(s).not.toMatch(/^(release|publish)/);
    for (const v of Object.values(root.scripts) as string[]) expect(v).not.toMatch(/\b(npm|changeset) publish\b/);
  });
  it("the SDK and the CLI share a version, and so do the two UI packages", async () => {
    // .changeset/config.json comes with the contribution flow; once it is there, it must keep the two pairs together.
    if (existsSync(join(ROOT, ".changeset", "config.json"))) {
      const cfg = json(".changeset/config.json");
      for (const pair of [["@altasystem/sdk", "@altasystem/cli"], ["@altasystem/ui-core", "@altasystem/ui"]]) expect(cfg.fixed).toContainEqual(pair);
    }
    expect(json("packages/sdk/package.json").version).toBe(json("tools/cli/package.json").version);
    expect(json("packages/ui-core/package.json").version).toBe(json("packages/ui/package.json").version);
    const { SDK_VERSION } = await import("../packages/sdk/src/index");
    const { VERSION } = await import("../packages/ui-core/src/index");
    expect(SDK_VERSION).toBe(json("packages/sdk/package.json").version);
    expect(VERSION).toBe(json("packages/ui-core/package.json").version);
  });
  it("the \"Version packages\" pull request carries the new versions into SDK_VERSION and VERSION", async () => {
    // @ts-ignore: a plain .mjs script
    const { syncConstants, CONSTANTS, BADGES, PINS } = await import("../scripts/oss/version-packages.mjs");
    const root = mkdtempSync(join(tmp, "version-"));
    for (const [i, c] of (CONSTANTS as { pkg: string; file: string; name: string }[]).entries()) {
      for (const f of [c.pkg, c.file]) spawnSync("mkdir", ["-p", join(root, f, "..")]);
      writeFileSync(join(root, c.pkg), JSON.stringify({ version: `0.9.${i}` }));
      writeFileSync(join(root, c.file), `// head\nexport const ${c.name} = "0.1.0";\n`);
    }
    spawnSync("mkdir", ["-p", join(root, "tools/cli"), join(root, "docs-site/fr")]);
    writeFileSync(join(root, "tools/cli/package.json"), JSON.stringify({ version: "1.2.3" }));
    for (const f of BADGES as string[]) writeFileSync(join(root, f), `<p><b>CLI</b> alta 0.4 · words</p>\n`);
    spawnSync("mkdir", ["-p", join(root, "registry/.github/workflows")]);
    for (const f of PINS as string[]) {
      expect(readFileSync(join(ROOT, f), "utf8"), "the registry's template checks charts with the CLI of this version").toContain(`ALTA_CLI_VERSION: "${json("tools/cli/package.json").version}"`);
      writeFileSync(join(root, f), `env:\n  ALTA_CLI_VERSION: "0.3.0"\n`);
    }
    expect(syncConstants(root)).toEqual([...CONSTANTS.map((c: { file: string }) => c.file), ...PINS, ...BADGES]);
    expect(readFileSync(join(root, PINS[0]), "utf8")).toContain('ALTA_CLI_VERSION: "1.2.3"');
    expect(readFileSync(join(root, "packages/sdk/src/index.ts"), "utf8")).toContain('export const SDK_VERSION = "0.9.0";');
    expect(readFileSync(join(root, "docs-site/fr/index.md"), "utf8")).toBe("<p><b>CLI</b> alta 1.2 · words</p>\n");
    expect(syncConstants(root)).toEqual([]);
    expect(releaseWorkflow()).toMatch(/version-script: node scripts\/oss\/version-packages\.mjs/);
  });
  it("the pack check flags secret-shaped values and home paths, not the words that talk about them", async () => {
    // @ts-ignore: a plain .mjs script
    const { secretShaped, targetsOf } = await import("../scripts/oss/pack-check.mjs");
    const { looksSecret } = await import("../core/runs/inputs");
    expect(secretShaped(`const k = "sk-ant-api03-abcdefghijklmnop";`, looksSecret)).toHaveLength(1);
    expect(secretShaped("-----BEGIN RSA PRIVATE KEY-----\nabc", looksSecret)).toHaveLength(1);
    expect(secretShaped(`say("a password is never in args"); const apiKey = input.value;`, looksSecret)).toEqual([]);
    expect(targetsOf(json("packages/sdk/package.json"))).toEqual(expect.arrayContaining(["dist/index.js", "dist/node.js", "dist/schemas/*", "package.json"]));
  });
});

describe("the lock files", () => {
  it("agree with the manifests, so a clone's `npm ci` leaves them as they are", () => {
    const lock = json("package-lock.json");
    const root = json("package.json");
    expect(lock.packages[""].bin).toEqual(root.bin);
    expect(lock.packages[""].engines).toEqual(root.engines);
    for (const dir of [...Object.keys(PACKAGES), "desktop"]) {
      if (!existsSync(join(ROOT, dir, "package.json"))) continue;
      expect(lock.packages[dir]?.version, dir).toBe(json(`${dir}/package.json`).version);
      expect(lock.packages[dir]?.peerDependencies, dir).toEqual(json(`${dir}/package.json`).peerDependencies);
    }
    const runner = json("runners/inngest/package-lock.json");
    expect(runner.packages[""].engines).toEqual(json("runners/inngest/package.json").engines);
    expect(text("scripts/oss/version-packages.mjs")).toContain('"--package-lock-only"');
  });
});
