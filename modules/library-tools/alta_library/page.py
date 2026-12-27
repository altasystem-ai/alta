"""alta-library page: the words of a public web page, kept on this machine for notes.

alta-library page <https url> --slug S [--title T] [--author A] [--min-words N] [--force] [--dry-run]
1. Opens the page once, as anyone would: no account, no cookie. A page behind a subscription is said (REASON), never
   opened another way. A page with almost no text of its own (under --min-words, default 200) that is the contents of
   a guide, mostly links, leads to its parts: the pages it links to under its own address, ten at most, in its order.
   A part that cannot be read is said (WARN, INDEX.md, source.json).
2. Keeps the article: its headings, paragraphs, lists, tables and code, without the menus around it. A picture is
   only known by its description.
3. Writes it in books/<slug>/chapters/, cut at its own headings when it is long, and _sources/<slug>/source.json.
Exit 0 ok, 1 error, 2 the page cannot be read (REASON says why), 3 this machine has no network (OFFLINE): to try again."""
import datetime, http.client, json, os, re, ssl, sys, urllib.error, urllib.request
from urllib.parse import urldefrag, urljoin

from library_fetch.channels.base import UA, offline, on_the_public_web, public_url

from alta_library.listen import Unread
from alta_library.paths import LIBRARY

MAX_BYTES = 10 * 1024 * 1024
PART_WORDS = 1200
MAX_PARTS = 10
BLOCKS = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "pre", "blockquote", "tr", "dt", "dd", "figcaption", "img"]
AROUND = ["script", "style", "noscript", "template", "nav", "footer", "form", "button", "svg", "iframe", "dialog"]
INLINE = ["a", "abbr", "b", "bdi", "bdo", "cite", "code", "data", "del", "dfn", "em", "font", "i", "ins", "kbd", "label", "mark", "q", "s", "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var"]


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        return None


def opened(url):
    """(final address, bytes, the encoding the site says) of an HTML page. Each address it sends to is checked like the first."""
    opener = urllib.request.build_opener(_NoRedirect, urllib.request.HTTPSHandler(context=ssl.create_default_context()))
    for _ in range(6):
        if not public_url(url) or not on_the_public_web(urllib.request.urlparse(url).hostname):
            raise Unread("the address is not one of the public web")
        try:
            with opener.open(urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html"}), timeout=30) as r:
                kind = r.headers.get("Content-Type") or ""
                if "html" not in kind.lower():
                    raise Unread("the address does not give a web page")
                body = r.read(MAX_BYTES + 1)
                if len(body) > MAX_BYTES:
                    raise Unread("the page is too large")
                if getattr(r, "length", None):
                    raise Unread("the page came cut")
                said = re.search(r"charset\s*=\s*[\"']?([\w.:-]+)", kind, re.I)
                return url, body, said.group(1) if said else None
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308) and e.headers.get("Location"):
                url = urljoin(url, e.headers["Location"])
                continue
            raise Unread("the page asks for an account" if e.code in (401, 402) else f"the site answered {e.code}")
        except (OSError, ValueError, http.client.HTTPException) as e:
            raise Unread(f"the page did not open ({str(e)[:80]})")
    raise Unread("the page sends from address to address")


def flat(node):
    return " ".join(node.get_text(" ", strip=True).split())


def size(node):
    return len(flat(node).split())


def linked(node):
    return sum(size(a) for a in node.find_all("a", href=True))


def article(body, encoding=None):
    """The part of the page that holds its own words, without what is around them."""
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(body, "html.parser", from_encoding=encoding)
    for s in soup.find_all("script", type="application/ld+json"):
        if re.search(r'"isAccessibleForFree"\s*:\s*"?false', s.get_text(), re.I):
            raise Unread("the page is behind a subscription")
    for t in soup.select(", ".join(f"h{n} button" for n in range(1, 7))):
        t.unwrap()   # a heading that opens and closes its text
    for t in soup(AROUND):
        t.decompose()
    for t in soup("aside"):
        # A caution set apart belongs to the article; what is beside it, or a list of links, does not.
        if t.decomposed or (t.find_parent(["article", "main"]) and 2 * linked(t) < size(t)):
            continue
        t.decompose()
    whole = soup.body or soup
    # The article, when the page marks one that holds most of it; a page of several of them is read whole.
    marked = [*soup.find_all("article"), *soup.find_all("main"), *soup.find_all(attrs={"role": "main"})]
    inner = max(marked, key=size, default=None)
    if inner is None or size(inner) < 0.4 * size(whole):
        return whole
    beside = [m for m in marked if m is not inner and inner not in m.parents and m not in inner.parents]
    return whole if any(size(m) >= 0.2 * size(inner) for m in beside) else inner


def sections(root):
    """[(heading or "", text)] of the page's words, in order: its blocks, and the text set in none."""
    from bs4 import CData, NavigableString
    parts, loose = [["", []]], []

    def say(text):
        if text.strip():
            parts[-1][1].append(text)

    def settle():
        text = " ".join("".join(n if type(n) is str else n.get_text() for n in loose).split())
        in_links = sum(0 if type(n) is str else size(n) if n.name == "a" else linked(n) for n in loose)
        if re.search(r"\w", text) and in_links < len(text.split()):   # links alone, in no block, are a menu
            say(text)
        loose.clear()

    def block(n):
        """Says the block; false when it has no words of its own."""
        if n.name == "img":
            text = f"[image: {' '.join(n['alt'].split())}]" if (n.get("alt") or "").strip() else ""
        elif n.name == "pre":
            text = n.get_text().strip("\n")
        elif n.name == "tr":
            text = " | ".join(flat(c) for c in n.find_all(["th", "td"]))
        else:
            text = flat(n)
            text = f"- {text}" if n.name == "li" and text else text
        if text.strip() and n.name in ("h1", "h2"):
            parts.append([text, []])
        say(text)
        return bool(text.strip())

    def walk(node):
        for n in node.children:
            if isinstance(n, NavigableString):
                if type(n) in (NavigableString, CData):
                    loose.append(str(n))
            elif n.name in BLOCKS:
                settle()
                if not block(n):
                    walk(n)
                    settle()
            elif n.name in INLINE and not n.find(BLOCKS):
                loose.append(n)
            elif n.name != "br" or (n.find_next_sibling() is not None and n.find_next_sibling().name == "br"):
                settle()
                walk(n)
                settle()
            else:
                loose.append(" ")

    walk(root)
    settle()
    return [(h, "\n\n".join(t)) for h, t in parts if t]


def licence_of(body):
    """The free licence the page states by a link, or ""."""
    from bs4 import BeautifulSoup
    for a in BeautifulSoup(body, "html.parser").find_all(["a", "link"], href=True):
        m = re.match(r"https?://creativecommons\.org/(licenses|publicdomain)/([a-z-]+)/([\d.]+)", a["href"])
        if m:
            return f"CC0 {m.group(3)}" if m.group(2) == "zero" else "public domain mark" if m.group(1) == "publicdomain" else f"CC {m.group(2).upper()} {m.group(3)}"
    return ""


def parts_under(url, root):
    """The pages a contents page links to under its own address, in its order. A short page of words is not one."""
    if 3 * linked(root) < size(root) - sum(size(h) for h in root.find_all(re.compile("^h[1-6]$"))):
        return []
    base = url.split("?")[0].split("#")[0]
    base, out = base[: base.rindex("/") + 1], []
    if base.count("/") < 4:
        return []   # the front page of a site is not a guide
    for a in root.find_all("a", href=True):
        to = urldefrag(urljoin(url, a["href"]))[0]
        if to.startswith(base) and to not in (url, base, *out) and public_url(to):
            out.append(to)
    return out if len(out) <= MAX_PARTS else []   # more than that is a site, not a guide


def grouped(sections):
    """Sections joined until each part is worth a file; a part is named after its first heading."""
    out = []
    for heading, text in sections:
        if out and len(out[-1][1].split()) < PART_WORDS:
            out[-1] = (out[-1][0] or heading, f"{out[-1][1]}\n\n{text}")
        else:
            out.append((heading, text))
    return out


def main(argv):
    if not argv or "-h" in argv or "--help" in argv:
        print(__doc__); return 0
    opts, pos, it = {}, [], iter(argv)
    for a in it:
        if a in ("--force", "--dry-run"): opts[a[2:]] = True
        elif a in ("--slug", "--title", "--author", "--min-words"): opts[a[2:]] = next(it, None)
        elif a.startswith("--"): print(f"FAIL unknown option {a}"); return 1
        else: pos.append(a)
    slug = opts.get("slug") or ""
    url = public_url(pos[0]) if len(pos) == 1 else None
    if not url or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug) or not re.fullmatch(r"\d{1,5}", opts.get("min-words") or "200"):
        print("FAIL usage: alta-library page <https address of a public page> --slug <kebab-case>"); return 1
    chapters, source = os.path.join(LIBRARY, "books", slug, "chapters"), os.path.join(LIBRARY, "_sources", slug)
    if os.path.isfile(os.path.join(chapters, "INDEX.md")) and not opts.get("force"):
        try:
            with open(os.path.join(source, "source.json"), encoding="utf-8") as f:
                kept = json.load(f).get("asked")
        except (OSError, ValueError):
            kept = None
        if kept != url:
            print(f"FAIL {slug} is the text of another source ({kept or 'not a web page'}): choose another --slug"); return 1
        print(f"OK {slug} already kept"); print("END"); return 0
    if opts.get("dry-run"):
        print(f"OK dry run: would keep {url} in books/{slug}/"); print("END"); return 0
    try:
        final, body, encoding = opened(url)
        root = article(body, encoding)
        first, more, missing = sections(root), [], []
        parts, site = grouped(first), {h for h, _ in first}
        if sum(len(t.split()) for _, t in parts) < int(opts.get("min-words") or 200):
            for to in parts_under(final, root):
                try:
                    own = sections(article(*opened(to)[1:]))
                    # One part per page, named by the page's own title, not by the site's that heads them all.
                    parts.append((next((h for h, _ in own if h and h not in site), "") or to[len(final[: final.rindex("/") + 1]):], "\n\n".join(t for _, t in own)))
                    more.append(to)
                except Unread as e:
                    print(f"WARN {to}: {e}")
                    missing.append({"url": to, "why": str(e)})
            if missing and offline():
                raise Unread("this machine has no network")
        total = sum(len(t.split()) for _, t in parts)
        if total < int(opts.get("min-words") or 200):
            raise Unread(f"almost no text on the page ({total} words)")
    except Unread as e:
        if offline():
            print("OFFLINE this machine has no network"); print("END"); return 3
        print(f"REASON {e}"); print("END"); return 2
    cell = lambda s: " ".join(str(s).split()).replace("|", "/")[:90]
    title = cell(opts.get("title") or parts[0][0] or slug)
    os.makedirs(chapters, exist_ok=True)
    for f in os.listdir(chapters):
        if re.fullmatch(r"\d{2,3}\.txt|INDEX\.md", f):
            os.remove(os.path.join(chapters, f))
    rows = []
    for n, (heading, text) in enumerate(parts, 1):
        with open(os.path.join(chapters, f"{n:02d}.txt"), "w", encoding="utf-8") as f:
            f.write(text + "\n")
        name, words = cell(heading) or ("The page" if len(parts) == 1 else "Beginning"), len(text.split())
        rows.append(f"| {n} | {name} | {name} | {n:02d}.txt | {words} | {words} |")
    with open(os.path.join(chapters, "INDEX.md"), "w", encoding="utf-8") as f:
        f.write(f"# {title}: web page\n\nSource format: web page (pictures are only known by their description) · chapters: {len(parts)} · words: {total}\n\n"
                + "".join(f"Missing, not read: {m['url']} ({m['why']})\n\n" for m in missing) +
                "| # | Title | Cite as | File | Words | wc -w |\n|---|---|---|---|---|---|\n" + "\n".join(rows) + "\n")
    os.makedirs(source, exist_ok=True)
    with open(os.path.join(source, "source.json"), "w", encoding="utf-8") as f:
        json.dump({"slug": slug, "channel": "page", "asked": url, "origin": final, **({"parts": more} if more else {}), **({"missing": missing} if missing else {}), "title": title, "author": opts.get("author") or "",
                   "date": datetime.date.today().isoformat(), "licence": licence_of(body) or "public page, kept for this machine's notes only",
                   "format": "page"}, f, ensure_ascii=False, indent=2)
    print(f"OK {slug} | {len(parts)} parts | {total} words | books/{slug}/chapters/INDEX.md")
    print("END")
    return 0
