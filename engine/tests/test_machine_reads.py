#!/usr/bin/env python3
"""What the machine's steps read before they write (lib/alta_machine.py): a reading that fails is never taken for an
empty or a whole one.

1. shell(): the pipeline `download | sh` fails when the download fails, though the shell after it ends well.
2. all_jobs(): every page of the automations, or None when one page cannot be read; an empty page that says there is
   more ends the reading.
3. automations_on(): with a page missing, no automation is turned on and the install marker is not written.
   local_speed(): with a slow AI kept, the engine's own automations are paused, and on again with another AI.
4. gbrain_into_gateway(): a .env that is there and cannot be read is never written over.
5. h3_packages() and h4_apps(): the apps are downloaded beside the formulas, and waited for before one is installed.
6. r1_bun_gbrain(): a download cut for a moment is tried again; one that lasts is a FAIL that ends the part, never a
   warning; a formula that does not install is a FAIL too, and the others go on.
7. memory_answers(): a server that does not answer, or that answers it cannot open the brain, is a FAIL.
Temp HOME only, no network, no program of the machine is run.
Usage: python3 engine/tests/test_machine_reads.py
"""
import http.server
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading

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

# 3b · an AI of this computer too slow to work on its own and to answer (lib/alta_own_work.py)
J = [{"id": "n", "declarationKey": "alta:agent-guardian:night-plan", "name": "Guardian", "enabled": True},
     {"id": "d", "declarationKey": "alta:task-board:dispatcher", "name": "Tasks", "enabled": True},
     {"id": "o", "declarationKey": "alta:improve:daily", "name": "Off by its owner", "enabled": False},
     {"id": "b", "declarationKey": "morning-brief", "name": "Brief", "enabled": True}]


def board(argv, **_):
    if argv[1] == "list":
        return 0, json.dumps({"jobs": J}), ""
    next(j for j in J if j["id"] == argv[2])["enabled"] = argv[1] == "enable"
    return 0, "", ""


on = lambda: [j["id"] for j in J if j["enabled"]]
M.oc, M.oc_default_model, M.OL.speed = board, lambda: "ollama/qwen3:8b", lambda _: (8, 3)
m = M.Machine("apply", out(), non_interactive=True)
M.local_speed(m)
t("slow AI, not chosen yet: a need, nothing paused", on() == ["n", "d", "b"] and M.OW.paused() is None, on())
os.environ["ALTA_LOCAL_SLOW"] = "keep"
M.local_speed(m)
t("slow AI, kept: the engine's own work is paused, never the owner's tasks nor a chart's automation",
  on() == ["d", "b"] and M.OW.paused() == ["alta:agent-guardian:night-plan"], (on(), M.OW.paused()))
J[0]["enabled"] = True
M.local_speed(m)
t("slow AI, kept: one the owner turned on again stays on", on() == ["n", "d", "b"], on())
J[0]["enabled"] = False
J.append({"id": "w", "declarationKey": "alta:improve:weekly", "name": "New", "enabled": False})
o = out()
M.automations_on(M.Machine("apply", o, non_interactive=True))
t("slow AI, kept: the install's last step leaves the own work paused, and says it",
  "w" not in on() and "alta:improve:weekly" in M.OW.paused() and "stay paused" in o.stream.getvalue(), (on(), o.stream.getvalue()))
J.append({"id": "x", "declarationKey": "alta:improve:monthly", "name": "Off by its owner", "enabled": False})
M.own_work_back(m)
t("another AI: what was paused is on again, not what the owner turned off",
  {"n", "w"} <= set(on()) and "x" not in on() and M.OW.paused() is None, on())
del os.environ["ALTA_LOCAL_SLOW"]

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
  open(envf, "rb").read() == b"OTHER_KEY=\xff\xfe\n" and "could not read" in o.stream.getvalue(), o.stream.getvalue())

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

# 6 · an install that downloads: tried again, then a FAIL
os.makedirs(TMP, exist_ok=True)
os.environ["ALTA_RETRY_PAUSES"] = "0,0"
bun, tries = os.path.join(TMP, ".bun", "bin", "bun"), os.path.join(TMP, "bun.tries")


def bun_there(add_fails):
    os.makedirs(os.path.dirname(bun), exist_ok=True)
    with open(bun, "w") as f:
        f.write(f"""#!/bin/sh
[ "$1" = add ] || {{ echo 1.0; exit 0; }}
echo x >> "{tries}"
[ "$(wc -l < "{tries}")" -gt {add_fails} ] || exit 1
printf '#!/bin/sh\\n' > "{os.path.dirname(bun)}/gbrain"; chmod +x "{os.path.dirname(bun)}/gbrain"
""")
    os.chmod(bun, 0o755)


def r1(cut, add_fails=0):
    """R1 with bun's site cut `cut` times, then gbrain's `add_fails` times: (result, what it said, tries of bun's script)."""
    shutil.rmtree(os.path.join(TMP, ".bun"), ignore_errors=True)
    if os.path.exists(tries):
        os.remove(tries)
    asked = []

    def shell(script, stream, **_):
        asked.append(script)
        if len(asked) <= cut:
            return 35
        bun_there(add_fails)
        return 0
    M.shell = shell
    with open(os.path.join(TMP, "r1.out"), "w+") as f:   # a program writes to it: a file, not a string
        got = M.r1_bun_gbrain(M.Machine("apply", M.Out("install", stream=f), non_interactive=True))
        f.seek(0)
        return got, f.read(), len(asked)


path = os.environ["PATH"]
M.which = lambda name: next((p for p in [os.path.join(TMP, ".bun", "bin", name)] if os.access(p, os.X_OK)), None)
got, said, n = r1(1)
t("R1: a download cut once is tried again, and the memory's program is installed",
  got != "fail" and n == 2 and "gbrain installed" in said and "FAIL" not in said, said)
got, said, n = r1(9)
t("R1: the network stays cut: a FAIL, gbrain not tried", got == "fail" and n == 3 and "FAIL" in said and not os.path.exists(tries), said)
got, said, _ = r1(0, 1)
t("R1: gbrain's own download cut once is tried again", got != "fail" and "gbrain installed" in said, said)
got, said, _ = r1(0, 9)
t("R1: gbrain does not install: a FAIL", got == "fail" and "FAIL" in said and "gbrain installed" not in said, said)
os.environ["PATH"] = path

there, asked = set(), []
M.P.DESKTOP_APPS, M.FORMULAE = False, ("jq", "restic")
M.P.pkg_installed = lambda n, cask=False: n in there
M.P.pkg_install = lambda n, **_: (asked.append(n), n == "restic" and there.add(n), (n == "restic", 0 if n == "restic" else 1))[-1]
o = out()
M.h3_packages(M.Machine("apply", o, non_interactive=True))
t("H3: a formula that does not install is tried again, then a FAIL, and the next one is installed",
  asked == ["jq"] * 3 + ["restic"] and "FAIL" in o.stream.getvalue() and "restic (installed)" in o.stream.getvalue(), (asked, o.stream.getvalue()))

# 7 · the memory's server
os.environ["ALTA_GBRAIN_WAIT"] = "0.01"
answer = [None]


class Health(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        self.send_response(answer[0] if self.path == "/health" else 404)
        self.end_headers()


srv = http.server.HTTPServer(("127.0.0.1", 0), Health)
threading.Thread(target=srv.serve_forever, daemon=True).start()
for code, url in ((None, "http://127.0.0.1:9"), (503, f"http://127.0.0.1:{srv.server_address[1]}")):
    answer[0], os.environ["ALTA_GBRAIN_URL"] = code, url
    o = out()
    t(f"G1: a memory's server that {'answers 503: it cannot open the brain' if code else 'does not answer'} is a FAIL",
      M.g1_memory_gateway(M.Machine("apply", o, non_interactive=True)) == "fail" and "FAIL" in o.stream.getvalue(), o.stream.getvalue())
answer[0] = 200
t("G1: a memory's server whose /health is 200 answers", M.memory_answers(M.Machine("apply", out(), non_interactive=True)))
srv.shutdown()
shutil.rmtree(TMP, ignore_errors=True)

print(f"machine reads: {len(passed)} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
