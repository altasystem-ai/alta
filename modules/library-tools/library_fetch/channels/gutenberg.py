"""gutenberg: Project Gutenberg public-domain books via the Gutendex API (https://gutendex.com).
Only books with copyright == false (public domain in the USA). EPUB preferred, then plain text.
Gutendex can be slow (>60 s); the timeout is configurable (gutenberg: {timeout: 30}), then the fallback is used.
Fallback: when Gutendex fails (down, 503, timeout, bad JSON) search uses the Internet Archive mirror of
Project Gutenberg (archive.org collection "gutenberg", open items only). Those candidates have ids
gutenberg:ia-<identifier> and a note saying the fallback was used. Disable with gutenberg: {fallback: false}.
No ISBN search (Gutenberg has no ISBNs): give title + author."""
import re
from urllib.parse import quote

from .base import BaseChannel, cand, download, get_json, http_get, is_isbn, score

API = "https://gutendex.com/books"
IA_SEARCH = "https://archive.org/advancedsearch.php"
IA_LICENCE = "public domain (USA), Project Gutenberg (Internet Archive mirror)"


class Channel(BaseChannel):
    name = "gutenberg"
    legal_note = "Public domain in the USA only (copyright: false). Check local law for the reader's country."

    def health(self):
        try:
            with http_get("https://www.gutenberg.org/", 20) as r:
                return r.status == 200, f"gutenberg.org HTTP {r.status}"
        except Exception as e:
            primary = f"gutenberg.org unreachable: {getattr(e, 'code', '')} {str(e)[:80]}"
        if self.cfg.get("fallback", True) is False:
            return False, primary
        try:
            with http_get(IA_SEARCH + "?q=collection%3Agutenberg&fl%5B%5D=identifier&rows=1&output=json", 20) as r:
                return r.status == 200, f"{primary}; fallback Internet Archive Gutenberg mirror HTTP {r.status}"
        except Exception as e:
            return False, f"{primary}; fallback archive.org unreachable: {str(e)[:60]}"

    def search(self, query):
        if is_isbn(query)[0]:
            return []
        try:
            data = get_json(API, timeout=int(self.cfg.get("timeout", 30)), params={"search": query})
            if not isinstance(data, dict) or "results" not in data:
                raise RuntimeError("unexpected Gutendex answer")
        except Exception as e:
            if self.cfg.get("fallback", True) is False:
                raise
            return self.search_ia(query, f"{getattr(e, 'code', '')} {str(e)[:60]}".strip())
        res = []
        for b in (data.get("results") or [])[:10]:
            fm = b.get("formats") or {}
            url = fm.get("application/epub+zip") or next((v for k, v in fm.items() if k.startswith("text/plain")), "")
            author = "; ".join(a.get("name", "") for a in b.get("authors") or [])
            pd = b.get("copyright") is False
            res.append(cand(self.name, b["id"], b.get("title"), author, fmt="epub" if "epub" in url else "txt",
                            licence="public domain (USA), Project Gutenberg" if pd else "copyrighted on Gutenberg",
                            url=url, confidence=score(query, b.get("title"), author), downloadable=pd and bool(url),
                            note="" if pd else "copyright flag set: not fetched"))
        return res

    def search_ia(self, query, why=""):
        """Fallback: Project Gutenberg books mirrored in archive.org's `gutenberg` collection."""
        terms = re.findall(r"[\w'-]+", query)[:8]
        if not terms:
            return []
        q = "collection:gutenberg AND mediatype:texts AND (" + " AND ".join(f'"{t}"' for t in terms) + ")"
        fields = ["identifier", "title", "creator", "year", "access-restricted-item"]
        data = get_json(IA_SEARCH + "?" + "&".join(f"fl%5B%5D={f}" for f in fields),
                        params={"q": q, "rows": 10, "output": "json"}, timeout=30)
        res = []
        for doc in (data.get("response") or {}).get("docs") or []:
            creator = doc.get("creator")
            creator = "; ".join(creator) if isinstance(creator, list) else (creator or "")
            restricted = str(doc.get("access-restricted-item")).lower() == "true"
            res.append(cand(self.name, "ia-" + doc["identifier"], doc.get("title"), creator, doc.get("year"),
                            fmt="epub|txt", licence="lending only" if restricted else IA_LICENCE,
                            url=f"https://archive.org/details/{doc['identifier']}",
                            confidence=score(query, doc.get("title"), creator), downloadable=not restricted,
                            note=f"via Internet Archive Gutenberg mirror (Gutendex failed: {why})"))
        return res

    def fetch(self, c, dest):
        native = c["id"].split(":", 1)[1]
        if native.startswith("ia-"):
            return self.fetch_ia(native[3:], dest)
        ext = "epub" if c["format"] == "epub" else "txt"
        return download(c["url"], dest, f"gutenberg-{native}.{ext}")

    def fetch_ia(self, ident, dest):
        if not re.fullmatch(r"[A-Za-z0-9._-]+", ident):
            raise RuntimeError("bad archive.org identifier")
        meta = get_json(f"https://archive.org/metadata/{ident}", timeout=30)
        md = meta.get("metadata") or {}
        if str(md.get("access-restricted-item")).lower() == "true":
            raise RuntimeError("item is lending-only")
        coll = md.get("collection")
        if "gutenberg" not in (coll if isinstance(coll, list) else [coll]):
            raise RuntimeError("item is not in the archive.org gutenberg collection")
        files = [f for f in meta.get("files") or [] if f.get("private") != "true"]
        for want in (".epub", ".txt"):
            pick = next((f["name"] for f in files if f.get("name", "").lower().endswith(want)
                         and not f["name"].lower().endswith("_djvu.txt")), None)
            if pick:
                return download(f"https://archive.org/download/{ident}/{quote(pick)}", dest,
                                f"gutenberg-ia-{ident}.{want[1:]}")
        raise RuntimeError("no epub/txt file in this archive.org Gutenberg item")
