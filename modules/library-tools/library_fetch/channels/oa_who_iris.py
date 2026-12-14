"""WHO IRIS source for the open_access channel (not a channel itself: no `Channel` class).
API: DSpace 7 REST at https://iris.who.int/server/api (the old /rest API answers 403).
  search: /discover/search/objects?query=...&dsoType=ITEM  (metadata embedded per hit)
  fetch:  /core/items/<uuid>/bundles?embed=bitstreams -> ORIGINAL bundle -> PDF bitstream /content
Licence comes from the item record (dc.rights.uri, else dc.rights). Recent WHO items carry
CC BY-NC-SA 3.0 IGO; many older items have no licence on record: reported, not downloadable."""
import re

from .base import cand, download, get_json, score

API = "https://iris.who.int/server/api"
PREFIX = "who-iris"


def _vals(meta, key):
    return [v.get("value") for v in (meta or {}).get(key) or [] if v.get("value")]


def licence_of(meta):
    uri = (_vals(meta, "dc.rights.uri") or [""])[0]
    txt = (_vals(meta, "dc.rights") or [""])[0]
    if uri and txt:
        return f"{txt} ({uri})"
    return uri or txt


def health():
    d = get_json(API + "/discover/search/objects", params={"query": "malaria", "size": 1, "dsoType": "ITEM"}, timeout=20)
    n = ((d.get("_embedded") or {}).get("searchResult") or {}).get("page", {}).get("totalElements")
    return True, f"WHO IRIS OK ({n} hits on probe)"


def search(query, channel, size=10):
    d = get_json(API + "/discover/search/objects", params={"query": query, "size": size, "dsoType": "ITEM"}, timeout=30)
    objs = (((d.get("_embedded") or {}).get("searchResult") or {}).get("_embedded") or {}).get("objects") or []
    res = []
    for o in objs:
        it = (o.get("_embedded") or {}).get("indexableObject") or {}
        meta = it.get("metadata") or {}
        uuid, handle = it.get("uuid"), it.get("handle") or ""
        if not uuid:
            continue
        title = (_vals(meta, "dc.title") or [it.get("name", "")])[0]
        author = "; ".join(_vals(meta, "dc.contributor.author"))
        year = None
        m = re.match(r"(\d{4})", (_vals(meta, "dc.date.issued") or [""])[0])
        if m:
            year = int(m.group(1))
        lic = licence_of(meta)
        res.append(cand(channel, f"{PREFIX}:{uuid}", title, author, year, fmt="pdf", licence=lic or "unknown",
                        url=f"https://iris.who.int/handle/{handle}" if handle else f"{API}/core/items/{uuid}",
                        confidence=score(query, title, author), downloadable=bool(lic),
                        note="" if lic else "WHO IRIS: no licence on record, not fetched (check the item page)"))
    return res


def pick_pdf(bundles_json):
    """Return (href, name) of the main PDF in the ORIGINAL bundle, largest first."""
    best = None
    for b in (bundles_json.get("_embedded") or {}).get("bundles") or []:
        if b.get("name") != "ORIGINAL":
            continue
        for s in ((b.get("_embedded") or {}).get("bitstreams") or {}).get("_embedded", {}).get("bitstreams") or []:
            name = s.get("name") or ""
            if name.lower().endswith(".pdf") and (best is None or (s.get("sizeBytes") or 0) > best[2]):
                best = (((s.get("_links") or {}).get("content") or {}).get("href"), name, s.get("sizeBytes") or 0)
    return (best[0], best[1]) if best and best[0] else (None, None)


def fetch(c, dest):
    uuid = c["id"].split(f"{PREFIX}:", 1)[1]
    if not re.fullmatch(r"[0-9a-f-]{36}", uuid):
        raise RuntimeError("bad WHO IRIS item id")
    href, name = pick_pdf(get_json(f"{API}/core/items/{uuid}/bundles", params={"embed": "bitstreams"}, timeout=30))
    if not href or not href.startswith(API + "/"):
        raise RuntimeError("WHO IRIS item has no PDF in its ORIGINAL bundle")
    return download(href, dest, "who-iris-" + name, timeout=300)
