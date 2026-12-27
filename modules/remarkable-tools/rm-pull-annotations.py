#!/usr/bin/env -S ${HOME}/.local/share/rmc-venv/bin/python
"""rm-pull-annotations.py "<reMarkable path>" <outdir>
Download a document from the reMarkable cloud, overlay handwritten strokes on the original PDF pages,
write <outdir>/annotated.pdf and one PNG per annotated page (page-N.png) for the agent to read. Pages are those of the
tablet: one deleted there is left out, one added there is a blank sheet, the others are the PDF pages they show.
Prints: ANNOTATED <n> pages | NONE (no strokes synced yet)."""
import sys, os, subprocess, zipfile, json, glob, tempfile, shutil, atexit
import warnings; warnings.filterwarnings('ignore')
import pymupdf as fitz
def find_rmapi():   # rmapi: config "rmapi" key, else PATH, else the XDG user bin dir
    import json as _j, shutil as _s
    try:
        p = _j.load(open(os.path.expanduser("~/.config/remarkable/config.json"))).get("rmapi")
    except (OSError, ValueError, AttributeError):
        p = None
    if isinstance(p, str) and p:
        return os.path.expanduser(p)
    # the XDG user bin dir ($XDG_BIN_HOME, default <home>/.local/bin) is where rmapi's own install puts it, and
    # launchd/cron PATHs miss it: checked after PATH (the 0.2.0 behaviour)
    xdg = os.path.join(os.environ.get("XDG_BIN_HOME") or os.path.join(os.path.expanduser("~"), ".local", "bin"), "rmapi")
    return _s.which("rmapi") or (xdg if os.access(xdg, os.X_OK) else "rmapi")
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
rmapi = find_rmapi(); rmc = os.path.expanduser("~/.local/share/rmc-venv/bin/rmc")
tmp = tempfile.mkdtemp(prefix="rmpull-"); atexit.register(shutil.rmtree, tmp, True)   # the notebook does not stay there
subprocess.run([rmapi, "get", src], cwd=tmp, check=True, capture_output=True)
z = glob.glob(os.path.join(tmp, "*.rmdoc")) + glob.glob(os.path.join(tmp, "*.zip"))
zipfile.ZipFile(z[0]).extractall(tmp)
content = json.load(open(glob.glob(os.path.join(tmp, "*.content"))[0]))
# (page, its page of the PDF or None). `redir` names the page of the PDF; one added on the tablet has none. No `redir`
# anywhere: the tablet changed nothing, the pages are in the order of the PDF.
rows = (content.get("cPages") or {}).get("pages") or []
if any("redir" in p for p in rows): pages = [(p["id"], (p.get("redir") or {}).get("value")) for p in rows if not p.get("deleted")]
else: pages = [(p["id"], i) for i, p in enumerate(rows) if not p.get("deleted")] or [(p, i) for i, p in enumerate(content.get("pages") or [])]
if not glob.glob(os.path.join(tmp, "*", "*.rm")): print("NONE"); sys.exit(0)
uid = os.path.basename(glob.glob(os.path.join(tmp, "*.content"))[0])[:-8]
pdfs = glob.glob(os.path.join(tmp, "*.pdf")); base = fitz.open(pdfs[0]) if pdfs else None
doc = fitz.open(); n = 0
for i, (pid, src_page) in enumerate(pages):
    rm = os.path.join(tmp, uid, pid + ".rm"); ink = None
    if os.path.exists(rm):
        svg = os.path.join(tmp, f"{i}.svg"); subprocess.run([rmc, "-t", "svg", "-o", svg, rm], check=True, capture_output=True)
        ink = fitz.open("pdf", fitz.open(svg).convert_to_pdf())
    if base is not None and src_page is not None and 0 <= src_page < len(base): doc.insert_pdf(base, from_page=src_page, to_page=src_page)
    elif ink: doc.new_page(width=ink[0].rect.width, height=ink[0].rect.height)
    else: doc.new_page()
    if ink:
        pg = doc[i]; pg.show_pdf_page(pg.rect, ink, 0, keep_proportion=True)
        pg.get_pixmap(dpi=130).save(os.path.join(out, f"page-{i+1}.png")); n += 1
if n: doc.save(os.path.join(out, "annotated.pdf"))
print(f"ANNOTATED {n} pages" if n else "NONE")
