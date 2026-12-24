"""wikisource: public-domain texts on Wikisource (any language edition), exported as EPUB by WS Export
(https://ws-export.wmcloud.org, the Wikimedia tool that bundles a work and its subpages).
search: MediaWiki search on the configured editions (wikisource: {langs: [en, fr, zh]}).
get without a prior search: library-fetch get "wikisource:<lang>:<Page title>" --topic T --slug S
Licence: Wikisource only hosts public-domain or freely licensed texts; the page's own licence template
(PD-old, CC BY-SA for translations) is the reference and is recorded as such.
Pick the work's ROOT page (the one linking its volumes, e.g. zh "黃帝內經", whose subpages are
"黃帝內經/素問第一卷"...): a redirect or link-only page exports as a near-empty EPUB. After extraction,
check chapters/INDEX.md word counts (seen 2026-11-23: zh "靈樞經" is a link page, 1.6K characters)."""
import re
from urllib.parse import quote

from .base import BaseChannel, cand, download, get_json, http_get, is_isbn, score

LICENCE = "public domain or free licence (Wikisource; see the page licence template)"


class Channel(BaseChannel):
    name = "wikisource"
    legal_note = "Public-domain / freely licensed texts only (Wikisource policy). Translations may be CC BY-SA: keep attribution."

    def langs(self):
        return self.cfg.get("langs") or ["en", "fr", "zh"]

    def health(self):
        try:
            with http_get("https://ws-export.wmcloud.org/", 20) as r:
                return r.status == 200, f"WS Export HTTP {r.status}"
        except Exception as e:
            return False, f"WS Export unreachable: {str(e)[:80]}"

    def search(self, query):
        if is_isbn(query)[0]:
            return []
        res = []
        for lang in self.langs():
            data = get_json(f"https://{lang}.wikisource.org/w/api.php",
                            params={"action": "query", "list": "search", "srsearch": query, "srnamespace": 0,
                                    "srlimit": 5, "format": "json"}, timeout=30)
            for h in (data.get("query") or {}).get("search") or []:
                res.append(self.from_id(f"wikisource:{lang}:{h['title']}", conf=score(query, h["title"])))
        return res

    def from_id(self, ref, conf=1.0):
        m = re.fullmatch(r"wikisource:([a-z-]{2,12}):(.+)", ref)
        if not m:
            return None
        lang, title = m.groups()
        return cand(self.name, f"{lang}:{title}", title, fmt="epub", licence=LICENCE,
                    url=f"https://{lang}.wikisource.org/wiki/{quote(title.replace(' ', '_'))}",
                    confidence=conf, downloadable=True)

    def fetch(self, c, dest):
        lang, title = c["id"].split(":", 2)[1:]
        url = f"https://ws-export.wmcloud.org/?format=epub&lang={lang}&page={quote(title.replace(' ', '_'))}"
        return download(url, dest, f"wikisource-{lang}.epub", timeout=300)
