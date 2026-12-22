#!/usr/bin/env python3
"""Every tracked script may be started by the macOS system Python (/usr/bin/python3, Python 3.9): by its first line, or
by `env python3` on a new Mac, where Homebrew's python@3.13 brings python3.13 and no python3. So none imports a 3.11+
module at top level without a version guard, not even in a try (a fresh install stopped at alta-step, 2026-12-22). intake-act did (tomllib) and every "Daemon · intake" run failed with
ModuleNotFoundError on a fresh install (2026-12-04): the syntax check compiles with the checker's own Python, so it never
saw it. Usage: python3 tests/test_python_floor.py [ENGINE]"""
import os
import re
import shutil
import subprocess
import sys

ENGINE = os.path.realpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
NEW_MODULES = ("tomllib",)   # stdlib modules that Python 3.9 does not have
SYSTEM_PY = re.compile(r"^#!\s*(?:/usr/bin/env\s+(?:-S\s+)?)?(?:/usr/bin/)?python3(?:\s|$)")
TOP_IMPORT = re.compile(r"^(?:import\s+[^#\n]*\b(%s)\b|from\s+(%s)\s+import)" % ("|".join(NEW_MODULES), "|".join(NEW_MODULES)), re.M)
TRY_IMPORT = re.compile(r"^try:\n\s+(?:import\s+[^#\n]*\b(%s)\b|from\s+(%s)\s+import)" % ("|".join(NEW_MODULES), "|".join(NEW_MODULES)), re.M)
# a program given to python3 on a shell script's command line: it has no guard of its own
INLINE = re.compile(r"python3 [^\n]*-c ['\"](?:import|from) [^\n]*\b(%s)\b()" % "|".join(NEW_MODULES))
# a version test, or lib/alta_python.require() (re-runs the script under a Python 3.11+)
GUARD = re.compile(r"sys\.version_info\s*<\s*\(3,\s*1[1-9]\)|\balta_python\.require\(")

files = subprocess.run(["git", "-C", ENGINE, "ls-files"], capture_output=True, text=True, check=True).stdout.split()
bad = []
for rel in files:
    path = os.path.join(ENGINE, rel)
    try:
        with open(path, encoding="utf-8") as f:
            text = f.read()
    except (OSError, UnicodeDecodeError):
        continue
    if not rel.startswith("tests/"):
        m = INLINE.search(text)
        if m:
            bad.append(f"{rel}: {m.group(1)} in a program given to python3 (3.9 on macOS)")
    if not SYSTEM_PY.match(text.split("\n", 1)[0]) or rel.startswith("tests/"):
        continue
    m = TOP_IMPORT.search(text) or TRY_IMPORT.search(text)
    if m and not GUARD.search(text[:m.start()]):
        bad.append(f"{rel}: top-level import of {m.group(1) or m.group(2)} under python3 (3.9 on macOS)")

# The install's own commands, started by a Python older than 3.11 as on a new Mac (only where there is one: any Mac).
for old in ("/usr/bin/python3", shutil.which("python3.9"), shutil.which("python3.10")):
    if old and subprocess.run([old, "-c", "import sys; sys.exit(sys.version_info >= (3, 11))"], capture_output=True).returncode == 0:
        for rel, args in (("scripts/install/alta-step", ["list", "--json"]), ("scripts/install/alta-bootstrap", ["--help"]),
                          ("views/alta-map", ["--help"])):
            r = subprocess.run([old, os.path.join(ENGINE, rel)] + args, capture_output=True, text=True, timeout=60)
            if r.returncode != 0:
                bad.append(f"{rel} does not run when {old} starts it: {(r.stderr.strip().splitlines() or ['no words'])[-1]}")
        break

for b in bad:
    print("FAIL " + b)
print(("FAIL" if bad else "OK") + f" python floor: {len(bad)} script(s) need Python 3.11+ under the system Python")
sys.exit(1 if bad else 0)
