"""wolne_lektury: books of Wolne Lektury (https://wolnelektury.pl), a Polish online library.
Every book is in the public domain or under a free licence. No account, no key.
Search: the OPDS feed the site declares in /static/opensearch.xml. Record: the JSON API (/api/).
Licence: read for each book in the header of its source file. No licence read, no download.
Config (optional): wolne_lektury: {limit: 5}   # books read in full for each search"""
import html, re
import xml.etree.ElementTree as ET
from urllib.parse import quote

from library_fetch.channels.base import BaseChannel, cand, download, get_json, http_get, is_isbn, score

SITE = "https://wolnelektury.pl"
ATOM = "{http://www.w3.org/2005/Atom}"
OPEN = ("domena publiczna", "licencja wolnej sztuki", "creative commons")


class Channel(BaseChannel):
    name = "wolne_lektury"
    legal_note = "Public-domain and freely licensed books in Polish; the licence is read for each book."

    def available(self):                        # offline: nothing to configure
        return True, "no key needed"

    def health(self):                           # one small request
        with http_get(SITE + "/static/opensearch.xml", 20) as r:
            return r.status == 200, f"wolnelektury.pl HTTP {r.status}"

    def search(self, query):
        if is_isbn(query)[0]:                   # this feed has no ISBN search
            return []
        # The feed matches titles only, and the query is "<title> <author>": drop the last words until it answers.
        words = query.split()
        for n in range(len(words), max(len(words) - 4, 0), -1):
            slugs = self.slugs(" ".join(words[:n]))
            if slugs:
                break
        else:
            return []
        found = [self.record(s, query) for s in slugs[:int(self.cfg.get("limit", 5))]]
        return sorted(found, key=lambda c: -c["confidence"])

    def slugs(self, title):
        with http_get(SITE + "/opds/search/", params={"q": title}) as r:
            feed = ET.fromstring(r.read(5 * 1024 * 1024))
        ids = [e.findtext(ATOM + "id", "").strip() for e in feed.iter(ATOM + "entry")]
        return [i.rstrip("/").rsplit("/", 1)[-1] for i in ids if "/katalog/lektura/" in i]

    def record(self, slug, query=""):
        book = get_json(f"{SITE}/api/books/{quote(slug)}/")
        title, author = book["title"], "; ".join(a["name"] for a in book["authors"])
        licence, epub = self.licence(book.get("xml")), book.get("epub") or ""
        if book.get("preview"):
            note = "preview, not published yet"
        elif not licence.lower().startswith(OPEN):
            note = "no open licence read"
        else:
            note = "" if epub else "no EPUB"
        return cand(self.name, slug, title, author, fmt="epub", licence=licence or "unknown", url=epub or book["url"],
                    confidence=score(query, title, author) if query else 1.0, downloadable=not note, note=note)

    def licence(self, url):                     # <dc:rights> is in the first lines of the source file
        if not url:
            return ""
        with http_get(url) as r:
            head = r.read(16384).decode("utf-8", "replace")
        m = re.search(r"<dc:rights(?:\s[^>]*)?>([^<]+)<", head)
        return html.unescape(m.group(1)).strip() if m else ""

    def from_id(self, candidate_id):            # `get wolne_lektury:<slug>` without a search first
        return self.record(candidate_id.split(":", 1)[1])

    def fetch(self, candidate, dest):           # ONE file into dest, return its path
        slug = candidate["id"].split(":", 1)[1]
        return download(candidate["url"], dest, f"wolne-lektury-{slug}.epub")
