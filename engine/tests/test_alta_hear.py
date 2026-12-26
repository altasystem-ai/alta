#!/usr/bin/env python3
"""test_alta_hear.py: scripts/run/alta-hear with a fake ffmpeg and a fake whisper-cli, in a temporary folder. The sound of a
video reaches whisper as a 16 kHz mono wav, the text comes out on one line, a silent video says so, a failure names its
program. Offline. Exit 1 on any failure."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HEAR = Path(__file__).resolve().parent.parent / "scripts/run/alta-hear"
fails = 0


def ok(name, cond, detail=""):
    global fails
    print(("ok   " if cond else "FAIL ") + name + ("" if cond else f": {detail}"))
    fails += 0 if cond else 1


with tempfile.TemporaryDirectory() as tmp:
    d = Path(tmp)
    log = d / "log"

    def program(name, body):
        p = d / name
        p.write_text(f"#!/bin/sh\necho {name} \"$@\" >> '{log}'\n{body}\n", encoding="utf-8")
        p.chmod(0o755)
        return str(p)

    program("ffmpeg", """case "$*" in
  *16000*) for last; do :; done; echo wav > "$last" ;;
  *) for last; do :; done; cat "$last" >&2; exit 1 ;;
esac""")
    whisper = program("whisper-cli", """[ -n "$BROKEN" ] && { echo "model refused" >&2; exit 3; }
while [ $# -gt 1 ]; do [ "$1" = -of ] && of=$2; shift; done
printf '%b' "$SAID" > "$of.txt" """)
    model, video = d / "model.bin", d / "clip with spaces.mp4"
    model.write_text("m")
    video.write_text("Stream #0:0: Video: h264\nStream #0:1: Audio: aac\n")
    base = {"PATH": f"{d}:/usr/bin:/bin", "SAID": " I have an idea.\\n It is a podcast.\\n"}
    run = lambda *a, **env: subprocess.run([sys.executable, "-I", str(HEAR), *a], capture_output=True, text=True, env={**base, **env}, timeout=60)
    args = ["--program", whisper, "--model", str(model)]
    r = run(*args, str(video))
    ok("a video: its words, on one line", r.returncode == 0 and r.stdout == "I have an idea. It is a podcast.\n", r.stdout + r.stderr)
    calls = log.read_text()
    ok("the sound is a 16 kHz mono wav, the language is heard", "-ar 16000 -ac 1" in calls and "-l auto" in calls and "sound.wav" in calls, calls)
    r = run(*args, str(video), SAID="")
    ok("nothing said: it says so", r.returncode == 0 and r.stdout == "[no word heard in this file]\n", r.stdout)
    silent = d / "silent.mp4"
    silent.write_text("Stream #0:0: Video: h264\n")
    r = run(*args, str(silent))
    ok("no sound: it says so", r.returncode == 0 and r.stdout == "[no sound in this file]\n", r.stdout + r.stderr)
    r = run(*args, str(model))
    ok("not a video: FAIL", r.returncode == 1 and "cannot read" in r.stderr, r.stderr)
    r = run(*args, str(video), BROKEN="1")
    ok("whisper fails: its reason", r.returncode == 1 and "FAIL whisper-cli: model refused" in r.stderr, r.stderr)
    r = run(*args, str(d / "gone.mp4"))
    ok("no file: FAIL", r.returncode == 1 and "the file is not there" in r.stderr, r.stderr)
    ok("usage: exit 2", run(str(video)).returncode == 2)
print(f"END alta-hear fail={fails}")
sys.exit(1 if fails else 0)
