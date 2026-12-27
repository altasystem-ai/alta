// `alta pull <id>[@<version>] [--repo <name>]` (docs/standards/alta-index-0.1.md §9): downloads a chart's archive
// from a repository added on this machine, checks its sha256, unpacks it in a temporary folder, recomputes the tree
// digest, lints it, then moves it to ~/.local/share/alta/charts/<repo>/<id>/. Any failure leaves nothing behind.
// Nothing is installed: `alta install <id>` does that through the machine's server, with the owner's yes.

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { checkPackFiles, sha256, treeDigest, unpack, type PackFile } from "../../../packages/sdk/src/index";
import { readChart } from "../../../packages/sdk/src/node";
import { CHART_ID } from "../../../core/charts/catalog";
import { installable, newestInstallable, tierOf, type IndexChart, type IndexVersion } from "../../../core/charts/index-format";
import { check, formatCheck } from "./check";
import { ARCHIVE_LIMIT, remoteGet } from "./net";
import { archive, cachedIndexes, machinePaths, reposProblem, type RepoIO } from "./repos";

let seq = 0;

export async function pull(spec: string | undefined, o: { repo?: string; json?: boolean }, io: RepoIO): Promise<number> {
  if (!spec) { io.err("usage: alta pull <id>[@<version>] [--repo <name>]"); return 2; }
  const [id, want] = spec.split("@", 2);
  if (!CHART_ID.test(id)) { io.err(`alta pull: ${id} is not a chart id`); return 2; }
  const unread = reposProblem();
  if (unread) { io.err(unread); return 1; }
  const found = cachedIndexes(o.repo).filter(c => c.index.charts?.[id]);
  if (!found.length) {
    io.err(`no chart ${id} in the cached indexes${o.repo ? ` of ${o.repo}` : ""}: alta repo update, then alta search ${id}`);
    return 1;
  }
  if (found.length > 1) { io.err(`${id} is in ${found.map(f => f.name).join(" and ")}: say which with --repo`); return 2; }
  const { name: repo, index } = found[0];
  const c: IndexChart = index.charts[id];
  let v: IndexVersion | undefined;
  if (want) {
    v = c.versions.find(x => x.version === want);
    if (!v) { io.err(`${repo} has no version ${want} of ${id} (it has ${c.versions.map(x => x.version).join(", ")})`); return 1; }
  } else v = newestInstallable(c) ?? c.versions[0];
  const can = installable(c, v);
  if (!can.ok) { io.err(`${id} ${v.version} is not installable: ${can.why}`); return 1; }
  if (!v.archive) { io.err(`${id} ${v.version} has no archive to download (its source is ${v.source.git} at ${v.source.commit}); downloading from git is not in this version`); return 1; }

  const paths = machinePaths();
  const staging = join(paths.pulled, `.pull-${process.pid}-${Date.now()}-${seq++}`);
  const fail = (msg: string) => { rmSync(staging, { recursive: true, force: true }); io.err(`${msg}\nnothing was kept`); return 1; };
  let got;
  try { got = await remoteGet(v.archive.url, { limit: ARCHIVE_LIMIT }); } catch (e) { return fail(`${id} ${v.version}: ${(e as Error).message}`); }
  if (got.status !== 200) return fail(`${id} ${v.version}: ${v.archive.url}: not found`);
  const sum = sha256(got.bytes);
  if (sum !== v.archive.sha256) return fail(`${id} ${v.version}: the archive's sha256 is ${sum}, the index says ${v.archive.sha256}: the archive is not the one the index lists`);
  let files: PackFile[];
  try { files = unpack(got.bytes); } catch (e) { return fail(`${id} ${v.version}: ${(e as Error).message}`); }
  const bad = checkPackFiles(files);
  if (bad.length) return fail(`${id} ${v.version}: the archive holds paths that are not plain and relative:\n  ${bad.slice(0, 10).join("\n  ")}`);
  const tree = treeDigest(files);
  if (tree !== v.digest) return fail(`${id} ${v.version}: the tree digest of the archive is ${tree}, the index says ${v.digest}: the files are not the ones the index lists`);
  const folder = join(staging, id);
  // The archive keeps no rights: a file that begins with `#!` is a script, written with the right to run.
  // `wx`: two names this disk takes for one (they differ by case only) are refused, not written over one another.
  try {
    for (const f of files) { mkdirSync(join(folder, f.path, ".."), { recursive: true }); writeFileSync(join(folder, f.path), f.bytes, { flag: "wx", mode: f.bytes[0] === 0x23 && f.bytes[1] === 0x21 ? 0o755 : 0o644 }); }
  } catch (e) { return fail(`${id} ${v.version}: the archive cannot be written on this disk: ${(e as Error).message}`); }
  let chart: { id?: string; version?: string; origin?: string };
  const read = readChart(folder);
  if (read) chart = read; else return fail(`${id} ${v.version}: the archive holds no chart.json`);
  if (chart.id !== id || chart.version !== v.version) return fail(`${id} ${v.version}: the archive holds ${chart.id} ${chart.version}, not what the index lists`);
  if (chart.origin === "alta" && tierOf(index, c) !== "official") return fail(`${id} ${v.version} says it is Alta's own chart (origin "alta"), and its publisher ${c.publisher} is not official`);
  const r = await check([folder], { cwd: io.cwd });
  if (!r.ok) return fail(`${id} ${v.version} does not pass alta lint:\n${formatCheck(r)}`);

  const dest = join(paths.pulled, repo, id);
  const before = archive(dest, `pulled-${repo}-${id}`);
  mkdirSync(join(paths.pulled, repo), { recursive: true, mode: 0o700 });
  renameSync(folder, dest);
  rmSync(staging, { recursive: true, force: true });
  const result = { schema: "alta.pull/1", repo, chart: id, version: v.version, folder: dest, sha256: sum, tree, ...(before ? { replaced: before } : {}) };
  io.out(o.json ? JSON.stringify(result, null, 2) : [
    `pulled ${id} ${v.version} from ${repo} into ${dest}`,
    `  archive sha256 and tree digest match the index; alta lint passes`,
    ...(before ? [`  the copy that was there went to ${before}`] : []),
    ...(can.note ? [`  note: ${can.note}`] : []),
    `next: alta install ${id} (through the machine's server, with your yes)`,
  ].join("\n"));
  return 0;
}
