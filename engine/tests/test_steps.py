#!/usr/bin/env python3
"""The step contract of engine/STEPS.md: alta-step and alta-bootstrap --part.

1. alta-step list --json: schema alta.steps/1, the eight parts in order with their requires, every module and agent with
   its [platforms]; on a host that is not listed, supported is false with the reason.
2. usage: no mode, unknown part, unknown argument, --with outside modules (exit 64, one JSON object or a message).
3. unsupported: a Linux host (ALTA_PLATFORM_OS=linux) gets status unsupported, exit 5, and alta-bootstrap never runs.
4. blocked: apply of a part whose required parts have no marker: status blocked, exit 4, missing named, nothing run.
5. the mapping from alta-bootstrap to the contract, against a fake alta-bootstrap next to a copy of alta-step:
   ok / diff / drift / need / fail / busy / unsupported module / engine error; apply passes --yes, every run
   --part, --json, --non-interactive; ALTA_HOSTING=later by default; --model becomes ALTA_MODEL; a successful apply
   writes ~/.local/state/alta/steps/<part>.json and unblocks the next part; a failed apply writes nothing; the report
   streams (a line reaches the caller while the part still runs); an apply asked to stop stops the part and the programs
   it runs, and records nothing; --secrets-stdin hands the secrets over on the
   engine's standard input only (never argv or env) and refuses a name it does not take or a line that is not JSON.
6. the real alta-bootstrap: no whole run (plan/apply/check without --part: exit 64), unknown part, --with outside
   modules, a --steps id of another part, the removed install verb and --machine (64); a module this host is not
   listed for is refused before anything else (exit 65); --part modules plan --with rhythms resolves the in-repo
   module on macOS.
Temp HOME only, no network, nothing installed; alta-bootstrap is only run in modes that write nothing.
Usage: python3 engine/tests/test_steps.py
"""
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.realpath(__file__))
ENGINE = os.path.dirname(HERE)
STEP = os.path.join(ENGINE, "scripts", "install", "alta-step")
BOOT = os.path.join(ENGINE, "scripts", "install", "alta-bootstrap")
TMP = os.path.realpath(tempfile.mkdtemp(prefix="alta-steps-test-"))
passed, failed = [], []


def t(name, cond, detail=""):
    (passed if cond else failed).append(name)
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "\n  " + str(detail)[-1500:]))


def env(home, **kw):
    e = {k: v for k, v in os.environ.items() if not k.startswith(("ALTA_", "GIT_", "TELEGRAM_"))}
    e.update(HOME=home, GIT_CEILING_DIRECTORIES=TMP, PYTHONDONTWRITEBYTECODE="1")
    e.update(kw)
    return e


def home(name):
    h = os.path.join(TMP, name)
    os.makedirs(h, exist_ok=True)
    return h


def step(args, h, script=STEP, **kw):
    p = subprocess.run([sys.executable, script] + args, capture_output=True, text=True, env=env(h, **kw),
                       stdin=subprocess.DEVNULL, timeout=120)
    try:
        j = json.loads(p.stdout)
    except ValueError:
        j = None
    return p.returncode, j, p.stdout, p.stderr


# 1. list
h = home("list")
rc, j, so, se = step(["list", "--json"], h, ALTA_PLATFORM_OS="macos", ALTA_ARCH="arm64")
t("list: exit 0, schema alta.steps/1", rc == 0 and j and j["schema"] == "alta.steps/1", so + se)
parts = [p["id"] for p in (j or {}).get("parts", [])]
t("list: the eight parts in order", parts == ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"], parts)
req = {p["id"]: p["requires"] for p in (j or {}).get("parts", [])}
t("list: requires form a chain to machine, none for machine",
  req.get("machine") == [] and req.get("mind") == ["machine"] and req.get("tools") == ["machine"]
  and req.get("memory") == ["machine", "mind", "tools"] and req.get("agents") == ["mind", "memory"]
  and req.get("map") == ["agents"] and req.get("modules") == ["agents"], req)
t("list: nothing applied in a fresh HOME", all(p["applied"] is None for p in (j or {}).get("parts", [])))
mods = {os.path.basename(m["path"]): m for m in (j or {}).get("modules", [])}   # folder: google is a workflow and a package
t("list: every module with its platforms (rhythms macOS, supported here)",
  len(mods) >= 12 and mods.get("rhythms", {}).get("platforms", {}).get("os") == ["macos"]
  and mods["rhythms"]["supported"] is True, sorted(mods))
t("list: local-voice is arm64 only (an Intel Mac host: not supported, reason given)",
  step(["list", "--json"], h, ALTA_PLATFORM_OS="macos", ALTA_ARCH="x64")[1]["modules"] and
  not {os.path.basename(m["path"]): m for m in step(["list", "--json"], h, ALTA_PLATFORM_OS="macos", ALTA_ARCH="x64")[1]
       ["modules"]}["local-voice"]["supported"])
t("list: the four core agents with their platforms",
  sorted(a["id"] for a in (j or {}).get("agents", [])) == ["architect", "guardian", "operator", "reviewer"])
t("list: every module carries the locality its chart declares (rhythms local, google cloud)",
  {m["id"]: m.get("locality") for m in (j or {}).get("modules", [])}.get("rhythms") == "local"
  and {m["id"]: m.get("locality") for m in (j or {}).get("modules", [])}.get("google") == "cloud",
  [(m["id"], m.get("locality")) for m in (j or {}).get("modules", [])])
rc, jl, so, se = step(["list", "--json"], h, ALTA_PLATFORM_OS="linux", ALTA_ARCH="x64")
t("list on Linux: no part and no module claims it",
  rc == 0 and not any(p["supported"] for p in jl["parts"]) and not any(m["supported"] for m in jl["modules"])
  and "only on macos" in jl["modules"][0]["why"], so[-500:])
rc, _, so, se = step(["list"], h)
t("list (human): one line per part", rc == 0 and so.count("\n") >= 6 and so.startswith("machine"), so)
t("list (human): a module line says its locality", any(l.startswith("module rhythms") and " local " in l for l in so.splitlines()), so)

# 2. usage
for args, why in ((["machine"], "no mode"), (["nope", "plan"], "unknown part"), (["machine", "plan", "--bogus"], "unknown argument"),
                  (["machine", "plan", "--with", "rhythms"], "--with outside modules"), ([], "nothing")):
    rc, j, so, se = step(args, h)
    t(f"usage: {why} -> exit 64", rc == 64, so + se)

# the game says --json on every part call: accepted (the answer is JSON anyway), never a usage error
rc, j, so, se = step(["machine", "plan", "--json"], home("linux-json"), ALTA_PLATFORM_OS="linux")
t("--json is accepted on a part (the game passes it): not a usage error", rc != 64 and j is not None, so + se)

# 3. unsupported: alta-bootstrap is never run
hl = home("linux")
rc, j, so, se = step(["machine", "plan"], hl, ALTA_PLATFORM_OS="linux")
t("unsupported: a Linux host, exit 5, status unsupported, host named",
  rc == 5 and j and j["status"] == "unsupported" and j["host"]["os"] == "linux" and "--untested-platform" in se, so + se)
t("unsupported: nothing written in HOME", os.listdir(hl) == [], os.listdir(hl))

# 4. blocked
hb = home("blocked")
rc, j, so, se = step(["mind", "apply"], hb, ALTA_PLATFORM_OS="macos")
t("blocked: mind apply before machine, exit 4, missing [machine]",
  rc == 4 and j and j["status"] == "blocked" and j["missing"] == ["machine"] and "alta-step machine apply" in se, so + se)
t("blocked: nothing written in HOME (no lock, no marker)", os.listdir(hb) == [], os.listdir(hb))

# 5. mapping, against a fake alta-bootstrap
fake_eng = os.path.join(TMP, "engine")
shutil.copytree(os.path.join(ENGINE, "lib"), os.path.join(fake_eng, "lib"), ignore=shutil.ignore_patterns("__pycache__"))
os.makedirs(os.path.join(fake_eng, "scripts", "install"))
shutil.copy(STEP, os.path.join(fake_eng, "scripts", "install", "alta-step"))
shutil.copy(os.path.join(ENGINE, "scripts", "install", "alta-fresh-start"), os.path.join(fake_eng, "scripts", "install", "alta-fresh-start"))
FAKE = r'''#!/usr/bin/env python3
import json, os, sys, time
a = sys.argv[1:]
open(os.path.join(os.environ["HOME"], "boot.calls"), "a").write(json.dumps({"argv": a, "hosting": os.environ.get("ALTA_HOSTING"),
     "model": os.environ.get("ALTA_MODEL")}) + "\n")
case = os.environ.get("FAKE_CASE", "ok")
if "--secrets-stdin" in a:
    got = [json.loads(l) for l in sys.stdin.read().splitlines() if l.strip()]
    vals = [g["value"] for g in got]
    open(os.path.join(os.environ["HOME"], "boot.secrets"), "a").write(json.dumps({"names": [g["name"] for g in got],
         "lengths": [len(v) for v in vals], "in_env": any(v in x for v in vals for x in os.environ.values()),
         "in_argv": any(v in x for v in vals for x in a)}) + "\n")
if case == "slow":
    print("  OK    H1 first line", file=sys.stderr, flush=True)
    go = os.path.join(os.environ["HOME"], "go")
    for _ in range(100):
        if os.path.exists(go):
            break
        time.sleep(0.05)
    print("  OK    H2 second line", file=sys.stderr, flush=True)
    case = "ok"
if case == "long":   # a part that runs a program of its own (brew, npm), then goes on for a while
    import subprocess
    kid = subprocess.Popen(["/bin/sleep", "60"])
    open(os.path.join(os.environ["HOME"], "boot.pids"), "w").write(f"{os.getpid()} {kid.pid}")
    print("  OK    H1 first line", file=sys.stderr, flush=True)
    kid.wait()
if case == "nojson":
    print("Traceback: boom", file=sys.stderr); sys.exit(1)
rc = {"ok": 0, "diff": 0, "drift": 1, "need": 1, "fail": 1, "busy": 75, "unsup": 65, "refused": 69}[case]
need = [{"key": "slug", "question": "Owner slug"}] if case == "need" else []
s = {"diff": 2 if case in ("diff", "drift") else 0, "fail": 1 if case in ("fail", "unsup") else 0, "warn": 0}
print("human line", file=sys.stderr)
print(json.dumps({"tool": "alta-bootstrap", "mode": a[0], "status": "x", "exit": rc, "need": need[0] if need else None,
                  "needs": need, "ask": [], "summary": s, "steps": [{"kind": "DIFF", "where": "S4", "text": "t"}]}))
sys.exit(rc)
'''
fb = os.path.join(fake_eng, "scripts", "install", "alta-bootstrap")
open(fb, "w").write(FAKE)
os.chmod(fb, 0o755)
FSTEP = os.path.join(fake_eng, "scripts", "install", "alta-step")
hm = home("mapping")


def calls():
    p = os.path.join(hm, "boot.calls")
    return [json.loads(l) for l in open(p)] if os.path.exists(p) else []


def mk(name):
    return os.path.join(hm, ".local", "state", "alta", "steps", name + ".json")


cases = (("plan", "ok", "ok", 0), ("plan", "diff", "diff", 0), ("check", "drift", "drift", 1), ("plan", "need", "need", 3),
         ("check", "fail", "fail", 1), ("plan", "busy", "busy", 75), ("plan", "unsup", "unsupported", 5),
         ("plan", "refused", "fail", 1), ("plan", "nojson", "engine", 2))
for mode, case, want, code in cases:
    rc, j, so, se = step(["machine", mode], hm, script=FSTEP, ALTA_PLATFORM_OS="macos", FAKE_CASE=case)
    t(f"mapping: alta-bootstrap {case} ({mode}) -> status {want}, exit {code}",
      rc == code and j and j["status"] == want and j["exit"] == code and j["schema"] == "alta.step/1"
      and j["part"] == "machine" and j["mode"] == mode, so + se)
t("mapping: steps, needs and summary carried; the human report on stderr",
  step(["machine", "plan"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos", FAKE_CASE="need")[1]["need"]["key"] == "slug"
  and "human line" in step(["machine", "plan"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")[3])
c = calls()[-1]
t("mapping: every run is --part P --json --non-interactive, ALTA_HOSTING=later by default",
  c["argv"][:6] == ["plan", "--part", "machine", "--json", "--non-interactive"] + c["argv"][5:6] and "--yes" not in c["argv"]
  and c["hosting"] == "later", c)
t("mapping: plan wrote no marker", not os.path.exists(mk("machine")))
fresh_mk = lambda h: os.path.join(h, ".local", "state", "alta", "fresh-start.json")
t("clean start: plan writes no note", not os.path.exists(fresh_mk(hm)))
rc, j, so, se = step(["machine", "apply"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos", FAKE_CASE="fail")
note = json.load(open(fresh_mk(hm))) if os.path.exists(fresh_mk(hm)) else {}
t("clean start: machine apply notes a machine with no previous install clean before it writes (even if it then fails)",
  note.get("schema") == "alta.fresh-start/1" and note.get("status") == "done" and note.get("clean") is True
  and note.get("by") == "machine" and "backup" not in note and "clean start: no previous install" in se, (note, se))
t("apply failed: exit 1, no marker", rc == 1 and not os.path.exists(mk("machine")), so + se)
for os_ in ("linux", "macos"):
    hp = home("previous-" + os_)
    os.makedirs(os.path.join(hp, ".openclaw"), exist_ok=True)
    open(os.path.join(hp, ".openclaw", "openclaw.json"), "w").write("{}\n")
    rc, j, so, se = step(["machine", "apply"] + (["--untested-platform"] if os_ == "linux" else []), hp, script=FSTEP, ALTA_PLATFORM_OS=os_)
    t(f"clean start ({os_}): never noted over a previous install; the part still runs",
      not os.path.exists(fresh_mk(hp)) and rc == 0 and "a previous install is here" in se, se)
hl = home("hosted-linux")
rc, j, so, se = step(["machine", "apply", "--untested-platform"], hl, script=FSTEP, ALTA_PLATFORM_OS="linux")
t("clean start (linux, a hosted world: no base step): machine apply notes it", rc == 0 and os.path.exists(fresh_mk(hl)), se)
rc, j, so, se = step(["machine", "apply"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
mark = json.load(open(mk("machine"))) if os.path.exists(mk("machine")) else {}
t("apply ok: --yes passed, marker written (part, status ok, at)",
  rc == 0 and "--yes" in calls()[-1]["argv"] and mark.get("part") == "machine" and mark.get("status") == "ok" and mark.get("at"),
  so + se)
rc, j, so, se = step(["mind", "apply", "--model", "local"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("mind apply after machine: not blocked; --model local reaches the engine as ALTA_MODEL",
  rc == 0 and calls()[-1]["model"] == "local" and "--model" not in calls()[-1]["argv"], so + se)
t("apply ok: the marker keeps the inputs it was applied with (--model), and only those",
  json.load(open(mk("mind"))).get("inputs") == {"model": "local"} and mark.get("inputs") == {}, open(mk("mind")).read())
step(["mind", "apply", "--model", "local", "--slow", "keep"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
step(["mind", "apply", "--model", "local"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("a slow model of this computer kept by choice stays kept when mind is applied again with it",
  json.load(open(mk("mind"))).get("inputs") == {"model": "local", "slow": "keep"} and "--slow" not in calls()[-1]["argv"], open(mk("mind")).read())
step(["mind", "apply", "--model", "claude"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("another model: the choice goes with the model it was made for", json.load(open(mk("mind"))).get("inputs") == {"model": "claude"}, open(mk("mind")).read())
rc, j, so, se = step(["agents", "apply"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("agents apply without memory: blocked, missing [memory]", rc == 4 and j["missing"] == ["memory"], so)
rc, j, so, se = step(["modules", "plan", "--with", "rhythms", "--steps", "W"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("modules plan --with: passed through (plan is never blocked; missing listed)",
  rc == 0 and calls()[-1]["argv"][-4:] == ["--with", "rhythms", "--steps", "W"] and j["missing"] == ["agents"], so + se)
rc, j, so, se = step(["machine", "plan", "--untested-platform"], hm, script=FSTEP, ALTA_PLATFORM_OS="linux")
t("--untested-platform: a Linux host runs the part anyway", rc == 0 and j["status"] == "ok" and j["host"]["os"] == "linux", so + se)
rc, j, so, se = step(["list", "--json"], hm, script=FSTEP)
t("list: applied parts carry their marker", {p["id"]: bool(p["applied"]) for p in j["parts"]}
  == {"machine": True, "mind": True, "tools": False, "memory": False, "agents": False, "map": False, "modules": False, "upkeep": False}, so[-400:])
rc, j, so, se = step(["memory", "apply", "--embeddings", "openai"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("memory apply before the tools: blocked, missing [tools]", rc == 4 and j["missing"] == ["tools"], so)
step(["tools", "apply"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
rc, j, so, se = step(["memory", "apply", "--embeddings", "openai"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("memory apply: --embeddings reaches the engine as given, and the marker keeps it (the provider's word)",
  rc == 0 and calls()[-1]["argv"][-2:] == ["--embeddings", "openai"]
  and json.load(open(mk("memory"))).get("inputs") == {"embeddings": "openai"}, so + se)
rc, j, so, se = step(["memory", "apply", "--embeddings", "openai", "--rerank", "voyage"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("memory apply: --rerank reaches the engine as given, and the marker keeps it",
  rc == 0 and calls()[-1]["argv"][-4:] == ["--embeddings", "openai", "--rerank", "voyage"]
  and json.load(open(mk("memory"))).get("inputs") == {"embeddings": "openai", "rerank": "voyage"}, so + se)

# 5b. live report: the first line reaches the caller while the part still runs
go = os.path.join(hm, "go")
pr = subprocess.Popen([sys.executable, FSTEP, "machine", "plan"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                      env=env(hm, ALTA_PLATFORM_OS="macos", FAKE_CASE="slow"), stdin=subprocess.DEVNULL)
first = pr.stderr.readline()
alive = pr.poll() is None
open(go, "w").close()
pr.communicate(timeout=60)
t("live report: alta-step passes each report line on as it comes (first line seen, the part still running)",
  "H1 first line" in first and alive and pr.returncode == 0, first)
os.unlink(go)

# asked to stop (a cancelled install, a Terminal window closed): the part does not go on by itself


def gone(pid):
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return True
    # A child of a killed parent may stay a zombie where nothing reaps it (a container): it no longer runs.
    st = subprocess.run(["ps", "-o", "stat=", "-p", str(pid)], capture_output=True, text=True).stdout.strip()
    return not st or st.startswith("Z")


hs = home("stopped")
p = subprocess.Popen([sys.executable, FSTEP, "machine", "apply"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                     env=env(hs, ALTA_PLATFORM_OS="macos", FAKE_CASE="long"), stdin=subprocess.DEVNULL)
for line in p.stderr:
    if "first line" in line:
        break
pids = [int(x) for x in open(os.path.join(hs, "boot.pids")).read().split()]
p.send_signal(signal.SIGTERM)
so, se = p.communicate(timeout=30)
j = json.loads(so)
for _ in range(100):
    if all(gone(x) for x in pids):
        break
    time.sleep(0.05)
t("stopped: the part and the program it runs are stopped too", all(gone(x) for x in pids), pids)
t("stopped: status fail, said in a line, no marker", p.returncode == 1 and j["status"] == "fail" and "was stopped" in se
  and not os.path.exists(os.path.join(hs, ".local/state/alta/steps/machine.json")), so + se)

# 5c. secrets on standard input
SECRET = "123456789:AAstepstest-" + "z" * 24
lines = json.dumps({"name": "TELEGRAM_BOT_TOKEN", "value": SECRET}) + "\n"
p5 = subprocess.run([sys.executable, FSTEP, "agents", "plan", "--secrets-stdin"], input=lines, capture_output=True, text=True,
                    env=env(hm, ALTA_PLATFORM_OS="macos"), timeout=60)
sec = [json.loads(l) for l in open(os.path.join(hm, "boot.secrets"))] if os.path.exists(os.path.join(hm, "boot.secrets")) else []
t("--secrets-stdin: the engine gets them on its standard input (names, lengths), never in argv or env; none printed",
  p5.returncode in (0, 3) and sec and sec[-1]["names"] == ["TELEGRAM_BOT_TOKEN"]
  and sec[-1]["lengths"] == [len(SECRET)] and not sec[-1]["in_env"] and not sec[-1]["in_argv"]
  and "--secrets-stdin" in calls()[-1]["argv"] and SECRET not in p5.stdout + p5.stderr
  and SECRET not in open(os.path.join(hm, "boot.calls")).read(), p5.stdout + p5.stderr)
n = len(calls())
for bad, why in (("nope\n", "not JSON"), (json.dumps({"name": "GITLAB_TOKEN", "value": "glpat-VALUE"}) + "\n", "GITLAB_TOKEN"),
                 (json.dumps({"name": "TELEGRAM_BOT_TOKEN", "value": " "}) + "\n", "empty"),
                 (json.dumps({"name": "OPENAI_API_KEY", "value": "sk-" + "y" * 30}) + "\n", "OPENAI_API_KEY")):
    p6 = subprocess.run([sys.executable, FSTEP, "agents", "plan", "--secrets-stdin"], input=bad, capture_output=True, text=True,
                        env=env(hm, ALTA_PLATFORM_OS="macos"), timeout=60)
    t(f"--secrets-stdin refuses a bad line ({why}): usage, exit 64, the engine not run, no value echoed",
      p6.returncode == 64 and why in p6.stderr and "glpat-VALUE" not in p6.stdout + p6.stderr, p6.stderr)
t("--secrets-stdin: refused input runs nothing", len(calls()) == n)
rc, j, so, se = step(["agents", "plan"], hm, script=FSTEP, ALTA_PLATFORM_OS="macos")
t("without --secrets-stdin: the engine's standard input stays closed (nothing read)", "--secrets-stdin" not in calls()[-1]["argv"])

# 6. the real alta-bootstrap (read-only invocations)
hr = home("real")
for args, why in ((["plan"], "plan without --part (no whole run)"), (["apply", "--yes"], "apply without --part"),
                  (["check"], "check without --part"), (["plan", "--part", "everything"], "unknown part"),
                  (["plan", "--part", "machine", "--with", "rhythms"], "--with outside modules"),
                  (["plan", "--part", "machine", "--steps", "O1"], "a --steps id of another part"),
                  (["plan", "--part", "agents", "--steps", "O1"], "--steps on agents"),
                  (["install"], "the removed install verb"), (["plan", "--machine"], "the removed --machine")):
    rc, j, so, se = step(args + ["--non-interactive"], hr, script=BOOT, ALTA_PLATFORM_OS="macos")
    t(f"alta-bootstrap: {why} -> exit 64", rc == 64, (so + se)[-600:])
t("alta-bootstrap: the refusals wrote nothing", os.listdir(hr) == [], os.listdir(hr))
rc, j, so, se = step(["plan", "--part", "modules", "--with", "rhythms", "--json", "--non-interactive"], hr, script=BOOT,
                     ALTA_PLATFORM_OS="linux")
t("alta-bootstrap: a module this host is not listed for -> exit 65 before anything else",
  rc == 65 and j and any("rhythms" in s["text"] and "only on macos" in s["text"] for s in j["steps"]), (so + se)[-800:])
rc, j, so, se = step(["plan", "--part", "modules", "--with", "local-voice", "--json", "--non-interactive"], hr, script=BOOT,
                     ALTA_PLATFORM_OS="macos", ALTA_ARCH="x64")
t("alta-bootstrap: an arm64-only module on an Intel Mac -> exit 65", rc == 65, (so + se)[-800:])
t("alta-bootstrap: refused modules wrote nothing", os.listdir(hr) == [], os.listdir(hr))

shutil.rmtree(TMP, ignore_errors=True)
print(f"steps: {len(passed)} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
