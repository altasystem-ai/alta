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

    def keep(self, body, *more, kind="text/html; charset=utf-8", url="https://example.org/guide/tests", cut=False):
        # The network is the only thing replaced: the module is loaded afresh by run().
        import urllib.request
        class Answer:
            headers = {"Content-Type": kind}
            def __init__(self, url=""): self.url = url
            def read(self, n):
                said = body(self.url) if callable(body) else body
                if isinstance(said, Exception): raise said
                return said if isinstance(said, bytes) else said.encode()
            def __enter__(self): return self
            def __exit__(self, *a): pass
        with mock.patch.object(urllib.request.OpenerDirector, "open", lambda self, r, *a, **k: Answer(r.full_url)), \
                mock.patch("socket.getaddrinfo", lambda *a, **k: [(0, 0, 0, "", ("93.184.216.34", 443))]), \
                mock.patch.dict(os.environ, {"https_proxy": "", "HTTPS_PROXY": ""}), \
                mock.patch("socket.create_connection", side_effect=OSError("unreachable") if cut else None):
            return run(self.env, "page", url, "--slug", "tests", *more)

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

    def test_with_no_network_nothing_is_said_of_the_page(self):
        code, out = self.keep(OSError("unreachable"), cut=True)
        self.assertEqual((code, "REASON" in out), (3, False), out)
        self.assertIn("OFFLINE ", out)

    def test_a_contents_page_leads_to_its_parts(self):
        part = lambda n: f"<article><h1>Guide</h1><h1>Part {n}</h1><p>{WORDS}</p></article>"
        index = '<h1>Guide</h1><a href="one.html#a">1</a><a href="one.html">1</a><a href="two.html">2</a><a href="/other">x</a><a href="https://else.org/guide/z">z</a>'
        code, out = self.keep(lambda url: index if url.endswith("/tests") else part(url[-8:-5]))
        self.assertEqual(code, 0, out)
        self.assertIn("| 2 | Part one | Part one | 02.txt |", self.text("INDEX.md")); self.assertIn("| 3 | Part two |", self.text("INDEX.md"))
        self.assertTrue(self.text("03.txt").startswith("Guide\n\nPart two"))
        with open(os.path.join(self.lib, "_sources/tests/source.json"), encoding="utf-8") as f:
            self.assertEqual(json.load(f)["parts"], ["https://example.org/guide/one.html", "https://example.org/guide/two.html"])

    def test_a_part_that_cannot_be_read_is_said(self):
        site = lambda url: f'<h1>Guide</h1><a href="one.html">One</a><a href="two.html">Two</a>' if url.endswith("/tests") else \
            OSError("refused") if "two" in url else f"<h1>One</h1><p>{WORDS}</p>"
        code, out = self.keep(site)
        self.assertEqual(code, 0, out)
        self.assertIn("Missing, not read: https://example.org/guide/two.html (the page did not open", self.text("INDEX.md"))
        with open(os.path.join(self.lib, "_sources/tests/source.json"), encoding="utf-8") as f:
            self.assertEqual([m["url"] for m in json.load(f)["missing"]], ["https://example.org/guide/two.html"])

    def test_a_short_post_is_not_filled_with_what_the_site_links_to(self):
        post = f'<nav><a href="about">About</a></nav><article><h1>Breath</h1><p>{" ".join(WORDS.split()[:60])} <a href="more">see also</a></p></article><footer><a href="crypto">Crypto tips</a></footer>'
        code, out = self.keep(lambda url: post if url.endswith("/tests") else f"<h1>Other</h1><p>{WORDS}</p>")
        self.assertEqual(code, 2, out); self.assertIn("almost no text", out)

    def test_no_word_of_the_article_is_lost(self):
        body = f"""<body><header>Site</header><main><h1>Breath holding</h1><p>{WORDS}</p><aside><p>Never when pregnant.</p></aside>
<aside><a href="/a">Read this too</a></aside><h2><button>Who must not</button></h2><div>People with <b>high</b> pressure.<br><br>Stop when dizzy.</div>
<div><a href="/b">Share it</a></div><!-- a note --></main></body>"""
        code, out = self.keep(body)
        self.assertEqual(code, 0, out)
        kept = self.text("01.txt")
        self.assertTrue(kept.endswith("Never when pregnant.\n\nWho must not\n\nPeople with high pressure.\n\nStop when dizzy.\n"), kept[-200:])
        for no in ("Read this too", "Share it", "a note", "Site"):
            self.assertNotIn(no, kept)

    def test_two_articles_of_one_page_are_both_kept(self):
        code, out = self.keep(f"<article><h1>For</h1><p>{WORDS}</p></article><article><h1>Against</h1><p>{WORDS} no</p></article>")
        self.assertEqual(code, 0, out); self.assertIn("For\n\n", self.text("01.txt")); self.assertIn("Against", self.text("01.txt"))

    def test_the_encoding_said_by_the_site_is_used(self):
        code, out = self.keep(f"<h1>Дыхание</h1><p>{'здоровье ' * 250}</p>".encode("cp1251"), kind="text/html; charset=windows-1251")
        self.assertEqual(code, 0, out); self.assertTrue(self.text("01.txt").startswith("Дыхание\n\nздоровье"))

    def test_an_answer_cut_on_the_way_is_said(self):
        import http.client
        code, out = self.keep(http.client.IncompleteRead(b"x", 10))
        self.assertEqual(code, 2, out); self.assertIn("REASON the page did not open", out)

    def test_another_address_under_the_same_name_is_not_said_to_be_kept(self):
        self.keep(PAGE)
        self.assertEqual(self.keep(PAGE)[0], 0)
        code, out = self.keep(PAGE, url="https://else.org/a")
        self.assertEqual(code, 1, out); self.assertIn("another source (https://example.org/guide/tests)", out)

    def test_the_contents_of_a_whole_site_are_not_followed(self):
        links = "".join(f'<a href="p{n}.html">{n}</a>' for n in range(11))
        code, out = self.keep(links)
        self.assertEqual(code, 2, out); self.assertIn("almost no text", out)

    def test_an_address_of_the_local_network_is_not_opened(self):
        self.assertEqual(run(self.env, "page", "http://example.org/", "--slug", "x")[0], 1)
        self.assertEqual(run(self.env, "page", "https://127.0.0.1/", "--slug", "x")[0], 1)
        # The machine is online, whatever the one that runs this test is: only the name leads to the local network.
        with mock.patch("socket.getaddrinfo", lambda *a, **k: [(0, 0, 0, "", ("192.168.1.4", 443))]), \
                mock.patch.dict(os.environ, {"https_proxy": "", "HTTPS_PROXY": ""}), \
                mock.patch("socket.create_connection"):
            code, out = run(self.env, "page", "https://router.example.org/", "--slug", "x")
        self.assertEqual(code, 2, out); self.assertIn("not one of the public web", out)


if __name__ == "__main__":
    unittest.main()
