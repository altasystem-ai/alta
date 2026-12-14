"""PubMed Central Bookshelf (NCBI) source for the open_access channel (not a channel itself).
  search: E-utilities esearch/esummary db=books (chapter hits grouped by book accession NBKxxxx),
          plus title matches in the Bookshelf open-access subset list
          https://ftp.ncbi.nlm.nih.gov/pub/litarch/file_list.csv (cached 24 h in ~/.local/share/book-library/cache/).
  licence: read from the book's own JATS/BITS XML (<license xlink:href=...> + <license-p>) by streaming the
          start of its OA-subset tarball (stops at the first .nxml, capped at 8 MB transferred).
  fetch:  streams the tarball once (never written to disk, never extracted with member paths); keeps the
          largest PDF member if any, else concatenates the .nxml chapters as plain text.
Downloadable only when the book is in the OA subset AND its licence is Creative Commons or public domain.
Books outside the OA subset are reported as "read online only". www.ncbi.nlm.nih.gov/books pages are
bot-gated (reCAPTCHA), so they are never scraped."""
import csv, html, io, os, re, tarfile, time

from .base import MAX_BYTES, cand, get_json, http_get, score, tokens

EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
LITARCH = "https://ftp.ncbi.nlm.nih.gov/pub/litarch/"
PREFIX = "pmc-books"
CACHE = os.path.expanduser("~/.local/share/book-library/cache")
LICENCE_PROBE_BYTES = 8 * 1024 * 1024


class _Capped(io.RawIOBase):
    """Read-only wrapper that raises once more than `cap` bytes were read from `fp`."""

    def __init__(self, fp, cap):
        self.fp, self.cap, self.n = fp, cap, 0

    def readable(self):
        return True

    def readinto(self, b):
        data = self.fp.read(len(b))
        self.n += len(data)
        if self.n > self.cap:
            raise RuntimeError("transfer cap reached")
        b[:len(data)] = data
        return len(data)


def oa_list(max_age=86400, fetch_list=None):
    """NBK accession -> {path, title, publisher, year} for the Bookshelf OA subset."""
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, "litarch-file_list.csv")
    if not os.path.isfile(p) or time.time() - os.path.getmtime(p) > max_age:
        body = fetch_list() if fetch_list else _download_list()
        tmp = p + ".partial"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(body)
        os.replace(tmp, p)
    out = {}
    with open(p, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            acc = row.get("Accession ID") or ""
            if acc.startswith("NBK") and row.get("File"):
                out[acc] = {"path": row["File"], "title": html.unescape(row.get("Title") or ""),
                            "publisher": row.get("Publisher") or "", "year": row.get("Publication Year") or ""}
    return out


def _download_list():
    with http_get(LITARCH + "file_list.csv", 90) as r:
        return r.read(64 * 1024 * 1024).decode("utf-8", "replace")


def parse_licence(xml):
    """(licence string, is_open) from a JATS/BITS document."""
    m = re.search(r"<license\b([^>]*)>(.*?)</license>", xml, re.S)
    if not m:
        return "", False
    attrs, body = m.group(1), m.group(2)
    href = (re.search(r'xlink:href="([^"]+)"', attrs) or re.search(r'xlink:href="([^"]+)"', body) or [None, ""])[1]
    text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", body))).strip()
    is_open = bool(re.search(r"creativecommons\.org/(licenses|publicdomain)", href or "")) or \
        bool(re.search(r"creative commons|public domain", text, re.I))
    lic = href or text[:160]
    if href and text:
        cc = re.search(r"\((CC[^;)]*)", text)
        lic = f"{cc.group(1).strip()} ({href})" if cc else href
    return lic, is_open


def read_licence(path, opener=None):
    """Stream the start of the OA tarball until the first .nxml and parse its licence."""
    fp = opener(path) if opener else http_get(LITARCH + path, 60)
    try:
        with tarfile.open(fileobj=io.BufferedReader(_Capped(fp, LICENCE_PROBE_BYTES)), mode="r|gz") as tf:
            for m in tf:
                if m.isfile() and m.name.endswith((".nxml", ".xml")):
                    return parse_licence(tf.extractfile(m).read(2 * 1024 * 1024).decode("utf-8", "replace"))
    finally:
        fp.close()
    return "", False


def health():
    d = get_json(EUTILS + "/esearch.fcgi", params={"db": "books", "term": "malaria", "retmode": "json", "retmax": 1}, timeout=20)
    n = (d.get("esearchresult") or {}).get("count")
    with http_get(LITARCH, 20) as r:
        ok = r.status == 200
    return ok, f"PMC Bookshelf OK (esearch {n} hits, OA list {'reachable' if ok else 'down'})"


def _esearch_books(query, retmax=40):
    d = get_json(EUTILS + "/esearch.fcgi", params={"db": "books", "term": query, "retmode": "json", "retmax": retmax}, timeout=30)
    ids = (d.get("esearchresult") or {}).get("idlist") or []
    if not ids:
        return []
    s = get_json(EUTILS + "/esummary.fcgi", params={"db": "books", "id": ",".join(ids), "retmode": "json"}, timeout=30)
    r = s.get("result") or {}
    books, seen = [], set()
    for uid in r.get("uids") or []:
        it = r.get(uid) or {}
        acc = it.get("bookaccessionid") or (it.get("accessionid") if it.get("rtype") == "book" else "")
        if not acc or acc in seen:
            continue
        seen.add(acc)
        info = it.get("bookinfo") or ""
        t = re.search(r'<Parent[^>]*type="book"[^>]*>\s*<Title>(.*?)</Title>', info, re.S)
        title = html.unescape(re.sub(r"<[^>]+>", "", t.group(1))) if t else it.get("title", "")
        pub = re.search(r"<PublicationStatement>(.*?)</PublicationStatement>", info, re.S)
        publisher = html.unescape(pub.group(1)) if pub else ""
        publisher = re.sub(r"^[^:;]*:\s*", "", publisher).split(";")[0].strip().rstrip(".")  # 'Geneva: WHO; 2026' -> 'WHO'
        books.append({"acc": acc, "title": title, "publisher": publisher})
    return books


def search(query, channel, max_books=8, max_licence_probes=5, oa=None, licence_reader=None):
    try:
        books = _esearch_books(query)
    except Exception:
        books = []  # E-utilities down: the OA list title match below still works
    oa = oa if oa is not None else oa_list()
    seen = {b["acc"] for b in books}
    qt = tokens(query)
    for acc, row in oa.items():
        if acc not in seen and qt and score(query, row["title"], row["publisher"]) >= 0.6:
            books.append({"acc": acc, "title": row["title"], "publisher": row["publisher"]})
            seen.add(acc)
    books.sort(key=lambda b: -score(query, b["title"], b["publisher"]))
    res, probes = [], 0
    for b in books[:max_books]:
        acc, row = b["acc"], oa.get(b["acc"])
        page = f"https://www.ncbi.nlm.nih.gov/books/{acc}/"
        year = int(row["year"]) if row and str(row.get("year", "")).isdigit() else None
        conf = score(query, b["title"], b["publisher"])
        if not row:
            res.append(cand(channel, f"{PREFIX}:{acc}", b["title"], b["publisher"], year, fmt="page",
                            licence="not in Bookshelf OA subset", url=page, confidence=conf,
                            note="PMC Bookshelf: read online only (not in the OA subset)"))
            continue
        lic, is_open = "", False
        if probes < max_licence_probes:
            probes += 1
            try:
                lic, is_open = (licence_reader or read_licence)(row["path"])
            except Exception as e:
                lic = f"unknown (licence probe failed: {str(e)[:60]})"
        note = "" if is_open else ("OA subset but licence is not CC/public domain: verify manually" if lic
                                   else "licence not read (search a more specific title)")
        res.append(cand(channel, f"{PREFIX}:{acc}", b["title"] or row["title"], b["publisher"] or row["publisher"], year,
                        fmt="pdf|txt", licence=lic or "unknown", url=LITARCH + row["path"], confidence=conf,
                        downloadable=is_open, note=note))
    return res


def _nat(name):
    return [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", name)]


def xml_to_text(xml):
    xml = re.sub(r"<(ref-list|table-wrap|fig|graphic|media|object-id|license)\b.*?</\1>", " ", xml, flags=re.S)
    xml = re.sub(r"</(p|title|sec|book-part|label|list-item)>", "\n", xml)
    txt = html.unescape(re.sub(r"<[^>]+>", " ", xml))
    return "\n".join(re.sub(r"[ \t]+", " ", l).strip() for l in txt.splitlines() if l.strip())


def fetch(c, dest, opener=None):
    acc = c["id"].split(f"{PREFIX}:", 1)[1]
    if not re.fullmatch(r"NBK\d+", acc) or not c["url"].startswith(LITARCH):
        raise RuntimeError("bad PMC Bookshelf candidate (not in the OA subset)")
    path = c["url"][len(LITARCH):]
    os.makedirs(dest, exist_ok=True)
    pdf_tmp = os.path.join(dest, f"pmc-books-{acc}.pdf.partial")
    pdf_size, texts = 0, []
    fp = opener(path) if opener else http_get(LITARCH + path, 600)
    try:
        with tarfile.open(fileobj=io.BufferedReader(_Capped(fp, MAX_BYTES)), mode="r|gz") as tf:
            for m in tf:
                if not m.isfile():
                    continue
                low = m.name.lower()
                if low.endswith(".pdf") and m.size > pdf_size:
                    with open(pdf_tmp, "wb") as f:  # fixed local name: member paths are never used
                        f.write(tf.extractfile(m).read())
                    pdf_size = m.size
                elif low.endswith(".nxml") and m.size < 50 * 1024 * 1024:
                    texts.append((m.name, tf.extractfile(m).read().decode("utf-8", "replace")))
    except BaseException:
        if os.path.exists(pdf_tmp):
            os.remove(pdf_tmp)  # our own partial file only
        raise
    finally:
        fp.close()
    if pdf_size:
        out = os.path.join(dest, f"pmc-books-{acc}.pdf")
        os.replace(pdf_tmp, out)
        return out
    if not texts:
        raise RuntimeError("OA tarball has neither a PDF nor .nxml chapters")
    out = os.path.join(dest, f"pmc-books-{acc}.txt")
    with open(out, "w", encoding="utf-8") as f:
        for _, x in sorted(texts, key=lambda t: _nat(t[0])):
            f.write(xml_to_text(x) + "\n\n")
    return out
