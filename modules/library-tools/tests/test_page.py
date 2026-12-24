"""alta-library page, offline: the article is kept without its menus, cut at its headings; a page behind a subscription,
an empty one and an address of the local network are refused and leave nothing."""
import json, os, sys, tempfile, unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from test_library import run  # noqa: E402

WORDS = " ".join(f"word{i}" for i in range(700))
PAGE = f"""<html><head><title>T</title><style>p{{}}</style></head><body><nav><li>Menu</li></nav><article><h1>On | tests</h1>
<p>Start <b>small</b>.</p><ul><li><p>one rule</p></li></ul><pre>if a:\n    b()</pre><img src=x alt="a pyramid"><h2>Unit</h2><p>{WORDS}</p>
<h2>Service</h2><p>{WORDS}</p><table><tr><th>Kind</th><td>Cost</td></tr></table><h2>End</h2><p>Last words.</p></article><footer>Cookies <a rel="license" href="https://creativecommons.org/licenses/by-nc-nd/4.0/">CC</a></footer><script>x()</script></body></html>"""


class Page(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory()
        self.addCleanup(self.t.cleanup)
        self.lib = os.path.join(self.t.name, "library")
        self.env = {"HOME": self.t.name, "ALTA_LIBRARY_ROOT": self.lib}

    def keep(self, body, *more):
        # The network is the only thing replaced: the module is loaded afresh by run().
        import urllib.request
        class Answer:
            headers = {"Content-Type": "text/html; charset=utf-8"}
            def __init__(self, url=""): self.url = url
            def read(self, n): return (body(self.url) if callable(body) else body).encode()
            def __enter__(self): return self
            def __exit__(self, *a): pass
        with mock.patch.object(urllib.request.OpenerDirector, "open", lambda self, r, *a, **k: Answer(r.full_url)), \
                mock.patch("socket.getaddrinfo", lambda *a, **k: [(0, 0, 0, "", ("93.184.216.34", 443))]):
            return run(self.env, "page", "https://example.org/guide/tests", "--slug", "tests", *more)

    def text(self, name):
        with open(os.path.join(self.lib, "books/tests/chapters", name), encoding="utf-8") as f:
            return f.read()

    def test_the_article_is_kept_without_what_is_around_it(self):
        code, out = self.keep(PAGE, "--author", "A. Tester")
        self.assertEqual(code, 0, out)
        first = self.text("01.txt")
        self.assertTrue(first.startswith("On | tests\n\nStart small .\n\n- one rule\n\nif a:\n    b()\n\n[image: a pyramid]\n\nUnit"), first[:200])
        self.assertEqual(first.count("one rule"), 1)
        self.assertIn("Kind | Cost", first)
        for f in ("01.txt", "02.txt"):
            for no in ("Menu", "Cookies", "x()"):
                self.assertNotIn(no, self.text(f))
        self.assertIn("| 2 | End | End | 02.txt |", self.text("INDEX.md"))
        self.assertIn("| 1 | On / tests |", self.text("INDEX.md"))
        with open(os.path.join(self.lib, "_sources/tests/source.json"), encoding="utf-8") as f:
            kept = json.load(f)
        self.assertEqual((kept["origin"], kept["licence"]), ("https://example.org/guide/tests", "CC BY-NC-ND 4.0"))

    def test_what_cannot_be_read_is_said_and_leaves_nothing(self):
        paid = PAGE.replace("</head>", '<script type="application/ld+json">{"isAccessibleForFree": false}</script></head>')
        for body, why in ((paid, "REASON the page is behind a subscription"), ("<p>Turn on JavaScript</p>", "REASON almost no text on the page")):
            code, out = self.keep(body)
            self.assertEqual(code, 2, out); self.assertIn(why, out)
            self.assertFalse(os.path.exists(os.path.join(self.lib, "books/tests")))

    def test_a_contents_page_leads_to_its_parts(self):
        part = lambda n: f"<article><h1>Guide</h1><h1>Part {n}</h1><p>{WORDS}</p></article>"
        index = '<h1>Guide</h1><a href="one.html#a">1</a><a href="one.html">1</a><a href="two.html">2</a><a href="/other">x</a><a href="https://else.org/guide/z">z</a>'
        code, out = self.keep(lambda url: index if url.endswith("/tests") else part(url[-8:-5]))
        self.assertEqual(code, 0, out)
        self.assertIn("| 2 | Part one | Part one | 02.txt |", self.text("INDEX.md")); self.assertIn("| 3 | Part two |", self.text("INDEX.md"))
        self.assertTrue(self.text("03.txt").startswith("Guide\n\nPart two"))
        with open(os.path.join(self.lib, "_sources/tests/source.json"), encoding="utf-8") as f:
            self.assertEqual(json.load(f)["parts"], ["https://example.org/guide/one.html", "https://example.org/guide/two.html"])

    def test_the_contents_of_a_whole_site_are_not_followed(self):
        links = "".join(f'<a href="p{n}.html">{n}</a>' for n in range(11))
        code, out = self.keep(links)
        self.assertEqual(code, 2, out); self.assertIn("almost no text", out)

    def test_an_address_of_the_local_network_is_not_opened(self):
        self.assertEqual(run(self.env, "page", "http://example.org/", "--slug", "x")[0], 1)
        self.assertEqual(run(self.env, "page", "https://127.0.0.1/", "--slug", "x")[0], 1)
        with mock.patch("socket.getaddrinfo", lambda *a, **k: [(0, 0, 0, "", ("192.168.1.4", 443))]):
            code, out = run(self.env, "page", "https://router.example.org/", "--slug", "x")
        self.assertEqual(code, 2, out); self.assertIn("not one of the public web", out)


if __name__ == "__main__":
    unittest.main()
