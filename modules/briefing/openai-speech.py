#!/usr/bin/env python3
"""openai-speech.py: turn a long text into one audio file with the OpenAI API, for the audio briefs read by an
OpenAI voice (the value `audio` is `openai`). The text goes to api.openai.com; nothing else does.

Usage:
  openai-speech.py <in.txt> <out.ogg|out.opus|out.mp3|out.wav> [--silence 0.5] [--voice coral] [--model gpt-4o-mini-tts]
  openai-speech.py check        read-only, no network: the key is set, ffmpeg is there

The same contract as tts-synth.sh (module local-tts): plain text, paragraphs separated by blank lines, a line "[pause]"
adds a longer silence (2x), a paragraph longer than the API's limit is split on sentences; prints
"<out> duration=<s>s chunks=<n>" and exits 0, else a FAIL line and exit 1 (2: usage).

The key is the one the sign-in `openai` keeps (alta-memory-key set openai): openai_api_key in
${GBRAIN_HOME:-~}/.gbrain/config.json. It is read here, sent only as the request's Authorization header, and never
printed, logged, passed to another program or written anywhere. OPENAI_SPEECH_URL (tests only) replaces the API's
base URL (default https://api.openai.com/v1).
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

BASE = os.environ.get("OPENAI_SPEECH_URL", "https://api.openai.com/v1").rstrip("/")
RATE = 24000                 # the API's pcm: 24 kHz, 16-bit, mono
MAX_CHARS = 4000             # the API takes 4096 characters at most
FFMPEG = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"


def fail(msg, code=1):
    print(f"FAIL {msg}")
    sys.exit(code)


def key_file():
    base = (os.environ.get("GBRAIN_HOME") or "").strip() or str(Path.home())
    return Path(base) / ".gbrain" / "config.json"


def read_key():
    try:
        k = json.loads(key_file().read_text(encoding="utf-8")).get("openai_api_key")
    except (OSError, ValueError):
        return None
    return k if isinstance(k, str) and 20 <= len(k) <= 200 and " " not in k else None


def chunks(text):
    """[(text, pause_after_factor)]: one per paragraph, a long one split on sentences."""
    out = []
    for para in re.split(r"\n\s*\n", text.strip()):
        para = para.strip()
        if not para:
            continue
        if para == "[pause]":
            if out:
                out[-1] = (out[-1][0], 2)
            continue
        para = re.sub(r"\s+", " ", para)
        while len(para) > MAX_CHARS:
            cut = max(para.rfind(". ", 0, MAX_CHARS), para.rfind("! ", 0, MAX_CHARS), para.rfind("? ", 0, MAX_CHARS))
            cut = cut + 1 if cut > 0 else MAX_CHARS
            out.append((para[:cut].strip(), 1))
            para = para[cut:].strip()
        out.append((para, 1))
    return out


def speak(key, text, voice, model):
    body = json.dumps({"model": model, "voice": voice, "input": text, "response_format": "pcm"}).encode()
    req = urllib.request.Request(f"{BASE}/audio/speech", data=body, method="POST",
                                 headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            # The API's answer may name the request; only its status is said.
            if e.code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(2 * (attempt + 1)); continue
            fail(f"the OpenAI API answered {e.code}")
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt < 2:
                time.sleep(2 * (attempt + 1)); continue
            fail(f"the OpenAI API cannot be reached ({e.__class__.__name__})")
    fail("the OpenAI API did not answer")


def cmd_check():
    ok = True
    if read_key() is None:
        print(f"FAIL no OpenAI API key (sign-in openai: alta-memory-key set openai)"); ok = False
    else:
        print("OK OpenAI API key set")
    if not (os.access(FFMPEG, os.X_OK)):
        print("FAIL ffmpeg not found"); ok = False
    sys.exit(0 if ok else 1)


def main(argv):
    if argv[:1] == ["check"]:
        cmd_check()
    if len(argv) < 2 or argv[0].startswith("-"):
        print(__doc__.strip().split("\n\n")[1], file=sys.stderr); sys.exit(2)
    src, out = Path(argv[0]), Path(argv[1])
    opts = {"--silence": "0.5", "--voice": "coral", "--model": "gpt-4o-mini-tts"}
    rest = argv[2:]
    while rest:
        if rest[0] not in opts or len(rest) < 2:
            print(f"unknown option {rest[0]}", file=sys.stderr); sys.exit(2)
        opts[rest[0]] = rest[1]; rest = rest[2:]
    try:
        silence = max(0.0, min(5.0, float(opts["--silence"])))
    except ValueError:
        print("--silence: seconds", file=sys.stderr); sys.exit(2)
    if out.suffix not in (".ogg", ".opus", ".mp3", ".wav"):
        fail("the output is .ogg, .opus, .mp3 or .wav", 2)
    key = read_key()
    if key is None:
        fail("no OpenAI API key (sign-in openai)")
    parts = chunks(src.read_text(encoding="utf-8"))
    if not parts:
        fail("the text is empty")
    gap = b"\x00\x00" * int(RATE * silence)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "speech.wav"
        frames = 0
        with wave.open(str(wav), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
            for text, pause in parts:
                pcm = speak(key, text, opts["--voice"], opts["--model"])
                w.writeframes(pcm + gap * pause)
                frames += len(pcm) // 2 + len(gap) // 2 * pause
        out.parent.mkdir(parents=True, exist_ok=True)
        if out.suffix == ".wav":
            shutil.copyfile(wav, out)
        else:
            codec = ["-c:a", "libmp3lame", "-b:a", "96k"] if out.suffix == ".mp3" else ["-c:a", "libopus", "-b:a", "48k"]
            r = subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(wav), *codec, str(out)], capture_output=True, text=True, timeout=300)
            if r.returncode != 0:
                fail(f"ffmpeg: {r.stderr.strip()[-200:]}")
    print(f"{out} duration={frames // RATE}s chunks={len(parts)}")


if __name__ == "__main__":
    main(sys.argv[1:])
