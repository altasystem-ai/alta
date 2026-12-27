#!/usr/bin/env python3
"""The engine never assumes where the runtime lives (alta-runtime §2.3): every path into the runtime's home comes from
engine/lib/alta_runtime.py (runtime_home, runtime_path, `alta_runtime.py shell`, {{RUNTIME_HOME}}).

1. Guard: no code file of engine/ names the folder `.openclaw` itself. Not scanned: tests/ and docs/, Markdown, comment
   lines and trailing comments. The rest is the explicit allow-list ALLOWED below: (file, text the line holds, why).
   `ai.openclaw.*` labels and `cfg.openclaw` keys are not the folder and never match.
2. The backup scope ({{RUNTIME_HOME}} in backup/scope/include.txt and exclude.txt) follows the runtime's home: with a
   profile, alta-backup backs up ~/.openclaw-<profile> and excludes its tmp/ and runtime/. Temp HOME only."""
import contextlib
import importlib.machinery
import importlib.util
import io
import os
import re
import subprocess
import sys
import tempfile

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
FOLDER = re.compile(r"(?<![A-Za-z0-9_])\.openclaw(?![A-Za-z0-9_.]|\\\.)")   # not ai.openclaw.*, not ai\.openclaw\. in a regex
SKIP_DIRS = {"tests", "docs", "__pycache__", "node_modules", ".git"}
CODE_EXT = {".py", ".sh", ".zsh", ".bash", ".mjs", ".cjs", ".js", ".ts", ".plist", ".json", ".toml", ".yaml", ".yml", ".txt"}
COMMENT = re.compile(r"^\s*(#|//|/?\*)")
TRAILING = re.compile(r"\s(#|//)\s.*$")
ALLOWED = [
    ("lib/alta_runtime.py", 'DEFAULT_HOME = "~/.openclaw"', "the one place: the engine's copy of the default manifest"),
    ("lib/alta_runtime.py", 'DEFAULT_PROFILE_HOME = "~/.openclaw-{profile}"', "same"),
    ("lib/alta_runtime.py", 'DEFAULT_BIN = ("~/.openclaw/bin",)', "same"),
    ("uninstall.sh", 'RUNTIME_HOME="$HOME/.openclaw"', "run alone (curl | bash), no engine next to it: OpenClaw's default"),
    ("install-alta-os.sh", 'rh="$HOME/.openclaw${ALTA_RUNTIME_PROFILE', "the base, before the engine is there: OpenClaw's default"),
    ("scripts/brain/alta-mind-key", 'dir="$HOME/.openclaw"', "a key asked before Python is there on a Mac: OpenClaw's default, after alta_runtime.py"),
    ("scripts/checks/agent-precommit.sh", "INSTANCE_TEXT=", "guard pattern: instance paths refused in shared text"),
    ("scripts/checks/agent-precommit.sh", r'?\.openclaw/workspace/memory/', "guard pattern: documented layout"),
    ("scripts/checks/agent-precommit.sh", r'?\.openclaw/workspace/)?(?:MEMORY|USER)', "guard pattern: documented layout"),
    ("scripts/checks/alta-package-ready", "assumption in code", "guard: its own help text"),
    ("scripts/checks/alta-package-ready", r"(\.local/bin|alta_system|\.openclaw)", "guard pattern: refuses the literal"),
    ("scripts/checks/guard-selftest.sh", "", "the guards' own selftest: instance paths it must refuse"),
    ("scripts/run/alta-event", '"/.openclaw/tmp/"', "OpenClaw's folder inside a workspace (a session shim), not its home"),
    ("scripts/run/pulse.py", '"/Users/x/.openclaw/runtime/service/bun', "its selftest: a process line of the fake ps"),
    ("lib/alta_owner.py", "<workspace>/.openclaw/tmp", "docstring: OpenClaw's folder inside a workspace"),
]
passed, failed = [], []


def t(name, ok, detail=""):
    (passed if ok else failed).append(name)
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"\n    {detail}"))


def code_files():
    for root, dirs, files in os.walk(E):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for f in sorted(files):
            p = os.path.join(root, f)
            ext = os.path.splitext(f)[1]
            if ext == ".md" or (ext and ext not in CODE_EXT):
                continue
            try:
                text = open(p, encoding="utf-8").read()
            except (UnicodeDecodeError, OSError):
                continue
            if not ext and not text.startswith("#!"):
                continue
            yield os.path.relpath(p, E), text


# 1. guard
hits, used = [], set()
for rel, text in code_files():
    for n, line in enumerate(text.splitlines(), 1):
        if not FOLDER.search(line) or COMMENT.match(line) or not FOLDER.search(TRAILING.sub("", line)):
            continue
        ok = [i for i, (f, s, _) in enumerate(ALLOWED) if f == rel and s in line]
        if ok:
            used.update(ok)
        else:
            hits.append(f"{rel}:{n}: {line.strip()[:140]}")
t("no code file of engine/ names ~/.openclaw itself (the runtime's home comes from lib/alta_runtime.py)", not hits,
  "\n    ".join(hits))
t("every allow-list entry still matches a line (a stale entry would hide a new one)", len(used) == len(ALLOWED),
  [ALLOWED[i][:2] for i in range(len(ALLOWED)) if i not in used])
probe = os.path.join(tempfile.mkdtemp(prefix="alta-guard-probe."), "probe.py")
open(probe, "w").write('W = os.path.join(HOME, ".openclaw", "workspace")\nL = "ai.openclaw.gateway"  # label\nR = r"ai\\.openclaw\\.x"\n')
t("the guard sees a path built from \".openclaw\" and not a label",
  bool(FOLDER.search(open(probe).read().splitlines()[0])) and not FOLDER.search(open(probe).read().splitlines()[1]) and not FOLDER.search(open(probe).read().splitlines()[2]))

# 2. backup scope
CODE = r"""
import contextlib, importlib.machinery, importlib.util, io, json, sys
sys.argv = ["alta-backup", "list"]
l = importlib.machinery.SourceFileLoader("ab", SCRIPT)
s = importlib.util.spec_from_loader("ab", l); A = importlib.util.module_from_spec(s)
try:
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        l.exec_module(A)
except SystemExit:
    pass
i, e = A.scope_files(WORK)
print(json.dumps({"include": open(i).read().splitlines(), "exclude": open(e).read().splitlines()}))
"""
home = tempfile.mkdtemp(prefix="alta-backup-scope.")
for d in (".openclaw/bin", ".openclaw-work/workspace", "alta_system", "work", "Alta Memory/raw", ".local/share/alta/models", "own"):
    os.makedirs(os.path.join(home, d))


def scope(**kw):
    code = CODE.replace("SCRIPT", repr(os.path.join(E, "scripts", "backup", "alta-backup"))).replace("WORK", repr(os.path.join(home, "work")))
    p = subprocess.run([sys.executable, "-I", "-c", code], env={"HOME": home, "PATH": "/usr/bin:/bin", **kw},
                       capture_output=True, text=True, timeout=60)
    try:
        import json
        return json.loads(p.stdout.strip().splitlines()[-1]), p
    except (ValueError, IndexError):
        return None, p


rel = lambda xs: [os.path.relpath(x, home) for x in xs if x.startswith(home + "/.openclaw")]
j, p = scope()
t("backup scope, no profile: ~/.openclaw backed up, its tmp/ and runtime/ excluded",
  j and rel(j["include"]) == [".openclaw"] and rel(j["exclude"]) == [".openclaw/tmp", ".openclaw/runtime"], (j, p.stderr[-300:]))
j, p = scope(ALTA_RUNTIME_PROFILE="work")
t("backup scope, profile work: ~/.openclaw-work backed up (not ~/.openclaw), its tmp/ and runtime/ excluded",
  j and rel(j["include"]) == [".openclaw-work"] and rel(j["exclude"]) == [".openclaw-work/tmp", ".openclaw-work/runtime"],
  (j, p.stderr[-300:]))
t("no {{RUNTIME_HOME}} left unexpanded", j and not any("{{" in x for x in j["include"] + j["exclude"]), j)
j, p = scope()
t("backup scope: the memory (a folder with a space in its name) and the app's data are copied, what the app downloads is not",
  j and os.path.join(home, "Alta Memory") in j["include"] and os.path.join(home, ".local/share/alta") in j["include"]
  and os.path.join(home, ".local/share/alta/models") in j["exclude"], (j, p.stderr[-300:]))
os.makedirs(os.path.join(home, ".config/alta/backup"))
open(os.path.join(home, ".config/alta/backup/include.txt"), "w").write("# this machine's own list\n~/own\n~/Alta Memory\n")
open(os.path.join(home, ".config/alta/backup/exclude.txt"), "w").write("~/own/trials\n")
j, p = scope()
t("backup scope: a machine's own include.txt replaces the list, its exclude.txt adds to the patterns never copied",
  j and j["include"] == [os.path.join(home, "own"), os.path.join(home, "Alta Memory")] and os.path.join(home, "own/trials") in j["exclude"]
  and "node_modules" in j["exclude"], (j, p.stderr[-300:]))
subprocess.run(["rm", "-rf", home, os.path.dirname(probe)])

print(f"runtime home guard: {len(passed)} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
