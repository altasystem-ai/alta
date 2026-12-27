"""alta_output: what a chart produces (`output`, docs/standards/alta-chart-extensions-0.2.md section 9b, RFC 0057).

Three parties, one job each. The chart's author names sections, each of a block type below, and the limits of the page.
The owner's agent chooses within them and may add sections of its own; the choices are kept in the chart's preferences
file. When the chart runs, a model fills the blocks with data and this module does the rest: it checks, lays out, counts
the pages and cuts.

The preferences file is Markdown: an optional head between two `---` lines (a JSON object, which is YAML too), checked
here, then free text, which only the model that writes reads.

  resolve()    strict: what is wrong with a head, for the one who writes it. Nothing wrong is ever saved.
  settle()     lenient: the same head at run time, against the chart as it is now. A chart that changed since never stops
               its work: a renamed section is followed, what no longer holds is set aside and said.

A block may come from a program of the owner's (`custom.script`), a hook the owner's agent wrote: run by the engine's own
hook runner (lib/alta_hooks.py execute: no shell, no secret in the environment, killed at its time). It is tried before
it is saved, and a program that fails leaves its section out of that run, never more.

Python 3.9 compatible, stdlib only."""
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
import alta_hooks as H  # noqa: E402

ID = re.compile(r"^[a-z][a-z0-9-]{0,31}$")
LANGUAGE = re.compile(r"^[a-z]{2}(-[A-Z]{2})?$")
RENDERINGS = ("page", "message", "speech")
DENSITIES = ("comfortable", "dense")
SIZES = ("A4", "A5", "Letter")
MAX_PREFERENCES = 12000
MAX_ITEMS, MAX_CHARS = 8, 1200              # of a section that gives none
CUSTOM = {"max": 3, "maxItems": 8}          # of a chart that says nothing of the owner's own sections
BLOCK_SECONDS, BLOCK_BYTES = 10, 32 * 1024  # of the program of a section
TITLE_MAX, NAME_MAX, ASK_MIN, ASK_MAX = 40, 60, 10, 400
MAX_LAYOUTS = 60                            # pages laid out at most while it is cut to fit

# The block types (closed: core/charts/output.ts BLOCK_TYPES says the same, tests/output.test.ts compares them). A field: (kind, required).
ITEM = {
    "list": {"text": ("text", True), "note": ("text", False), "flag": ("flag", False)},
    "checklist": {"text": ("text", True), "note": ("text", False)},
    "timeline": {"time": ("time", True), "text": ("text", True), "note": ("text", False)},
    "facts": {"label": ("text", True), "value": ("text", True), "note": ("text", False)},
    "lines": {"text": ("text", True)},
}
BLOCKS = ("text", "callout") + tuple(ITEM)
SHAPES = {
    "text": '{"text": "..."}',
    "callout": '{"text": "one or two sentences"}',
    "list": '{"items": [{"text": "...", "note": "optional", "flag": true when it is urgent}]}',
    "checklist": '{"items": [{"text": "...", "note": "optional"}]}',
    "timeline": '{"items": [{"time": "HH:MM", "text": "...", "note": "optional"}]}',
    "facts": '{"items": [{"label": "...", "value": "...", "note": "optional"}]}',
    "lines": '{"items": [{"text": "a question to answer by hand"}]}',
}
TIME = re.compile(r"^([01][0-9]|2[0-3]):[0-5][0-9]$")


class OutputError(Exception):
    """Something that stops the command, in words for its caller."""


def words(text, language):
    """A Text of a chart in a language: its own, else English."""
    if isinstance(text, dict):
        return str(text.get(language[:2]) or text.get("en") or next(iter(text.values()), ""))
    return str(text or "")


# ------------------------------------------------------------------ the preferences file
def split(raw):
    """(head, free text, problem) of a preferences file."""
    m = re.match(r"^\s*---[ \t]*\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|$)(.*)$", raw, re.S)
    if not m:
        if raw.lstrip().startswith("---"):
            return {}, raw.strip(), "the head has no closing `---` line"
        return {}, raw.strip(), None
    body = m.group(1).strip()
    if not body:
        return {}, m.group(2).strip(), None
    try:
        head = json.loads(body)
    except ValueError as e:
        return {}, m.group(2).strip(), f"the head is not JSON ({e})"
    if not isinstance(head, dict):
        return {}, m.group(2).strip(), "the head is not a JSON object"
    return head, m.group(2).strip(), None


def join(head, text):
    top = f"---\n{json.dumps(head, ensure_ascii=False, indent=2)}\n---\n" if head else ""
    return top + (text.strip() + "\n" if text.strip() else "")


def whole(x, low, high):
    return isinstance(x, int) and not isinstance(x, bool) and low <= x <= high


def resolve(output, head, language="en"):
    """(editions, problems). Each edition of the chart, with the owner's choices when they hold. A problem is
    (edition, index of the section or None, key or None, words)."""
    problems = []
    if not isinstance(head, dict):
        return {}, [(None, None, None, "the head is a JSON object")]
    editions = head.get("editions", {})
    for k in head:
        if k != "editions":
            problems.append((None, None, k, f"`{k}` is not known: the head holds `editions`; anything else is said in the text below it"))
    if not isinstance(editions, dict):
        problems.append((None, None, "editions", "`editions` is an object, by edition")); editions = {}
    for name in editions:
        if name not in output["editions"]:
            problems.append((name, None, None, f"there is no edition `{name}`; there is: {', '.join(output['editions'])}"))
    page = output.get("page") or {}
    rule = {**CUSTOM, "types": list(BLOCKS), **(output.get("custom") or {})}
    out = {}
    for name, base in output["editions"].items():
        mine = editions.get(name, {})

        def say(words_, index=None, key=None, name=name):
            problems.append((name, index, key, words_))
        if not isinstance(mine, dict):
            say("an edition is an object"); mine = {}
        for k in mine:
            if k not in ("title", "language", "maxPages", "density", "renderings", "sections"):
                say(f"`{k}` is not known: an edition holds title, language, maxPages, density, renderings, sections", None, k)
        lang = mine.get("language", language)
        if not isinstance(lang, str) or not LANGUAGE.match(lang):
            say(f"language: {lang!r} is not a language code such as en or fr", None, "language"); lang = language
        name_ = mine.get("title")
        if name_ is not None and not (isinstance(name_, str) and 1 <= len(name_.strip()) <= NAME_MAX and "\n" not in name_):
            say(f"title: 1 to {NAME_MAX} characters, on one line", None, "title"); name_ = None
        most = page.get("maxPages", 1)
        pages = mine.get("maxPages", most)
        if not whole(pages, 1, most):
            say(f"maxPages: {pages!r} is not between 1 and {most}, the most this chart makes", None, "maxPages"); pages = most
        densities = page.get("density") or [DENSITIES[0]]
        density = mine.get("density", densities[0])
        if density not in densities:
            say(f"density: {density!r} is not offered; there is: {', '.join(densities)}", None, "density"); density = densities[0]
        renderings = mine.get("renderings", base.get("renderings") or output["renderings"])
        bad = [r for r in renderings if r not in output["renderings"]] if isinstance(renderings, list) else [renderings]
        if bad or not renderings:
            say(f"renderings: {', '.join(map(str, bad)) or 'none'}: a list of one or more of {', '.join(output['renderings'])}", None, "renderings")
            renderings = base.get("renderings") or output["renderings"]
        listed = mine.get("sections", base["sections"])
        if not isinstance(listed, list) or not listed:
            say("sections: a list of one section or more", None, "sections"); listed = base["sections"]
        # The pages the author opens hold as long as the owner opens none.
        opened = {} if any(isinstance(s, dict) and "page" in s for s in listed) else {s["id"]: s["page"] for s in base["sections"] if isinstance(s, dict) and s.get("page")}
        sections, seen, own = [], set(), 0
        for i, s in enumerate(listed):
            s = {"id": s} if isinstance(s, str) else s
            sid = s.get("id") if isinstance(s, dict) else None
            if not isinstance(sid, str) or not ID.match(sid):
                say("a section is an id, or an object with an `id` (small letters, digits, -)", i); continue
            if sid in seen:
                say(f"{sid} is listed twice", i); continue
            top = s.get("page", opened.get(sid, False))
            top = words(top, lang) if isinstance(top, dict) else top
            if not isinstance(top, bool) and not (isinstance(top, str) and 1 <= len(top.strip()) <= TITLE_MAX and "\n" not in top):
                say(f"{sid}: page: true (a new page starts there), or the title of that page, 1 to {TITLE_MAX} characters", i); continue
            unknown = [k for k in s if k not in ("id", "title", "max", "custom", "page")]
            if unknown:
                say(f"{sid}: `{unknown[0]}` is not known: a section holds id, title, max, page, custom", i); continue
            title = s.get("title")
            if title is not None and not (isinstance(title, str) and 1 <= len(title.strip()) <= TITLE_MAX):
                say(f"{sid}: title: 1 to {TITLE_MAX} characters", i); continue
            if "custom" in s:
                c = s["custom"]
                if sid in output["sections"]:
                    say(f"{sid} is a section of the chart: one of the owner's own takes another id", i); continue
                if not isinstance(c, dict) or [k for k in c if k not in ("type", "ask", "script")]:
                    say(f"{sid}: custom holds type, and ask or script", i); continue
                if c.get("type") not in rule["types"]:
                    say(f"{sid}: type {c.get('type')!r} cannot be added here; there is: {', '.join(rule['types']) or 'none'}", i); continue
                if not title:
                    say(f"{sid}: a section of the owner's own has a title", i); continue
                if ("ask" in c) == ("script" in c):
                    say(f"{sid}: either `ask` (what the section says, in words) or `script` (the name of its program)", i); continue
                if "script" in c and not (isinstance(c["script"], str) and ID.match(c["script"])):
                    say(f"{sid}: script: the name of its program, without .py", i); continue
                if "ask" in c and not (isinstance(c["ask"], str) and ASK_MIN <= len(c["ask"]) <= ASK_MAX):
                    say(f"{sid}: ask: {ASK_MIN} to {ASK_MAX} characters", i); continue
                own += 1
                if own > rule["max"]:
                    say(f"{sid}: {rule['max']} sections of the owner's own at most", i); continue
                d = {"type": c["type"], "max": rule["maxItems"], "ask": c.get("ask"), "script": c.get("script"), "custom": True}
            elif sid not in output["sections"]:
                to = (output.get("renamed") or {}).get(sid)
                say(f"{sid} is not a section of this chart" + (f": it is now {to}" if to else "") + f"; there is: {', '.join(output['sections'])}. A new one is added with `custom`", i); continue
            else:
                d = dict(output["sections"][sid]); title = title or words(d.get("title"), lang)
            most_items = d.get("max", MAX_ITEMS)
            if "max" in s and (d["type"] not in ITEM or not whole(s["max"], 1, most_items)):
                say(f"{sid}: max: " + (f"between 1 and {most_items}" if d["type"] in ITEM else f"a section of type {d['type']} has no items"), i); continue
            seen.add(sid)
            sections.append({"id": sid, "type": d["type"], "title": title, "max": s.get("max", most_items) if d["type"] in ITEM else None,
                             "maxChars": d.get("maxChars", MAX_CHARS), "ask": words(d.get("ask"), "en"), "script": d.get("script"),
                             "custom": bool(d.get("custom")), "page": top, "renderings": d.get("renderings") or list(output["renderings"])})
        missing = [r for r in base.get("required", []) if r not in seen]
        for r in missing:
            say(f"{r} cannot be left out of this edition", None, "sections")
        out[name] = {"id": name, "title": name_.strip() if name_ else words(base["title"], lang), "language": lang, "maxPages": pages, "density": density,
                     "renderings": list(renderings), "sections": sections, "required": list(base.get("required", [])),
                     "yours": bool(mine)}
    return out, problems


def told(p):
    name, index, _, text = p
    return f"{name}: {text}" if name else text


def settle(output, head, language="en"):
    """(editions, notes): a saved head against the chart as it is now. What no longer holds is set aside, one thing at a
    time, and said; an edition that still does not hold takes the chart's own list."""
    head, notes = json.loads(json.dumps(head if isinstance(head, dict) else {})), []
    renamed = output.get("renamed") or {}
    for e in (head.get("editions") or {}).values() if isinstance(head.get("editions"), dict) else []:
        listed = e.get("sections") if isinstance(e, dict) else None
        for i, s in enumerate(listed if isinstance(listed, list) else []):
            sid = s.get("id") if isinstance(s, dict) else s
            if isinstance(sid, str) and sid in renamed and sid not in output["sections"] and not (isinstance(s, dict) and "custom" in s):
                listed[i] = {**s, "id": renamed[sid]} if isinstance(s, dict) else renamed[sid]
    for _ in range(200):
        editions, problems = resolve(output, head, language)
        if not problems:
            return editions, notes
        name, index, key, text = problems[0]
        notes.append(f"set aside: {told(problems[0])}")
        if name is None:
            head.pop(key, None) if key else head.clear()
        elif name not in output["editions"]:
            head["editions"].pop(name)
        elif index is not None:
            head["editions"][name]["sections"].pop(index)
            if not head["editions"][name]["sections"]:
                head["editions"][name].pop("sections")
        elif key == "sections" and text.endswith("cannot be left out of this edition"):
            head["editions"][name]["sections"].append(text.split(" ", 1)[0])
        elif key:
            head["editions"][name].pop(key, None)
        else:
            head["editions"].pop(name)
    return resolve(output, {}, language)[0], notes


# ------------------------------------------------------------------ what a block holds
def block_problem(kind, d):
    """What is wrong with the data of a block, or None."""
    if not isinstance(d, dict):
        return f"an object: {SHAPES[kind]}"
    if "say" in d and not isinstance(d["say"], str):
        return "say: a text"
    if kind not in ITEM:
        if [k for k in d if k not in ("text", "say")] or not isinstance(d.get("text"), str) or not d["text"].strip():
            return f"it holds {SHAPES[kind]}"
        return None
    if [k for k in d if k not in ("items", "say")] or not isinstance(d.get("items"), list):
        return f"it holds {SHAPES[kind]}"
    for i, it in enumerate(d["items"]):
        if not isinstance(it, dict):
            return f"item {i + 1}: an object, as in {SHAPES[kind]}"
        for k in it:
            if k not in ITEM[kind]:
                return f"item {i + 1}: `{k}` is not known; it holds {', '.join(ITEM[kind])}"
        for k, (what, required) in ITEM[kind].items():
            v = it.get(k)
            if v is None or v == "":
                if required:
                    return f"item {i + 1}: {k} is missing"
            elif what == "flag" and not isinstance(v, bool):
                return f"item {i + 1}: {k} is true or false"
            elif what != "flag" and not isinstance(v, str):
                return f"item {i + 1}: {k} is a text, in quotes"
            elif what == "time" and not TIME.match(v):
                return f"item {i + 1}: time is HH:MM, not {v[:20]!r}"
    return None


def run_block(folder, section):
    """(data, None) or (None, reason): the program of one of the owner's sections, run once."""
    path = os.path.join(folder, section["script"] + ".py")
    if not os.path.isfile(path) or os.path.islink(path):
        return None, f"its program {section['script']}.py is not there"
    status, raw, err = H.execute(["/usr/bin/python3", "-I", os.path.abspath(path)], BLOCK_SECONDS, BLOCK_BYTES)
    if status != "ok":
        last = (err.strip().splitlines() or [""])[-1][:200]
        what = {"timeout": f"it took more than {BLOCK_SECONDS} seconds", "too-big": "it printed too much"}.get(status, status)
        return None, what + (f": {last}" if last else "")
    try:
        d = json.loads(raw.decode("utf-8"))
    except ValueError:
        printed = " ".join(raw.decode("utf-8", "replace").split())[:200]
        return None, (f"its program {section['script']}.py did not print JSON. It printed: {printed or 'nothing'}. "
                      f"Print it with print(json.dumps(...)), after import json, in this shape: {SHAPES[section['type']]}")
    bad = block_problem(section["type"], d)
    if not bad and section["type"] in ITEM and not d["items"]:
        bad = "it printed no item"
    return (None, bad) if bad else (d, None)


def fill(edition, doc, folder, as_is=False):
    """(kept, problems, notes): the sections of an edition with their data. `doc`: { sections: { <id>: data } }."""
    given = doc.get("sections") if isinstance(doc, dict) else None
    if not isinstance(given, dict):
        return [], ['the file holds {"sections": {"<section>": ...}}'], []
    kept, problems, notes = [], [], []
    mine = {s["id"] for s in edition["sections"]}
    for sid in given:
        if sid not in mine:
            notes.append(f"{sid}: not a section of this edition, left out")
    for s in edition["sections"]:
        sid = s["id"]
        if s["script"]:
            d, bad = run_block(folder, s)
            if bad:
                notes.append(f"REPAIR {sid}: {bad}. Left out this time"); continue
        else:
            d = given.get(sid)
            bad = "nothing was written for it" if d is None else block_problem(s["type"], d)
            if d is None and sid not in edition["required"]:
                notes.append(f"{sid}: nothing written, left out"); continue
            if bad:
                (notes if as_is else problems).append(f"{sid}: {bad}" + (". Left out" if as_is else "")); continue
        d = json.loads(json.dumps(d))
        if s["type"] in ITEM:
            if not d["items"]:
                continue
            if len(d["items"]) > s["max"]:
                notes.append(f"{sid}: {len(d['items'])} items, the first {s['max']} kept"); d["items"] = d["items"][:s["max"]]
        elif len(d["text"]) > s["maxChars"]:
            notes.append(f"{sid}: {len(d['text'])} characters, cut at {s['maxChars']}")
            d["text"] = d["text"][:s["maxChars"]].rsplit(" ", 1)[0].rstrip(" ,;:") + " …"
        kept.append((s, d))
    if not kept and not problems:
        problems.append("no section has anything in it")
    return kept, problems, notes


# ------------------------------------------------------------------ the renderings
# French puts a space before these signs and inside its quotes: it never ends a line, so that no line starts with a sign.
BEFORE, AFTER = re.compile(r" (?=[:;!?»%€](?:\W|$))"), re.compile(r"(?<=«) ")


def esc(t):
    return html.escape(AFTER.sub("\u00a0", BEFORE.sub("\u00a0", str(t))))


def shown(kept, rendering):
    """The sections that go in a rendering."""
    return [(s, d) for s, d in kept if rendering in s["renderings"]]


BOLD = re.compile(r"\*\*(\S(?:[^*\n]*\S)?)\*\*")


def rich(t):
    """A text of a block: `**words**` are bold, on the page and in the message; the speech says them like the rest."""
    return BOLD.sub(r"<b>\1</b>", esc(t))


def plain(d, bold=r"\1"):
    """The data of a block with its bold words as `bold` says, for what is not a page."""
    if isinstance(d, str):
        return BOLD.sub(bold, d)
    if isinstance(d, dict):
        return {k: plain(v, bold) for k, v in d.items()}
    return [plain(v, bold) for v in d] if isinstance(d, list) else d


def note(it):
    return f' <span class="note">{rich(it["note"])}</span>' if it.get("note") else ""


def block_html(s, d):
    head, kind = f"<h2>{esc(s['title'])}</h2>", s["type"]
    if kind not in ITEM:
        body = "".join(f"<p>{rich(x.strip())}</p>" for x in re.split(r"\n\s*\n", d["text"]) if x.strip())
    elif kind == "lines":
        body = "".join(f'<div class="asked"><span>{rich(i["text"])}</span><div class="rule"></div></div>' for i in d["items"])
    else:
        first = {"checklist": lambda i: '<span class="box"></span>', "timeline": lambda i: f'<span class="time">{esc(i["time"])}</span>',
                 "facts": lambda i: f'<span class="label">{rich(i["label"])}</span>'}.get(kind, lambda i: "")

        def main(i):
            if kind == "facts":
                return f'<span class="value">{rich(i["value"])}</span>'
            return f'<span class="flag">{rich(i["text"])}</span>' if i.get("flag") else rich(i["text"])
        body = "<ul>" + "".join(f'<li>{first(i)}<span class="body">{main(i)}{note(i)}</span></li>' for i in d["items"]) + "</ul>"
    return f'<section class="b-{kind}" data-section="{esc(s["id"])}">{head}{body}</section>'


def sheets_html(edition, kept, date):
    """The pages: a section with `page` opens one, with its title when it gives one. When that section has nothing in it,
    the next one of its page opens it."""
    at, tops = {}, [True]
    for i, s in enumerate(edition["sections"]):
        if i and s.get("page"):
            tops.append(s["page"])
        at[s["id"]] = len(tops) - 1
    out, last = [], None
    for s, d in kept:
        n = at[s["id"]]
        if n != last:
            top = tops[n] if out else edition["title"]
            out.append([f'<h1>{esc(top)}</h1><div class="date">{esc(date)}</div>' if isinstance(top, str) else ""]); last = n
        out[-1].append(block_html(s, d))
    return out


def page_html(output, edition, kept, date, theme, cut):
    page = output.get("page") or {}
    with open(os.path.join(os.path.dirname(os.path.realpath(__file__)), "alta_output.css"), encoding="utf-8") as f:
        css = f"@page {{ size: {page.get('size', 'A4')}; margin: {'11mm' if page.get('size') == 'A5' else '18mm'}; }}\n" + f.read() + "\n" + theme
    sheets = sheets_html(edition, kept, date)
    if cut:
        sheets[-1].append(f'<div class="cut">{esc(cut)}</div>')
    return (f'<!doctype html><html lang="{edition["language"]}"><head><meta charset="utf-8">'
            '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:">'
            f'<title>{esc(edition["title"])}</title><style>{css}</style></head><body class="{edition["density"]}" data-edition="{esc(edition["id"])}">'
            + "".join(f'<div class="sheet">{"".join(x)}</div>' for x in sheets) + "</body></html>")


def missing_end(text):
    """The brackets that would make this JSON whole when nothing else is wrong with it, or "": models forget the last ones."""
    left, quoted, skip = [], False, False
    for ch in text:
        if skip:
            skip = False
        elif quoted:
            skip, quoted = ch == "\\", ch != '"'
        elif ch == '"':
            quoted = True
        elif ch in "{[":
            left.append("}" if ch == "{" else "]")
        elif ch in "}]" and left:
            left.pop()
    end = "".join(reversed(left))
    try:
        json.loads(text + end)
    except ValueError:
        return ""
    return end


def message_text(edition, kept, date):
    lines, colon = [f"*{edition['title']}*, {date}"], " :" if edition["language"][:2] == "fr" else ":"
    for s, d in shown(kept, "message"):
        d = plain(d, r"*\1*")
        lines += ["", f"*{s['title']}*"]
        if s["type"] not in ITEM:
            lines.append(d["text"].strip()); continue
        for i in d["items"]:
            more = f" ({i['note'].strip().rstrip('.')})" if i.get("note") else ""
            lines.append({"checklist": lambda: f"☐ {i['text']}{more}", "timeline": lambda: f"{i['time']}  {i['text']}{more}",
                          "facts": lambda: f"{i['label']}{colon} {i['value']}{more}"}.get(s["type"], lambda: f"- {'❗ ' if i.get('flag') else ''}{i['text']}{more}")())
    return "\n".join(lines) + "\n"


def speech_text(edition, kept):
    """What is said aloud: the block's `say`, else its content as sentences. No box, no list mark."""
    def sentence(t):
        t = t.strip()
        return t if t[-1:] in ".!?…" else t + "."
    lines = [sentence(edition["title"])]
    for s, d in shown(kept, "speech"):
        d = plain(d)
        if d.get("say", "").strip():
            lines.append(d["say"].strip()); continue
        if s["type"] not in ITEM:
            lines.append(f"{sentence(s['title'])} {d['text'].strip()}"); continue
        said = [sentence(f"{i['time']}, {i['text']}" if s["type"] == "timeline" else f"{i['label']}, {i['value']}" if s["type"] == "facts" else i["text"]) for i in d["items"]]
        lines.append(" ".join([sentence(s["title"])] + said))
    return "\n\n".join(lines) + "\n"


BROWSERS = ("Google Chrome", "Chromium", "Microsoft Edge", "Brave Browser")


def browser():
    """The Chromium-family browser that prints the page, or None. $ALTA_CHROME names another."""
    if os.environ.get("ALTA_CHROME"):
        return os.environ["ALTA_CHROME"]
    for root in ("/Applications", os.path.join(H.HOME, "Applications")):
        for b in BROWSERS:
            p = os.path.join(root, b + ".app", "Contents", "MacOS", b)
            if os.access(p, os.X_OK):
                return p
    for b in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"):
        if shutil.which(b):
            return shutil.which(b)
    return None


def print_page(program, source, pdf):
    """The number of pages of the PDF made from an HTML file."""
    profile = tempfile.mkdtemp(prefix="alta-output-")   # never the owner's own browser profile
    argv = [program, "--headless=new", "--disable-gpu", "--no-first-run", "--disable-background-networking", "--disable-component-update",
            "--use-mock-keychain",   # a page to print needs no secret: macOS never asks about the keychain
            "--disable-extensions", "--disable-sync", f"--user-data-dir={profile}", "--no-pdf-header-footer", f"--print-to-pdf={pdf}"]
    if hasattr(os, "geteuid") and os.geteuid() == 0:
        argv.append("--no-sandbox")   # Chromium starts for root no other way
    if os.path.exists(pdf):
        os.unlink(pdf)
    try:
        subprocess.run(argv + ["file://" + source], stdin=subprocess.DEVNULL, capture_output=True, timeout=90, check=False)
    except (OSError, subprocess.TimeoutExpired) as e:
        raise OutputError(f"the browser did not print the page ({e.__class__.__name__})")
    finally:
        shutil.rmtree(profile, ignore_errors=True)
    try:
        with open(pdf, "rb") as f:
            n = len(re.findall(rb"/Type\s*/Page\b", f.read()))
    except OSError:
        n = 0
    if not n:
        raise OutputError("the browser printed no page")
    return n


def lay_out(output, edition, kept, date, theme, base, as_is=False):
    """(path of the PDF, notes); of the HTML when the machine has no browser to print it. It is cut to the pages allowed:
    the last item of the first section that may lose one, in the chart's order (`cut`), then the owner's own sections; a
    section never loses its last item."""
    program, source, pdf = browser(), base + ".html", base + ".pdf"
    kept = shown(kept, "page")
    data = {s["id"]: d for s, d in kept}
    order = [i for i in list(output.get("cut") or []) + [s["id"] for s, _ in kept if s["custom"]] if i in data]
    gone, notes = {}, []
    for _ in range(MAX_LAYOUTS):
        cut = " · ".join(f"{next(s['title'] for s, _ in kept if s['id'] == i)} −{n}" for i, n in gone.items())
        with open(source, "w", encoding="utf-8") as f:
            f.write(page_html(output, edition, kept, date, theme, cut))
        if not program:
            return source, ["no browser of the Chrome family is on this machine: the page is HTML, its pages were not counted"]
        n = print_page(program, source, pdf)
        if n <= edition["maxPages"]:
            if gone:
                notes.append("cut to fit: " + ", ".join(f"{i} −{k}" for i, k in gone.items()))
            return pdf, notes + [f"{n} page(s), {edition['maxPages']} allowed"]
        victim = next((i for i in order if len(data[i].get("items", [])) > 1), None)
        if victim is None:
            break
        data[victim]["items"].pop(); gone[victim] = gone.get(victim, 0) + 1
    if as_is:
        return pdf, notes + [f"{n} pages, {edition['maxPages']} allowed: made as it is"]
    longest = max(kept, key=lambda x: len(json.dumps(x[1], ensure_ascii=False)))[0]["id"]
    raise OutputError(f"{n} pages, {edition['maxPages']} allowed, and nothing more may be cut: write less, {longest} first")
