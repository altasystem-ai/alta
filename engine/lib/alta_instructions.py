"""alta_instructions: the engine's rules in the main agent's instructions file, checked and put back.

The engine writes one managed block per templates/main-workspace/<module>.md into the main workspace AGENTS.md
(alta-bootstrap step M1, lib/alta_blocks.py). This module is what M1, the read-only check and the repair share, so the
three always agree on the file, the templates and the owner's values:

  workspace()                 the main workspace folder: ALTA_MAIN_WORKSPACE, else <runtime home>/workspace
  agents_file()               <workspace>/AGENTS.md
  templates(engine)           [(module, path)] of every templates/main-workspace/*.md, sorted; for a runtime with rules of
                              its own (templates/main-workspace/<runtime>/), those instead
  owner_values(cfg, slug)     {"owner_name", "OWNER_NAME"}: system.toml display_name, else the owner slug capitalized
  runtime_template(name)      the runtime's own starter file (OpenClaw: docs/reference/templates/<name> of the installed
                              openclaw package), without its YAML header; None when not found. A runtime that ships none
                              (Hermes) starts from a title
  check(engine, path)         {"file", "state", "blocks": [{module, state, detail}]} read only: the file's state is the
                              worst of its blocks (ok < drift < missing < unmarked < malformed), "absent" without file
  write(path, new, old, by)   writes new atomically; a file that existed keeps its mode and its previous text is copied
                              first to ~/.local/share/archive/<day>/<by>/AGENTS-<HHMMSS>.md (mode 600), whose path is
                              returned; a new file gets mode 600 (OpenClaw's own mode in a workspace), None returned
  plan(text, engine, values)  (new_text, [{module, action, detail}]) for every module: ok, append, replace, unmarked,
                              malformed, values (a placeholder without value); the text outside the markers never changes

A block whose markers are broken, or an older hand-written section with the same heading ("unmarked"), is never
written over: a person decides. Python 3.9 compatible, standard library only.
"""
import datetime
import glob
import json
import os
import re
import shutil

import alta_blocks
import alta_runtime as RT

ORDER = ("ok", "drift", "missing", "unmarked", "malformed")


def workspace():
    return os.path.expanduser(os.environ.get("ALTA_MAIN_WORKSPACE") or RT.runtime_path("workspace"))


def agents_file():
    return os.path.join(workspace(), "AGENTS.md")


def templates(engine):
    folder = os.path.join(engine, "templates", "main-workspace")
    own = os.path.join(folder, RT.current())
    return [(os.path.splitext(os.path.basename(p))[0], p)
            for p in sorted(glob.glob(os.path.join(own if os.path.isdir(own) else folder, "*.md")))]


def owner_values(cfg, slug=None):
    cfg = cfg or {}
    name = cfg.get("display_name") or (slug or cfg.get("owner") or "").capitalize() or None
    return {"owner_name": name, "OWNER_NAME": name}


def runtime_bin():
    return os.environ.get("ALTA_BOOTSTRAP_OPENCLAW", "openclaw")


def runtime_template(name):
    """OpenClaw's own starter file `name` (docs/reference/templates/<name> of the installed openclaw package, the file it
    seeds a new workspace with), without its YAML header; None when it is not found. ALTA_OPENCLAW_TEMPLATES names
    the templates folder instead (tests). The command is looked for on PATH, then in the runtime's own bin folders."""
    if RT.current() != RT.DEFAULT:
        return f"# {name}\n"
    folder = os.environ.get("ALTA_OPENCLAW_TEMPLATES")
    if not folder:
        b = runtime_bin()
        exe = shutil.which(b) or next((os.path.join(d, b) for d in RT.runtime_bins()
                                       if os.access(os.path.join(d, b), os.X_OK)), None)
        if not exe:
            return None
        d = os.path.dirname(os.path.realpath(exe))
        for _ in range(6):
            try:
                if json.load(open(os.path.join(d, "package.json"), encoding="utf-8")).get("name") == "openclaw":
                    break
            except (OSError, ValueError):
                pass
            d = os.path.dirname(d)
        else:
            return None
        folder = os.path.join(d, "docs", "reference", "templates")
    try:
        text = open(os.path.join(folder, name), encoding="utf-8").read()
    except OSError:
        return None
    m = re.match(r"\A---\n.*?\n---\n", text, re.S)
    return (text[m.end():] if m else text).lstrip("\n") or None


def check(engine, path=None):
    path = path or agents_file()
    tpls = templates(engine)
    try:
        text = open(path, encoding="utf-8").read()
    except FileNotFoundError:
        return {"file": path, "state": "absent",
                "blocks": [{"module": m, "state": "missing", "detail": "no AGENTS.md"} for m, _ in tpls]}
    except (OSError, UnicodeDecodeError) as e:
        return {"file": path, "state": "unreadable", "detail": e.__class__.__name__, "blocks": []}
    blocks = []
    for module, tpl in tpls:
        state, detail = alta_blocks.compare(text, module, open(tpl, encoding="utf-8").read())
        blocks.append({"module": module, "state": state, "detail": detail})
    worst = max((ORDER.index(b["state"]) for b in blocks), default=0)
    return {"file": path, "state": ORDER[worst], "blocks": blocks}


def plan(text, engine, values):
    new, out = text, []
    for module, tpl in templates(engine):
        detect, body, missing = alta_blocks.render(open(tpl, encoding="utf-8").read(), values)
        if missing:
            out.append({"module": module, "action": "values", "template": tpl,
                        "detail": "no value for " + ", ".join("{{" + m + "}}" for m in missing)})
            continue
        action, after, detail = alta_blocks.plan(new, module, body, detect)
        out.append({"module": module, "action": action, "detail": detail, "template": tpl})
        if after is not None:
            new = after
    return new, out


def _private(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)


def write(path, new, old=None, by="bootstrap"):
    bak = None
    if old is None:
        os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
        mode = 0o600
    else:
        d = os.path.join(os.path.expanduser("~"), ".local", "share", "archive", datetime.date.today().isoformat(), by)
        bak = os.path.join(d, f"AGENTS-{datetime.datetime.now().strftime('%H%M%S')}.md")
        n = 1
        while os.path.exists(bak):
            n += 1
            bak = os.path.join(d, f"AGENTS-{datetime.datetime.now().strftime('%H%M%S')}-{n}.md")
        _private(bak, old)
        mode = os.stat(path).st_mode & 0o777
    tmp = path + ".alta.tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(new)
    os.chmod(tmp, mode)
    os.replace(tmp, path)
    return bak
