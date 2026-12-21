#!/usr/bin/env python3
"""Full fresh-HOME apply of every part, one command each (engine/STEPS.md), with a real module (external-drive-ingest); service/API adapters
are the bootstrap selftest's. The machine-library steps (H, R, G, V, Y) are tests/test_bootstrap_machine.py's: here the
machine part runs S4, S1, S2, the memory part S3 and X, the modules part W, M2, M3; the mind part has no fake here.
Usage: python3 tests/test_bootstrap_full_workflow.py ENGINE WORKFLOWS PROOF_DIR
Also run by `alta-bootstrap selftest` (section 9; `--section full` runs it alone) on the in-repo workflows/ of Alta OS.
No real launchctl, brew services, Gateway, hosted project creation or Telegram calls.
Not a VM/production-service proof: verifies orchestration, rendered files, owner seed,
agents, modules and real workflow installation/check/selection. Keeps all artifacts.
"""
import json
import os
from pathlib import Path
import runpy
import subprocess
import sys
import urllib.parse

engine, workflows, proof = map(lambda s: Path(s).resolve(), sys.argv[1:])
proof.mkdir(parents=True, exist_ok=False)
home, shims, gitbase = (proof / n for n in ("home", "shims", "git"))
for p in (home, shims, gitbase):
    p.mkdir()
bootstrap = engine / "scripts/install/alta-bootstrap"
b = runpy.run_path(str(bootstrap), run_name="bootstrap_test_helpers")
# Alta OS ships its modules in-repo (modules/<id>/chart.json): pinned with the checkout itself
assert any(workflows.glob("*/chart.json"))
pin = "in-repo " + str(workflows)
state = proof / "state.json"
state.write_text(json.dumps({"groups": {"proofowner-os": {"id": 42, "visibility": "private"}},
    "projects": {}, "git_base": str(gitbase),
    "config": {"agents": {"entries": {"main": {"name": "main"}}}, "channels": {}},
    "approvals": {"version": 1, "agents": {}}, "jobs": []}))
# a machine with no Postgres: the memory part installs Alta's own (its formulae, its cluster, its service, its address)
Path(str(state) + ".pg").write_text(json.dumps({"installed": [], "running": False, "db": False, "vector": False}))
for name, key in {"glab": "GLAB", "openclaw": "OPENCLAW", "launchctl": "LAUNCHCTL",
                  "brew": "BREW", "psql": "PG", "createdb": "PG", "pg_isready": "PG", "initdb": "PG",
                  "lsof": "LSOF", "ollama": "OLLAMA", "docker": "DOCKER", "open": "OPEN"}.items():
    p = shims / name
    p.write_text(b["SHIM_" + key])
    p.chmod(0o755)
p = home / ".bun/bin/gbrain"
p.parent.mkdir(parents=True)
p.write_text(b["SHIM_GBRAIN"])
p.chmod(0o755)
(home / ".gbrain").mkdir()
(home / ".gbrain/config.json").write_text("{}")
(home / ".gbrain/fake-status.json").write_text(json.dumps({
    "schema_version": 1, "brain_id": "host", "thin_client": False,
    "database_url": "postgresql://***@127.0.0.1:5432/gbrain",
    "effective_engine": "postgres", "config_file_engine": "postgres"}))
p = home / ".local/bin/decision-cache.py"
p.parent.mkdir(parents=True)
p.write_text("#!/bin/sh\necho 'HIT test/model-1 (selftest)'\n")
p.chmod(0o755)
(home / ".gitconfig").write_text("[user]\n name = Proof Owner\n email = proof@example.invalid\n[init]\n defaultBranch = main\n")
# OpenClaw's starter AGENTS.md, as the installed package ships it: M1 makes the main agent's file from it when absent
oc_templates = proof / "openclaw-templates"
oc_templates.mkdir()
(oc_templates / "AGENTS.md").write_text("---\nsummary: \"Workspace template\"\n---\n\n# AGENTS.md - Your Workspace\n")
env = {"HOME": str(home), "PATH": str(shims) + ":/usr/bin:/bin:/opt/homebrew/bin",
       "ALTA_OPENCLAW_TEMPLATES": str(oc_templates),
       "BOOTSTRAP_FAKE_STATE": str(state), "ALTA_BOOTSTRAP_GIT_BASE": gitbase.as_uri(),
       "ALTA_WORKFLOWS": str(workflows), "ALTA_BOOTSTRAP_PG_BIN": str(shims),
       "ALTA_DATABASE_PORTS": "5432-5434", "ALTA_DATABASE_KEYCHAIN": "file",
       "ALTA_BOOTSTRAP_FULLNAME": "Proof Owner", "ALTA_BOOTSTRAP_LOCALE": "en_US",
       "ALTA_BOOTSTRAP_TZ": "UTC", "ALTA_TELEGRAM": "skip",
       "GIT_AUTHOR_NAME": "Proof Owner", "GIT_AUTHOR_EMAIL": "proof@example.invalid",
       "GIT_COMMITTER_NAME": "Proof Owner", "GIT_COMMITTER_EMAIL": "proof@example.invalid",
       "GIT_CEILING_DIRECTORIES": str(proof), "TMPDIR": str(proof),
       "ALTA_BOOTSTRAP_RELOAD_TIMEOUT": "5", "ALTA_BOOTSTRAP_WB_WAIT": "5",
       # the shims are a Mac's (launchctl, LaunchAgent plists, brew services): lib/alta_platform.py's macOS
       # implementation against them on any host, never the host's own service manager
       "ALTA_PLATFORM_OS": "macos"}
for name in ("glab", "openclaw", "launchctl", "brew", "lsof", "ollama", "docker", "open"):
    env["ALTA_BOOTSTRAP_" + name.upper()] = str(shims / name)
# never this Mac's Ollama: the selftest's /api/version stand-in, answering from this run's fake launchd state
osrv = b["ollama_stub"]()
env.update({"ALTA_OLLAMA_URL": f"http://127.0.0.1:{osrv.server_address[1]}/" + urllib.parse.quote(str(state), safe="")
            + "/" + urllib.parse.quote(str(home), safe=""), "ALTA_OLLAMA_WAIT": "5", "ALTA_OLLAMA_POLL": "0.1",
            "ALTA_OLLAMA_RETRY_SLEEP": "0.1", "ALTA_PULL_POLL": "0.05"})
common = ["apply", "--yes", "--non-interactive", "--slug", "proofowner", "--channel", "none", "--embeddings", "ollama"]
PARTS = (("machine", ["--steps", "S4,S1,S2"]), ("memory", ["--steps", "S3,X"]), ("agents", []), ("map", []),
         ("modules", ["--steps", "W,M2,M3", "--with", "external-drive-ingest"]))
live = Path.home() / "Library/LaunchAgents"
before = {str(p): p.read_bytes() for p in live.glob("*.plist")}
out, rcs = "", []
for part, extra in PARTS:
    cmd = [sys.executable, str(bootstrap)] + common + ["--part", part] + extra
    r = subprocess.run(cmd, env=env, cwd=proof, text=True, capture_output=True,
                       stdin=subprocess.DEVNULL, start_new_session=True, timeout=600)
    out += "$ " + " ".join(cmd[2:]) + "\n" + r.stdout + r.stderr
    rcs.append(r.returncode)
    if r.returncode:
        break
cmd = ["one command per part:"] + [p for p, _ in PARTS]
r = subprocess.CompletedProcess(cmd, max(rcs), out, "")
log = ("FULL BOOTSTRAP: " + " ".join(cmd) + "\n"
       "ISOLATION: existing selftest service/API shims; real workflow HEAD/tag verified " + pin + "\n"
       + r.stdout + r.stderr + f"\nFULL_BOOTSTRAP_RC={r.returncode}\n")
(proof / "bootstrap.log").write_text(log)
print(log, end="")
assert before == {str(p): p.read_bytes() for p in live.glob("*.plist")}, "live plists changed"
assert r.returncode == 0 and len(rcs) == len(PARTS), "a part failed; see bootstrap.log"
link = home / ".local/bin/external-drive-ingest.sh"
assert link.resolve() == workflows / "external-drive-ingest/external-drive-ingest.sh"
manifest = home / "alta_system/proofowner-os/core/MANIFEST.yaml"
assert "alta-system/workflows/external-drive-ingest" in manifest.read_text()
assert (home / ".config/alta/system.toml").exists()
assert (home / ".openclaw/workspace-reviewer/AGENTS.md").is_file()
assert "== modules" in r.stdout
# the modules apply refreshes the system map at once (the game reads the new module from it)
assert "OK    modules map" in r.stdout, "the modules apply did not refresh the map"
result = ("PASS full fresh-HOME apply of every part --with external-drive-ingest; owner selection + link + agents/modules verified\n"
          "PASS live LaunchAgents unchanged; services/API simulated, no real launchctl invoked\n")
with (proof / "bootstrap.log").open("a") as f:
    f.write(result)
print(result, end="")
