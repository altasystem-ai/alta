"""open_access: open-licensed books (CC / public-domain licences) from several sources:
  - DOAB DSpace REST (https://directory.doabooks.org/rest/search). On 2026-11-23 both DOAB and OAPEN
    REST answered "You address is not allowed to access this API" from this Mac, so DOAB may return nothing.
  - WHO IRIS (oa_who_iris.py): DSpace 7 REST, licence from the item record, PDF bitstream. Ids open_access:who-iris:<uuid>
  - PubMed Central Bookshelf OA subset (oa_pmc_books.py): licence from the book XML. Ids open_access:pmc-books:NBK<n>
Sources: config `open_access: {sources: [doab, who_iris, pmc_books]}` (default: all three, in that order).
One failing source never hides the others; `channels` reports each source.
Fallback (the usual path): the agent finds the book with its web tooling (web search on
doabooks.org / oapen.org / publisher OA pages) and calls
  library-fetch get "oa:<direct PDF/EPUB URL>" --licence "<CC licence seen on the page>" --title ... --author ...
A licence is mandatory for this channel: no licence, no download."""
import re
from urllib.parse import quote, urlparse

from . import oa_pmc_books, oa_who_iris
from .base import BaseChannel, cand, download, get_json, http_get, score

DOAB = "https://directory.doabooks.org/rest/search"
SOURCES = ["doab", "who_iris", "pmc_books"]


def md(meta, key):
    return [m.get("value") for m in meta or [] if m.get("key") == key]


class Channel(BaseChannel):
    name = "open_access"
    legal_note = "Open-access books with an explicit open licence (CC-BY etc.) recorded per file."

    def sources(self):
        return [s for s in (self.cfg.get("sources") or SOURCES) if s in SOURCES]

    def source_health(self):
        """[(source, ok, why)] for every configured source (network probe)."""
        out = []
        for s in self.sources():
            try:
                ok, why = {"doab": self.doab_health, "who_iris": oa_who_iris.health, "pmc_books": oa_pmc_books.health}[s]()
            except Exception as e:
                ok, why = False, f"{s} unreachable: {getattr(e, 'code', '')} {str(e)[:80]}"
            out.append((s, ok, why))
        return out

    def health(self):
        hs = self.source_health()
        return any(ok for _, ok, _ in hs), "; ".join(f"{s} {'OK' if ok else 'DOWN'}: {why}" for s, ok, why in hs)

    def doab_health(self):
        with http_get(DOAB + "?query=test&limit=1", 20) as r:
            body = r.read(200).decode("utf-8", "replace")
        if "not allowed" in body:
            return False, "DOAB REST blocks this IP: use web search + oa:<url>"
        return True, "DOAB REST OK"

    def search(self, query):
        res, self.errors = [], []
        for s in self.sources():
            try:
                if s == "doab":
                    res += self.search_doab(query)
                elif s == "who_iris":
                    res += oa_who_iris.search(query, self.name)
                elif s == "pmc_books":
                    res += oa_pmc_books.search(query, self.name)
            except Exception as e:
                self.errors.append(f"{s}: {getattr(e, 'code', '')} {str(e)[:80]}")
        return res

    def search_doab(self, query):
        # A refusal is said by search(), like any other source's: a directory that is out must not pass for "no such book".
        data = get_json(DOAB, params={"query": query, "expand": "metadata,bitstreams", "limit": 10}, timeout=30)
        res = []
        for it in data if isinstance(data, list) else []:
            meta = it.get("metadata") or []
            title = (md(meta, "dc.title") or [it.get("name", "")])[0]
            author = "; ".join(md(meta, "dc.contributor.author"))
            lic = (md(meta, "dc.rights.uri") or md(meta, "dc.rights") or [""])[0]
            links = md(meta, "oapen.identifier.downloadUrl") or md(meta, "dc.identifier.uri")
            url = next((l for l in links if re.search(r"\.(pdf|epub)(\?|$)|/bitstream/", l or "")), "")
            res.append(cand(self.name, it.get("handle") or it.get("uuid"), title, author, fmt="pdf" if url else "page",
                            licence=lic or "unknown", url=url or (links[0] if links else ""),
                            confidence=score(query, title, author), downloadable=bool(url and lic),
                            note="" if url and lic else "open the page and pass the file URL with --licence"))
        return res

    def fetch(self, c, dest):
        if c["id"].startswith(f"{self.name}:{oa_who_iris.PREFIX}:"):
            return oa_who_iris.fetch(c, dest)
        if c["id"].startswith(f"{self.name}:{oa_pmc_books.PREFIX}:"):
            return oa_pmc_books.fetch(c, dest)
        url = c["url"]
        if urlparse(url).scheme != "https":
            raise RuntimeError("open_access needs an https URL")
        if not c.get("licence") or c["licence"] == "unknown":
            raise RuntimeError("open_access needs an explicit licence (--licence)")
        name = urlparse(url).path.rsplit("/", 1)[-1] or "oa-book.pdf"
        if not re.search(r"\.(pdf|epub)$", name, re.I):
            name += ".pdf"
        return download(url, dest, "oa-" + name, public=True)
