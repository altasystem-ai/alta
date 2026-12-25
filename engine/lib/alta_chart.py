"""alta_chart: the engine reads Agent Charts (docs/standards/alta-chart-0.2.md), Alta's one format for what is installed.

A chart is a folder with chart.json. Alta's own charts are in the Alta OS repo: <root>/modules/<id>/ (modules and the
packages they use), <root>/agents/ (the team chart core-agents: the four core agents, their files under agents/<id>/)
and <root>/engine/ (alta-os, the seven parts of the system). The engine reads them here and nowhere else, as plain JSON (Python 3.9,
standard library only), and gives its callers the shapes they work with:

  load(folder)              the chart of a folder, or None (no chart.json); ChartError when it is not valid JSON
  charts(modules_dir)       {id: (folder, chart)} of the module and package charts of a modules folder, by id
  index(modules_dir, chosen=None)  {"workflows": {id: {...}}, "packages": {id: {...}}}: what can be installed with
                            --with, each module with its summary, version, required modules and packages, status;
                            `chosen(id)` gives the values the owner chose for a chart ({} without it)
  required(chart, values)   [ids] of the charts it requires for these values (requires.charts, section 7 and its `when`)
  module(folder)            one module or package as the engine's module contract (modules/INTERFACE.md): id, kind
                            ("workflow" or "package"), version, description, install scripts, params (from the chart's
                            values), hooks, platforms (from its support and scripts), and the rest of package.module
  core_agents(agents_dir)   [ids] of the core agents
  agent(agents_dir, id)     one core agent as the engine renders it: the chart's fields plus the agent's engine block,
                            its Alta tools translated to the default runtime's own names (its manifest's tools.map),
                            the derived fields (owner, workspace, template, model primary) as render marks, and its exec
                            approvals (agents/<id>/exec-approvals.json), and the automations the chart declares for it
  agent_automations(agents_dir, id)  those declared automations, each with the engine's key (alta:agent-<id>:<file>)
  trigger(automation)       the trigger file of an automation (its private block x-openclaw.trigger), or None
  requires_runtime(chart)   {runtime id: Range} of requires.runtime (the former requires.openclaw is not read)
  runtime_charts(root)      {id: (folder, chart)} of the charts of kind runtime (runtimes/<id>/runtime-<id>/)
  platforms(chart, scripts=None)   the platforms table (os, arch, needs, per-OS notes and scripts) of a chart

Runtimes (docs/standards/alta-runtime-0.1.md): what only OpenClaw does is in the chart's block "x-openclaw" (today the
trigger file of an automation, in place of the former schedule.trigger, which is not read any more); the manifests of
the runtimes are read by lib/alta_runtime.py.

Value ids are written with dashes in a chart (`journal-folder`); the engine's params keep their underscore names
(`journal_folder`): the two are the same name.
"""
import glob
import json
import os
import re

CHART = "chart.json"
SCHEMA = "alta.chart/0.2"
RUNTIMES = "runtimes"


class ChartError(ValueError):
    """A chart.json that is not valid JSON or not alta.chart/0.2."""


def _both(t):
    if isinstance(t, str):
        return {"en": t, "fr": t}
    en = t.get("en") or next(iter(t.values()), "")
    return {**t, "en": en, "fr": t.get("fr") or en}


def _when(o):
    w = o.get("when")
    if not isinstance(w, dict) or not w:
        return {}
    k, v = next(iter(w.items()))
    return {"when": {"value": k, "is": v if isinstance(v, list) else [v]}}


def _agents(c, own):
    import alta_runtime
    name, needs = c["name"], c.get("needs") or {}
    out = []
    for aid, a in ({name: c["agent"]} if c.get("agent") else c.get("agents") or {}).items():
        more = dict((own.get("agents") or {}).get(aid) or {})
        named = lambda n: "need:" + ("mind" + n[5:] if n.split("-")[0] == "model" else n)
        channel = None if a.get("channel") is False else a.get("channel") or ("channel" if "channel" in needs else None)
        deny, said = a.get("deny") or [], a.get("instructions")
        allow = ["fs.read"] + (["channel.send"] if channel else []) + (a.get("tools") or []) + (more.pop("tools", None) or [])
        allow = [t for t in dict.fromkeys(allow) if t not in deny]
        row = {"id": aid, "name": _both(a["displayName"]) if a.get("displayName") else _both(c.get("displayName") or name) if c.get("agent") else _both(aid),
               "summary": _both(a.get("description") or c.get("description") or ""),
               "files": [{"as": "AGENTS.md", "from": [said] if isinstance(said, str) else said or []}] + (more.pop("files", None) or []),
               "model": named(a.get("model") or "model"),
               "permissions": {"tools": {"allow": allow, "deny": list(dict.fromkeys([t for t in alta_runtime.TOOL_IDS if t not in allow] + deny))}}}
        if "exec" in more:
            row["permissions"]["exec"] = more.pop("exec")
        if channel:
            row["channel"] = named(channel)
            row["permissions"]["channels"] = [named(channel)]
        out.append({**row, **more})
    return out


def _automations(c, own, first):
    name, more, out = c["name"], own.get("automations") or {}, []
    for k, a in (c.get("automations") or {}).items():
        s, p = a["schedule"], a["prompt"]
        out.append({"key": k if k == name or k.startswith(name + "-") else name + "-" + k, "title": _both(a.get("title") or k),
                    "agent": a.get("agent") or first or "main",
                    "schedule": {"cron": s["cron"], "tz": s.get("timezone") or "owner"} if "cron" in s else s,
                    "message": {"text": p} if isinstance(p, str) else p["file"], "spends": "model", **_when(a), **(more.get(k) or {})})
    return out + [{"key": k, **a} for k, a in more.items() if k not in (c.get("automations") or {})]


def _values(c, own):
    out = {}
    for k, q in (c.get("questions") or {}).items():
        more = dict((own.get("values") or {}).get(k) or {})
        soon, extra = more.pop("soon", None) or {}, more.pop("choices", None) or {}
        v = {"kind": q["type"], "label": _both(q["ask"])}
        if q.get("hint"):
            v["hint"] = _both(q["hint"])
        if q.get("choices"):
            rows = []
            for i, x in q["choices"].items():
                full = isinstance(x, dict) and "label" in x
                rows.append({"id": i, "label": _both(x["label"] if full else x), **({"hint": _both(x["hint"])} if full and x.get("hint") else {}),
                             **({"recommended": True} if q.get("default") == i else {}), **(extra.get(i) or {})})
            v["choices"] = rows + [{"id": i, "label": _both(x), "soon": True} for i, x in soon.items()]
        if "default" in q:
            v["default"] = q["default"]
        if q.get("optional"):
            v["required"] = False
        out[k] = {**v, **_when(q), **more}
    return out


def expand(c, folder=None):
    """What the engine's scripts read of a chart, from what its author wrote (alta.chart/0.2): core/charts/short.ts is the whole
    of it, for the server; tests/chart-python.test.ts checks that both say the same of every chart of the repository."""
    ext = c.get("extensions") or {}
    own = ext.get("ai.altasystem.engine") or {}
    agents = _agents(c, own)
    needs = {}
    for k, n in (c.get("needs") or {}).items():
        n = {"tier" if x == "strength" else x: _both(y) if x == "why" else y for x, y in n.items()}
        needs["mind" + k[5:] if k.split("-")[0] == "model" else k] = dict(n)
    for k, n in (own.get("needs") or {}).items():
        k = "mind" + k[5:] if k.split("-")[0] == "model" else k
        needs[k] = {**(needs.get(k) or {}), **n}
        if str(n.get("apart")).split("-")[0] == "model":
            needs[k]["apart"] = "mind" + n["apart"][5:]
    for a in agents:
        needs.setdefault(a["model"][5:], {})
    named = c.get("plugins") or {}
    plugins = {p: {**{k: v for k, v in (named.get(p) or {}).items() if k != "when"}, **_when(named.get(p) or {}), **((own.get("plugins") or {}).get(p) or {})}
               for p in sorted(os.path.basename(os.path.dirname(f)) for f in glob.glob(os.path.join(folder, "plugins", "*", "plugin.json")))} if folder else named
    systems = c.get("platforms", ["macos", "linux"])
    out = {"id": c["name"], "version": c.get("version"), "kind": "team" if len(agents) > 1 else "agent" if agents else "skill" if plugins and not c.get("automations") and not own.get("package") and not own.get("parts") else "module",
           "title": _both(c.get("displayName") or c["name"]), "summary": _both(c.get("description") or ""), "author": (c.get("author") or {}).get("name") or "unknown",
           "origin": "community", "support": {"platforms": [{"os": o} for o in systems], "hosted": "ok" if "linux" in systems else "no"}}
    out.update(ext.get("ai.altasystem.store") or {})
    out.update(ext.get("ai.altasystem.output") or {})
    out.update({k: v for k, v in own.items() if k not in ("proofs", "repairs", "parts", "steps")})
    if c.get("repository"):
        out["repository"] = c["repository"]
    out.update({"agents": agents, "automations": _automations(c, own, agents[0]["id"] if agents else None), "values": _values(c, own), "needs": needs, "plugins": plugins})
    return {k: v for k, v in out.items() if v not in ({}, [])}


def load(folder):
    p = os.path.join(folder, CHART)
    if not os.path.isfile(p):
        return None
    try:
        with open(p, encoding="utf-8") as f:
            c = json.load(f)
    except (OSError, ValueError) as e:
        raise ChartError(f"{p}: {e}")
    if not isinstance(c, dict) or c.get("schema") != SCHEMA or not isinstance(c.get("name"), str):
        raise ChartError(f"{p}: not an {SCHEMA} chart")
    try:
        return expand(c, folder)
    except (AttributeError, KeyError, TypeError, ValueError) as e:
        raise ChartError(f"{p}: not a chart alta lint accepts ({type(e).__name__}: {e})")


def charts(modules_dir):
    """{id: (folder, chart)} of the charts directly under a modules folder (kinds module and package)."""
    out = {}
    if not os.path.isdir(modules_dir):
        return out
    for name in sorted(os.listdir(modules_dir)):
        d = os.path.join(modules_dir, name)
        if name.startswith(".") or not os.path.isdir(d):
            continue
        c = load(d)
        if c and c.get("kind") in ("module", "package"):
            out[c["id"]] = (d, c)
    return out


def _en(t):
    return t.get("en") if isinstance(t, dict) else t


def trigger(a):
    """The trigger file of an automation: its x-openclaw.trigger (alta-runtime §7), or None. Only that runtime reads it."""
    x = a.get("x-openclaw") if isinstance(a, dict) else None
    t = x.get("trigger") if isinstance(x, dict) else None
    return t if isinstance(t, str) and t else None


def requires_runtime(c):
    """{runtime id: Range} the chart works with, from requires.runtime (alta-chart §7). The former requires.openclaw is
    not read: the spec is alpha and every chart was moved."""
    rt = (c.get("requires") or {}).get("runtime") or {}
    return {k: v for k, v in rt.items() if isinstance(v, str)} if isinstance(rt, dict) else {}


def runtime_charts(root):
    """{id: (folder, chart)} of the charts of kind runtime of an Alta OS checkout: runtimes/<id>/runtime-<id>/."""
    out = {}
    d = os.path.join(root, RUNTIMES)
    for rid in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        f = os.path.join(d, rid, "runtime-" + rid)
        if rid.startswith(".") or not os.path.isdir(f):
            continue
        c = load(f)
        if c and c.get("kind") == "runtime":
            out[c["id"]] = (f, c)
    return out


def _module_block(c):
    pk = c.get("package") or {}
    return pk.get("module") or {} if pk.get("type") == "alta-module" else {}


def _scripts(c):
    pk = c.get("package") or {}
    s = pk.get("scripts") or {}
    return s if not ("install" in s) else {o.get("os"): s for o in (c.get("support") or {}).get("platforms") or []}


def platforms(c, scripts=None):
    """The engine's platforms table of a chart: {os: [...], arch?, needs?, <os>: {install, check, check_args, notes}}."""
    sup = c.get("support") or {}
    plats = sup.get("platforms") or []
    t = {"os": [p.get("os") for p in plats if p.get("os")]}
    arch = sorted({a for p in plats for a in (p.get("arch") or [])})
    if arch:
        t["arch"] = arch
    if sup.get("needs"):
        t["needs"] = list(sup["needs"])
    scripts = _scripts(c) if scripts is None else scripts
    for o in t["os"]:
        row = {}
        s = scripts.get(o) or {}
        if s.get("install"):
            row["install"] = s["install"]
        if s.get("check"):
            row["check"] = s["check"]
        if s.get("checkArgs"):
            row["check_args"] = list(s["checkArgs"])
        n = _en(((sup.get("notes") or {}).get(o)))
        if n:
            row["notes"] = n
        if row:
            t[o] = row
    for o, n in (sup.get("notes") or {}).items():
        if o not in t["os"]:
            t.setdefault("notes", {})[o] = _en(n)
    return t


def _hook(h):
    keys = {"maxLines": "max_lines", "timeoutS": "timeout_s"}
    return {keys.get(k, k): v for k, v in h.items() if k != "$comment"}


def plugin_skills(folder, c):
    """[names] of the skills of the chart's plugins (alta-chart §10b): the folders of plugins/<plugin>/skills/ that hold a
    SKILL.md, under the name the chart gives them (`names.skills`), else their own."""
    out = []
    for pid, d in (c.get("plugins") or {}).items():
        at = os.path.join(folder, "plugins", pid, "skills")
        names = ((d or {}).get("names") or {}).get("skills") or {}
        out += [names.get(s, s) for s in (sorted(os.listdir(at)) if os.path.isdir(at) else [])
                if os.path.isfile(os.path.join(at, s, "SKILL.md"))]
    return out


def module(folder):
    """One module or package chart as the engine's module contract; None when the folder has no chart."""
    c = load(folder)
    if c is None:
        return None
    m = _module_block(c)
    scripts = _scripts(c)
    first = next(iter(scripts.values()), {}) if scripts else {}
    install = {k: v for k, v in (("script", first.get("install")), ("check", first.get("check")),
                                ("check_args", first.get("checkArgs")), ("selftest", first.get("selftest"))) if v}
    skills = [s.get("slug") for s in c.get("skills") or [] if isinstance(s, dict) and s.get("slug")] + plugin_skills(folder, c)
    if skills:
        install["skills"] = skills
    params = {}
    for vid, v in (c.get("values") or {}).items():
        p = {}
        if "default" in v:
            p["default"] = v["default"]
        if v.get("pattern"):
            p["pattern"] = v["pattern"]
        elif v.get("kind") == "choice" and isinstance(v.get("choices"), list):
            # A choice: one of its ids (a value chosen in the chart's release is never anything else).
            ids = [x.get("id") for x in v["choices"] if isinstance(x, dict) and isinstance(x.get("id"), str)]
            if ids:
                p["pattern"] = "^(" + "|".join(re.escape(x) for x in ids) + ")$"
        if str(v.get("from", "")).startswith("owner."):
            p["from_system"] = v["from"][6:]
        params[vid.replace("-", "_")] = p
    d = {"schema": 1, "id": c["id"], "kind": "package" if c.get("kind") == "package" else "workflow",
         "version": c.get("version"), "description": m.get("description") or _en(c.get("summary"))}
    d.update({k: v for k, v in m.items() if k != "description"})
    d["install"] = install
    if params:
        d["params"] = params
    # The needs a tool reads the binding of (alta-hook need <tool> <need>): their ids only.
    if isinstance(c.get("needs"), dict) and c["needs"]:
        d["needs"] = sorted(c["needs"])
    if c.get("hooks"):
        d["hooks"] = {k: _hook(h) for k, h in c["hooks"].items()}
    d["platforms"] = platforms(c, scripts)
    # An agent or team chart in modules/ ships no install script: its agents are rendered into the runtime by its
    # parts (agent.create), on every system the chart lists.
    if c.get("kind") in ("agent", "team"):
        for o in d["platforms"]["os"]:
            row = d["platforms"].setdefault(o, {})
            if not row.get("install"):
                row["instructions"] = CHART_AGENT_INSTALL
    # A project chart (RFC 0029) ships no install script either: the owner's server installs its kit into one project's
    # folder (the executor project.kit), never alta-bootstrap.
    if is_project_chart(c):
        for o in d["platforms"]["os"]:
            row = d["platforms"].setdefault(o, {})
            if not row.get("install"):
                row["instructions"] = CHART_PROJECT_INSTALL
    # A module of the engine's own (memory-upkeep): its part is a part of alta-step.
    elif c.get("kind") == "module" and not c.get("package"):
        for o in d["platforms"]["os"]:
            row = d["platforms"].setdefault(o, {})
            if not row.get("install"):
                row["instructions"] = CHART_ENGINE_INSTALL
    rr = requires_runtime(c)
    if rr:
        d["requires_runtime"] = rr
    pk = c.get("package") or {}
    if pk.get("type") == "skill":   # a skill of the runtime's registry: the bound runtime installs it, never a script
        d["skill"] = {k: pk[k] for k in ("ref", "version", "sha256") if k in pk}
    # What the chart needs of the network (docs/standards/alta-chart-extensions-0.2.md §8): passed through, never enforced here.
    for k in ("locality", "external"):
        if k in c:
            d[k] = c[k]
    return d


def required(c, values=None):
    """[ids] of the modules a chart requires for the values chosen (core/charts/requires.ts says the same): an entry with
    a `when` counts only while that value has one of its answers, the value's default when nothing was chosen; a value
    not asked with the other answers (its own `when`) has none. `values` is named by the value ids or by the engine's
    param names. alta-os and the optional entries are left out."""
    chosen = {str(k).replace("_", "-"): v for k, v in (values or {}).items()}

    def answer(vid):
        v = (c.get("values") or {}).get(vid) or {}
        if not holds(v.get("when")):
            return None
        if vid in chosen:
            return chosen[vid]
        if "default" in v:
            return v["default"]
        return next((x.get("id") for x in v.get("choices") or [] if x.get("recommended")), None)

    def holds(w):
        return not w or answer(w.get("value")) in (w.get("is") or [])

    return [r["id"] for r in (c.get("requires") or {}).get("charts") or []
            if r.get("id") != "alta-os" and not r.get("optional") and holds(r.get("when"))]


def index(modules_dir, chosen=None):
    """What --with may install: {"schema": 1, "workflows": {...}, "packages": {...}}, from the charts of modules/.
    `chosen`: a function giving the values the owner chose for a chart id, for the charts it then requires."""
    wfs, pkgs = {}, {}
    for cid, (folder, c) in charts(modules_dir).items():
        m = _module_block(c)
        if c.get("kind") == "package":
            first = next(iter(_scripts(c).values()), {})
            pkgs[cid] = {"path": os.path.basename(folder), "tag": f"v{c.get('version')}",
                         "install": first.get("install"), "check": first.get("check")}
            if (c.get("package") or {}).get("type") == "skill":
                pkgs[cid]["type"] = "skill"
                pkgs[cid]["ref"] = c["package"].get("ref")
            continue
        # Never by --with: a project's (the owner's server installs it per project), or one with no script (memory-upkeep: its
        # part is a part of the engine).
        if is_project_chart(c) or not c.get("package"):
            continue
        reqs = required(c, chosen(cid) if chosen else None)
        wfs[cid] = {"summary": _en(c.get("summary")), "version": c.get("version"), "requires": reqs,
                    "packages": sorted((m.get("packages") or {}).keys()), "apps": [], "agents": [],
                    "status": c.get("status") or "ready", "path": os.path.basename(folder)}
    return {"schema": 1, "workflows": wfs, "packages": pkgs}


TEAM = "core-agents"
CHART_AGENT_INSTALL = "Rendered into the runtime by the chart's own parts (agent.create): no install script."
CHART_PROJECT_INSTALL = ("Installed into one project's folder by the owner's server (alta install <id> --space <id> --project <id>, "
                         "executor project.kit): no install script.")
CHART_ENGINE_INSTALL = "Installed by the engine itself, as one of its parts (alta-step apply, executor setup.alta-apply): no install script."


def is_project_chart(c):
    """A chart installed once per project of a space (RFC 0029, `space.scope: "project"`)."""
    return isinstance(c.get("space"), dict) and c["space"].get("scope") == "project"
AGENT_INSTALL = ("Installed by `alta-step agents apply` (alta-bootstrap: owner phase O1-O8, then agent steps 1-8: workspace "
                 "render, links, Gateway entry, exec approvals, topic, automations, probe, decisions).")


def has_modules(checkout):
    """True when a folder holds module charts (a modules checkout)."""
    try:
        return any(c.get("kind") == "module" for _, c in charts(checkout).values())
    except ChartError:
        return True   # a broken chart is reported by the reader, never taken for "no modules"


def team(agents_dir):
    c = load(agents_dir)
    return c if c and c.get("id") == TEAM else None


def core_agents(agents_dir):
    c = team(agents_dir)
    return [a["id"] for a in (c or {}).get("agents") or []]


def agent_automations(agents_dir, aid):
    """The automations the chart declares for one core agent (its `automations[]` entries with `agent: <aid>`), each
    as the engine knows it: {key: "alta:agent-<aid>:<file>" (the declarationKey of alta-bootstrap step 6), chart_key,
    title (English), template: "<aid>/automation/<file>.json" (relative to agents_dir), schedule ({} when it has none),
    trigger (its x-openclaw.trigger file, or None), optional, spends}. The chart key is "<aid>-<file>". Read next to the engine block's wake list (`wake.automations`, by title), never instead of it."""
    c = team(agents_dir)
    out = []
    for a in (c or {}).get("automations") or []:
        k = a.get("key") or ""
        if a.get("agent") != aid or not k.startswith(aid + "-"):
            continue
        slug = k[len(aid) + 1:]
        out.append({"key": f"alta:agent-{aid}:{slug}", "chart_key": k, "title": _en(a.get("title")),
                    "template": f"{aid}/automation/{slug}.json", "schedule": dict(a.get("schedule") or {}),
                    "trigger": trigger(a), "optional": bool(a.get("optional")), "spends": a.get("spends")})
    return out


def _decision(aid, m):
    """The engine decision of a core agent's model. A mind need ("need:mind") is the world's own mind, with the
    agent's decision `<id>-model` (the owner may name another model for that agent); a pinned { decision } is kept."""
    if isinstance(m, str) and m.startswith("need:"):
        return {"decision": f"{aid}-model"}
    return {"decision": m["decision"]} if isinstance(m, dict) and "decision" in m else {}


def _channel(aid, ch):
    """A core agent's channel. A channel need ("need:channel") is bound by the engine to its own channel answer when it
    wires the topics: the agent's session on it is agent:<id>:main. A pinned { kind, session } is kept."""
    if isinstance(ch, str) and ch.startswith("need:"):
        return {"kind": "telegram", "session": f"agent:{aid}:main", "need": ch[5:]}
    return ch or {"kind": "none"}


def _runtime_home_tilde():
    """The runtime's home as a manifest writes it (~/...), from the one helper (lib/alta_runtime.runtime_home)."""
    import alta_runtime
    return alta_runtime.runtime_home(tilde=True)


def _native_tools(agents_dir, tools):
    """An agent's Alta tools (alta-runtime §6) as the runtime's own names {allow, deny}: the engine installs the core
    agents on the default runtime, so its manifest's map translates them (lib/alta_runtime.native_lists). The manifest is
    the checkout's (next to agents/), else the engine's own repo's, else the copy the engine keeps (an Engine checkout
    copied alone)."""
    import alta_runtime
    here = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))   # engine/
    m = alta_runtime.default_tools(os.path.dirname(os.path.abspath(agents_dir)), os.path.dirname(here), here)
    return alta_runtime.native_lists({"allow": list(tools.get("allow") or []), "deny": list(tools.get("deny") or [])}, m)


def agent(agents_dir, aid):
    """A core agent as the engine renders it (render marks such as {{owner_slug}} left for the caller), or None."""
    c = team(agents_dir)
    a = next((x for x in (c or {}).get("agents") or [] if x.get("id") == aid), None)
    if a is None:
        return None
    eng = dict(a.get("engine") or {})
    perm = a.get("permissions") or {}
    tools = _native_tools(agents_dir, perm.get("tools") or {})
    ex = os.path.join(agents_dir, aid, "exec-approvals.json")
    if os.path.isfile(ex):
        with open(ex, encoding="utf-8") as f:
            tools["exec"] = json.load(f)
    d = {"id": aid, "display_name": _en(a.get("name")), "emoji": a.get("emoji"), "owner": "{{owner_slug}}",
         "domain": a.get("domain"), "manifest_module": f"agent-{aid}", "workspace": f"{_runtime_home_tilde()}/workspace-{aid}",
         "template": "alta-system/engine@{{template_ref}}",
         "model": {**_decision(aid, a.get("model")), "primary": "{{model_primary}}", "fallbacks": list(a.get("fallbacks") or [])},
         "channel": _channel(aid, a.get("channel")), "tools": tools}
    for k in ("wake",):
        if k in eng:
            d[k] = eng.pop(k)
    d["watch"] = a.get("watch") or {}
    d["link"] = {"files": [os.path.basename(f["from"][0]) if isinstance(f, dict) else f for f in a.get("files") or []]}
    d["instance"] = {"paths": list(a.get("instance") or [])}
    hooks = eng.pop("hooks", None)
    d.update(eng)
    if hooks:
        d["hooks"] = {k: _hook(h) for k, h in hooks.items()}
    # the chart's own declaration (automations[] and the agent's wake keys), next to the engine block's wake list
    d["automations"] = agent_automations(agents_dir, aid)
    d["platforms"] = platforms(c, {})
    for o in d["platforms"]["os"]:
        d["platforms"].setdefault(o, {})["instructions"] = AGENT_INSTALL
    return d


def manifests(root):
    """Every module, package and core agent of an Alta OS repo, as the engine reads it (an agent chart of modules/, which
    the server installs per space, is left out): a list of dicts {kind ("module" or "agent"), id, path (the folder, relative to root), chart (its chart.json, relative), data (module() or agent()),
    folder, error (None, or why the chart could not be read)}."""
    out = []
    mods = os.path.join(root, "modules")
    for name in sorted(os.listdir(mods)) if os.path.isdir(mods) else []:
        d = os.path.join(mods, name)
        if name.startswith(".") or not os.path.isfile(os.path.join(d, CHART)):
            continue
        try:
            kind = load(d).get("kind")
        except ChartError:
            kind = "module"   # a broken chart is reported below, never skipped
        if kind not in ("module", "package"):
            continue          # an agent chart of this folder is installed by the server per space, not by the engine
        row = {"kind": "module", "id": None, "path": os.path.join("modules", name),
               "chart": os.path.join("modules", name, CHART), "folder": d, "data": None, "error": None}
        try:
            row["data"] = module(d)
            row["id"] = row["data"]["id"]
        except (ChartError, KeyError, TypeError, AttributeError) as e:
            row["error"] = "chart.json cannot be read: %s" % e
        out.append(row)
    ag = os.path.join(root, "agents")
    try:
        ids = core_agents(ag)
    except ChartError as e:
        out.append({"kind": "agent", "id": None, "path": "agents", "chart": os.path.join("agents", CHART), "folder": ag,
                    "data": None, "error": "chart.json cannot be read: %s" % e})
        ids = []
    for aid in ids:
        out.append({"kind": "agent", "id": aid, "path": os.path.join("agents", aid), "chart": os.path.join("agents", CHART),
                    "folder": os.path.join(ag, aid), "data": agent(ag, aid), "error": None})
    return out


def render(o, vals, rx=None, key=None):
    """Each string of a parsed agent with its {{name}} marks replaced (rx: the values used inside an argPattern)."""
    if isinstance(o, dict):
        return {k: render(v, vals, rx, k) for k, v in o.items()}
    if isinstance(o, list):
        return [render(v, vals, rx, key) for v in o]
    if isinstance(o, str):
        use = rx if (rx is not None and key == "argPattern") else vals
        for k, v in use.items():
            if v is not None:
                o = o.replace("{{" + k + "}}", str(v))
        return o
    return o
