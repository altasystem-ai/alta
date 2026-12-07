#!/usr/bin/env python3
"""Automatic repair on at install (RFC 0004 §5c, D11): alta-bootstrap O4 writes `allow_repair = true` in system.toml
when it is absent (a fresh config, or an older one), on the owner's Mac and in a hosted world alike, so the guard job
passes --allow-repair. An owner's `allow_repair = false` is kept, never rewritten; any other value is never rewritten
either and leaves repair off (alta-guard reads only the boolean true). Plan writes nothing. Temp HOME only: nothing
here runs the guard or a repair."""
import os
import subprocess
import sys
import tempfile

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
BOOT = os.path.join(E, "scripts", "install", "alta-bootstrap")
CODE = r"""
import importlib.machinery, importlib.util, sys
l = importlib.machinery.SourceFileLoader("boot", sys.argv[1])
s = importlib.util.spec_from_loader("boot", l); B = importlib.util.module_from_spec(s); l.exec_module(B)
print("RESULT", B.repair_switch_step(B.load_config(), sys.argv[2] == "apply"))
cfg = B.load_config() or {}
print("VALUE", repr(cfg.get("allow_repair")))
"""
fails = 0


def t(name, ok, detail=""):
    global fails
    print(("PASS " if ok else "FAIL ") + name)
    if not ok and detail:
        print(detail)
    fails += not ok


def home_with(text):
    home = tempfile.mkdtemp(prefix="alta-allow-repair.")
    os.makedirs(os.path.join(home, ".config", "alta"))
    open(os.path.join(home, ".config", "alta", "system.toml"), "w").write(text)
    return home


def boot(home, mode):
    env = {"HOME": home, "PATH": "/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1"}
    p = subprocess.run([sys.executable, "-I", "-c", CODE, BOOT, mode], env=env, capture_output=True, text=True, timeout=60)
    toml = os.path.join(home, ".config", "alta", "system.toml")
    return p.stdout + p.stderr, open(toml).read()


OLD = '# kept\nschema = 1\nowner = "me"\ntarget = "m-abc123"\n\n[agents.main]\nemoji = "x"\n'
h = home_with(OLD)
out, text = boot(h, "plan")
t("plan: says automatic repair will be turned on, writes nothing",
  "DIFF" in out and "O4 repair" in out and "allow_repair = true" in out and text == OLD and "RESULT True" in out, out)
out, text = boot(h, "apply")
t("apply: an older system.toml gets allow_repair = true, top-level, before its tables, the rest kept",
  "allow_repair = true\n" in text and text.index("allow_repair") < text.index("[agents.main]")
  and text.startswith(OLD.split("\n\n")[0]) and '[agents.main]\nemoji = "x"' in text
  and "VALUE True" in out and "RESULT True" in out, out + text)
out, text2 = boot(h, "apply")
t("apply again: kept, written once", text2 == text and text2.count("allow_repair") == 1 and "OK" in out, out)

# A system.toml the game server wrote with the machine's name only (RFC 0004 §8): the name is kept, nothing else moves.
SERVER = 'target = "m-abc123"\n'
h = home_with(SERVER)
out, text = boot(h, "apply")
t("a target written by the server is kept as is; allow_repair is added after it",
  text == 'target = "m-abc123"\nallow_repair = true\n' and "RESULT True" in out, out + text)

# Every line of an owner's file is kept, in order: comments, blank lines, tables and their keys.
FULL = ('# owner notes\nschema = 1\nowner = "me"\ntarget = "studio-mac"  # renamed\nrepair = "ask"\n\n'
        '[agents.main]\nemoji = "x"\n\n[peers.other]\nname = "Other"\n')
h = home_with(FULL)
out, text = boot(h, "apply")
added = [l for l in text.splitlines() if l not in FULL.splitlines()]
t("every other line of system.toml is kept, in order; only allow_repair is added, top-level",
  added == ["allow_repair = true"] and [l for l in text.splitlines() if l != "allow_repair = true"] == FULL.splitlines()
  and text.index("allow_repair") < text.index("[agents.main]"), out + text)

OFF = 'owner = "me"\nallow_repair = false\n'
h = home_with(OFF)
out, text = boot(h, "apply")
t("the owner's allow_repair = false is kept: automatic repair stays off",
  text == OFF and "VALUE False" in out and "RESULT True" in out and "off" in out, out)

for bad in ('allow_repair = "yes"\n', "allow_repair = 1\n"):
    h = home_with('owner = "me"\n' + bad)
    out, text = boot(h, "apply")
    t(f"not a boolean ({bad.strip()}): never rewritten, repair stays off, said",
      text == 'owner = "me"\n' + bad and "RESULT True" in out and "WARN" in out, out)

sys.exit(1 if fails else 0)
