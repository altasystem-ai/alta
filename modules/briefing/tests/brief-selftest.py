#!/usr/bin/env python3
"""brief-selftest.py: brief.py start and finish, offline: a temp HOME, the engine's own alta-output on this module's chart
($ALTA_ENGINE), and fake programs (alta-hook, the browser, rmapi, openclaw, the voice, a tablet's `deliver`). What Alta
refuses is sent back twice, then delivered with what is right; an audio brief whose channel is not connected yet leaves
once it is; what is done stays done. Exit 1 on any failure."""
import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENGINE = Path(os.environ.get("ALTA_ENGINE") or ROOT.parents[1] / "engine")
DAY = dt.date.today().isoformat()
FAILED = 0

HOOK = """#!/usr/bin/env python3
import json, os, sys
if sys.argv[1] == "run": print("Test brief"); sys.exit(0)
print(json.load(open(os.environ["FAKE_VALUES"])).get(sys.argv[3], ""))
"""
# One page, and one more for each PAGE written in it.
CHROME = """#!/usr/bin/env python3
import sys
pdf = next(a.split("=", 1)[1] for a in sys.argv if a.startswith("--print-to-pdf="))
html = open(sys.argv[-1][len("file://"):], encoding="utf-8").read()
open(pdf, "wb").write(b"%PDF-1.4\\n" + b"<< /Type /Page >>\\n" * (1 + html.count("PAGE")) + b"<< /Type /Pages >>\\n")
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
    def __init__(self, folder, preferences=None, **values):
        self.home = Path(folder)
        self.bin = self.home / ".local/bin"
        self.bin.mkdir(parents=True)
        for name, text in {"alta-hook": HOOK, "chrome": CHROME, "rmapi": LOGGED, "openclaw": LOGGED, "voice": VOICE}.items():
            (self.bin / name).write_text(text)
            (self.bin / name).chmod(0o755)
        self.values = self.home / "values.json"
        self.values.write_text(json.dumps({"delivery_target": "remarkable", "journal_folder": "/Journal", **values}))
        self.log = self.home / "calls.jsonl"
        self.dir = self.home / ".local/share/morning-briefing" / DAY
        if preferences:
            p = self.home / ".local/share/alta/preferences/briefing.md"
            p.parent.mkdir(parents=True)
            p.write_text(f"---\n{json.dumps(preferences)}\n---\n")
        # The module as it is installed: its collect is a fake, a tablet's module lies beside it.
        self.module = self.home / "modules/briefing"
        shutil.copytree(ROOT, self.module, ignore=shutil.ignore_patterns("tests", "__pycache__"))
        (self.module / "briefing-collect.sh").write_text('print -r -- "asked:$BRIEF_SECTIONS." > $HOME/inputs.md; print -r -- $HOME/inputs.md\n')
        record = self.home / ".local/state/alta/charts/briefing/release.json"
        record.parent.mkdir(parents=True)
        record.write_text(json.dumps({"folder": str(self.module)}))
        self.env = {**os.environ, "HOME": str(self.home), "XDG_STATE_HOME": "", "ALTA_HOOK": str(self.bin / "alta-hook"), "ALTA_RMAPI": str(self.bin / "rmapi"),
                    "ALTA_OUTPUT": str(ENGINE / "scripts/run/alta-output"),
                    "ALTA_CHROME": str(self.bin / "chrome"), "BRIEF_VOICE": str(self.bin / "voice"), "FAKE_VALUES": str(self.values), "FAKE_LOG": str(self.log)}

    def write(self, **sections):
        """What the agent does: `alta-output start` says the file, it writes its sections there."""
        r = subprocess.run([self.env["ALTA_OUTPUT"], "start", "briefing", "morning"], env=self.env, capture_output=True, text=True, timeout=60)
        named = re.search(r"to (/\S+\.json)$", r.stdout, re.M)
        if not named:
            sys.exit(f"FAIL alta-output start names no file: {(r.stdout + r.stderr)[-400:]}")
        path = Path(named.group(1))
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({"sections": sections}))

    def brief(self, what, kind="morning"):
        r = subprocess.run([sys.executable, "-I", str(self.module / "brief.py"), what, kind], env=self.env, capture_output=True, text=True, timeout=120)
        return r.returncode, r.stdout + r.stderr

    def calls(self, name, verb):
        lines = self.log.read_text().splitlines() if self.log.exists() else []
        return [c for c in map(json.loads, lines) if c[0] == name and verb in c[1:3]]


FOCUS = {"text": "What the day holds."}


def page(folder):
    m = Machine(folder)
    m.write(focus=FOCUS)
    code, out = m.brief("finish")
    check("a page put in the cloud is not said to be on the tablet", "in the reMarkable cloud" in out and "delivered to remarkable" not in out, out)
    check("the page goes to the folder chosen", code == 0 and "WRITTEN OK" in out and m.calls("rmapi", "put")[0][-1] == "/Journal", out)
    check("without an audio brief, none is sent", "AUDIO NONE" in out and not m.calls("openclaw", "send"), out)
    code, out = m.brief("start")
    check("asked again the same day, nothing is written", code == 0 and out.startswith("ALREADY"), out)
    m.brief("finish")
    check("nor delivered twice", len(m.calls("rmapi", "put")) == 1)


def sections(folder):
    m = Machine(folder, {"editions": {"morning": {"sections": ["agenda", "focus"]}}})
    code, out = m.brief("start")
    check("only what the owner keeps is gathered", code == 0 and "asked: agenda focus ." in out, out)
    check("and the command that says what to write is given whole", f"WRITE {m.env['ALTA_OUTPUT']} start briefing morning" in out, out)


def refused(folder):
    m = Machine(folder)
    code, out = m.brief("finish")
    check("nothing written, nothing delivered", code == 1 and "WRITTEN FAIL" in out and not m.calls("rmapi", "put"), out)
    (m.dir / "done.json").unlink()
    m.write(focus={"text": "PAGE " * 6})
    for n in (1, 2):
        code, out = m.brief("finish")
        check(f"too long, refused ({n})", code == 1 and "7 pages, 4 allowed" in out and not m.calls("rmapi", "put"), out)
    code, out = m.brief("finish")
    check("after two refusals it goes as it is", code == 0 and len(m.calls("rmapi", "put")) == 1, out)


def tablet(folder):
    m = Machine(folder, delivery_target="pad")
    m.write(focus=FOCUS)
    code, out = m.brief("finish")
    check("a tablet whose module is not there is said", code == 1 and "its module is not installed" in out, out)
    pad = m.home / "modules/pad"
    pad.mkdir()
    (pad / "chart.json").write_text(json.dumps({"extensions": {"ai.altasystem.engine": {"package": {"module": {"provides": {"deliver": 1}, "files": {"deliver": "pad-deliver"}}}}}}))
    (pad / "pad-deliver").write_text(LOGGED + 'print("there")\n')
    (pad / "pad-deliver").chmod(0o755)
    code, out = m.brief("finish")
    put = m.calls("pad-deliver", "put")
    check("once it is, the page goes through it", code == 0 and len(put) == 1 and put[0][3:] == ["/Journal", "Test brief"], out)


def audio(folder):
    m = Machine(folder, audio_channel="telegram", audio="openai")
    m.write(focus=FOCUS)
    code, out = m.brief("finish")
    check("a channel not connected yet holds only the audio brief", code == 1 and "WRITTEN OK" in out and "AUDIO FAIL telegram is not connected" in out, out)
    paired = m.home / ".local/state/alta/paired.json"
    paired.parent.mkdir(parents=True, exist_ok=True)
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


def unconfirmed(folder):
    """OpenClaw's own answers (docs/cli/message.md): exit 0 for a message it only kept."""
    kept = {"action": "send", "channel": "telegram", "payload": {"status": "delivery_queued", "delivered": False, "message": "Delivery is pending"}}
    part = {"ok": False, "deliveryStatus": "partial_failed", "error": {"message": "cut"}}
    for what, answer, exits in (("kept", kept, 0), ("left in part", part, 1)):
        m = Machine(Path(folder) / what.replace(" ", "-"), audio_channel="telegram", audio="openai")
        (m.bin / "openclaw").write_text(LOGGED + f"if 'send' in sys.argv: print({json.dumps(answer)!r}); sys.exit({exits})\n")
        paired = m.home / ".local/state/alta/paired.json"
        paired.parent.mkdir(parents=True, exist_ok=True)
        paired.write_text(json.dumps({"telegram": {"who": "12345"}}))
        m.write(focus=FOCUS)
        for n in (1, 2):
            code, out = m.brief("finish")
            check(f"an audio brief {what} is not said to be sent ({n})", code == 1 and "AUDIO FAIL telegram did not confirm it" in out, out)
        check(f"nor sent again when {what}", len(m.calls("openclaw", "send")) == 1)
        notes = (m.home / ".openclaw/workspace/memory" / f"{DAY}.md").read_text()
        check(f"and the agent's notes say so when {what}", "audio brief: telegram did not confirm it" in notes, notes)


def midnight(folder):
    """Started yesterday, finished today: it is yesterday's brief, and today's is still to be made."""
    m = Machine(folder)
    m.brief("start")
    m.write(focus=FOCUS)
    before = (dt.date.today() - dt.timedelta(days=1)).isoformat()
    made = m.home / ".local/share/alta/output/briefing"
    for day in (m.dir, made / DAY):
        day.rename(day.with_name(before))
    marks = [m.dir.parent / "started", made / ".morning.started"]
    for mark in marks:
        mark.write_text(before + "\n")
    code, out = m.brief("finish")
    check("finished after midnight, it is kept on the day it was started", code == 0 and "WRITTEN OK" in out and (m.dir.with_name(before) / "done.json").exists() and not m.dir.exists(), out)
    for mark in marks:
        os.utime(mark, (0, 0))
    code, out = m.brief("start")
    check("the brief of the day after is made", "ALREADY" not in out and m.dir.exists(), out)


def away(folder):
    day = dt.date.today()
    dates = {"away_from": str(day), "away_until": str(day + dt.timedelta(days=2))}
    m = Machine(Path(folder) / "alone", audio_channel="telegram", audio="openai", **dates)
    (m.module / "away-collect.sh").write_text('print -r -- "from outside" > $HOME/inputs.md; print -r -- $HOME/inputs.md\n')
    memory = m.home / ".openclaw/workspace/MEMORY.md"
    memory.parent.mkdir(parents=True)
    memory.write_text("the work in progress")
    code, out = m.brief("start")
    check("away, the morning is the edition made for it", code == 0 and "start briefing away" in out and "from outside" in out, out)
    check("and what the agent remembers of the work stays out", "the work in progress" not in out, out)
    code, out = m.brief("start", "bedtime")
    check("away, there is no evening brief", code == 0 and out.startswith("ALREADY") and "WRITE " not in out, out)

    m = Machine(Path(folder) / "back", away_from=str(day - dt.timedelta(days=3)), away_until=str(day - dt.timedelta(days=1)))
    check("the day after, the usual brief is back by itself", "start briefing morning" in m.brief("start")[1])
    m = Machine(Path(folder) / "half", away_from=str(day))
    check("one date alone is no time away", "start briefing morning" in m.brief("start")[1])


for scene in (page, sections, refused, tablet, audio, unconfirmed, midnight, away):
    with tempfile.TemporaryDirectory(prefix="brief-selftest-") as home:
        scene(home)
sys.exit(1 if FAILED else 0)
