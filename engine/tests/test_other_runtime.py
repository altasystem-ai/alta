#!/usr/bin/env python3
"""The parts on a machine whose agent is not OpenClaw (ALTA_RUNTIME=hermes, set by the server): the rules written for that
runtime, in its own workspace; no step that installs or sets up OpenClaw; the memory given to Hermes by its own command,
with the token in its .env only. Temp HOME and a fake hermes: nothing of this machine is read."""
import json
import os
import subprocess
import sys
import tempfile

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
home = tempfile.mkdtemp(prefix="alta-other-runtime.")
binary = os.path.join(home, ".local", "bin", "hermes")
os.makedirs(os.path.dirname(binary))
with open(binary, "w") as f:
    f.write("""#!/bin/sh
echo "$*" >> "$HOME/hermes.calls"
[ "$1 $2" = "config get" ] && { [ -f "$HOME/set" ]; exit; }
[ "$1 $2" = "config set" ] && printf '%s' "$4" > "$HOME/set"
exit 0
""")
os.chmod(binary, 0o755)
CODE = r"""
import json, os, sys
sys.path.insert(0, os.path.join(sys.argv[1], "lib"))
import alta_instructions as I, alta_machine as M, alta_runtime as RT
ran, said = [], []
M.STEP_FNS = {k: (lambda m, k=k: ran.append(k)) for k in M.STEP_FNS}
M.P.supported = lambda: None
M.machine_phase({"mode": "plan", "non_interactive": True}, lambda *a: None, lambda *a, **k: None, ["R2", "R3", "R4", "R7", "R8", "R9", "R10"])
class Out:
    def __getattr__(self, kind): return lambda *a: said.append([kind] + list(a))
class Run:
    out = Out(); writes = False
M.memory_answers = lambda m: True
M.gbrain_token = lambda o, client: said.append(["token", client]) or True
for w in (False, True, True):
    Run.writes = w; M.g1_memory_gateway(Run)
text, res = I.plan(I.runtime_template("AGENTS.md"), sys.argv[1], {"owner_name": "Ana", "OWNER_NAME": "Ana"})
print(json.dumps({"ran": ran, "said": said, "file": I.agents_file(), "text": text, "blocks": [r["module"] for r in res], "env": RT.profile_env()}))
"""
fails = passes = 0


def t(name, ok, detail=""):
    global fails, passes
    passes += bool(ok)
    fails += not ok
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"\n    {detail}"))


def load(**kw):
    env = {"HOME": home, "PATH": "/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1", **kw}
    p = subprocess.run([sys.executable, "-I", "-c", CODE, E], env=env, capture_output=True, text=True, timeout=60)
    try:
        return json.loads(p.stdout.strip().splitlines()[-1]), p.stderr[-600:]
    except (ValueError, IndexError):
        return None, p.stdout[-300:] + p.stderr[-600:]


j, err = load(ALTA_RUNTIME="hermes", ALTA_RUNTIME_HOME=os.path.join(home, ".hermes"))
t("the snippet runs", j, err)
if j:
    t("the part mind: the AI and its sign-in only, no OpenClaw step", j["ran"] == ["R2", "R3", "R4"], j["ran"])
    t("the rules are in Hermes' workspace, from its own templates", j["file"] == os.path.join(home, ".hermes", "workspace", "AGENTS.md")
      and j["blocks"] == ["daemon-memory", "os-core"], (j["file"], j["blocks"]))
    t("they name no OpenClaw command, no agent of the team, and the owner by name", "Ana" in j["text"] and "{{" not in j["text"]
      and not any(w in j["text"].lower() for w in ("openclaw", "operator", "reviewer", "guardian", "architect")), j["text"][:400])
    t("the programs it starts are told the runtime", j["env"].get("ALTA_RUNTIME") == "hermes", j["env"])
    kinds = [s[0] for s in j["said"] if s[0] in ("diff", "ok", "warn", "token")]
    t("the memory: said by the plan, connected once by apply, then found", kinds == ["diff", "token", "ok", "ok"], j["said"])
    entry = json.load(open(os.path.join(home, "set")))
    t("the entry names the token by its variable, never its value", entry == {"url": "http://127.0.0.1:3131/mcp",
      "headers": {"Authorization": "Bearer ${GBRAIN_MCP_BEARER}"}}, entry)

print(f"{passes} passed, {fails} failed")
sys.exit(1 if fails else 0)
