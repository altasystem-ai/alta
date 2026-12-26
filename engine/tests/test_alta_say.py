#!/usr/bin/env python3
"""test_alta_say.py: scripts/run/alta-say against fake OpenAI and ElevenLabs APIs on the loopback,
in a temporary home. The key goes only in a header of the request, never in the output; paragraphs and [pause] make the
chunks; a failing API gives a FAIL line; check needs the key; `local` hands the text to tts-synth.sh. Offline. Exit 1 on any failure."""
import http.server
import json
import os
import subprocess
import sys
import tempfile
import threading
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SPEAK = HERE / "scripts/run/alta-say"
KEY = "sk-test-" + "k" * 40
seen = []
fails = 0


class Fake(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        seen.append({"path": self.path, "auth": self.headers.get("Authorization"), "xi": self.headers.get("xi-api-key"), **body})
        if (body.get("input") or body["text"]).startswith("BOOM"):
            self.send_response(400); self.end_headers(); self.wfile.write(b'{"error":"bad"}'); return
        self.send_response(200); self.send_header("Content-Type", "audio/pcm"); self.end_headers()
        self.wfile.write(b"\x01\x00" * 24000)   # one second of 24 kHz pcm

    def log_message(self, *a):
        pass


def ok(name, cond, detail=""):
    global fails
    print(("ok   " if cond else "FAIL ") + name + ("" if cond else f": {detail}"))
    fails += 0 if cond else 1


srv = http.server.HTTPServer(("127.0.0.1", 0), Fake)
threading.Thread(target=srv.serve_forever, daemon=True).start()
with tempfile.TemporaryDirectory() as home:
    env = {"PATH": os.environ.get("PATH", ""), "HOME": home, "GBRAIN_HOME": home, "OPENAI_SPEECH_URL": f"http://127.0.0.1:{srv.server_port}/v1", "ELEVENLABS_URL": f"http://127.0.0.1:{srv.server_port}/v1"}
    run = lambda *a, who="openai", said="": subprocess.run([sys.executable, "-I", str(SPEAK), who, *a], input=said, capture_output=True, text=True, env=env, timeout=60)
    txt = Path(home) / "in.txt"
    txt.write_text("Good morning. Three things today.\n\n[pause]\n\nFirst, the call at ten.\n", encoding="utf-8")
    r = run(str(txt), str(Path(home) / "out.wav"))
    ok("no key: FAIL, exit 1", r.returncode == 1 and "no OpenAI API key" in r.stdout, r.stdout)
    r = run("check")
    ok("check without a key: exit 1", r.returncode == 1, r.stdout)
    (Path(home) / ".gbrain").mkdir()
    (Path(home) / ".gbrain" / "config.json").write_text(json.dumps({"openai_api_key": KEY}), encoding="utf-8")
    out = Path(home) / "out.wav"
    r = run(str(txt), str(out), "--silence", "0.5")
    ok("speaks: exit 0, one line with the duration and the chunks", r.returncode == 0 and r.stdout.strip() == f"{out} duration=3s chunks=2", r.stdout + r.stderr)
    ok("two requests to /v1/audio/speech, pcm, the default model and voice",
       [s["path"] for s in seen] == ["/v1/audio/speech"] * 2 and all(s["response_format"] == "pcm" and s["model"] == "gpt-4o-mini-tts" and s["voice"] == "coral" for s in seen), seen)
    ok("the key only in the Authorization header", all(s["auth"] == f"Bearer {KEY}" for s in seen) and KEY not in r.stdout + r.stderr)
    with wave.open(str(out)) as w:
        # 2 s of speech, 0.5 s after the first paragraph twice ([pause]), 0.5 s after the last.
        ok("a 24 kHz mono wav with the silences", w.getframerate() == 24000 and w.getnchannels() == 1 and w.getnframes() == 24000 * 2 + 12000 * 3, w.getnframes())
    txt.write_text("BOOM\n", encoding="utf-8")
    r = run(str(txt), str(Path(home) / "bad.wav"))
    ok("the API refuses: FAIL with its status only", r.returncode == 1 and r.stdout.strip() == "FAIL the OpenAI API answered 400" and KEY not in r.stdout + r.stderr, r.stdout)
    # ElevenLabs: its own key, header, address and body, the same file.
    r = run("check", who="elevenlabs")
    ok("elevenlabs, check without a key: exit 1", r.returncode == 1 and "no ElevenLabs API key" in r.stdout, r.stdout)
    voice = Path(home) / ".config/alta/voice"
    voice.mkdir(parents=True)
    (voice / "elevenlabs.key").write_text(KEY + "\n", encoding="utf-8")
    txt.write_text("Good morning.\n", encoding="utf-8"); seen.clear()
    r = run(str(txt), str(out), who="elevenlabs")
    ok("elevenlabs speaks", r.returncode == 0 and r.stdout.strip() == f"{out} duration=1s chunks=1", r.stdout + r.stderr)
    ok("elevenlabs: its address, pcm at 24 kHz, the key in xi-api-key only", len(seen) == 1 and seen[0]["path"] == "/v1/text-to-speech/JBFqnCBsd6RMkjVDRZzb?output_format=pcm_24000"
       and seen[0]["xi"] == KEY and seen[0]["auth"] is None and seen[0]["model_id"] == "eleven_multilingual_v2" and KEY not in r.stdout + r.stderr, seen)
    seen.clear()
    r = run("-", str(out), who="elevenlabs", said="Read on standard input.\n")
    ok("- reads the text on standard input", r.returncode == 0 and [s["text"] for s in seen] == ["Read on standard input."], r.stdout + r.stderr)
    r = run("-", str(out), said=" \n")
    ok("no text: FAIL", r.returncode == 1 and "the text is empty" in r.stdout, r.stdout)
    # The voice of this machine: tts-synth.sh of ~/.local/bin, found with the short search path of a service.
    seen.clear()
    r = run("-", str(out), who="local", said="Hello.")
    ok("local, not installed: FAIL", r.returncode == 1 and "not installed" in r.stdout, r.stdout)
    synth = Path(home) / ".local/bin/tts-synth.sh"
    synth.parent.mkdir(parents=True)
    synth.write_text('#!/bin/sh\n[ "$1" = check ] && { echo "OK tts-synth"; exit 0; }\ngrep -q BOOM "$1" && { echo "ERROR synthesis failed" >&2; exit 1; }\ncp "$1" "$2"; echo "$2 duration=1s chunks=1"\n', encoding="utf-8")
    synth.chmod(0o755)
    r = run("-", str(out), who="local", said="Hello.")
    ok("local speaks, and asks no API", r.returncode == 0 and out.read_text() == "Hello." and r.stdout.strip() == f"{out} duration=1s chunks=1" and not seen, r.stdout + r.stderr)
    r = run("-", str(out), who="local", said="BOOM")
    ok("local fails: its reason", r.returncode == 1 and "ERROR synthesis failed" in r.stdout, r.stdout)
    r = run("check", who="local")
    ok("local check", r.returncode == 0 and "OK tts-synth" in r.stdout, r.stdout)
    r = run(str(txt), str(out), who="someone")
    ok("a provider it does not know: exit 2", r.returncode == 2, r.returncode)
    r = run(str(txt))
    ok("usage: exit 2", r.returncode == 2, r.returncode)
srv.shutdown()
print(f"END alta-say fail={fails}")
sys.exit(1 if fails else 0)
