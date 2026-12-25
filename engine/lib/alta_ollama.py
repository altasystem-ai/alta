"""alta_ollama: the one `ollama serve` of a machine, and pulls that survive a server that is still starting.

Owner (macOS): the Alta LaunchAgent ai.altasystem.ollama (engine/launchagents, runs gbrain-local-ollama-serve.sh). Not
Homebrew's `brew services` job (homebrew.mxcl.ollama, sh.brew.ollama on newer Homebrew): the Alta job binds loopback
only, sets OLLAMA_NO_CLOUD, a short keep-alive and two loaded models at most (gbrain's embedder + chat model, memory
given back to WhisperX), and logs to ~/Library/Logs/ollama/; Homebrew's plist sets none of that and is rewritten by
`brew services`. Two KeepAlive jobs on one port is what broke the first memory run on fresh Macs: the mind step started
brew's job, the memory step loaded the Alta one next to it, launchd kept respawning the loser ("bind: address already
in use") and the first `ollama pull` met a server that was not settled. So both steps call ensure_serve(): Homebrew's
job is stopped and its plist archived (never deleted), the Alta job is written when missing and loaded. Linux keeps
Ollama's own system service (ollama.service, its installer's), unchanged here.

Before any pull: wait_ready() polls GET /api/version (bounded). pull() retries a failed `ollama pull` when the failure
is about the connection (refused, reset, EOF, the server not answering), with a growing pause, and says its percentage.
A download can stay on a bad connection for its whole length (640 MB at 250 KB/s for 13 min, then 5.2 GB in 76 s from the
same server, VM of 2026-12-25). Ollama changes a connection only when nothing comes at all; its own advice is to stop the
pull and start it again, which keeps what is downloaded. So pull() does it: under ALTA_PULL_SLOW for ALTA_PULL_SLOW_AFTER,
a new connection, at most NEW_CONNECTIONS times, each after twice the wait (a slow line loses a few seconds, no more).
server/exec/model-pull.mjs does the same with the same numbers.

Test knobs: ALTA_OLLAMA_URL (default http://127.0.0.1:11434), ALTA_OLLAMA_WAIT (s, 90), ALTA_OLLAMA_POLL (s, 1),
ALTA_OLLAMA_RETRIES (attempts, 3), ALTA_OLLAMA_RETRY_SLEEP (s, 5: first pause, doubled each time), ALTA_PULL_POLL,
ALTA_PULL_SLOW (KB/s, 2000), ALTA_PULL_SLOW_AFTER (s, 30).
Command line (the mind step's background download): python3 alta_ollama.py pull MODEL LOG [OLLAMA_BIN]
Python 3.9 compatible.
"""
import datetime
import json
import os
import random
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alta_platform as P  # noqa: E402

HOME = os.path.expanduser("~")
ENGINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JOB = "ai.altasystem.ollama"
BREW_JOBS = ("homebrew.mxcl.ollama", "sh.brew.ollama")   # Homebrew's `brew services` labels, old and new
CONNECTION = re.compile(r"connection refused|connection reset|could not connect|couldn't connect|dial tcp|"
                        r"\bEOF\b|broken pipe|server closed|no such host|i/o timeout|timed out|"
                        r"is it running|connect: |forcibly closed|context canceled", re.I)
NEW_CONNECTIONS = 4


def _f(name, default):
    try:
        return float(os.environ.get(name, "") or default)
    except ValueError:
        return float(default)


def url():
    return (os.environ.get("ALTA_OLLAMA_URL") or "http://127.0.0.1:11434").rstrip("/")


def version(timeout=3):
    """The server's version when GET /api/version answers, else None."""
    try:
        with urllib.request.urlopen(url() + "/api/version", timeout=timeout) as r:
            body = r.read(4096).decode("utf-8", "replace")
    except (urllib.error.URLError, OSError, ValueError):
        return None
    m = re.search(r'"version"\s*:\s*"([^"]*)"', body)
    return m.group(1) if m else None


def wait_ready(wait_s=None, poll=None, say=None):
    """Polls /api/version until it answers or wait_s passes; says the wait every ~10 s. True when it answered."""
    wait_s = _f("ALTA_OLLAMA_WAIT", 90) if wait_s is None else wait_s
    poll = _f("ALTA_OLLAMA_POLL", 1) if poll is None else poll
    t0 = time.time()
    told = t0
    while True:
        if version() is not None:
            return True
        now = time.time()
        if now - t0 >= wait_s:
            return False
        if say and now - told >= 10:
            say(f"waiting for Ollama to answer ({int(now - t0)} s)")
            told = now
        time.sleep(poll)


# ------------------------------------------------------------------ one owner (macOS)
def la_dir():
    return os.path.join(HOME, "Library", "LaunchAgents")


def plist_path():
    return os.path.join(la_dir(), JOB + ".plist")


def archive_dir():
    return os.path.join(HOME, ".local", "share", "archive", datetime.date.today().isoformat(), "ollama")


def foreign_jobs():
    """Homebrew's Ollama jobs on this Mac: loaded, or with a plist in ~/Library/LaunchAgents."""
    if P.NAME != "macos":
        return []
    return [j for j in BREW_JOBS if os.path.exists(os.path.join(la_dir(), j + ".plist")) or P.service_status(j)]


def retire_foreign():
    """Stops Homebrew's Ollama jobs and archives their plists (mode 600; `brew services` then lists ollama as none).
    Idempotent. [(label, archived path or "")]."""
    done = []
    for j in foreign_jobs():
        if P.service_status(j):
            P.service_unload(j)
        src = os.path.join(la_dir(), j + ".plist")
        dst = ""
        if os.path.exists(src):
            os.makedirs(archive_dir(), exist_ok=True)
            dst = os.path.join(archive_dir(), f"{j}-{time.strftime('%H%M%S')}.plist")
            shutil.move(src, dst)
            os.chmod(dst, 0o600)
        done.append((j, dst))
    return done


def render():
    """(text, problem): the Engine template with {{OWNER_HOME}} filled; problem is "" when it is usable."""
    tpl = os.path.join(ENGINE, "launchagents", JOB + ".plist")
    try:
        text = open(tpl, encoding="utf-8").read().replace("{{OWNER_HOME}}", HOME)
    except OSError:
        return "", f"no template {tpl}"
    if "{{" in text:
        return text, "a placeholder is not rendered"
    import plistlib
    try:
        d = plistlib.loads(text.encode("utf-8"))
    except Exception as e:  # noqa: BLE001 - a template bug
        return text, f"does not parse ({e})"
    prog = (d.get("ProgramArguments") or [""])[0]
    if not os.path.exists(prog):
        return text, f"{prog} is missing (the machine part links the Engine commands: run it first)"
    return text, ""


def _program(plist):
    """The program a LaunchAgent plist runs ("" when unreadable)."""
    import plistlib
    try:
        with open(plist, "rb") as f:
            return (plistlib.load(f).get("ProgramArguments") or [""])[0]
    except Exception:  # noqa: BLE001 - an unreadable plist: launchctl says why
        return ""


def ensure_serve(wait=True, say=None):
    """macOS: Homebrew's Ollama job retired, ai.altasystem.ollama written when missing (never overwritten) and loaded,
    reloaded when loaded but silent (a program missing from it is said, not waited for); then, with wait, /api/version answers. (ok, detail). Linux: Ollama's own system
    service (brew services or systemctl, as before)."""
    if P.NAME != "macos":
        P.pkg_service_start("ollama")
        return (wait_ready(say=say) if wait else True), "ollama.service"
    retired = retire_foreign()
    for j, dst in retired:
        if say:
            say(f"stopped Homebrew's Ollama service {j} (one Ollama per Mac: {JOB})"
                + (f"; its plist archived to {dst.replace(HOME, '~', 1)}" if dst else ""))
    dst = plist_path()
    if not os.path.exists(dst):
        text, problem = render()
        if problem:
            return False, f"{JOB}.plist: {problem}"
        os.makedirs(la_dir(), exist_ok=True)
        os.makedirs(os.path.join(P.logs_dir(), "ollama"), exist_ok=True)
        with open(dst, "x", encoding="utf-8") as f:   # 'x': never overwrites
            f.write(text)
    prog = _program(dst)
    if prog and not os.path.exists(prog):
        # a link of an older layout, now dangling: launchd would fail to spawn it (exit 78) without a word
        return False, (f"{JOB} runs {prog.replace(HOME, '~', 1)}, which is missing "
                       f"(the machine part links the Engine commands: run it again)")
    if not P.service_status(JOB):
        P.service_bootstrap(dst)
    elif retired:
        # loaded but losing the port to the job just retired (launchd throttles its respawn): start it now
        P.service_restart(JOB)
    elif version() is None:
        # loaded but silent: a job whose spawn failed (its program was missing then) stays failed after a kickstart,
        # so it is unloaded and loaded again
        P.service_unload(JOB)
        P.service_bootstrap(dst)
    if not wait:
        return True, JOB
    if wait_ready(say=say):
        return True, JOB
    return False, (f"Ollama does not answer on {url()} after {_f('ALTA_OLLAMA_WAIT', 90):g} s "
                   f"(launchctl print gui/{os.getuid()}/{JOB}; ~/Library/Logs/ollama/)")


# ------------------------------------------------------------------ pulls
def pull_percent(path):
    """The last percentage `ollama pull` wrote in its log (its progress line is redrawn with carriage returns)."""
    try:
        with open(path, "rb") as f:
            f.seek(0, os.SEEK_END)
            f.seek(max(0, f.tell() - 4096))
            tail = f.read().decode("utf-8", "replace")
    except OSError:
        return None
    found = re.findall(r"(\d{1,3})(?:\.\d+)?%", tail)
    return min(100, int(found[-1])) if found else None


def pull_rate(path, start=0):
    """The speed in the last line `ollama pull` wrote in its log since `start`, in KB/s, or None when it shows none (the
    manifest, the check of what came)."""
    lines = [ln for ln in re.split(r"[\r\n]+", _tail(path, start)) if re.search(r"\w", re.sub(r"\x1b\[[?0-9;]*[A-Za-z]", "", ln))]
    # The line being written may be cut short: the one before it is whole.
    for ln in reversed(lines[-2:]):
        m = re.search(r"([\d.]+) ([KMGT]?)B/s", ln)
        if m:
            return float(m[1]) * {"": 0.001, "K": 1, "M": 1e3, "G": 1e6, "T": 1e9}[m[2]]
    return None


def _stop(p):
    p.terminate()
    try:
        p.wait(timeout=10)
    except subprocess.TimeoutExpired:
        p.kill()
        p.wait()


def _tail(path, start):
    try:
        with open(path, "rb") as f:
            f.seek(0, os.SEEK_END)
            f.seek(max(start, f.tell() - 4096))
            return f.read().decode("utf-8", "replace")
    except OSError:
        return ""


def pull(ob, model, log, say=None, env=None):
    """`ollama pull MODEL`, its output appended to log; waits for /api/version first, and retries (ALTA_OLLAMA_RETRIES
    attempts, pause ALTA_OLLAMA_RETRY_SLEEP doubled each time) when the failure is about the connection. A
    download that stays slow gets a new connection. Says "downloading the local model MODEL: N%" as it moves.
    (rc, last error line)."""
    attempts = max(1, int(_f("ALTA_OLLAMA_RETRIES", 3)))
    pause = _f("ALTA_OLLAMA_RETRY_SLEEP", 5)
    every = _f("ALTA_PULL_POLL", 3)
    os.makedirs(os.path.dirname(log) or ".", exist_ok=True)
    slow, slow_after, renewed = _f("ALTA_PULL_SLOW", 2000), _f("ALTA_PULL_SLOW_AFTER", 30), 0
    rc, err, i, last = 1, "", 0, None
    while i < attempts:
        if not wait_ready(say=say):
            rc, err = 1, f"Ollama does not answer on {url()}"
            if i + 1 < attempts:
                if say:
                    say(f"Ollama does not answer yet: trying again in {pause:g} s (attempt {i + 2} of {attempts})")
                time.sleep(pause)
                pause *= 2
                i += 1
                continue
            return rc, err
        start = os.path.getsize(log) if os.path.exists(log) else 0
        try:
            with open(log, "a") as f:
                p = subprocess.Popen([ob, "pull", model], stdin=subprocess.DEVNULL, stdout=f, stderr=subprocess.STDOUT,
                                     env=dict(env or os.environ, OLLAMA_HOST="127.0.0.1:11434"))
        except OSError as e:
            return 127, str(e)
        since, cut = time.monotonic(), False
        while p.poll() is None:
            rate = pull_rate(log, start)
            if rate is None or rate >= slow:
                since = time.monotonic()
            elif renewed < NEW_CONNECTIONS and time.monotonic() - since >= slow_after * 2 ** renewed:
                _stop(p)
                renewed, cut = renewed + 1, True
                if say:
                    say(f"{model} comes slowly ({rate:.0f} KB/s): new connection, what is downloaded is kept")
                time.sleep(min(2, slow_after))   # Ollama writes down how far each part is
                break
            pct = pull_percent(log)
            if say and pct is not None and pct != last and pct < 100:
                say(f"downloading the local model {model}: {pct}%")
                last = pct
            time.sleep(every)
        if cut:
            continue
        rc = p.returncode
        if rc == 0:
            return 0, ""
        out = _tail(log, start)
        lines = [ln.strip() for ln in re.split(r"[\r\n]+", out) if ln.strip()]
        err = next((ln for ln in reversed(lines) if ln.lower().startswith("error")), lines[-1] if lines else "")
        retry = bool(CONNECTION.search(out)) or version() is None
        if not retry or i + 1 >= attempts:
            return rc, err
        if say:
            say(f"ollama pull {model} lost the server ({err[:120]}): trying again in {pause:g} s "
                f"(attempt {i + 2} of {attempts})")
        time.sleep(pause)
        pause *= 2
        i += 1
    return rc, err


def speed(model, tokens=4000, timeout=120):
    """(tokens read a second, tokens written a second) of `model` on this machine, or None when it did not say. One
    request of about `tokens` tokens nobody asked before (Ollama keeps what it has read), with the context OpenClaw asks
    for, so the model stays loaded as the agent uses it. A short request says too much: 23 to 35 tokens a second measured
    with 1200 tokens, 12 in the conversations that followed (VM of 16 GB, 2026-12-25). Not over after `timeout` seconds: the most it can be."""
    words = " ".join(str(random.randrange(10000, 99999)) for _ in range(max(1, tokens // 6)))   # a digit is a token, and the space
    body = json.dumps({"model": model, "stream": False, "think": False, "options": {"num_ctx": 32768, "num_predict": 24},
                       "messages": [{"role": "user", "content": f"{words}\nCount from 1 to 10."}]}).encode()
    req = urllib.request.Request(url() + "/api/chat", data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            j = json.loads(r.read(1 << 20).decode("utf-8", "replace"))
        read = j["prompt_eval_count"] / (j["prompt_eval_duration"] / 1e9)
        return read, j["eval_count"] / (j["eval_duration"] / 1e9)
    except (TimeoutError, urllib.error.URLError) as e:
        late = isinstance(e, TimeoutError) or isinstance(getattr(e, "reason", None), TimeoutError)
        return (tokens / timeout, tokens / timeout) if late else None
    except (OSError, ValueError, KeyError, TypeError, ZeroDivisionError):
        return None


def ollama_bin():
    return (os.environ.get("ALTA_BOOTSTRAP_OLLAMA")
            or shutil.which("ollama", path="/opt/homebrew/bin:/usr/local/bin:" + os.environ.get("PATH", "")) or "ollama")


def main(argv):
    """pull MODEL LOG [OLLAMA_BIN]: the mind step's background download; everything goes to LOG (appended)."""
    if len(argv) >= 3 and argv[0] == "pull":
        model, log = argv[1], argv[2]
        ob = argv[3] if len(argv) > 3 else ollama_bin()

        def say(text):
            with open(log, "a") as f:
                f.write(text + "\n")
        rc, err = pull(ob, model, log, say=say)
        if rc:
            say(f"Error: {err}")
        return rc
    print("usage: alta_ollama.py pull MODEL LOG [OLLAMA_BIN]", file=sys.stderr)
    return 64


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
