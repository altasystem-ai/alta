#!/usr/bin/env python3
"""rm-write-queue.py : queue agent handwriting additions to reMarkable docs during the day, apply them at night.

  add "<doc path>" "<line>" ["<line>" ...] [--color blue] [--reason "..."]   queue (never touches the tablet)
  list                                                                       show pending items
  apply [--quiet-min 45] [--report-dir DIR]                                  night run: apply pending items

apply skips a doc whose ModifiedClient is younger than --quiet-min minutes (the owner may be on it) and retries
next night. Each write goes through rm-append-lines.py --apply (backup, change check right before upload,
byte-for-byte verification). An item that could not be written is tried again the next nights, 3 times in all (a
night it is deferred is not one of them); one
whose upload went out but could not be verified is never written twice: it is FAILED at once, to be looked at.
Written doc IDs go to ~/.local/share/rm-watch/agent-writes.json so the watcher
ignores the agent's own change. With --report-dir DIR (or $RM_REPORT_DIR), apply also appends its results to
DIR/night-report-<date>.md (the night of <date>, local time); without either, results are only printed.
Prints one line per item: APPLIED | DEFERRED <reason> | FAILED <reason>, or EMPTY."""
import sys, os, json, subprocess, datetime, argparse, time, fcntl
H = os.path.expanduser
def find_rmapi():   # rmapi: config "rmapi" key, else PATH, else the XDG user bin dir
    import json as _j, shutil as _s
    try:
        p = _j.load(open(os.path.expanduser("~/.config/remarkable/config.json"))).get("rmapi")
    except (OSError, ValueError, AttributeError):
        p = None
    if isinstance(p, str) and p:
        return os.path.expanduser(p)
    # the XDG user bin dir ($XDG_BIN_HOME, default <home>/.local/bin) is where rmapi's own install puts it, and
    # launchd/cron PATHs miss it: checked after PATH (the 0.2.0 behaviour)
    xdg = os.path.join(os.environ.get("XDG_BIN_HOME") or os.path.join(os.path.expanduser("~"), ".local", "bin"), "rmapi")
    return _s.which("rmapi") or (xdg if os.access(xdg, os.X_OK) else "rmapi")
Q = H("~/.local/share/rm-write-queue/queue.json"); RM = find_rmapi()
APPEND = os.path.join(os.path.dirname(os.path.realpath(__file__)), "rm-append-lines.py")   # sibling of this file
AW = H("~/.local/share/rm-watch/agent-writes.json")
now = lambda: datetime.datetime.now().astimezone()
def load(): return json.load(open(Q)) if os.path.exists(Q) else []
def write(p, v):   # renamed into place: a run cut short never leaves half a file
    with open(p + ".tmp", "w") as f: json.dump(v, f, ensure_ascii=False, indent=1)
    os.replace(p + ".tmp", p)
def save(q): write(Q, q)
def text(b): return b.decode("utf-8", "replace") if isinstance(b, bytes) else b or ""
def append(it):
    """(written and verified, uploaded without a verification, what the append printed)."""
    try:
        r = subprocess.run([APPEND, it["doc"], *it["lines"], "--color", it["color"], "--apply"],
                           capture_output=True, text=True, timeout=900)
        code, out = r.returncode, r.stdout + r.stderr
    except subprocess.TimeoutExpired as e: code, out = 1, text(e.stdout) + text(e.stderr) + "\ntimed out"
    except OSError as e: code, out = 1, str(e)
    ok = code == 0 and "VERIFIED" in out
    return ok, not ok and "UPLOADING" in out and "rmapi put failed" not in out, out
def stat(doc):
    try: r = subprocess.run([RM, "stat", doc], capture_output=True, text=True, timeout=120)
    except (OSError, subprocess.TimeoutExpired): return None
    return json.loads(r.stdout) if r.returncode == 0 and r.stdout.strip().startswith("{") else None
def report(lines, rdir):
    if not rdir:
        return
    d = now(); day = (d - datetime.timedelta(hours=12)).strftime("%Y-%m-%d")   # night of <day>
    os.makedirs(H(rdir), exist_ok=True)
    p = os.path.join(H(rdir), f"night-report-{day}.md")
    with open(p, "a") as f: f.write("\n## reMarkable writes (rm-write-queue)\n" + "\n".join(f"- {l}" for l in lines) + "\n")
ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["add", "list", "apply"]); ap.add_argument("args", nargs="*")
ap.add_argument("--color", default="blue"); ap.add_argument("--reason", default=""); ap.add_argument("--quiet-min", type=int, default=45)
ap.add_argument("--report-dir", default=os.environ.get("RM_REPORT_DIR", ""))
a = ap.parse_args()
os.makedirs(os.path.dirname(Q), exist_ok=True)
lock = open(Q + ".lock", "w"); fcntl.flock(lock, fcntl.LOCK_EX)
q = load()
if a.cmd == "add":
    if len(a.args) < 2: sys.exit("usage: add <doc> <line> [...]")
    q.append({"doc": a.args[0], "lines": a.args[1:], "color": a.color, "reason": a.reason,
              "added": now().isoformat(timespec="minutes"), "status": "pending", "tries": 0})
    save(q); print("QUEUED", a.args[0], len(a.args) - 1, "line(s)")
elif a.cmd == "list":
    p = [i for i in q if i["status"] == "pending"]
    print("EMPTY" if not p else "\n".join(f'{i["added"]} {i["doc"]}: {" / ".join(i["lines"])}' for i in p))
else:
    pend = [i for i in q if i["status"] == "pending"]
    if not pend: print("EMPTY"); sys.exit(0)
    out = []; written = set()   # docs this run already wrote: their fresh ModifiedClient is our own edit, not the owner's
    for it in pend:
        st = stat(it["doc"])
        if not st:   # not in the cloud, or the cloud not reached: rmapi does not tell them apart
            it["tries"] += 1; msg = f'FAILED {it["doc"]}: document not found'
            if it["tries"] >= 3: it["status"] = "failed"
        else:
            mod = datetime.datetime.fromisoformat(st["ModifiedClient"].replace("Z", "+00:00"))
            age = (datetime.datetime.now(datetime.timezone.utc) - mod).total_seconds() / 60
            if age < a.quiet_min and it["doc"] not in written: msg = f'DEFERRED {it["doc"]}: edited {age:.0f} min ago'
            else:
                it["tries"] += 1; ok, unsure, said = append(it)
                if ok or unsure:
                    aw = json.load(open(AW)) if os.path.exists(AW) else {}
                    aw[st["ID"]] = time.time(); os.makedirs(os.path.dirname(AW), exist_ok=True); write(AW, aw)
                if ok:
                    it["status"] = "applied"; it["applied"] = now().isoformat(timespec="minutes"); written.add(it["doc"])
                    msg = f'APPLIED {it["doc"]}: {" / ".join(it["lines"])}'
                else:
                    tail = said.strip().splitlines()[-1:] or ["?"]
                    msg = f'FAILED {it["doc"]}: {"uploaded, not verified, " if unsure else ""}{tail[0]}'
                    if unsure or it["tries"] >= 3: it["status"] = "failed"
        print(msg); out.append(msg); save(q)
    report(out, a.report_dir)
