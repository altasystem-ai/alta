"""alta_python: run an Engine script under a Python 3.11+ (tomllib), whatever Python started it.

Scripts that need 3.11+ start with `#!/usr/bin/python3 -I` (present on macOS and on Linux) and call require() before
any 3.11+ import:

    sys.path.insert(0, os.path.join(<engine root>, "lib"))
    import alta_python  # noqa: E402
    alta_python.require(__file__, "alta-lock")
    import tomllib  # noqa: E402

Under 3.11+ require() returns at once (on Ubuntu 22.04+, Debian 12+, Fedora: /usr/bin/python3 is enough). Under an older
Python (macOS /usr/bin/python3 is 3.9) it re-runs the script once, same arguments, with the first Python 3.11+ found:
Homebrew (macOS or Linux), /usr/local, /usr/bin, then the PATH. Found none, or imported by another program rather than
run: one FAIL line on stderr and exit 2. tests/test_python_floor.py counts a require() call as the version guard.
Python 3.9 compatible (it runs under the system Python before anything else).
"""
import os
import re
import sys

FLOOR = (3, 11)
_ONCE = "ALTA_PYTHON_REEXEC"   # set for the re-run only: a second miss stops instead of looping
_VERSIONED = re.compile(r"python3\.(\d+)$")


def _dirs():
    out = []
    prefix = os.environ.get("HOMEBREW_PREFIX")
    for d in ([os.path.join(prefix, "bin")] if prefix else []) + [
            "/opt/homebrew/bin", "/home/linuxbrew/.linuxbrew/bin", "/usr/local/bin", "/usr/bin"] + \
            os.environ.get("PATH", "").split(os.pathsep):
        if d and os.path.isabs(d) and d not in out:
            out.append(d)
    return out


def candidates(floor=FLOOR):
    """Executables that are Python >= floor by their name (python3.N, or a python3 that links to one), best first:
    the directories in order, the newest minor first inside each. A bare python3 whose version its name does not tell
    comes last."""
    sure, unsure = [], []
    me = os.path.realpath(sys.executable or "")
    for d in _dirs():
        try:
            names = os.listdir(d)
        except OSError:
            continue
        found = []
        for n in names:
            m = _VERSIONED.match(n)
            if m and int(m.group(1)) >= floor[1]:
                found.append((int(m.group(1)), n))
        found.sort(reverse=True)
        paths = [os.path.join(d, n) for _, n in found]
        if "python3" in names:
            bare = os.path.join(d, "python3")
            m = _VERSIONED.search(os.path.basename(os.path.realpath(bare)))
            if m and int(m.group(1)) >= floor[1]:
                paths.insert(0, bare)
            elif not m:
                unsure.append(bare)
        for p in paths:
            if os.path.realpath(p) != me and os.access(p, os.X_OK) and p not in sure:
                sure.append(p)
    return sure + [p for p in unsure if os.path.realpath(p) != me and os.access(p, os.X_OK) and p not in sure]


def require(script, name=None, floor=FLOOR):
    """Return when this Python is >= floor; else re-run SCRIPT (the caller's __file__) under one, or stop (exit 2)."""
    if sys.version_info >= floor:
        os.environ.pop(_ONCE, None)   # the programs this one starts choose their own Python again
        return
    name = name or os.path.basename(script)
    is_main = bool(sys.argv and sys.argv[0]) and os.path.realpath(sys.argv[0]) == os.path.realpath(script)
    if is_main and not os.environ.get(_ONCE):
        os.environ[_ONCE] = "1"
        for py in candidates(floor):
            try:
                os.execv(py, [py, "-I", os.path.realpath(script)] + sys.argv[1:])
            except OSError:
                continue
    sys.stderr.write("FAIL %s needs Python %d.%d+ (tomllib), this is %d.%d: install python@3.13 "
                     "(macOS: brew install python@3.13; Linux: the python3 package of the distribution)\n"
                     % ((name,) + tuple(floor) + tuple(sys.version_info[:2])))
    sys.exit(2)
