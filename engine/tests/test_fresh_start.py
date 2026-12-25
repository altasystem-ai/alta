#!/usr/bin/env python3
"""The fresh start (engine/scripts/install/alta-fresh-start, engine/STEPS.md §7) against the fakes of tests/fakes/bin
(launchctl, openclaw, osascript, psql, pg_dump, pg_isready: JSON files in the temporary HOME stand for launchd and
Postgres). Temp HOME only; ALTA_FRESH_SANDBOX=1 makes the script refuse anything else.

1. a clean machine: plan ok (already clean), check drift until apply writes the marker (apply writes only that); an
   install made afterwards still checks ok.
2. a previous install: plan lists it and changes nothing (the whole tree is the same after); check drift; apply stops
   the services (app asked to quit, Gateway stopped, every LaunchAgent booted out), dumps and renames the database
   (another database untouched), moves the folders and plists (OpenClaw's bin, other plists and ~/alta_system stay),
   writes manifest.json, README and the marker; check ok, and still ok once a new install recreates ~/.openclaw.
3. restore: the newer install set aside into the backup, the old one back (folders, database name, services).
4. a crash in the middle: pg_dump fails, the manifest says how far it went, the next apply resumes the same backup.
   A database a stopping program still holds: apply waits for it (ALTA_FRESH_DB_WAIT), then renames or fails.
5. Postgres down: apply refuses before changing anything. 6. lock held: busy (75). 7. Linux: unsupported (5);
   sandbox: HOME not temporary is refused; usage (64).
Usage: python3 engine/tests/test_fresh_start.py
"""
import fcntl
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.realpath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SCRIPT = os.path.join(ROOT, "engine", "scripts", "install", "alta-fresh-start")
FAKES = os.path.join(ROOT, "tests", "fakes", "bin")
TMP = os.path.realpath(tempfile.mkdtemp(prefix="alta-fresh-test-"))
passed, failed = [], []


def t(name, cond, detail=""):
    (passed if cond else failed).append(name)
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "\n  " + str(detail)[-2000:]))


def env(home, **kw):
    e = {k: v for k, v in os.environ.items() if not k.startswith(("ALTA_", "FAKE_"))}
    e.update(HOME=home, ALTA_USER_HOME=home, FAKE_LOG=os.path.join(home, "calls.jsonl"), ALTA_FRESH_SANDBOX="1",
             ALTA_PLATFORM_OS="macos", ALTA_FRESH_UID="501", ALTA_FRESH_BACKUPS=os.path.join(home, "Alta Backups"),
             ALTA_FRESH_LAUNCHCTL=os.path.join(FAKES, "launchctl"), ALTA_FRESH_OSASCRIPT=os.path.join(FAKES, "osascript"),
             ALTA_FRESH_OPENCLAW=os.path.join(FAKES, "openclaw"), ALTA_FRESH_PG_BIN=FAKES, PYTHONDONTWRITEBYTECODE="1")
    e.update(kw)
    return e


def fresh(args, home, **kw):
    p = subprocess.run([sys.executable, "-I", SCRIPT] + args + ["--json"], capture_output=True, text=True,
                       env=env(home, **kw), stdin=subprocess.DEVNULL, timeout=120)
    try:
        j = json.loads(p.stdout)
    except ValueError:
        j = {"_stdout": p.stdout, "_stderr": p.stderr}
    return p.returncode, j, p.stderr


def write(path, text="x\n"):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)


def read(path):
    with open(path) as f:
        return json.load(f)


def tree(home):
    """Every path under home with its size and mtime (the fakes' own state files left out)."""
    out = {}
    for root, dirs, files in os.walk(home):
        for n in dirs + files:
            p = os.path.join(root, n)
            if n.startswith(".fake-") or n == "calls.jsonl":
                continue
            st = os.lstat(p)
            out[os.path.relpath(p, home)] = (st.st_size if not os.path.isdir(p) else 0, st.st_mtime_ns)
    return out


PLISTS = ("ai.altasystem.pulse", "ai.altasystem.gbrain-mcp", "ai.openclaw.gateway", "com.gbrain.autopilot")
OTHER_PLISTS = ("com.example.other", "homebrew.mxcl.postgresql@18")


def make_install(home):
    write(os.path.join(home, ".openclaw", "bin", "openclaw"), "#!/bin/sh\n")
    write(os.path.join(home, ".openclaw", "openclaw.json"), "{}\n")
    write(os.path.join(home, ".openclaw", "workspace", "AGENTS.md"))
    write(os.path.join(home, ".config", "alta", "system.toml"),
          'schema = 1\nowner = "me"\nengine = "~/alta_system/alta-os"\nos_repo = "~/alta_system/me-os/core"\n'
          'telegram_group = "-1001234567890"\n[extra]\nengine = "~/elsewhere"\n')
    write(os.path.join(home, ".local", "state", "alta", "steps", "machine.json"), '{"status": "ok"}\n')
    write(os.path.join(home, ".local", "share", "alta", "voice", "voice.json"))
    write(os.path.join(home, ".local", "share", "alta", "secrets", "apple", "key.p8"), "never read\n")
    write(os.path.join(home, ".local", "share", "alta", "server.json"), '{"url": "http://127.0.0.1:1", "token": "never read"}\n')
    write(os.path.join(home, ".local", "share", "alta", "world", "logs", "runs.jsonl"), "{}\n")
    write(os.path.join(home, ".local", "share", "galaxy", "system-map.json"))
    write(os.path.join(home, ".gbrain", "config.json"), '{"k": "never read"}\n')
    write(os.path.join(home, "alta_system", "alta-os", "README.md"))
    write(os.path.join(home, "alta_system", "me-os", "core", "README.md"))
    write(os.path.join(home, ".ollama", "models", "m.bin"))
    write(os.path.join(home, ".local", "bin", "alta-step"))
    for label in PLISTS + OTHER_PLISTS:
        write(os.path.join(home, "Library", "LaunchAgents", label + ".plist"), "<plist/>\n")
    write(os.path.join(home, ".fake-launchd.json"), json.dumps({"loaded": [
        "ai.altasystem.pulse", "ai.openclaw.gateway", "com.gbrain.autopilot", "ai.altasystem.orphan",
        "application.ai.openclaw.mac.1.2", "homebrew.mxcl.postgresql@18", "com.example.other"]}))
    write(os.path.join(home, ".fake-postgres.json"), json.dumps({"up": True, "databases": {
        "gbrain": {"size": 5000000}, "keepme": {"size": 10}}}))


def home(name):
    h = os.path.join(TMP, name)
    os.makedirs(h, exist_ok=True)
    return h


def loaded(h):
    return set(read(os.path.join(h, ".fake-launchd.json"))["loaded"])


def dbs(h):
    return set(read(os.path.join(h, ".fake-postgres.json"))["databases"])


# 1. a clean machine
h = home("clean")
rc, j, err = fresh(["plan"], h)
t("clean: plan says already clean (ok, exit 0)", rc == 0 and j.get("status") == "ok" and j.get("clean") is True, (j, err))
t("clean: the answer has the alta.step/1 shape, part fresh-start",
  j.get("schema") == "alta.step/1" and j.get("part") == "fresh-start" and isinstance(j.get("steps"), list) and "kept" in j, j)
rc, j, _ = fresh(["check"], h)
t("clean: check drift before apply (rule unmarked: the marker is not written yet)",
  rc == 1 and j.get("status") == "drift" and j.get("rule") == "unmarked" and j.get("active") == [], j)
rc, j, _ = fresh(["apply"], h)
mk = os.path.join(h, ".local", "state", "alta", "fresh-start.json")
t("clean: apply ok, writes only the marker and an empty manifest", rc == 0 and j.get("status") == "ok" and os.path.isfile(mk), j)
rc, j, _ = fresh(["check"], h)
t("clean: check ok (rule marker)", j.get("status") == "ok" and j.get("rule") == "marker", j)
# an install made afterwards, without a second apply: the marker keeps it from reading as a previous install
write(os.path.join(h, ".openclaw", "openclaw.json"), '{"new": true}\n')
write(os.path.join(h, ".local", "state", "alta", "steps", "machine.json"), '{"status": "ok"}\n')
rc, j, _ = fresh(["check"], h)
t("clean, then installed without apply: check stays ok (rule marker)", rc == 0 and j.get("status") == "ok" and j.get("rule") == "marker", j)

# 2. a previous install
h = home("install")
make_install(h)
before = tree(h)
rc, j, err = fresh(["plan"], h)
f = j.get("found", {})
t("plan: diff, exit 0", rc == 0 and j.get("status") == "diff", (j, err))
t("plan: the services, with a label loaded without a file", sorted(s["label"] for s in f.get("services", [])) ==
  sorted(list(PLISTS) + ["ai.altasystem.orphan"]), f.get("services"))
t("plan: the folders (OpenClaw's bin, Alta's secrets and the app server's files stay: the other entries one by one)",
  sorted(x["path"] for x in f.get("folders", [])) == sorted(["~/.openclaw/openclaw.json", "~/.openclaw/workspace",
  "~/.config/alta", "~/.local/state/alta", "~/.local/share/alta/voice", "~/.local/share/galaxy", "~/.gbrain"]), f.get("folders"))
t("plan: the brain's database only", [d["name"] for d in f.get("databases", [])] == ["gbrain"], f.get("databases"))
t("plan: the owner paths of system.toml (top-level only), reported and never moved",
  [(o["key"], o["path"], o["exists"], o["moved"]) for o in f.get("owner_paths", [])] ==
  [("engine", "~/alta_system/alta-os", True, False), ("os_repo", "~/alta_system/me-os/core", True, False)], f.get("owner_paths"))
t("plan: the app is seen running", f.get("app_running") is True, f)
t("plan: nothing read is a secret (no telegram group, no gbrain config)", "-1001234567890" not in json.dumps(j) + err and "never read" not in json.dumps(j) + err)
t("plan: changed nothing (same tree, no backup folder, same launchd and Postgres)",
  tree(h) == before and not os.path.exists(os.path.join(h, "Alta Backups")) and "ai.openclaw.gateway" in loaded(h)
  and dbs(h) == {"gbrain", "keepme"})
rc, j, _ = fresh(["check"], h)
t("install: check drift (rule active)", rc == 1 and j.get("status") == "drift" and j.get("rule") == "active" and j.get("active"), j)

rc, j, _ = fresh(["plan"], h)
named = j.get("backup") or ""
t("plan: names the backup folder the run will make (~/Alta Backups/<UTC time>), without making it",
  __import__("re").fullmatch(r"~/Alta Backups/\d{8}T\d{6}Z(-\d+)?", named) is not None, named)
# A folder of that name already there: apply refuses before any change.
taken = "20200101T000000Z"
os.makedirs(os.path.join(h, "Alta Backups", taken))
rc, j, _ = fresh(["apply", "--backup", taken], h)
t("apply --backup: an existing folder is refused, nothing changed", rc == 1 and j.get("status") == "fail"
  and os.path.isfile(os.path.join(h, ".config", "alta", "system.toml")) and "ai.openclaw.gateway" in loaded(h), j)
shutil.rmtree(os.path.join(h, "Alta Backups", taken))
rc, j, _ = fresh(["apply", "--backup", "../x"], h)
t("usage: --backup takes a backup folder name only (64)", rc == 64, j)
rc, j, _ = fresh(["plan", "--backup", taken], h)
t("usage: --backup goes with apply only (64)", rc == 64, j)

rc, j, err = fresh(["apply", "--backup", os.path.basename(named)], h)
t("apply: ok", rc == 0 and j.get("status") == "ok", (j, err))
t("apply --backup: the run made the very folder the plan named", j.get("backup") == named, (j.get("backup"), named))
backup = os.path.join(h, j.get("backup", "~/x")[2:]) if j.get("backup") else ""
m = read(os.path.join(backup, "manifest.json")) if backup and os.path.isfile(os.path.join(backup, "manifest.json")) else {}
t("apply: the backup is ~/Alta Backups/<UTC time>", os.path.dirname(backup) == os.path.join(h, "Alta Backups")
  and __import__("re").fullmatch(r"\d{8}T\d{6}Z(-\d+)?", os.path.basename(backup)), backup)
t("apply: services stopped (app quit, Gateway stopped, every install label booted out; others still loaded)",
  loaded(h) == {"homebrew.mxcl.postgresql@18", "com.example.other"}, loaded(h))
calls = [json.loads(l) for l in open(os.path.join(h, "calls.jsonl"))]
t("apply: the Gateway was stopped with its own command, the app asked to quit",
  any(c["bin"] == "openclaw" and c["argv"][:2] == ["gateway", "stop"] for c in calls)
  and any(c["bin"] == "osascript" and c["argv"] == ["quit", "ai.openclaw.mac"] for c in calls))
t("apply: gbrain dumped (0600) then renamed aside, never dropped; keepme untouched",
  dbs(h) == {"keepme", "gbrain_before_fresh_" + os.path.basename(backup).lower().replace("-", "_")}
  and oct(os.stat(os.path.join(backup, "databases", "gbrain.dump")).st_mode & 0o777) == "0o600", (dbs(h), backup))
order = [c["bin"] for c in calls if c["bin"] in ("launchctl", "pg_dump") and (c["bin"] == "pg_dump" or c["argv"][0] == "bootout")]
t("apply: services stopped before the dump", order and order[-1] == "pg_dump" and "launchctl" in order, order)
t("apply: OpenClaw's state moved, its bin stayed", sorted(os.listdir(os.path.join(h, ".openclaw"))) == ["bin"]
  and os.path.isfile(os.path.join(backup, "home", ".openclaw", "openclaw.json")))
t("apply: the owner's secrets and the running app server's files stay in place, Alta's other data moved",
  os.path.isfile(os.path.join(h, ".local", "share", "alta", "secrets", "apple", "key.p8"))
  and sorted(os.listdir(os.path.join(h, ".local", "share", "alta"))) == ["secrets", "server.json", "world"]
  and os.path.isfile(os.path.join(h, ".local", "share", "alta", "world", "logs", "runs.jsonl"))
  and os.path.isfile(os.path.join(backup, "home", ".local", "share", "alta", "voice", "voice.json"))
  and not os.path.exists(os.path.join(backup, "home", ".local", "share", "alta", "secrets")))
gone = [".config/alta", ".local/state/alta/steps", ".local/share/alta/voice", ".local/share/galaxy", ".gbrain"]
t("apply: the install's folders moved, same place under home/", all(
  not os.path.exists(os.path.join(h, g)) and os.path.exists(os.path.join(backup, "home", g)) for g in gone))
t("apply: the install's plists moved, the others kept", all(
  os.path.isfile(os.path.join(backup, "home", "Library", "LaunchAgents", p + ".plist")) and
  not os.path.exists(os.path.join(h, "Library", "LaunchAgents", p + ".plist")) for p in PLISTS) and all(
  os.path.isfile(os.path.join(h, "Library", "LaunchAgents", p + ".plist")) for p in OTHER_PLISTS))
t("apply: ~/alta_system, ~/.ollama, ~/.local/bin untouched", all(before[k] == tree(h).get(k) for k in before
  if k.startswith(("alta_system", ".ollama", ".local/bin"))))
t("apply: manifest done, every item recorded done, kept listed, a README", m.get("status") == "done"
  and all(x["done"] for x in m.get("moves", [])) and all(s["stopped"] for s in m.get("services", []))
  and m.get("kept") and os.path.isfile(os.path.join(backup, "README.txt")), m)
rc, j, _ = fresh(["check"], h)
t("after apply: check ok (rule marker)", j.get("status") == "ok" and j.get("rule") == "marker", j)
# a new install comes: ~/.openclaw, its Gateway, its markers, a new gbrain
write(os.path.join(h, ".openclaw", "openclaw.json"), '{"new": true}\n')
write(os.path.join(h, "Library", "LaunchAgents", "ai.openclaw.gateway.plist"), "<plist new/>\n")
write(os.path.join(h, ".local", "state", "alta", "steps", "machine.json"), '{"status": "ok"}\n')
s = read(os.path.join(h, ".fake-launchd.json")); s["loaded"].append("ai.openclaw.gateway")
write(os.path.join(h, ".fake-launchd.json"), json.dumps(s))
s = read(os.path.join(h, ".fake-postgres.json")); s["databases"]["gbrain"] = {"size": 1}
write(os.path.join(h, ".fake-postgres.json"), json.dumps(s))
rc, j, _ = fresh(["check"], h)
t("a new install afterwards: check stays ok (the marker)", j.get("status") == "ok" and j.get("rule") == "marker", j)

# 3. restore
rc, j, err = fresh(["restore", os.path.basename(backup)], h)
t("restore: ok", rc == 0 and j.get("status") == "ok", (j, err))
m = read(os.path.join(backup, "manifest.json"))
rep = os.path.join(backup, m.get("replaced", "none"))
t("restore: the newer install set aside into the backup (never deleted)",
  os.path.isfile(os.path.join(rep, "home", ".openclaw", "openclaw.json"))
  and os.path.isfile(os.path.join(rep, "home", "Library", "LaunchAgents", "ai.openclaw.gateway.plist")), rep)
t("restore: the old folders and plists back", open(os.path.join(h, ".openclaw", "openclaw.json")).read() == "{}\n"
  and all(os.path.exists(os.path.join(h, g)) for g in gone)
  and open(os.path.join(h, "Library", "LaunchAgents", "ai.openclaw.gateway.plist")).read() == "<plist/>\n")
t("restore: the database has its name again, the newer one renamed aside",
  "gbrain" in dbs(h) and "keepme" in dbs(h) and any(d.startswith("gbrain_replaced_") for d in dbs(h)), dbs(h))
t("restore: the services that ran are started again", {"ai.altasystem.pulse", "ai.openclaw.gateway",
  "com.gbrain.autopilot"} <= loaded(h), loaded(h))
t("restore: manifest restored; the marker went with the newer state, check drift again",
  m.get("status") == "restored" and fresh(["check"], h)[1].get("status") == "drift")
rc, j, _ = fresh(["restore", os.path.basename(backup)], h)
t("restore again: ok, nothing more", rc == 0 and "already put back" in json.dumps(j))
rc, j, _ = fresh(["restore", "../../etc"], h)
t("restore of something that is not a backup: usage", rc == 64 and j.get("status") == "usage", j)

# 4. a crash in the middle, then resume
h = home("resume")
make_install(h)
rc, j, _ = fresh(["apply"], h, FAKE_PG_DUMP_FAIL="all")
b1 = os.path.join(h, j.get("backup", "~/x")[2:])
m = read(os.path.join(b1, "manifest.json"))
t("crash: apply fails at the dump, manifest running, services recorded stopped, nothing moved, gbrain kept",
  rc == 1 and j.get("status") == "fail" and m.get("status") == "running" and all(s["stopped"] for s in m["services"])
  and not any(x["done"] for x in m["moves"]) and "gbrain" in dbs(h) and os.path.isfile(os.path.join(h, ".config", "alta", "system.toml")), (j, m))
rc, j, err = fresh(["apply"], h)
t("resume: the next apply finishes the same backup", rc == 0 and j.get("backup") and
  os.path.join(h, j["backup"][2:]) == b1 and read(os.path.join(b1, "manifest.json"))["status"] == "done"
  and len(os.listdir(os.path.join(h, "Alta Backups"))) == 2, (j, err))

# 4b. a program that is stopping still holds the database (gbrain's jobs worker after autopilot stops)
h = home("dbbusy")
make_install(h)
s = read(os.path.join(h, ".fake-postgres.json")); s["databases"]["gbrain"]["busy"] = 2
write(os.path.join(h, ".fake-postgres.json"), json.dumps(s))
rc, j, err = fresh(["apply"], h)
t("database held by a stopping program: apply waits for it, then renames it aside",
  rc == 0 and j.get("status") == "ok" and "gbrain" not in dbs(h) and "is still in use by a program that is stopping" in err,
  (j, err))
h = home("dbheld")
make_install(h)
s = read(os.path.join(h, ".fake-postgres.json")); s["databases"]["gbrain"]["busy"] = 1000
write(os.path.join(h, ".fake-postgres.json"), json.dumps(s))
rc, j, err = fresh(["apply"], h, ALTA_FRESH_DB_WAIT="1")
t("database held past the wait: apply fails with Postgres's reason, gbrain kept, its dump in the backup",
  rc == 1 and j.get("status") == "fail" and "gbrain" in dbs(h) and "being accessed by other users" in err, (j, err))

# 4c. the undo of an apply that stopped midway: what it had not moved yet is the old install's, never a newer one's
def stopped(name, **kw):
    h = home(name)
    make_install(h)
    was = {k: v[0] for k, v in tree(h).items()}
    rc, j, _ = fresh(["apply"], h, **kw)
    return h, was, os.path.basename(j.get("backup", "x"))


def back(h, was):
    now = {k: v[0] for k, v in tree(h).items() if not k.startswith("Alta Backups")}
    return now == was and "gbrain" in dbs(h) and len(dbs(h)) == 2 and {
        "ai.altasystem.pulse", "ai.openclaw.gateway", "com.gbrain.autopilot"} <= loaded(h)


h, was, b = stopped("undo-dump", FAKE_PG_DUMP_FAIL="all")
rc, j, err = fresh(["restore", b], h)
t("undo of an apply stopped at the dump: everything in its place, the services run again", rc == 0 and back(h, was),
  (j, err, dbs(h), loaded(h)))

h, was, b = stopped("undo-moves")
bdir = os.path.join(h, "Alta Backups", b)
m = read(os.path.join(bdir, "manifest.json"))
late = [x for x in m["moves"] if x["from"] in ("~/.gbrain", "~/Library/LaunchAgents/com.gbrain.autopilot.plist")]
for x in late:   # as if apply had stopped before these two
    os.rename(os.path.join(bdir, x["to"]), os.path.join(h, x["from"][2:]))
    x["done"] = False
m["status"] = "running"
write(os.path.join(bdir, "manifest.json"), json.dumps(m))
# apply stopped: the note that this machine is clean, and the keys kept for the new install, were not written
shutil.rmtree(os.path.join(h, ".local", "state", "alta"), ignore_errors=True)
rc, j, err = fresh(["restore", b], h)
t("undo of an apply stopped between two moves: everything in its place", rc == 0 and len(late) == 2 and back(h, was),
  (j, err, dbs(h), loaded(h)))

# 4d. a restore that stopped midway goes on: what it had put back stays
h, was, b = stopped("redo-restore")
shutil.rmtree(os.path.join(h, ".local", "state", "alta"), ignore_errors=True)
s = read(os.path.join(h, ".fake-postgres.json"))
for n in s["databases"]:
    s["databases"][n]["busy"] = 1000
write(os.path.join(h, ".fake-postgres.json"), json.dumps(s))
rc1, j, _ = fresh(["restore", b], h, ALTA_FRESH_DB_WAIT="1")
s = read(os.path.join(h, ".fake-postgres.json"))
for n in s["databases"]:
    s["databases"][n]["busy"] = 0
write(os.path.join(h, ".fake-postgres.json"), json.dumps(s))
rc, j, err = fresh(["restore", b], h)
t("a restore stopped at the database, run again: everything in its place", rc1 == 1 and rc == 0 and back(h, was),
  (rc1, j, err, dbs(h), loaded(h)))

# 5. Postgres down
h = home("pgdown")
make_install(h)
s = read(os.path.join(h, ".fake-postgres.json")); s["up"] = False
write(os.path.join(h, ".fake-postgres.json"), json.dumps(s))
before = tree(h)
rc, j, _ = fresh(["plan"], h)
t("Postgres down: plan warns", any(x["kind"] == "WARN" and "Postgres" in x["text"] for x in j.get("steps", [])), j)
rc, j, _ = fresh(["apply"], h)
after = {k: v for k, v in tree(h).items() if not k.startswith("Alta Backups")}
t("Postgres down: apply refuses before any change", rc == 1 and j.get("status") == "fail" and after == before
  and "ai.openclaw.gateway" in loaded(h), j)

# 6. lock held
h = home("busy")
make_install(h)
os.makedirs(os.path.join(h, "Alta Backups"))
fd = os.open(os.path.join(h, "Alta Backups", ".fresh-start.lock"), os.O_RDWR | os.O_CREAT, 0o600)
fcntl.flock(fd, fcntl.LOCK_EX)
rc, j, _ = fresh(["apply"], h)
t("lock held: busy (75), nothing moved", rc == 75 and j.get("status") == "busy"
  and os.path.isfile(os.path.join(h, ".config", "alta", "system.toml")), j)
os.close(fd)

# 7. platform, sandbox, usage
rc, j, _ = fresh(["plan"], h, ALTA_PLATFORM_OS="linux")
t("Linux: unsupported (5)", rc == 5 and j.get("status") == "unsupported", j)
real = os.path.expanduser("~")
rc, j, _ = fresh(["plan"], h, HOME="/", ALTA_USER_HOME=h)
t("sandbox: a HOME that is not temporary is refused", rc == 2 and "sandbox" in json.dumps(j), j)
rc, j, _ = fresh(["apply", "extra"], h)
t("usage: apply takes no argument (64)", rc == 64, j)
rc, j, _ = fresh(["restore"], h)
t("usage: restore needs a backup (64)", rc == 64, j)

# 8. mark: the clean-start note of the first part that writes (the base on a Mac, `machine` in a hosted world)
h = home("mark")
mk = os.path.join(h, ".local", "state", "alta", "fresh-start.json")
rc, j, _ = fresh(["mark", "--by", "machine"], h, ALTA_PLATFORM_OS="linux")
t("mark: a machine with no previous install is noted clean, on any system, without a backup",
  rc == 0 and j.get("marked") is True and read(mk).get("clean") is True and read(mk).get("by") == "machine"
  and "backup" not in read(mk) and not os.path.exists(os.path.join(h, "Alta Backups")), j)
rc, j, _ = fresh(["check"], h)
t("mark: check ok (rule marker)", rc == 0 and j.get("status") == "ok" and j.get("rule") == "marker", j)
write(os.path.join(h, ".openclaw", "openclaw.json"), '{"new": true}\n')
rc, j, _ = fresh(["check"], h)
t("mark: the install that follows stays ok (the note)", j.get("status") == "ok" and j.get("rule") == "marker", j)
rc, j, _ = fresh(["mark", "--by", "base"], h)
t("mark: never twice", rc == 0 and j.get("marked") is False and read(mk).get("by") == "machine", j)
h = home("mark-previous")
write(os.path.join(h, ".config", "alta", "system.toml"), 'owner = "me"\n')
rc, j, _ = fresh(["mark", "--by", "base"], h)
t("mark: never over a previous install (ok, not marked, what is active named)",
  rc == 0 and j.get("marked") is False and j.get("active") and not os.path.exists(os.path.join(h, ".local", "state", "alta", "fresh-start.json")), j)
rc, j, _ = fresh(["mark"], h)
t("usage: mark needs --by base|machine (64)", rc == 64, j)

# 9. a runtime profile (alta-runtime §2.3): ~/.openclaw-work is the runtime's folder, moved whole; ~/.openclaw untouched
h = home("profile")
write(os.path.join(h, ".openclaw", "bin", "openclaw"), "#!/bin/sh\n")
write(os.path.join(h, ".openclaw-work", "openclaw.json"), "{}\n")
write(os.path.join(h, ".openclaw-work", "workspace", "AGENTS.md"))
rc, j, err = fresh(["plan"], h, ALTA_RUNTIME_PROFILE="work")
paths = sorted(x["path"] for x in j.get("found", {}).get("folders", []))
t("profile: plan moves ~/.openclaw-work whole, never ~/.openclaw", paths == ["~/.openclaw-work"], (paths, err))
rc, j, err = fresh(["apply"], h, ALTA_RUNTIME_PROFILE="work")
t("profile: apply moved it; ~/.openclaw and its bin are as they were",
  not os.path.exists(os.path.join(h, ".openclaw-work")) and sorted(os.listdir(os.path.join(h, ".openclaw"))) == ["bin"], (j, err))
rc, j, err = fresh(["plan"], h, ALTA_RUNTIME_HOME=os.path.join(h, ".openclaw"))
t("ALTA_RUNTIME_HOME given by the server: that folder, holding only the program, is kept",
  [x["path"] for x in j.get("found", {}).get("folders", []) if x["path"].startswith("~/.openclaw")] == [], (j, err))

# 10. the game server's own keys of system.toml (target: the machine's name; server_dir: where the guard finds the server) stay
h = home("server-keys")
write(os.path.join(h, ".config", "alta", "system.toml"),
      '# notes\nschema = 1\nowner = "me"\ntarget = "m-abc123"\nserver_dir = "/Applications/Alta.app/Contents/Resources/app"\n'
      '[agents.main]\ntarget = "not-top-level"\n')
write(os.path.join(h, ".config", "alta", "onboarding.json"), "{}\n")
rc, j, err = fresh(["apply"], h)
kept = open(os.path.join(h, ".config", "alta", "system.toml")).read() if os.path.isfile(os.path.join(h, ".config", "alta", "system.toml")) else ""
t("server keys: apply keeps target and server_dir alone in a new system.toml (600), the rest of ~/.config/alta moved",
  rc == 0 and [l for l in kept.splitlines() if not l.startswith("#")] == ['target = "m-abc123"', 'server_dir = "/Applications/Alta.app/Contents/Resources/app"']
  and oct(os.stat(os.path.join(h, ".config", "alta", "system.toml")).st_mode & 0o777) == "0o600"
  and sorted(os.listdir(os.path.join(h, ".config", "alta"))) == ["system.toml"]
  and "owner" in open(os.path.join(h, os.path.join(*j.get("backup", "~/x")[2:].split("/")), "home", ".config", "alta", "system.toml")).read(), (j, err, kept))
os.remove(os.path.join(h, ".local", "state", "alta", "fresh-start.json"))
rc, j, _ = fresh(["check"], h)
t("server keys: a system.toml with only them is no install for check", j.get("status") != "fail" and "~/.config/alta/system.toml" not in json.dumps(j.get("active", [])), j)

# 11. Alta's own Postgres (RFC 0015): the address file gives its port; its service is stopped after the dump, before
#     its data folder moves, and a restore starts it before the database gets its name back
PG = "ai.altasystem.postgres"
h = home("own-postgres")
make_install(h)
write(os.path.join(h, ".config", "alta", "database.toml"), 'provider = "own"\nhost = "127.0.0.1"\nport = 5433\nrole = "me"\npassword = "none"\n')
write(os.path.join(h, ".local", "share", "alta", "postgres", "PG_VERSION"), "18\n")
write(os.path.join(h, "Library", "LaunchAgents", PG + ".plist"), "<plist/>\n")
st = read(os.path.join(h, ".fake-launchd.json")); st["loaded"].append(PG)
write(os.path.join(h, ".fake-launchd.json"), json.dumps(st))
rc, j, err = fresh(["plan"], h)
t("own Postgres: the plan stops it after its database is backed up", rc == 0 and (PG + " (after its database is backed up)") in err + json.dumps(j), (j, err))
rc, j, err = fresh(["apply"], h)
calls = [json.loads(l) for l in open(os.path.join(h, "calls.jsonl"))]
idx = lambda f: next((i for i, c in enumerate(calls) if f(c)), -1)
dump = idx(lambda c: c["bin"] == "pg_dump")
stop_pg = idx(lambda c: c["bin"] == "launchctl" and c["argv"][0] == "bootout" and c["argv"][-1].endswith("/" + PG))
stop_other = idx(lambda c: c["bin"] == "launchctl" and c["argv"][0] == "bootout" and c["argv"][-1].endswith("/ai.altasystem.pulse"))
backup = os.path.join(h, *j.get("backup", "~/x")[2:].split("/"))
t("own Postgres: apply dumps on the port of the address file, as its role, then stops the service, then moves its data",
  rc == 0 and 0 <= stop_other < dump < stop_pg and all(c["argv"][c["argv"].index("-p") + 1] == "5433" and c.get("user") == "me" and "password" not in c
                                                      for c in calls if c["bin"] in ("psql", "pg_dump", "pg_isready"))
  and PG not in loaded(h) and not os.path.exists(os.path.join(h, ".local", "share", "alta", "postgres"))
  and os.path.isfile(os.path.join(backup, "home", ".local", "share", "alta", "postgres", "PG_VERSION"))
  and not os.path.exists(os.path.join(h, "Library", "LaunchAgents", PG + ".plist")), (rc, j, err, stop_other, dump, stop_pg))
os.remove(os.path.join(h, "calls.jsonl"))
rc, j, err = fresh(["restore", os.path.basename(backup)], h)
calls = [json.loads(l) for l in open(os.path.join(h, "calls.jsonl"))]
idx = lambda f: next((i for i, c in enumerate(calls) if f(c)), -1)
start_pg = idx(lambda c: c["bin"] == "launchctl" and c["argv"][0] == "bootstrap" and c["argv"][-1].endswith(PG + ".plist"))
rename = idx(lambda c: c["bin"] == "psql" and "RENAME TO \"gbrain\"" in " ".join(c["argv"]))
t("own Postgres: restore puts its data back, starts it, then gives the database its name back",
  rc == 0 and 0 <= start_pg < rename and PG in loaded(h) and "gbrain" in dbs(h)
  and os.path.isfile(os.path.join(h, ".local", "share", "alta", "postgres", "PG_VERSION"))
  and sum(1 for c in calls if c["bin"] == "launchctl" and c["argv"][0] == "bootstrap" and c["argv"][-1].endswith(PG + ".plist")) == 1, (rc, j, err, start_pg, rename))

# 12. a Postgres of the owner's that asks for a password: the one Alta keeps goes in the environment only
h = home("existing-postgres")
make_install(h)
write(os.path.join(h, ".config", "alta", "database.toml"), 'provider = "existing"\nhost = "127.0.0.1"\nport = 5432\nrole = "alta"\npassword = "keychain"\n')
write(os.path.join(h, ".config", "alta", "database.key"), "k3pt-by-alta-0123456789\n")
os.chmod(os.path.join(h, ".config", "alta", "database.key"), 0o600)
rc, j, err = fresh(["apply"], h, ALTA_DATABASE_KEYCHAIN="file")
text = open(os.path.join(h, "calls.jsonl")).read()
calls = [json.loads(l) for l in text.splitlines()]
pgc = [c for c in calls if c["bin"] in ("psql", "pg_dump")]
t("existing Postgres with a password: given to psql and pg_dump in their environment, as the role alta, never in an argument or a line",
  rc == 0 and pgc and all(c.get("user") == "alta" and c.get("password") == "given" for c in pgc)
  and "k3pt-by-alta" not in text and "k3pt-by-alta" not in err + json.dumps(j) and "gbrain" not in dbs(h), (rc, j, err))

# 13. folders moved whole (no kept child then: OpenClaw from npm, the app not started yet), whose kept children the
#     newer install made since: the undo puts the old entries back beside them
h = home("kept-since")
make_install(h)
shutil.rmtree(os.path.join(h, ".openclaw", "bin"))
for n in ("secrets", "world"):
    shutil.rmtree(os.path.join(h, ".local", "share", "alta", n))
os.remove(os.path.join(h, ".local", "share", "alta", "server.json"))
rc, j, err = fresh(["apply"], h)
backup = os.path.join(h, *j.get("backup", "~/x")[2:].split("/"))
t("kept since: the folders without a kept child moved whole", rc == 0 and not os.path.exists(os.path.join(h, ".openclaw"))
  and not os.path.exists(os.path.join(h, ".local", "share", "alta")), (j, err))
write(os.path.join(h, ".openclaw", "bin", "openclaw"), "new\n")
write(os.path.join(h, ".openclaw", ".DS_Store"))
write(os.path.join(h, ".openclaw", "openclaw.json"), '{"new": true}\n')
write(os.path.join(h, ".local", "share", "alta", "server.json"), "new\n")
# stopped midway (the database is held once the files are back), then run again: what is back is not taken for a newer install
s = read(os.path.join(h, ".fake-postgres.json"))
for d in s["databases"]:
    if d != "keepme":
        s["databases"][d]["busy"] = 1000
write(os.path.join(h, ".fake-postgres.json"), json.dumps(s))
rc, j, err = fresh(["restore", os.path.basename(backup)], h, ALTA_FRESH_DB_WAIT="1")
t("kept since: restore stopped at the database", rc == 1 and "being accessed by other users" in err, (j, err))
s = read(os.path.join(h, ".fake-postgres.json"))
for d in s["databases"].values():
    d.pop("busy", None)
write(os.path.join(h, ".fake-postgres.json"), json.dumps(s))
rc, j, err = fresh(["restore", os.path.basename(backup)], h)
t("kept since: restore puts the old entries back beside the kept ones, the database and the services too",
  rc == 0 and open(os.path.join(h, ".openclaw", "openclaw.json")).read() == "{}\n"
  and os.path.isfile(os.path.join(h, ".openclaw", "workspace", "AGENTS.md"))
  and open(os.path.join(h, ".openclaw", "bin", "openclaw")).read() == "new\n"
  and open(os.path.join(h, ".local", "share", "alta", "server.json")).read() == "new\n"
  and os.path.isfile(os.path.join(h, ".local", "share", "alta", "voice", "voice.json"))
  and "gbrain" in dbs(h) and "ai.openclaw.gateway" in loaded(h), (j, err))

shutil.rmtree(TMP, ignore_errors=True)
print("== fresh start: %d passed, %d failed" % (len(passed), len(failed)))
sys.exit(1 if failed else 0)
