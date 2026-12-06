"""alta_platforms: the platforms table of every module, package and core agent (Alta OS).

Which systems a module or a core agent is known to work on, and how it installs on each. The table is built from the
chart (lib/alta_chart.py platforms(): support.platforms, support.needs, support.notes and package.scripts); it reads:

    [platforms]
    os = ["macos"]                  # required, non-empty, no duplicate: macos | linux | windows
    arch = ["arm64"]                # optional: arm64 | x64 (absent = every arch of the listed systems)
    hosted = "no"                   # optional: ok | limited | no (the cloud image; default no unless linux is listed)
    needs = ["keychain"]            # optional: gui | audio | gpu | keychain | sudo | terminal | local-device

    [platforms.macos]               # one table per listed system, exactly those (no table for an unlisted one)
    install = "scripts/install.sh"  # module: the scripts run on that system (relative to the module folder)
    check = "scripts/check.sh"
    instructions = "..."            # instead of install/check: what installs it there (an agent: alta-step agents)
    notes = "..."                   # optional: one sentence (limits, prerequisites, what is untested)

Rules (checked by validate(), refused by alta-bootstrap and alta-step before any write): [platforms] present; `os` a
non-empty list of known systems without duplicates; `arch` known values; one [platforms.<os>] table for each listed
system and none for another; each table names install + check (both existing files inside the folder) or
instructions; `needs` known values; needs holding keychain, gui, audio or local-device means hosted is not "ok";
hosted = "limited" needs notes in [platforms.linux]. Honesty rule: list a system only once its install and check
have passed there (a real run, not a fake); write candidates in notes, not in `os`.

Python 3.9 compatible (the dict comes from the caller: alta_chart.module() or alta_chart.agent()).
"""
import os
import platform as _platform
import sys

OSES = ("macos", "linux", "windows")
ARCHES = ("arm64", "x64")
HOSTED = ("ok", "limited", "no")
NEEDS = ("gui", "audio", "gpu", "keychain", "sudo", "terminal", "local-device")
NOT_HOSTED_NEEDS = ("keychain", "gui", "audio", "local-device")
TABLE_KEYS = ("install", "check", "instructions", "notes", "check_args")


def host():
    """{"os": macos|linux|windows|<other>, "arch": arm64|x64|<other>} of this machine. ALTA_PLATFORM_OS / ALTA_ARCH
    override them (tests; ALTA_PLATFORM_OS is also lib/alta_platform.py's override)."""
    o = os.environ.get("ALTA_PLATFORM_OS") or {"darwin": "macos", "linux": "linux", "win32": "windows"}.get(
        sys.platform, sys.platform)
    m = os.environ.get("ALTA_ARCH") or _platform.machine().lower()
    a = {"arm64": "arm64", "aarch64": "arm64", "x86_64": "x64", "amd64": "x64"}.get(m, m)
    return {"os": o, "arch": a}


def validate(data, root=None, kind="module"):
    """Problems (list of strings, empty = valid) of the [platforms] table of one parsed manifest. `root`: the folder
    holding the manifest, to check that install/check scripts exist there (skipped when None)."""
    p = data.get("platforms") if isinstance(data, dict) else None
    if not isinstance(p, dict):
        return ["no [platforms] table: declare the systems this %s works on (engine/STEPS.md, Platforms)" % kind]
    errs = []
    oses = p.get("os")
    if not isinstance(oses, list) or not oses or not all(isinstance(x, str) for x in oses):
        errs.append("[platforms] os must be a non-empty list of systems (%s)" % ", ".join(OSES))
        oses = []
    else:
        bad = [x for x in oses if x not in OSES]
        if bad:
            errs.append("[platforms] os: unknown system(s) %s (known: %s)" % (", ".join(bad), ", ".join(OSES)))
        if len(set(oses)) != len(oses):
            errs.append("[platforms] os lists a system twice")
    arch = p.get("arch")
    if arch is not None:
        if not isinstance(arch, list) or not arch or any(a not in ARCHES for a in arch) or len(set(arch)) != len(arch):
            errs.append("[platforms] arch must be a non-empty list of %s without duplicates" % " / ".join(ARCHES))
    hosted = p.get("hosted")
    if hosted is not None and hosted not in HOSTED:
        errs.append("[platforms] hosted must be one of %s" % ", ".join(HOSTED))
    needs = p.get("needs", [])
    if not isinstance(needs, list) or any(n not in NEEDS for n in needs):
        errs.append("[platforms] needs: values among %s" % ", ".join(NEEDS))
        needs = []
    if hosted == "ok" and any(n in NOT_HOSTED_NEEDS for n in needs):
        errs.append("[platforms] hosted = \"ok\" is impossible with needs %s"
                    % ", ".join(n for n in needs if n in NOT_HOSTED_NEEDS))
    if hosted == "limited" and not (isinstance(p.get("linux"), dict) and p["linux"].get("notes")):
        errs.append("[platforms] hosted = \"limited\" needs notes in [platforms.linux]")
    if hosted in ("ok", "limited") and "linux" not in oses:
        errs.append("[platforms] hosted = \"%s\" needs linux in os (the cloud image is Linux)" % hosted)
    for o in OSES:
        t = p.get(o)
        if o not in oses:
            if t is not None:
                errs.append("[platforms.%s] given but %s is not in [platforms] os" % (o, o))
            continue
        if not isinstance(t, dict):
            errs.append("[platforms.%s] missing: say how it installs on %s (install + check, or instructions)" % (o, o))
            continue
        unknown = sorted(set(t) - set(TABLE_KEYS))
        if unknown:
            errs.append("[platforms.%s] unknown key(s) %s" % (o, ", ".join(unknown)))
        has_scripts = "install" in t or "check" in t
        if has_scripts:
            for k in ("install", "check"):
                v = t.get(k)
                if not isinstance(v, str) or not v or v.startswith("/") or ".." in v.split("/"):
                    errs.append("[platforms.%s] %s must be a path inside the folder" % (o, k))
                elif root is not None:
                    f = os.path.join(root, v)
                    if not os.path.isfile(f) or not os.access(f, os.X_OK):
                        errs.append("[platforms.%s] %s %s: no executable file" % (o, k, v))
            if "check_args" in t and (not isinstance(t["check_args"], list)
                                      or not all(isinstance(a, str) for a in t["check_args"])):
                errs.append("[platforms.%s] check_args must be a list of strings" % o)
        elif not (isinstance(t.get("instructions"), str) and t["instructions"].strip()):
            errs.append("[platforms.%s] needs install + check, or instructions" % o)
        if "notes" in t and not isinstance(t["notes"], str):
            errs.append("[platforms.%s] notes must be a string" % o)
    return errs


def supports(data, h=None):
    """(True, "") when the manifest's [platforms] lists this host, else (False, reason). An invalid or missing table is
    never "supported": the reason names the problem."""
    h = h or host()
    errs = validate(data)
    if errs:
        return False, errs[0]
    p = data["platforms"]
    if h["os"] not in p["os"]:
        only = " and ".join(p["os"])
        return False, "only on %s (this host: %s)" % (only, h["os"])
    if p.get("arch") and h["arch"] not in p["arch"]:
        return False, "only on %s %s (this host: %s)" % (h["os"], "/".join(p["arch"]), h["arch"])
    return True, ""


def for_host(data, h=None):
    """The [platforms.<os>] table of this host ({} when absent)."""
    h = h or host()
    p = (data or {}).get("platforms") or {}
    t = p.get(h["os"])
    return t if isinstance(t, dict) else {}


def summary(data):
    """One JSON-ready dict for alta-step list and the game: os, arch, hosted, needs, notes per os."""
    p = (data or {}).get("platforms") or {}
    out = {"os": list(p.get("os") or [])}
    for k in ("arch", "hosted", "needs"):
        if k in p:
            out[k] = p[k]
    notes = {o: p[o]["notes"] for o in OSES if isinstance(p.get(o), dict) and p[o].get("notes")}
    if notes:
        out["notes"] = notes
    return out
