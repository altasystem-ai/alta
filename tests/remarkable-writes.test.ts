// Handwriting added to the owner's tablet (modules/remarkable-tools): the upload replaces the whole document, so
// nothing written on it meanwhile may be lost, and no line is written twice. And what is read of it is told as it is:
// which document changed, which printed page the ink is on. A fake rmapi, a fake rm-append-lines.py,
// a temporary home, no network, no rmscene.
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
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

it("a night when the owner was writing is not one of the three tries", () => {
  const t = tablet("exit 2", `echo "{\\"ID\\": \\"doc-1\\", \\"ModifiedClient\\": \\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\\"}"`);
  for (let i = 0; i < 3; i++) expect(t.queue("apply")).toMatch(/^DEFERRED /);
  t.rmapi("exit 1");
  expect(t.queue("apply")).toMatch(/^FAILED /);
  expect(t.queue("list")).toContain("a line");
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

// rm-new-notebook.py: what is on the page it is about to rewrite, with the blocks of rmscene stood in for.
const AGENT_ONLY = `
import importlib.util, sys
from types import SimpleNamespace as N
from unittest.mock import MagicMock
for m in ("packaging", "packaging.version", "rmscene", "rmscene.tagged_block_writer", "rmscene.scene_stream", "rmscene.crdt_sequence", "rmscene.tagged_block_common"):
    sys.modules[m] = MagicMock()
class Line(N): pass
class Text(N): pass
class Glyph(N): pass
st = sys.modules["rmscene.scene_stream"]; st.SceneLineItemBlock, st.RootTextBlock, st.SceneGlyphItemBlock = Line, Text, Glyph
spec = importlib.util.spec_from_file_location("nb", sys.argv[1]); nb = importlib.util.module_from_spec(spec); spec.loader.exec_module(nb)
pen = nb.si.Pen.FINELINER_2
line = lambda pressure: Line(item=N(item_id=pressure, value=N(tool=pen, points=[N(pressure=pressure, speed=3)])))
text = lambda *t: Text(value=N(items=dict(enumerate(t))))
for blocks in ([line(130)], [line(130), text("")], [line(130), line(90)], [line(130), text(3, "call the notary")], [line(130), Glyph(item=N(value="marked"))], [Glyph(item=N(value=None))]):
    nb.read_blocks = nb.ra.read_blocks = lambda _f, b=blocks: b
    print(nb.agent_only(b""))
`;

it("a page is rewritten only when the agent alone wrote on it: no pen, no typed text, no highlight of the owner", () => {
  const r = spawnSync("python3", ["-I", "-c", AGENT_ONLY, join(MODULE, "rm-new-notebook.py")], { encoding: "utf8", env: { PATH: process.env.PATH!, HOME: mkdtempSync(join(tmpdir(), "alta-tablet-")) } });
  expect((r.stdout + r.stderr).trim().split("\n")).toEqual(["True", "True", "False", "False", "False", "True"]);
});

// rm-pull-annotations.py, with pymupdf and rmc stood in for: a document is the list of what its pages show.
const PULL = `
import json, runpy, sys
from types import ModuleType, SimpleNamespace as N
class Page:
    rect = N(width=1, height=1)
    def __init__(self, shows): self.shows = shows
    def show_pdf_page(self, *a, **k): self.shows += "+ink"
    def get_pixmap(self, dpi): return self
    def save(self, path): open(path, "w").write(self.shows)
class Doc(list):
    def convert_to_pdf(self): return b""
    def new_page(self, **k): self.append(Page("blank")); return self[-1]
    def insert_pdf(self, base, from_page, to_page): self.extend(Page(p.shows) for p in base[from_page:to_page + 1])
    def save(self, path): open(path, "w").write(",".join(p.shows for p in self))
def fitz_open(name=None, data=None):
    if name and name.endswith(".pdf"): return Doc(Page(x) for x in json.load(open(name)))
    return Doc([Page("ink")] if name else [])
sys.modules["pymupdf"] = m = ModuleType("pymupdf"); m.open = fitz_open
sys.argv = sys.argv[1:]; runpy.run_path(sys.argv[0], run_name="__main__")
`;
type TabletPage = { id: string; redir?: { value: number }; deleted?: { value: number } };
function pulled(pages: TabletPage[], inked: string[], pdf?: string[]) {
  const home = mkdtempSync(join(tmpdir(), "alta-tablet-")), venv = join(home, ".local/share/rmc-venv/bin"), out = join(home, "out");
  for (const d of [venv, join(home, "bin"), join(home, "u")]) mkdirSync(d, { recursive: true });
  program(join(venv, "rmc"), "#!/bin/sh\n: > \"$4\"\n");
  writeFileSync(join(home, "u.content"), JSON.stringify({ cPages: { pages } }));
  if (pdf) writeFileSync(join(home, "u.pdf"), JSON.stringify(pdf));
  for (const p of inked) writeFileSync(join(home, "u", `${p}.rm`), "strokes");
  program(join(home, "bin/rmapi"), `#!/bin/sh\npython3 -I -c 'import sys, zipfile, pathlib; h = pathlib.Path(sys.argv[1]); z = zipfile.ZipFile("Day.rmdoc", "w"); [z.write(p, p.relative_to(h)) for p in [*h.glob("u.*"), *h.glob("u/*.rm")]]' "${home}"\n`);
  const r = spawnSync("python3", ["-I", "-c", PULL, join(MODULE, "rm-pull-annotations.py"), "/Briefs/Day", out], { encoding: "utf8", env: { PATH: `${join(home, "bin")}:${process.env.PATH}`, HOME: home } });
  const read = (f: string) => existsSync(join(out, f)) ? readFileSync(join(out, f), "utf8") : null;
  return { said: (r.stdout + r.stderr).trim(), all: read("annotated.pdf"), page: (n: number) => read(`page-${n}.png`) };
}
const on = (value: number) => ({ redir: { value } });

it("ink is laid on the printed page it was made on, whatever pages were added or deleted on the tablet", () => {
  const added = pulled([{ id: "a", ...on(0) }, { id: "n" }, { id: "b", ...on(1) }], ["b"], ["one", "two"]);
  expect([added.said, added.all, added.page(3)]).toEqual(["ANNOTATED 1 pages", "one,blank,two+ink", "two+ink"]);
  const deleted = pulled([{ id: "a", ...on(0), deleted: { value: 1 } }, { id: "b", ...on(1) }], ["a", "b"], ["one", "two"]);
  expect([deleted.said, deleted.all, deleted.page(1)]).toEqual(["ANNOTATED 1 pages", "two+ink", "two+ink"]);
  expect(pulled([{ id: "a" }, { id: "b" }], ["b"], ["one", "two"]).all).toBe("one,two+ink");
});

it("a notebook with a page never written on is read", () => {
  const t = pulled([{ id: "a" }, { id: "b" }, { id: "c" }], ["a", "c"]);
  expect([t.said, t.all]).toEqual(["ANNOTATED 2 pages", "blank+ink,blank,blank+ink"]);
});

/** rm-watch.py over a cloud given as {id: [path, hash]}. */
function watcher() {
  const home = mkdtempSync(join(tmpdir(), "alta-tablet-"));
  for (const d of ["bin", "Library/Caches/rmapi"]) mkdirSync(join(home, d), { recursive: true });
  const rmapi = (text: string) => program(join(home, "bin/rmapi"), text);
  const run = () => {
    const r = spawnSync("python3", ["-I", join(MODULE, "rm-watch.py")], { encoding: "utf8", env: { PATH: `${join(home, "bin")}:${process.env.PATH}`, HOME: home } });
    return { code: r.status, out: r.stdout.trim(), err: r.stderr.trim() };
  };
  const cloud = (docs: Record<string, [string, number]>) => {
    writeFileSync(join(home, "Library/Caches/rmapi/tree.cache"), JSON.stringify({ Docs: Object.entries(docs).map(([DocumentID, [, Hash]]) => ({ DocumentID, Hash })) }));
    rmapi(`#!/usr/bin/env python3\nimport json, sys\nd = json.loads('''${JSON.stringify(Object.fromEntries(Object.entries(docs).map(([id, [path]]) => [path, id])))}''')\nif sys.argv[1] == "find": print("\\n".join("[f] " + p for p in d))\nif sys.argv[1] == "stat": print(json.dumps({"ID": d[sys.argv[2]]}, indent=1) if sys.argv[2] in d else "")\n`);
    return run().out;
  };
  return { cloud, rmapi, run };
}

it("a renamed document is said under its name of now, and the name it left is another's", () => {
  const w = watcher();
  expect(w.cloud({ a: ["/In/Other", 1] })).toBe("BASELINE 1");
  expect(w.cloud({ a: ["/In/Other", 1], b: ["/In/Draft", 1] })).toBe("NEW /In/Draft");
  expect(w.cloud({ a: ["/In/Other", 1], b: ["/Work/Contract", 2], c: ["/In/Draft", 1] })).toBe("CHANGED /Work/Contract\nNEW /In/Draft");
  expect(w.cloud({ b: ["/Work/Contract", 2], c: ["/In/Draft", 1], d: ["/In/Other", 1] })).toBe("NEW /In/Other\nDELETED /In/Other");
});

it("a cloud that does not answer is a failure, never a tablet where nothing changed", () => {
  const w = watcher();
  w.cloud({ a: ["/In/Day", 1] });
  w.rmapi("#!/bin/sh\necho 'not authenticated' >&2\nexit 1\n");
  expect(w.run()).toEqual({ code: 1, out: "", err: "rm-watch: rmapi ls failed: not authenticated" });
});

// rm-redraw.py --put, with pymupdf stood in for and a fake rmapi whose cloud is a folder.
const REDRAW = `
import runpy, sys
from unittest.mock import MagicMock
sys.modules["pymupdf"] = MagicMock()
sys.argv = sys.argv[1:]; runpy.run_path(sys.argv[0], run_name="__main__")
`;
function redraw(there: string[], get: string) {
  const home = mkdtempSync(join(tmpdir(), "alta-tablet-")), day = new Date(), name = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")} Plan (propre)`;
  mkdirSync(join(home, "bin")); mkdirSync(join(home, "tmp"));
  program(join(home, "bin/rmapi"), `#!/bin/sh\ncase "$1" in ls) printf '${there.map(() => `[f]\\t${name}\\n`).join("")}';; get) ${get};; put) echo "$@" >> "${home}/puts";; esac\n`);
  const r = spawnSync("python3", ["-I", "-c", REDRAW, join(MODULE, "rm-redraw.py"), "clean.svg", "Plan", "--put", "--dest", "/Notes"], { encoding: "utf8", env: { PATH: `${join(home, "bin")}:${process.env.PATH}`, HOME: home, TMPDIR: join(home, "tmp") } });
  const puts = existsSync(join(home, "puts")) ? readFileSync(join(home, "puts"), "utf8") : "";
  return { out: r.stdout + r.stderr, puts, left: readdirSync(join(home, "tmp")) };
}

it("a drawing that replaces one of the same name keeps a copy of it first; without a copy nothing is uploaded", () => {
  const first = redraw([], "exit 1");
  expect(first.out).toMatch(/PUT \/Notes\//);
  expect(first.puts).not.toContain("--force");
  const again = redraw(["one"], "echo ink > Plan.rmdoc"), copy = /BACKUP (.+\.rmdoc)/.exec(again.out)?.[1] ?? "";
  expect(readFileSync(copy, "utf8"), again.out).toBe("ink\n");
  expect(again.puts).toContain("--force");
  expect(again.left).toEqual([]);
  const none = redraw(["one"], "echo no network >&2; exit 1");
  expect(none.out).toMatch(/PUT_FAILED the document already there could not be copied first: no network/);
  expect(none.puts).toBe("");
});
