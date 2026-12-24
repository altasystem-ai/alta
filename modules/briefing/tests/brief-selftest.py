#!/usr/bin/env python3
"""brief-selftest.py: brief.py finish, offline: a temp HOME, fake programs (alta-hook, the browser, rmapi, openclaw and
the voice). What is too long is sent back twice, then delivered; a typed box is drawn once; an audio brief whose channel
is not connected yet leaves once it is; what is done stays done. Exit 1 on any failure."""
import datetime as dt
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DAY = dt.date.today().isoformat()
FAILED = 0

HOOK = """#!/usr/bin/env python3
import json, os, sys
if sys.argv[1] == "run": print("Test brief"); sys.exit(0)
print(json.load(open(os.environ["FAKE_VALUES"])).get(sys.argv[3], ""))
"""
# One page per <hr> and one more; a page less in the smaller type.
CHROME = """#!/usr/bin/env python3
import re, sys
pdf = next(a.split("=", 1)[1] for a in sys.argv if a.startswith("--print-to-pdf="))
html = open(sys.argv[-1][len("file://"):], encoding="utf-8").read()
n = html.count("<hr>") + 1 - ('<body class="compact">' in html)
open(pdf, "wb").write(b"%PDF-1.4\\n" + b"<< /Type /Page >>\\n" * max(n, 1) + b"<< /Type /Pages >>\\n")
"""
LOGGED = """#!/usr/bin/env python3
import json, os, sys
open(os.environ["FAKE_LOG"], "a").write(json.dumps([os.path.basename(sys.argv[0]), *sys.argv[1:]]) + "\\n")
"""
VOICE = """#!/usr/bin/env python3
import sys
open(sys.argv[2], "w").write("sound")
"""


def check(what, good, more=""):
    global FAILED
    print(f"{'ok' if good else 'FAIL'} {what}{'' if good else ': ' + str(more)[:400]}")
    FAILED += not good


class Machine:
    def __init__(self, folder, **values):
        self.home = Path(folder)
        self.bin = self.home / ".local/bin"
        self.bin.mkdir(parents=True)
        for name, text in {"alta-hook": HOOK, "chrome": CHROME, "rmapi": LOGGED, "openclaw": LOGGED, "voice": VOICE}.items():
            (self.bin / name).write_text(text)
            (self.bin / name).chmod(0o755)
        self.values = self.home / "values.json"
        self.values.write_text(json.dumps({"delivery_target": "remarkable", "journal_folder": "/Journal", "pages": "2", **values}))
        self.log = self.home / "calls.jsonl"
        self.dir = self.home / ".local/share/morning-briefing" / DAY
        self.dir.mkdir(parents=True)
        (self.dir / "summary.txt").write_text("What the day holds.")
        (self.dir / "speech.txt").write_text("Good morning.")

    def body(self, html):
        (self.dir / "body.html").write_text(html, encoding="utf-8")

    def brief(self, what):
        env = {**os.environ, "HOME": str(self.home), "ALTA_HOOK": str(self.bin / "alta-hook"), "ALTA_RMAPI": str(self.bin / "rmapi"),
               "ALTA_CHROME": str(self.bin / "chrome"), "BRIEF_VOICE": str(self.bin / "voice"), "FAKE_VALUES": str(self.values), "FAKE_LOG": str(self.log)}
        r = subprocess.run([sys.executable, "-I", str(ROOT / "brief.py"), what, "morning"], env=env, capture_output=True, text=True, timeout=120)
        return r.returncode, r.stdout + r.stderr

    def calls(self, name, verb):
        lines = self.log.read_text().splitlines() if self.log.exists() else []
        return [c for c in map(json.loads, lines) if c[0] == name and verb in c[1:3]]


def pages(folder):
    m = Machine(folder)
    m.body("<p>a</p><hr><p>b</p>")
    code, out = m.brief("finish")
    check("a brief of two pages goes to the folder chosen", code == 0 and "WRITTEN OK" in out and m.calls("rmapi", "put")[0][-1] == "/Journal", out)
    check("without an audio brief, none is sent", "AUDIO NONE" in out and not m.calls("openclaw", "send"), out)
    code, out = m.brief("start")
    check("asked again the same day, nothing is written", code == 0 and out.startswith("ALREADY"), out)
    m.brief("finish")
    check("nor delivered twice", len(m.calls("rmapi", "put")) == 1)


def too_long(folder):
    m = Machine(folder)
    m.body("<hr>" * 2)
    code, out = m.brief("finish")
    check("three pages that hold on two in the smaller type are delivered", code == 0 and "WRITTEN OK" in out, out)
    (m.dir / "done.json").unlink()
    m.log.unlink()
    m.body("<hr>" * 6)
    for n in (1, 2):
        code, out = m.brief("finish")
        check(f"too long, refused ({n})", code == 1 and "6 pages long, 2 at most" in out and not m.calls("rmapi", "put"), out)
    code, out = m.brief("finish")
    check("after two refusals it goes as it is", code == 0 and len(m.calls("rmapi", "put")) == 1, out)


def boxes(folder):
    m = Machine(folder)
    m.body('<ul class="ck"><li>\u2610 Call the bank</li><li>[ ] Pay</li></ul><p>Slept well? \u2610 yes</p>')
    m.brief("finish")
    html = (m.dir / "full.html").read_text(encoding="utf-8")
    check("a box typed before a thing to do is taken away", "<li>Call the bank</li><li>Pay</li>" in html, html[-300:])
    check("one in a sentence is drawn", 'Slept well? <span class="bx"></span> yes' in html, html[-300:])


def audio(folder):
    m = Machine(folder, audio_channel="telegram", audio="openai")
    m.body("<p>a</p>")
    code, out = m.brief("finish")
    check("a channel not connected yet holds only the audio brief", code == 1 and "WRITTEN OK" in out and "AUDIO FAIL telegram is not connected" in out, out)
    paired = m.home / ".local/state/alta/paired.json"
    paired.parent.mkdir(parents=True)
    paired.write_text(json.dumps({"telegram": {"who": "12345"}}))
    end = time.time() + 60
    while time.time() < end and "audio" not in (m.dir / "done.json").read_text():
        time.sleep(0.5)
    sent = m.calls("openclaw", "send")
    check("connected, it leaves by itself, once, to the owner", len(sent) == 1 and sent[0][sent[0].index("--target") + 1] == "12345", sent)
    code, out = m.brief("finish")
    check("then all is done", code == 0 and "AUDIO OK sent earlier today" in out and len(m.calls("openclaw", "send")) == 1, out)
    check("the owner's address is never printed", "12345" not in out)
    notes = (m.home / ".openclaw/workspace/memory" / f"{DAY}.md").read_text()
    check("the agent's notes hold one line about it", notes.count("Morning brief") == 1 and "What the day holds." in notes, notes)


for scene in (pages, too_long, boxes, audio):
    with tempfile.TemporaryDirectory(prefix="brief-selftest-") as home:
        scene(home)
sys.exit(1 if FAILED else 0)
