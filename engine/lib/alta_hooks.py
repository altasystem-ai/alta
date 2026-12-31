"""alta_hooks: run an owner's hooks for a shared tool (R-053, plan architect/plans/2026-11-25-briefing-reference-module.md).

A tool declares hook points in its chart (`<tool>/chart.json`, field `hooks`, kind section | value | record; read
through lib/alta_chart.py). The owner fills them in `overlays/<tool>/hooks.json` of the owner's `core` repo (the OS
repo); the values the owner chooses in Alta OS are those of the chart's release record
(`~/.local/state/alta/charts/<tool>/release.json`, field `values`). This module resolves, runs and checks those
hooks the same way for every tool:

  - resolution: `command[0]` is a bare name; `~/.local/bin/<name>` must be a symlink whose target resolves into the
    owner's core repo (or its main checkout when run from a linked worktree), in the module's filler folder
    `overlays/<module>/hooks/` (R-059; legacy owner module folders `scripts/<module>/` still resolve), never in Engine,
    or tool code (`agents/`, `lib/`, `views/`, `tools/`, `scripts/<purpose>/`).
    Anything else is refused;
  - execution: argv only, never a shell; environment reduced to HOME, PATH, TZ, LANG (no secret); stdin closed;
    the declared `timeout_s`; output capped at 64 KB; the child runs in its own process group, killed on timeout;
  - failure: a missing, failing, slow or out-of-contract hook never fails the caller. section: nothing printed;
    value: the declared default; record: `FAIL <tool>.<point> <reason>`. Each skip appends one line to
    `~/.local/share/<tool>/hooks.log`. This holds for any error, expected or not (a malformed machine config, a bad
    regex in the chart, a bug): run_hook maps it to the same output. Only when chart.json itself does not parse is
    the point's kind unknown, and then nothing is printed;
  - contract: a hook whose `contract_checked` is older than the declared `contract` is not run (treated as missing).

$ALTA_LINK_DIR (tests and pre-merge dry runs only) replaces ~/.local/bin as the place hook commands are looked up.
Tool lookup, first hit wins: $ALTA_TOOL_DIRS (colon-separated dirs holding <tool>/chart.json), the owner repo's
`tools/<tool>/`, the Engine checkout's `tools/<tool>/` (this code's checkout), then the workflows
checkout `<checkout>/<tool>/`
($ALTA_WORKFLOWS, else system.toml `workflows`, which alta-bootstrap --with records), then Alta OS modules/<tool>/
($ALTA_PACKAGES_DIR in tests). Python 3.9 compatible, stdlib only
(charts and fillers are JSON; parse_toml/load_toml remain for a module's own private configuration: a
strict TOML subset parser is used when tomllib is missing).
"""
import datetime as _dt
import os
import re
import selectors
import signal
import subprocess
import sys
import time

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
import alta_owner  # noqa: E402
import alta_chart  # noqa: E402

HOME = os.path.expanduser("~")
OUTPUT_CAP = 64 * 1024
KINDS = ("section", "value", "record")                 # run-time kinds (R-053)
WHENS = ("run", "render")                               # R-053 amendment 2026-11-28: agents also get render points
RENDER_KINDS = ("addendum", "extend")
EXTEND_FIELDS = ("tools.allow", "tools.exec.allow", "automations")
RECORD_RE = re.compile(r"^(OK|STATUS|ALERT|FAIL)( .*)?$")
NAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$")
POINT_RE = re.compile(r"^[a-z][a-z0-9-]{0,40}$")
PLACEHOLDER_RE = re.compile(r"\{([a-z_]+)\}")
FORBIDDEN_DIRS = ("tools",)   # tool code; Engine folders are alta_owner.is_engine_rel: never an owner hook


def _forbidden(rel):
    """Top folder name (or scripts/<purpose>) when repo-relative `rel` is Engine or tool code, else None."""
    parts = rel.split(os.sep)
    if parts[0] in FORBIDDEN_DIRS:
        return parts[0]
    if alta_owner.is_engine_rel("/".join(parts)):
        return "/".join(parts[:2]) if parts[0] == "scripts" else parts[0]
    return None


class HookError(Exception):
    """A registry or declaration problem (reported, never raised to a tool's caller by run_hook)."""


# ------------------------------------------------------------------ minimal TOML (a module's private configuration only)
class _Toml:
    """Strict subset: comments, [table.sub] headers (bare or quoted keys), key = value with basic/literal strings,
    integers, floats, booleans, arrays (multi-line allowed) and inline tables. Raises ValueError with a line number."""

    def __init__(self, text):
        self.s, self.i, self.n = text, 0, len(text)

    def line(self):
        return self.s.count("\n", 0, self.i) + 1

    def err(self, why):
        raise ValueError(f"line {self.line()}: {why}")

    def ws(self, newlines=False):
        while self.i < self.n:
            c = self.s[self.i]
            if c in " \t\r" or (newlines and c == "\n"):
                self.i += 1
            elif c == "#":
                while self.i < self.n and self.s[self.i] != "\n":
                    self.i += 1
            else:
                break

    def key(self):
        parts = []
        while True:
            self.ws()
            c = self.s[self.i:self.i + 1]
            if c in ('"', "'"):
                parts.append(self.string())
            else:
                m = re.compile(r"[A-Za-z0-9_-]+").match(self.s, self.i)
                if not m:
                    self.err("bad key")
                parts.append(m.group(0)); self.i = m.end()
            self.ws()
            if self.s[self.i:self.i + 1] == ".":
                self.i += 1; continue
            return parts

    def string(self):
        q = self.s[self.i]
        if self.s.startswith(q * 3, self.i):
            if q == '"':
                self.err("multi-line basic strings are not supported")
            end = self.s.find("'''", self.i + 3)   # multi-line literal (argPattern): raw, no escapes
            if end < 0:
                self.err("unterminated multi-line literal string")
            while self.s.startswith("'", end + 3) and end + 3 < self.n:   # up to two quotes may end the content
                end += 1
            body = self.s[self.i + 3:end]
            self.i = end + 3
            return body[1:] if body.startswith("\n") else body
        self.i += 1; out = []
        while True:
            if self.i >= self.n or self.s[self.i] == "\n":
                self.err("unterminated string")
            c = self.s[self.i]
            if c == q:
                self.i += 1; return "".join(out)
            if q == '"' and c == "\\":
                e = self.s[self.i + 1:self.i + 2]
                simple = {"n": "\n", "t": "\t", '"': '"', "\\": "\\", "r": "\r", "b": "\b", "f": "\f"}
                if e in simple:
                    out.append(simple[e]); self.i += 2; continue
                if e in ("u", "U"):
                    w = 4 if e == "u" else 8
                    h = self.s[self.i + 2:self.i + 2 + w]
                    if not re.fullmatch(r"[0-9A-Fa-f]{%d}" % w, h):
                        self.err("bad unicode escape")
                    out.append(chr(int(h, 16))); self.i += 2 + w; continue
                self.err("bad escape")
            out.append(c); self.i += 1

    def value(self):
        self.ws()
        c = self.s[self.i:self.i + 1]
        if c in ('"', "'"):
            return self.string()
        if c == "[":
            self.i += 1; arr = []
            while True:
                self.ws(True)
                if self.s[self.i:self.i + 1] == "]":
                    self.i += 1; return arr
                arr.append(self.value()); self.ws(True)
                if self.s[self.i:self.i + 1] == ",":
                    self.i += 1; continue
                if self.s[self.i:self.i + 1] == "]":
                    self.i += 1; return arr
                self.err("expected , or ] in array")
        if c == "{":
            self.i += 1; tab = {}
            self.ws()
            if self.s[self.i:self.i + 1] == "}":
                self.i += 1; return tab
            while True:
                k = self.key()
                if self.s[self.i:self.i + 1] != "=":
                    self.err("expected = in inline table")
                self.i += 1
                self._set(tab, k, self.value()); self.ws()
                if self.s[self.i:self.i + 1] == ",":
                    self.i += 1; continue
                if self.s[self.i:self.i + 1] == "}":
                    self.i += 1; return tab
                self.err("expected , or } in inline table")
        m = re.compile(r"(true|false)(?![A-Za-z0-9_-])").match(self.s, self.i)
        if m:
            self.i = m.end(); return m.group(1) == "true"
        m = re.compile(r"[+-]?[0-9][0-9_]*(\.[0-9_]+)?([eE][+-]?[0-9]+)?").match(self.s, self.i)
        if m:
            self.i = m.end(); t = m.group(0).replace("_", "")
            return float(t) if (m.group(1) or m.group(2)) else int(t)
        self.err("bad value")

    def _set(self, tab, keys, v):
        for k in keys[:-1]:
            tab = tab.setdefault(k, {})
            if not isinstance(tab, dict):
                self.err(f"key {k} is not a table")
        if keys[-1] in tab:
            self.err(f"duplicate key {keys[-1]}")
        tab[keys[-1]] = v

    def parse(self):
        root, cur, seen = {}, None, set()
        cur = root
        while True:
            self.ws(True)
            if self.i >= self.n:
                return root
            if self.s[self.i] == "[":
                if self.s.startswith("[[", self.i):   # array of tables ([[x]])
                    self.i += 2; keys = self.key()
                    if not self.s.startswith("]]", self.i):
                        self.err("expected ]] after array of tables name")
                    self.i += 2
                    cur = root
                    for k in keys[:-1]:
                        cur = cur.setdefault(k, {})
                        if isinstance(cur, list):
                            cur = cur[-1]
                        if not isinstance(cur, dict):
                            self.err(f"{k} is not a table")
                    arr = cur.setdefault(keys[-1], [])
                    if not isinstance(arr, list):
                        self.err(f"{keys[-1]} is not an array of tables")
                    arr.append({}); cur = arr[-1]
                    self.ws()
                    if self.i < self.n and self.s[self.i] != "\n":
                        self.err("unexpected text after array of tables name")
                    continue
                self.i += 1; keys = self.key()
                if self.s[self.i:self.i + 1] != "]":
                    self.err("expected ] after table name")
                self.i += 1
                t = tuple(keys)
                if t in seen:
                    self.err("duplicate table " + ".".join(keys))
                seen.add(t); cur = root
                for k in keys:
                    cur = cur.setdefault(k, {})
                    if isinstance(cur, list) and cur:
                        cur = cur[-1]
                    if not isinstance(cur, dict):
                        self.err(f"{k} is not a table")
            else:
                keys = self.key()
                if self.s[self.i:self.i + 1] != "=":
                    self.err("expected =")
                self.i += 1
                self._set(cur, keys, self.value())
            self.ws()
            if self.i < self.n and self.s[self.i] != "\n":
                self.err("unexpected text after value")


def parse_toml(text, force_subset=False):
    if not force_subset:
        try:
            import tomllib  # Python >= 3.11
            return tomllib.loads(text)
        except ImportError:
            pass
    return _Toml(text).parse()


def load_toml(path):
    try:
        with open(path, encoding="utf-8") as f:
            return parse_toml(f.read())
    except ValueError as e:
        raise HookError(f"{path} does not parse: {e}")
    except Exception as e:  # tomllib.TOMLDecodeError
        if e.__class__.__name__ == "TOMLDecodeError":
            raise HookError(f"{path} does not parse: {e}")
        raise


# ------------------------------------------------------------------ places
def engine_root():
    return alta_owner.code_root(__file__, 2)   # lib/alta_hooks.py -> checkout


def core_repo():
    return alta_owner.os_repo(engine_root())


def core_roots():
    """Real paths an owner hook may resolve into: the owner repo and, from a linked worktree, its main checkout."""
    r = os.path.realpath(core_repo())
    return sorted({r, os.path.realpath(alta_owner.live_repo(r))})


def link_dir():
    """~/.local/bin; $ALTA_LINK_DIR overrides it for tests and pre-merge dry runs (links into a worktree), so a
    dry run never needs a live link changed."""
    return os.path.expanduser(os.environ.get("ALTA_LINK_DIR") or os.path.join(HOME, ".local", "bin"))


TOOL_SUBDIRS = ("tools",)   # where a repo holds <tool>/chart.json (modules: the modules checkout itself)
PACKAGES_DIR = alta_owner.modules_root(os.path.dirname(os.path.dirname(os.path.realpath(__file__))))   # <id>/chart.json


def workflows_checkout():
    """The modules checkout holding <module>/chart.json (INTERFACE.md v1): $ALTA_WORKFLOWS, else
    system.toml `workflows` (recorded by alta-bootstrap --with), else None. A bad system.toml means None, never a raise."""
    v = os.environ.get("ALTA_WORKFLOWS")
    if not v:
        try:
            v = alta_owner.system_toml().get("workflows")
        except (Exception, SystemExit):
            v = None
    return os.path.expanduser(v) if isinstance(v, str) and v.strip() else None


def release_dir(tool):
    """The chart folder the installed release of a chart was made from: the copy kept with it, else the folder itself
    (`kept`, `folder` of the record, alta-chart-extensions-0.2 section 14). None without a release that has one. A chart
    installed from a folder or a repository is read here: it is in no folder Alta OS carries."""
    try:
        r = load_json(values_path(tool))
    except (HookError, OSError):
        return None
    for d in (r.get("kept"), r.get("folder")) if isinstance(r, dict) else ():
        if isinstance(d, str) and os.path.isfile(os.path.join(d, alta_chart.CHART)):
            return d
    return None


def _places(dirs, tool):
    """The folders a tool's chart is looked for in: those of `dirs`, its installed release, then the modules of Alta OS."""
    of = lambda d: os.path.join(os.path.expanduser(d), tool)  # noqa: E731
    mine = release_dir(tool)
    return [of(d) for d in dirs] + ([mine] if mine else []) + [of(os.environ.get("ALTA_PACKAGES_DIR") or PACKAGES_DIR)]


def tool_dir(tool):
    if not NAME_RE.match(tool or ""):
        raise HookError(f"bad tool name {tool!r}")
    dirs = [d for d in os.environ.get("ALTA_TOOL_DIRS", "").split(":") if d]
    dirs += [os.path.join(root, sub) for root in (core_repo(), engine_root()) for sub in TOOL_SUBDIRS]
    if workflows_checkout():
        dirs.append(workflows_checkout())
    places = _places(dirs, tool)
    for p in places:
        if os.path.isfile(os.path.join(p, alta_chart.CHART)):
            return p
    raise HookError(f"tool {tool}: no chart.json in " + ", ".join(os.path.dirname(p) for p in places))


REGISTRY = "hooks.json"   # the owner's hook commands (overlays/<tool>/, agents/<id>/)
VALUES = "release.json"   # the chart's release record: the values the owner chose in Alta OS (`values`)


def registry_path(tool):
    aid = agent_id(tool)
    if aid:
        return os.path.join(agent_fillers_dir(aid), REGISTRY)
    return os.path.join(core_repo(), "overlays", tool, REGISTRY)


def values_path(tool):
    """The chart's release record, written by Alta OS when the owner answers its values (alta-chart-extensions-0.2 section 14)."""
    base = os.environ.get("XDG_STATE_HOME") or os.path.join(os.path.expanduser("~"), ".local", "state")
    # A chart of the machine scope keeps it in alta/charts/<tool>/; an instance of the space default (RFC 0020 section
    # 2: an agent or team chart, where the core agents are) in alta/spaces/default/charts/<tool>/.
    machine = os.path.join(base, "alta", "charts", tool, VALUES)
    if os.path.exists(machine):
        return machine
    return os.path.join(base, "alta", "spaces", "default", "charts", tool, VALUES)


def load_json(path):
    import json
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except ValueError as e:
        raise HookError(f"{path} does not parse: {e}")


# ------------------------------------------------------------------ agents (R-053 amendment 2026-11-28)
# An agent declares its hook points in the team chart core-agents (agents/chart.json, its entry's engine.hooks, field
# `when`): `run` points
# are called through alta-hook by the agent's own script, exactly like a tool's (tool name `agent-<id>`); `render`
# points (kinds addendum | extend) are read by alta-bootstrap step 1 when it renders the agent into its workspace.
# The owner fills them in <core>/agents/<id>/hooks.json (+ addenda/<hook>.md, automations/<slug>.json).
# Plan: architect/plans/2026-11-28-core-agent-overlays-and-hooks.md.
AGENT_PREFIX = "agent-"
AGENT_ID_RE = re.compile(r"^[a-z][a-z0-9-]{0,40}$")
FORM_A_ENTRIES = (REGISTRY, "addenda", "automations")   # + records/ when the template declares records


def agent_id(tool):
    """<id> for a tool name agent-<id>, else None."""
    if isinstance(tool, str) and tool.startswith(AGENT_PREFIX) and AGENT_ID_RE.match(tool[len(AGENT_PREFIX):]):
        return tool[len(AGENT_PREFIX):]
    return None


def agent_charts_root(aid):
    """The folder of the team chart that holds agent <aid>: $ALTA_AGENT_TEMPLATE_DIRS (colon-separated folders holding a
    team chart chart.json and its agents' <id>/ folders, tests), then the Engine's agents/ (core-agents)."""
    if not AGENT_ID_RE.match(aid or ""):
        raise HookError(f"bad agent id {aid!r}")
    dirs = [d for d in os.environ.get("ALTA_AGENT_TEMPLATE_DIRS", "").split(":") if d]
    dirs += [alta_owner.agents_root(engine_root())]
    for d in dirs:
        d = os.path.expanduser(d)
        try:
            if aid in alta_chart.core_agents(d):
                return d
        except alta_chart.ChartError as e:
            raise HookError(str(e))
    raise HookError(f"agent {aid}: in no team chart of " + ", ".join(dirs))


def agent_fillers_dir(aid):
    """<core>/agents/<id>/: the owner's fillers of a core agent (form A, R-059)."""
    return os.path.join(core_repo(), "agents", aid)


def _core_relpath(p):
    """(root, relpath) when real path p sits inside the owner's core repo (or its main checkout), else None."""
    real = os.path.realpath(os.path.expanduser(p))
    for r in core_roots():
        if real == r or real.startswith(r + os.sep):
            return r, os.path.relpath(real, r)
    return None


def resolve_exec_entry(e):
    """Real path of an extra-exec entry: a bare name (~/.local/bin/<name>, resolved as a hook command) or a path
    (absolute or ~) that must resolve into the owner's core repo, outside Engine and tool code. Raises HookError."""
    pat = e if isinstance(e, str) else (e.get("pattern") if isinstance(e, dict) else None)
    if not isinstance(pat, str) or not pat or "*" in pat:
        raise HookError(f"exec entry {e!r} must be a bare name or a path without wildcards")
    if "/" not in pat:
        return resolve_command([pat])
    hit = _core_relpath(pat)
    if not hit:
        raise HookError(f"exec entry {pat} resolves outside the owner's core repo")
    top = _forbidden(hit[1])
    if top and not hit[1].startswith(("agents/", "overlays/", "modules/")):
        raise HookError(f"exec entry {pat} resolves into {top}/ (Engine or tool code), not owner code")
    real = os.path.realpath(os.path.expanduser(pat))
    if not os.path.isfile(real):
        raise HookError(f"exec entry {pat} dangles ({real} does not exist yet)")
    return real


def load_agent(aid):
    """(template dict from the team chart, render-point declarations {point: decl}, run-point declarations)."""
    m = load_module(AGENT_PREFIX + aid)
    hooks = m.get("hooks") or {}
    render = {p: h for p, h in hooks.items() if h.get("when", "run") == "render"}
    run = {p: h for p, h in hooks.items() if h.get("when", "run") == "run"}
    return m, render, run


def agent_inputs(aid):
    """What alta-bootstrap merges into the render of agent <aid>, after check_agent passed:
    {addenda: [(point, target, text)], tools: [...], exec: [{pattern[, argPattern]} resolved], automations: [paths]}.
    Raises HookError on anything check_agent would FAIL."""
    lines, nf, _ = check_agent(aid, approvals=False)
    if nf:
        raise HookError("; ".join(l[6:] for l in lines if l.startswith("FAIL")))
    tpl, decl, _ = load_agent(aid)
    reg, _ = load_registry(AGENT_PREFIX + aid)
    entries = ((reg or {}).get("hooks") or {})
    d = agent_fillers_dir(aid)
    out = {"addenda": [], "tools": [], "exec": [], "automations": []}
    for point in sorted(entries):
        h, e = decl.get(point), entries[point]
        if not h:
            continue
        if h["kind"] == "addendum":
            text = open(os.path.join(d, e["file"]), encoding="utf-8").read()
            out["addenda"].append((point, h["target"], text.rstrip() + "\n"))
        elif h["field"] == "tools.allow":
            out["tools"] += [t for t in e.get("add") or [] if t not in out["tools"]]
        elif h["field"] == "tools.exec.allow":
            for x in e.get("add") or []:
                ent = {"pattern": resolve_exec_entry(x)}
                if isinstance(x, dict) and x.get("argPattern"):
                    ent["argPattern"] = x["argPattern"]
                out["exec"].append(ent)
        elif h["field"] == "automations":
            out["automations"] = _owner_automations(aid, e)
    return out


def _owner_automations(aid, entry):
    """Owner automation files of agent <aid>: entry `files` (names in automations/) or every automations/*.json."""
    import glob
    d = os.path.join(agent_fillers_dir(aid), "automations")
    names = entry.get("files") if isinstance(entry, dict) else None
    if names:
        return [os.path.join(d, n) for n in names]
    return sorted(glob.glob(os.path.join(d, "*.json")))


def check_agent(aid, approvals=False):
    """(lines, n_fail, n_warn): contract test of <core>/agents/<aid>/ against the agent's template declarations.
    FAIL: a filler for an undeclared point, a contract_checked mismatch, an extra-tools entry the template denies, an
    exec entry outside core, an addendum over max_lines or missing, an owner automation for another agent, an entry of
    the folder outside hooks.json / addenda/ / automations/ (records/ when the template declares records).
    Missing fillers are fine: the agent renders exactly its template."""
    import glob
    import json
    out, nf, nw = [], 0, 0
    tool = AGENT_PREFIX + aid

    def say(tag, msg):
        nonlocal nf, nw
        out.append(f"{tag:<4}  {msg}")
        nf += tag == "FAIL"; nw += tag == "WARN"

    try:
        tpl, decl, run_decl = load_agent(aid)
    except HookError as e:
        say("FAIL", str(e)); return out, nf, nw
    alld = dict(decl, **run_decl)
    say("OK", f"{tool}: template declares {len(decl)} render and {len(run_decl)} run point(s)")
    d = agent_fillers_dir(aid)
    if os.path.isdir(d):
        allowed = set(FORM_A_ENTRIES) | ({str((tpl.get("records") or {}).get("dir") or "records")}
                                          if tpl.get("records") else set())
        for n in sorted(os.listdir(d)):
            if n in (".DS_Store",) or n in allowed:
                continue
            if os.access(os.path.join(d, n), os.X_OK) and os.path.isfile(os.path.join(d, n)) and core_is_engine():
                continue   # OS repo layout: core and Engine share agents/<id>/, where the agent's own script lives
            say("FAIL", f"{os.path.relpath(os.path.join(d, n), core_repo())}: not a filler (form A allows "
                        f"{', '.join(sorted(allowed))}); a template change is an Engine change")
    reg, rerr = load_registry(tool)
    if rerr:
        say("FAIL", rerr); return out, nf, nw
    if reg is None:
        if glob.glob(os.path.join(d, "addenda", "*")) or glob.glob(os.path.join(d, "automations", "*.json")):
            say("FAIL", f"{d}: addenda/ or automations/ without hooks.json (nothing declares them)")
        else:
            say("OK", f"no fillers in {d}: the agent renders exactly its template")
        return out, nf, nw
    entries = reg.get("hooks") or {}
    checked = reg.get("contract_checked") or {}
    deny = set(((tpl.get("tools") or {}).get("deny")) or [])
    used_addenda, used_autos = set(), set()
    for point in sorted(set(entries) | set(checked)):
        if point not in alld:
            say("FAIL", f"{tool}: filler for point {point}, which the template does not declare"); continue
        h = alld[point]
        if point not in entries:
            say("OK", f"{point} not filled (contract_checked lists it)"); continue
        c, e = checked.get(point), entries[point]
        if not isinstance(c, int):
            say("FAIL", f"{point}: no contract_checked version"); continue
        if c != h["contract"]:
            say("FAIL", f"{point}: contract_checked {c} differs from the template's contract {h['contract']} "
                        "(re-check the filler against the new contract, then bump contract_checked)"); continue
        if not isinstance(e, dict):
            say("FAIL", f"{point}: filler must be a table"); continue
        if h.get("when", "run") == "run":
            try:
                real = resolve_command(e.get("command"))
                say("OK", f"{point} (run, {h['kind']}) -> {e['command'][0]} ({os.path.relpath(real, HOME)})")
            except HookError as x:
                say("WARN" if "dangles" in str(x) else "FAIL", f"{point}: {x}")
            continue
        if h["kind"] == "addendum":
            f = e.get("file")
            p = os.path.join(d, f) if isinstance(f, str) else None
            if not p or not f.startswith("addenda/") or ".." in f.split("/") or not os.path.isfile(p):
                say("FAIL", f"{point}: file must name an existing addenda/<name>.md ({f!r})"); continue
            used_addenda.add(os.path.realpath(p))
            n = len(open(p, encoding="utf-8").read().rstrip().splitlines())
            if n > h["max_lines"]:
                say("FAIL", f"{point}: {f} has {n} lines, over max_lines {h['max_lines']}"); continue
            say("OK", f"{point} (addendum into {h['target']}) <- {f}, {n} lines")
        elif h["field"] == "tools.allow":
            add = e.get("add") or []
            if not isinstance(add, list) or not all(isinstance(x, str) for x in add):
                say("FAIL", f"{point}: add must be a list of tool names"); continue
            bad = [x for x in add if x in deny]
            if bad:
                say("FAIL", f"{point}: {', '.join(bad)} denied by the template (its tools deny list always wins)"); continue
            say("OK", f"{point} (extend tools.allow) + {', '.join(add) or 'nothing'}")
        elif h["field"] == "tools.exec.allow":
            add = e.get("add") or []
            ok = True
            for x in add if isinstance(add, list) else [add]:
                try:
                    resolve_exec_entry(x)
                except HookError as err:
                    ok = False
                    say("WARN" if "dangles" in str(err) else "FAIL", f"{point}: {err}")
            if ok:
                say("OK", f"{point} (extend tools.exec.allow) + {len(add)} entr{'y' if len(add) == 1 else 'ies'} in core")
        elif h["field"] == "automations":
            files = _owner_automations(aid, e)
            ok = True
            for p in files:
                used_autos.add(os.path.realpath(p))
                try:
                    j = json.load(open(p, encoding="utf-8"))
                except (OSError, ValueError) as err:
                    ok = False; say("FAIL", f"{point}: {os.path.basename(p)}: {err}"); continue
                if j.get("agentId") not in (aid, "{{" + "agent_id}}"):
                    ok = False; say("FAIL", f"{point}: {os.path.basename(p)} runs agent {j.get('agentId')!r}, not {aid}")
                elif not j.get("name"):
                    ok = False; say("FAIL", f"{point}: {os.path.basename(p)} has no name")
            if ok:
                say("OK", f"{point} (extend automations) + {len(files)} owner automation(s)")
    for p in glob.glob(os.path.join(d, "addenda", "*")):
        if os.path.realpath(p) not in used_addenda:
            say("WARN", f"{os.path.relpath(p, d)} is not named by any addendum filler (not rendered)")
    for p in glob.glob(os.path.join(d, "automations", "*.json")):
        if os.path.realpath(p) not in used_autos:
            say("WARN", f"{os.path.relpath(p, d)} is not named by extra-automations (not installed)")
    for point in sorted(set(alld) - set(entries) - set(checked)):
        say("OK", f"{point} not filled")
    return out, nf, nw


def core_is_engine():
    """True in the OS repo layout, where the owner repo and the Engine code are one checkout."""
    try:
        return os.path.realpath(core_repo()) == os.path.realpath(engine_root())
    except (Exception, SystemExit):
        return False


def log_path(tool):
    return os.path.join(HOME, ".local", "share", tool, "hooks.log")


def log_line(tool, point, what, reason):
    """One line per skip or failure. Never raises: logging must not break the run either."""
    try:
        if not NAME_RE.match(str(tool or "")):
            tool = "_invalid"
        p = log_path(tool)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        ts = _dt.datetime.now().astimezone().strftime("%Y-%m-%dT%H:%M:%S%z")
        reason = re.sub(r"[\r\n\t]+", " ", str(reason))[:300]
        with open(p, "a", encoding="utf-8") as f:
            f.write(f"{ts} {tool}.{point} {what} {reason}\n")
    except Exception:
        pass


# ------------------------------------------------------------------ declarations and registry
def _chart_view(tool):
    """The tool's or agent's declarations, read from its chart (lib/alta_chart.py), without validation."""
    aid = agent_id(tool)
    try:
        m = alta_chart.agent(agent_charts_root(aid), aid) if aid else alta_chart.module(tool_dir(tool))
    except alta_chart.ChartError as e:
        raise HookError(f"{e}")
    if not isinstance(m, dict):
        raise HookError(f"{tool}: no chart")
    return m


def load_module(tool):
    m = _chart_view(tool)
    hooks = m.get("hooks") or {}
    if not isinstance(hooks, dict):
        raise HookError(f"{tool}/chart.json: hooks must be an object")
    for point, h in hooks.items():
        validate_declaration(tool, point, h)
    for sect in ("placeholders", "params"):
        t = m.get(sect) or {}
        if not isinstance(t, dict):
            raise HookError(f"{tool}/chart.json: {sect} must be an object")
        for name, spec in t.items():
            if isinstance(spec, dict) and spec.get("pattern"):
                _compile(f"{tool}/chart.json {sect}.{name} pattern", spec["pattern"])
    return m


def _compile(where, pat):
    """A declared regex, or HookError (a bad pattern is a declaration problem, not a crash)."""
    try:
        return re.compile(pat)
    except (re.error, TypeError) as e:
        raise HookError(f"{where}: bad regex {str(pat)[:60]!r} ({e})")


def validate_declaration(tool, point, h):
    where = f"{tool}/chart.json hooks.{point}"
    if not POINT_RE.match(point):
        raise HookError(f"{where}: bad point name")
    if not isinstance(h, dict):
        raise HookError(f"{where}: must be a table")
    when = h.get("when", "run")
    if when not in WHENS:
        raise HookError(f"{where}: when must be one of {', '.join(WHENS)}")
    if when == "render":
        if h.get("kind") not in RENDER_KINDS:
            raise HookError(f"{where}: a render hook's kind must be one of {', '.join(RENDER_KINDS)}")
        if not isinstance(h.get("contract"), int) or h["contract"] < 1:
            raise HookError(f"{where}: contract must be an integer >= 1")
        if h["kind"] == "addendum":
            t = h.get("target")
            if not isinstance(t, str) or not t or "/" in t or t.startswith("."):
                raise HookError(f"{where}: an addendum needs target = a workspace file name (no path)")
            if not isinstance(h.get("max_lines"), int) or h["max_lines"] < 1:
                raise HookError(f"{where}: an addendum needs max_lines >= 1")
        elif h.get("field") not in EXTEND_FIELDS:
            raise HookError(f"{where}: an extend hook's field must be one of {', '.join(EXTEND_FIELDS)}")
        return
    if h.get("kind") not in KINDS:
        raise HookError(f"{where}: kind must be one of {', '.join(KINDS)}")
    if not isinstance(h.get("contract"), int) or h["contract"] < 1:
        raise HookError(f"{where}: contract must be an integer >= 1")
    if not isinstance(h.get("timeout_s"), (int, float)) or not 0 < h["timeout_s"] <= 120:
        raise HookError(f"{where}: timeout_s must be in (0, 120]")
    args = h.get("args", [])
    if not isinstance(args, list) or not all(isinstance(a, str) for a in args):
        raise HookError(f"{where}: args must be a list of strings")
    if h["kind"] == "value":
        if not isinstance(h.get("pattern"), str) or not isinstance(h.get("default"), str):
            raise HookError(f"{where}: a value hook needs pattern and default")
        _compile(f"{where} pattern", h["pattern"])
    if h["kind"] == "section":
        if not isinstance(h.get("heading"), str) or not isinstance(h.get("max_lines"), int):
            raise HookError(f"{where}: a section hook needs heading and max_lines")


def load_registry(tool):
    """(registry dict or None when the owner has none, error string or None)."""
    p = registry_path(tool)
    if not os.path.exists(p):
        return None, None
    try:
        r = load_json(p)
    except HookError as e:
        return None, str(e)
    if not isinstance(r, dict):
        return None, f"{p}: must be a JSON object"
    aid = agent_id(tool)
    if aid:
        if r.get("schema") != 1 or r.get("agent") != aid:
            return None, f"{p}: needs \"schema\": 1 and \"agent\": \"{aid}\""
        return r, None
    if r.get("schema") != 1 or r.get("tool") != tool:
        return None, f"{p}: needs \"schema\": 1 and \"tool\": \"{tool}\""
    return r, None


def load_values(tool):
    """(the owner's chosen values of a tool {name: value}, error string or None). Names are the chart's value ids
    (`journal-folder`) or the engine's param names (`journal_folder`): both mean the same value."""
    p = values_path(tool)
    if not os.path.exists(p):
        return {}, None
    try:
        v = load_json(p)
    except HookError as e:
        return {}, str(e)
    v = v.get("values") if isinstance(v, dict) else None
    if v is None:
        return {}, None
    if not isinstance(v, dict):
        return {}, f"{p}: values must be a JSON object of value names"
    return {str(k).replace("-", "_"): x for k, x in v.items()}, None


def resolve_command(cmd):
    """Real path of an owner hook command[0], or raise HookError (refused)."""
    if not isinstance(cmd, list) or not cmd or not all(isinstance(a, str) for a in cmd):
        raise HookError("command must be a non-empty list of strings (argv form)")
    name = cmd[0]
    if "/" in name or not NAME_RE.match(name):
        raise HookError(f"command {name!r} must be a bare name in ~/.local/bin")
    link = os.path.join(link_dir(), name)
    if not os.path.islink(link):
        raise HookError(f"~/.local/bin/{name} is " + ("not a symlink" if os.path.exists(link) else "missing"))
    real = os.path.realpath(link)
    roots = core_roots()
    root = next((r for r in roots if real.startswith(r + os.sep)), None)
    if not root:
        raise HookError(f"~/.local/bin/{name} resolves outside the owner's core repo ({real})")
    top = _forbidden(os.path.relpath(real, root))
    if top:
        raise HookError(f"~/.local/bin/{name} resolves into {top}/ (Engine or tool code), not owner code")
    if not os.path.isfile(real):
        raise HookError(f"~/.local/bin/{name} dangles ({real} does not exist yet)")
    if not os.access(real, os.X_OK):
        raise HookError(f"{real} is not executable")
    return real


def moves_at_merge(cmd):
    """From a linked worktree: relpath of the worktree copy when ~/.local/bin/<name> still points at the main
    checkout's old path, which this worktree no longer has (a script moved by the branch). None otherwise."""
    try:
        name = cmd[0]
        wt = os.path.realpath(core_repo())
        live = os.path.realpath(alta_owner.live_repo(wt))
        if wt == live or "/" in name:
            return None
        real = os.path.realpath(os.path.join(link_dir(), name))
        if not real.startswith(live + os.sep):
            return None
        old = os.path.relpath(real, live)
        wold = os.path.join(wt, old)
        if os.path.exists(wold) and not os.path.islink(wold):
            return None
        hits = [os.path.relpath(os.path.join(d, f), wt) for top in ("scripts", "overlays")
                for d, _, fs in os.walk(os.path.join(wt, top)) for f in fs if f == name]
        return hits[0] if len(hits) == 1 and not _forbidden(hits[0]) else None
    except Exception:
        return None


# ------------------------------------------------------------------ placeholders
def owner_display():
    try:
        v = alta_owner.system_toml().get("display_name")
    except SystemExit:
        v = None
    if isinstance(v, str) and v.strip():
        return v.strip()
    try:
        return alta_owner.owner(core_repo())
    except SystemExit:
        return "owner"


def bind_args(mod, decl, given, values=None):
    """Map the caller's positional args onto the declared placeholders. Returns (argv tail, values dict).
    `values` (optional) receives every placeholder validated before a failure, so a default can still use them."""
    pats = mod.get("placeholders") or {}
    names = []
    for a in decl.get("args", []):
        names += PLACEHOLDER_RE.findall(a)
    values = {} if values is None else values
    rest, errors = list(given), []
    for i, nm in enumerate(names):
        spec = pats.get(nm) or {}
        if spec.get("variadic"):
            if i != len(names) - 1:
                raise HookError(f"placeholder {{{nm}}} is variadic and must come last")
            values[nm] = rest; rest = []
        elif rest:
            values[nm] = rest.pop(0)
        elif "default" in spec:
            values[nm] = _default_placeholder(spec["default"])
        else:
            raise HookError(f"missing argument {{{nm}}}")
        pat = spec.get("pattern")
        for v in (values[nm] if isinstance(values[nm], list) else [values[nm]]):
            if (pat and not re.search(pat, v)) or "\x00" in v or "\n" in v:
                bad = values.pop(nm)
                errors.append(f"argument {{{nm}}}={str(bad)[:60]!r} does not match {pat} or holds a control character")
                break
    if errors:
        raise HookError("; ".join(errors))
    if rest:
        raise HookError(f"{len(rest)} extra argument(s)")
    tail = []
    for a in decl.get("args", []):
        m = re.fullmatch(r"\{([a-z_]+)\}", a)
        if m and isinstance(values.get(m.group(1)), list):
            tail += values[m.group(1)]
        else:
            tail.append(PLACEHOLDER_RE.sub(lambda x: str(values.get(x.group(1), "")), a))
    return tail, values


def _default_placeholder(d):
    if d == "today":
        return _dt.date.today().isoformat()
    return d


def render_default(decl, values):
    ctx = dict((k, v) for k, v in values.items() if isinstance(v, str))
    ctx["owner_display"] = owner_display()
    return PLACEHOLDER_RE.sub(lambda x: ctx.get(x.group(1), ""), decl["default"])


# ------------------------------------------------------------------ execution
def hook_env():
    env = {"HOME": HOME, "LANG": os.environ.get("LANG") or "en_US.UTF-8",
           "PATH": os.pathsep.join([link_dir(), "/opt/homebrew/bin", "/usr/bin", "/bin", "/usr/sbin", "/sbin"])}
    tz = os.environ.get("TZ")
    if not tz:
        try:
            tz = alta_owner.system_toml().get("timezone")
        except SystemExit:
            tz = None
    if isinstance(tz, str) and tz:
        env["TZ"] = tz
    return env


def execute(argv, timeout_s, cap=OUTPUT_CAP):
    """(status, stdout bytes, stderr tail). status: ok | exit <n> | timeout | too-big | spawn <err>. Never a shell."""
    try:
        p = subprocess.Popen(argv, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                             env=hook_env(), cwd=HOME, close_fds=True, start_new_session=True, shell=False)
    except OSError as e:
        return f"spawn {e.__class__.__name__}", b"", str(e)
    sel = selectors.DefaultSelector()
    sel.register(p.stdout, selectors.EVENT_READ, "out"); sel.register(p.stderr, selectors.EVENT_READ, "err")
    out, err, status = bytearray(), bytearray(), None
    deadline = time.monotonic() + timeout_s
    open_streams = 2
    while open_streams:
        left = deadline - time.monotonic()
        if left <= 0:
            status = "timeout"; break
        for k, _ in sel.select(timeout=min(left, 0.5)):
            chunk = os.read(k.fileobj.fileno(), 65536)
            if not chunk:
                sel.unregister(k.fileobj); open_streams -= 1; continue
            if k.data == "out":
                out += chunk
                if len(out) > cap:
                    status = "too-big"; break
            else:
                err = (err + chunk)[-4096:]
        if status:
            break
    if not status:
        # Its output is closed: what it still does counts in its time too.
        try:
            p.wait(timeout=max(deadline - time.monotonic(), 0.1))
        except subprocess.TimeoutExpired:
            status = "timeout"
    if status:
        try:
            os.killpg(p.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError):
            pass
    try:
        rc = p.wait(timeout=5)
    except subprocess.TimeoutExpired:
        rc = None
    for s in (p.stdout, p.stderr):
        try:
            s.close()
        except Exception:
            pass
    sel.close()
    if status:
        return status, bytes(out[:cap]), err.decode("utf-8", "replace")
    if rc != 0:
        return f"exit {rc}", bytes(out), err.decode("utf-8", "replace")
    return "ok", bytes(out), err.decode("utf-8", "replace")


def validate_output(decl, raw):
    """(text to print, None) or (None, reason) against the declared output contract."""
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        return None, "output is not UTF-8"
    lines = [l.rstrip() for l in text.rstrip("\n").split("\n")] if text.strip() else []
    kind = decl["kind"]
    if kind == "section":
        if len(lines) > decl["max_lines"]:
            return None, f"{len(lines)} lines, more than max_lines {decl['max_lines']}"
        if any("\x00" in l for l in lines):
            return None, "NUL byte in output"
        return "\n".join(lines), None
    if kind == "value":
        if len(lines) != 1:
            return None, f"{len(lines)} lines, a value is exactly one line"
        if not re.search(decl["pattern"], lines[0]):
            return None, f"value does not match {decl['pattern']}"
        return lines[0], None
    if not lines:
        return None, "no marker line"
    bad = [l for l in lines if not RECORD_RE.match(l)]
    if bad:
        return None, f"{len(bad)} line(s) outside the OK/STATUS/ALERT/FAIL markers"
    return "\n".join(lines), None


def run_hook(tool, point, given):
    """What the tool prints for this point. Returns (stdout text, outcome) and never raises (KeyboardInterrupt aside).
    outcome: ran | default | skipped | failed (the caller always exits 0). Any unexpected exception, SystemExit from
    a malformed machine config included, gets the documented failure output and one hooks.log line."""
    st = {"mod": None, "decl": None, "values": {}}
    try:
        return _run_hook(tool, point, given, st)
    except (Exception, SystemExit) as e:
        return _fallback(tool, point, given, st, "error", _describe(e))


def _describe(e):
    if isinstance(e, SystemExit):
        if isinstance(e.code, str):
            return e.code[:200]
        return f"exit {e.code} (machine config or owner repo; the FAIL line went to stderr)"
    return f"{e.__class__.__name__}: {e}"


def _lenient_decl(tool, point):
    """(module dict, declaration) read without validation, for the failure output only; (None, None) when unknown."""
    if not NAME_RE.match(str(tool or "")):
        return None, None
    if agent_id(tool):
        try:
            m = _chart_view(tool)
            h = (m.get("hooks") if isinstance(m.get("hooks"), dict) else {}).get(point)
            return m, (h if isinstance(h, dict) else None)
        except (Exception, SystemExit):
            return None, None
    dirs = [d for d in os.environ.get("ALTA_TOOL_DIRS", "").split(":") if d]
    for get in (core_repo, engine_root):
        try:
            dirs += [os.path.join(get(), sub) for sub in TOOL_SUBDIRS]
        except (Exception, SystemExit):
            pass
    if workflows_checkout():
        dirs.append(workflows_checkout())
    for d in _places(dirs, tool):
        p = os.path.join(d, alta_chart.CHART)
        if not os.path.isfile(p):
            continue
        try:
            m = alta_chart.module(os.path.dirname(p))
        except Exception:
            return None, None
        hooks = m.get("hooks") if isinstance(m.get("hooks"), dict) else {}
        h = hooks.get(point)
        return m, (h if isinstance(h, dict) else None)
    return None, None


def _fallback(tool, point, given, st, what, reason):
    """The documented failure output for this point plus one hooks.log line. Never raises.
    section (or unknown kind): nothing; value: the declared default; record: a FAIL marker."""
    log_line(tool, point, what, reason)
    try:
        decl, values = st.get("decl"), st.setdefault("values", {})
        if decl is None:
            mod, decl = _lenient_decl(tool, point)
            if decl is not None:
                try:
                    bind_args(mod, decl, given, values)
                except (Exception, SystemExit):
                    pass   # keep the placeholders validated so far
        kind = decl.get("kind") if isinstance(decl, dict) else None
        if kind == "value" and isinstance(decl.get("default"), str):
            return render_default(decl, values), "default"
        if kind == "record":
            return f"FAIL {tool}.{point} {what}: {reason}"[:400], "failed"
    except (Exception, SystemExit):
        pass
    return "", "skipped"


def _run_hook(tool, point, given, st):
    try:
        mod = load_module(tool)
    except HookError as e:
        return _fallback(tool, point, given, st, "error", e)
    st["mod"] = mod
    decl = (mod.get("hooks") or {}).get(point)
    if decl is None:
        log_line(tool, point, "error", "point not declared by the tool")
        return "", "skipped"
    if decl.get("when", "run") != "run":
        log_line(tool, point, "error", "render-time point: read by alta-bootstrap, never run")
        return "", "skipped"
    st["decl"] = decl
    kind = decl["kind"]
    values = st["values"]

    def fallback(what, reason):
        return _fallback(tool, point, given, st, what, reason)

    try:
        tail, values = bind_args(mod, decl, given, values)
    except HookError as e:
        return fallback("bad-args", e)
    reg, rerr = load_registry(tool)
    if rerr:
        return fallback("registry", rerr)
    entry = ((reg or {}).get("hooks") or {}).get(point)
    if not entry:
        return fallback("missing", "no hook registered")
    checked = (reg.get("contract_checked") or {}).get(point)
    if not isinstance(checked, int) or checked < decl["contract"]:
        return fallback("outdated", f"contract_checked {checked} < contract {decl['contract']}")
    try:
        real = resolve_command(entry.get("command"))
    except HookError as e:
        return fallback("refused", e)
    status, raw, errtail = execute([real] + list(entry["command"][1:]) + tail, decl["timeout_s"])
    if status != "ok":
        tail_msg = (errtail.strip().splitlines() or [""])[-1][:160]
        return fallback("failed", f"{status}" + (f" ({tail_msg})" if tail_msg else ""))
    text, why = validate_output(decl, raw)
    if why:
        return fallback("contract", why)
    if kind == "section":
        if not text:
            log_line(tool, point, "empty", "hook printed nothing, section left out")
            return "", "skipped"
        return f"## {decl['heading']}\n{text}", "ran"
    return text, "ran"


# ------------------------------------------------------------------ params (owner values a tool reads, R-045)
def param(tool, name):
    mod = load_module(tool)
    spec = (mod.get("params") or {}).get(name)
    if not isinstance(spec, dict):
        raise HookError(f"{tool}: value {name} not declared in its chart (values)")
    vals, _ = load_values(tool)
    v = _text(vals.get(name))
    if v is None and spec.get("from_system"):
        try:
            sv = alta_owner.system_toml().get(spec["from_system"])
        except SystemExit:
            sv = None
        v = sv if isinstance(sv, str) else None
    if v is None:
        v = _text(spec.get("default")) or ""
    pat = spec.get("pattern")
    if pat and not re.search(pat, v):
        log_line(tool, "param." + name, "invalid", f"value does not match {pat}, default used")
        v = _text(spec.get("default")) or ""
    return v


def _text(x):
    """A value as the text a tool reads: booleans as true/false, numbers as written; None for anything else."""
    if isinstance(x, bool):
        return "true" if x else "false"
    if isinstance(x, (str, int, float)):
        return str(x)
    return None


# ------------------------------------------------------------------ needs (the provider bound by the owner, RFC 0019)
NEED_PROVIDER_RE = re.compile(r"^[a-z][a-z0-9-]{0,40}$")


def need(tool, name):
    """The provider the owner bound to a need of the tool (its release record's `bindings`, e.g. speech ->
    openai-speech), or "" when the need is not bound (an optional need the owner left unticked reads "none": ""). A need the tool's chart does not declare raises HookError."""
    declared = _chart_view(tool).get("needs") or []
    nid = name.replace("_", "-")
    if nid not in declared:
        raise HookError(f"{tool}: need {name} not declared in its chart (needs)")
    p = values_path(tool)
    if not os.path.exists(p):
        return ""
    rec = load_json(p)
    b = rec.get("bindings") if isinstance(rec, dict) else None
    v = b.get(nid) if isinstance(b, dict) else None
    return v if isinstance(v, str) and v != "none" and NEED_PROVIDER_RE.match(v) else ""


# ------------------------------------------------------------------ approvals (read-only)
def approvals_snapshot():
    """Parsed `openclaw approvals get --json` or $ALTA_EXEC_APPROVALS (tests); None when unreadable."""
    import json
    p = os.environ.get("ALTA_EXEC_APPROVALS")
    try:
        if p:
            return json.load(open(p))
        r = subprocess.run(["openclaw", "approvals", "get", "--json"], capture_output=True, text=True, timeout=25,
                           stdin=subprocess.DEVNULL, cwd="/tmp")
        raw = r.stdout
        return json.loads(raw[raw.index("{"):])
    except Exception:
        return None


def allowlist_state(snap, agent, real, link):
    """'ok' | 'missing' | 'not-enforced' | 'unknown'."""
    if not isinstance(snap, dict):
        return "unknown"
    eff = None
    for s in ((snap.get("effectivePolicy") or {}).get("scopes") or []):
        if s.get("agentId") == agent:
            eff = ((s.get("security") or {}).get("effective"))
    a = ((snap.get("file") or {}).get("agents") or {}).get(agent) or {}
    sec = eff or a.get("security") or ((snap.get("resolvedDefaults") or {}).get("security"))
    if sec == "full":
        return "not-enforced"
    pats = {str(e.get("pattern", "")) for e in (a.get("allowlist") or [])}
    pats |= {os.path.realpath(os.path.expanduser(x)) for x in pats if x.startswith(("/", "~"))}
    return "ok" if (real in pats or link in pats) else "missing"


# ------------------------------------------------------------------ check (read-only, never runs a record hook)
def check(tool, agent="main", approvals=True):
    """(lines, n_fail, n_warn). Contract test of the owner's registry against the tool's declarations.
    agent-<id>: the agent fillers' contract test (check_agent)."""
    if agent_id(tool):
        return check_agent(agent_id(tool), approvals=approvals)
    out, nf, nw = [], 0, 0

    def say(tag, msg):
        nonlocal nf, nw
        out.append(f"{tag:<4}  {msg}")
        nf += tag == "FAIL"; nw += tag == "WARN"

    try:
        mod = load_module(tool)
    except HookError as e:
        say("FAIL", str(e)); return out, nf, nw
    decl = mod.get("hooks") or {}
    say("OK", f"{tool}/chart.json declares {len(decl)} hook point(s): {', '.join(sorted(decl))}")
    vals, verr = load_values(tool)
    if verr:
        say("FAIL", verr)
    for pname in sorted(vals):
        if pname not in (mod.get("params") or {}):
            say("FAIL", f"its release sets value {pname}, which {tool} does not declare")
    reg, rerr = load_registry(tool)
    if rerr:
        say("FAIL", rerr); return out, nf, nw
    if reg is None:
        say("OK", f"no registry {registry_path(tool)}: every point uses its fallback"); return out, nf, nw
    entries = reg.get("hooks") or {}
    checked = reg.get("contract_checked") or {}
    snap = approvals_snapshot() if approvals and entries else None
    for point in sorted(set(entries) | set(checked)):
        if point not in decl:
            say("FAIL", f"registry names point {point}, which {tool} does not declare"); continue
        if point not in entries:
            say("OK", f"{point} ({decl[point]['kind']}) not filled: fallback (contract_checked lists it)"); continue
        d, e = decl[point], entries[point]
        c = checked.get(point)
        if not isinstance(c, int):
            say("FAIL", f"{point}: no contract_checked version"); continue
        if c < d["contract"]:
            say("WARN", f"{point}: contract_checked {c} older than contract {d['contract']}: not run until updated")
        elif c > d["contract"]:
            say("FAIL", f"{point}: contract_checked {c} newer than the tool's contract {d['contract']}")
        try:
            real = resolve_command(e.get("command"))
        except HookError as x:
            msg, mv = str(x), moves_at_merge(e.get("command"))
            if mv:
                say("WARN", f"{point}: {msg}; from this worktree the script moves to {mv} at merge, where the old path "
                            "becomes a transition link to it (or, without one, re-point the link right after the merge)")
            else:
                say("WARN" if "dangles" in msg else "FAIL", f"{point}: {msg}")
            continue
        link = os.path.join(link_dir(), e["command"][0])
        st = allowlist_state(snap, agent, real, link) if approvals else "skipped"
        if st == "missing":
            say("WARN", f"{point}: {real} is not on agent {agent}'s exec allowlist")
        else:
            note = {"ok": "on the allowlist", "not-enforced": f"agent {agent} exec security full, allowlist not enforced",
                    "unknown": "approvals unreadable", "skipped": "allowlist not checked"}[st]
            say("OK", f"{point} ({d['kind']}) -> {e['command'][0]} ({os.path.relpath(real, HOME)}; {note})")
    for point in sorted(set(decl) - set(entries) - set(checked)):
        say("OK", f"{point} ({decl[point]['kind']}) not filled: fallback")
    return out, nf, nw


def list_points(tool):
    mod = load_module(tool)
    reg, _ = load_registry(tool)
    entries = ((reg or {}).get("hooks") or {})
    rows = []
    for point, d in sorted((mod.get("hooks") or {}).items()):
        e = entries.get(point)
        rows.append(f"{point}\t{d['kind']}\tcontract {d['contract']}\t"
                    + ("filled: " + " ".join(e.get("command") or []) if e else "empty"))
    return rows
