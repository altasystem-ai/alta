// Handwriting added to the owner's tablet (modules/remarkable-tools): the upload replaces the whole document, so
// nothing written on it meanwhile may be lost, and no line is written twice. A fake rmapi, a fake rm-append-lines.py,
// a temporary home, no network, no rmscene.
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const MODULE = join(import.meta.dirname, "..", "modules/remarkable-tools");
const program = (path: string, text: string) => { writeFileSync(path, text); chmodSync(path, 0o755); return path; };

function tablet(append: string, stat = `echo '{"ID": "doc-1", "ModifiedClient": "2026-01-01T00:00:00Z"}'`) {
  const home = mkdtempSync(join(tmpdir(), "alta-tablet-"));
  for (const d of ["bin", "kit"]) mkdirSync(join(home, d));
  copyFileSync(join(MODULE, "rm-write-queue.py"), join(home, "kit/rm-write-queue.py"));
  program(join(home, "kit/rm-append-lines.py"), `#!/bin/sh\necho run >> "${home}/runs"\n${append}\n`);
  const rmapi = (text: string) => program(join(home, "bin/rmapi"), `#!/bin/sh\n${text}\n`);
  rmapi(stat);
  const queue = (...args: string[]) => spawnSync("python3", ["-I", join(home, "kit/rm-write-queue.py"), ...args],
    { encoding: "utf8", env: { PATH: `${join(home, "bin")}:/usr/bin:/bin:/usr/local/bin`, HOME: home } }).stdout.trim();
  const runs = () => existsSync(join(home, "runs")) ? readFileSync(join(home, "runs"), "utf8").trim().split("\n").length : 0;
  queue("add", "/Notes/Day", "a line");
  return { home, queue, runs, rmapi };
}

it("a line written and verified leaves the queue", () => {
  const t = tablet("echo UPLOADING /Notes/Day; echo UPLOADED /Notes/Day; echo VERIFIED");
  expect(t.queue("apply")).toBe("APPLIED /Notes/Day: a line");
  expect(t.queue("apply")).toBe("EMPTY");
  expect(Object.keys(JSON.parse(readFileSync(join(t.home, ".local/share/rm-watch/agent-writes.json"), "utf8")))).toEqual(["doc-1"]);
});

it("a line uploaded and not verified is never written a second time", () => {
  const t = tablet("echo UPLOADING /Notes/Day; echo UPLOADED /Notes/Day; echo ABORT rmapi stat failed: no network; exit 2");
  expect(t.queue("apply")).toBe("FAILED /Notes/Day: uploaded, not verified, ABORT rmapi stat failed: no network");
  expect(t.queue("apply")).toBe("EMPTY");
  expect(t.runs()).toBe(1);
});

it("an upload that failed is tried again, three nights in all", () => {
  const t = tablet("echo UPLOADING /Notes/Day; echo ABORT rmapi put failed: no network; exit 2");
  for (let i = 0; i < 3; i++) expect(t.queue("apply")).toBe("FAILED /Notes/Day: ABORT rmapi put failed: no network");
  expect(t.queue("apply")).toBe("EMPTY");
});

it("a night without network loses no line", () => {
  const t = tablet("echo UPLOADING; echo UPLOADED; echo VERIFIED", "echo no network >&2; exit 1");
  expect(t.queue("apply")).toBe("FAILED /Notes/Day: document not found");
  t.rmapi(`echo '{"ID": "doc-1", "ModifiedClient": "2026-01-01T00:00:00Z"}'`);
  expect(t.queue("apply")).toBe("APPLIED /Notes/Day: a line");
});

// rm-append-lines.py itself, with rmscene and the drawing stood in for: what it downloads, compares and uploads.
const APPEND = `
import importlib.util, json, os, sys, zipfile
from unittest.mock import MagicMock
for m in ("packaging", "packaging.version", "rmscene", "rmscene.tagged_block_writer", "rmscene.scene_stream", "rmscene.crdt_sequence", "rmscene.tagged_block_common"):
    sys.modules[m] = MagicMock()
spec = importlib.util.spec_from_file_location("ra", sys.argv[1]); ra = importlib.util.module_from_spec(spec); spec.loader.exec_module(ra)
HEAD = b"reMarkable .lines file, version=6"
cloud = {"u.content": json.dumps({"cPages": {"pages": [{"id": "p1"}, {"id": "p2"}]}}).encode(), "u.metadata": b"1", "u/p1.rm": HEAD + b"one", "u/p2.rm": HEAD + b"two"}
downloads, puts, meanwhile = [0], [], {k: v.encode() for k, v in json.loads(sys.argv[2]).items()}
def fetch(doc, where):
    downloads[0] += 1
    if downloads[0] == 2: cloud.update(meanwhile)
    os.makedirs(where, exist_ok=True); p = os.path.join(where, "Day.rmdoc")
    with zipfile.ZipFile(p, "w") as z:
        for k, v in cloud.items(): z.writestr(k, v)
    return p
def rmapi(*a, **k):
    puts.append(a)
    with zipfile.ZipFile(a[2]) as z: cloud.update({n: z.read(n) for n in z.namelist()})
ra.fetch, ra.rmapi, ra.stat_id = fetch, rmapi, lambda doc: "u"
ra.build = lambda orig, *a: (orig + b"+line", 1, 100.0)
ra.verify, ra.render, ra.line_items = lambda *a: None, lambda *a: None, lambda d: {}
sys.argv = ["rm-append-lines.py", "/Notes/Day", "a line", "--apply"]
try: ra.main()
except SystemExit: pass
print("PUTS", len(puts))
`;
const appended = (meanwhile: Record<string, string>) => {
  const home = mkdtempSync(join(tmpdir(), "alta-tablet-"));
  const r = spawnSync("python3", ["-I", "-c", APPEND, join(MODULE, "rm-append-lines.py"), JSON.stringify(meanwhile)], { encoding: "utf8", env: { PATH: process.env.PATH!, HOME: home } });
  return r.stdout + r.stderr;
};

it("a page written on the tablet meanwhile, the one of the line or another, stops the upload", () => {
  expect(appended({ "u/p2.rm": "the owner's own words" })).toMatch(/ABORT document changed in the cloud since download; retry\nPUTS 0/);
  expect(appended({ "u/p1.rm": "the owner's own words" })).toMatch(/ABORT document changed in the cloud since download; retry\nPUTS 0/);
});

it("a document only opened meanwhile gets its line", () => {
  expect(appended({ "u.metadata": "2" })).toMatch(/VERIFIED [\s\S]*PUTS 1/);
});
