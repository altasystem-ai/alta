"""python3 -m unittest discover -s tests: get (the connector is picked, stubs are discarded, DRM files are kept and
never read), the EPUB reader, init and doctor. Offline, in a temporary library."""
import contextlib, io, json, os, shutil, sys, tempfile, unittest, urllib.request, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)


def run(env, *args):
    """Run the CLI in-process with a fresh module state and the given env. Returns (code, output)."""
    old = dict(os.environ)
    os.environ.update(env)
    for m in [m for m in sys.modules if m.startswith(("alta_library", "library_fetch"))]:
        del sys.modules[m]
    try:
        from alta_library import cli
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = cli.main(list(args))
        return code, buf.getvalue()
    finally:
        os.environ.clear(); os.environ.update(old)


def fixture_book(path, chapters=3, words=1600):
    parts = []
    for n in range(1, chapters + 1):
        parts += [f"CHAPTER {n}", ""]
        for _ in range(words // 80):
            parts += [" ".join(f"lorem{n}w{i}" for i in range(80)), ""]
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(parts))


def fixture_epub(path, chapters=3, words=1600, ncx=False):
    """A small EPUB written by hand: container, package, a navigation document (or an NCX), one file per chapter."""
    body = lambda n: "".join(f"<p>{' '.join(f'word{n}x{i}' for i in range(80))}</p>" for _ in range(words // 80))
    items = "".join(f'<item id="c{n}" href="text/ch{n}.xhtml" media-type="application/xhtml+xml"/>' for n in range(1, chapters + 1))
    spine = "".join(f'<itemref idref="c{n}"/>' for n in range(chapters, 0, -1))   # the spine, not the file names, orders
    toc = ('<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>' if ncx
           else '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>')
    with zipfile.ZipFile(path, "w") as z:
        z.writestr("mimetype", "application/epub+zip")
        z.writestr("META-INF/container.xml", '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>'
                   '<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
        z.writestr("OEBPS/content.opf", '<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/">'
                   '<metadata><dc:title>Standing Like a Tree</dc:title><dc:creator>A. Author</dc:creator>'
                   '<dc:identifier>urn:isbn:9780000000002</dc:identifier></metadata>'
                   f'<manifest>{items}{toc}</manifest><spine>{spine}</spine></package>')
        if ncx:
            z.writestr("OEBPS/toc.ncx", '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><navMap>' + "".join(
                f'<navPoint><navLabel><text>Chapter {n}: Named {n}</text></navLabel><content src="text/ch{n}.xhtml#top"/></navPoint>'
                for n in range(1, chapters + 1)) + "</navMap></ncx>")
        else:
            z.writestr("OEBPS/nav.xhtml", "<html><body><nav><ol>" + "".join(
                f'<li><a href="text/ch{n}.xhtml">Chapter {n}: Named {n}</a></li>' for n in range(1, chapters + 1)) + "</ol></nav></body></html>")
        for n in range(1, chapters + 1):
            z.writestr(f"OEBPS/text/ch{n}.xhtml", f"<html><head><style>p{{}}</style></head><body><h1>Heading {n}</h1>{body(n)}<script>x()</script></body></html>")


class Library(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="alta-lib-test-")
        self.lib = os.path.join(self.tmp, "lib")
        cfg = os.path.join(self.tmp, "channels.yaml")
        with open(cfg, "w") as f:
            f.write("enabled: [inbox]\n")
        self.env = {"ALTA_LIBRARY_ROOT": self.lib, "ALTA_LIBRARY_CONFIG": cfg,
                    "ALTA_LIBRARY_CHANNELS_DIR": os.path.join(self.tmp, "ch"),
                    "ALTA_LIBRARY_STATE": os.path.join(self.tmp, "state")}
        self.assertEqual(run(self.env, "init")[0], 0)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def get_book(self):
        fixture_book(os.path.join(self.lib, "inbox", "test-book.txt"))
        code, out = run(self.env, "get", "test book", "--topic", "strategy", "--slug", "test-book")
        self.assertEqual(code, 0, out)
        return out

    def test_init_idempotent_root_doctor(self):
        self.assertIn("SKIP", run(self.env, "init")[1])
        self.assertEqual(run(self.env, "root"), (0, self.lib + "\n"))
        code, out = run(self.env, "doctor")
        self.assertEqual(code, 0, out)
        self.assertIn(f"OK library at {self.lib}", out)

    def test_get_picks_connector_and_extracts(self):
        out = self.get_book()
        self.assertIn("CHOSEN inbox:", out)
        self.assertNotIn("notes plan", out)
        self.assertTrue(os.path.isfile(os.path.join(self.lib, "books", "test-book", "chapters", "03.txt")))
        self.assertTrue(os.path.isfile(os.path.join(self.lib, "books", "test-book", "book.yaml")))
        code, out = run(self.env, "get", "no such title anywhere", "--topic", "strategy")
        self.assertEqual(code, 2, out)

    def test_get_force_replaces_the_book_and_its_chapters(self):
        for name, word in (("old-book", "old"), ("new-title", "new")):
            with open(os.path.join(self.lib, "inbox", f"{name}.txt"), "w") as f:
                f.write((f"{word} words " * 9 + "\n") * 500)
        chapter = os.path.join(self.lib, "books", "b", "chapters", "01.txt")
        self.assertEqual(run(self.env, "get", "old book", "--topic", "t", "--slug", "b")[0], 0)
        self.assertEqual(run(self.env, "get", "new title", "--topic", "t", "--slug", "b")[0], 2, "another source is refused")
        self.assertIn("old words", open(chapter).read())
        code, out = run(self.env, "get", "new title", "--topic", "t", "--slug", "b", "--force")
        self.assertEqual(code, 0, out)
        self.assertNotIn("old words", open(chapter).read())
        self.assertIn("new", open(os.path.join(self.lib, "books", "b", "book.yaml")).read())

    def test_get_never_takes_another_text_for_the_book(self):
        from library_fetch.channels.base import cand, same_book
        c = lambda title, author="", url="https://example.org/1": cand("x", "1", title, author, url=url)
        asked = [("SPIN Selling", "Neil Rackham"), ("To Sell Is Human: The Surprising Truth About Moving Others", "Daniel H. Pink"),
                 ("Positioning: The Battle for Your Mind", "Al Ries, Jack Trout"), ("How Brands Grow", "Byron Sharp"), ("Yoga: The Iyengar Way", "B. K. S. Iyengar")]
        for title, author in asked:
            for other in (c("Mental health in schools: a manual", "World Health Organization"), c("From the West to the West"),
                          c("Selling health: how brands grow in schools", "Sharp, A."), c("Light on Yoga", "B. K. S. Iyengar"), c("Human selling", "Pink")):
                self.assertFalse(same_book(other, title, author), (title, other["title"]))
            self.assertTrue(same_book(c(title, author), title, author), title)
            self.assertTrue(same_book(c(title.split(":")[0], author.split(" ")[-1]), title, author), title)
        self.assertTrue(same_book(c("The Yoga Sūtras of Patañjali: The Book of the Spiritual Man", "Patañjali"), "The Yoga Sutras", "Patanjali"))
        self.assertTrue(same_book(c("The Yoga Sutras of Patanjali: the Book of the Spiritual Man", "Pata?jali"), "The Yoga Sutras of Patanjali", "Patanjali"))
        self.assertFalse(same_book(c("Who? Me?", "A. Nobody"), "The Yoga Sutras of Patanjali", "Patanjali"))
        self.assertTrue(same_book(c("黃帝內經"), "黃帝內經"))
        self.assertFalse(same_book(c("黃帝八十一難經"), "黃帝內經"))
        self.assertTrue(same_book(c("Microsoft Word - final", "Administrator", "/books/Neil Rackham - SPIN Selling (1988).pdf"), "SPIN Selling", "Neil Rackham"))
        self.assertTrue(same_book(c("spin-selling.pdf", "", "/books/spin-selling.pdf"), "SPIN Selling", "Neil Rackham"))
        fixture_book(os.path.join(self.lib, "inbox", "spin-of-the-selling-rackham-manual.txt"))
        code, out = run(self.env, "get", "The Selling Spin Manual Jones", "--title", "The Selling Spin", "--author", "Jones", "--topic", "sales", "--slug", "jones")
        self.assertEqual(code, 2, out)
        self.assertIn("SKIP 1 results are other texts, not this book", out)
        self.assertFalse(os.path.exists(os.path.join(self.lib, "books", "jones")), out)

    def test_get_a_file_of_the_owner_named_by_its_author_and_title(self):
        name = "Bolesław Prus - Katarynka.txt"
        fixture_book(os.path.join(self.lib, "inbox", name))
        for asked in ("Katarynka Bolesław Prus", "Katarynka Prus", "Katarynka"):
            code, out = run(self.env, "get", asked, "--topic", "tales", "--dry-run")
            self.assertEqual(code, 0, out)
            self.assertIn(f"CHOSEN inbox:{name}", out)
        code, out = run(self.env, "get", "Katarynka", "--topic", "tales")
        self.assertEqual(code, 0, out)
        self.assertIn(f"NEXT set it: alta-library get 'inbox:{name}' --topic tales", out)
        # The command it prints runs as it is, with no search before it.
        slug = next(line.rsplit("-> ", 1)[1] for line in out.splitlines() if line.startswith("CHOSEN"))
        code, out = run(self.env, "get", f"inbox:{name}", "--topic", "tales", "--slug", slug, "--author", "Bolesław Prus")
        self.assertEqual(code, 0, out)
        self.assertIn("author: Bolesław Prus", open(os.path.join(self.lib, "books", slug, "book.yaml"), encoding="utf-8").read())
        # Another book of the same author is another book: refused, and the file is named for the owner to say.
        for asked in ("Lalka Bolesław Prus", "Lalka Prus"):
            code, out = run(self.env, "get", asked, "--topic", "tales", "--dry-run")
            self.assertEqual(code, 2, out)
            self.assertNotIn("CHOSEN", out)
        self.assertIn(f"NEXT if this file of the inbox is the book: alta-library get 'inbox:{name}' --topic tales", out)

    def test_books_looked_for_at_the_same_time_keep_their_own_results(self):
        import subprocess
        names = ["alpha", "bravo", "cargo", "delta", "eagle", "flint"]
        for n in names:
            fixture_book(os.path.join(self.lib, "inbox", f"{n}-story.txt"))
        cmd = lambda n: [sys.executable, "-I", os.path.join(ROOT, "bin", "_run.py"), "alta-library", "get", f"{n} story", "--title", f"{n} story", "--topic", "tales", "--slug", n]
        runs = [subprocess.Popen(cmd(n), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env={**os.environ, **self.env}) for n in names]
        for n, r in zip(names, runs):
            out = r.communicate()[0]
            self.assertEqual(r.returncode, 0, out)
            self.assertIn(f"CHOSEN inbox:{n}-story.txt", out)
        self.assertFalse(os.path.exists(os.path.join(self.tmp, "state", "last-search.json")))

    def test_get_discards_stub(self):
        with open(os.path.join(self.lib, "inbox", "tiny-book.txt"), "w") as f:
            f.write("CHAPTER 1\n\nshort\n")
        code, out = run(self.env, "get", "tiny book", "--topic", "strategy")
        self.assertEqual(code, 2, out)
        self.assertIn("stub", out)
        self.assertFalse(os.path.exists(os.path.join(self.lib, "_sources", "tiny-book")), out)

    def test_get_skips_drm_source_and_keeps_it(self):
        with zipfile.ZipFile(os.path.join(self.lib, "inbox", "locked-book.epub"), "w") as z:
            z.writestr("mimetype", "application/epub+zip")
            z.writestr("META-INF/encryption.xml", "<encryption><EncryptedData/></encryption>")
            z.writestr("OEBPS/ch1.xhtml", "x" * 2000)
        code, out = run(self.env, "get", "locked book", "--topic", "strategy")
        self.assertEqual(code, 2, out)
        self.assertIn("SKIP locked-book-epub DRM-protected: kept for a reader device, no chapters", out)
        src = json.load(open(os.path.join(self.lib, "_sources", "locked-book-epub", "source.json")))
        self.assertTrue(os.path.isfile(os.path.join(self.lib, "_sources", "locked-book-epub", src["file"])), out)
        self.assertFalse(os.path.exists(os.path.join(self.lib, "books", "locked-book-epub", "chapters")), out)

    def test_drm_formats_from_fetch(self):
        from alta_library import get
        from library_fetch.channels.base import DRM_EXTS
        self.assertEqual(get.DRM_FORMATS, {e.lstrip(".") for e in DRM_EXTS})

    def test_get_keeps_existing_source_on_stub(self):
        self.get_book()
        sj = os.path.join(self.lib, "_sources", "test-book", "source.json")
        before = open(sj).read()
        with open(os.path.join(self.lib, "inbox", "tiny-book.txt"), "w") as f:
            f.write("CHAPTER 1\n\nshort\n")
        run(self.env, "get", "tiny book", "--topic", "strategy", "--dry-run")
        code, out = run(self.env, "get", "inbox:tiny-book.txt", "--topic", "strategy", "--slug", "test-book")
        self.assertNotEqual(code, 0, out)
        self.assertEqual(open(sj).read(), before, out)
        self.assertTrue(os.path.isfile(os.path.join(self.lib, "books", "test-book", "chapters", "03.txt")))

    def test_epub_spine_order_titles_and_metadata(self):
        for ncx in (False, True):
            name = "tree-ncx" if ncx else "tree-nav"
            fixture_epub(os.path.join(self.lib, "inbox", f"{name}.epub"), ncx=ncx)
            code, out = run(self.env, "get", "Standing Like a Tree", "--topic", "qigong", "--slug", name)
            self.assertEqual(code, 0, out)
            ch = os.path.join(self.lib, "books", name, "chapters")
            first = open(os.path.join(ch, "01.txt"), encoding="utf-8").read()
            self.assertIn("word3x0", first, "the spine orders the chapters, not the file names")
            self.assertNotIn("x()", first)
            self.assertNotIn("<p>", first)
            index = open(os.path.join(ch, "INDEX.md"), encoding="utf-8").read()
            self.assertIn("| 1 | Chapter 3: Named 3 | 3, Named 3 |", index)
        from library_fetch.channels.inbox import file_meta
        self.assertEqual(file_meta(os.path.join(self.lib, "inbox", "tree-nav.epub")),
                         ("Standing Like a Tree", "A. Author", {"9780000000002"}))


class Formats(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.mkdtemp(); self.env = {"ALTA_LIBRARY_ROOT": os.path.join(self.t, "lib"), "HOME": self.t}

    def tearDown(self):
        shutil.rmtree(self.t)

    def docx(self, path, chapters=3):
        para = lambda text, style="": f'<w:p>{f"""<w:pPr><w:pStyle w:val="{style}"/></w:pPr>""" if style else ""}<w:r><w:t>{text}</w:t></w:r></w:p>'
        body = "".join(para(f"Named {n}", "Heading1") + "".join(para(" ".join(f"w{n}x{i}" for i in range(80))) for _ in range(20)) for n in range(1, chapters + 1))
        with zipfile.ZipFile(path, "w") as z:
            z.writestr("word/document.xml", f'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>{body}</w:body></w:document>')

    def test_docx_is_split_on_its_headings(self):
        f = os.path.join(self.t, "a.docx"); self.docx(f)
        code, out = run(self.env, "extract", f, "--slug", "a")
        self.assertEqual(code, 0, out); self.assertIn("OK a 3 chapters", out); self.assertIn("Named 2", out)

    def test_what_stands_before_a_late_heading_is_read(self):
        f = os.path.join(self.t, "a.txt")
        prose = lambda word, lines: [" ".join([word] * 20)] * lines
        for before, titles in ((400, ["Beginning", "ABOUT THE EXERCISES", "WHAT TO EAT"]), (20, ["ABOUT THE EXERCISES", "WHAT TO EAT"])):
            with open(f, "w") as out:
                out.write("\n".join([*prose("start", before), "ABOUT THE EXERCISES", *prose("middle", 100), "WHAT TO EAT", *prose("end", 100)]))
            code, out = run(self.env, "extract", f, "--slug", "a", "--dry-run")
            self.assertEqual(code, 0, out)
            self.assertEqual([l.split(" ", 3)[3] for l in out.splitlines() if l.startswith("NEW")], titles)
            self.assertEqual("SKIP front/back matter: Front matter" in out, before == 20)

    def test_a_scan_loses_the_heads_its_pages_repeat(self):
        from alta_library.extract import without_running_heads
        pages = [f"THE METHOD\nline {w} of the text\nmore {w}\nend {w}\n{n}" for n, w in enumerate(("one", "two", "three", "four"), 1)]
        got = without_running_heads(pages)
        self.assertEqual(got[0], "THE METHOD\nline one of the text\nmore one\nend one")
        self.assertEqual(got[2], "line three of the text\nmore three\nend three")

    def test_a_sentence_that_starts_with_part_is_not_a_chapter(self):
        from alta_library.extract import split_by_headings
        prose = ["part and share! Again: all is well", "book of the wise, he said", "Part of it is lost"]
        for names in (["THE FIRST BOOK", "THE SECOND BOOK", "THE THIRD BOOK"], ["Chapter 1. Air", "Chapter 2. Water", "Chapter 3. Fire"], ["BOOK I", "BOOK II", "BOOK III"], ["Part One", "Part Two", "Part Three"]):
            text = "\n".join(["INTRODUCTION", "why", *(l for n in names for l in (n, *prose))])
            self.assertEqual([c["title"] for c in split_by_headings(text)], ["INTRODUCTION", *names])

    def test_a_numbered_heading_may_be_a_whole_question(self):
        from alta_library.extract import split_by_headings
        long = "Chapter 2: Why does a person who wants to change keep doing the same thing every day, and what can be done about it from tomorrow morning"
        text = "\n\n".join(h + "\n\n" + "Some words of the lesson. " * 60 for h in ["Chapter 1: Start", long, "Chapter 3: Go on", "Chapter 4: End"])
        self.assertEqual([c["title"] for c in split_by_headings(text)], ["Chapter 1: Start", long[:90], "Chapter 3: Go on", "Chapter 4: End"])
        prose = "\n".join(["Chapter 2 of this book says, at some length, that nothing changes in a day, whatever people were told about it before."] * 5)
        self.assertEqual([c["title"] for c in split_by_headings(prose)], ["Full text"])

    def test_an_introduction_to_a_part_is_kept(self):
        from alta_library.extract import split_by_headings
        text = "INTRODUCTION TO BOOK I\nwhy\nBOOK I\nintroduction to the method, he said\nBOOK II\nb\nBOOK III\nc"
        self.assertEqual([c["title"] for c in split_by_headings(text)], ["INTRODUCTION TO BOOK I", "BOOK I", "BOOK II", "BOOK III"])

    def test_a_directory_that_refuses_is_said(self):
        from library_fetch.channels import open_access
        def refused(*a, **k): raise RuntimeError("403 not allowed")
        kept, open_access.get_json = open_access.get_json, refused
        try:
            ch = open_access.Channel({"sources": ["doab"]})
            self.assertEqual(ch.search("x"), [])
            self.assertIn("doab", ch.errors[0]); self.assertIn("not allowed", ch.errors[0])
        finally:
            open_access.get_json = kept

    def test_a_proofread_text_comes_before_a_raw_scan(self):
        from alta_library.get import rank
        c = lambda ch, conf: {"id": f"{ch}:1", "channel": ch, "downloadable": True, "format": "epub", "confidence": conf}
        self.assertEqual([x["channel"] for x in rank([c("internet_archive", 1.0), c("wikisource", 0.6), c("gutenberg", 1.0)])], ["gutenberg", "wikisource", "internet_archive"])

    def test_a_site_that_says_too_many_requests_is_asked_once_more(self):
        import http.server, threading
        from library_fetch.channels.base import http_get
        asked = []
        class Busy(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                asked.append(1); self.send_response(200 if len(asked) == 2 else 429); self.send_header("Retry-After", "0"); self.end_headers(); self.wfile.write(b"ok")
            def log_message(self, *a): pass
        s = http.server.HTTPServer(("127.0.0.1", 0), Busy); threading.Thread(target=s.serve_forever, daemon=True).start()
        try:
            with http_get(f"http://127.0.0.1:{s.server_port}/") as r:
                self.assertEqual(r.read(), b"ok")
        finally:
            s.shutdown(); s.server_close()
        self.assertEqual(len(asked), 2)

    def test_a_free_book_does_not_lead_to_the_local_network(self):
        from library_fetch.channels import base, open_access
        book = lambda url: {"id": "oa:x", "url": url, "licence": "CC BY 4.0"}
        with tempfile.TemporaryDirectory() as d:
            for url in ("https://127.0.0.1/book.pdf", "https://nas.local/book.pdf"):
                with self.assertRaisesRegex(RuntimeError, "public web"):
                    open_access.Channel({}).fetch(book(url), d)
            for to in ("http://127.0.0.1:8080/admin", "https://192.168.1.1/", "http://example.org/book.pdf"):
                with self.assertRaisesRegex(RuntimeError, "public web"):
                    base._PublicOnly().redirect_request(urllib.request.Request("https://example.org/book"), None, 302, "Found", {}, to)
            self.assertEqual(os.listdir(d), [])

    def test_a_modern_book_marked_free_by_its_uploader_is_not_fetched(self):
        from library_fetch.channels.internet_archive import licence_of
        self.assertEqual(licence_of({"year": 1966, "licenseurl": "http://creativecommons.org/publicdomain/zero/1.0/"}), "")
        self.assertIn("public domain", licence_of({"year": 1912}))

    def test_a_protected_epub_is_said_and_not_read(self):
        f = os.path.join(self.t, "a.epub")
        for method, code in (("http://www.w3.org/2001/04/xmlenc#aes128-cbc", 1), ("http://www.idpf.org/2008/embedding", 0)):
            fixture_epub(f)
            with zipfile.ZipFile(f, "a") as z:
                z.writestr("META-INF/encryption.xml", f'<encryption><EncryptedData><EncryptionMethod Algorithm="{method}"/></EncryptedData></encryption>')
            got, out = run(self.env, "extract", f, "--slug", "a", "--dry-run")
            self.assertEqual(got, code, out); self.assertEqual("FAIL DRM-protected" in out, code == 1)
            from library_fetch.cli import sniff   # what is fetched is said protected by the same rule
            self.assertEqual(sniff(f), "drm-protected" if code else "epub")


if __name__ == "__main__":
    unittest.main()
