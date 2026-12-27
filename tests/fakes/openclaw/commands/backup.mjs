// Fake `openclaw backup create … --json --output <file>` and `backup restore <file> --target <dir> --json`, in the shape of
// OpenClaw 2026.12.10 (read on Linux): the archive is a JSON file { version, files: { path: text } } of its home, its
// workspaces left out; restore writes it under <dir>/<archivePath of its asset>.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

export default async ({ argv, env }) => {
  const home = join(env.ALTA_USER_HOME, ".openclaw"), root = `fake-openclaw-backup/payload/posix${home}`;
  if (argv[0] === "create") {
    const files = {}, archivePath = argv[argv.indexOf("--output") + 1];
    const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (!e.name.startsWith("workspace")) walk(p); } else if (!/-(wal|shm)$/.test(e.name)) files[relative(home, p)] = readFileSync(p, "utf8"); } };
    walk(home);
    writeFileSync(archivePath, JSON.stringify({ files }), { mode: 0o600 });
    return { stdout: JSON.stringify({ archivePath, verified: true, assets: [{ kind: "state", sourcePath: home, archivePath: root }] }) + "\n", stderr: "Backup progress: stage=plan phase=start\n" };
  }
  if (argv[0] === "restore") {
    const target = argv[argv.indexOf("--target") + 1];
    for (const [f, text] of Object.entries(JSON.parse(readFileSync(argv[1], "utf8")).files)) { const p = join(target, root, f); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); }
    return { stdout: JSON.stringify({ ok: true, targetPath: target }) + "\n" };
  }
  return { code: 2, stderr: "only `backup create` and `backup restore` are faked\n" };
};
