"""alta_runtime: the engine reads the runtime manifests (docs/standards/alta-runtime-0.1.md §2).

A runtime is the program that keeps agents alive on the machine (today OpenClaw). Its adapter lives in the Alta OS
checkout under runtimes/<id>/, with its manifest runtimes/<id>/runtime.json and its chart runtimes/<id>/runtime-<id>/.
The engine reads the manifests here and nowhere else, as plain JSON (Python 3.9, standard library only):

  runtimes(root)            {id: manifest} of every runtimes/*/runtime.json of the checkout; ManifestError when one is
                            not valid JSON or fails check_manifest
  runtime(root, id)         one manifest, or None
  bound(release)            the runtime a release is bound to: its runtime.id, else "openclaw" (alta-runtime §9)
  TOOLS                     the Alta tools (§6): one vocabulary for every runtime, the same table as core/runtimes/tools.ts
  tools_floor(), tools_net(), tools_multi()   the tools a community chart may never allow, that reach the network, that
                            reach another agent: columns of TOOLS, never a manifest's
  is_alta_tool(name)        an Alta tool of the table, or mcp.<server>.<tool>
  units_of(tool, m)         the runtime's own units that give an Alta tool (its manifest's tools.map, tools.mcp)
  default_tools(*roots)     the default runtime's manifest under one of roots, else its tools block kept here
                            (DEFAULT_TOOLS, checked equal to the manifest by the tests)
  native_lists(tools, m)    {allow, deny} of the runtime's own units for an agent's Alta tools (§6 rules 1-3; for a map
                            of one unit per tool, the chart's lists unit for unit)
  chart_dir(root, id)       the folder of the runtime's chart (runtimes/<id>/runtime-<id>)
  runtime_home(...)         where the world's runtime keeps its state (alta-runtime §2.3), absolute: ALTA_RUNTIME_HOME,
                            set by the server from the adapter's `locate`, else the manifest of ALTA_RUNTIME (default
                            openclaw) with ALTA_RUNTIME_PROFILE, else DEFAULT_HOME. tilde=True: "~/..." for messages.
                            The one place the engine learns that folder; no other engine file names it.
  runtime_path(*parts)      a path under it
  runtime_bins()            the folders of its programs (its manifest's `bin`), absolute
  select_profile()          with ALTA_RUNTIME_PROFILE, sets the runtime's own variable (its manifest's `profile.env`,
                            OPENCLAW_PROFILE) in this process's environment, so every program the engine starts uses
                            the same install; each engine program that runs the runtime calls it once, first
  `python3 engine/lib/alta_runtime.py home [--tilde]` prints it, for the shell scripts
  check_manifest(m)         [{id, at, msg}] of the core rules the engine also enforces: runtime.schema, runtime.id,
                            runtime.capabilities, runtime.tools, runtime.home, runtime.unknown-key (core/runtimes/runtime.ts holds
                            the full set; this is the engine's floor, so a broken manifest never reaches a step)
"""
import json
import os
import re

SCHEMA = "alta.runtime/0.1"
DIR = "runtimes"
MANIFEST = "runtime.json"
DEFAULT = "openclaw"   # the runtime of every world and release that names none (alta-runtime §9)
ID_RE = re.compile(r"^[a-z][a-z0-9-]{1,31}$")
CAPABILITIES = ("agent.persistent", "agent.files", "skills", "schedule", "channel", "browser", "mcp", "multi-agent",
                "permissions.tools", "exec.allowlist", "mind.choice", "mind.local",
                "transcription")
LEVELS = ("native", "assisted", "none")
KEYS = ("$comment", "schema", "id", "title", "adapter", "runtime", "chart", "hosts", "local", "capabilities", "provides", "repairs", "installHosts",
        "tools", "home", "profile", "bin", "settings", "separation", "extension")
TOOL_KEYS = ("$comment", "map", "always", "mcp")
PROFILE_KEYS = ("$comment", "home", "env")
ENV_RE = re.compile(r"^[A-Z][A-Z0-9_]{1,63}$")


def _folder(p):
    """A folder of a manifest: absolute or under ~/, no '..' (core's binDir)."""
    return isinstance(p, str) and (p.startswith("~/") or p.startswith("/")) and ".." not in p.split("/") and "\0" not in p


def _tool(tid, **cols):
    return dict({"id": tid}, **{k: True for k, v in cols.items() if v})


_BOARD = ("list", "read", "create", "comment", "move", "block", "claim", "complete", "dispatch")
# The Alta tools, in the order of alta-runtime §6 (tests/runtimes.test.ts checks it is core's table).
TOOLS = (
    [_tool("fs.read"), _tool("fs.write"), _tool("fs.edit"), _tool("fs.patch"),
     _tool("shell.run"), _tool("shell.process"), _tool("shell.session", floor=1),
     _tool("code.run"),
     _tool("web.browse", net=1), _tool("web.search", net=1), _tool("web.fetch", net=1),
     _tool("channel.send", net=1),
     _tool("agent.start", multi=1), _tool("agent.send", multi=1), _tool("agent.spawn", floor=1, multi=1), _tool("agent.wait", multi=1),
     _tool("thread.open", peer=1), _tool("thread.read", peer=1)]
    + [_tool("board." + v) for v in _BOARD]
    + [_tool("schedule.manage"), _tool("skills.manage"),
       _tool("runtime.admin", floor=1),
       _tool("devices.use"), _tool("canvas.draw"),
       _tool("secrets.use", floor=1), _tool("computer.use", floor=1),
       _tool("media.see"), _tool("media.make", net=1), _tool("speech.say"),
       _tool("memory.use", inner=1), _tool("todo.use", inner=1), _tool("owner.ask", inner=1), _tool("skills.read", inner=1),
       # The knowledge of the agent's space (alta-knowledge-0.1 §4), served by its instance's Alta server.
       _tool("knowledge.read"), _tool("knowledge.search"), _tool("knowledge.write"), _tool("knowledge.propose"),
       # The projects of the agent's space (RFC 0029 §6), read only, served by its instance's Alta server.
       _tool("project.list"), _tool("project.read")])
TOOL_IDS = tuple(x["id"] for x in TOOLS)
MCP_TOOL = re.compile(r"^mcp\.([a-z0-9][a-z0-9_-]*)\.([a-z0-9][a-z0-9_-]*)$")
UNIT = re.compile(r"^[a-z][a-z0-9_.-]*$")


# The tools block of the default runtime's manifest (runtimes/openclaw/runtime.json), for an engine that runs where no
# manifest is reachable (an Engine checkout copied alone, agents/ inside it): the core agents' Alta tools are still
# translated to the names OpenClaw has always received. tests/runtimes.test.ts and engine/tests/test_runtimes.py fail
# when it differs from the manifest; default_tools() prefers the manifest whenever one is found.
DEFAULT_TOOLS = {"map": {
    "fs.read": "read", "fs.write": "write", "fs.edit": "edit", "fs.patch": "apply_patch", "shell.run": "exec",
    "shell.process": "process", "shell.session": "terminal", "web.browse": "browser", "web.search": "web_search",
    "web.fetch": "web_fetch", "channel.send": "message", "agent.start": "sessions_create",
    "agent.send": "sessions_send", "agent.spawn": "sessions_spawn", "agent.wait": "agents_wait",
    "board.list": "workboard_list", "board.read": "workboard_read", "board.create": "workboard_create",
    "board.comment": "workboard_comment", "board.move": "workboard_move", "board.block": "workboard_block",
    "board.claim": "workboard_claim", "board.complete": "workboard_complete", "board.dispatch": "workboard_dispatch",
    "schedule.manage": "automations", "skills.manage": "skill_workshop", "runtime.admin": ["gateway", "openclaw"],
    "devices.use": "nodes", "canvas.draw": "canvas", "secrets.use": "secrets", "computer.use": "computer",
    "knowledge.read": "alta__knowledge_read", "knowledge.search": "alta__knowledge_search",
    "knowledge.write": "alta__knowledge_write", "knowledge.propose": "alta__knowledge_propose",
    "thread.open": "alta__thread_open", "thread.read": "alta__thread_read",
    "project.list": "alta__project_list", "project.read": "alta__project_read"
}, "mcp": "{server}__{tool}"}


# Where the default runtime keeps its state (runtimes/openclaw/runtime.json `home` and `profile.home`), for an engine
# that runs where no manifest is reachable; the tests fail when it differs from the manifest.
DEFAULT_HOME = "~/.openclaw"
DEFAULT_PROFILE_HOME = "~/.openclaw-{profile}"
DEFAULT_BIN = ("~/.openclaw/bin",)
DEFAULT_PROFILE_ENV = "OPENCLAW_PROFILE"
PROFILE_RE = re.compile(r"^[a-z][a-z0-9-]{0,31}$")
_REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _expand(p, home):
    return os.path.join(home, p[2:]) if p.startswith("~/") else p


def runtime_home(env=None, root=None, tilde=False):
    """Where the world's runtime keeps its state (alta-runtime §2.3), absolute (tilde=True: "~/..." under the home).

    1. ALTA_RUNTIME_HOME, an absolute folder: what the server read from the adapter's `locate` and gave the engine.
    2. Else the manifest of ALTA_RUNTIME (default: DEFAULT) under `root` (this checkout), its `home`, or with
       ALTA_RUNTIME_PROFILE its `profile.home` with the name put in.
    3. Else DEFAULT_HOME (DEFAULT_PROFILE_HOME with a profile).
    Raises ValueError for a malformed profile, or a profile asked of a runtime that has none."""
    env = os.environ if env is None else env
    home = env.get("HOME") or os.path.expanduser("~")
    given = env.get("ALTA_RUNTIME_HOME") or ""
    if given.startswith("/") and ".." not in given.split("/"):
        out = os.path.normpath(given)
    else:
        prof = env.get("ALTA_RUNTIME_PROFILE") or ""
        if prof and not PROFILE_RE.match(prof):
            raise ValueError(f"ALTA_RUNTIME_PROFILE {prof}: a lowercase name")
        rid = env.get("ALTA_RUNTIME") or DEFAULT
        m = None
        try:
            m = runtime(root or _REPO, rid)
        except ManifestError:
            m = None
        if m:
            base, ph = m["home"], (m.get("profile") or {}).get("home")
        elif rid == DEFAULT:
            base, ph = DEFAULT_HOME, DEFAULT_PROFILE_HOME
        else:
            raise ValueError(f"no manifest for the runtime {rid}")
        if prof and not ph:
            raise ValueError(f"the runtime {rid} has no profiles (asked: {prof})")
        out = _expand(ph.replace("{profile}", prof) if prof else base, home)
    if tilde and (out == home or out.startswith(home.rstrip("/") + "/")):
        return "~" + out[len(home.rstrip("/")):]
    return out


def runtime_bins(env=None, root=None):
    """The folders where the world's runtime keeps the programs it installs (its manifest's `bin`), absolute."""
    env = os.environ if env is None else env
    home = env.get("HOME") or os.path.expanduser("~")
    rid = env.get("ALTA_RUNTIME") or DEFAULT
    try:
        m = runtime(root or _REPO, rid)
    except ManifestError:
        m = None
    bins = (m or {}).get("bin") if m else (DEFAULT_BIN if rid == DEFAULT else ())
    return [_expand(b, home) for b in bins or ()]


def select_profile(env=None, root=None):
    """With ALTA_RUNTIME_PROFILE, set the runtime's own selecting variable (manifest `profile.env`) in `env` (default:
    this process's environment) unless it is set already; returns {name: profile} set, {} otherwise."""
    env = os.environ if env is None else env
    prof = env.get("ALTA_RUNTIME_PROFILE") or ""
    if not prof:
        return {}
    runtime_home(env, root)   # refuses a malformed profile, or one the runtime does not have
    rid = env.get("ALTA_RUNTIME") or DEFAULT
    try:
        m = runtime(root or _REPO, rid)
    except ManifestError:
        m = None
    var = ((m or {}).get("profile") or {}).get("env") if m else (DEFAULT_PROFILE_ENV if rid == DEFAULT else None)
    if not var or env.get(var):
        return {}
    env[var] = prof
    return {var: prof}


def profile_env(env=None, root=None):
    """What a job started outside this process (a LaunchAgent) needs to work on the same install: with
    ALTA_RUNTIME_PROFILE, {"ALTA_RUNTIME_PROFILE": p, <profile.env>: p} (and ALTA_RUNTIME when it is not the default);
    without a profile, {} (a default install's jobs carry nothing more)."""
    env = os.environ if env is None else env
    prof = env.get("ALTA_RUNTIME_PROFILE") or ""
    if not prof:
        return {}
    e = {k: env[k] for k in ("HOME", "ALTA_RUNTIME") if env.get(k)}
    e["ALTA_RUNTIME_PROFILE"] = prof
    select_profile(e, root)   # refuses a malformed profile; adds the runtime's own variable
    e.pop("HOME", None)
    if e.get("ALTA_RUNTIME") == DEFAULT:
        e.pop("ALTA_RUNTIME")
    return e


HOME_PLACEHOLDER = "{{RUNTIME_HOME}}"


def expand_home(text, env=None):
    """A line of an engine file that names the runtime's folder ({{RUNTIME_HOME}}, e.g. the backup scope), with it
    replaced by runtime_home(); text without it is returned as is."""
    return text.replace(HOME_PLACEHOLDER, runtime_home(env)) if HOME_PLACEHOLDER in text else text


def runtime_path(*parts, env=None):
    """A path under the runtime's home (runtime_home)."""
    return os.path.join(runtime_home(env), *parts)


def default_tools(*roots):
    """The default runtime's manifest for translating tools: the first runtimes/<DEFAULT>/runtime.json under `roots`,
    else {"id": DEFAULT, "tools": DEFAULT_TOOLS}."""
    for root in roots:
        m = runtime(root, DEFAULT) if root else None
        if m:
            return m
    return {"id": DEFAULT, "tools": DEFAULT_TOOLS}


def is_alta_tool(name):
    return isinstance(name, str) and (name in TOOL_IDS or bool(MCP_TOOL.match(name)))


def _inner(name):
    return any(x["id"] == name and x.get("inner") for x in TOOLS)


class ManifestError(ValueError):
    """A runtime.json that is not valid JSON or breaks a rule of alta.runtime/0.1."""


def check_manifest(m):
    """The problems of one manifest, [] when it is valid for the engine: [{id, at, msg}]."""
    out = []

    def bad(rid, at, msg):
        out.append({"id": rid, "at": at, "msg": msg})

    if not isinstance(m, dict):
        bad("runtime.schema", "", "a manifest is a JSON object")
        return out
    if m.get("schema") != SCHEMA:
        bad("runtime.schema", "schema", f"schema must be {SCHEMA}")
    rid = m.get("id")
    if not isinstance(rid, str) or not ID_RE.match(rid):
        bad("runtime.id", "id", "id must match ^[a-z][a-z0-9-]{1,31}$")
    elif m.get("chart") != f"runtime-{rid}":
        bad("runtime.id", "chart", f"chart must be runtime-{rid}")
    caps = m.get("capabilities")
    if not isinstance(caps, dict):
        bad("runtime.capabilities", "capabilities", "capabilities must name every capability with its level")
    else:
        for c in CAPABILITIES:
            if c not in caps:
                bad("runtime.capabilities", f"capabilities.{c}", f"capability {c} is missing")
            elif caps[c] not in LEVELS:
                bad("runtime.capabilities", f"capabilities.{c}", f"level must be one of {', '.join(LEVELS)}")
        for c in caps:
            if c not in CAPABILITIES:
                bad("runtime.capabilities", f"capabilities.{c}", f"unknown capability {c}")
    tools = m.get("tools")
    if not isinstance(tools, dict) or not isinstance(tools.get("map"), dict):
        bad("runtime.tools", "tools", "tools.map must give each Alta tool its own unit or units")
    else:
        for k in tools:
            if k not in TOOL_KEYS:
                bad("runtime.unknown-key", f"tools.{k}", f"unknown key {k}")
        for tool, units in tools["map"].items():
            if tool == "$comment":
                continue
            us = [units] if isinstance(units, str) else units
            if not is_alta_tool(tool):
                bad("runtime.tools", f"tools.map.{tool}", f"{tool} is not an Alta tool")
            elif not isinstance(us, list) or not us or not all(isinstance(u, str) and UNIT.match(u) for u in us):
                bad("runtime.tools", f"tools.map.{tool}", "a unit, or a list of units")
        for x in tools.get("always") or []:
            if not _inner(x):
                bad("runtime.tools", "tools.always", f"{x} is not an inner tool")
        mcp = tools.get("mcp")
        if mcp is not None and not (isinstance(mcp, str) and "{server}" in mcp and "{tool}" in mcp
                                    and UNIT.match(mcp.replace("{server}", "s").replace("{tool}", "t"))):
            bad("runtime.tools", "tools.mcp", "how it names an MCP tool, with {server} and {tool}")
    # where the runtime keeps its state (alta-runtime §2.3)
    if not _folder(m.get("home")):
        bad("runtime.home", "home", "the folder where the runtime keeps its state, absolute or under ~/")
    prof = m.get("profile")
    if prof is not None:
        if not isinstance(prof, dict):
            bad("runtime.home", "profile", "{ home: \"~/.<runtime>-{profile}\", env?: \"<VARIABLE>\" }")
        else:
            for k in prof:
                if k not in PROFILE_KEYS:
                    bad("runtime.unknown-key", f"profile.{k}", f"unknown key {k}")
            if not (_folder(prof.get("home")) and "{profile}" in prof["home"]):
                bad("runtime.home", "profile.home", "the home of a profile, absolute or under ~/, with {profile}")
            if "env" in prof and not (isinstance(prof["env"], str) and ENV_RE.match(prof["env"])):
                bad("runtime.home", "profile.env", "a variable name such as <RUNTIME>_PROFILE")
    # the machine-wide settings that keep spaces apart (alta-runtime §2.2a): each one of `settings`, a text value
    sep = m.get("separation")
    if sep is not None:
        known = m.get("settings") if isinstance(m.get("settings"), list) else []
        if not isinstance(sep, dict) or not sep:
            bad("runtime.schema", "separation", "{ <path of settings>: <value> }, at least one")
        else:
            for k, v in sep.items():
                if k not in known:
                    bad("runtime.schema", f"separation.{k}", f"{k} is not one of its settings")
                if not isinstance(v, str) or not v or len(v) > 500:
                    bad("runtime.schema", f"separation.{k}", "a value, as runtime.config-set takes it (a text, 500 characters at most)")
    for k in m:
        if k not in KEYS:
            bad("runtime.unknown-key", k, f"unknown key {k}")
    return out


def _load(path):
    try:
        with open(path, encoding="utf-8") as f:
            m = json.load(f)
    except (OSError, ValueError) as e:
        raise ManifestError(f"{path}: {e}")
    problems = check_manifest(m)
    if problems:
        raise ManifestError(f"{path}: " + "; ".join(f"{p['id']} {p['at']}: {p['msg']}" for p in problems))
    folder = os.path.basename(os.path.dirname(path))
    if m["id"] != folder:
        raise ManifestError(f"{path}: id {m['id']} is not its folder's name {folder}")
    return m


def runtimes(root):
    """{id: manifest} of the checkout's runtimes, by id (empty when it has no runtimes folder)."""
    d = os.path.join(root, DIR)
    out = {}
    if not os.path.isdir(d):
        return out
    for name in sorted(os.listdir(d)):
        p = os.path.join(d, name, MANIFEST)
        if name.startswith(".") or not os.path.isfile(p):
            continue
        m = _load(p)
        out[m["id"]] = m
    return out


def runtime(root, rid):
    """One manifest by id, or None."""
    if not isinstance(rid, str) or not ID_RE.match(rid):
        return None
    p = os.path.join(root, DIR, rid, MANIFEST)
    return _load(p) if os.path.isfile(p) else None


def bound(release):
    """The runtime id a release is bound to: release["runtime"]["id"], else the default ("openclaw")."""
    rt = (release or {}).get("runtime") if isinstance(release, dict) else None
    rid = rt.get("id") if isinstance(rt, dict) else None
    return rid if isinstance(rid, str) and ID_RE.match(rid) else DEFAULT


def tools_floor(root=None):
    """The tools a community chart may never allow: the column Floor of TOOLS (never a manifest's; root is not read)."""
    return [x["id"] for x in TOOLS if x.get("floor")]


def tools_net(root=None):
    return [x["id"] for x in TOOLS if x.get("net")]


def tools_multi(root=None):
    return [x["id"] for x in TOOLS if x.get("multi")]


def _uniq(xs):
    out = []
    for x in xs:
        if x not in out:
            out.append(x)
    return out


def units_of(tool, m):
    """The units a manifest gives an Alta tool ([] when it has none)."""
    block = (m or {}).get("tools") or {}
    mp = block.get("map") if isinstance(block.get("map"), dict) else {}
    if tool in mp:
        us = mp[tool]
        return _uniq([us] if isinstance(us, str) else [u for u in us or [] if isinstance(u, str)])
    x = MCP_TOOL.match(tool) if isinstance(tool, str) else None
    if x and isinstance(block.get("mcp"), str):
        return [block["mcp"].replace("{server}", x.group(1)).replace("{tool}", x.group(2))]
    return []


def native_lists(tools, m):
    """The runtime's own lists for an agent's Alta tools {allow, deny} (alta-runtime §6, as runtimes/lib/tools.mjs):
    allow, the units on, in the order of allow (a unit is on when every tool mapped to it is allowed; a tool in both
    lists is denied); deny, the units of the denied tools, in the order of deny."""
    deny = _uniq([x for x in (tools or {}).get("deny") or [] if isinstance(x, str)])
    allow = [x for x in _uniq([x for x in (tools or {}).get("allow") or [] if isinstance(x, str)]) if x not in deny]
    block = (m or {}).get("tools") or {}
    mp = block.get("map") if isinstance(block.get("map"), dict) else {}
    owners = {}
    for tool, us in mp.items():
        for u in [us] if isinstance(us, str) else us or []:
            owners.setdefault(u, []).append(tool)
    for tool in allow + deny:
        if MCP_TOOL.match(tool) and tool not in mp:
            for u in units_of(tool, m):
                owners.setdefault(u, []).append(tool)
    on = _uniq([u for tool in allow for u in units_of(tool, m) if all(o in allow for o in owners.get(u, []))])
    return {"allow": on, "deny": _uniq([u for tool in deny for u in units_of(tool, m)])}


def chart_dir(root, rid):
    """The folder of the chart that installs a runtime: runtimes/<id>/runtime-<id>."""
    return os.path.join(root, DIR, rid, f"runtime-{rid}")


def shell_lines(env=None, root=None):
    """For a shell script: `RUNTIME_HOME=…`, `RUNTIME_BIN=…` (the manifest's `bin`, joined by `:`) and, with a profile,
    `export <profile.env>=…` (select_profile). Values quoted for sh/zsh; the script evals them."""
    import shlex
    env = dict(os.environ if env is None else env)
    home = runtime_home(env, root)
    out = [f"RUNTIME_HOME={shlex.quote(home)}", f"RUNTIME_BIN={shlex.quote(':'.join(runtime_bins(env, root)))}"]
    out += [f"export {k}={shlex.quote(v)}" for k, v in select_profile(env, root).items()]
    return out


if __name__ == "__main__":
    import sys
    cmd = sys.argv[1] if len(sys.argv) >= 2 else ""
    try:
        if cmd == "home":
            print(runtime_home(tilde="--tilde" in sys.argv[2:]))
        elif cmd == "shell":
            print("\n".join(shell_lines()))
        else:
            print("usage: alta_runtime.py home [--tilde] | shell", file=sys.stderr)
            sys.exit(64)
    except ValueError as e:
        print(f"alta_runtime: {e}", file=sys.stderr)
        sys.exit(2)
