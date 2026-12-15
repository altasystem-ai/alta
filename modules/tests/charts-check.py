#!/usr/bin/env python3
"""tests/charts-check.py [MODULES]: read-only check of the module and package charts (<id>/chart.json, alta.chart/0.1)
against their folders. `alta lint --repo` checks each chart against the standard; this checks what the engine relies on
when it installs them (engine/lib/alta_chart.py):

FAIL: a chart that is not JSON or not alta.chart/0.1, an id that is not its folder name, a version that is not semver,
a kind other than module or package (or agent or team: the chart of a space, installed by the owner's server, never by
alta-bootstrap), a project chart (space.scope "project", RFC 0029: installed into one project's folder by the owner's
server) that ships an install script or a kind other than module, a required chart (requires.charts) that does not exist (alta-os is the engine's own
chart, engine/chart.json), a package a module uses (package.module.packages) that has no package chart, a ready module
that requires a draft one, a dependency cycle, an install/check script missing, not executable or outside its folder,
a folder at the root with module files but no chart. Exit 0 = no FAIL. Python 3.9+, standard library only.
"""
import json
import os
import re
import sys

ID_RE = re.compile(r"^[a-z][a-z0-9-]{0,31}$")
SEMVER = re.compile(r"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?$")
RESERVED = {"tests", "docs"}
fails = 0


def fail(msg):
    global fails
    fails += 1
    print(f"FAIL {msg}")


def load(folder):
    p = os.path.join(folder, "chart.json")
    try:
        with open(p, encoding="utf-8") as f:
            c = json.load(f)
    except (OSError, ValueError) as e:
        fail(f"{os.path.basename(folder)}/chart.json: {e}")
        return None
    if not isinstance(c, dict) or c.get("schema") != "alta.chart/0.1":
        fail(f"{os.path.basename(folder)}/chart.json: not an alta.chart/0.1 chart")
        return None
    return c


def main(repo):
    charts = {}
    for name in sorted(os.listdir(repo)):
        d = os.path.join(repo, name)
        if name.startswith(".") or name in RESERVED or not os.path.isdir(d):
            continue
        if not os.path.isfile(os.path.join(d, "chart.json")):
            if os.path.isdir(os.path.join(d, "scripts")):
                fail(f"folder {name}/ has scripts but no chart.json")
            continue
        c = load(d)
        if c is None:
            continue
        if c.get("id") != name or not ID_RE.match(str(c.get("id"))):
            fail(f"{name}/chart.json: id {c.get('id')!r} must be the folder name")
        if not SEMVER.match(str(c.get("version", ""))):
            fail(f"{name}: version {c.get('version')!r} is not semver")
        if c.get("kind") not in ("module", "package", "agent", "team"):
            fail(f"{name}: kind {c.get('kind')!r} (a modules folder holds modules, packages, and the agent and team charts of a space)")
        if (c.get("space") or {}).get("scope") == "project":
            if c.get("kind") != "module":
                fail(f"{name}: a project chart is a module (RFC 0029)")
            if (c.get("package") or {}).get("scripts"):
                fail(f"{name}: a project chart ships no install script: the server installs its kit (project.kit)")
        charts[name] = c
    known = set(charts) | {"alta-os", "core-agents"}
    mods = {k: c for k, c in charts.items() if c.get("kind") == "module"}
    for cid, c in charts.items():
        root = os.path.realpath(os.path.join(repo, cid))
        for r in (c.get("requires") or {}).get("charts") or []:
            if r.get("id") not in known:
                fail(f"{cid}: requires unknown chart {r.get('id')}")
            elif r.get("id") in mods and (c.get("status") or "ready") == "ready" and mods[r["id"]].get("status") == "draft":
                fail(f"{cid}: ready but requires draft module {r['id']}")
        pk = c.get("package") or {}
        for pid in ((pk.get("module") or {}).get("packages") or {}):
            if (charts.get(pid) or {}).get("kind") != "package":
                fail(f"{cid}: uses package {pid}, which has no package chart")
        for osname, s in (pk.get("scripts") or {}).items():
            if not isinstance(s, dict):
                continue
            for action in ("install", "check"):
                rel = s.get(action)
                target = os.path.realpath(os.path.join(root, rel)) if isinstance(rel, str) else ""
                if not target.startswith(root + os.sep) or not os.path.isfile(target) or not os.access(target, os.X_OK):
                    fail(f"{cid}: package.scripts.{osname}.{action} missing, not executable or outside {cid}/")
            if not isinstance(s.get("checkArgs", []), list):
                fail(f"{cid}: package.scripts.{osname}.checkArgs must be a list")
    state = {}

    def deps(n):
        return [r.get("id") for r in (charts[n].get("requires") or {}).get("charts") or [] if r.get("id") in charts]

    def visit(n, path):
        if state.get(n) == 1:
            fail(f"dependency cycle: {' -> '.join(path + [n])}")
            return
        if state.get(n) == 2:
            return
        state[n] = 1
        for d in deps(n):
            visit(d, path + [n])
        state[n] = 2

    for n in charts:
        visit(n, [])
    ready = sum(1 for c in mods.values() if (c.get("status") or "ready") == "ready")
    pkgs = sum(1 for c in charts.values() if c.get("kind") == "package")
    spaced = sum(1 for c in charts.values() if c.get("kind") in ("agent", "team"))
    projects = sum(1 for c in charts.values() if (c.get("space") or {}).get("scope") == "project")
    print(f"OK charts: {len(mods)} modules ({ready} ready, {projects} per project), {pkgs} packages, {spaced} charts of a space")


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    print(f"END fail={fails}")
    sys.exit(1 if fails else 0)
