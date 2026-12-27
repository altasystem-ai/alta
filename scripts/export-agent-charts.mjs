#!/usr/bin/env node
// Exports the Agent Charts standard (alta.chart and the formats around it) to a folder, as the public repository
// altasystem-ai/agent-charts holds it. While the format is 0.x the standard is changed here, in this repository; that
// repository is a copy made by this script.
//   - copies an explicit list of files, all under docs/standards/ or runtimes/conformance/ (both Apache-2.0, each with
//     the Apache-2.0 text as its LICENSE, see the root LICENSE): nothing else of this repository goes out;
//   - rewrites a relative link to a page that is not exported into a link to that page in altasystem-ai/alta;
//   - adds README.md, LICENSE (the full Apache-2.0 text) and NOTICE.
// Deterministic: the same sources give the same bytes (no date, no commit id, files written in a fixed order).
// Usage: node scripts/export-agent-charts.mjs <output folder>   (the folder must be absent, empty, or hold only .git)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SOURCE_REPO = "https://github.com/altasystem-ai/alta";

/** What is exported: [path in this repository, path in the export]. Every source is under an APACHE_FOLDERS folder. */
export const FILES = [
  ["docs/standards/alta-chart-0.2.md", "spec/alta-chart-0.2.md"],
  ["docs/standards/alta-chart-extensions-0.2.md", "spec/alta-chart-extensions-0.2.md"],
  ["docs/standards/alta-index-0.1.md", "spec/alta-index-0.1.md"],
  ["docs/standards/alta-attestation-0.1.md", "spec/alta-attestation-0.1.md"],
  ["docs/standards/alta-runtime-0.1.md", "spec/alta-runtime-0.1.md"],
  ["docs/standards/schemas/alta.chart.schema.json", "schemas/alta.chart.schema.json"],
  ["docs/standards/schemas/alta.catalog.schema.json", "schemas/alta.catalog.schema.json"],
  ["docs/standards/schemas/alta.license.schema.json", "schemas/alta.license.schema.json"],
  ["docs/standards/schemas/alta.index.schema.json", "schemas/alta.index.schema.json"],
  ["docs/standards/schemas/alta.repos.schema.json", "schemas/alta.repos.schema.json"],
  ["docs/standards/schemas/alta.runtime.schema.json", "schemas/alta.runtime.schema.json"],
  ["runtimes/conformance/expect.json", "conformance/expect.json"],
  ["runtimes/conformance/hello/chart.json", "conformance/hello/chart.json"],
  ["runtimes/conformance/hello/agents/hello/SOUL.md", "conformance/hello/agents/hello/SOUL.md"],
  ["runtimes/conformance/hello/agents/hello/AGENTS.md", "conformance/hello/agents/hello/AGENTS.md"],
  ["runtimes/conformance/clock/chart.json", "conformance/clock/chart.json"],
  ["runtimes/conformance/clock/agents/clock/SOUL.md", "conformance/clock/agents/clock/SOUL.md"],
  ["runtimes/conformance/clock/agents/clock/AGENTS.md", "conformance/clock/agents/clock/AGENTS.md"],
  ["runtimes/conformance/clock/automations/clock-daily.message.md", "conformance/clock/automations/clock-daily.message.md"],
  ["runtimes/conformance/drill/chart.json", "conformance/drill/chart.json"],
  ["runtimes/conformance/drill/agents/caller/SOUL.md", "conformance/drill/agents/caller/SOUL.md"],
  ["runtimes/conformance/drill/agents/caller/AGENTS.md", "conformance/drill/agents/caller/AGENTS.md"],
  ["runtimes/conformance/drill/agents/runner/SOUL.md", "conformance/drill/agents/runner/SOUL.md"],
  ["runtimes/conformance/drill/agents/runner/AGENTS.md", "conformance/drill/agents/runner/AGENTS.md"],
  ["runtimes/conformance/drill/automations/drill-daily.message.md", "conformance/drill/automations/drill-daily.message.md"],
];
export const LICENSE_SOURCE = "LICENSES/Apache-2.0.txt";
/** The folders an exported file may come from: each is Apache-2.0 and carries the Apache-2.0 text as its LICENSE. */
export const APACHE_FOLDERS = ["docs/standards/", "runtimes/conformance/"];

/** Rewrites the relative Markdown links of `text` (a file at `from` in this repository) for its place `to` in the export. */
export function rewriteLinks(text, from, to) {
  const exported = new Map(FILES.map(([src, dst]) => [src, dst]));
  return text.replace(/\]\(([^)\s]+)\)/g, (whole, target) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#") || target.startsWith("/")) return whole;
    const hash = target.indexOf("#");
    const path = hash < 0 ? target : target.slice(0, hash);
    const anchor = hash < 0 ? "" : target.slice(hash);
    const src = posix.normalize(posix.join(posix.dirname(from), path));
    const dst = exported.get(src);
    if (dst) return `](${posix.relative(posix.dirname(to), dst) || posix.basename(dst)}${anchor})`;
    return `](${SOURCE_REPO}/blob/main/${src}${anchor})`;
  });
}

export const README = `# Agent Charts: the open package format for AI agents

An **Agent Chart** is a folder that describes an agent, so that any compatible program can install it, run it on time
and keep it working. Its \`chart.json\` says who the agent is, when it works, what it needs, what to ask the person who
installs it, and how to tell that it still works. Its skills and its tools are
[Agent Plugins](https://agent-plugins.org).

A chart is **data**: nothing in it is run as code. What the core does not say goes in \`extensions\`, under the name of
who reads it.

## Status

**Alpha.** The format is \`alta.chart/0.x\`: it can still change before its 1.0. A change follows the versioning rules
of the project and is announced in the changelog of [Alta OS](${SOURCE_REPO}).

## What is in this repository

| Path | What it defines |
|---|---|
| [spec/alta-chart-0.2.md](spec/alta-chart-0.2.md) | \`alta.chart/0.2\`, the Agent Chart, in one page |
| [spec/alta-chart-extensions-0.2.md](spec/alta-chart-extensions-0.2.md) | what Alta OS adds to a chart in its \`extensions\`, and how it installs one; \`alta.catalog/0.2\` and \`alta.license/0.2\` |
| [spec/alta-index-0.1.md](spec/alta-index-0.1.md) | \`alta.index/0.1\`, a chart repository's index; \`alta.repos/0.1\`, the repositories a machine reads |
| [spec/alta-attestation-0.1.md](spec/alta-attestation-0.1.md) | \`alta.attestation/0.1\`, who signed which files of a chart, the index signature, the risk level |
| [spec/alta-runtime-0.1.md](spec/alta-runtime-0.1.md) | \`alta.runtime/0.1\`, the manifest of a runtime adapter: its verbs, capabilities, degradation |
| [schemas/](schemas/) | the JSON Schemas of these formats |
| [conformance/](conformance/) | the conformance charts of \`alta.runtime/0.1\` and the results a runtime must give on them |

The specifications name the code that implements them (\`core/charts/\`, \`core/runtimes/\`, ...): those paths are in
[Alta OS](${SOURCE_REPO}), the reference implementation. A link to a page that is not part of the standard points
there too.

### Runtime conformance

\`alta.runtime/0.1\` comes with three conformance charts (\`hello\`, \`clock\`, \`drill\`) and the results a runtime must
give on each: the capabilities it computes and the state that follows (ok, degraded or blocked). They are in
[conformance/](conformance/), with the expected results in [conformance/expect.json](conformance/expect.json), under
the same Apache-2.0 licence as the rest of this repository: copy them into an adapter's tests. They are run with
\`alta runtime test <id>\` against an adapter, with fakes, which needs [Alta OS](${SOURCE_REPO}) (its dispatcher); see
section 11 of [the runtime specification](spec/alta-runtime-0.1.md).

## Links

- Documentation: https://docs.altasystem.ai
- Registry of charts: https://registry.altasystem.ai
- Reference implementation: [Alta OS](${SOURCE_REPO}) (\`altasystem-ai/alta\`), with the validators, the SDK
  (\`@altasystem/sdk\`) and the CLI (\`alta lint\`, \`alta chart new\`).

## Where this comes from / Contributing

While the format is \`0.x\`, the standard is changed in [altasystem-ai/alta](${SOURCE_REPO}), next to the validators,
the SDK and the tests that keep it honest; a change to a format goes through an RFC there. This repository is a copy
exported by \`scripts/export-agent-charts.mjs\` (in altasystem-ai/alta). Please open issues and pull requests in
[altasystem-ai/alta](${SOURCE_REPO}): a change made here would be overwritten by the next export.

## License

Apache License 2.0: see [LICENSE](LICENSE) and [NOTICE](NOTICE). The names and logos are not covered by the licence.
`;

export const NOTICE = `Agent Charts
Copyright 2026 Cervantes Technology (Alta System)

This product includes material developed by Alta System, exported from ${SOURCE_REPO} (docs/standards/ and
runtimes/conformance/).
Redistributors keep this file (Apache License 2.0, section 4(d)).
`;

/** Every file of the export, [path, contents], in the order they are written. */
export function exportFiles() {
  const out = [];
  const apache = readFileSync(join(ROOT, LICENSE_SOURCE), "utf8");
  for (const [src, dst] of FILES) {
    const folder = APACHE_FOLDERS.find(f => src.startsWith(f));
    if (!folder) throw new Error(`${src} is not under ${APACHE_FOLDERS.join(" or ")} (Apache-2.0)`);
    if (readFileSync(join(ROOT, folder, "LICENSE"), "utf8") !== apache) throw new Error(`${folder}LICENSE is not the Apache-2.0 text`);
    const text = readFileSync(join(ROOT, src), "utf8");
    out.push([dst, src.endsWith(".md") ? rewriteLinks(text, src, dst) : text]);
  }
  out.push(["LICENSE", apache]);
  out.push(["NOTICE", NOTICE]);
  out.push(["README.md", README]);
  return out.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Writes the export to `outDir`, which must be absent, empty, or hold only .git. Returns the paths written. */
export function exportTo(outDir) {
  if (existsSync(outDir)) {
    const left = readdirSync(outDir).filter(n => n !== ".git");
    if (left.length) throw new Error(`${outDir} is not empty (${left.slice(0, 3).join(", ")}): export into an empty folder`);
  }
  const files = exportFiles();
  for (const [path, text] of files) {
    const file = join(outDir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return files.map(([p]) => p);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const out = process.argv[2];
  if (!out) { console.error("usage: node scripts/export-agent-charts.mjs <output folder>"); process.exit(2); }
  try {
    for (const p of exportTo(resolve(out))) console.log(p);
  } catch (e) { console.error(String(e.message ?? e)); process.exit(1); }
}
