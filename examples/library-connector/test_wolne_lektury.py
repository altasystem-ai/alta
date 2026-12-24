"""Offline test of wolne_lektury.py: the network is replaced by small recorded answers.
From the root of the repository:
  PYTHONPATH=modules/library-tools python3 -m unittest examples/library-connector/test_wolne_lektury.py"""
import importlib.util, io, os, unittest
from unittest.mock import patch

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("wolne_lektury", os.path.join(HERE, "wolne_lektury.py"))
wl = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wl)

SITE = "https://wolnelektury.pl"
EMPTY = '<feed xmlns="http://www.w3.org/2005/Atom"></feed>'
FEED = ('<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Studnia i wahadło</title>'
        f"<id>{SITE}/katalog/lektura/studnia-i-wahadlo/</id></entry></feed>")
HEADER = '<utwor><dc:rights xml:lang="pl">{}</dc:rights>'
BOOK = {"title": "Studnia i wahadło", "authors": [{"name": "Edgar Allan Poe"}], "preview": False,
        "url": f"{SITE}/katalog/lektura/studnia-i-wahadlo/", "xml": f"{SITE}/media/book/xml/studnia-i-wahadlo.xml",
        "epub": f"{SITE}/media/book/epub/studnia-i-wahadlo.epub"}


class T(unittest.TestCase):
    def search(self, query, licence="Domena publiczna - Bolesław Leśmian zm. 1937", **book):
        self.asked = []

        def http_get(url, timeout=30, params=None, headers=None):
            if params:
                self.asked.append(params["q"])
                return io.BytesIO((FEED if params["q"] == "Studnia i wahadło" else EMPTY).encode())
            return io.BytesIO(HEADER.format(licence).encode())

        with patch.object(wl, "http_get", http_get), patch.object(wl, "get_json", lambda url, **k: {**BOOK, **book}):
            return wl.Channel().search(query)

    def test_title_and_author(self):
        c, = self.search("Studnia i wahadło Edgar Allan Poe")
        self.assertEqual(len(self.asked), 4)    # the author's three words were dropped one by one
        self.assertEqual((c["id"], c["confidence"], c["downloadable"]), ("wolne_lektury:studnia-i-wahadlo", 1.0, True))
        self.assertTrue(c["licence"].startswith("Domena publiczna"))

    def test_no_open_licence_no_download(self):
        for licence in ("Wszelkie prawa zastrzeżone", " "):
            c, = self.search("Studnia i wahadło", licence=licence)
            self.assertFalse(c["downloadable"])

    def test_preview_is_not_downloadable(self):
        c, = self.search("Studnia i wahadło", preview=True)
        self.assertFalse(c["downloadable"])

    def test_nothing_found(self):
        self.assertEqual(self.search("no such book"), [])
        self.assertEqual(self.search("9780141439518"), [])


if __name__ == "__main__":
    unittest.main()
