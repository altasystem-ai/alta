#!/usr/bin/env python3
"""The machine's name (RFC 0004 §8): alta-bootstrap O4 writes `target = "m-xxxxxx"` in system.toml once (a fresh
config, or an older one with no target), keeps a name the owner gave, and stops on a value that is not a machine name,
never rewriting it. Plan writes nothing. Temp HOME only."""
import os
import re
import subprocess
import sys
import tempfile

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
BOOT = os.path.join(E, "scripts", "install", "alta-bootstrap")
CODE = r"""
import importlib.machinery, importlib.util, sys
l = importlib.machinery.SourceFileLoader("boot", sys.argv[1])
s = importlib.util.spec_from_loader("boot", l); B = importlib.util.module_from_spec(s); l.exec_module(B)
mode = sys.argv[2]
if mode == "names":
    names = {B.new_target() for _ in range(200)}
    print("NAMES", len(names), all(B.TARGET_RE.match(n) and len(n) == 8 and n.startswith("m-") for n in names))
else:
    print("RESULT", B.target_step(B.load_config(), mode == "apply"))
"""
fails = 0


def t(name, ok, detail=""):
    global fails
    print(("PASS " if ok else "FAIL ") + name)
    if not ok and detail:
        print(detail)
    fails += not ok


def home_with(text):
    home = tempfile.mkdtemp(prefix="alta-target.")
    if text is not None:
        os.makedirs(os.path.join(home, ".config", "alta"))
        open(os.path.join(home, ".config", "alta", "system.toml"), "w").write(text)
    return home


def boot(home, mode):
    env = {"HOME": home, "PATH": "/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1"}
    p = subprocess.run([sys.executable, "-I", "-c", CODE, BOOT, mode], env=env, capture_output=True, text=True, timeout=60)
    toml = os.path.join(home, ".config", "alta", "system.toml")
    return p.stdout + p.stderr, (open(toml).read() if os.path.exists(toml) else None)


out, _ = boot(home_with(None), "names")
t("a new name is m- and six lower-case letters or digits, of the grammar, and random", "NAMES 200 True" in out, out)

OLD = '# kept\nschema = 1\nowner = "me"\n\n[agents.main]\nemoji = "x"\n'
h = home_with(OLD)
out, text = boot(h, "plan")
t("plan: says the machine will be named, writes nothing", "DIFF" in out and "O4 target" in out and text == OLD
  and "RESULT True" in out, out)
out, text = boot(h, "apply")
m = re.search(r'(?m)^target = "(m-[a-z0-9]{6})"$', text or "")
t("apply: an older system.toml gets a target, top-level, before its tables, the rest kept",
  m and text.index("target =") < text.index("[agents.main]") and text.startswith("# kept\nschema = 1\nowner = \"me\"\n")
  and '[agents.main]\nemoji = "x"' in text and "RESULT True" in out, out + (text or ""))
out, text2 = boot(h, "apply")
t("apply again: the name is kept, never a second one", text2 == text and "OK" in out and m and m.group(1) in out, out)

RENAMED = 'owner = "me"\ntarget = "studio-mac"\n'
h = home_with(RENAMED)
out, text = boot(h, "apply")
t("a name the owner gave is kept as is", text == RENAMED and "studio-mac" in out and "RESULT True" in out, out)

for bad in ('target = "Mac Mini"\n', 'target = "local"\n', "target = 7\n"):
    h = home_with('owner = "me"\n' + bad)
    out, text = boot(h, "apply")
    t(f"not a machine name ({bad.strip()}): FAIL, never rewritten",
      "FAIL" in out and "RESULT False" in out and text == 'owner = "me"\n' + bad, out)

sys.exit(1 if fails else 0)
