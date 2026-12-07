#!/usr/bin/env python3
"""system.toml paths of an older layout: a path key (os_repo, engine, workflows) whose folder is gone from disk is
moved to this install's value; a live differing path is still reported and never rewritten. Temp HOME only."""
import os
import subprocess
import sys
import tempfile

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
home = tempfile.mkdtemp(prefix="alta-config-moved.")
os.makedirs(os.path.join(home, ".config", "alta"))
os.makedirs(os.path.join(home, "alta_system", "elsewhere"))
toml = os.path.join(home, ".config", "alta", "system.toml")
open(toml, "w").write('# kept comment\nschema = 1\nengine = "~/alta_system/alta-system/os"\n'
                      'os_repo = "~/alta_system/elsewhere"\nworkflows = "~/alta_system/alta-system/os/workflows"\n'
                      '\n[agents.main]\nemoji = "x"\n')
CODE = r"""
import importlib.machinery, importlib.util, os, sys
l = importlib.machinery.SourceFileLoader("boot", sys.argv[1])
s = importlib.util.spec_from_loader("boot", l); B = importlib.util.module_from_spec(s); l.exec_module(B)
print("STALE engine=%s os_repo=%s workflows=%s" % (B.stale_path("engine", "~/alta_system/alta-system/os"),
      B.stale_path("os_repo", "~/alta_system/elsewhere"), B.stale_path("workflows", "~/alta_system/alta-system/os/workflows")))
print("OTHER=%s" % B.stale_path("display_name", "~/nope"))
B.replace_config_values({"engine": "~/alta_system/alta-os/engine"})
B.record_workflows_checkout(os.path.join(os.environ["HOME"], "alta_system", "alta-os", "modules"))
"""
env = {"HOME": home, "PATH": "/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1"}
p = subprocess.run([sys.executable, "-I", "-c", CODE, os.path.join(E, "scripts", "install", "alta-bootstrap")],
                   env=env, capture_output=True, text=True, timeout=60)
out = p.stdout + p.stderr
text = open(toml).read()
fails = 0


def t(name, ok):
    global fails
    print(("PASS " if ok else "FAIL ") + name)
    fails += not ok


t("a path key whose folder is gone is stale; a live one is not; other keys never",
  "STALE engine=True os_repo=False workflows=True" in out and "OTHER=False" in out)
t("engine moved in place, comments, other keys and tables kept",
  'engine = "~/alta_system/alta-os/engine"\n' in text and text.startswith("# kept comment\nschema = 1\n")
  and 'os_repo = "~/alta_system/elsewhere"' in text and '[agents.main]\nemoji = "x"' in text)
t("a gone workflows checkout is moved to the one installed, and said",
  'workflows = "~/alta_system/alta-os/modules"' in text and "workflows moved" in out)
t("nothing of the older layout is left", "alta-system" not in text)
if fails:
    print(out)
sys.exit(1 if fails else 0)
