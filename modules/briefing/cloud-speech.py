#!/usr/bin/env python3
"""cloud-speech.py: turn a long text into one audio file with an online voice, for the audio briefs whose value `audio`
names one. The text goes to that provider's API; nothing else does.

Usage:
  cloud-speech.py openai|elevenlabs <in.txt> <out.ogg|out.opus|out.mp3|out.wav> [--silence 0.5] [--voice <voice>] [--model <model>]
  cloud-speech.py openai|elevenlabs check    read-only, no network: the key is set, ffmpeg is there

The same contract as tts-synth.sh (module local-tts): plain text, paragraphs separated by blank lines, a line "[pause]"
adds a longer silence (2x), a paragraph longer than the API's limit is split on sentences; prints
"<out> duration=<s>s chunks=<n>" and exits 0, else a FAIL line and exit 1 (2: usage).

The key is the one the sign-in of that provider keeps: `alta-memory-key set openai` (openai_api_key in
${GBRAIN_HOME:-~}/.gbrain/config.json), `alta-voice-key set elevenlabs` (${XDG_CONFIG_HOME:-~/.config}/alta/voice/elevenlabs.key).
It is read here, sent only as a header of the request, and never printed, logged, passed to another program or written
anywhere. OPENAI_SPEECH_URL and ELEVENLABS_URL (tests only) replace the base URL of the API.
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
import urllib.parse
import urllib.request
import wave
from pathlib import Path

RATE = 24000                 # both APIs give raw pcm: 24 kHz, 16-bit, mono
FFMPEG = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"


def fail(msg, code=1):
    print(f"FAIL {msg}")
    sys.exit(code)


def usable(k):
    return k.strip() if isinstance(k, str) and 20 <= len(k.strip()) <= 200 and " " not in k.strip() else None


def openai_key():
    base = (os.environ.get("GBRAIN_HOME") or "").strip() or str(Path.home())
    return json.loads((Path(base) / ".gbrain" / "config.json").read_text(encoding="utf-8")).get("openai_api_key")


def elevenlabs_key():
    base = (os.environ.get("XDG_CONFIG_HOME") or "").strip() or str(Path.home() / ".config")
    return (Path(base) / "alta/voice/elevenlabs.key").read_text(encoding="utf-8")


def openai_request(key, text, voice, model):
    base = os.environ.get("OPENAI_SPEECH_URL", "https://api.openai.com/v1").rstrip("/")
    return f"{base}/audio/speech", {"Authorization": f"Bearer {key}"}, {"model": model, "voice": voice, "input": text, "response_format": "pcm"}


def elevenlabs_request(key, text, voice, model):
    base = os.environ.get("ELEVENLABS_URL", "https://api.elevenlabs.io/v1").rstrip("/")
    return f"{base}/text-to-speech/{urllib.parse.quote(voice, safe='')}?output_format=pcm_{RATE}", {"xi-api-key": key}, {"text": text, "model_id": model}


# `max`: characters in one request, under the API's own limit (4096, and 10000 for eleven_multilingual_v2).
PROVIDERS = {
    "openai": {"name": "OpenAI", "key": openai_key, "request": openai_request, "max": 4000, "voice": "coral", "model": "gpt-4o-mini-tts"},
    # George, one of the voices every ElevenLabs account has; the model speaks the language of the text.
    "elevenlabs": {"name": "ElevenLabs", "key": elevenlabs_key, "request": elevenlabs_request, "max": 9000, "voice": "JBFqnCBsd6RMkjVDRZzb", "model": "eleven_multilingual_v2"},
}


def read_key(p):
    try:
        return usable(p["key"]())
    except (OSError, ValueError, AttributeError):
        return None


def chunks(text, limit):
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
        while len(para) > limit:
            cut = max(para.rfind(". ", 0, limit), para.rfind("! ", 0, limit), para.rfind("? ", 0, limit))
            cut = cut + 1 if cut > 0 else limit
            out.append((para[:cut].strip(), 1))
            para = para[cut:].strip()
        out.append((para, 1))
    return out


def speak(p, key, text, voice, model):
    url, auth, body = p["request"](key, text, voice, model)
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST", headers={"Content-Type": "application/json", **auth})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            # The API's answer may name the request; only its status is said.
            if e.code in (429, 500, 502, 503, 504) and attempt < 2:
                time.sleep(2 * (attempt + 1)); continue
            fail(f"the {p['name']} API answered {e.code}")
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt < 2:
                time.sleep(2 * (attempt + 1)); continue
            fail(f"the {p['name']} API cannot be reached ({e.__class__.__name__})")
    fail(f"the {p['name']} API did not answer")


def cmd_check(p):
    ok = True
    if read_key(p) is None:
        print(f"FAIL no {p['name']} API key"); ok = False
    else:
        print(f"OK {p['name']} API key set")
    if not (os.access(FFMPEG, os.X_OK)):
        print("FAIL ffmpeg not found"); ok = False
    sys.exit(0 if ok else 1)


def main(argv):
    p = PROVIDERS.get(argv[0]) if argv else None
    argv = argv[1:]
    if p and argv == ["check"]:
        cmd_check(p)
    if not p or len(argv) < 2 or argv[0].startswith("-"):
        print(__doc__.strip().split("\n\n")[1], file=sys.stderr); sys.exit(2)
    src, out = Path(argv[0]), Path(argv[1])
    opts = {"--silence": "0.5", "--voice": p["voice"], "--model": p["model"]}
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
    key = read_key(p)
    if key is None:
        fail(f"no {p['name']} API key")
    parts = chunks(src.read_text(encoding="utf-8"), p["max"])
    if not parts:
        fail("the text is empty")
    gap = b"\x00\x00" * int(RATE * silence)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "speech.wav"
        frames = 0
        with wave.open(str(wav), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
            for text, pause in parts:
                pcm = speak(p, key, text, opts["--voice"], opts["--model"])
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
