"""Shared base for library-fetch channels (connectors). Full guide: docs/CONNECTORS.md.

A channel is one class `Channel` in library_fetch/channels/<name>.py (core) or in a private plugin file
($ALTA_LIBRARY_CHANNELS_DIR/<name>.py) with:
  name: str                     channel id (= module name)
  legal_note: str               optional one-line description of what this channel fetches
  available() -> (bool, str)    offline readiness (config, secrets present); no network
  health() -> (bool, str)       light network probe (only for `library-fetch channels`)
  search(query) -> [Candidate]  query = free text "<title> <author>" or an ISBN
  fetch(candidate, dest) -> str downloads/copies ONE file into dest dir, returns its path
  optional: from_id(candidate_id) -> Candidate|None   resolve an id without a prior search
  optional: purchase(candidate, dest, max_price) -> Receipt   paid connectors only (see below)
Candidates are plain dicts (see cand()). Only candidates with downloadable=True may be fetched.
A candidate with a `price` is a paid candidate: `get` refuses it; only `library-fetch buy` (human-approved,
price cap, monthly cap, spend log) may call purchase(). The core forces requires_purchase=True when price is set.
Downloaded files are untrusted data: never executed, never unpacked here.
"""
import ipaddress, json, os, re, shutil, socket, ssl, time, unicodedata, urllib.error, urllib.parse, urllib.request

UA = "alta-library-fetch/1.0"  # generic client name: never personal data
MAX_BYTES = 300 * 1024 * 1024
LIBRARY = os.environ.get("ALTA_LIBRARY_ROOT") or os.path.expanduser("~/alta_system/library")
# Store formats that usually carry DRM. Kept as-is when fetched (flagged drm: true in source.json); never decrypted.
DRM_EXTS = (".azw", ".azw3", ".azw4", ".kfx", ".mobi", ".prc", ".acsm", ".lcpl", ".ibooks")


class NotBought(RuntimeError):
    """Raised by purchase() when it is sure nothing was paid (price above the cap, refused before the order). Any other
    error leaves the outcome unknown, and an unknown purchase counts in the monthly cap."""


def cand(channel, native_id, title, author="", year=None, fmt="", licence="", url="", confidence=0.0,
         downloadable=False, note="", price=None, requires_purchase=False):
    """price: None, or {"amount": float, "currency": "EUR"} (ISO 4217). Any price makes it a paid candidate."""
    c = {"id": f"{channel}:{native_id}", "channel": channel, "title": title or "", "author": author or "",
            "year": year, "format": fmt, "licence": licence, "url": url, "confidence": round(confidence, 2),
            "downloadable": bool(downloadable), "note": note}
    if price is not None or requires_purchase:
        c["price"] = price
        c["requires_purchase"] = True
    return c


def is_isbn(q):
    d = re.sub(r"[\s-]", "", q or "")
    return bool(re.fullmatch(r"\d{9}[\dXx]|\d{13}", d)), d


def tokens(s):
    """Latin words (> 2 chars) plus single CJK characters, so Chinese/Japanese titles can match."""
    s = (s or "").lower()
    return {t for t in re.findall(r"[a-z0-9]+", s) if len(t) > 2} | set(re.findall(r"[\u3400-\u4dbf\u4e00-\u9fff]", s))


def score(query, *fields):
    q = tokens(query)
    if not q:
        return 0.0
    hay = set().union(*(tokens(f) for f in fields))
    return len(q & hay) / len(q)


SMALL_WORDS = frozenset("a an and by for from in of on or the to with your le la les un une de du des et en".split())


def words(s):
    """The words that identify a title or a name: no accents, no case, any alphabet, one by one in Chinese and Japanese,
    without the small words (unless there is nothing else)."""
    s = "".join(c for c in unicodedata.normalize("NFD", s or "") if not unicodedata.combining(c)).lower()
    found = set(re.findall(r"[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]|[^\W_\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]+", s.replace("'", "").replace("\u2019", "")))
    return found - SMALL_WORDS or found


TITLE_BREAK = r"\s*[:;(\[\uff1a]\s*|\s+[-\u2013\u2014]\s+"


def main_title(s):
    """The title without its subtitle: what comes before a colon, a dash between spaces, or a bracket."""
    return re.split(TITLE_BREAK, (s or "").strip(), maxsplit=1)[0] or (s or "")


def mended(text, known):
    """The text with the letters its record lost ("Pata?jali") given back, when a word asked for fits."""
    def mend(m):
        shape = re.compile("".join("." if ch in "?\ufffd" else re.escape(ch) for ch in m.group(0).lower()))
        return next((w for w in known if shape.fullmatch(w)), m.group(0))
    return re.sub(r"\w+(?:[?\ufffd]+\w+)+", mend, text or "")


def same_book(c, title, author=""):
    """Whether the candidate is the book asked for, and not only a text that shares words with it.
    The author must be the same, and the titles must say the same thing, with or without their subtitles. A candidate that
    records no author, and a file of the owner, may also be known by its title alone, when it is exactly that title."""
    want, short, by = words(title), words(main_title(title)), {w for w in words(author) if len(w) > 2 or not w.isascii()}
    if not want:
        return False
    c = {**c, **{k: mended(c.get(k), sorted(want | by)) for k in ("title", "author")}}
    local = os.path.splitext(os.path.basename(c.get("url") or ""))[0] if os.path.isabs(c.get("url") or "") else ""
    names = [n for n in (re.sub(r"\.(epub|pdf|docx|txt)$", "", c.get("title") or "", flags=re.I), local) if n]
    who = words(c.get("author"))
    if local or not who:
        who = who.union(*(words(n) for n in names))
    for name in names:
        full, head = words(name), words(main_title(name))
        if full in (want, short) or head in (want, short):
            if not by or by & who or local or not words(c.get("author")):
                return True
        if by & who and ((local and len(want) > 1 and want <= full) or (short <= full and head <= want | words(author))):
            return True
    return False


def public_url(url):
    """The address when it is one of the public web, else None: https, a host name, no account in it."""
    try:
        u = urllib.parse.urlsplit(url)
        host, port = (u.hostname or "").lower(), u.port
    except ValueError:
        return None
    if u.scheme != "https" or u.username or u.password or port not in (None, 443) or "." not in host or re.search(r"\s", url):
        return None
    if host.endswith((".local", ".internal", ".localhost", ".lan", ".home.arpa")):
        return None
    try:
        ipaddress.ip_address(host)
        return None
    except ValueError:
        return None if re.fullmatch(r"[0-9.]+", host) else url


def offline():
    """Whether this machine reaches nothing: neither of two sites this library takes books from answers."""
    if urllib.request.getproxies().get("https"):
        return False   # the proxy opens the sites: its answers say it
    for host in ("www.gutenberg.org", "archive.org"):
        try:
            socket.create_connection((host, 443), timeout=5).close()
            return False
        except OSError:
            pass
    return True


def on_the_public_web(host):
    """No name that leads to this machine or to its network."""
    try:
        return all(ipaddress.ip_address(a[4][0]).is_global for a in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM))
    except (OSError, ValueError):
        # Behind a proxy a name may not resolve here: the proxy opens it.
        return bool(urllib.request.getproxies().get("https"))


class _PublicOnly(urllib.request.HTTPRedirectHandler):
    """Follows an address only to another one of the public web."""
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_public(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def check_public(url):
    if not public_url(url) or not on_the_public_web(urllib.parse.urlsplit(url).hostname):
        raise RuntimeError("the address is not one of the public web")


def http_get(url, timeout=30, params=None, headers=None, public=False):
    """`public`: the address comes from a page or a person, not from a known source: neither it nor any address it sends
    to may lead to this machine or its network."""
    if params:
        url += ("&" if "?" in url else "?") + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    context = ssl.create_default_context()
    if public:
        check_public(url)
        opener = urllib.request.build_opener(_PublicOnly, urllib.request.HTTPSHandler(context=context))
        ask = lambda: opener.open(req, timeout=timeout)
    else:
        ask = lambda: urllib.request.urlopen(req, timeout=timeout, context=context)
    try:
        return ask()
    except urllib.error.HTTPError as e:
        if e.code != 429:
            raise
        wait = e.headers.get("Retry-After") or ""
        time.sleep(min(int(wait), 10) if wait.isdigit() else 3)   # too many requests: asked once more, a little later
        return ask()


def get_json(url, timeout=30, params=None):
    with http_get(url, timeout, params) as r:
        return json.loads(r.read(5 * 1024 * 1024).decode("utf-8", "replace"))


def download(url, dest_dir, filename, timeout=120, public=False):
    """Stream url to dest_dir/filename (name sanitised), size-capped. `public`: see http_get. Returns path."""
    safe = re.sub(r"[^A-Za-z0-9._-]+", "-", filename).strip("-.")[:120] or "book.bin"
    os.makedirs(dest_dir, exist_ok=True)
    path = os.path.join(dest_dir, safe)
    tmp = path + ".partial"
    n = 0
    with http_get(url, timeout, public=public) as r, open(tmp, "wb") as f:
        while True:
            chunk = r.read(1 << 16)
            if not chunk:
                break
            n += len(chunk)
            if n > MAX_BYTES:
                f.close(); os.remove(tmp)
                raise RuntimeError("file larger than 300 MB, refused")
            f.write(chunk)
        if getattr(r, "length", None):
            f.close(); os.remove(tmp)
            raise RuntimeError("the file came cut")
    os.replace(tmp, path)
    return path


def copy_in(src, dest_dir):
    os.makedirs(dest_dir, exist_ok=True)
    safe = re.sub(r"[^A-Za-z0-9._-]+", "-", os.path.basename(src)).strip("-.")[:120] or "book.bin"
    dst = os.path.join(dest_dir, safe)
    shutil.copy2(src, dst)
    return dst


class BaseChannel:
    name = "base"
    legal_note = ""
    network = True

    def __init__(self, cfg=None, library=LIBRARY):
        self.cfg = cfg or {}
        self.library = library

    def available(self):
        return True, "ready"

    def health(self):
        return self.available()

    def search(self, query):
        return []

    def fetch(self, candidate, dest):
        raise NotImplementedError

    # Paid connectors override purchase(). Contract:
    #   - re-quote the live price first and raise RuntimeError if it is above max_price
    #     ({"amount", "currency"}) or in another currency: never charge more than the cap;
    #   - place ONE order, download ONE file into dest, return a receipt dict
    #     {"file": <path inside dest>, "order_id": str, "amount": float, "currency": str};
    #   - raise RuntimeError on any failure, after which nothing may have been charged, or say so in the message.
    def purchase(self, candidate, dest, max_price):
        raise NotImplementedError(f"channel {self.name} does not sell anything")
