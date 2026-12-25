"""Two readings alta-map collect adds to the system map: the git activity of the OS repo (activity), and cheng, a
control that overacts (control_signals: the controller holds a lot AND the controlled phase stalls, both over 7 days,
from the local journals; no journal = not measured, nothing is guessed).
Stdlib only; no owner value lives here.
"""
import json
import os
import subprocess
import time
from datetime import datetime, timedelta


def git(repo, *args, timeout=10):
    try:
        r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True, timeout=timeout,
                           stdin=subprocess.DEVNULL)
        return r.stdout.strip() if r.returncode == 0 else None
    except (OSError, subprocess.SubprocessError):
        return None


def activity(repo, mods):
    """Git activity of the OS repo: HEAD, build/* branches (name, last commit time, subject) and the last commit
    time of each MANIFEST module's files. Read only; {} when the folder is not a git checkout."""
    if not repo or git(repo, "rev-parse", "--is-inside-work-tree") != "true":
        return {}
    out = {"head": git(repo, "rev-parse", "--short", "HEAD"), "branches": [], "modules": {}}
    # every ref, remote-tracking included: an engine install is a detached checkout that never merges locally
    n = git(repo, "rev-list", "--count", "--merges", "--since=7.days.ago", "--all")
    out["merges_7d"] = int(n) if n and n.isdigit() else None
    refs = git(repo, "for-each-ref", "--sort=-committerdate", "--format=%(refname:short)\t%(committerdate:iso-strict)\t%(subject)",
               "refs/heads/build/") or ""
    for line in refs.splitlines()[:12]:
        parts = line.split("\t", 2)
        if len(parts) == 3:
            out["branches"].append({"name": parts[0], "at": parts[1], "subject": parts[2][:120]})
    for mid, mm in (mods or {}).items():
        files = [f for f in (mm or {}).get("files") or [] if isinstance(f, str) and not f.startswith(("~", "/"))]
        if files:
            at = git(repo, "log", "-1", "--format=%cI", "--", *files)
            if at:
                out["modules"][mid] = at
    return out


CHENG_WINDOW_S = 7 * 86400
CHENG_DEFAULTS = {"gate_wait_days": 3, "gate_waiting": 2,          # Metal > Wood: build branches held at the gate
                  "over_budget_share": 0.25, "guardian_holds": 3,   # Water > Fire: Operator suppressed or held back
                  "busy_share": 0.3, "reviews_missed": 2,           # Fire > Metal: firefighting while reviews are missed
                  "heavy_low_ram": 3}                               # Wood > Earth: builds starving the memory
CHENG_PAIRS = (("Metal", "Wood", "Reviewer over Architect"), ("Water", "Fire", "Guardian over Operator"),
               ("Fire", "Metal", "Operator over Reviewer"), ("Wood", "Earth", "builds over the Daemon's memory"),
               ("Earth", "Water", "Daemon over Guardian"))


def read_jsonl(path, since_s, tail_bytes=4 << 20):
    """Records of a JSON-lines journal newer than since_s (ts_s, else an ISO ts), from the file's tail only. None when
    the file does not exist (not measured), [] when it has nothing in the window."""
    try:
        with open(path, "rb") as f:
            f.seek(0, 2)
            size = f.tell()
            f.seek(max(0, size - tail_bytes))
            raw = f.read().decode("utf-8", "replace")
    except OSError:
        return None
    out = []
    for line in raw.splitlines()[1 if size > tail_bytes else 0:]:
        try:
            r = json.loads(line)
        except ValueError:
            continue
        if not isinstance(r, dict):
            continue
        t = r.get("ts_s")
        if not isinstance(t, (int, float)) and isinstance(r.get("ts"), str):
            try:
                t = datetime.strptime(r["ts"], "%Y-%m-%dT%H:%M:%S%z").timestamp()
            except ValueError:
                t = None
        if isinstance(t, (int, float)) and t >= since_s:
            out.append(r)
    return out


def control_signals(life, reviewer_dir, act, autos, now_s=None, cfg=None):
    """Cheng (a control that overacts), per ke pair, over the last 7 days. A pair is `cheng` only when BOTH signals
    pass their limit: the controller's pressure (it holds a lot) and the controlled phase's stagnation (it stalls),
    so a strict but useful control is not flagged. `unmeasured` when a journal is missing: nothing is guessed.
    Journals (read only, counts only, never a message): <life>/pulse.jsonl (the pulse, every 15 min),
    <life>/guardian/actions.jsonl (Guardian ledger), <life>/operator/actions.jsonl, <reviewer_dir>/<date>/ (one per
    daily review), the OS repo's build/* branches and merges (git). Limits: CHENG_DEFAULTS, overridden by the
    "cheng" key of lifecycle.json."""
    now_s = now_s or time.time()
    lim = dict(CHENG_DEFAULTS, **{k: v for k, v in (cfg or {}).items() if k in CHENG_DEFAULTS and isinstance(v, (int, float))})
    since = now_s - CHENG_WINDOW_S
    pulse_p = os.path.join(life, "pulse.jsonl")
    pulses = read_jsonl(pulse_p, since)
    autos = [a for a in autos or [] if a.get("enabled")]
    stalled = lambda pred: [a for a in autos if pred(a) and a.get("state") in ("error", "warn")]
    out = []

    def sig(value, limit, text, src):
        return {"value": value, "limit": limit, "text": text, "src": src, "unit": "share" if text.startswith("share") else "count",
                "over": None if value is None else value >= limit}

    for ctl, ctd, who in CHENG_PAIRS:
        pr = st = None
        if (ctl, ctd) == ("Metal", "Wood"):
            br, merges = (act or {}).get("branches"), (act or {}).get("merges_7d")
            if br is not None and act:
                old = 0
                for b in br:
                    try:
                        if now_s - datetime.fromisoformat(b["at"]).timestamp() > lim["gate_wait_days"] * 86400:
                            old += 1
                    except (KeyError, ValueError, TypeError):
                        pass
                pr = sig(old, lim["gate_waiting"], "build branches waiting at the merge gate for more than %d days"
                         % lim["gate_wait_days"], "git: refs/heads/build/*")
            # stalls only when work is waiting and none passes: no build branch = nothing held, not a stall
            waiting = bool(br)
            st = sig(None if merges is None else (1 if merges == 0 and waiting else 0), 1,
                     "merges not readable (no git checkout)" if merges is None
                     else "no merge in 7 days while build branches wait" if merges == 0 and waiting
                     else "no build branch waiting" if not waiting else "%d merges in 7 days" % merges,
                     "git: rev-list --merges --all")
        elif (ctl, ctd) == ("Water", "Fire"):
            g = read_jsonl(os.path.join(life, "guardian", "actions.jsonl"), since)
            over = sum(1 for r in pulses or [] if ((r.get("escalation") or {}).get("budget") or {}).get("over"))
            holds = None if g is None else sum(1 for r in g if (r.get("verb") == "set-budget" and r.get("marker") == "DONE")
                                               or r.get("verb") == "defer" or (r.get("verb") == "veto-delete" and r.get("marker") == "REFUSE"))
            if pulses:
                share = round(over / len(pulses), 2)
                pr = sig(share, lim["over_budget_share"], "share of pulses with the Operator over budget (suppressed)"
                         + ("" if holds is None else "; %d Guardian holds (budget lowered, card deferred, delete refused)" % holds),
                         "lifecycle/pulse.jsonl, lifecycle/guardian/actions.jsonl")
                if holds is not None and holds >= lim["guardian_holds"]:
                    pr["over"] = True
            elif holds is not None:
                pr = sig(holds, lim["guardian_holds"], "Guardian holds (budget lowered, card deferred, delete refused)",
                         "lifecycle/guardian/actions.jsonl")
            bad = stalled(lambda a: a.get("agent") == "operator")
            st = sig(len(bad), 1, "Operator automations failing or overdue now", "automations")
        elif (ctl, ctd) == ("Fire", "Metal"):
            if pulses:
                busy = sum(1 for r in pulses if r.get("anomalies"))
                pr = sig(round(busy / len(pulses), 2), lim["busy_share"], "share of pulses with an open anomaly (the "
                         "Operator is firefighting)", "lifecycle/pulse.jsonl")
            if os.path.isdir(reviewer_dir):
                days = [(datetime.fromtimestamp(now_s) - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(1, 8)]
                missed = sum(1 for d in days if not os.path.isdir(os.path.join(reviewer_dir, d)))
                st = sig(missed, lim["reviews_missed"], "daily reviews missed in the last 7 days", "reviewer/<date>/")
        elif (ctl, ctd) == ("Wood", "Earth"):
            if pulses:
                hl = sum(1 for r in pulses if (r.get("vitals") or {}).get("heavy")
                         and any(str(x).startswith("ram-low") for x in r.get("anomalies") or []))
                pr = sig(hl, lim["heavy_low_ram"], "pulses with a heavy job running while RAM is low", "lifecycle/pulse.jsonl")
            bad = stalled(lambda a: a.get("agent") in (None, "main"))
            st = sig(len(bad), 1, "the Daemon's own automations (memory) failing or overdue now", "automations")
        state = "unmeasured" if not pr or not st or pr["over"] is None or st["over"] is None else \
            ("cheng" if pr["over"] and st["over"] else "ok")
        out.append({"controller": ctl, "controlled": ctd, "who": who, "state": state, "pressure": pr, "stagnation": st})
    return {"window_days": 7, "pulses": None if pulses is None else len(pulses), "pairs": out, "limits": lim}
