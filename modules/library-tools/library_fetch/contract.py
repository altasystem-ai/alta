"""Connector contract test: `library-fetch contract <connector.py> [--query Q] [--live] [--fetch]`.

Static (always, no network): file name, class Channel subclassing BaseChannel, name == file name,
bool network, callable available/search/fetch, available() returns (bool, str),
purchase() overridden only together with a price-aware search.
--live --query Q: runs search(Q) for real and validates every candidate dict.
--fetch: also fetches the first free downloadable candidate into a temp dir and checks the file
(inside dest, non-empty, not HTML). Never calls purchase().
Exit 0 when every check passes, 1 otherwise."""
import inspect, os, re, tempfile

from library_fetch.channels.base import BaseChannel

KEYS = {"id": str, "channel": str, "title": str, "author": str, "format": str, "licence": str, "url": str,
        "confidence": (int, float), "downloadable": bool, "note": str}
RESULTS = []


def check(name, cond, detail=""):
    RESULTS.append(bool(cond))
    print(f"{'OK' if cond else 'FAIL'} {name}{' (' + str(detail)[:160] + ')' if detail and not cond else ''}")
    return bool(cond)


def check_candidate(c, ch):
    errs = []
    for k, t in KEYS.items():
        if k not in c:
            errs.append(f"missing {k}")
        elif not isinstance(c[k], t):
            errs.append(f"{k} has type {type(c[k]).__name__}")
    if isinstance(c.get("id"), str) and not c["id"].startswith(f"{ch.name}:"):
        errs.append(f"id must start with '{ch.name}:'")
    if c.get("channel") != ch.name:
        errs.append("channel must equal Channel.name")
    if isinstance(c.get("confidence"), (int, float)) and not 0 <= c["confidence"] <= 1:
        errs.append("confidence outside 0..1")
    if "year" in c and c["year"] is not None and not isinstance(c["year"], (int, str)):
        errs.append("year must be int, str or None")
    p = c.get("price")
    if p is not None:
        if not (isinstance(p, dict) and isinstance(p.get("amount"), (int, float)) and re.fullmatch(r"[A-Z]{3}", str(p.get("currency", "")))):
            errs.append("price must be {amount: number, currency: 'EUR'|'USD'|...}")
        if not c.get("requires_purchase"):
            errs.append("a priced candidate must set requires_purchase=True (use cand(..., price=...))")
    if c.get("downloadable") and not c.get("licence"):
        errs.append("downloadable candidate without licence text")
    return errs


def run(path, query=None, live=False, do_fetch=False):
    RESULTS.clear()
    path = os.path.abspath(path)
    name = os.path.splitext(os.path.basename(path))[0]
    check("file exists", os.path.isfile(path), path)
    if not RESULTS[-1]:
        return 1
    check("file name is lowercase snake_case", re.fullmatch(r"[a-z][a-z0-9_]*", name), name)
    try:
        from library_fetch.cli import load_config, load_file
        try:
            cfg = load_config()[0].get(name) or {}
        except Exception:
            cfg = {}
        ch = load_file(path, cfg)  # uses this connector's section of the config, if any
        check("module loads and defines Channel(cfg, library)", True)
    except Exception as e:
        check("module loads and defines Channel(cfg, library)", False, f"{type(e).__name__}: {e}")
        print("FAIL contract: 0 further checks possible"); return 1
    check("Channel subclasses BaseChannel", isinstance(ch, BaseChannel))
    check("Channel.name equals the file name", ch.name == name, f"name={ch.name!r} file={name!r}")
    check("network is a bool", isinstance(ch.network, bool))
    for m in ("available", "search", "fetch"):
        check(f"{m}() is callable", callable(getattr(ch, m, None)))
    check("fetch() is implemented (not the BaseChannel stub)", type(ch).fetch is not BaseChannel.fetch)
    sells = type(ch).purchase is not BaseChannel.purchase
    if sells:
        sig = inspect.signature(ch.purchase)
        check("purchase(candidate, dest, max_price) signature", list(sig.parameters)[:3] == ["candidate", "dest", "max_price"],
              str(sig))
    try:
        av = ch.available()
        check("available() returns (bool, str) without network", isinstance(av, tuple) and len(av) == 2
              and isinstance(av[0], bool) and isinstance(av[1], str), repr(av))
    except Exception as e:
        check("available() returns (bool, str) without network", False, e); av = (False, "")
    if live:
        if not check("--live needs --query", bool(query)):
            return finish()
        if not av[0]:
            check(f"available() is True for the live test ({av[1]})", False); return finish()
        try:
            res = ch.search(query)
            check("search() returns a list", isinstance(res, list), type(res).__name__)
        except Exception as e:
            check("search() runs", False, f"{type(e).__name__}: {e}"); return finish()
        print(f"OK search returned {len(res)} candidates")
        for c in res[:50]:
            errs = check_candidate(c, ch) if isinstance(c, dict) else ["not a dict"]
            check(f"candidate {str(c.get('id') if isinstance(c, dict) else c)[:60]} is valid", not errs, "; ".join(errs))
        if any(isinstance(c, dict) and c.get("price") is not None for c in res):
            check("paid candidates come from a channel that implements purchase()", sells)
        if do_fetch:
            free = [c for c in res if isinstance(c, dict) and c.get("downloadable") and c.get("price") is None
                    and not c.get("requires_purchase")]
            if not free:
                print("WARN no free downloadable candidate to fetch for this query")
            else:
                with tempfile.TemporaryDirectory(prefix="library-fetch-contract-") as tmp:
                    dest = os.path.join(tmp, "dest")
                    try:
                        out = ch.fetch(free[0], dest)
                        ok_in = isinstance(out, str) and os.path.realpath(out).startswith(os.path.realpath(dest) + os.sep)
                        check("fetch() returns a path inside dest", ok_in, out)
                        if ok_in:
                            from library_fetch.cli import sniff
                            kind = sniff(out)
                            check("fetched file is non-empty", os.path.getsize(out) > 0)
                            check("fetched file is a book (pdf/epub/txt or DRM-protected), not html/unknown", kind in ("pdf", "epub", "txt", "drm-protected"), kind)
                        outside = [f for f in os.listdir(tmp) if f != "dest"]
                        check("fetch() wrote nothing outside dest", not outside, outside)
                    except Exception as e:
                        check("fetch() runs", False, f"{type(e).__name__}: {e}")
    return finish()


def finish():
    fails = RESULTS.count(False)
    print(f"{'FAIL' if fails else 'OK'} contract: {len(RESULTS) - fails}/{len(RESULTS)} passed")
    return 1 if fails else 0
