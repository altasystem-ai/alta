#!/usr/bin/env python3
"""An installed service takes the settings of the version (alta-bootstrap S2): a file that is not its template's is said
in the plan, archived, replaced, and the service loaded again; one with the same settings is not touched, one that is
missing is not installed here. Nothing is stopped while a round or an automation runs. Temp HOME, a service manager in
memory: no launchctl, no OpenClaw."""
import glob
import importlib.machinery
import importlib.util
import io
import os
import plistlib
import sys
import tempfile
from contextlib import redirect_stdout

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
HOME = tempfile.mkdtemp(prefix="alta-service-files.")
os.environ.update(HOME=HOME, ALTA_SERVICE_QUIET_WAIT="0.2")
sys.dont_write_bytecode = True
_l = importlib.machinery.SourceFileLoader("boot", os.path.join(E, "scripts", "install", "alta-bootstrap"))
_s = importlib.util.spec_from_loader("boot", _l)
B = importlib.util.module_from_spec(_s)
_l.exec_module(B)
fails = 0


def t(name, ok, detail=""):
    global fails
    print(("PASS " if ok else "FAIL ") + name)
    if not ok and detail:
        print(detail)
    fails += not ok


loaded, calls, broken, rounds, jobs = set(), [], set(), set(), []


def label_of(path):
    with open(path, "rb") as f:
        return plistlib.load(f)["Label"]


def bootstrap(path):
    label = label_of(path)
    calls.append(("load", label))
    if label in broken and "<string>Background</string>" not in open(path).read():
        return 5, "", "Input/output error"
    loaded.add(label)
    return 0, "", ""


def unload(label):
    calls.append(("stop", label))
    loaded.discard(label)
    return True


real_round = B.P.service_round            # tried as it is; the rest below runs on the service manager in memory
B.P.service_status = lambda label: label in loaded
B.P.service_bootstrap = bootstrap
B.P.service_unload = unload
B.P.service_round = lambda label: label in rounds
B.oc_bin = lambda: sys.executable          # an OpenClaw is there
B.list_jobs = lambda: (jobs, None)

LA = B.LA_DIR
GUARD, PULSE, MCP = "ai.altasystem.guard", "ai.altasystem.pulse", "ai.altasystem.gbrain-mcp"


def path(label):
    return os.path.join(LA, label + ".plist")


def template(label):
    return B.render_plist(os.path.join(E, "launchagents", label + ".plist"))[0]


def install(label, old=True):
    os.makedirs(LA, exist_ok=True)
    text = template(label)
    if old:
        text = text.replace("<string>Standard</string>", "<string>Background</string>")
    open(path(label), "w").write(text)
    loaded.add(label)
    return text


def s2(mode):
    calls.clear()
    out = io.StringIO()
    with redirect_stdout(out):
        r = B.s2_launchagents({"mode": mode}, {})
    return r, out.getvalue()


def archived(label):
    return glob.glob(os.path.join(HOME, ".local", "share", "archive", "*", "services", label + ".*.plist"))


r, out = s2("apply")
t("nothing installed: nothing written, nothing loaded", r == "ok" and not calls and not os.path.exists(LA), out)

old = install(GUARD)
install(PULSE, old=False)
open(path(PULSE), "a").write("<!-- another comment -->\n")
r, out = s2("plan")
t("plan: says which file is replaced, touches nothing",
  r == "diff" and "DIFF" in out and GUARD in out and PULSE not in out and not calls and open(path(GUARD)).read() == old, out)
r, out = s2("apply")
t("apply: the old file archived (0600), the new one written, the service stopped then loaded; the same settings: not touched",
  r == "ok" and calls == [("stop", GUARD), ("load", GUARD)] and open(path(GUARD)).read() == template(GUARD)
  and [open(p).read() for p in archived(GUARD)] == [old] and os.stat(archived(GUARD)[0]).st_mode & 0o777 == 0o600
  and not archived(PULSE), out + str(calls))
r, out = s2("apply")
t("apply again: nothing stopped, nothing loaded", r == "ok" and not calls and "DIFF" not in out, out)

old = install(MCP)
jobs.append({"id": "1", "name": "Architect · triage", "state": {"runningAtMs": 1}})
r, out = s2("apply")
t("an automation runs: the service is not stopped, its file stays, and the reason is said",
  r == "ok" and not calls and open(path(MCP)).read() == old and "WARN" in out and "Architect · triage" in out, out)
jobs.clear()
rounds.add(MCP)
r, out = s2("apply")
t("the service is in the middle of a round: the same", r == "ok" and not calls and open(path(MCP)).read() == old and "WARN" in out, out)
rounds.clear()
B.list_jobs = lambda: (None, "gateway timeout")
r, out = s2("apply")
t("the automations cannot be read: the same", r == "ok" and not calls and "cannot tell" in out, out)
B.list_jobs = lambda: (jobs, None)

broken.add(MCP)
r, out = s2("apply")
t("the new file does not load: FAIL, the old one is back and runs",
  r == "fail" and "FAIL" in out and open(path(MCP)).read() == old and MCP in loaded, out)
broken.clear()
loaded.discard(MCP)
r, out = s2("apply")
t("a service the owner stopped: its file replaced, not loaded",
  r == "ok" and not calls and open(path(MCP)).read() == template(MCP) and MCP not in loaded, out)

old = install(GUARD).replace("<key>Label</key>", "<key>EnvironmentVariables</key><dict><key>MINE</key><string>x</string></dict><key>Label</key>")
open(path(GUARD), "w").write(old)
r, out = s2("apply")
with open(path(GUARD), "rb") as f:
    new = plistlib.load(f)
t("an environment variable the owner added is kept, the rest is the template's",
  r == "ok" and new.pop("EnvironmentVariables") == {"MINE": "x"} and new == plistlib.loads(template(GUARD).encode()), out)
r, out = s2("apply")
t("and the next run touches nothing", r == "ok" and not calls, out)

old = install(GUARD)
os.rename(path(GUARD), path(GUARD) + ".mine")
os.symlink(path(GUARD) + ".mine", path(GUARD))
r, out = s2("apply")
t("a link is kept", r == "ok" and not calls and os.path.islink(path(GUARD)) and open(path(GUARD)).read() == old and "WARN" in out, out)

B.P.user_services_dir = lambda: LA
B.P._service_working = lambda label: True
install(PULSE)
install(MCP)
t("a round is looked at for a service that starts at set times, not for one that always runs or is not there",
  real_round(PULSE) and not real_round(MCP) and not real_round("ai.altasystem.nothing"))

print(f"test_service_files: {fails} failed")
sys.exit(1 if fails else 0)
