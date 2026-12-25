#!/usr/bin/env python3
"""plaud-recent.py [today|<hours>] : the recent Plaud recordings, one line each (time, title, length), read with the
official command (`plaud recordings list --json`). `today` (default): since midnight, in the zone of TZ.
What it prints goes in a brief, so it never prints an answer of Plaud as it is:
- exit 0: the lines, fifteen at most and a last line when there are more, or nothing when there is no recording;
- exit 1: Plaud did not answer as expected. One line says why (a code, no text of Plaud), for the log, not the brief."""
import datetime as dt, json, os, re, signal, subprocess, sys

LIMIT, TIMEOUT = 15, float(os.environ.get("PLAUD_TIMEOUT") or 45)


def fail(why):
    print(why)
    sys.exit(1)


def read(start, end):
    cmd = ["plaud", "recordings", "list", "--json", "--start-date", str(start), "--end-date", str(end), "--limit", str(LIMIT + 1)]
    try:
        # its own group: at the time limit, what it started stops with it
        p = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, start_new_session=True)
    except OSError as e:
        fail(f"did not start ({e.__class__.__name__})")
    try:
        out, err = p.communicate(timeout=TIMEOUT)
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, signal.SIGKILL)
        p.wait()
        fail(f"no answer in {TIMEOUT:g} s")
    if p.returncode:
        code = re.search(rb"\[([A-Z_]{2,40})\]", err + out)
        fail(f"refused: {code.group(1).decode() if code else f'exit {p.returncode}'}")
    try:
        rows = json.loads(out)["recordings"]
        more = ["- (more recordings are not listed here)"] if len(rows) > LIMIT else []
        return [line(r) for r in rows[:LIMIT]] + more
    except (ValueError, KeyError, TypeError, AttributeError, OverflowError, OSError) as e:
        fail(f"answer not understood ({e.__class__.__name__})")


def line(r):
    at = dt.datetime.fromtimestamp(r["created_at_ms"] / 1000)
    name = " ".join(str(r.get("name") or "").split())[:120] or "(no title)"
    mins = round((r.get("duration_ms") or 0) / 60000)
    return f"- {at:%H:%M} {name}" + (f" ({mins} min)" if mins else "")


now = dt.datetime.now()
span = sys.argv[1] if len(sys.argv) > 1 else "today"
since = now.replace(hour=0, minute=0, second=0, microsecond=0) if span == "today" else now - dt.timedelta(hours=float(span))
text = "".join(f"{row}\n" for row in read(int(since.timestamp() * 1000), int(now.timestamp() * 1000)))
# in one write, whatever a title holds (half an emoji) and whatever the language of the machine
sys.stdout.buffer.write(text.encode("utf-8", "replace"))
