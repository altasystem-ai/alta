"""library-fetch search "<title> <author>"|<isbn> [--channel C] [--json]
              get <candidate-id>|<isbn>|oa:<https-url> --topic T [--slug S] [--licence L] [--title T --author A] [--force] [--dry-run]
              buy <candidate-id> --topic T --max <amount> <CURRENCY> [--slug S] [--force] [--dry-run]
              channels [--offline]
              contract <connector.py> [--query "<title> <author>"] [--live] [--fetch]
              new-connector <name> [--paid] [--dir DIR]
              check
              selftest

Book FETCH layer of the Alta book library: one interface, pluggable channels (connectors)
(library_fetch/channels/<name>.py or private plugin files, class Channel: available/search/fetch).
Connector authoring guide: docs/CONNECTORS.md.
  search    candidates from every enabled channel, in config order: id, channel, format, licence, url, confidence, price.
            Results are cached in $ALTA_LIBRARY_STATE/last-search.json so `get`/`buy <candidate-id>` can resolve them.
  get       downloads (or copies) ONE free file into <library>/_sources/<slug>/ and writes source.json
            {slug, channel, candidate_id, origin, title, author, year, date, md5, licence, format, file, topics}.
            An ISBN picks the best downloadable free candidate. Refuses candidates that are not downloadable
            (lending-only, unclear licence, copyrighted) and every paid candidate (use buy).
  buy       buys ONE paid candidate through its channel's purchase(), then files it like get. Refused when:
            no purchase.monthly_cap in config, currency differs, price > --max, monthly cap would be exceeded.
            Every purchase attempt and result is appended to $ALTA_LIBRARY_STATE/spend.jsonl.
            Gate `library-fetch buy*` behind human approval in your agent's exec policy: an agent must never
            buy alone, even if it passes --max itself.
  channels  core and private channels: enabled/available + network health (--offline skips the network probe).
  contract  runs a connector file through the interface contract (static checks; --live adds a real search
            with --query; --fetch also fetches the first free downloadable candidate into a temp dir).
            Exit 1 on FAIL. Use it on every connector before enabling it.
  new-connector  writes a working connector skeleton <name>.py (free: folder-based template; --paid: mock store
            template with purchase()) into $ALTA_LIBRARY_CHANNELS_DIR (or --dir), owner-only permissions.
            Then: edit it, run `contract`, add <name> to `enabled` in the config.
  check     read-only, no network: config parses, no plaintext secret in it, every channel (core and private)
            loads and implements available/search/fetch. Exit 1 on FAIL.
  selftest  offline unit tests with the network mocked. No network, no writes outside a temp dir. Exit 1 on FAIL.
Paths (environment, defaults in brackets):
  ALTA_LIBRARY_ROOT          library root [~/alta_system/library]
  ALTA_LIBRARY_CONFIG        config file [~/.config/alta/library-channels.yaml]
  ALTA_LIBRARY_CHANNELS_DIR  private connectors [~/.config/alta/library-channels.d]
  ALTA_LIBRARY_STATE         state: last-search.json, spend.jsonl [~/.local/share/book-library]
  ALTA_LIBRARY_SEARCH        file of the last search, for a caller that must not share it [$ALTA_LIBRARY_STATE/last-search.json]
Config (optional YAML):
    enabled: [inbox, kindle, gutenberg, wikisource, internet_archive, google_books, open_access]   # order = search order
    wikisource: {langs: [en, fr, zh]}
    google_books: {api_key_keychain: "<keychain service>"}   # or api_key_env: "<ENV VAR>"; never a plaintext key
    gutenberg: {timeout: 30, fallback: true}
    open_access: {sources: [doab, who_iris, pmc_books]}
    purchase: {monthly_cap: {amount: 50, currency: EUR}}     # required for buy
    <private channel name>: {...}                             # passed to that Channel as cfg
Private channels: $ALTA_LIBRARY_CHANNELS_DIR/<name>.py, class Channel subclassing
library_fetch.channels.base.BaseChannel. Loaded only when owned by the user and not group/world-writable;
used only when listed in `enabled`.
Markers: CAND | NEW | SKIP | OK | WARN | FAIL | END. --help has no side effects."""
from concurrent.futures import ThreadPoolExecutor
import datetime, fcntl, glob, hashlib, importlib, importlib.util, json, os, re, sys, tempfile, uuid, zipfile

sys.dont_write_bytecode = True

import yaml  # noqa: E402

from alta_library.extract import epub_protected  # noqa: E402
from library_fetch.channels import ALL  # noqa: E402
from library_fetch.channels.base import DRM_EXTS, LIBRARY, NotBought, is_isbn  # noqa: E402

CONFIG = os.environ.get("ALTA_LIBRARY_CONFIG") or os.path.expanduser("~/.config/alta/library-channels.yaml")
PRIVATE_DIR = os.environ.get("ALTA_LIBRARY_CHANNELS_DIR") or os.path.expanduser("~/.config/alta/library-channels.d")
STATE = os.environ.get("ALTA_LIBRARY_STATE") or os.path.expanduser("~/.local/share/book-library")
LAST_SEARCH = os.environ.get("ALTA_LIBRARY_SEARCH") or os.path.join(STATE, "last-search.json")
DEFAULT_ENABLED = ["inbox", "kindle", "gutenberg", "wikisource", "internet_archive", "google_books", "open_access"]
SECRET_KEY = re.compile(r"(api[_-]?key|token|password|secret)$", re.I)
SLUG = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")


def load_config():
    if not os.path.isfile(CONFIG):
        return {"enabled": DEFAULT_ENABLED}, "default (no config file)"
    with open(CONFIG, encoding="utf-8") as f:
        cfg = yaml.safe_load(f) or {}
    cfg.setdefault("enabled", DEFAULT_ENABLED)
    return cfg, CONFIG


def private_files():
    """name -> path of private channel plugins that pass the ownership/permission check (others -> reason)."""
    ok, bad = {}, {}
    for p in sorted(glob.glob(os.path.join(PRIVATE_DIR, "*.py"))):
        name = os.path.splitext(os.path.basename(p))[0]
        why = plugin_problem(p)
        if why:
            bad[name] = why
        else:
            ok[name] = p
    return ok, bad


def plugin_problem(p):
    name = os.path.splitext(os.path.basename(p))[0]
    st = os.stat(p)
    if not re.fullmatch(r"[a-z][a-z0-9_]*", name) or name in ALL:
        return "invalid name (lowercase snake_case) or clashes with a core channel"
    if st.st_uid != os.getuid() or st.st_mode & 0o022:
        return "not owned by the user or group/world-writable: not loaded"
    return None


def load_file(path, cfg_section=None):
    name = os.path.splitext(os.path.basename(path))[0]
    spec = importlib.util.spec_from_file_location(f"library_fetch_private_{name}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    ch = mod.Channel(cfg_section or {}, LIBRARY)
    ch.private = True
    return ch


def known():
    return ALL + list(private_files()[0])


def channel(name, cfg):
    if name in ALL:
        mod = importlib.import_module(f"library_fetch.channels.{name}")
        ch = mod.Channel(cfg.get(name) or {}, LIBRARY)
        ch.private = False
        return ch
    path = private_files()[0].get(name)
    if not path:
        raise RuntimeError(f"unknown channel {name}")
    return load_file(path, cfg.get(name))


def enabled(cfg, only=None):
    names = [n for n in cfg.get("enabled") or [] if n in known()]
    if only:
        names = [n for n in names if n == only]
    return [channel(n, cfg) for n in names]


def is_paid(c):
    return bool(c.get("requires_purchase") or c.get("price") is not None)


def slugify(title, author):
    last = re.sub(r"[^a-z0-9]+", "-", (author or "").split(";")[0].split(",")[0].strip().split(" ")[-1].lower()).strip("-")
    words = [w for w in re.sub(r"[^a-z0-9 ]+", " ", (title or "").lower()).split() if w not in ("the", "a", "an", "of", "and")]
    s = "-".join(([last] if last else []) + words[:4]).strip("-")
    return s or "book"


def sniff(path):
    if path.lower().endswith(DRM_EXTS):
        return "drm-protected"
    with open(path, "rb") as f:
        head = f.read(1024)
    if head.startswith(b"%PDF"):
        return "pdf"
    if head.startswith(b"PK") and zipfile.is_zipfile(path):
        try:
            with zipfile.ZipFile(path) as z:
                if epub_protected(z):
                    return "drm-protected"
        except zipfile.BadZipFile:
            return "unknown"
        return "epub"
    if b"<html" in head.lower() or b"<!doctype" in head.lower():
        return "html"
    try:
        head.decode("utf-8")
        return "txt"
    except UnicodeDecodeError:
        return "unknown"


def fmt_price(c):
    p = c.get("price")
    return f" | price {p['amount']} {p['currency']}" if isinstance(p, dict) else (" | paid" if is_paid(c) else "")


def cmd_search(query, only=None, as_json=False):
    cfg, _ = load_config()
    allc = []
    ready = []
    for ch in enabled(cfg, only):
        ok, why = ch.available()
        if not ok:
            print(f"SKIP {ch.name}: {why}"); continue
        ready.append(ch)
    # Every channel is asked at the same time: a slow site costs its own time, not everyone's.
    with ThreadPoolExecutor(max_workers=max(1, len(ready))) as pool:
        asked = [(ch, pool.submit(ch.search, query)) for ch in ready]
    for ch, answer in asked:
        try:
            res = answer.result()
        except Exception as e:
            print(f"WARN {ch.name}: search failed ({getattr(e, 'code', '')} {str(e)[:100]})"); continue
        for err in getattr(ch, "errors", None) or []:
            print(f"WARN {ch.name}: source {err}")
        for c in res:
            if c.get("price") is not None:
                c["requires_purchase"] = True  # forced by the core, whatever the connector says
        allc += res
    allc.sort(key=lambda c: (not c["downloadable"], is_paid(c), -c["confidence"]))
    os.makedirs(os.path.dirname(LAST_SEARCH), exist_ok=True)
    with open(LAST_SEARCH, "w", encoding="utf-8") as f:
        json.dump({"query": query, "date": datetime.datetime.now().isoformat(timespec="seconds"), "candidates": allc}, f, indent=1)
    if as_json:
        print(json.dumps(allc, ensure_ascii=False, indent=1))
    else:
        for c in allc:
            print(f"CAND {c['id']} | {c['channel']} | {c['format']} | conf {c['confidence']} | "
                  f"{'downloadable' if c['downloadable'] else 'not downloadable'} | licence: {c['licence']}{fmt_price(c)} | "
                  f"{c['title'][:70]} / {c['author'][:40]}{' | ' + c['note'] if c['note'] else ''}")
    print(f"OK {len(allc)} candidates, {sum(c['downloadable'] and not is_paid(c) for c in allc)} free downloadable, "
          f"{sum(is_paid(c) for c in allc)} paid")
    print("END")
    return 0


def resolve(ref, opts, cfg):
    if ref.startswith("oa:http"):
        return {"id": ref, "channel": "open_access", "title": opts.get("title") or "", "author": opts.get("author") or "",
                "year": None, "format": "pdf", "licence": opts.get("licence") or "", "url": ref[3:], "confidence": 1.0,
                "downloadable": bool(opts.get("licence")), "note": "" if opts.get("licence") else "--licence required"}
    m = re.match(r"([a-z_]+):", ref)
    if m and m.group(1) in known() and m.group(1) in (cfg.get("enabled") or []):
        ch = channel(m.group(1), cfg)
        if hasattr(ch, "from_id"):
            c = ch.from_id(ref)
            if c:
                return c
    isbn, digits = is_isbn(ref)
    if isbn:
        best = []
        for ch in enabled(cfg):
            if ch.available()[0]:
                try:
                    best += [c for c in ch.search(digits) if c["downloadable"] and not is_paid(c)]
                except Exception as e:
                    print(f"WARN {ch.name}: search failed ({str(e)[:80]})")
        best.sort(key=lambda c: -c["confidence"])
        return best[0] if best else None
    if os.path.isfile(LAST_SEARCH):
        for c in json.load(open(LAST_SEARCH, encoding="utf-8")).get("candidates", []):
            if c["id"] == ref:
                return c
    return None


def prepare(ref, opts, cfg):
    """Shared checks for get and buy. Returns (candidate, slug, dest, done_code) where done_code != None ends the command."""
    topic = opts.get("topic")
    if not topic or not SLUG.fullmatch(topic):
        print("FAIL --topic <kebab-case topic> is required"); return None, None, None, 1
    c = resolve(ref, opts, cfg)
    if not c:
        print(f"FAIL no candidate for '{ref}' (run search first, or no downloadable source)"); return None, None, None, 1
    if c["channel"] not in (cfg.get("enabled") or []):
        print(f"FAIL channel {c['channel']} is not enabled"); return None, None, None, 1
    if not c["downloadable"]:
        print(f"FAIL {c['id']} is not downloadable: {c.get('note') or c.get('licence')}"); return None, None, None, 1
    if opts.get("licence"):
        c["licence"] = opts["licence"]
    for k in ("title", "author"):
        if opts.get(k):
            c[k] = opts[k]
    slug = opts.get("slug") or slugify(c["title"], c["author"])
    if not SLUG.fullmatch(slug):
        print("FAIL slug must be kebab-case"); return None, None, None, 1
    dest = os.path.join(LIBRARY, "_sources", slug)
    sj = os.path.join(dest, "source.json")
    old = json.load(open(sj, encoding="utf-8")) if os.path.isfile(sj) else None
    if old and old.get("candidate_id") == c["id"]:
        if topic not in old.get("topics", []):
            if not opts.get("dry_run"):
                old["topics"] = sorted(set(old.get("topics", [])) | {topic})
                json.dump(old, open(sj, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            print(f"OK {slug}: already fetched, topic {topic} added")
        else:
            print(f"SKIP {slug}: already fetched ({old.get('file')})")
        print("END"); return None, None, None, 0
    if old and not opts.get("force"):
        print(f"FAIL _sources/{slug} already holds another source ({old.get('candidate_id')}); use --slug or --force")
        return None, None, None, 1
    return c, slug, dest, None


def finalize(c, slug, dest, path, topic, extra=None):
    dest_real = os.path.realpath(dest) + os.sep
    if not os.path.realpath(path).startswith(dest_real) or not os.path.isfile(path):
        print(f"FAIL channel returned a path outside {dest} or not a file"); return 1
    kind = sniff(path)
    if kind in ("html", "unknown"):
        os.remove(path)
        print(f"FAIL downloaded file is {kind}, not a book (removed)"); return 1
    drm = kind == "drm-protected"
    if drm:
        kind = os.path.splitext(path)[1][1:].lower() or "drm"
    md5 = hashlib.md5(open(path, "rb").read()).hexdigest()
    src = {"slug": slug, "channel": c["channel"], "candidate_id": c["id"], "origin": c["url"], "title": c["title"],
           "author": c["author"], "year": c.get("year"), "date": datetime.date.today().isoformat(), "md5": md5,
           "licence": c["licence"], "format": kind, "file": os.path.basename(path), "topics": [topic],
           "fetched_by": "library-fetch", "drm": drm, **(extra or {})}
    with open(os.path.join(dest, "source.json"), "w", encoding="utf-8") as f:
        json.dump(src, f, ensure_ascii=False, indent=2)
    print(f"NEW _sources/{slug}/{os.path.basename(path)} {kind} md5 {md5}")
    if drm:
        print(f"OK kept as-is (DRM-protected, not decrypted): send it to your reader device; chapters cannot be extracted from it")
    else:
        print(f"OK next: extract chapters from {path} (slug {slug})")
    print("END")
    return 0


def cmd_get(ref, opts):
    cfg, _ = load_config()
    c, slug, dest, done = prepare(ref, opts, cfg)
    if done is not None:
        return done
    if is_paid(c):
        print(f"FAIL {c['id']} is a paid candidate{fmt_price(c)}: get never buys; use `library-fetch buy` (needs human approval)")
        return 1
    if opts.get("dry_run"):
        print(f"OK dry run: would fetch {c['id']} ({c['licence']}) into _sources/{slug}/"); print("END"); return 0
    ch = channel(c["channel"], cfg)
    try:
        path = ch.fetch(c, dest)
    except Exception as e:
        print(f"FAIL fetch {c['id']}: {str(e)[:200]}"); return 1
    return finalize(c, slug, dest, path, opts["topic"])


def spend_log(entry):
    os.makedirs(STATE, exist_ok=True)
    entry = {"ts": datetime.datetime.now().isoformat(timespec="seconds"), **entry}
    with open(os.path.join(STATE, "spend.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def month_spent(currency):
    """What this month cost in that currency: what was paid, and the quoted price of each purchase nobody knows the end
    of (an error after it began, a run cut before its answer): the money may be gone."""
    p, month, total, open_ = os.path.join(STATE, "spend.jsonl"), datetime.date.today().strftime("%Y-%m"), 0.0, {}
    if os.path.isfile(p):
        for line in open(p, encoding="utf-8"):
            try:
                e = json.loads(line)
            except ValueError:
                continue
            if not e.get("ts", "").startswith(month) or e.get("currency") != currency:
                continue
            if e.get("status") == "attempt":
                open_[e.get("attempt")] = float(e.get("quoted") or 0)
            elif e.get("status") in ("bought", "refused"):
                open_.pop(e.get("attempt"), None)
                total += float(e.get("amount") or 0)
    return total + sum(open_.values())


def cmd_buy(ref, opts):
    cfg, _ = load_config()
    mx = opts.get("max")
    if not mx:
        print("FAIL --max <amount> <CURRENCY> is required"); return 1
    try:
        max_amount, max_cur = float(mx[0]), str(mx[1]).upper()
    except (TypeError, ValueError, IndexError):
        print("FAIL --max takes <amount> <CURRENCY>, e.g. --max 15 EUR"); return 1
    cap = ((cfg.get("purchase") or {}).get("monthly_cap") or {})
    if not cap.get("amount") or not cap.get("currency"):
        print("FAIL purchase.monthly_cap {amount, currency} is not set in the config: buying is disabled"); return 1
    c, slug, dest, done = prepare(ref, opts, cfg)
    if done is not None:
        return done
    price = c.get("price")
    if not is_paid(c) or not isinstance(price, dict):
        print(f"FAIL {c['id']} has no price: it is not a paid candidate (use get)"); return 1
    amount, cur = float(price.get("amount") or 0), str(price.get("currency") or "").upper()
    if cur != max_cur or cur != str(cap["currency"]).upper():
        print(f"FAIL currency mismatch: price {cur}, --max {max_cur}, monthly cap {cap['currency']}"); return 1
    if amount > max_amount:
        print(f"FAIL price {amount} {cur} is above --max {max_amount} {cur}"); return 1
    ch = channel(c["channel"], cfg)
    base = {"candidate_id": c["id"], "channel": c["channel"], "title": c["title"], "quoted": amount, "currency": cur,
            "max": max_amount, "attempt": uuid.uuid4().hex[:12]}
    os.makedirs(STATE, exist_ok=True)
    # The month is counted and this purchase noted in one go: of two at once, the second counts the first.
    with open(os.path.join(STATE, "spend.lock"), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        spent = month_spent(cur)
        if spent + amount > float(cap["amount"]):
            print(f"FAIL monthly cap: {spent} + {amount} > {cap['amount']} {cur}"); return 1
        if opts.get("dry_run"):
            print(f"OK dry run: would buy {c['id']} for {amount} {cur} (cap {max_amount}, month {spent}/{cap['amount']}) "
                  f"into _sources/{slug}/"); print("END"); return 0
        spend_log({**base, "status": "attempt"})
    try:
        r = ch.purchase(c, dest, {"amount": max_amount, "currency": cur})
    except NotBought as e:
        spend_log({**base, "status": "refused", "error": str(e)[:200]})
        print(f"FAIL purchase {c['id']}: {str(e)[:200]}"); return 1
    except Exception as e:
        spend_log({**base, "status": "unknown", "error": str(e)[:200]})
        print(f"FAIL purchase {c['id']}: {str(e)[:200]}. It may have been paid: check the store's orders before buying it "
              f"again ({amount} {cur} counts in the monthly cap)"); return 1
    paid, pcur = float(r.get("amount") or 0), str(r.get("currency") or "").upper()
    if pcur != cur:   # not a sum in the cap's currency: the quoted price stays counted
        spend_log({**base, "status": "unknown", "paid": paid, "paid_currency": pcur, "order_id": r.get("order_id")})
    else:
        spend_log({**base, "status": "bought", "amount": paid, "order_id": r.get("order_id"), "file": r.get("file")})
    if pcur != cur or paid > max_amount:
        print(f"WARN connector charged {paid} {pcur}, above the cap {max_amount} {cur}: check the order {r.get('order_id')}")
    return finalize(c, slug, dest, r.get("file") or "", opts["topic"],
                    {"order_id": r.get("order_id"), "paid": {"amount": paid, "currency": pcur}})


def cmd_channels(offline=False):
    cfg, where = load_config()
    print(f"OK config: {where}")
    priv, bad = private_files()
    for name in ALL + list(priv):
        on = name in (cfg.get("enabled") or [])
        subs = []
        try:
            ch = channel(name, cfg)
            ok, why = ch.available()
            if ok and on and not offline and ch.network:
                if hasattr(ch, "source_health"):
                    subs = ch.source_health()
                    ok = any(s_ok for _, s_ok, _ in subs)
                    why = f"{sum(s_ok for _, s_ok, _ in subs)}/{len(subs)} sources healthy"
                else:
                    ok, why = ch.health()
            note = ch.legal_note
        except Exception as e:
            ok, why, note = False, f"failed to load: {str(e)[:80]}", ""
        flag = "private " if name in priv else "core    "
        print(f"{'OK' if ok else 'WARN'} {name:<17} {flag}{'enabled ' if on else 'disabled'} {why} | {note}")
        for s_name, s_ok, s_why in subs:
            print(f"{'OK' if s_ok else 'WARN'} {name + '.' + s_name:<26} source  {s_why}")
    for name, why in bad.items():
        print(f"WARN {name:<17} private skipped  {why}")
    print("END")
    return 0


def cmd_check():
    fails = []
    try:
        cfg, where = load_config()
    except Exception as e:
        print(f"FAIL config {CONFIG} does not parse: {str(e)[:120]}"); return 1

    def walk(d, path=""):
        if isinstance(d, dict):
            for k, v in d.items():
                if SECRET_KEY.search(str(k)) and isinstance(v, str) and v:
                    fails.append(f"config key {path}{k} looks like a plaintext secret (use *_keychain / *_env / SecretRef name)")
                walk(v, f"{path}{k}.")
    walk(cfg)
    priv, bad = private_files()
    for n in cfg.get("enabled") or []:
        if n not in ALL and n not in priv:
            fails.append(f"config enables unknown channel '{n}'")
    for name, why in bad.items():
        fails.append(f"private channel {name}: {why}")
    for name in ALL + list(priv):
        try:
            ch = channel(name, cfg)
            for m in ("available", "search", "fetch"):
                if not callable(getattr(ch, m, None)):
                    fails.append(f"channel {name} lacks {m}()")
        except Exception as e:
            fails.append(f"channel {name} does not import: {str(e)[:100]}")
    if not os.path.isdir(LIBRARY):
        fails.append(f"library root missing: {LIBRARY} (set ALTA_LIBRARY_ROOT)")
    for f in fails:
        print(f"FAIL {f}")
    print(f"{'FAIL' if fails else 'OK'} library-fetch check: {len(ALL)} core + {len(priv)} private channels, config {where}")
    return 1 if fails else 0


TEMPLATE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "templates", "connectors")


def cmd_new_connector(name, paid=False, where=None):
    if not name or not re.fullmatch(r"[a-z][a-z0-9_]*", name):
        print("FAIL connector name must be lowercase snake_case, e.g. my_store"); return 1
    if name in ALL or name in ("local_folder", "demo_store"):
        print(f"FAIL {name} is a core or template connector name"); return 1
    where = os.path.expanduser(where or PRIVATE_DIR)
    dst = os.path.join(where, f"{name}.py")
    if os.path.exists(dst):
        print(f"FAIL {dst} exists"); return 1
    src = "demo_store" if paid else "local_folder"
    with open(os.path.join(TEMPLATE_DIR, f"{src}.py"), encoding="utf-8") as f:
        code = f.read().replace(src, name)
    os.makedirs(where, exist_ok=True)
    fd = os.open(dst, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(code)
    print(f"NEW {dst} (from template {src}, mode 600)")
    print(f"OK next: edit it (guide: docs/CONNECTORS.md), then `library-fetch contract {dst}`, "
          f"add {name} to `enabled:` in {CONFIG}, then `library-fetch contract {dst} --live --query \"<known title>\" --fetch`")
    print("END")
    return 0


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if not argv or argv[0] in ("-h", "--help") or "--help" in argv:
        print(__doc__); return 0
    cmd, rest = argv[0], argv[1:]
    opts, pos, it = {}, [], iter(rest)
    for a in it:
        if a in ("--json", "--force", "--dry-run", "--offline", "--live", "--fetch", "--paid"):
            opts[a[2:].replace("-", "_")] = True
        elif a in ("--channel", "--topic", "--slug", "--licence", "--title", "--author", "--query", "--dir"):
            opts[a[2:]] = next(it, None)
        elif a == "--max":
            opts["max"] = [next(it, None), next(it, None)]
        elif a.startswith("--"):
            print(f"FAIL unknown option {a}"); return 1
        else:
            pos.append(a)
    if cmd == "search" and pos:
        return cmd_search(" ".join(pos), opts.get("channel"), opts.get("json", False))
    if cmd == "get" and pos:
        return cmd_get(pos[0], opts)
    if cmd == "buy" and len(pos) == 1:
        return cmd_buy(pos[0], opts)
    if cmd == "buy":
        print("FAIL buy takes exactly one candidate id"); return 1
    if cmd == "channels":
        return cmd_channels(opts.get("offline", False))
    if cmd == "contract" and pos:
        from library_fetch import contract
        return contract.run(pos[0], opts.get("query"), opts.get("live", False), opts.get("fetch", False))
    if cmd == "new-connector":
        return cmd_new_connector(pos[0] if pos else None, opts.get("paid", False), opts.get("dir"))
    if cmd == "check":
        return cmd_check()
    if cmd == "selftest":
        from library_fetch import selftest
        return selftest.run()
    print("FAIL usage: library-fetch search|get|buy|channels|contract|new-connector|check|selftest (see --help)"); return 1


if __name__ == "__main__":
    sys.exit(main())
