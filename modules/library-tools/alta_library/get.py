"""alta-library get: "give me book X". The module picks the connector, the agent never does.

alta-library get "<title> <author>"|<isbn>|<candidate-id>|oa:<url> --topic T [--slug S] [--channel C]
                 [--title T --author A] [--licence L] [--min-words N] [--min-total N] [--no-extract] [--force] [--dry-run]
--title/--author override what the source records in books/<slug>/book.yaml (some sources omit the author).
1. Search every enabled connector of alta-library-fetch (or use the given candidate id).
2. Keep the candidates that are the book asked for (--title and --author say it best): a text that only shares words
   with it is never saved in its place. Rank the free, downloadable ones: a proofread text before a raw scan, then confidence, then whole works before sub-pages, then EPUB > TXT > PDF.
3. Fetch the best one into _sources/<slug>/ (library-fetch get), split it into chapters (alta-library extract).
   A slug that already holds another source is refused by library-fetch (pass --force, or --slug, to change that).
   A result under --min-total words (default 3000) is a link or stub page: the next candidate is tried (3 at most).
   Its _sources/<slug>/ is removed only if this run created it; an existing source is never deleted.
4. Write books/<slug>/book.yaml. Paid or lending-only books are reported (NEEDS_PURCHASE / BORROW), never bought.
Exit 0 ok, 1 error, 2 no downloadable copy found."""
import atexit, contextlib, io, json, os, re, shlex, shutil, subprocess, sys, tempfile

import yaml

from library_fetch.channels.base import DRM_EXTS, is_isbn, main_title, same_book, words, TITLE_BREAK

from alta_library import extract
from alta_library.paths import LIBRARY, fetch_argv

FMT_RANK = {"epub": 0, "txt": 1, "epub|txt": 1, "pdf": 2}
# single source of truth: the DRM store extensions of alta-library-fetch, without the dot
DRM_FORMATS = frozenset(e.lstrip(".") for e in DRM_EXTS)


def fetch_cli(*args, search=None):
    """Run library-fetch (alta-library-fetch) with the same interpreter and environment. `search`: the file that holds
    the results of this run's own search, so that books looked for at the same time never read each other's."""
    env = {**os.environ, **({"ALTA_LIBRARY_SEARCH": search} if search else {})}
    r = subprocess.run(fetch_argv(*args), capture_output=True, text=True, env=env)
    return r.returncode, r.stdout + r.stderr


def slugify(title, author):
    from library_fetch.cli import slugify as s
    return s(title, author)


def is_free(c):
    return bool(c.get("downloadable")) and not c.get("requires_purchase") and c.get("price") is None


def is_drm(c):
    return str(c.get("format", "")).lower() in DRM_FORMATS


def is_own(c):
    """A file the owner put in the inbox: its address is a path of this machine."""
    return os.path.isabs(c.get("url") or "")


def is_asked(c, query, title, author):
    """With no --title, the query mixes the title and the author: the candidate's own title must be in it, and with its
    author it must cover most of it."""
    if is_isbn(query)[0]:
        return True
    if title:
        return same_book(c, title, author)
    q, name = words(query), re.sub(r"\.(epub|pdf|docx|txt)$", "", c.get("title") or "", flags=re.I)
    parts = [words(p) for p in re.split(TITLE_BREAK, name) if words(p)]
    if is_own(c) and len(parts) > 1:
        # "Author - Title.txt", or the reverse: nothing says which part is the title. One part must be asked for whole, and
        # no word asked may be missing from the name: another book of the same author is never taken for this one.
        return any(p <= q for p in parts) and q <= words(name) | words(c.get("author"))
    head, all_of_it = words(main_title(name)), words(name) | words(c.get("author"))
    return bool(head) and head <= q and len(q & all_of_it) >= 0.6 * len(q)


def rank(cands):
    # DRM-protected files (store formats) are fetched by library-fetch for a reader device, never for notes
    free = [c for c in cands if is_free(c) and not is_drm(c)]
    # The Internet Archive gives scans whose text no one has proofread: they come after every other source.
    return sorted(free, key=lambda c: (c.get("channel") == "internet_archive", -float(c.get("confidence") or 0), "/" in (c.get("id") or "").split(":", 2)[-1],
                                       FMT_RANK.get(c.get("format"), 3)))


def run_extract(path, slug, minw, dry, force=False):
    args = [path, "--slug", slug, "--min-words", str(minw), "--root", LIBRARY] + (["--dry-run"] if dry else []) \
        + (["--force"] if force else [])
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        code = extract.main(args)
    out = buf.getvalue()
    m = re.search(r"^OK \S+ (\d+) chapters (\d+) words", out, re.M)
    return code, out, (int(m.group(1)), int(m.group(2))) if m else (0, 0)


def source_of(slug):
    sj = os.path.join(LIBRARY, "_sources", slug, "source.json")
    if not os.path.isfile(sj):
        return None, None
    with open(sj, encoding="utf-8") as f:
        src = json.load(f)
    fp = src.get("file") or ""
    if not os.path.isabs(fp):
        fp = os.path.join(LIBRARY, "_sources", slug, os.path.basename(fp))
    return src, fp


def write_book_yaml(slug, src, topic, title=None, author=None):
    p = os.path.join(LIBRARY, "books", slug, "book.yaml")
    d = {}
    if os.path.isfile(p):
        with open(p, encoding="utf-8") as f:
            d = yaml.safe_load(f) or {}
    topics = list(dict.fromkeys(list(d.get("topics") or []) + [topic]))
    d.update({"slug": slug, "title": title or d.get("title") or src.get("title"),
              "author": author or d.get("author") or src.get("author") or "", "year": src.get("year"),
              "topics": topics, "channel": src.get("channel"), "candidate_id": src.get("candidate_id"),
              "licence": src.get("licence"), "source": f"_sources/{slug}/source.json"})
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        yaml.safe_dump(d, f, allow_unicode=True, sort_keys=False)


def main(argv):
    if not argv or "-h" in argv or "--help" in argv:
        print(__doc__); return 0
    opts, pos, it = {}, [], iter(argv)
    for a in it:
        if a in ("--no-extract", "--dry-run", "--force"):
            opts[a[2:]] = True
        elif a in ("--topic", "--slug", "--channel", "--licence", "--min-words", "--min-total", "--title", "--author"):
            opts[a[2:]] = next(it, None)
        elif a.startswith("--"):
            print(f"FAIL unknown option {a}"); return 1
        else:
            pos.append(a)
    query = " ".join(pos).strip()
    topic = opts.get("topic")
    if not query or not topic or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", topic):
        print("FAIL usage: alta-library get \"<title> <author>\"|<candidate-id> --topic <topic-id>"); return 1
    minw, mintot = int(opts.get("min-words") or 300), int(opts.get("min-total") or 3000)
    direct = query.startswith("oa:http") or re.match(r"^[a-z_]+:\S", query)
    search = None
    if direct:
        tries = [{"id": query, "title": opts.get("title") or "", "author": opts.get("author") or ""}]
    else:
        args = ["search", query] + (["--channel", opts["channel"]] if opts.get("channel") else [])
        own = tempfile.mkdtemp(prefix="alta-library-")
        atexit.register(shutil.rmtree, own, ignore_errors=True)
        search = os.path.join(own, "search.json")
        code, out = fetch_cli(*args, search=search)
        for line in out.splitlines():
            if line.startswith(("WARN", "SKIP")):
                print(line)
        try:
            with open(search, encoding="utf-8") as f:
                cands = json.load(f).get("candidates", [])
        except (OSError, ValueError):
            cands = []
        kept = [c for c in cands if is_asked(c, query, opts.get("title"), opts.get("author"))]
        others, cands = [c for c in cands if c not in kept], kept
        if others:
            print(f"SKIP {len(others)} results are other texts, not this book")
        tries = rank(cands)[:3]
        if not tries:
            drm_only = [c for c in cands if is_free(c) and is_drm(c)]
            for c in drm_only:
                print(f"SKIP {c['id']} DRM-protected: kept for a reader device, no chapters")
            for c in cands:
                if c.get("requires_purchase") or c.get("price") is not None:
                    p = c.get("price") or {}
                    print(f"NEEDS_PURCHASE {c['id']} | {c.get('title')} / {c.get('author')} | {p.get('amount')} {p.get('currency')}")
                elif "lending" in (c.get("licence") or "") or "lending" in (c.get("note") or ""):
                    print(f"BORROW {c['id']} | {c.get('title')} / {c.get('author')} | borrow manually")
            for c in [c for c in others if is_own(c)][:3]:
                print(f"NEXT if this file of the inbox is the book: alta-library get {shlex.quote(c['id'])} --topic {topic}")
            owned = ("a DRM-free copy (EPUB/PDF/TXT) is needed for notes" if drm_only
                     else "owned copy: drop it in inbox/ and retry")
            print(f"FAIL no downloadable copy of '{query}' (paid: ask the owner to approve `library-fetch buy <id> "
                  f"--topic {topic} --max <amount> <CUR>`; {owned})")
            return 2
    drm_skipped = []
    for c in tries:
        slug = opts.get("slug") or slugify(c.get("title"), c.get("author")) if not direct else \
            opts.get("slug") or None
        gargs = ["get", c["id"], "--topic", topic] + (["--force"] if opts.get("force") else [])
        if slug:
            gargs += ["--slug", slug]
        for k in ("licence", "title", "author"):
            if opts.get(k) and direct:
                gargs += [f"--{k}", opts[k]]
        if opts.get("dry-run"):
            print(f"CHOSEN {c['id']} | {c.get('channel', '')} | conf {c.get('confidence', '')} | {c.get('title', '')} -> slug {slug}")
            print("END")
            return 0
        existed = bool(slug) and os.path.exists(os.path.join(LIBRARY, "_sources", slug))
        code, out = fetch_cli(*gargs, search=search)
        if code:
            print(f"WARN {c['id']}: fetch failed: {out.strip().splitlines()[-2] if len(out.strip().splitlines()) > 1 else out.strip()}")
            continue
        m = re.search(r"^NEW _sources/([a-z0-9-]+)/", out, re.M)
        if not slug and m:
            # slug chosen by library-fetch: without --force it refuses a slug holding another source, so NEW means
            # this run created it; with --force we cannot tell, so treat it as existing (never delete)
            slug, existed = m.group(1), bool(opts.get("force"))
        src, fp = source_of(slug) if slug else (None, None)
        if not src or not fp or not os.path.isfile(fp):
            print(f"WARN {c['id']}: no source.json after fetch"); continue
        if src.get("drm") is True:
            # kept as-is by library-fetch (never decrypted): no extraction, and the source is never deleted
            print(f"SKIP {slug} DRM-protected: kept for a reader device, no chapters")
            drm_skipped.append(slug)
            continue
        print(f"CHOSEN {c['id']} | {src.get('channel')} | {src.get('licence')} | {src.get('title')} -> {slug}")
        code, xout, (nch, words) = run_extract(fp, slug, minw, dry=True)
        if code or words < mintot:
            if existed:
                print(f"WARN {c['id']}: {words} words, looks like a link or stub page: skipped, existing "
                      f"_sources/{slug} kept, trying the next candidate")
            else:
                print(f"WARN {c['id']}: {words} words, looks like a link or stub page: discarded, trying the next candidate")
                shutil.rmtree(os.path.join(LIBRARY, "_sources", slug), ignore_errors=True)
            continue
        write_book_yaml(slug, src, topic, opts.get("title"), opts.get("author"))
        if not (opts.get("author") or src.get("author") or "").strip():
            with open(os.path.join(LIBRARY, "books", slug, "book.yaml"), encoding="utf-8") as f:
                if not str((yaml.safe_load(f) or {}).get("author") or "").strip():
                    print(f"WARN {slug}: the source records no author, books/{slug}/book.yaml has author ''")
                    print(f"NEXT set it: alta-library get {shlex.quote(c['id'])} --topic {topic} --slug {slug} --author \"<name>\" "
                          f"(keeps the fetched source), or edit author: in books/{slug}/book.yaml")
        if opts.get("no-extract"):
            print(f"OK {slug} fetched ({words} words), extraction skipped")
        elif os.path.isfile(os.path.join(LIBRARY, "books", slug, "chapters", "INDEX.md")) and not opts.get("force"):
            print(f"SKIP books/{slug}/chapters exists (alta-library extract ... --force to redo)")
            print(f"OK {slug} fetched")
        else:
            code, xout, (nch, words) = run_extract(fp, slug, minw, dry=False, force=bool(opts.get("force")))
            for line in xout.splitlines():
                if line.startswith(("WARN", "ALERT", "FAIL")):
                    print(line)
            if code:
                print(f"FAIL extraction of {slug} failed (see above)"); return 1
            print(f"OK {slug} | {nch} chapters | {words} words | books/{slug}/chapters/INDEX.md")
        print("END")
        return 0
    if drm_skipped and len(drm_skipped) == len(tries):
        print(f"FAIL only DRM-protected copies of '{query}' were found ({', '.join(drm_skipped)}): kept for a reader "
              f"device; a DRM-free copy (EPUB/PDF/TXT) is needed for notes")
    else:
        print(f"FAIL no candidate of '{query}' could be fetched and extracted")
    return 2
