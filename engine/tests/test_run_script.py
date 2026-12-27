#!/usr/bin/env python3
"""How alta-bootstrap runs a program and a module's install script (2026-12-22: on a slow network, the voice model was cut
at 600 s, its curl left alive, and the next try wrote beside it in the same file).

  - a program stopped at its limit is stopped with everything it started;
  - an install script that says something goes on as long as it takes; a silent one is stopped, with what it started;
  - its lines "downloading <what>: N%" are said as they come, and never hide its FAIL lines;
  - the voice model's download says its percentage. No network."""
import contextlib
import importlib.machinery
import importlib.util
import io
import os
import subprocess
import sys
import tempfile
import time

sys.dont_write_bytecode = True
ENGINE = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
_l = importlib.machinery.SourceFileLoader("bs", os.path.join(ENGINE, "scripts", "install", "alta-bootstrap"))
_s = importlib.util.spec_from_loader("bs", _l)
bs = importlib.util.module_from_spec(_s)
_l.exec_module(bs)
fails = 0


def t(name, ok, why=""):
    global fails
    fails += not ok
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f": {why}"))


def alive(pidfile):
    time.sleep(0.3)
    return subprocess.run(["ps", "-o", "stat=", "-p", open(pidfile).read().strip()], capture_output=True, text=True).stdout.strip()[:1] not in ("", "Z")


with tempfile.TemporaryDirectory() as T:
    def script(name, body):
        p = os.path.join(T, name)
        with open(p, "w") as f:
            f.write("#!/bin/sh\n" + body)
        os.chmod(p, 0o755)
        return p

    child = f'sleep 60 & echo $! > {T}/pid\nwait\n'
    # Long enough for the program to have started its own on a busy machine: it writes the pid this test reads.
    rc, _, err = bs.run([script("long", child)], timeout=6)
    t("a program past its limit is stopped with what it started", rc == 124 and "timed out" in err and not alive(f"{T}/pid"), (rc, err))

    rc, _, err = bs.run_script([script("mute", child)], silent=6)
    t("a silent install script is stopped with what it started", rc == 124 and "without a word" in err and not alive(f"{T}/pid"), (rc, err))

    said = io.StringIO()
    with contextlib.redirect_stdout(said):
        rc, out, _ = bs.run_script([script("slow", 'for i in 1 2 3 4 5 6; do echo "downloading the model: ${i}0%"; sleep 0.5; done; echo "downloaded the model: 90 MB in 3 s (30 MB/s)"; echo "OK ready"\n')], silent=1.5)
    t("a script that goes on is never cut, and its progress is said", rc == 0 and said.getvalue().count("downloading the model") == 6 and "(30 MB/s)" in said.getvalue() and out == "OK ready\n", (rc, out, said.getvalue()))

    rc, out, err = bs.run_script([script("bad", 'echo "downloading the model: 3%"; echo "FAIL no network"; echo noise >&2; exit 1\n')])
    t("a script that fails keeps its own reason", rc == 1 and bs.script_failure(out, err) == "FAIL no network", (rc, out, err))
    t("a script that is not there is told", bs.run_script([f"{T}/none"])[0] == 127)

    lib = os.path.join(os.path.dirname(ENGINE), "modules", "local-transcription", "lib.sh")
    grow = f'source {lib}; f={T}/part; : > $f; (for i in 1 2 3 4; do head -c 262144 /dev/urandom >> $f; sleep 0.4; done; exit 7) & lt_watch $! $f 1 "the voice model"; print "rc=$?"'
    out = subprocess.run(["zsh", "-c", grow], capture_output=True, text=True, env=dict(os.environ, ALTA_DOWNLOAD_POLL="0.1")).stdout
    pct = [int(l.split(": ")[1][:-1]) for l in out.splitlines() if l.startswith("downloading the voice model: ")]
    t("a download says how far it is, never 100 before its end, and gives its exit code", len(pct) >= 3 and pct == sorted(set(pct)) and pct[-1] == 99 and out.endswith("rc=7\n"), out)

print(f"run script: {fails} failed")
sys.exit(1 if fails else 0)
