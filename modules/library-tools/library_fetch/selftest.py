"""Offline selftest for library-fetch channels (run: library-fetch selftest).
Network calls are replaced by fakes; files are written only to a temporary directory.
Covers: Gutenberg -> Internet Archive fallback when Gutendex fails, primary path unchanged, WHO IRIS record
parsing + licence gate, PMC Bookshelf licence parsing / OA tarball handling, open_access source isolation."""
import io, os, tarfile, tempfile, urllib.error

from .channels import gutenberg, oa_pmc_books, oa_who_iris, open_access

RESULTS = []


def check(name, cond, detail=""):
    RESULTS.append((name, bool(cond)))
    print(f"{'OK' if cond else 'FAIL'} {name}{' (' + detail + ')' if detail and not cond else ''}")


class patch:
    def __init__(self, mod, attr, val):
        self.mod, self.attr, self.val = mod, attr, val

    def __enter__(self):
        self.old = getattr(self.mod, self.attr)
        setattr(self.mod, self.attr, self.val)

    def __exit__(self, *a):
        setattr(self.mod, self.attr, self.old)


def tarball(members):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tf:
        for name, data in members:
            ti = tarfile.TarInfo(name)
            ti.size = len(data)
            tf.addfile(ti, io.BytesIO(data))
    return buf.getvalue()


NXML = (b'<book><book-meta><permissions><license xmlns:xlink="http://www.w3.org/1999/xlink" license-type="open-access" '
        b'xlink:href="https://creativecommons.org/licenses/by-nc-sa/3.0/igo"><license-p>This work is available under the '
        b'Creative Commons licence (CC BY-NC-SA 3.0 IGO; see link).</license-p></license></permissions></book-meta>'
        b'<body><sec><title>Chapter one</title><p>Alpha text.</p></sec></body></book>')


def t_gutenberg():
    calls = []

    def fake_get_json(url, timeout=30, params=None):
        calls.append(url)
        if url.startswith(gutenberg.API):
            raise urllib.error.HTTPError(url, 503, "Service Unavailable", {}, None)
        return {"response": {"docs": [{"identifier": "prideandprejudic20687gut", "title": "Pride and Prejudice",
                                       "creator": "Jane Austen"},
                                      {"identifier": "lentbook", "title": "Pride", "creator": "X",
                                       "access-restricted-item": "true"}]}}

    ch = gutenberg.Channel({}, "/nonexistent")
    with patch(gutenberg, "get_json", fake_get_json):
        res = ch.search("pride prejudice austen")
    check("gutenberg: primary (Gutendex) tried first", calls and calls[0].startswith(gutenberg.API))
    check("gutenberg: fallback to Internet Archive mirror on 503", any(c.startswith(gutenberg.IA_SEARCH) for c in calls))
    check("gutenberg: fallback candidate id/licence/note",
          res and res[0]["id"] == "gutenberg:ia-prideandprejudic20687gut" and res[0]["downloadable"]
          and "Internet Archive" in res[0]["note"] and "public domain" in res[0]["licence"], str(res[:1]))
    check("gutenberg: lending-only mirror item not downloadable", len(res) == 2 and not res[1]["downloadable"])

    def timeout_json(url, timeout=30, params=None):
        if url.startswith(gutenberg.API):
            raise TimeoutError("timed out")
        return {"response": {"docs": []}}
    with patch(gutenberg, "get_json", timeout_json):
        check("gutenberg: timeout also triggers fallback (no exception)", ch.search("anything here") == [])
    off = gutenberg.Channel({"fallback": False}, "/nonexistent")
    with patch(gutenberg, "get_json", fake_get_json):
        try:
            off.search("pride"); raised = False
        except urllib.error.HTTPError:
            raised = True
    check("gutenberg: fallback: false keeps the old behaviour (error surfaces)", raised)

    def ok_json(url, timeout=30, params=None):
        return {"results": [{"id": 1342, "title": "Pride and Prejudice", "authors": [{"name": "Austen, Jane"}],
                             "copyright": False, "formats": {"application/epub+zip": "https://www.gutenberg.org/x.epub"}}]}
    with patch(gutenberg, "get_json", ok_json):
        res = ch.search("pride prejudice")
    check("gutenberg: primary path unchanged when Gutendex answers",
          res and res[0]["id"] == "gutenberg:1342" and res[0]["format"] == "epub" and res[0]["note"] == "")


def t_who_iris():
    def meta(**kv):
        return {k: [{"value": v}] for k, v in kv.items()}
    fake = {"_embedded": {"searchResult": {"_embedded": {"objects": [
        {"_embedded": {"indexableObject": {"uuid": "11111111-2222-3333-4444-555555555555", "handle": "10665/1",
                                           "metadata": meta(**{"dc.title": "WHO guidelines for malaria",
                                                               "dc.date.issued": "2023-10-12",
                                                               "dc.rights": "CC BY-NC-SA 3.0 IGO",
                                                               "dc.rights.uri": "https://creativecommons.org/licenses/by-nc-sa/3.0/igo"})}}},
        {"_embedded": {"indexableObject": {"uuid": "66666666-2222-3333-4444-555555555555", "handle": "10665/2",
                                           "metadata": meta(**{"dc.title": "Old malaria report"})}}}]}}}}
    with patch(oa_who_iris, "get_json", lambda *a, **k: fake):
        res = oa_who_iris.search("malaria guidelines", "open_access")
    check("who_iris: licence taken from the record",
          res and res[0]["licence"].startswith("CC BY-NC-SA 3.0 IGO") and res[0]["downloadable"] and res[0]["year"] == 2023,
          str(res[:1]))
    check("who_iris: item without licence on record is not downloadable", len(res) == 2 and not res[1]["downloadable"])
    check("who_iris: candidate id namespaced", res[0]["id"] == "open_access:who-iris:11111111-2222-3333-4444-555555555555")
    bundles = {"_embedded": {"bundles": [
        {"name": "TEXT", "_embedded": {"bitstreams": {"_embedded": {"bitstreams": [
            {"name": "a.pdf.txt", "sizeBytes": 9, "_links": {"content": {"href": "x"}}}]}}}},
        {"name": "ORIGINAL", "_embedded": {"bitstreams": {"_embedded": {"bitstreams": [
            {"name": "small.pdf", "sizeBytes": 10, "_links": {"content": {"href": oa_who_iris.API + "/core/bitstreams/s/content"}}},
            {"name": "main.pdf", "sizeBytes": 99, "_links": {"content": {"href": oa_who_iris.API + "/core/bitstreams/m/content"}}}]}}}}]}}
    check("who_iris: picks the largest PDF of the ORIGINAL bundle",
          oa_who_iris.pick_pdf(bundles) == (oa_who_iris.API + "/core/bitstreams/m/content", "main.pdf"))


def t_pmc_books(tmp):
    lic, is_open = oa_pmc_books.parse_licence(NXML.decode())
    check("pmc_books: CC licence parsed from book XML", is_open and "creativecommons.org" in lic and "CC BY-NC-SA" in lic, lic)
    check("pmc_books: no licence element -> not open", oa_pmc_books.parse_licence("<book/>") == ("", False))
    tgz = tarball([("b_NBK1/", b""), ("b_NBK1/img.jpg", b"x" * 10), ("b_NBK1/ch1.nxml", NXML),
                   ("b_NBK1/ch10.nxml", b"<book><body><p>Tenth.</p></body></book>"),
                   ("b_NBK1/ch2.nxml", b"<book><body><p>Second.</p></body></book>")])
    opener = lambda path: io.BytesIO(tgz)
    check("pmc_books: licence read by streaming the OA tarball", oa_pmc_books.read_licence("x", opener)[1])
    oa = {"NBK1": {"path": "aa/bb/b_NBK1.tar.gz", "title": "WHO guidelines for malaria", "publisher": "World Health Organization", "year": "2026"}}
    books = [{"acc": "NBK1", "title": "WHO guidelines for malaria", "publisher": "Geneva: WHO"},
             {"acc": "NBK9", "title": "Malaria closed book", "publisher": "Someone"}]
    with patch(oa_pmc_books, "_esearch_books", lambda q: list(books)):
        res = oa_pmc_books.search("malaria guidelines", "open_access", oa=oa, licence_reader=lambda p: oa_pmc_books.read_licence(p, opener))
    byid = {c["id"]: c for c in res}
    c1, c9 = byid.get("open_access:pmc-books:NBK1"), byid.get("open_access:pmc-books:NBK9")
    check("pmc_books: OA-subset book downloadable with licence",
          c1 and c1["downloadable"] and "creativecommons" in c1["licence"] and c1["url"].startswith(oa_pmc_books.LITARCH), str(c1))
    check("pmc_books: book outside OA subset is read-online only", c9 and not c9["downloadable"] and "OA subset" in c9["note"])
    with patch(oa_pmc_books, "_esearch_books", lambda q: (_ for _ in ()).throw(RuntimeError("eutils down"))):
        res2 = oa_pmc_books.search("WHO guidelines malaria", "open_access", oa=oa, licence_reader=lambda p: ("", False))
    check("pmc_books: OA list title match works when E-utilities is down", any(c["id"].endswith("NBK1") for c in res2))
    out = oa_pmc_books.fetch(c1, os.path.join(tmp, "pmc-txt"), opener=opener)
    txt = open(out, encoding="utf-8").read()
    check("pmc_books: fetch without PDF member -> text in natural chapter order",
          out.endswith("pmc-books-NBK1.txt") and txt.index("Alpha") < txt.index("Second") < txt.index("Tenth"), txt[:80])
    tgz_pdf = tarball([("b_NBK1/ch1.nxml", NXML), ("b_NBK1/../../evil.pdf", b"%PDF-1.4 small"),
                       ("b_NBK1/NBK1.pdf", b"%PDF-1.4 " + b"y" * 100)])
    out = oa_pmc_books.fetch(c1, os.path.join(tmp, "pmc-pdf"), opener=lambda p: io.BytesIO(tgz_pdf))
    check("pmc_books: fetch keeps the largest PDF under a fixed local name",
          out == os.path.join(tmp, "pmc-pdf", "pmc-books-NBK1.pdf") and os.path.getsize(out) == 109
          and not os.path.exists(os.path.join(tmp, "evil.pdf")) and sorted(os.listdir(os.path.join(tmp, "pmc-pdf"))) == ["pmc-books-NBK1.pdf"])
    try:
        oa_pmc_books.fetch(dict(c9, url="https://www.ncbi.nlm.nih.gov/books/NBK9/"), tmp, opener=opener); refused = False
    except RuntimeError:
        refused = True
    check("pmc_books: non-OA candidate refused at fetch", refused)


def t_open_access(tmp):
    ch = open_access.Channel({}, "/nonexistent")
    check("open_access: default sources", ch.sources() == ["doab", "who_iris", "pmc_books"])
    check("open_access: config can restrict sources", open_access.Channel({"sources": ["who_iris"]}).sources() == ["who_iris"])

    def boom(*a, **k):
        raise RuntimeError("down")
    fake_iris = [{"id": "open_access:who-iris:x", "downloadable": True}]
    with patch(ch, "search_doab", boom), patch(oa_who_iris, "search", lambda q, c: fake_iris), \
            patch(oa_pmc_books, "search", boom):
        res = ch.search("malaria")
    check("open_access: a failing source does not hide the others",
          res == fake_iris and len(ch.errors) == 2 and ch.errors[0].startswith("doab"), str(ch.errors))
    with patch(ch, "doab_health", lambda: (False, "blocked")), patch(oa_who_iris, "health", lambda: (True, "ok")), \
            patch(oa_pmc_books, "health", boom):
        ok, why = ch.health()
    check("open_access: healthy when at least one source is up", ok and "who_iris OK" in why and "pmc_books DOWN" in why, why)
    try:
        ch.fetch({"id": "oa:https://example.org/b.pdf", "url": "https://example.org/b.pdf", "licence": ""}, tmp); refused = False
    except RuntimeError:
        refused = True
    check("open_access: oa:<url> still refused without a licence (unchanged)", refused)


def run():
    with tempfile.TemporaryDirectory(prefix="library-fetch-selftest-") as tmp:
        for t in (t_gutenberg, t_who_iris, lambda: t_pmc_books(tmp), lambda: t_open_access(tmp)):
            try:
                t()
            except Exception as e:
                check(f"{getattr(t, '__name__', 'test')} raised {type(e).__name__}: {str(e)[:120]}", False)
    fails = sum(not ok for _, ok in RESULTS)
    print(f"{'FAIL' if fails else 'OK'} selftest: {len(RESULTS) - fails}/{len(RESULTS)} passed")
    return 1 if fails else 0
