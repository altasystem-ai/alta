"""alta-library listen: the words of a public video or podcast episode, written on this machine.

alta-library listen <https url> --slug S [--title T] [--author A] [--max-minutes N] [--force] [--dry-run]
1. Takes the sound only, with yt-dlp, from a public page: no account, no cookie, no way around a protection. What asks
   for a sign-in, a payment or an age check is refused and said (REASON).
2. Transcribes it with whisper-cli and the model of the chart local-transcription: nothing is sent anywhere.
3. Deletes the sound, whatever happened, and keeps the text in parts of ten minutes: books/<slug>/chapters/, cited by
   the time they start at, and _sources/<slug>/source.json (address, title, who published it, when).
yt-dlp is installed the first time in a folder of its own (~/.local/share/alta-library/yt-dlp), from PyPI, and brought
up to date when that copy is over two weeks old: an old one stops working when a site changes.
Exit 0 ok, 1 error, 2 the recording cannot be read (REASON says why)."""
import datetime, fcntl, glob, ipaddress, json, os, re, shutil, subprocess, sys, tempfile, time
from urllib.parse import urlsplit

from alta_library.paths import LIBRARY

TOOL = os.path.expanduser("~/.local/share/alta-library/yt-dlp")
MODELS = os.path.expanduser("~/.local/share/alta/models/whisper")
FRESH_S = 14 * 24 * 3600
PART_S = 600
LINE = re.compile(r"^\[(\d+):(\d\d):(\d\d)\.\d+ --> [^\]]+\]\s*(.*)$")


class Unread(Exception):
    """The recording cannot be read: one line for the person."""


def program(name):
    for d in [os.path.expanduser("~/.local/bin"), *os.environ.get("PATH", "").split(os.pathsep), "/opt/homebrew/bin", "/usr/local/bin"]:
        p = os.path.join(d, name)
        if d and os.path.isfile(p) and os.access(p, os.X_OK):
            return p
    return None


def public_url(url):
    """The address when it is one of the public web, else None: https, a host name, no account in it."""
    try:
        u = urlsplit(url)
        host, port = (u.hostname or "").lower(), u.port
    except ValueError:
        return None
    if u.scheme != "https" or u.username or u.password or port not in (None, 443) or "." not in host or re.search(r"\s", url):
        return None
    if host.endswith((".local", ".internal", ".localhost", ".lan", ".home.arpa")):
        return None
    try:
        ipaddress.ip_address(host)
        return None
    except ValueError:
        return None if re.fullmatch(r"[0-9.]+", host) else url


def yt_dlp():
    """The yt-dlp of this command, installed or brought up to date when needed."""
    exe, stamp = os.path.join(TOOL, "bin", "yt-dlp"), os.path.join(TOOL, "updated")
    there = os.path.isfile(exe)
    if there and os.path.isfile(stamp) and time.time() - os.path.getmtime(stamp) < FRESH_S:
        return exe
    print(f"{'UPDATE' if there else 'INSTALL'} yt-dlp (from PyPI, in {TOOL})", flush=True)
    if not there:
        subprocess.run([sys.executable, "-I", "-m", "venv", TOOL], check=True, capture_output=True)
    r = subprocess.run([os.path.join(TOOL, "bin", "python"), "-I", "-m", "pip", "install", "--quiet", "--disable-pip-version-check",
                        "--upgrade", "yt-dlp[default]"], capture_output=True, text=True)
    if r.returncode == 0:
        with open(stamp, "w", encoding="utf-8"):
            pass
    elif not there:
        raise Unread("yt-dlp did not install: check the network")
    return exe


def sound(url, tmp, max_minutes):
    """(sound file, what the page says of it)."""
    argv = [yt_dlp(), "--ignore-config", "--no-playlist", "--no-cookies", "--no-cookies-from-browser", "--no-progress", "--no-cache-dir",
            "--max-filesize", "500M", "--match-filter", f"!is_live & duration <=? {max_minutes * 60}",
            "--format", "bestaudio[ext=m4a]/bestaudio[ext=mp3]/bestaudio/best", "--write-info-json",
            "--output", os.path.join(tmp, "sound.%(ext)s")]
    node = program("node")
    if node:
        argv += ["--js-runtimes", f"node:{node}"]
    r = subprocess.run([*argv, "--", url], capture_output=True, text=True, cwd=tmp)
    files = [f for f in glob.glob(os.path.join(tmp, "sound.*")) if not f.endswith((".json", ".part"))]
    if r.returncode or not files:
        said = r.stderr + r.stdout
        if re.search(r"sign in|log ?in\b|private video|members|\bage\b|cookies|premium|purchase", "\n".join(l for l in said.splitlines() if "ERROR" in l), re.I):
            raise Unread("the page asks for an account")
        if "does not pass filter" in said:
            raise Unread(f"a live, or longer than {max_minutes} minutes")
        last = [l for l in r.stderr.splitlines() if l.startswith("ERROR")]
        raise Unread(f"the sound could not be taken ({last[-1][7:140] if last else 'no sound on the page'})")
    info = {}
    try:
        with open(os.path.join(tmp, "sound.info.json"), encoding="utf-8") as f:
            info = json.load(f)
    except (OSError, ValueError):
        pass
    return files[0], info


def to_wav(src, tmp):
    wav = os.path.join(tmp, "voice.wav")
    ffmpeg, afconvert = program("ffmpeg"), "/usr/bin/afconvert"
    if ffmpeg:
        argv = [ffmpeg, "-nostdin", "-loglevel", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav]
    elif os.path.isfile(afconvert):
        argv = [afconvert, "-f", "WAVE", "-d", "LEI16@16000", "-c", "1", src, wav]
    else:
        raise Unread("no program to convert the sound (ffmpeg)")
    if subprocess.run(argv, capture_output=True).returncode or not os.path.isfile(wav):
        raise Unread("the sound could not be converted")
    return wav


def hearing():
    """(whisper-cli, model), or Unread."""
    exe, models = program("whisper-cli"), sorted(glob.glob(os.path.join(MODELS, "ggml-*.bin")))
    if not exe or not models:
        raise Unread("this machine does not transcribe yet: install the chart local-transcription")
    return exe, models[0]


def transcribe(wav, exe, model):
    """[(start in seconds, text)]"""
    r = subprocess.run([exe, "-m", model, "-f", wav, "-l", "auto", "-np"], capture_output=True, text=True)
    lines = []
    for l in r.stdout.splitlines():
        m = LINE.match(l.strip())
        if m and m.group(4).strip():
            lines.append((int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3)), m.group(4).strip()))
    if r.returncode or not lines:
        raise Unread("no words were heard")
    return lines


def clock(s):
    return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}"


def parts_of(lines):
    out = []
    for at, text in lines:
        n = at // PART_S
        if not out or out[-1][0] != n:
            out.append((n, []))
        out[-1][1].append((at, text))
    return [(said[0][0], "\n".join(f"[{clock(a)}] {t}" for a, t in said), sum(len(t.split()) for _, t in said)) for _, said in out]


def main(argv):
    if not argv or "-h" in argv or "--help" in argv:
        print(__doc__); return 0
    opts, pos, it = {}, [], iter(argv)
    for a in it:
        if a in ("--force", "--dry-run"): opts[a[2:]] = True
        elif a in ("--slug", "--title", "--author", "--max-minutes"): opts[a[2:]] = next(it, None)
        elif a.startswith("--"): print(f"FAIL unknown option {a}"); return 1
        else: pos.append(a)
    slug = opts.get("slug") or ""
    url = public_url(pos[0]) if len(pos) == 1 else None
    if not url or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug) or not re.fullmatch(r"[1-9]\d{0,3}", opts.get("max-minutes") or "240"):
        print("FAIL usage: alta-library listen <https address of a public page> --slug <kebab-case>"); return 1
    book, source = os.path.join(LIBRARY, "books", slug), os.path.join(LIBRARY, "_sources", slug)
    chapters = os.path.join(book, "chapters")
    if os.path.isfile(os.path.join(chapters, "INDEX.md")) and not opts.get("force"):
        print(f"OK {slug} already transcribed"); print("END"); return 0
    if opts.get("dry-run"):
        print(f"OK dry run: would transcribe {url} into books/{slug}/"); print("END"); return 0
    try:
        exe, model = hearing()   # before any download
        # One recording at a time on the machine, behind what the owner is doing.
        os.makedirs(LIBRARY, exist_ok=True)
        with open(os.path.join(LIBRARY, ".listen.lock"), "w", encoding="utf-8") as turn, tempfile.TemporaryDirectory(prefix="alta-listen-") as tmp:   # the sound goes with this folder
            fcntl.flock(turn, fcntl.LOCK_EX)
            os.nice(10)
            audio, info = sound(url, tmp, int(opts.get("max-minutes") or 240))
            print("LISTEN transcribing on this machine", flush=True)
            parts = parts_of(transcribe(to_wav(audio, tmp), exe, model))
    except Unread as e:
        print(f"REASON {e}"); print("END"); return 2
    title = " ".join(str(opts.get("title") or info.get("title") or slug).split())
    os.makedirs(chapters, exist_ok=True)
    for f in os.listdir(chapters):
        if re.fullmatch(r"\d{2,3}\.txt|INDEX\.md", f):
            os.remove(os.path.join(chapters, f))
    rows = []
    for n, (at, text, words) in enumerate(parts, 1):
        with open(os.path.join(chapters, f"{n:02d}.txt"), "w", encoding="utf-8") as f:
            f.write(text + "\n")
        rows.append(f"| {n} | From {clock(at)} | {clock(at)} | {n:02d}.txt | {words} | {words} |")
    total = sum(p[2] for p in parts)
    with open(os.path.join(chapters, "INDEX.md"), "w", encoding="utf-8") as f:
        f.write(f"# {title}: transcript\n\nSource format: sound, transcribed on this machine (names and numbers may be misheard) · chapters: {len(parts)} · words: {total}\n\n"
                "| # | Title | Cite as | File | Words | wc -w |\n|---|---|---|---|---|---|\n" + "\n".join(rows) + "\n")
    os.makedirs(source, exist_ok=True)
    day = str(info.get("upload_date") or "")
    with open(os.path.join(source, "source.json"), "w", encoding="utf-8") as f:
        json.dump({"slug": slug, "channel": "listen", "origin": url, "title": title, "author": opts.get("author") or "",
                   "published_by": info.get("uploader") or info.get("channel") or "", "published": f"{day[:4]}-{day[4:6]}-{day[6:]}" if re.fullmatch(r"\d{8}", day) else "",
                   "minutes": round((info.get("duration") or 0) / 60), "date": datetime.date.today().isoformat(),
                   "licence": "public recording, transcribed for this machine's notes only", "format": "transcript"}, f, ensure_ascii=False, indent=2)
    print(f"OK {slug} | {len(parts)} parts | {total} words | books/{slug}/chapters/INDEX.md")
    print("END")
    return 0
