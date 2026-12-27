"""internet_archive: archive.org texts, open downloads only.
Downloadable only when the item is NOT access-restricted (controlled lending) AND its publication year is <= 1929 (US
public domain). A free licence on a later item is only what its uploader ticked, whoever holds the rights: it is reported,
not fetched. When the licence is confirmed on the author's or the publisher's own page, get "oa:<url>" --licence takes it.
Lending-only items are reported as "borrow manually" (not fetched). Open items with an unclear licence
are reported, not fetched."""
import re

from .base import BaseChannel, cand, download, get_json, http_get, is_isbn, score

SEARCH = "https://archive.org/advancedsearch.php"


def licence_of(doc):
    try:
        if int(str(doc.get("year") or "9999")[:4]) <= 1929:
            return "public domain (USA, published 1929 or earlier)"
    except ValueError:
        pass
    return ""


class Channel(BaseChannel):
    name = "internet_archive"
    legal_note = "Open, non-lending items published <= 1929. Lending items: borrow manually."

    def health(self):
        try:
            with http_get(SEARCH + "?q=identifier%3Aalice&fl%5B%5D=identifier&rows=1&output=json", 20) as r:
                return r.status == 200, f"archive.org HTTP {r.status}"
        except Exception as e:
            return False, f"archive.org unreachable: {str(e)[:80]}"

    def search(self, query):
        isbn, d = is_isbn(query)
        q = f"isbn:{d}" if isbn else "(" + " AND ".join(f'"{t}"' for t in re.findall(r"[\w'-]+", query)[:8]) + ")"
        fields = ["identifier", "title", "creator", "year", "licenseurl", "access-restricted-item"]
        data = get_json(SEARCH + "?" + "&".join(f"fl%5B%5D={f}" for f in fields),
                        params={"q": f"{q} AND mediatype:texts", "rows": 10, "output": "json"}, timeout=30)
        res = []
        for doc in (data.get("response") or {}).get("docs") or []:
            creator = doc.get("creator")
            creator = "; ".join(creator) if isinstance(creator, list) else (creator or "")
            restricted = str(doc.get("access-restricted-item")).lower() == "true"
            lic = licence_of(doc)
            note = "borrow manually (controlled lending)" if restricted else ("" if lic else "marked free by its uploader: confirm it with the author or the publisher" if doc.get("licenseurl") else "open but licence unclear: verify manually")
            res.append(cand(self.name, doc["identifier"], doc.get("title"), creator, doc.get("year"), fmt="epub|pdf|txt",
                            licence=lic or ("lending only" if restricted else "unknown"),
                            url=f"https://archive.org/details/{doc['identifier']}",
                            confidence=1.0 if isbn else score(query, doc.get("title"), creator),
                            downloadable=(not restricted) and bool(lic), note=note))
        return res

    def fetch(self, c, dest):
        ident = c["id"].split(":", 1)[1]
        meta = get_json(f"https://archive.org/metadata/{ident}", timeout=30)
        if str((meta.get("metadata") or {}).get("access-restricted-item")).lower() == "true":
            raise RuntimeError("item is lending-only: borrow manually")
        files = meta.get("files") or []
        pick = None
        for want in (".epub", "_djvu.txt", ".pdf", ".txt"):
            pick = next((f["name"] for f in files if f.get("name", "").lower().endswith(want)
                         and f.get("private") != "true"), None)
            if pick:
                break
        if not pick:
            raise RuntimeError("no open epub/pdf/txt file in this item")
        from urllib.parse import quote
        ext = pick.rsplit(".", 1)[1].lower()
        return download(f"https://archive.org/download/{ident}/{quote(pick)}", dest, f"ia-{ident}.{ext}")
