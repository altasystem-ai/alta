#!/usr/bin/env python3
"""What the machine's steps read before they write (lib/alta_machine.py): a reading that fails is never taken for an
empty or a whole one.

1. shell(): the pipeline `download | sh` fails when the download fails, though the shell after it ends well.
2. all_jobs(): every page of the automations, or None when one page cannot be read; an empty page that says there is
   more ends the reading.
3. automations_on(): with a page missing, no automation is turned on and the install marker is not written.
4. gbrain_into_gateway(): a .env that is there and cannot be read is never written over.
5. h3_packages() and h4_apps(): the apps are downloaded beside the formulas, and waited for before one is installed.
Temp HOME only, no network, no program of the machine is run.
Usage: python3 engine/tests/test_machine_reads.py
"""
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile

TMP = os.path.realpath(tempfile.mkdtemp(prefix="alta-machine-reads-"))
os.environ["HOME"] = TMP
for k in [k for k in os.environ if k.startswith("ALTA_")]:
    del os.environ[k]
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.realpath(__file__))), "lib"))
import alta_machine as M  # noqa: E402

passed, failed = [], []


def t(name, cond, detail=""):
    (passed if cond else failed).append(name)
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "\n  " + str(detail)[-800:]))


def out():
    return M.Out("install", stream=io.StringIO())


# 1 · a download that fails
with open(os.devnull, "w") as null:
    t("shell: a failed download fails the pipeline", M.shell("false | bash", null) != 0)
    t("shell: a pipeline that works is 0", M.shell("echo true | bash", null) == 0)

# 2 · the pages of the automations
calls = []


def pages(*answers):
    left = list(answers)
    calls.clear()

    def oc(argv, **_):
        calls.append(argv)
        a = left.pop(0) if left else None
        return (1, "", "") if a is None else (0, json.dumps(a), "")
    return oc


first = {"jobs": [{"id": "a", "enabled": False}], "hasMore": True, "nextOffset": 1}
M.oc = pages(first, {"jobs": [{"id": "b", "enabled": False}]})
t("all_jobs: every page", [j["id"] for j in M.all_jobs() or []] == ["a", "b"])
M.oc = pages(first)
t("all_jobs: a page that cannot be read gives None, never a part of the list", M.all_jobs() is None)
M.oc = pages({"jobs": []})
t("all_jobs: no automation is an empty list", M.all_jobs() == [])
M.oc = pages(first, *[{"jobs": [], "hasMore": True}] * 5)
t("all_jobs: an empty page that says there is more ends the reading", M.all_jobs() is None and len(calls) == 2, calls)

# 3 · the install marker
M.which = lambda name: "/bin/" + name
M.oc = pages(first)
o = out()
M.automations_on(M.Machine("apply", o, non_interactive=True))
t("automations_on: a page missing turns nothing on and writes no marker",
  not os.path.exists(M.INSTALL_MARKER) and not any("enable" in c for c in calls) and o.warnings, (calls, o.warnings))

# 4 · the runtime's .env
envf = M.RT.runtime_path(".env")
os.makedirs(os.path.dirname(envf), exist_ok=True)
with open(envf, "wb") as f:
    f.write(b"OTHER_KEY=\xff\xfe\n")   # there, and not readable as text
M.P.service_status = lambda label: True
M.oc = pages()
M.run = lambda *a, **k: (0, "gbrain_" + "x" * 24 + "\n", "")
o = out()
M.gbrain_into_gateway(M.Machine("apply", o, non_interactive=True))
t("gbrain_into_gateway: a .env that cannot be read is left as it is",
  open(envf, "rb").read() == b"OTHER_KEY=\xff\xfe\n" and any("could not read" in w for w in o.warnings), o.warnings)

shutil.rmtree(TMP, ignore_errors=True)
# 5 · the apps are downloaded while the formulas are installed, and waited for before the first one is installed
os.makedirs(TMP, exist_ok=True)
brew, calls = os.path.join(TMP, "brew"), os.path.join(TMP, "brew.calls")
with open(brew, "w") as f:
    f.write(f"""#!/bin/sh
case "$1" in
  list) [ -f "{TMP}/there.$3" ]; exit ;;
  fetch) echo "fetch starts" >> "{calls}"; sleep 1; echo "fetch ends $*" >> "{calls}"; exit "${{FETCH_RC:-0}}" ;;
  install) for x; do :; done; touch "{TMP}/there.$x"; echo "install $x" >> "{calls}"; exit 0 ;;
esac
exit 1
""")
os.chmod(brew, 0o755)
os.environ["ALTA_BOOTSTRAP_BREW"] = brew
M.P.DESKTOP_APPS, M.FORMULAE, M.P.EXTRA_FORMULAE = True, ("jq",), ()
M.P.pkg_installed = lambda n, cask=False: subprocess.run([brew, "list", "--cask" if cask else "--formula", n]).returncode == 0
M.P.pkg_install = lambda n, cask=False, timeout=None, quiet=True: (subprocess.run([brew, "install", n]).returncode == 0, 0)
M.chosen_apps = lambda: ["obsidian"]
for rc in ("0", "1"):
    os.environ["FETCH_RC"] = rc
    for x in ("jq", "obsidian"):
        if os.path.exists(os.path.join(TMP, "there." + x)):
            os.remove(os.path.join(TMP, "there." + x))
    open(calls, "w").close()
    m = M.Machine("apply", out(), non_interactive=True)
    M.h3_packages(m)
    M.h4_apps(m)
    lines = open(calls).read().splitlines()
    t(f"the apps' download goes on beside the formulas and ends before the first app is installed (download exit {rc})",
      sorted(lines[:2]) == ["fetch starts", "install jq"] and lines[2:] == ["fetch ends fetch --cask --quiet obsidian", "install obsidian"], lines)
m = M.Machine("apply", out(), non_interactive=True)
open(calls, "w").close()
M.h3_packages(m)
M.h4_apps(m)
t("everything there: nothing downloaded", open(calls).read() == "")
shutil.rmtree(TMP, ignore_errors=True)

print(f"machine reads: {len(passed)} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
