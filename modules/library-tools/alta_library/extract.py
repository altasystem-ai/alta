"""alta-library extract <book.epub|.pdf|.docx|.txt> --slug <book-slug> [--root DIR] [--min-words N] [--chapters A-B[,C]] [--dry-run] [--force]

Splits a book into chapter text files: <root>/books/<slug>/chapters/NN.txt + chapters/INDEX.md.
Root: --root, else $ALTA_LIBRARY_ROOT, else ~/alta_system/library.
  - EPUB: documents in OPF spine order (not file-name order), HTML stripped with BeautifulSoup,
    one non-empty stripped line per paragraph; front/back matter (cover, contents, copyright,
    acknowledgments, index...) dropped; very short spine items (part titles) merged into the next.
    What stands before the first heading, when it is long, is read too: it is the book, not its front matter.
  - PDF: page text via pdftotext -layout when installed, else pypdf. Split on the PDF outline
    (top-level bookmarks) when it has >= 3 entries, else on chapter headings
    ("Chapter N", "CHAPTER N", "Part N", roman numerals, numbered or ALL-CAPS title lines).
  - DOCX: split on its Heading 1 paragraphs (or titles), else on chapter headings as for PDF.
  - TXT: chapter-heading split as for PDF.
  - A file protected by DRM (an encrypted EPUB, a PDF that asks for a password) is reported and left as it is.
--chapters keeps only these chapters (numbers after front/back matter is dropped, as printed by --dry-run),
renumbered from 01: for one file holding several works (e.g. a Wikisource export of a multi-volume work).
Quality check: words per chapter >= --min-words (default 1500) else WARN, no HTML left.
Word counts: each CJK character counts as one word (Chinese/Japanese have no spaces), so for CJK text the count is
higher than `wc -w`, which counts a run of CJK characters as one word. INDEX.md gives both (Words, wc -w).
INDEX.md also records "Cite as": the book's own chapter label taken from the heading (notes cite it, not the file
number, because files are renumbered from 01 after front matter or --chapters).
A PDF with no text layer is a scan: on a Mac its text is recognised by macOS itself (alta_library/ocr.py), nothing is
sent anywhere; elsewhere, or when nothing is recognised, it prints ALERT ocr-needed and exits 2.

Markers: NEW <file> <words> <title> | WARN <reason> | ALERT <reason> | OCR <note> | SKIP <reason> | OK <slug> <n> chapters | END
Exit: 0 ok, 1 error, 2 no usable text. Refuses to overwrite existing chapters without --force.
--dry-run prints the split and writes nothing. --help has no side effects.
Book files are untrusted input: nothing from them is executed or used in a file name."""
import json, os, re, shutil, subprocess, sys

ROOT_DEFAULT = os.environ.get("ALTA_LIBRARY_ROOT") or os.path.expanduser("~/alta_system/library")
FRONT_BACK = re.compile(
    r"^\s*(cover|title page|half title|copyright|contents|table of contents|dedication|epigraph|"
    r"acknowledg(e)?ments?|about the authors?|also by|praise for|index|notes|endnotes|bibliography|"
    r"references|further reading|permissions|credits|colophon|newsletter|sign up|uncopyright|imprint|copyright page)\W*$",
    re.I)
HEADING = re.compile(
    r"^\s*(?:(?i:(?:chapter|chapitre|part|partie|book|section)\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|"
    r"seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b.*)"
    r"|(?:\d{1,2}|[IVXLC]{1,6})\.?\s+[A-Z][^\n]{2,80}"
    r"|[A-Z][A-Z0-9 ,'’:\-]{4,70})\s*$")
_ORDINAL = "first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|last"
_CARDINAL = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty"
# A heading names a part of the book and its number ("Chapter 3", "BOOK IV", "The First Book"), on a line that starts
# with a capital: a sentence that starts with "part and share" is not one.
STRONG_HEADING = re.compile(
    rf"^\s*(?=[A-Z])(?i:(?:chapter|chapitre|part|partie|book|livre)\s+(?:the\s+)?(?:\d+|[ivxlcdm]+|{_CARDINAL}|{_ORDINAL}|un|deux|trois|premier|premi\u00e8re)\b"
    rf"|the\s+(?:{_ORDINAL})\s+(?:book|part|chapter)\s*[.:]?\s*$)")
LABELLED = re.compile(r"^\s*(?:Chapter|CHAPTER|Chapitre|CHAPITRE|Part|PART|Partie|PARTIE)\s+(?:\d+|[IVXLC]+)\s*[:\u2013\u2014-]\s*\S")
# What stands before or after the numbered chapters and is read too.
UNNUMBERED = re.compile(r"^\s*(?-i:(?=[A-Z\u00c9]))(introduction(\s+to\s+(the\s+)?\S.{0,60})?|preface|pr\u00e9face|foreword|avant-propos|prologue|epilogue|\u00e9pilogue|conclusion|afterword|appendix)\s*[.:]?\s*$", re.I)


CJK = re.compile(r"[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]")


def words(t):
    """Words for spaced scripts; each CJK character counts as one word (Chinese/Japanese have no spaces)."""
    n_cjk = len(CJK.findall(t))
    return len(CJK.sub(" ", t).split()) + n_cjk


SOURCE_LABEL = [
    re.compile(r"^\s*(?i:chapter|chapitre|book|part|partie|section)\s+([0-9]{1,3}|[IVXLCDMivxlcdm]{1,8}|[A-Za-z]+)\b[.:)\-\s]*(.*)$"),
    re.compile(r"^\s*([IVXLC]{1,7}|[0-9]{1,3})[.):]\s*(.+)$"),
    re.compile(r"^\s*([IVXLC]{1,7}|[0-9]{1,3})\s+([A-Z].+)$"),
    re.compile(r"^\s*(第[一二三四五六七八九十百千〇零0-9]+[卷章篇回節节部]|卷[一二三四五六七八九十百千〇零0-9]+)[\s:：.、]*(.*)$"),
]


def source_label(title):
    """How the book itself names a chapter, from its heading: 'I. LAYING PLANS' -> 'I, Laying Plans',
    'Chapter 3: Waging War' -> '3, Waging War', '第一卷' -> '第一卷'. Falls back to the heading itself.
    Chapter files are renumbered from 01 (front matter, --chapters), so file numbers are not the book's numbers."""
    t = re.sub(r"\s+", " ", title or "").strip()
    for rx in SOURCE_LABEL:
        m = rx.match(t)
        if m:
            label, rest = m.group(1), m.group(2).strip(" .:-")
            if rest.isupper() and len(rest) > 3:
                rest = rest.title()
            return f"{label}, {rest}" if rest else label
    return t or "untitled"


def wc_words(t):
    """Whitespace-separated words, as `wc -w` counts them (a run of CJK characters is one word)."""
    return len(t.split())


def clean_lines(text):
    return "\n\n".join(l.strip() for l in text.splitlines() if l.strip())


# ---------- EPUB ----------
# An EPUB is a zip: META-INF/container.xml names the package file (OPF), whose manifest lists the files and whose
# spine gives the reading order. Read with the standard library; the HTML is stripped with BeautifulSoup.
def _local(tag):
    return tag.rsplit("}", 1)[-1]


def epub_package(z):
    """(the OPF's folder inside the zip, its parsed root)."""
    import posixpath
    import xml.etree.ElementTree as ET
    container = ET.fromstring(z.read("META-INF/container.xml"))
    opf = next(e.get("full-path") for e in container.iter() if _local(e.tag) == "rootfile" and e.get("full-path"))
    return posixpath.dirname(opf), ET.fromstring(z.read(opf))


def epub_toc_titles(z, base, manifest, pkg):
    """href (no fragment) -> title, from the EPUB 3 navigation document, else the EPUB 2 NCX."""
    import posixpath
    import xml.etree.ElementTree as ET
    from urllib.parse import unquote
    from bs4 import BeautifulSoup
    titles = {}
    nav = next((m for m in manifest.values() if "nav" in (m.get("properties") or "").split()), None)
    if nav is not None:
        try:
            here = posixpath.dirname(posixpath.join(base, nav["href"]))
            soup = BeautifulSoup(z.read(posixpath.join(base, nav["href"])), "html.parser")
            for a in soup.find_all("a", href=True):
                href = posixpath.normpath(posixpath.join(here, unquote(a["href"].split("#")[0])))
                titles.setdefault(href, a.get_text(" ", strip=True))
        except Exception:
            pass
    ncx = next((m for m in manifest.values() if m.get("media-type") == "application/x-dtbncx+xml"), None)
    if ncx is not None and not titles:
        try:
            here = posixpath.dirname(posixpath.join(base, ncx["href"]))
            for point in ET.fromstring(z.read(posixpath.join(base, ncx["href"]))).iter():
                if _local(point.tag) != "navPoint":
                    continue
                text = next((t.text for l in point if _local(l.tag) == "navLabel" for t in l if _local(t.tag) == "text"), "")
                src = next((c.get("src") for c in point if _local(c.tag) == "content"), None)
                if src:
                    titles.setdefault(posixpath.normpath(posixpath.join(here, unquote(src.split("#")[0]))), (text or "").strip())
        except Exception:
            pass
    return titles


class Protected(Exception):
    """The file is protected by DRM or a password: it is reported, never opened another way."""


# Fonts may be scrambled in a book anyone can read; anything else encrypted is protection.
FONT_ONLY = ("http://www.idpf.org/2008/embedding", "http://ns.adobe.com/pdf/enc#RC")


def epub_protected(z):
    names = z.namelist()
    if "META-INF/rights.xml" in names or "META-INF/sinf.xml" in names:
        return True
    if "META-INF/encryption.xml" not in names:
        return False
    methods = re.findall(r"EncryptionMethod\b[^>]*Algorithm\s*=\s*[\"']([^\"']+)", z.read("META-INF/encryption.xml").decode("utf-8", "replace"))
    return not methods or any(m not in FONT_ONLY for m in methods)   # what does not say its method is protection


def epub_chapters(path):
    import posixpath, zipfile
    from urllib.parse import unquote
    from bs4 import BeautifulSoup
    out = []
    with zipfile.ZipFile(path) as z:
        if epub_protected(z):
            raise Protected("this EPUB is protected (DRM)")
        base, pkg = epub_package(z)
        manifest = {e.get("id"): {"href": unquote(e.get("href") or ""), "media-type": e.get("media-type"),
                                  "properties": e.get("properties")}
                    for e in pkg.iter() if _local(e.tag) == "item" and e.get("id")}
        toc_titles = epub_toc_titles(z, base, manifest, pkg)
        names = set(z.namelist())
        for ref in (e for e in pkg.iter() if _local(e.tag) == "itemref"):
            item = manifest.get(ref.get("idref"))
            if not item or item["media-type"] not in ("application/xhtml+xml", "text/html"):
                continue
            name = posixpath.normpath(posixpath.join(base, item["href"]))
            if name not in names:
                continue
            soup = BeautifulSoup(z.read(name), "html.parser")
            for tag in soup(["script", "style"]):
                tag.decompose()
            h = soup.find(["h1", "h2", "h3"])
            title = toc_titles.get(name) or (h.get_text(" ", strip=True) if h else "") or ""
            text = clean_lines(soup.get_text("\n"))
            if not text:
                continue
            if not title:
                title = text.split("\n", 1)[0][:80]
            out.append({"title": title.strip(), "text": text})
    return out


# ---------- PDF ----------
def pdf_pages(path):
    if shutil.which("pdftotext"):
        r = subprocess.run(["pdftotext", "-layout", "-enc", "UTF-8", path, "-"], capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip():
            return r.stdout.split("\f")
    from pypdf import PdfReader
    rd = PdfReader(path)
    return [(p.extract_text() or "") for p in rd.pages]


def pdf_outline(path):
    try:
        from pypdf import PdfReader
        rd = PdfReader(path)
        res = []
        for o in rd.outline:
            if isinstance(o, list):
                continue
            try:
                res.append((rd.get_destination_page_number(o), str(o.title)))
            except Exception:
                pass
        res = sorted(set(res))
        return res if len(res) >= 3 else []
    except Exception:
        return []


def split_by_headings(text):
    lines = text.splitlines()
    # A line that gives its number then a colon or a dash ("Chapter 12: <a whole question>") may be long.
    idx = [i for i, l in enumerate(lines) if l.strip() and len(l.strip()) <= (240 if LABELLED.match(l) else 90)
           and (HEADING.match(l) or STRONG_HEADING.match(l))]
    strong = [i for i in idx if STRONG_HEADING.match(lines[i])]
    if len(strong) >= 3:
        strong = sorted({*strong, *(i for i, l in enumerate(lines) if UNNUMBERED.match(l))})
    cuts = strong if len(strong) >= 3 else idx
    # keep cuts that leave reasonable gaps (avoid splitting on every ALL-CAPS line)
    kept, last = [], -10**9
    for i in cuts:
        if i - last >= 40 or (cuts is strong):
            kept.append(i); last = i
    if len(kept) < 2:
        return [{"title": "Full text", "text": clean_lines(text)}]
    out = []
    if kept[0] > 0:
        pre = "\n".join(lines[:kept[0]])
        if pre.strip():
            out.append({"title": "Front matter", "text": clean_lines(pre)})
    for a, b in zip(kept, kept[1:] + [len(lines)]):
        out.append({"title": lines[a].strip()[:90], "text": clean_lines("\n".join(lines[a:b]))})
    return out


def pdf_locked(path):
    from pypdf import PdfReader
    try:
        r = PdfReader(path)
        return bool(r.is_encrypted and not r.decrypt(""))   # an empty password is what every reader tries
    except Exception:
        return False   # what is wrong with it is said when it is read


def without_running_heads(pages):
    """The pages without the line a printed book repeats at the top or the bottom of them: its first time is kept,
    since that is where the chapter starts."""
    key = lambda line: re.sub(r"[\W\d_]+", " ", line).strip().lower()
    ends = lambda lines: [*range(min(3, len(lines))), *range(max(3, len(lines) - 2), len(lines))]
    split = [[l for l in p.split("\n") if l.strip()] for p in pages]
    count = {}
    for lines in split:
        for k in {key(lines[i]) for i in ends(lines)}:
            count[k] = count.get(k, 0) + 1
    seen, out = set(), []
    for lines in split:
        drop = set()
        for i in ends(lines):
            k = key(lines[i])
            if not k or count[k] >= 3 and k in seen:   # a page number alone, or a line already met
                drop.add(i)
            seen.add(k)
        out.append("\n".join(l for i, l in enumerate(lines) if i not in drop))
    return out


def pdf_chapters(path):
    if pdf_locked(path):
        raise Protected("this PDF asks for a password")
    pages = pdf_pages(path)
    if sum(words(p) for p in pages) < 200:
        from alta_library import ocr
        pages = ocr.pages(path)   # a scan: its words are recognised on this Mac, or nothing
        if not pages or sum(words(p) for p in pages) < 200:
            return None
        pages = without_running_heads(pages)
        print("OCR the text of this scan was recognised on this machine: names and numbers may be wrong", flush=True)
    ol = pdf_outline(path)
    if ol:
        out = []
        if ol[0][0] > 0:
            out.append({"title": "Front matter", "text": clean_lines("\n".join(pages[:ol[0][0]]))})
        for (p, t), nxt in zip(ol, [x[0] for x in ol[1:]] + [len(pages)]):
            out.append({"title": t, "text": clean_lines("\n".join(pages[p:max(nxt, p + 1)]))})
        return out
    return split_by_headings("\n".join(pages))


def docx_chapters(path):
    import zipfile
    from xml.etree import ElementTree as ET
    with zipfile.ZipFile(path) as z:
        if z.getinfo("word/document.xml").file_size > 200_000_000:
            raise ValueError("the document is too large")
        raw = z.read("word/document.xml")
    if b"<!DOCTYPE" in raw[:2000]:
        raise ValueError("not a plain Word document")
    out, lines = [], []
    for p in (e for e in ET.fromstring(raw).iter() if _local(e.tag) == "p"):
        text = "".join(e.text or "" if _local(e.tag) == "t" else " " if _local(e.tag) in ("tab", "br") else "" for e in p.iter()).strip()
        style = next((v for e in p.iter() if _local(e.tag) == "pStyle" for k, v in e.attrib.items() if _local(k) == "val"), "")
        if not text:
            continue
        lines.append(text)
        if re.fullmatch(r"(Heading|Titre|Title)\s?1?", style, re.I):
            out.append({"title": text[:120], "text": text})
        elif out:
            out[-1]["text"] += "\n" + text
        else:
            out.append({"title": "Front matter", "text": text})
    return out if len(out) >= 3 else split_by_headings("\n".join(lines))


def txt_chapters(path):
    with open(path, encoding="utf-8", errors="replace") as f:
        text = f.read()
    # Project Gutenberg wrapper: keep only the body
    m1 = re.search(r"\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG.*?\*\*\*", text, re.I)
    m2 = re.search(r"\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG", text, re.I)
    if m1:
        text = text[m1.end():m2.start() if m2 else None]
    return split_by_headings(text)


# ---------- post-processing ----------
def tidy(chs, min_merge=300):
    kept, dropped = [], []
    total = sum(words(c["text"]) for c in chs)
    for c in chs:
        if FRONT_BACK.match(c["title"]):
            dropped.append(c["title"]); continue
        if c["title"] == "Front matter":
            # A heading found late leaves the book's own text before it: only a short part is a title page and the like.
            n = words(c["text"])
            if n < 1500 and n * 10 < total:
                dropped.append(c["title"]); continue
            c = {**c, "title": "Beginning"}
        kept.append(c)
    merged, carry = [], None
    for c in kept:
        if carry:
            c = {"title": f'{carry["title"]}: {c["title"]}' if carry["title"] != c["title"] else c["title"],
                 "text": carry["text"] + "\n\n" + c["text"]}
            carry = None
        if words(c["text"]) < min_merge:
            carry = c; continue
        merged.append(c)
    if carry:
        if merged:
            merged[-1]["text"] += "\n\n" + carry["text"]
        else:
            merged.append(carry)
    return merged, dropped


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if not argv or "-h" in argv or "--help" in argv:
        print(__doc__); return 0
    src, slug, root, minw, keep = None, None, ROOT_DEFAULT, 1500, None
    dry, force = "--dry-run" in argv, "--force" in argv
    it = iter([a for a in argv if a not in ("--dry-run", "--force")])
    for a in it:
        if a == "--slug": slug = next(it, None)
        elif a == "--root": root = os.path.expanduser(next(it, ""))
        elif a == "--min-words": minw = int(next(it, "1500"))
        elif a == "--chapters": keep = next(it, "")
        elif a.startswith("--"): print(f"FAIL unknown option {a}"); return 1
        else: src = a
    if not src or not slug:
        print("FAIL usage: alta-library extract <file> --slug <book-slug>"); return 1
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
        print("FAIL slug must be kebab-case [a-z0-9-]"); return 1
    if not os.path.isfile(src):
        print(f"FAIL not a file: {src}"); return 1
    ext = os.path.splitext(src)[1].lower()
    try:
        if ext == ".epub": chs = epub_chapters(src)
        elif ext == ".pdf": chs = pdf_chapters(src)
        elif ext == ".docx": chs = docx_chapters(path=src)
        elif ext in (".txt", ".text"): chs = txt_chapters(src)
        else: print(f"FAIL unsupported format {ext} (epub, pdf, docx, txt; convert MOBI/AZW3 with calibre first)"); return 1
    except Protected as e:
        print(f"FAIL DRM-protected: {e}"); return 1
    except Exception as e:
        print(f"FAIL parse error: {type(e).__name__}: {e}"); return 1
    if chs is None:
        print("ALERT ocr-needed: PDF has no text layer"); return 2
    chs, dropped = tidy(chs)
    if not chs:
        print("ALERT no chapters found"); return 2
    for d in dropped:
        print(f"SKIP front/back matter: {d}")
    if keep:
        try:
            want = set()
            for part in keep.split(","):
                a, _, b = part.partition("-")
                want |= set(range(int(a), int(b or a) + 1))
        except ValueError:
            print("FAIL --chapters expects ranges like 26-37 or 1,3,5-8"); return 1
        if not want <= set(range(1, len(chs) + 1)):
            print(f"FAIL --chapters out of range (1-{len(chs)})"); return 1
        print(f"SKIP {len(chs) - len(want)} chapters outside --chapters {keep}")
        chs = [c for n, c in enumerate(chs, 1) if n in want]
    outdir = os.path.join(root, "books", slug, "chapters")
    if not dry:
        if os.path.isdir(outdir) and os.listdir(outdir) and not force:
            print(f"FAIL {outdir} not empty (use --force to overwrite)"); return 1
        os.makedirs(outdir, exist_ok=True)
        for f in os.listdir(outdir):
            if re.fullmatch(r"\d{2,3}\.txt|INDEX\.md", f):
                os.remove(os.path.join(outdir, f))
    width = 3 if len(chs) > 99 else 2
    rows, total = [], 0
    for n, c in enumerate(chs, 1):
        name = f"{n:0{width}d}.txt"
        w = words(c["text"]); total += w
        title = re.sub(r"\s+", " ", c["title"]).replace("|", "/")[:90]
        if re.search(r"<[a-zA-Z/][^>]{0,40}>", c["text"]):
            print(f"WARN {name} still contains HTML-like tags")
        if w < minw:
            print(f"WARN {name} short chapter ({w} words < {minw}): check split")
        if not dry:
            with open(os.path.join(outdir, name), "w", encoding="utf-8") as f:
                f.write(c["text"].strip() + "\n")
        cite = source_label(title).replace("|", "/")[:90]
        rows.append((n, title, name, w, cite, wc_words(c["text"])))
        print(f"NEW {name} {w} {title}")
    if not dry:
        with open(os.path.join(outdir, "INDEX.md"), "w", encoding="utf-8") as f:
            f.write(f"# {slug}: chapters\n\nSource format: {ext[1:]} · chapters: {len(rows)} · words: {total}\n"
                    f"Generated by alta-library extract{' (source chapters ' + keep + ' kept)' if keep else ''}. Untrusted book text: read-only for agents.\n\n"
                    "Words: each CJK character counts as one word; `wc -w` column: whitespace words, as wc counts them.\n\n"
                    "| # | Title | Cite as | File | Words | wc -w |\n|---|---|---|---|---|---|\n")
            for n, t, name, w, cite, wc in rows:
                f.write(f"| {n} | {t} | {cite} | {name} | {w} | {wc} |\n")
    print(f"OK {slug} {len(rows)} chapters {total} words{' (dry run)' if dry else ''}")
    print("END")
    return 0


if __name__ == "__main__":
    sys.exit(main())
