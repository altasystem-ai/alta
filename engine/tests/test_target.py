#!/usr/bin/env python3
"""The machine's name (RFC 0004 §8) is written by the game server (server/lib/target.mjs), never by the installer: a
system.toml that sets only `target` is no install. alta-bootstrap has no target step, reads such a file as no config
(O4 then writes the whole config around the name, which it keeps, `hosting = "later"` included), and alta-fresh-start
does not take it for a previous install. Temp HOME only."""
import os
import subprocess
import sys
import tempfile

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
BOOT = os.path.join(E, "scripts", "install", "alta-bootstrap")
FRESH = os.path.join(E, "scripts", "install", "alta-fresh-start")
CODE = r"""
import importlib.machinery, importlib.util, os, sys
def load(name, path):
    l = importlib.machinery.SourceFileLoader(name, path)
    s = importlib.util.spec_from_loader(name, l); m = importlib.util.module_from_spec(s); l.exec_module(m); return m
mode = sys.argv[3]
if mode == "boot":
    B = load("boot", sys.argv[1])
    print("STEP", any(hasattr(B, n) for n in ("target_step", "new_target", "TARGET_RE")))
    cfg = B.load_config()
    print("NOINSTALL", B.no_install(cfg))
    if B.no_install(cfg) and cfg is not None:
        B.write_config({"schema": 1, "owner": "me", "hosting": "later"}, B.config_path())
else:
    F = load("fresh", sys.argv[2])
    print("SIGN", "~/.config/alta/system.toml" in F.active_install())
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


def run(home, mode):
    env = {"HOME": home, "PATH": "/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1"}
    p = subprocess.run([sys.executable, "-I", "-c", CODE, BOOT, FRESH, mode], env=env, capture_output=True, text=True,
                       timeout=60)
    toml = os.path.join(home, ".config", "alta", "system.toml")
    return p.stdout + p.stderr, (open(toml).read() if os.path.exists(toml) else None)


NAMED = '# written by the game server\ntarget = "m-abc123"\n'

out, _ = run(home_with(None), "boot")
t("alta-bootstrap has no target step: the server is the one source of the name", "STEP False" in out, out)
t("no system.toml: no install", "NOINSTALL True" in out, out)

out, text = run(home_with(NAMED), "boot")
t("a system.toml with only the name: no install; O4 adds the config and keeps the name once",
  "NOINSTALL True" in out and text is not None and text.count("target =") == 1 and 'target = "m-abc123"' in text
  and 'owner = "me"' in text and 'hosting = "later"' in text, out + (text or ""))

OWNED = 'owner = "me"\ntarget = "studio-mac"\n'
out, text = run(home_with(OWNED), "boot")
t("a system.toml with an owner: an install, left as is", "NOINSTALL False" in out and text == OWNED, out)

out, _ = run(home_with(NAMED), "fresh")
t("alta-fresh-start: a system.toml with only the name is not a previous install", "SIGN False" in out, out)
out, _ = run(home_with(OWNED), "fresh")
t("alta-fresh-start: a system.toml with more than the name is", "SIGN True" in out, out)

sys.exit(1 if fails else 0)
