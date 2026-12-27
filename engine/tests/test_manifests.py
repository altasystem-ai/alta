#!/usr/bin/env python3
"""The platforms table of every module and core agent, read from its chart (lib/alta_chart.py, lib/alta_platforms.py,
scripts/checks/alta-platforms-check).

1. The repo: every modules/*/chart.json and every core agent of agents/chart.json has a valid table; the checker exits 0.
2. The validator refuses: no [platforms]; empty or unknown os; a duplicate; a [platforms.<os>] table missing for a
   listed system, or given for an unlisted one; scripts outside the folder or missing; hosted "ok" with a keychain
   need; hosted "limited" without linux notes; unknown keys.
3. The checker refuses a repo copy whose module chart lost its support.platforms (exit 1, the path named).
4. supports(): the host must be listed (os, then arch).
5. Locality and online services pass through the reader. 6. The skills of a chart's plugins are read in their folders.
Temp dirs only, offline. Usage: python3 engine/tests/test_manifests.py [ROOT]
"""
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.realpath(__file__))
ENGINE = os.path.dirname(HERE)
ROOT = os.path.realpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(ENGINE)
sys.path.insert(0, os.path.join(ENGINE, "lib"))
import alta_platforms as AP  # noqa: E402
import alta_chart  # noqa: E402
import json  # noqa: E402

CHECK = os.path.join(ENGINE, "scripts", "checks", "alta-platforms-check")
passed, failed = [], []


def t(name, cond, detail=""):
    (passed if cond else failed).append(name)
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "\n  " + str(detail)[-1500:]))


# 1. the repo itself
r = subprocess.run([sys.executable, CHECK, ROOT], capture_output=True, text=True)
t("repo: every module chart and core agent has a valid platforms table (alta-platforms-check exit 0)",
  r.returncode == 0 and " 0 FAIL" in r.stdout, r.stdout + r.stderr)
# The module and package charts of modules/: an agent chart there is installed per space by the server, not by the engine.
MODS = sorted(alta_chart.charts(os.path.join(ROOT, "modules")))
n_mod = len(MODS)
n_ag = len(alta_chart.core_agents(os.path.join(ROOT, "agents")))
t("repo: the checker saw every module and agent", f"== {n_mod + n_ag} manifests" in r.stdout and n_mod >= 12 and n_ag == 4,
  r.stdout[-300:])
for d in MODS:
    data = alta_chart.module(os.path.join(ROOT, "modules", d))
    t(f"modules/{d}: honest default, macOS listed, no system claimed without its own table",
      "macos" in data["platforms"]["os"] and all(isinstance(data["platforms"].get(o), dict) for o in data["platforms"]["os"]))

# 2. the validator
GOOD = {"platforms": {"os": ["macos"], "macos": {"instructions": "x"}}}


def bad(name, platforms, want):
    errs = AP.validate({"platforms": platforms} if platforms is not None else {})
    t("refused: " + name, errs and any(want in e for e in errs), errs)


t("valid: a minimal table (os + instructions)", AP.validate(GOOD) == [], AP.validate(GOOD))
bad("no [platforms]", None, "no [platforms] table")
bad("empty os", {"os": []}, "non-empty list")
bad("unknown os", {"os": ["beos"], "beos": {}}, "unknown system")
bad("duplicate os", {"os": ["macos", "macos"], "macos": {"instructions": "x"}}, "twice")
bad("table missing for a listed system", {"os": ["macos", "linux"], "macos": {"instructions": "x"}}, "[platforms.linux] missing")
bad("table for an unlisted system", {"os": ["macos"], "macos": {"instructions": "x"}, "linux": {"instructions": "y"}},
    "not in [platforms] os")
bad("neither scripts nor instructions", {"os": ["macos"], "macos": {"notes": "n"}}, "needs install + check")
bad("script outside the folder", {"os": ["macos"], "macos": {"install": "../x.sh", "check": "c.sh"}}, "inside the folder")
bad("unknown arch", {"os": ["macos"], "arch": ["ppc"], "macos": {"instructions": "x"}}, "arch")
bad("hosted ok with a keychain need", {"os": ["macos", "linux"], "hosted": "ok", "needs": ["keychain"],
                                        "macos": {"instructions": "x"}, "linux": {"instructions": "y"}}, "impossible")
bad("hosted limited without linux notes", {"os": ["macos", "linux"], "hosted": "limited",
                                            "macos": {"instructions": "x"}, "linux": {"instructions": "y"}}, "notes")
bad("hosted ok without linux", {"os": ["macos"], "hosted": "ok", "macos": {"instructions": "x"}}, "needs linux")
bad("unknown key in a system table", {"os": ["macos"], "macos": {"instructions": "x", "run": "y"}}, "unknown key")
bad("unknown need", {"os": ["macos"], "needs": ["magic"], "macos": {"instructions": "x"}}, "needs")
with tempfile.TemporaryDirectory() as d:
    errs = AP.validate({"platforms": {"os": ["macos"], "macos": {"install": "scripts/install.sh", "check": "scripts/check.sh"}}}, d)
    t("refused: scripts named but absent from the folder", any("no executable file" in e for e in errs), errs)

# 3. the checker on a copy whose module lost [platforms]
with tempfile.TemporaryDirectory() as d:
    for sub in ("modules", "agents"):
        shutil.copytree(os.path.join(ROOT, sub), os.path.join(d, sub), ignore=shutil.ignore_patterns("tests", "__pycache__"))
    p = os.path.join(d, "modules", "rhythms", "chart.json")
    c = json.load(open(p, encoding="utf-8"))
    c["platforms"] = []
    c["extensions"]["ai.altasystem.engine"].pop("support", None)
    json.dump(c, open(p, "w", encoding="utf-8"))
    r = subprocess.run([sys.executable, CHECK, d], capture_output=True, text=True)
    t("checker: a module chart without support.platforms is a FAIL (exit 1, path named)",
      r.returncode == 1 and "FAIL modules/rhythms: " in r.stdout and "non-empty" in r.stdout, r.stdout[-600:])

# 4. supports()
two = {"platforms": {"os": ["macos"], "arch": ["arm64"], "macos": {"instructions": "x"}}}
t("supports: macOS arm64 host", AP.supports(two, {"os": "macos", "arch": "arm64"}) == (True, ""))
ok, why = AP.supports(two, {"os": "linux", "arch": "x64"})
t("supports: a Linux host is refused with the reason", not ok and "only on macos" in why, why)
ok, why = AP.supports(two, {"os": "macos", "arch": "x64"})
t("supports: an Intel Mac is refused when arch says arm64", not ok and "arm64" in why, why)
ok, why = AP.supports({}, {"os": "macos", "arch": "arm64"})
t("supports: no [platforms] is never supported", not ok and "no [platforms]" in why, why)

# 5. locality and online services pass through the reader, unchanged, and are never required
with tempfile.TemporaryDirectory() as d:
    shutil.copytree(os.path.join(ROOT, "modules", "rhythms"), os.path.join(d, "rhythms"), ignore=shutil.ignore_patterns("tests", "__pycache__"))
    p = os.path.join(d, "rhythms", "chart.json")
    c = json.load(open(p, encoding="utf-8"))
    ext = {"services": [{"id": "weather", "name": "Weather", "purpose": {"en": "x", "fr": "x"}, "hosts": ["api.example.com"],
                         "phase": ["run"], "required": False, "data": ["location"]}]}
    own = c["extensions"]["ai.altasystem.engine"]
    own["locality"], own["external"] = "local-first", ext
    json.dump(c, open(p, "w", encoding="utf-8"))
    data = alta_chart.module(os.path.join(d, "rhythms"))
    t("reader: locality and external are passed through as written", data.get("locality") == "local-first" and data.get("external") == ext, data)
    own.pop("locality"), own.pop("external")
    json.dump(c, open(p, "w", encoding="utf-8"))
    data = alta_chart.module(os.path.join(d, "rhythms"))
    t("reader: a chart without them reads as before (no key added)", "locality" not in data and "external" not in data, data)
    t("reader: the platforms validator accepts a module with locality", AP.validate(dict(data, locality="local")) == [], AP.validate(dict(data, locality="local")))

# 6. the skills of a chart's plugins (alta-chart §10b)
with tempfile.TemporaryDirectory() as d:
    for s in ("tea", "walks", "empty"):
        os.makedirs(os.path.join(d, "plugins", "days", "skills", s))
        if s != "empty":
            open(os.path.join(d, "plugins", "days", "skills", s, "SKILL.md"), "w").close()
    open(os.path.join(d, "plugins", "days", "plugin.json"), "w").write("{}")
    c = {"schema": "alta.chart/0.2", "name": "x", "version": "0.1.0", "description": "x", "extensions": {"ai.altasystem.engine": {"kind": "module"}},
         "plugins": {"days": {"names": {"skills": {"walks": "long-walks"}}}, "servers-only": {}}}
    json.dump(c, open(os.path.join(d, "chart.json"), "w", encoding="utf-8"))
    got = alta_chart.module(d)["install"].get("skills")
    t("reader: the skills of its plugins, under the names the chart gives them", got == ["tea", "long-walks"], got)
got = alta_chart.module(os.path.join(ROOT, "modules", "rhythms"))["install"].get("skills")
t("reader: the seven skills of the module rhythms", got and len(got) == 7 and "rhythm-planning" in got, got)

print(f"manifests: {len(passed)} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
