#!/usr/bin/env python3
"""alta-bootstrap follows the runtime's home (alta-runtime §2.3, engine/lib/alta_runtime.py): with a runtime profile,
the main workspace, the agents' workspaces, the workshop skills and the Gateway log are in ~/.openclaw-<profile>, and
the openclaw it starts gets OPENCLAW_PROFILE; given ALTA_RUNTIME_HOME, that folder. Loads the script only (no step
runs). Temp HOME only."""
import json
import os
import subprocess
import sys
import tempfile

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
home = tempfile.mkdtemp(prefix="alta-boot-runtime-home.")
CODE = r"""
import importlib.machinery, importlib.util, json, os, sys
l = importlib.machinery.SourceFileLoader("boot", sys.argv[1])
s = importlib.util.spec_from_loader("boot", l); B = importlib.util.module_from_spec(s); l.exec_module(B)
B.RT.select_profile()
import plistlib
pl = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(sys.argv[1])))), "launchagents", "ai.altasystem.pulse.plist")
text, problems = B.render_plist(pl)
d = plistlib.loads(text.encode("utf-8"))
print(json.dumps({"main": B.main_workspace_dir(), "skills": B.WORKSHOP_SKILLS, "log": os.path.dirname(B.RT.runtime_path("logs", "x")),
                  "profile_env": os.environ.get("OPENCLAW_PROFILE"),
                  "plist_env": d.get("EnvironmentVariables") or {}, "plist_problems": problems, "plist_text": text}))
"""
fails = passes = 0


def t(name, ok, detail=""):
    global fails, passes
    passes += bool(ok)
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"\n    {detail}"))
    fails += not ok


def load(**kw):
    env = {"HOME": home, "PATH": "/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1", **kw}
    p = subprocess.run([sys.executable, "-I", "-c", CODE, os.path.join(E, "scripts", "install", "alta-bootstrap")],
                       env=env, capture_output=True, text=True, timeout=60)
    try:
        return json.loads(p.stdout.strip().splitlines()[-1]), p
    except (ValueError, IndexError):
        return None, p


j, p = load()
oc = os.path.join(home, ".openclaw")
base = None
if j:
    base = j.pop("plist_env"), j.pop("plist_problems"), j.pop("plist_text")
default_plist = base
t("default: OpenClaw's own home, no profile variable",
  j == {"main": os.path.join(oc, "workspace"), "skills": os.path.join(oc, "agents", "main", "agent", "workshop-skills"),
        "log": os.path.join(oc, "logs"), "profile_env": None}, (j, p.stderr[-400:]))
j, p = load(ALTA_RUNTIME_PROFILE="work")
w = os.path.join(home, ".openclaw-work")
prof_plist = (j.pop("plist_env"), j.pop("plist_problems"), j.pop("plist_text")) if j else None
t("ALTA_RUNTIME_PROFILE=work: ~/.openclaw-work everywhere, OPENCLAW_PROFILE=work for the openclaw it starts",
  j == {"main": os.path.join(w, "workspace"), "skills": os.path.join(w, "agents", "main", "agent", "workshop-skills"),
        "log": os.path.join(w, "logs"), "profile_env": "work"}, (j, p.stderr[-400:]))
t("LaunchAgent without a profile: the template's environment only, nothing about the runtime",
  default_plist and not any(k in default_plist[0] for k in ("ALTA_RUNTIME_PROFILE", "OPENCLAW_PROFILE")) and default_plist[1] == [],
  default_plist)
t("LaunchAgent with a profile: ALTA_RUNTIME_PROFILE and OPENCLAW_PROFILE added, the template's own variables kept, plutil-clean",
  prof_plist and prof_plist[0].get("ALTA_RUNTIME_PROFILE") == "work" and prof_plist[0].get("OPENCLAW_PROFILE") == "work"
  and all(prof_plist[0].get(k) == v for k, v in default_plist[0].items()) and prof_plist[1] == [], prof_plist and prof_plist[:2])
given = os.path.join(home, "elsewhere", "rt")
j, p = load(ALTA_RUNTIME_HOME=given)
t("ALTA_RUNTIME_HOME given by the server: that folder", j and j["main"] == os.path.join(given, "workspace"), (j, p.stderr[-400:]))
j, p = load(ALTA_RUNTIME_PROFILE="Work")
t("a malformed profile: refused before anything runs", j is None and p.returncode != 0 and "lowercase" in p.stderr, p.stderr[-400:])
t("nothing written in the temp HOME", not os.path.exists(oc) and not os.path.exists(w))

subprocess.run(["rm", "-rf", home])
print(f"bootstrap runtime home: {passes} passed, {fails} failed")
sys.exit(1 if fails else 0)
