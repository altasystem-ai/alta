"""owner-voice: knows the owner's voice on this machine, and says of each line of a transcript whether it is theirs.

  owner-voice status                          what is known of the voice
  owner-voice learn <recording>               one take of the microphone: its speech is added to the voiceprint
  owner-voice learn-from <recording> <lines>  a recording where the owner's lines are known: the ones that agree are added
  owner-voice hear <recording> <lines>        for each line: owner, other or unsure
  owner-voice forget                          erases the voiceprint

<lines> is a JSON file: { "id": "<recording id>", "lines": [{ "at", "from", "to", "voice" }] }, times in seconds; `voice`
is the label the transcript gives, used only to group what may be one person. Every answer is one JSON line on stdout.

Only the voiceprint is kept (~/.local/share/alta/owner-voice/print.json, readable by the owner alone): numbers, from
which no sound can be made again. No recording is kept, nobody else's voice is ever written, nothing is sent anywhere.

A short sentence does not say who speaks. So a recording is read whole: the passages that are surely the owner's and
those that are surely not give, in that recording, what each voice sounds like there; every passage is then compared
with both. A line between the two is `unsure`, and nothing is ever attributed to the owner on `unsure`.
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

RATE = 16000
MODEL_NAME = "3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced"
DATA = Path(os.environ.get("ALTA_OWNER_VOICE_DATA") or Path.home() / ".local/share/alta/owner-voice")
MODEL = Path(os.environ.get("ALTA_OWNER_VOICE_MODEL") or Path.home() / f".local/share/alta/models/speaker/{MODEL_NAME}.onnx")
PRINT = DATA / "print.json"
STATE = DATA / "state.json"   # the counts of the voiceprint, for the pages: never the voiceprint

WINDOW = 6.0        # a passage is read in windows of this length
SHORT = 1.5         # under this, a passage says nothing of who speaks
EDGE = 0.25         # cut at each end of a line: the times of a transcript are not exact
SURE = 0.62         # against the voiceprint: surely the owner's
LIKELY = 0.50       # against the voiceprint: may be the owner's
NOT = 0.40          # against the voiceprint: surely somebody else's
APART = 0.15        # how much nearer to one voice of the recording than to the others
SEEDS = 15.0        # seconds of surely-the-owner speech a recording must hold before any line is the owner's
OWNER = 0.70        # the share of a line's speech that must be the owner's, with none that is somebody else's
OTHER = 0.85        # the share of a line's speech that must be somebody else's, with none that is the owner's
BRIEF = 5.0         # under this much speech, an owner line also needs a score of at least CLEAR
CLEAR = 0.60
TAKE = 12.0         # seconds of speech a take must hold: two windows at least, to hear a change of voice
READY = 60.0        # seconds of speech the voiceprint needs
APIECE = 3          # and how many takes or recordings it needs: one alone knows one room and one mood
SAME = 0.55         # two takes of one voice are at least this near
ONE = 0.50          # two windows of one take are at least this near, or it holds several voices
TAKES = 40          # the takes kept, the newest


def say(**answer):
    print(json.dumps(answer, ensure_ascii=False))


def die(why, code=1):
    say(ok=False, error=why)
    sys.exit(code)


# ---- vectors (numpy) ----

def unit(v):
    import numpy as np
    n = float(np.linalg.norm(v))
    return v / n if n else v


def mean(vectors, weights=None):
    import numpy as np
    return unit(np.average(np.stack(vectors), axis=0, weights=weights))


# ---- sound ----

def sound(path):
    """The recording as 16 kHz mono samples between -1 and 1, through ffmpeg."""
    import numpy as np
    r = subprocess.run([os.environ.get("ALTA_FFMPEG", "ffmpeg"), "-nostdin", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
                       capture_output=True, check=False)
    if not r.stdout:
        die("the recording could not be read")
    return np.frombuffer(r.stdout[: len(r.stdout) // 2 * 2], dtype="<i2").astype("float32") / 32768


def speech(x):
    """Where somebody speaks: (samples kept, how much louder the speech is than the rest, in dB)."""
    import numpy as np
    step = RATE // 50
    n = len(x) // step
    if n < 11:   # the 11 steps the smoothing below reads
        return x[:0], 0.0
    db = 20 * np.log10(np.sqrt((x[: n * step].reshape(n, step) ** 2).mean(axis=1)) + 1e-6)
    low, high = np.percentile(db, 10), np.percentile(db, 95)
    if high < -50:
        return x[:0], 0.0
    on = db > max(low + (high - low) * 0.35, -55)
    # A syllable is not cut off: what is within 100 ms of speech is kept with it.
    on = np.convolve(on, np.ones(11), "same") > 0
    return x[: n * step][np.repeat(on, step)], float(high - low)


class Ear:
    def __init__(self):
        if not MODEL.is_file():
            die("the voice model is not there: install the module owner-voice", 3)
        import sherpa_onnx
        self.x = sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(
            model=str(MODEL), num_threads=int(os.environ.get("ALTA_OWNER_VOICE_THREADS", "2"))))

    def __call__(self, x):
        import numpy as np
        s = self.x.create_stream()
        s.accept_waveform(RATE, x)
        s.input_finished()
        return unit(np.array(self.x.compute(s), dtype="float32"))


# ---- the voiceprint ----

def load():
    try:
        p = json.loads(PRINT.read_text())
        return p if p.get("schema") == "owner-voice.print/1" and p.get("model") == MODEL_NAME else None
    except (OSError, ValueError):
        return None


def write(path, value):
    DATA.mkdir(parents=True, exist_ok=True, mode=0o700)
    tmp = path.with_suffix(".tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(value, f)
    os.replace(tmp, path)


def save(p):
    write(PRINT, p)
    write(STATE, state(p))


def voice_of(p):
    """The one vector of the voiceprint: each take counts by its speech, up to a minute, and a take apart counts for nothing."""
    import numpy as np
    takes = p["takes"]
    v = [np.array(t["vector"], dtype="float32") for t in takes]
    w = [min(t["seconds"], 60.0) for t in takes]
    if len(v) >= 3:
        near = [float(np.median([float(a @ b) for j, b in enumerate(v) if j != i])) for i, a in enumerate(v)]
        keep = [i for i, n in enumerate(near) if n >= SAME - 0.1] or list(range(len(v)))
        v, w = [v[i] for i in keep], [w[i] for i in keep]
    return mean(v, w)


def state(p):
    takes = p["takes"] if p else []
    seconds = round(sum(t["seconds"] for t in takes), 1)
    return {"state": "none" if not takes else "ready" if seconds >= READY and len(takes) >= APIECE else "learning",
            "takes": sum(t["kind"] == "microphone" for t in takes), "seconds": seconds,
            "recordings": sum(t["kind"] == "recording" for t in takes), **({"at": p["at"]} if takes else {})}


def add(kind, vector, seconds, ident=None):
    p = load() or {"schema": "owner-voice.print/1", "model": MODEL_NAME, "takes": []}
    p["at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    p["takes"] = [t for t in p["takes"] if not (ident and t.get("id") == ident)]
    p["takes"].append({"kind": kind, **({"id": ident} if ident else {}), "seconds": round(seconds, 1), "at": p["at"], "vector": [round(float(x), 5) for x in vector]})
    p["takes"] = p["takes"][-TAKES:]
    save(p)
    return p


def windows(x):
    """The windows of a passage: whole ones, the last one taken from the end."""
    size = int(WINDOW * RATE)
    if len(x) <= size * 1.5:
        return [x]
    out = [x[i: i + size] for i in range(0, len(x) - size + 1, size)]
    if len(x) % size > size // 3:
        out.append(x[-size:])
    return out


# ---- commands ----

def status():
    p = load()
    say(ok=True, **state(p))


def learn(path):
    x, contrast = speech(sound(path))
    seconds = round(len(x) / RATE, 1)
    if contrast < 12:
        return say(ok=True, kept=False, why="noise", seconds=seconds)
    if seconds < TAKE:
        return say(ok=True, kept=False, why="short", seconds=seconds)
    ear = Ear()
    parts = [ear(w) for w in windows(x)]
    v = mean(parts)
    p = load()
    # Two by two: a mean of the take would already hold both voices.
    apart = any(float(a @ b) < ONE for i, a in enumerate(parts) for b in parts[:i])
    if apart or (p and p["takes"] and float(voice_of(p) @ v) < SAME - 0.1):
        return say(ok=True, kept=False, why="voices", seconds=seconds)
    p = add("microphone", v, seconds)
    say(ok=True, kept=True, seconds=seconds, **{"print": state(p)})


def read_lines(path):
    try:
        j = json.loads(Path(path).read_text())
        lines = [{"at": str(l["at"]), "from": float(l["from"]), "to": float(l["to"]), "voice": str(l.get("voice", ""))} for l in j["lines"]]
        return str(j["id"]), lines
    except (OSError, ValueError, KeyError, TypeError):
        die("the lines could not be read", 2)


def passages(ear, x, lines):
    """What was heard in each line: its windows, each with its seconds and its vector."""
    out = []
    for l in lines:
        a, b = l["from"], l["to"]
        if b - a > 2 * EDGE + SHORT:
            a, b = a + EDGE, b - EDGE
        s, _ = speech(x[max(0, int(a * RATE)): max(0, int(b * RATE))])
        out.append([(len(w) / RATE, ear(w)) for w in windows(s)] if len(s) >= SHORT * RATE else [])
    return out


def learn_from(path, lines_path):
    ident, lines = read_lines(lines_path)
    x = sound(path)
    ear = Ear()
    parts = [w for l in passages(ear, x, lines) for w in l if w[0] >= 3]
    if sum(s for s, _ in parts) < 20:
        return say(ok=True, kept=False, why="short", seconds=round(sum(s for s, _ in parts), 1))
    # A label may cover two persons: only what agrees with the greater part of it, and with what is already known, is learnt.
    p = load()
    known = voice_of(p) if p and p["takes"] else None
    centre = mean([v for _, v in parts], [s for s, _ in parts])
    for _ in range(5):
        keep = [(s, v) for s, v in parts if float(v @ centre) >= SAME]
        if not keep:
            break
        centre = mean([v for _, v in keep], [s for s, _ in keep])
    held, total = sum(s for s, _ in keep), sum(s for s, _ in parts)
    if held < 20 or held < 0.8 * total or (known is not None and float(known @ centre) < SAME):
        return say(ok=True, kept=False, why="voices", seconds=round(held, 1))
    p = add("recording", centre, held, ident)
    say(ok=True, kept=True, seconds=round(held, 1), **{"print": state(p)})


def judge(lines, heard, voice):
    """Who says each line: `[(who, score)]`, from the vectors of its windows."""
    import numpy as np
    flat = [(i, s, v, float(v @ voice)) for i, ws in enumerate(heard) for s, v in ws]
    seeds = [(s, v) for _, s, v, d in flat if d >= SURE and s >= 3]
    enough = sum(s for s, _ in seeds) >= SEEDS
    here = mean([v for _, v in seeds], [s for s, _ in seeds]) if enough else None
    # The other voices of this recording: under each label, what is surely not the owner's.
    others = []
    for label in {l["voice"] for l in lines}:
        far = [(s, v) for i, s, v, d in flat if lines[i]["voice"] == label and d < NOT and s >= 3]
        if sum(s for s, _ in far) >= 6:
            others.append(mean([v for _, v in far], [s for s, _ in far]))

    def window(s, v, d):
        x = max((float(v @ o) for o in others), default=None)
        h = float(v @ here) if here is not None else None
        if h is not None:
            gap = h - x if x is not None else APART
            if d >= LIKELY and h >= SURE and gap >= APART:
                return "owner"
            if (d < NOT and h < LIKELY) or (x is not None and x - h >= APART and x >= LIKELY and d < SURE):
                return "other"
            return "unsure"
        return "other" if d < NOT else "unsure"

    out = []
    for ws in heard:
        if not ws:
            out.append(("unsure", None))
            continue
        total = sum(s for s, _ in ws)
        score = round(sum(s * float(v @ voice) for s, v in ws) / total, 3)
        by = {"owner": 0.0, "other": 0.0, "unsure": 0.0}
        for s, v in ws:
            by[window(s, v, float(v @ voice))] += s
        if by["owner"] >= OWNER * total and by["other"] == 0 and (total >= BRIEF or score >= CLEAR):
            who = "owner"
        elif by["other"] >= OTHER * total and by["owner"] == 0:
            who = "other"
        else:
            who = "unsure"
        out.append((who, score))

    # A line too short to be heard alone follows its label only when nothing else is under that label here.
    for label in {l["voice"] for l in lines if l["voice"]}:
        rows = [i for i, l in enumerate(lines) if l["voice"] == label]
        said = {w: sum(sum(s for s, _ in heard[i]) for i in rows if out[i][0] == w) for w in ("owner", "other", "unsure")}
        total = sum(said.values())
        for w, against in (("owner", "other"), ("other", "owner")):
            if total >= 20 and said[against] == 0 and said[w] >= 0.9 * total:
                for i in rows:
                    if not heard[i]:
                        out[i] = (w, None)
    return out


def hear(path, lines_path):
    ident, lines = read_lines(lines_path)
    p = load()
    if state(p)["state"] != "ready":
        die("the owner's voice is not known yet", 4)
    x = sound(path)
    ear = Ear()
    heard = passages(ear, x, lines)
    verdicts = judge(lines, heard, voice_of(p))
    say(ok=True, id=ident, model=MODEL_NAME, print=p["at"],
        lines=[{"at": l["at"], "who": w, **({} if s is None else {"score": s})} for l, (w, s) in zip(lines, verdicts)])


def forget():
    PRINT.unlink(missing_ok=True)
    STATE.unlink(missing_ok=True)
    say(ok=True, **state(None))


COMMANDS = {"status": (status, 0), "learn": (learn, 1), "learn-from": (learn_from, 2), "hear": (hear, 2), "forget": (forget, 0)}

if __name__ == "__main__":
    name, args = (sys.argv[1] if len(sys.argv) > 1 else "status"), sys.argv[2:]
    if name in ("-h", "--help"):
        print(__doc__)
        sys.exit(0)
    if name not in COMMANDS or len(args) != COMMANDS[name][1]:
        die("usage: owner-voice status | learn <recording> | learn-from <recording> <lines> | hear <recording> <lines> | forget", 2)
    COMMANDS[name][0](*args)
