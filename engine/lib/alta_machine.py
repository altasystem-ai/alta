"""alta_machine: the machine-library steps of alta-bootstrap's parts (engine/STEPS.md): H-, R-, G- and Y-steps.

These are the install steps that used to live in install.sh, then in `alta-bootstrap install` (one run of everything,
removed in Alta OS: every part is its own command now, `alta-step <part> plan|apply|check`).

  part machine:  H1 machine name (ALTA_COMPUTER_NAME)  H2 power: never sleep on AC  H5 PATH directories searchable
                 H6 folders (~/alta_system, ~/.local/bin)  R6 OpenClaw CLI: only what the first
                 agent needs, so that it answers as early as possible
  part mind:     R2 your Daemon's model (local/claude/codex)  R3 Claude Code  R4 its sign-in  R7 OpenClaw model provider
                 R8 main agent id  R9 Gateway service  R10 inference check (one live turn, apply only)  R11 Telegram
                 R13 1Password (on a saved yes)  (local transcription is the module chart local-transcription)
  part tools:    H3 CLI packages (Homebrew)  H4 apps (Tailscale, Chrome, Obsidian; SKIP_GUI_APPS=1 skips)
                 R5 OpenClaw app (signed DMG): after the first agent answers, before the parts that use them
  part memory:   R1 Bun (user) and gbrain  (S3 is alta-bootstrap's)  G1 gbrain in the Gateway
  part modules:  Y1 "Daemon · rhythm" on once  Y2 every automation on once, then the install marker

Every step has plan / apply / check semantics. plan and check only read and never make a paid call (the inference check
and Claude's answer check run at apply only). A question that cannot be asked (no terminal, --non-interactive, --json)
becomes a need.

Operating-system calls go through alta_platform only. Secrets (the Telegram bot token, the memory key, the gbrain
token) are never in an argv, a log or the output: they travel on a child's stdin or in one child's environment.
"""
import base64
import json
import os
import re
import select
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
import unicodedata

import alta_platform as P
import alta_brain_server as BS
import alta_ollama as OL
import alta_own_work as OW
import alta_runtime as RT

HOME = os.path.expanduser("~")
ANSWERS_FILE = os.path.join(HOME, ".config", "alta", "onboarding.json")
C_BLUE, C_GREEN, C_YELLOW, C_RED, C_OFF = "\033[1;34m", "\033[1;32m", "\033[1;33m", "\033[1;31m", "\033[0m"
RERUN = "run the same command again"
EOF_MSG = f"input closed (Ctrl-D?): {RERUN}"
STEPS = {"H1": "Machine name", "H2": "Power: never sleep on AC, restart after power cut", "H3": "CLI packages",
         "H4": "Apps", "H5": "PATH directories", "H6": "Folders",
         "R1": "Bun (user) and gbrain", "R2": "Your Daemon's model", "R3": "Claude Code",
         "R4": "Claude Code sign-in (before the OpenClaw model provider)", "R5": "OpenClaw app", "R6": "OpenClaw CLI",
         "R7": "OpenClaw model provider (you choose it and sign in)", "R8": "OpenClaw main agent id",
         "R9": "OpenClaw Gateway service", "R10": "OpenClaw inference check (one live agent turn)",
         "R11": "Telegram (your agents' chat)", "R13": "1Password (optional: you chose it)",
         "G1": "Your memory in the Gateway (gbrain)",
         "Y1": "Daemon rhythm on (once)", "Y2": "Every automation on (once), then the install marker"}


def env(name, default=""):
    return os.environ.get(name, default)


def flag(name):
    return env(name, "0") == "1"


class Stop(Exception):
    """die(): the install stops here with a FAIL line and the re-run hint."""


# ------------------------------------------------------------------ the terminal (/dev/tty), or a scripted stand-in
class Tty:
    """The owner's terminal. Reads never fall back to stdin (under curl | bash it is the script). ALTA_MACHINE_FAKE_TTY
    (tests): a JSON list of inputs, a string per line typed, null for a timeout, "<EOF>" for end of input (Ctrl-D);
    once the list is used up every timed read times out and an untimed one ends. What would be written to the terminal
    goes to ALTA_MACHINE_FAKE_TTY_OUT."""

    def __init__(self):
        fake = env("ALTA_MACHINE_FAKE_TTY")
        self.fake = None
        if fake:
            with open(fake, encoding="utf-8") as f:
                self.fake = list(json.load(f))
            self.fake_out = env("ALTA_MACHINE_FAKE_TTY_OUT", os.devnull)
            self.ok = True
        else:
            self.ok = self._probe()

    @staticmethod
    def _probe():
        try:
            fd = os.open("/dev/tty", os.O_RDWR | os.O_NOCTTY)
            os.close(fd)
            return True
        except OSError:
            return False

    def write(self, text):
        if self.fake is not None:
            with open(self.fake_out, "a", encoding="utf-8") as f:
                f.write(text)
            return
        try:
            fd = os.open("/dev/tty", os.O_WRONLY | os.O_NOCTTY)
        except OSError:
            return
        try:
            os.write(fd, text.encode("utf-8", "replace"))
        finally:
            os.close(fd)

    def say(self, text=""):
        self.write(text + "\n")

    def read(self, timeout=None, hidden=False):
        """("line", text) | ("timeout", "") | ("eof", "")."""
        if self.fake is not None:
            if not self.fake:
                return ("timeout", "") if timeout else ("eof", "")
            v = self.fake.pop(0)
            if v is None:
                return ("timeout", "") if timeout else ("eof", "")
            if v == "<EOF>":
                return "eof", ""
            return "line", str(v)
        try:
            fd = os.open("/dev/tty", os.O_RDWR | os.O_NOCTTY)
        except OSError:
            return "eof", ""
        old = None
        try:
            if hidden:
                import termios
                old = termios.tcgetattr(fd)
                new = termios.tcgetattr(fd)
                new[3] &= ~termios.ECHO
                termios.tcsetattr(fd, termios.TCSANOW, new)
            buf, end = b"", (time.monotonic() + timeout) if timeout else None
            while True:
                left = None if end is None else max(0.0, end - time.monotonic())
                r, _, _ = select.select([fd], [], [], left)
                if not r:
                    return "timeout", ""
                ch = os.read(fd, 1)
                if not ch:
                    return ("line", buf.decode("utf-8", "replace")) if buf else ("eof", "")
                if ch == b"\n":
                    return "line", buf.decode("utf-8", "replace")
                buf += ch
        except OSError:
            return "eof", ""
        finally:
            if old is not None:
                import termios
                termios.tcsetattr(fd, termios.TCSANOW, old)
            os.close(fd)

    def stdin(self):
        """A file to give a child as its stdin when it must talk to the owner (the real terminal; /dev/null in tests)."""
        if self.fake is not None or not self.ok:
            return open(os.devnull, "rb")
        return open("/dev/tty", "rb")


# ------------------------------------------------------------------ output: install.sh's lines, or report lines
def begin_step(rid, stream=None):
    """The start of a sub-step in a part's report (engine/STEPS.md §3): `== step <id>` on its own line, before its
    report lines, so a caller says what is going while it works (the game's phases). Never in the JSON report."""
    print(f"== step {rid}", file=stream or sys.stdout, flush=True)



class Out:
    """style "install": install.sh's numbered steps ("==> [NN] title  (XmYYs)"), "  ok", "  !!" and the FAIL line;
    the welcome window's status and progress files follow every step. style "report": alta-bootstrap's report lines
    (OK, DIFF, WARN, FAIL) under "== machine", for plan / apply / check --machine."""

    def __init__(self, style="install", report=None, need_fn=None, stream=None):
        self.style, self.report, self.need_fn = style, report, need_fn
        self.stream = stream or sys.stdout
        self.n = int(env("ALTA_INSTALL_STEP", "0") or 0)
        self.total = int(env("ALTA_INSTALL_STEP_TOTAL", "0") or 0)
        t0 = env("ALTA_INSTALL_T0")
        self.t0 = float(t0) if re.fullmatch(r"\d+(\.\d+)?", t0) else time.time()
        raw = env("ALTA_INSTALL_WARNINGS")
        self.warnings = [w for w in raw.split("\\n  - ") if w] if raw else []
        self.needs = []
        self.where = ""
        self.welcome_tmp = env("ALTA_WELCOME_TMP")
        self.log = env("ALTA_INSTALL_LOG")

    def p(self, text=""):
        print(text, file=self.stream, flush=True)

    def elapsed(self):
        s = int(time.time() - self.t0)
        return f"{s // 60}m{s % 60:02d}s"

    def step(self, rid, title=None):
        title = title or STEPS[rid]
        self.where = f"{rid} " + re.sub(r"[^a-z0-9]+", "-", title.split(" (")[0].lower()).strip("-")[:11]
        if self.style == "report":
            begin_step(rid, self.stream)
            return
        self.n += 1
        w = self.welcome_tmp
        if w and os.path.isdir(w):
            try:
                open(os.path.join(w, "status"), "w").write(title + "\n")
                open(os.path.join(w, "progress"), "w").write(f"{self.n} {self.total}\n")
            except OSError:
                pass
        self.p(f"\n{C_BLUE}==> [{self.n:02d}] {title}{C_OFF}  ({self.elapsed()})")

    def ok(self, text):
        if self.style == "report":
            self.report.line("OK", self.where, text)
        else:
            self.p(f"{C_GREEN}  ok{C_OFF} {text}")

    def warn(self, text):
        self.warnings.append(text)
        if self.style == "report":
            self.report.line("WARN", self.where, text)
        else:
            self.p(f"{C_YELLOW}  !!{C_OFF} {text}")

    def diff(self, text):
        if self.style == "report":
            self.report.line("DIFF", self.where, text)
        else:
            self.p(f"  {text}")

    def fail(self, text):
        if self.style == "report":
            self.report.line("FAIL", self.where, text)
        else:
            self.p(f"{C_RED}  FAIL{C_OFF} {text}")

    def say(self, text):
        self.p(f"  {text}")

    def need(self, key, question, **how):
        """A question this run cannot ask. Report style: alta-bootstrap's NEED line (and --json "need"). Install style:
        recorded only; the caller keeps install.sh's warning and default."""
        self.needs.append(dict(key=key, question=question, **how))
        if self.style == "report" and self.need_fn:
            self.need_fn(key, question, **how)

    def die(self, text):
        raise Stop(text)

    def to_log(self, text):
        if self.log:
            try:
                with open(self.log, "a", encoding="utf-8") as f:
                    f.write(text + "\n")
            except OSError:
                pass


# ------------------------------------------------------------------ small helpers
def run(argv, timeout=120, input_text=None, env_=None, cwd=None):
    return P.run(argv, timeout=timeout, input_text=input_text, env=env_, cwd=cwd)


def which(name):
    return shutil.which(name)


def path_prepend(*dirs):
    parts = os.environ.get("PATH", "").split(":")
    os.environ["PATH"] = ":".join([d for d in dirs if d not in parts] + parts)


def shell(script, out_stream, timeout=None, stdin=None):
    """A short shell pipeline (curl ... | bash installers), output to the given stream. rc: of the first program of the
    pipeline that failed (pipefail), so a download that failed is never read as an install that worked."""
    try:
        p = subprocess.run(["/bin/bash", "-o", "pipefail", "-c", script], stdin=stdin or subprocess.DEVNULL, stdout=out_stream,
                           stderr=subprocess.STDOUT, timeout=timeout)
        return p.returncode
    except (OSError, subprocess.TimeoutExpired):
        return 1


def install_script(script, o):
    """shell() for an installer that downloads, tried again when it fails. rc of the last try."""
    return P.tried_again(lambda: shell(script, o.stream), lambda rc: rc == 0, o.say)


def install_pkg(name, o, **how):
    """P.pkg_install, tried again when it fails: (ok, rc). Not when trying again changes nothing: 2 (not packaged here),
    124 (stopped after its time), 127 (no package manager)."""
    ok, rc = P.tried_again(lambda: P.pkg_install(name, **how), lambda r: r[0] or r[1] in (2, 124, 127), o.say)
    return ok or (rc != 2 and P.pkg_installed(name, cask=bool(how.get("cask")))), rc


def append_log_run(argv, log, stdin=None, env_=None, timeout=None):
    """Run argv with stdout and stderr appended to the install log (>>"$LOG")."""
    try:
        with open(log or os.devnull, "a") as f:
            return subprocess.run(argv, stdin=stdin or subprocess.DEVNULL, stdout=f, stderr=subprocess.STDOUT,
                                  env=env_, timeout=timeout).returncode
    except (OSError, subprocess.TimeoutExpired):
        return 1


def tty_run(argv, tty):
    """A command that talks to the owner's terminal directly (OpenClaw's sign-in screens): nothing reaches the log."""
    if tty.fake is not None:
        return 1
    rc, _, _ = P.run(argv, timeout=None, tty=True)
    return rc


# ------------------------------------------------------------------ onboarding answers (~/.config/alta/onboarding.json)
CHOICES = {"telegram": ("yes", "later"), "briefing": ("yes", "no"), "tablet": ("remarkable", "ipad", "none"),
           "import_ai": ("yes", "no"), "model": ("local", "claude", "codex"), "updates": ("ask", "auto"),
           "backup": ("drive", "cloud", "later"), "onepassword": ("yes", "no"),
           "setup": ("done",),
           # The player's default channel and embeddings provider, written by the game when the chart alta-os binds
           # its needs (RFC 0003 §7)
           "channel": ("telegram", "none"), "embeddings": ("ollama", "openai", "voyage"), "rerank": ("none", "voyage")}
TEXT = {"daemon_name": 24, "briefing_time": 5, "briefing_topics": 1000, "first_priority": 140, "owner_name": 60,
        "language": 40, "timezone": 64}


def answers_check(data):
    """The same rules as install.sh's ANSWERS_PYCODE and install/onboarding/server.py validate(). dict or ValueError."""
    if not isinstance(data, dict) or not data:
        raise ValueError("not a set of answers")
    if set(data) - set(CHOICES) - set(TEXT):
        raise ValueError("unknown field (only onboarding answers are accepted)")
    for k, v in data.items():
        if not isinstance(v, str) or not v.strip() or any(ord(c) < 32 and c != "\n" for c in v):
            raise ValueError("empty or invalid answer: " + k)
        if k in CHOICES and v not in CHOICES[k]:
            raise ValueError("not one of the offered options: " + k)
        if k in TEXT and len(v) > TEXT[k]:
            raise ValueError("answer too long: " + k)
        if k == "briefing_time" and not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", v):
            raise ValueError("briefing_time: use HH:MM")
        if k == "timezone" and not re.fullmatch(r"UTC|[A-Za-z_]+(?:/[A-Za-z0-9_+\-]+)+", v.strip()):
            raise ValueError("timezone: use a name such as Europe/Paris")
    return {k: v.strip() for k, v in data.items()}


def answers_get(key, path=None):
    try:
        with open(path or ANSWERS_FILE, encoding="utf-8") as f:
            v = json.load(f).get(key, "")
    except (OSError, ValueError, AttributeError):
        return ""
    return v if isinstance(v, str) else ""


def answers_save(new, path=None):
    """Merge new answers over the saved ones (0600, atomic). False when refused."""
    path = path or ANSWERS_FILE
    try:
        new = answers_check(new)
    except ValueError:
        return False
    try:
        with open(path, encoding="utf-8") as f:
            saved = answers_check(json.load(f))
    except (OSError, ValueError):
        saved = {}
    saved.update(new)
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".onboarding-", dir=os.path.dirname(path))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(saved, f, ensure_ascii=False)
            f.write("\n")
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
    return True


def cfg_path():
    return env("ALTA_SYSTEM_TOML") or os.path.join(HOME, ".config", "alta", "system.toml")


def cfg_get(key):
    """A top-level `key = "value"` of system.toml (the same first-match reading as install.sh's sed)."""
    try:
        for line in open(cfg_path(), encoding="utf-8"):
            m = re.fullmatch(rf'{re.escape(key)} = "(.*)"', line.rstrip("\n"))
            if m:
                return m.group(1)
    except OSError:
        pass
    return ""


# ------------------------------------------------------------------ the run's state
class Machine:
    def __init__(self, mode="apply", out=None, tty=None, non_interactive=False):
        self.mode = mode                      # plan | apply | check
        self.out = out or Out()
        self.tty = tty or Tty()
        if non_interactive:
            self.tty.ok = False
        self.install = self.out.style == "install"
        self.log = self.out.log
        self.model = env("ALTA_MODEL")
        self.model_asked = bool(self.model)   # chosen for this run (--model, the game): OpenClaw follows it (R7)
        self.local_model = ""
        self.ollama_pull = None
        self.apps_fetch = None   # the apps of H4, downloaded while H3 installs
        self.claude = ""
        self.claude_ok = False
        self.claude_refusal = ""   # why Claude, signed in, refuses to answer (its own words), else empty
        self.oc_live = False
        self.openclaw_ok = False
        self.tg = {"token": "", "group": "", "owner_id": "", "bot": "", "bot_id": "", "skip": False, "pending": False}
        self.handoff = ""
        self.setup_here = False
        self.welcome_tmp = env("ALTA_WELCOME_TMP")
        self.welcome_started = env("ALTA_WELCOME_STARTED") == "1"
        self.onepass = ""
        self.boot_rc = None
        self.needed = set()   # steps that stopped on a need (report apply): later steps that depend on them skip

    @property
    def writes(self):
        return self.mode == "apply"


# ------------------------------------------------------------------ H1-H6 the machine itself (were install.sh's steps 1-9)
# Packages (source: knowledge_base/06-deployment/modules). dev-tooling: gh (Alta OS and open-source deps live on
# GitHub; glab comes later with GitLab hosting) uv gitleaks | openclaw-core: node sqlite (M4) | os-core-repo:
# python@3.13 (tomllib) | gbrain-local: ollama | backup: restic | voice/media: ffmpeg whisper.cpp | helpers: git jq
# ripgrep coreutils. install.sh already installed git and python@3.13 (alta-bootstrap runs on it).
FORMULAE = ("git", "gh", "uv", "gitleaks", "node", "python@3.13", "sqlite", "jq", "ripgrep", "coreutils", "ollama",
            "restic", "ffmpeg", "whisper.cpp")
# tailscale | chrome-real-browser (OpenClaw real browser) | obsidian. 1Password is optional: asked in the Alta window
# (or here), installed at R13 only on a yes.
CASKS_GUI = ("tailscale-app", "google-chrome", "obsidian")


def chosen_apps():
    """The apps of H4: those named in ALTA_APPS (`alta-step tools … --apps LIST`, "none" for none), else all of them."""
    v = env("ALTA_APPS")
    return CASKS_GUI if not v else tuple(c for c in CASKS_GUI if c in v.split(","))



# Repaired to the standard 755 when not searchable (owner unchanged); any other PATH directory is only reported.
PATH_REPAIRABLE = ("/usr/local", "/usr/local/bin")


def host_slug(name):
    return re.sub(r"[^a-z0-9-]", "", name.lower().replace(" ", "-"))


def h1_machine_name(m):
    o = m.out
    o.step("H1")
    name = env("ALTA_COMPUTER_NAME")
    if P.is_wsl():   # WSL takes the Windows computer's name
        o.ok(f"{P.computer_name() or '?'} (WSL: the Windows computer's name; rename it in Windows Settings)")
        return
    if not name:
        o.ok(f"kept: {P.computer_name() or '?'} (set ALTA_COMPUTER_NAME to rename)")
        return
    host = env("ALTA_HOST_NAME") or host_slug(name)
    if P.computer_name() == name and P.local_host_name() == host:
        o.ok(f"{name} ({host}.local)")
    elif not m.writes:
        o.diff(f"rename this computer to {name} ({host}.local)")
    elif P.set_computer_name(name, host):
        o.ok(f"{name} ({host}.local)")
    else:
        o.warn(f"could not rename this computer to {name} (admin rights needed): run the install command again")


def h2_power(m):
    o = m.out
    o.step("H2")
    if P.power_server_ok():
        o.ok(f"display still sleeps; the system does not ({P.power_describe()})")
    elif not m.writes:
        o.diff("never sleep on AC power, restart after a power cut (the display still sleeps)")
    elif P.power_set_server() and P.power_server_ok():
        o.ok(f"display still sleeps; the system does not ({P.power_describe()})")
    else:
        o.warn("could not set the power settings (admin rights needed): this computer may sleep and stop your agents")


def h3_packages(m):
    o = m.out
    o.step("H3")
    tools = FORMULAE + P.EXTRA_FORMULAE
    # The apps come after (H4): their files are downloaded meanwhile. One install at a time, as before.
    if m.writes and P.DESKTOP_APPS and not flag("SKIP_GUI_APPS"):
        apps = [c for c in chosen_apps() if not P.pkg_installed(c, cask=True)]
        m.apps_fetch = P.cask_fetch(apps) if apps else None
    for i, f in enumerate(tools):
        if P.pkg_installed(f):
            o.ok(f)
        elif not m.writes:
            o.diff(P.pkg_hint(f))
        else:
            o.say(f"downloading the command line tools: {100 * i // len(tools)}%")
            done, rc = install_pkg(f, o)
            if done:
                o.ok(f"{f} (installed)")
            elif rc == 2:   # Linux: not packaged by the distribution
                o.warn(f"{f} is not packaged here: {P.pkg_hint(f)}")
            else:
                o.fail(f"{P.pkg_hint(f)} failed. Run this step again")   # the others go on, the part is not done


def h4_apps(m):
    if flag("SKIP_GUI_APPS"):
        return
    m.out.step("H4")
    if not P.DESKTOP_APPS:
        m.out.ok("desktop apps are not installed on Linux; if you want them: "
                 + "; ".join(f"{c}: {P.pkg_hint(c, cask=True)}" for c in chosen_apps()))
        return
    apps = chosen_apps()
    if not apps:
        m.out.ok("no app chosen")
    if m.apps_fetch:
        # Still downloading: waited for, since Homebrew refuses two downloads of one file. Failed: the install downloads it.
        secs, since = int(env("CASK_TIMEOUT", "900")) * len(apps), time.time()
        while m.apps_fetch.poll() is None:
            if time.time() - since > secs:
                P.kill_tree(m.apps_fetch.pid)
                m.apps_fetch.wait()
                break
            m.out.say("downloading the apps")
            try:
                m.apps_fetch.wait(timeout=15)
            except subprocess.TimeoutExpired:
                pass
        m.apps_fetch = None
    for i, c in enumerate(apps):
        install_cask(m, c, (i, len(apps)))


def h5_path_dirs(m):
    """Card 06b6a2a6: a root-owned 0700 /usr/local/bin (seen on the M4 Pro after 1Password's MCP link created it) makes
    every PATH lookup through it fail with EACCES instead of "not found": OpenClaw's onboarding stopped on "Codex
    detection failed". /usr/local(/bin) are repaired; any other unsearchable PATH directory is reported with its fix."""
    o = m.out
    o.step("H5")
    bad = path_dirs_unsearchable()
    if not bad:
        o.ok("every PATH directory is searchable")
    for d in bad:
        if d not in PATH_REPAIRABLE:
            o.warn(f"{d} (in PATH) is not searchable: run 'sudo chmod 755 {d}' or remove it from PATH")
        elif not m.writes:
            o.diff(f"{d} is not searchable: set it to 755 (owner unchanged)")
        elif P.as_admin(["/bin/chmod", "755", d]) and os.access(d, os.X_OK):
            o.ok(f"{d} was not searchable: set to 755 (owner unchanged)")
        else:
            o.warn(f"{d} is not searchable: run 'sudo chmod 755 {d}'")


def h6_folders(m):
    o = m.out
    o.step("H6")
    dirs = [os.path.join(HOME, "alta_system"), os.path.join(HOME, ".local", "bin")]
    missing = [d for d in dirs if not os.path.isdir(d)]
    if missing and not m.writes:
        o.diff("create " + ", ".join("~" + d[len(HOME):] for d in missing))
        return
    for d in missing:
        os.makedirs(d, exist_ok=True)
    o.ok("~/alta_system, ~/.local/bin")


MACHINE_BASE = (("H1", h1_machine_name), ("H2", h2_power), ("H5", h5_path_dirs), ("H6", h6_folders),
                ("H3", h3_packages), ("H4", h4_apps))


# ------------------------------------------------------------------ R1 Bun (user) and gbrain
def r1_bun_gbrain(m):
    o = m.out
    o.step("R1")
    bun = os.path.join(HOME, ".bun", "bin", "bun")
    if os.access(bun, os.X_OK):
        o.ok("bun " + run([bun, "--version"], timeout=30)[1].strip())
    elif not m.writes:
        o.diff("install bun for this user (bun.sh)")
    elif install_script("curl -fsSL https://bun.sh/install | bash >/dev/null", o) == 0 and os.access(bun, os.X_OK):
        o.ok("bun installed")
    else:
        o.fail("bun did not install: the memory's program needs it. Check the network, then run this step again")
        return "fail"
    path_prepend(os.path.join(HOME, ".local", "bin"), os.path.join(HOME, ".bun", "bin"))
    # G3: the gbrain install step, pinned to the stable branch. alta-bootstrap S3 then runs one shared
    # `gbrain serve --http` (G1); model names come from the gbrain config, not from script defaults (G2).
    if which("gbrain"):
        o.ok("gbrain present")
    elif not m.writes:
        o.diff("install gbrain (bun add -g github:garrytan/gbrain#stable)")
    else:
        def add():
            try:
                return subprocess.run([which("bun") or bun, "add", "-g", "github:garrytan/gbrain#stable"],
                                      stdin=subprocess.DEVNULL, stdout=o.stream, stderr=subprocess.STDOUT).returncode
            except OSError:
                return 1
        rc = P.tried_again(add, lambda rc: rc == 0, o.say)
        if rc != 0 or not which("gbrain"):
            o.fail("the memory's program (gbrain) did not install. Check the network, then run this step again")
            return "fail"
        o.ok("gbrain installed")


# ------------------------------------------------------------------ R2 your Daemon's model
MODELS = ("local", "claude", "codex")


def model_label(m):
    return {"local": "a local model (Ollama, on this computer)", "claude": "Claude", "codex": "Codex (ChatGPT)"}.get(m, m)


def local_model_for_ram():
    gb = P.memory_bytes() // 1073741824
    return "qwen3:14b" if gb >= 32 else "qwen3:8b" if gb >= 16 else "qwen3:4b"


def pull_log():
    p = os.path.join(P.logs_dir(), "alta-ollama-pull.log")
    return "~" + p[len(HOME):] if p.startswith(HOME + os.sep) else p


def local_model_start(m):
    """Ollama runs as the machine's one Ollama service (it is the model now), and the model downloads while the rest
    installs. macOS: the Alta LaunchAgent ai.altasystem.ollama, Homebrew's own job retired (lib/alta_ollama.py: two
    jobs on one port broke the next pull). The download waits for the server to answer and retries a lost connection."""
    if m.model != "local" or not m.writes:
        return
    m.local_model = env("ALTA_LOCAL_MODEL") or local_model_for_ram()
    # Its program comes with the mind: the other packages (H3, part tools) are installed after the first agent answers.
    if not P.pkg_installed("ollama"):
        done, _ = install_pkg("ollama", m.out)
        m.out.ok("ollama (installed)") if done else m.out.fail(f"{P.pkg_hint('ollama')} failed. Run this step again")
    ok, detail = OL.ensure_serve(wait=False, say=m.out.say)
    if not ok:
        m.out.warn(f"Ollama could not be set up as a service: {detail}")
    log = os.path.join(P.logs_dir(), "alta-ollama-pull.log")   # pull_log(), shown with ~
    os.makedirs(os.path.dirname(log), exist_ok=True)
    try:
        open(log, "w").close()
        with open(log, "a") as f:
            m.ollama_pull = subprocess.Popen([sys.executable, OL.__file__, "pull", m.local_model, log, "ollama"],
                                             stdin=subprocess.DEVNULL, stdout=f, stderr=subprocess.STDOUT)
    except OSError:
        m.ollama_pull = None
    m.out.ok(f"downloading {m.local_model} in the background (log: {pull_log()})")


def pull_percent(path):
    """The last percentage `ollama pull` wrote in its log (its progress line is redrawn with carriage returns), or None."""
    return OL.pull_percent(path)


def wait_pull(m):
    """Waits for the background download, saying its percentage as it moves (at most every few seconds), so a caller
    showing live progress (the game) can say "Downloading the model: 45%" instead of a silent wait of minutes."""
    log = os.path.join(P.logs_dir(), "alta-ollama-pull.log")
    every = float(env("ALTA_PULL_POLL", "3") or 3)
    last = None
    while m.ollama_pull.poll() is None:
        pct = pull_percent(log)
        if pct is not None and pct != last and pct < 100:
            m.out.say(f"downloading the local model {m.local_model}: {pct}%")
            last = pct
        time.sleep(every)
    m.ollama_pull = None


def r2_model(m):
    """local: an Ollama model on this Mac, nothing leaves it. claude / codex: your Claude or ChatGPT subscription.
    Order: ALTA_MODEL, the journey's answer, then a menu on this terminal (the Alta window can still answer it while
    the menu waits). Saved with the other answers; `openclaw configure` changes it later."""
    o = m.out
    o.step("R2")
    if m.model not in MODELS:
        m.model = answers_get("model")
    if m.model not in MODELS and not m.writes:
        o.diff("where your Daemon thinks: not chosen yet (asked at apply: local, Claude or Codex; default local)")
        return
    if m.model not in MODELS and m.tty.ok:
        t = m.tty
        t.write("  Where should your Daemon think? (change it any time later: openclaw configure)\n"
                "    1) On this Mac: a local model (Ollama). Nothing leaves your Mac. Free; slower; 16 GB of memory or more is best.\n"
                "    2) Claude: your Claude subscription. Smarter and faster; what you ask is sent to Anthropic.\n"
                "    3) Codex: your ChatGPT subscription. What you ask is sent to OpenAI.\n"
                "       Soon: large models in sealed, encrypted hardware (TEE), private like 1 and strong like 2.\n"
                + ("  You can also choose in the Alta window.\n" if m.welcome_started else "")
                + "  Type 1, 2 or 3 and press Enter: ")
        waited, bound = 0, int(env("ALTA_MODEL_WAIT", "3600"))
        while True:
            kind, ans = t.read(5)
            if kind == "eof":
                o.die(EOF_MSG)
            if kind == "line":
                m.model = {"1": "local", "2": "claude", "3": "codex"}.get(ans.strip(), "")
                if not m.model:
                    t.write("  Type 1, 2 or 3: ")
            if m.model in MODELS:
                t.write("\n")
                break
            m.model = answers_get("model")   # chosen in the Alta window
            if m.model in MODELS:
                t.write("\n")
                break
            waited += 5
            if waited >= bound:
                break
    if m.model not in MODELS:
        o.need("model", "where your Daemon thinks: local, claude or codex",
               answer="ALTA_MODEL=local|claude|codex, or the journey's model answer")
        if not m.install:
            o.fail("no model chosen and no terminal to ask: set ALTA_MODEL (local, claude or codex)")
            m.needed.add("R2")
            return "fail"
        m.model = "local"
        o.warn("no model chosen: a local model (change it later: openclaw configure)")
    if m.writes:
        answers_save({"model": m.model})
    o.ok(model_label(m.model))
    local_model_start(m)


def model_switched(m):
    """Claude chosen, then another mind picked in the Alta window (Claude would not connect): follow it."""
    if (m.model or "claude") != "claude":
        return False
    a = answers_get("model")
    if a not in MODELS or a == "claude":
        return False
    m.model = a
    m.model_asked = True
    m.out.ok(f"you chose {model_label(a)} in the Alta window instead of Claude")
    local_model_start(m)
    return True


# ------------------------------------------------------------------ R3 / R4 Claude Code, signed in BEFORE OpenClaw
# The OpenClaw model provider (R7) may be your Claude subscription through this CLI: it must be installed, signed in and
# past its first interactive run first, or the provider setup loops on "Claude not connected". This run never opens
# Claude Code itself (card 6ab98a8a): it detects an existing sign-in, otherwise it opens a second Terminal window with
# Claude Code in it and checks every few seconds, continuing on its own as soon as Claude Code answers (or on "skip").
# Every check is bounded and captured, never read through a pipe a leftover child process could hold open.
def r3_claude_code(m):
    if (m.model or "claude") != "claude":
        return
    o = m.out
    o.step("R3")
    local = os.path.join(HOME, ".local", "bin", "claude")
    if os.access(local, os.X_OK):
        o.ok(run([local, "--version"], timeout=30)[1].strip())
    elif not m.writes:
        o.diff("install Claude Code (claude.ai/install.sh)")
    elif install_script("curl -fsSL https://claude.ai/install.sh | bash", o) == 0:
        o.ok("claude installed")
    else:
        o.fail("Claude Code did not install. Check the network, then run this step again")
        return "fail"
    m.claude = local if os.access(local, os.X_OK) else (which("claude") or "")


def bounded(secs, argv, cwd=None):
    rc, out, _ = run(argv, timeout=secs, cwd=cwd)
    return rc, out


def claude_signed_in(m):
    rc, out = bounded(30, [m.claude, "auth", "status", "--json"])
    try:
        return json.loads(out).get("loggedIn") is True
    except (ValueError, AttributeError):
        return False


def claude_json():
    try:
        with open(os.path.join(HOME, ".claude.json"), encoding="utf-8") as f:
            d = json.load(f)
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def claude_first_run_done():
    """The interactive first run, or a sign-in from the Alta window: `claude auth login` records the account
    (oauthAccount with its fields) but never sets hasCompletedOnboarding, and `claude -p` answers all the same
    (alta-run5, 2026-12-05: "Sign in to Claude first" with Claude Code signed in)."""
    d = claude_json()
    acct = d.get("oauthAccount")
    return d.get("hasCompletedOnboarding") is True or (isinstance(acct, dict) and bool(acct))


def claude_answers(m):
    """One real answer, 120 s at most, run from $HOME. A whole word OK: an error such as "OAuth token has expired"
    holds the letters "ok" and must not count as an answer."""
    _, out = bounded(120, [m.claude, "-p", "--no-session-persistence", "Reply with the single word OK"], cwd=HOME)
    ok = re.search(r"(?<![A-Za-z0-9_])ok(?![A-Za-z0-9_])", out, re.I) is not None
    m.claude_refusal = "" if ok else claude_refusal(out)
    return ok


# What Claude Code prints when the sign-in is good and the account is not allowed to answer: a payment past due, an
# access closed by the organization, a usage limit, no credit left. Another sign-in to the same account changes nothing.
CLAUDE_REFUSALS = re.compile(r"can't use your Claude subscription|payment is past due|disabled Claude subscription access"
                             r"|credit balance is too low|(?:hit|reached) your [a-z0-9 -]{0,30}limit|usage limit reached", re.I)


def claude_refusal(out):
    """The line of `out` that says the account is refused, at most 240 characters, or ""."""
    for line in out.replace("\u2019", "'").splitlines():
        if CLAUDE_REFUSALS.search(line):
            return " ".join(line.split())[:240]
    return ""


def claude_refused(m):
    """Claude is signed in and refuses to answer: said as it is, never as a missing sign-in or a missing terminal
    (Mac mini, 2026-12-20: a payment past due was shown as "no terminal for the OpenClaw setup")."""
    if not m.claude_refusal:
        return False
    m.out.need("claude_refused", f"Claude is signed in but refuses to answer: {m.claude_refusal}",
               answer="settle it on https://claude.ai/settings/billing, or sign in with another account; then re-run")
    m.out.warn(f"Claude is signed in but refuses to answer: {m.claude_refusal}")
    return True


def claude_ready(m):
    return claude_signed_in(m) and claude_first_run_done() and claude_answers(m)


def claude_stale(m):
    """An older sign-in kept in the Keychain with no Claude Code account on record (a reinstall after uninstall.sh)
    answers with that old token while the owner is still on the sign-in screen: only a sign-in made in the window
    counts then (the reference Mac mini, 2026-12-02)."""
    if not claude_signed_in(m):
        return False
    acct = claude_json().get("oauthAccount")
    return acct is None or acct is False


def claude_auth_mark(m):
    return P.claude_credentials_mark() + "\n" + bounded(30, [m.claude, "auth", "status", "--json"])[1]


SIGNIN_STEPS = """  Connect Claude: 5 steps, about 2 minutes

  1. Pick a look for Claude Code (any theme) and press Enter.
  2. Choose "Claude account with subscription" (Pro or Max).
  3. Your browser opens: sign in to Claude, then click Authorize.
  4. Back here: press Enter through the notes, and answer Yes to trust the folder.
  5. When the > prompt appears, you're signed in: type /exit, then close this window.

  The install continues on its own once Claude answers."""


def signin_steps(t, poll):
    t.say("")
    t.say("  1. Pick a look for Claude Code (any theme) and press Enter.")
    t.say("  2. Choose \"Claude account with subscription\" (Pro or Max).")
    t.say("  3. Your browser opens: sign in to Claude, then click Authorize.")
    t.say("  4. In that window: press Enter through the notes, and answer Yes to trust the folder.")
    t.say("  5. When the > prompt appears, you're signed in: type /exit, then close that window.")
    t.say("")
    t.say(f"  This window checks every {poll} s and continues by itself.")
    t.say("  To continue without Claude Code, type skip and press Enter here.")


def r4_claude_signin(m):
    if not m.claude or not os.access(m.claude, os.X_OK):
        return
    o, t = m.out, m.tty
    o.step("R4")
    if not m.writes:
        if claude_signed_in(m) and claude_first_run_done():
            o.ok("signed in, first run done (the answer is checked at apply)")
        else:
            o.diff("sign in to Claude Code (apply opens it in a second Terminal window)")
        return
    if claude_signed_in(m):
        o.say("signed in: checking that Claude Code answers (up to 2 min)")
    if claude_ready(m):
        o.ok("signed in, and it answers")
        m.claude_ok = True
        return
    if claude_refused(m):
        return
    if not t.ok:
        o.need("claude_signin", "sign in to Claude Code: run 'claude' once in Terminal",
               answer="run 'claude' in Terminal, sign in, type /exit; then re-run")
        o.warn("no terminal to wait for the Claude Code sign-in: run 'claude' once in Terminal, then re-run this script")
        return
    os.makedirs(os.path.join(HOME, "alta_system"), exist_ok=True)
    poll, bound = int(env("ALTA_CLAUDE_POLL", "10")), int(env("ALTA_CLAUDE_WAIT", "1800"))
    signin = os.path.join(HOME, ".config", "alta", "claude-signin.command")
    P.terminal_command_file(signin, SIGNIN_STEPS, [m.claude])
    if m.welcome_started:
        # The Alta window signs in from the app (claude auth login, the browser opens on claude.ai); a second Terminal
        # window on top of it only confused people. It keeps a "Use Terminal instead" button for when that fails.
        t.say("  Claude Code is not signed in yet. In the Alta window, click \"Sign in to Claude\":")
        t.say("  your browser opens on claude.ai; sign in, click Authorize, and come back.")
        t.say("  (No Alta window? Open a SECOND Terminal window with Cmd+N and run:  cd ~/alta_system && claude)")
        t.say("")
        t.say(f"  This window checks every {poll} s and continues by itself.")
        t.say("  To continue without Claude Code, type skip and press Enter here.")
    elif P.open_in_terminal(signin):
        t.say("  Claude Code is not signed in yet. A SECOND Terminal window just opened with Claude Code in it.")
        t.say("  (If you don't see it, open one yourself with Cmd+N and run:  cd ~/alta_system && claude)")
    else:
        t.say("  Claude Code is not signed in yet. Leave this window open, open a SECOND Terminal window (Cmd+N) and run:")
        t.say("")
        t.say("      cd ~/alta_system && claude")
    if not m.welcome_started:
        signin_steps(t, poll)
    o.to_log("  waiting for the Claude Code sign-in (Alta window, or cd ~/alta_system && claude)")
    waited, noted = 0, False
    mark0 = claude_auth_mark(m) if claude_stale(m) else ""
    while True:
        kind, ans = t.read(poll)
        if kind == "eof":
            o.die(EOF_MSG)
        if kind == "line" and ans.strip() in ("skip", "SKIP"):
            o.warn("Claude Code not signed in: run 'claude' once, then re-run this script")
            break
        if model_switched(m):
            m.claude = ""
            break
        waited += poll
        if claude_signed_in(m) and (not mark0 or claude_auth_mark(m) != mark0):
            if claude_first_run_done() and claude_answers(m):
                o.ok("signed in, and it answers")
                m.claude_ok = True
                break
            if claude_refused(m):
                break
            if not noted and not claude_first_run_done():
                t.say("  signed in; waiting for Claude Code's first run to finish (type /exit at its prompt)")
                noted = True
        if waited >= bound:
            o.warn(f"Claude Code still not answering after {bound // 60} min: run 'claude' once, then re-run this script")
            break


# ------------------------------------------------------------------ R5 / R6 OpenClaw app and CLI
# R6, the CLI and its Gateway, is what the first agent needs: the part machine installs it. R5, the app, is a window on
# the same agent (about 300 MB): the part tools installs it, once the agent answers.
def with_percent(o, what, percent, job, share=(0, 1)):
    """Runs job() and says how far it is as percent() (0 to 100) goes up, so a page shows it on a slow network. Never above
    95: only the end of the step says it is there. `share`: this download is the i-th (from 0) of n in its step, and the
    percentage said is the step's. Returns what job() returns, raises what it raises."""
    every, last, got = float(env("ALTA_PULL_POLL", "3") or 3), 0, {}

    def work():
        try:
            got["value"] = job()
        except BaseException as e:   # raised again below, in the step
            got["error"] = e

    th = threading.Thread(target=work, daemon=True)
    th.start()
    while True:
        th.join(every)
        if not th.is_alive():
            break
        pct = int((100 * share[0] + min(95, percent())) / share[1])
        if pct > last:
            o.say(f"downloading {what}: {pct}%")
            last = pct
    if "error" in got:
        raise got["error"]
    return got["value"]


OC_RELEASES = "https://api.github.com/repos/openclaw/openclaw/releases?per_page=30"
OC_RELEASES_PAGE = "https://github.com/openclaw/openclaw/releases"
# The app's own update feed: each release with the oldest macOS it opens on (26.2 since 2026.10.10, 15.0 before).
OC_APPCAST = "https://raw.githubusercontent.com/openclaw/openclaw/main/appcast.xml"


def oc_app_asset():
    """(name, url, sha256, bytes) of the newest stable release's arm64 DMG, or None."""
    rc, out, _ = run(["curl", "-fsSL", "--retry", "3", OC_RELEASES], timeout=120)
    try:
        rels = json.loads(out) if rc == 0 else []
    except ValueError:
        rels = []
    for rel in rels if isinstance(rels, list) else []:
        if rel.get("draft") or rel.get("prerelease"):
            continue
        for a in rel.get("assets") or []:
            if re.fullmatch(r"OpenClaw-[0-9.]+-arm64\.dmg", a.get("name", "")):
                return a["name"], a.get("browser_download_url", ""), (a.get("digest") or "").replace("sha256:", "", 1), a.get("size") or 0
    return None


def version_tuple(text):
    """(26, 2) for "26.2"; () when it does not start with a number."""
    m = re.match(r"\d+(?:\.\d+)*", str(text or "").strip())
    n = [int(x) for x in m.group(0).split(".")] if m else []
    while n and n[-1] == 0:
        n.pop()
    return tuple(n)


def oc_app_too_new():
    """(macOS the newest OpenClaw app needs, macOS of this Mac) when it would not open here, else None (also when either
    is not known: the download then goes on). An older app is never taken instead: it refuses the state the current
    OpenClaw CLI writes."""
    rc, here, _ = run(["sw_vers", "-productVersion"], timeout=15)
    here = here.strip()
    if rc != 0 or not version_tuple(here):
        return None
    rc, feed, _ = run(["curl", "-fsSL", "--retry", "3", OC_APPCAST], timeout=60)
    needs = {}
    for item in re.findall(r"<item>.*?</item>", feed if rc == 0 else "", re.S):
        v = re.search(r"<sparkle:shortVersionString>\s*([0-9.]+)", item)
        n = re.search(r"<sparkle:minimumSystemVersion>\s*([0-9.]+)", item)
        if v and n:
            needs[version_tuple(v.group(1))] = n.group(1)
    if not needs:
        return None
    need = needs[max(needs)]
    return (need, here) if version_tuple(here) < version_tuple(need) else None


def oc_app_install(o):
    if P.app_installed("OpenClaw"):
        o.ok(f"already in {P.apps_dir()}")
        return
    old = oc_app_too_new()
    if old:
        o.ok(f"no OpenClaw app on this Mac: it needs macOS {old[0]} or later (here: {old[1]}). The CLI and its Gateway do "
             "the work; after an update of macOS, this step installs the app")
        return
    asset = oc_app_asset()
    if not asset or not asset[1]:
        o.warn(f"No arm64 DMG found (GitHub API unreachable or rate-limited?): download it from {OC_RELEASES_PAGE}")
        return
    name, url, digest, size = asset
    tmp = tempfile.mkdtemp()
    dmg = os.path.join(tmp, name)
    try:
        o.say(f"downloading {name}")
        # each stage reports its own failure (the old single "download or mount failed" hid which one)
        try:
            dl_rc = with_percent(o, "the OpenClaw app", lambda: 100 * os.path.getsize(dmg) / size if size and os.path.exists(dmg) else 0,
                                 lambda: subprocess.run(["curl", "-fsSL", "--retry", "3", "--retry-delay", "3", "--retry-all-errors",
                                                         "-o", dmg, url], stdin=subprocess.DEVNULL, stdout=o.stream,
                                                        stderr=o.stream).returncode)
        except OSError:
            dl_rc = 127
        if dl_rc != 0:
            o.warn(f"OpenClaw app: download of {name} failed (curl exit {dl_rc}): download it from {OC_RELEASES_PAGE}")
        elif digest and P.sha256_file(dmg) != digest:
            o.warn(f"OpenClaw app: {name} does not match GitHub's sha256 (incomplete download?): not installed, re-run this script")
        else:
            ok, stage, info = P.install_app_image(dmg)
            if ok:
                o.ok(f"{info} installed (signed, notarized)")
            elif stage == "mount":
                o.warn(f"OpenClaw app: hdiutil could not mount {name}: {info}")
            elif stage == "noapp":
                o.warn(f"OpenClaw app: no .app inside {name}")
            elif stage == "signature":
                o.warn("OpenClaw app failed the signature/Gatekeeper check: not installed")
            else:
                o.warn(f"OpenClaw app: copy to {P.apps_dir()} failed")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


OC_CLI_INSTALL = "curl -fsSL --proto '=https' --tlsv1.2 https://openclaw.ai/install.sh | bash -s -- --no-onboard --no-prompt"


def oc_find():
    if which("openclaw"):
        return True
    rc, out, _ = run(["npm", "prefix", "-g"], timeout=60)
    p = os.path.join(out.strip(), "bin")
    if rc == 0 and os.access(os.path.join(p, "openclaw"), os.X_OK):
        path_prepend(p)
    return bool(which("openclaw"))


def oc_version():
    return (run(["openclaw", "--version"], timeout=30)[1].strip().splitlines() or ["openclaw"])[0]


# What the CLI's packages put in npm's cache on an empty machine (openclaw 2026.12): npm says no percentage by itself, so
# the one shown is what has arrived against what is expected.
OC_CLI_BYTES = 360 * 1024 * 1024


def npm_cache_bytes():
    """How much npm's cache holds now, its files still arriving included."""
    top, total = os.path.join(env("npm_config_cache") or os.path.expanduser("~/.npm"), "_cacache"), 0
    for d, _, files in os.walk(top):
        for f in files:
            try:
                total += os.lstat(os.path.join(d, f)).st_size
            except OSError:   # npm moves a file once it is whole
                pass
    return total


def r5_openclaw_app(m):
    if flag("SKIP_OPENCLAW_APP") or not oc_find():   # another runtime: nothing of OpenClaw here
        return
    o = m.out
    o.step("R5")
    if not P.DESKTOP_APPS:
        o.ok("no OpenClaw app on Linux: the CLI and its Gateway service (systemd --user) do the work")
    elif P.app_installed("OpenClaw"):
        o.ok(f"in {P.apps_dir()}")
    elif not m.writes:
        o.diff(f"install the OpenClaw app (newest signed arm64 DMG) in {P.apps_dir()}")
    else:
        oc_app_install(o)


def r6_openclaw_cli(m):
    if flag("SKIP_OPENCLAW_SETUP"):
        return
    o = m.out
    o.step("R6")
    if oc_find():
        o.ok(oc_version())
        return
    if not m.writes:
        o.diff("install the OpenClaw CLI (openclaw.ai/install.sh --no-onboard)")
        return
    before = npm_cache_bytes()
    code = with_percent(o, "OpenClaw", lambda: 100 * (npm_cache_bytes() - before) / OC_CLI_BYTES,
                        lambda: install_script(OC_CLI_INSTALL, o))
    if oc_find():
        o.ok("installed: " + oc_version())
    else:
        # The part is not done without its CLI: a FAIL, so the part's proof stays red and the page says why.
        o.fail("the OpenClaw CLI did not install" + (f" (its installer stopped with code {code}, see the log)" if code else " (not on PATH after its installer, see the log)")
               + ". Run this step again; if npm says EACCES, its cache ~/.npm belongs to another user")


# ------------------------------------------------------------------ R7 - R10 OpenClaw provider, agent, Gateway, check
# Docs: docs.openclaw.ai install/index, cli/onboard, cli/gateway. Every step checks first, so a re-run skips what is
# done. The model chosen in R2 is set up with no question at all (Codex: only OpenAI's browser sign-in): defaults are
# chosen for the user (quickstart, Gateway service, agent id main), every choice is editable later (openclaw configure).
# The interactive wizard stays as the fallback, or on demand with ALTA_OPENCLAW_WIZARD=1.
OC_SKIPS = ["--install-daemon", "--agent-name", "main", "--skip-channels", "--skip-skills", "--skip-search", "--skip-hooks",
            "--skip-ui"]
OC_WIZARD = ["openclaw", "onboard", "--classic", "--flow", "quickstart", "--install-daemon", "--agent-name", "main",
             "--skip-channels", "--skip-skills", "--skip-search", "--skip-hooks", "--skip-ui"]


def gateway_up():
    return run(["openclaw", "gateway", "status", "--require-rpc"], timeout=60)[0] == 0


def oc_ollama_provider(m):
    """Register the local Ollama server as OpenClaw's `ollama` provider in openclaw.json, with no terminal. A model on
    this computer needs no sign-in, but OpenClaw 2026.12 still wants a credential for the provider: `openclaw onboard
    --auth-choice ollama` saves it as an auth profile in its state database, which `openclaw agent exec` (R10, a
    temporary state dir) does not see: "Unknown model: ollama/... Ollama requires authentication to be registered as a
    provider" (Alta OS Setup, 2026-12-11). The provider entry in the config is read by every run. Docs:
    docs.openclaw.ai providers/ollama (setup, recipes): native URL (no /v1) and the `ollama-local` marker, which is no
    secret (loopback needs no real credential). Only when unset: an owner's own entry is kept. "set" when written
    now, "kept" when already there, "" when OpenClaw refused it."""
    rc, out, _ = run(["openclaw", "config", "get", "models.providers.ollama"], timeout=60)
    if rc == 0 and out.strip():
        return "kept"
    entry = json.dumps({"baseUrl": OL.url(), "apiKey": "ollama-local", "api": "ollama"}, separators=(",", ":"))
    if append_log_run(["openclaw", "config", "set", "models.providers.ollama", entry, "--strict-json"], m.log,
                      timeout=60) == 0:
        m.out.ok(f"OpenClaw knows the local model server ({OL.url()}): no sign-in needed")
        return "set"
    m.out.warn("OpenClaw did not accept the local model server (openclaw config set models.providers.ollama)")
    return ""


def oc_quick_onboard(m):
    o = m.out
    base = ["openclaw", "onboard", "--non-interactive", "--accept-risk", "--flow", "quickstart"]
    if m.model == "claude":
        if not m.claude_ok:
            return False
        o.say("Setting up OpenClaw with your Claude subscription (no questions).")
        return append_log_run(base + ["--auth-choice", "anthropic-cli"] + OC_SKIPS + ["--suppress-gateway-token-output"],
                              m.log) == 0
    if m.model == "local":
        m.local_model = m.local_model or env("ALTA_LOCAL_MODEL") or local_model_for_ram()
        if m.ollama_pull:
            o.say(f"waiting for {m.local_model} to finish downloading (log: {pull_log()})")
            wait_pull(m)
        if run(["ollama", "show", m.local_model], timeout=60)[0] != 0 and \
                OL.pull("ollama", m.local_model, os.path.join(P.logs_dir(), "alta-ollama-pull.log"), say=o.say)[0] != 0:
            return False
        o.say(f"Setting up OpenClaw with {m.local_model} on {P.HERE} (no questions).")
        provider = oc_ollama_provider(m)
        if append_log_run(base + ["--auth-choice", "ollama", "--custom-model-id", m.local_model] + OC_SKIPS
                          + ["--suppress-gateway-token-output"], m.log) == 0:
            return True
        # the onboarding stopped after its model step (Gateway, health): the provider still answers on its own
        return provider and oc_default_model() == f"ollama/{m.local_model}" and oc_answers(m)
    if m.model == "codex":
        # OpenAI's sign-in is interactive only (browser): it talks to the terminal directly, never to the log
        if not m.tty.ok:
            return False
        o.say("Setting up OpenClaw with your ChatGPT subscription: your browser opens to sign in to OpenAI.")
        return tty_run(["openclaw", "onboard", "--accept-risk", "--flow", "quickstart", "--auth-choice", "openai"]
                       + OC_SKIPS, m.tty) == 0
    return False


# What a model of this computer does without: tools with another way in (`exec` runs programs, `edit` and `write` files,
# a question is asked in the answer) or that start more turns of the one model there is. Their texts are read before
# every first answer: 58,000 characters without this, 47,000 with it (OpenClaw 2026.12.20, 2026-12-24).
LOCAL_DENY = ["apply_patch", "ask_user", "github_read", "github_search", "openclaw", "progress_card", "session_project",
              "sessions_spawn", "sessions_yield", "subagents", "agents_wait"]
# How long the model stays in memory after an answer. Ollama keeps what the model has read as long as it is loaded; the
# service's own 2 minutes (engine/scripts/brain) made it read everything again at almost every question.
LOCAL_KEEP = "1h"
# How long OpenClaw waits for the next words of the model, in seconds. Its own 5 minutes cut a slow answer while the model
# still read the question, then asked everything again; the summary of a long conversation had 3 (VM of 16 GB, 2026-12-25).
LOCAL_WAIT = 1800


def oc_local_profile(m):
    """OpenClaw's settings for a model of this computer, each only when unset: the tools it does without
    (`tools.byProvider.ollama`, which touches no other provider), how long it stays loaded (the `keep_alive` of its
    requests), and how long its answers and the summaries of a conversation are waited for. Docs:
    gateway/config-tools/tool-policy, providers/ollama/recipes, gateway/local-models, concepts/agent-loop (timeouts)."""
    ref = oc_default_model()
    if not m.writes or not ref.startswith("ollama/"):
        return
    done = []
    for path, value in (("tools.byProvider.ollama", {"deny": LOCAL_DENY}), (f'agents.defaults.models["{ref}"].params.keep_alive', LOCAL_KEEP),
                        ("models.providers.ollama.timeoutSeconds", LOCAL_WAIT), ("agents.defaults.compaction.timeoutSeconds", LOCAL_WAIT)):
        rc, out, _ = run(["openclaw", "config", "get", path], timeout=60)
        if rc == 0 and out.strip():
            continue
        done.append(append_log_run(["openclaw", "config", "set", path, json.dumps(value, separators=(",", ":")), "--strict-json"],
                                   m.log, timeout=60) == 0)
    if done and all(done):
        m.out.ok("OpenClaw set for a model of this computer: fewer tools to read, it stays loaded between questions, and a slow answer is waited for")
    elif done:
        m.out.warn("OpenClaw did not accept the settings of a model of this computer: its first answers take longer")


# What the main agent reads before its first answer, in tokens: OpenClaw's own words, the engine's blocks, the tools left
# by LOCAL_DENY (47,000 characters), then the first words of a conversation. And the longest a first answer may take before the person is told.
LOCAL_READS, LOCAL_WRITES, LOCAL_SLOW_S = 14000, 80, 180


def local_speed(m):
    """A model of this computer answers the test question, which is short, long before it can answer as the agent: its
    speed is measured, and a computer too slow for it is said, for the person to choose (VM of 16 GB, 2026-12-24: 7 to
    19 tokens a second, no answer in 5 minutes, and the install said it was ready). The estimate stays in the log: past
    LOCAL_SLOW_S it is no promise, since a conversation only gets longer (said 6 min, the first answer took 28, and the
    next never came, 2026-12-25). ALTA_LOCAL_SLOW=keep: chosen."""
    ref = oc_default_model()
    if not ref.startswith("ollama/"):
        return
    m.out.say("measuring how fast this computer reads with this model")
    got = OL.speed(ref.split("/", 1)[1])
    if not got:
        m.out.warn("the speed of the model could not be measured")
        return
    first = LOCAL_READS / got[0] + LOCAL_WRITES / got[1]
    minutes = max(1, round(first / 60))
    said = f"{got[0]:.0f} tokens read a second: about {f'{minutes} min' if first >= 60 else f'{first:.0f} s'} before a first answer"
    if first <= float(env("ALTA_LOCAL_SLOW_S") or LOCAL_SLOW_S):
        m.out.ok(said)
        own_work_back(m)
    elif env("ALTA_LOCAL_SLOW") == "keep":
        m.out.warn(f"{said} (kept, as chosen)")
        own_work_paused(m)
    else:
        m.out.need("local_slow", f"this computer is slow for this model: {said}",
                   answer="alta-step mind apply --model claude|codex, or --model local --slow keep")
        m.out.warn(f"this computer is slow for this model: {said}")


def own_work_paused(m):
    """The AI is too slow to work on its own and to answer at the same time (lib/alta_own_work.py). Once: one the owner
    turns on after that stays on."""
    if OW.paused() is not None:
        return
    jobs = all_jobs()
    if jobs is None:
        m.out.warn("could not read your automations: run this step again to pause the ones that would slow the answers down")
        return
    done = [j["declarationKey"] for j in jobs if OW.own(j) and j.get("enabled") and oc(["automations", "disable", str(j["id"])])[0] == 0]
    OW.pause(done)
    m.out.ok("the work the agents do on their own is paused: this computer is too slow to do it and to answer at the same time")


def own_work_back(m):
    """The AI is no longer a slow one: what was paused for it is on again."""
    keys = OW.paused()
    if keys is None:
        return
    jobs = all_jobs()
    if jobs is None or any(oc(["automations", "enable", str(j["id"])])[0] != 0
                           for j in jobs if j.get("declarationKey") in keys and not j.get("enabled")):
        m.out.warn("could not turn the paused automations on again: run this step again")
        return
    OW.over()
    if keys:
        m.out.ok(f"{len(keys)} automation(s) paused for a slow AI are on again")


def verify_tools(model):
    """The commands the final check looks for. Linux: the distribution's python3 (3.9+), and Homebrew only where it
    is the package manager (the Ubuntu VM run, 2026-12-03, reported 'missing: brew python3.13')."""
    tools = "brew git gh uv node python3.13 jq ollama ffmpeg bun gbrain openclaw".split()
    if P.NAME == "linux":
        tools = ["python3" if c == "python3.13" else c for c in tools if c != "brew" or P.pkg_manager() == "brew"]
    return tools + (["claude"] if model == "claude" else [])


def oc_answers(m):
    """Live check: one embedded agent turn (openclaw agent exec: temporary state dir, your ordinary config, the
    configured runtime, Claude CLI included). `models status --probe` needs the Gateway stopped and `models status
    --check` exits 1 for Claude CLI sign-in ("indeterminate"), so neither tells whether the model answers. One short
    paid call (~0.1 USD). Card 3be798e3: no tools and no workspace: the turn runs in an empty temp dir (--cwd, removed
    after) with every tool denied, bounded to 300 s; the JSON is captured, never read through a held-open pipe.
    A Gateway that just (re)started runs a short offline maintenance of its state database; a turn in that window
    fails with "undergoing offline maintenance ... retry when it finishes" (M4 Pro clean run, 2026-12-02), which is no
    answer about the model: wait and retry (up to ~2 min) instead of reopening the OpenClaw setup."""
    if m.oc_live:
        return True
    d = tempfile.mkdtemp()
    try:
        for _ in range(8):
            _, out, _ = run(["openclaw", "agent", "exec", "--json", "--cwd", d, "--timeout", "240", "--config-override",
                             '{"tools":{"deny":["*"]}}', "Reply with exactly: smoke-ok"], timeout=300, cwd=d)
            try:
                final = json.loads(out).get("final") or ""
            except (ValueError, AttributeError):
                final = ""
            # a small local model paraphrases: "Smoke OK." (qwen3:0.6b, Ubuntu VM, 2026-12-03) is an answer too
            if isinstance(final, str) and "smokeok" in re.sub(r"[^a-z]", "", final.lower()):
                m.oc_live = True
                break
            if not re.search(r"offline maintenance|retry when it finishes", out, re.I):
                break
            time.sleep(int(env("ALTA_OC_RETRY_SLEEP", "15")))
    finally:
        shutil.rmtree(d, ignore_errors=True)
    return m.oc_live


def oc_lan_discovery_off(m):
    """No Bonjour/mDNS advertising on the local network: `discovery.mdns.mode` "off" in openclaw.json, set before the
    Gateway first starts. On macOS OpenClaw's bundled bonjour plugin advertises the Gateway by multicast by default,
    and macOS then asks 'Allow "node" to find devices on local networks?' (fresh VM, 2026-12-05); this install binds
    the Gateway to 127.0.0.1, so nothing on the network has to find it (docs: gateway/bonjour, gateway/config-runtime:
    "off" suppresses LAN multicast advertising). Only when unset: an owner's own mode is kept; `openclaw onboard`
    keeps the key (no --reset). Turn it back on with `openclaw config set discovery.mdns.mode '"minimal"'`."""
    if not m.writes:
        return
    rc, out, _ = run(["openclaw", "config", "get", "discovery.mdns.mode"], timeout=60)
    if rc == 0 and out.strip():
        return
    run(["openclaw", "config", "set", "discovery.mdns.mode", '"off"', "--strict-json"], timeout=60)


# The provider of OpenClaw's default model, per mind (server/checks/model.mjs reads the same).
MIND_PROVIDERS = {"local": ("ollama", "lmstudio", "omlx", "vllm", "sglang", "llama-cpp", "llamacpp", "apple-fm"),
                  "claude": ("anthropic",), "codex": ("openai",)}


def oc_default_model():
    rc, out, _ = run(["openclaw", "config", "get", "agents.defaults.model.primary"], timeout=60)
    return out.strip().strip('"') if rc == 0 else ""


def oc_other_mind(m, current):
    """The mind asked for this run (--model) when OpenClaw's default model is another one's, else None. A provider that
    still answers is kept only when nothing was asked: an explicit choice is followed (the game's "Change")."""
    if not m.model_asked or m.model not in MODELS or not current or "/" not in current:
        return None
    return None if current.split("/")[0] in MIND_PROVIDERS[m.model] else m.model


def oc_follow_choice(m, current):
    """Apply: point OpenClaw's default model at the mind asked for. Local: the model on this computer (downloaded if
    missing), `openclaw models set ollama/<model>`. Claude, Codex: OpenClaw's own sign-in, which needs a terminal
    (`models auth login` refuses without a TTY); without one it is a need the game answers with its own step."""
    o = m.out
    if m.model == "local":
        m.local_model = m.local_model or env("ALTA_LOCAL_MODEL") or local_model_for_ram()
        if m.ollama_pull:
            wait_pull(m)
        if run(["ollama", "show", m.local_model], timeout=60)[0] != 0 and \
                OL.pull("ollama", m.local_model, os.path.join(P.logs_dir(), "alta-ollama-pull.log"), say=o.say)[0] != 0:
            o.warn(f"{m.local_model} could not be downloaded: OpenClaw keeps {current}")
            return
        if oc_ollama_provider(m) and append_log_run(["openclaw", "models", "set", f"ollama/{m.local_model}"], m.log) == 0:
            o.ok(f"OpenClaw now thinks with {m.local_model} on {P.HERE} (was {current})")
            m.oc_live = False   # the live check (R10) asks the new model
        else:
            o.warn(f"OpenClaw could not switch to {m.local_model}: it keeps {current}")
        return
    login = ["openclaw", "models", "auth", "login", "--provider"] + \
        (["anthropic", "--method", "cli"] if m.model == "claude" else ["openai"]) + ["--set-default"]
    if m.model == "claude" and not m.claude_ok:
        o.warn(f"Claude Code is not signed in yet: OpenClaw keeps {current}")
    elif m.tty.ok:
        if tty_run(login, m.tty) == 0:
            o.ok(f"OpenClaw now thinks with {model_label(m.model)} (was {current})")
            m.oc_live = False
        else:
            o.warn(f"OpenClaw did not switch to {model_label(m.model)}: it keeps {current}")
    else:
        o.need("openclaw_onboard", f"connect OpenClaw to {model_label(m.model)} (it thinks with {current} now)",
               answer=f"run '{' '.join(login)}' in a terminal, then re-run")


def r7_provider(m):
    if flag("SKIP_OPENCLAW_SETUP") or not which("openclaw"):
        return
    o = m.out
    o.step("R7")
    if not m.writes:
        current = oc_default_model()
        if oc_other_mind(m, current):
            o.diff(f"OpenClaw thinks with {current}: switch it to {model_label(m.model)}")
        elif current:
            o.ok(f"model provider configured: {current} (the live answer is checked at apply)")
        else:
            o.diff(f"set up OpenClaw with {model_label(m.model or 'local')} (openclaw onboard, no questions)")
        return
    # Only a live turn says the model answers: `models status --check` passed on a clean run (2026-12-02) while the
    # Claude CLI route was "indeterminate", so no setup ran and the inference check reopened the OpenClaw setup.
    if not P.user_services_ready():
        o.warn("the user service folder is writable by others: OpenClaw will not install its Gateway there")
    # Whether the model answers or not: Alta OS connects Claude before this step, and R9 then starts the Gateway for the
    # first time without `openclaw onboard` (fresh VM, 2026-12-24).
    oc_lan_discovery_off(m)
    answers = oc_answers(m)
    current = oc_default_model() if answers else ""
    if answers and oc_other_mind(m, current):
        oc_follow_choice(m, current)
    elif answers:
        o.ok("a model provider is already configured, and it answers")
    elif m.model == "local" and oc_default_model().startswith("ollama/") and oc_ollama_provider(m) == "set" \
            and oc_answers(m):
        # an earlier onboarding set the local model but left the provider unregistered: no new onboarding
        o.ok("the local model answers")
    elif not flag("ALTA_OPENCLAW_WIZARD") and oc_quick_onboard(m):
        o.ok(f"OpenClaw set up with {model_label(m.model)} (change it later with 'openclaw configure')")
    elif m.model == "claude" and m.claude_refusal:
        o.warn("OpenClaw waits for Claude to answer: nothing else to set up here")
    elif m.tty.ok:
        o.say("The OpenClaw setup opens on this terminal: pick your AI provider and sign in (browser or key, masked).")
        if m.claude_ok:
            o.say(f"Claude Code is already signed in on {P.HERE} (step above), if you use your Claude subscription.")
        o.say("It also installs the Gateway as a background service. Channels come next, in this script.")
        if tty_run(OC_WIZARD, m.tty) != 0:
            o.warn("OpenClaw setup did not finish: re-run this script (it starts again here)")
    else:
        o.need("openclaw_onboard", "set up OpenClaw's model provider (sign-in on the terminal)",
               answer="run 'openclaw onboard --install-daemon', then re-run")
        o.warn("no terminal for the OpenClaw setup: run 'openclaw onboard --install-daemon', then re-run this script")


def r8_main_agent(m):
    """The engine (alta-bootstrap S1, skills mirror, automations) targets the agent id "main". --agent-name main keeps
    it; an older run where the owner typed a display name (e.g. "Altaïs" became id "alta-s") is reported here."""
    if flag("SKIP_OPENCLAW_SETUP") or not which("openclaw"):
        return
    o = m.out
    o.step("R8")
    rc, out, _ = run(["openclaw", "agents", "list", "--json"], timeout=60)
    try:
        ids = [a.get("id") for a in json.loads(out)] if rc == 0 else []
    except (ValueError, AttributeError, TypeError):
        ids = []
    if "main" in ids:
        o.ok("agent main present")
    elif not m.writes:
        o.diff("no agent with id 'main' yet (the OpenClaw setup creates it)")
    else:
        o.warn("no agent with id 'main' (openclaw agents list): the engine installs into 'main'. Run 'openclaw agents add "
               f"main --workspace {RT.runtime_home(tilde=True)}/workspace' and move the channel bindings, or re-run the onboarding with "
               "--agent-name main")


def r9_gateway(m):
    if flag("SKIP_OPENCLAW_SETUP") or not which("openclaw"):
        return
    o = m.out
    o.step("R9")
    if gateway_up():
        if m.writes:
            # A provider sign-in made while the Gateway ran is saved but not loaded ("Model auth changes were saved,
            # but the local Gateway could not refresh them", alta-run5 2026-12-05): an apply restarts it once.
            run(["openclaw", "gateway", "restart"], timeout=120)
            for _ in range(30):
                if gateway_up():
                    break
                time.sleep(int(env("ALTA_GATEWAY_POLL", "2")))
            if gateway_up():
                o.ok("running (restarted to load the current sign-in)")
            else:
                o.warn("Gateway not reachable after a restart: run 'openclaw gateway status' (and 'openclaw doctor')")
            return
        o.ok("running")
        return
    if not m.writes:
        o.diff("install and start the OpenClaw Gateway service (openclaw gateway install)")
        return
    run(["openclaw", "gateway", "install"], timeout=300)   # installs and starts; an existing service stays as it is
    if not gateway_up():
        run(["openclaw", "gateway", "start"], timeout=120)
    for _ in range(30):
        if gateway_up():
            break
        time.sleep(int(env("ALTA_GATEWAY_POLL", "2")))
    if gateway_up():
        o.ok("installed and running")
    else:
        o.warn("Gateway not reachable: run 'openclaw gateway status' (and 'openclaw doctor')")


def r10_inference(m):
    if flag("SKIP_OPENCLAW_SETUP") or not which("openclaw"):
        return
    o = m.out
    o.step("R10")
    if not m.writes:
        o.ok("not run in plan or check (one paid agent turn): apply runs it")
        return
    if m.model == "claude" and m.claude_refusal and not m.oc_live:
        o.warn("inference check not run: Claude refuses to answer (said above)")
        return
    if m.model == "local":
        oc_local_profile(m)
        o.say("asking the local model a test question")
    for attempt in (1, 2):
        if oc_answers(m):
            o.ok("the model answers")
            m.openclaw_ok = True
            break
        # First the same no-questions setup as R7 (your choice from the Alta window); the OpenClaw setup in this
        # Terminal only if that does not answer either.
        if attempt == 1 and not flag("ALTA_OPENCLAW_WIZARD") and oc_quick_onboard(m) and oc_answers(m):
            o.ok(f"the model answers (set up again with {model_label(m.model)})")
            m.openclaw_ok = True
            break
        if attempt == 1 and m.tty.ok:
            o.say("The model did not answer. The OpenClaw setup opens again: choose or re-sign the provider.")
            tty_run(OC_WIZARD, m.tty)
    if m.openclaw_ok and m.model == "local":
        local_speed(m)
    elif m.openclaw_ok:
        own_work_back(m)
    if not m.openclaw_ok:
        o.warn("inference check failed: run 'openclaw agent exec \"Reply with exactly: smoke-ok\"' to see why, then re-run this script")


# ------------------------------------------------------------------ R11 Telegram
# O2 (known issues): the owner types the token here; no agent-driven setup tool is involved. The bot token is read
# hidden from the terminal, kept in memory (never in this process's environment, echoed, logged or written), stored in
# OpenClaw's secret store through stdin, and referenced from the config as a store SecretRef. Bot API calls pass the
# URL to curl on stdin (--config -), so the token never appears in a process list. The token is in the environment of
# exactly two commands, each for its own run: `openclaw channels add --use-env` (which validates it there) and
# `alta-bootstrap apply` (which pops it at start).
def tg_call(m, method, *kv):
    api = env("ALTA_TELEGRAM_API", "https://api.telegram.org")
    argv = ["curl", "-sS", "--max-time", "20", "--config", "-"]
    for x in kv:
        argv += ["--data-urlencode", x]
    _, out, _ = run(argv, timeout=30, input_text=f'url = "{api}/bot{m.tg["token"]}/{method}"\n')
    try:
        return json.loads(out)
    except ValueError:
        return {}


def setup_wait(m):
    """True once the Alta window has the setup answers (setup = done); False to answer in this Terminal instead (no
    window, Enter pressed, input closed, or ALTA_SETUP_WAIT seconds without an answer)."""
    if not m.welcome_started or m.setup_here:
        return False
    if answers_get("setup") == "done":
        return True
    t, poll, bound, waited = m.tty, int(env("ALTA_SETUP_POLL", "5")), int(env("ALTA_SETUP_WAIT", "3600")), 0
    if t.ok:
        t.write("  Your Daemon is asking a few setup questions in the Alta window (your name, memory, Telegram).\n"
                "  Answer there, or press Enter to answer here instead: ")
    while waited < bound:
        if t.ok:
            kind, _ = t.read(poll)
            if kind in ("line", "eof"):   # Enter, or input closed
                t.write("\n")
                m.setup_here = True
                return False
        else:
            time.sleep(poll)
        if answers_get("setup") == "done":
            if t.ok:
                t.write("\n")
            return True
        waited += poll
    if t.ok:
        t.write("\n")
    return False


def oc(argv, timeout=60, input_text=None, env_=None):
    return run(["openclaw"] + argv, timeout=timeout, input_text=input_text, env_=env_)


def tg_into_openclaw(m):
    """Into OpenClaw: secret store (stdin) -> store SecretRef in the config -> channel enabled (--use-env validates),
    the group allowed, the owner allowed in it."""
    o, tg = m.out, m.tg
    if oc(["secrets", "store", "set", "TELEGRAM_BOT_TOKEN", "--kind", "secret", "--value-file", "-"],
          input_text=tg["token"])[0] == 0:
        o.ok("token saved in OpenClaw's secret store (TELEGRAM_BOT_TOKEN)")
    else:
        o.warn("could not save the token in OpenClaw's secret store")
    rc, cur, _ = oc(["config", "get", "channels.telegram.botToken", "--json"])
    cur = cur.strip() if rc == 0 else ""
    if not cur:
        if oc(["config", "set", "channels.telegram.botToken", "--ref-provider", "default", "--ref-source", "store",
               "--ref-id", "TELEGRAM_BOT_TOKEN"])[0] == 0:
            o.ok("config: channels.telegram.botToken -> store SecretRef")
        else:
            o.warn("could not set the botToken SecretRef")
    else:
        try:
            ref = json.loads(cur)
            same = isinstance(ref, dict) and ref.get("source") == "store" and ref.get("id") == "TELEGRAM_BOT_TOKEN"
        except ValueError:
            same = False
        if same:
            o.ok("botToken SecretRef already set")
        else:
            o.warn("channels.telegram.botToken already holds another value: left as it is (check it with openclaw config get)")
    child_env = dict(os.environ, TELEGRAM_BOT_TOKEN=tg["token"])
    if oc(["channels", "add", "--channel", "telegram", "--use-env"], env_=child_env)[0] == 0:
        o.ok("Telegram channel enabled")
    else:
        o.warn("openclaw channels add --channel telegram failed")
    g = tg["group"]
    if oc(["config", "get", f"channels.telegram.groups.{g}"])[0] != 0 and \
            oc(["config", "set", f"channels.telegram.groups.{g}", '{"requireMention": false}', "--strict-json"])[0] == 0:
        o.ok(f"group {g} allowed (no @mention needed in your topics)")
    if tg["owner_id"] and oc(["config", "get", "channels.telegram.groupAllowFrom"])[0] != 0 and \
            oc(["config", "set", "channels.telegram.groupAllowFrom", json.dumps([tg["owner_id"]]), "--strict-json"])[0] == 0:
        o.ok(f"you (Telegram user {tg['owner_id']}) may talk to your agents in the group")
    time.sleep(int(env("ALTA_TG_RELOAD_SLEEP", "3")))   # config hot reload starts the channel
    for line in oc(["channels", "status", "--channel", "telegram", "--probe"])[1].splitlines()[:6]:
        o.p("   " + line)


def tg_from_window(m):
    """Set up in the Alta window (bot checked, group with Topics, bot admin, you confirmed): read once, then deleted."""
    o, tg = m.out, m.tg
    try:
        with open(m.handoff, encoding="utf-8") as f:
            d = json.load(f)
        d = d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        d = {}
    try:
        os.unlink(m.handoff)
    except OSError:
        pass
    tg["token"], tg["group"] = str(d.get("token") or ""), str(d.get("group") or "")
    owner = str(d.get("owner_id") or "")
    tg["owner_id"] = owner if owner.isdigit() else ""
    me = tg_call(m, "getMe") if tg["token"] and re.match(r"-100[0-9]", tg["group"]) else {}
    if me.get("ok") is True:
        tg["bot_id"], tg["bot"] = str(me["result"].get("id", "")), str(me["result"].get("username", ""))
        tg["skip"] = False
        o.ok(f"bot @{tg['bot']} and group {tg['group']}, set up in the Alta window")
        tg_into_openclaw(m)
    else:
        tg.update(token="", group="", skip=True)
        o.warn("the Telegram setup from the Alta window did not check out: your agent sets Telegram up with you later")


def tg_ask(m):
    """ALTA_TELEGRAM=ask: the old in-script setup (bot token hidden, group with Topics, bot admin, the owner)."""
    o, t, tg = m.out, m.tty, m.tg
    t.say("  Create a bot with @BotFather in Telegram (/newbot) and paste its token here (hidden), or type skip.")
    while True:
        t.write("  Bot token (or skip): ")
        kind, tok = t.read(hidden=True)
        if kind == "eof":
            o.die(EOF_MSG)
        t.write("\n")
        if tok in ("skip", "SKIP"):
            tg.update(token="", skip=True)
            break
        if not tok:
            continue
        tg["token"] = tok
        me = tg_call(m, "getMe")
        if me.get("ok") is True:
            tg["bot_id"], tg["bot"] = str(me["result"].get("id", "")), str(me["result"].get("username", ""))
            o.ok(f"bot @{tg['bot']}")
            break
        t.say("  Telegram refused that token. Paste it again, or type skip.")
    if tg["skip"]:
        o.ok("Telegram skipped: your agents run without topics")
        return
    t.say("")
    t.say("  Now, in Telegram:")
    t.say("    1. Create a group. In its settings, turn on Topics.")
    t.say(f"    2. Add @{tg['bot']} to the group and make it an admin with 'Manage topics'.")
    t.say("    3. Send any message in the group (e.g. hello).")
    title = ""

    def line():
        kind, ans = t.read()
        if kind == "eof":
            o.die(EOF_MSG)
        return ans.strip()

    while not tg["group"]:
        t.write("  Press Enter when done (or paste the group chat id, -100...): ")
        ans = line()
        if ans:
            cand = ans
        else:   # getUpdates: forum supergroups the bot has seen (messages or its own admin change)
            upd = tg_call(m, "getUpdates", 'allowed_updates=["message","my_chat_member"]')
            if upd.get("ok") is not True:
                t.say("  Cannot read the bot's updates (already used by a running Gateway?): paste the group chat id instead.")
                continue
            seen = []
            for u in upd.get("result") or []:
                c = (u.get("message") or {}).get("chat") or (u.get("my_chat_member") or {}).get("chat") or {}
                if c.get("type") == "supergroup":
                    row = (str(c.get("id")), c.get("title") or "")
                    if row not in seen:
                        seen.append(row)
            seen.sort()
            if not seen:
                t.say("  No group seen yet: check steps 1-3 (send a message after adding the bot), then Enter.")
                continue
            if len(seen) == 1:
                cand = seen[0][0]
            else:
                t.say("  Groups seen by the bot:")
                for i, (cid, ttl) in enumerate(seen, 1):
                    t.say(f"    {i}. {ttl} ({cid})")
                t.write("  Number: ")
                k = line()
                cand = seen[int(k) - 1][0] if k.isdigit() and 0 < int(k) <= len(seen) else ""
        if not re.match(r"-100[0-9]", cand):
            t.say(f"  '{cand}' is not a supergroup id (-100...).")
            continue
        chat = tg_call(m, "getChat", f"chat_id={cand}")
        if (chat.get("result") or {}).get("is_forum") is not True:
            t.say(f"  Group {cand}: Topics are off (or the bot is not in it). Turn on Topics, then Enter.")
            continue
        mem = (tg_call(m, "getChatMember", f"chat_id={cand}", f"user_id={tg['bot_id']}").get("result") or {})
        if not (mem.get("status") == "creator" or (mem.get("status") == "administrator" and mem.get("can_manage_topics"))):
            t.say(f"  @{tg['bot']} is not an admin with 'Manage topics' in that group. Fix it, then Enter.")
            continue
        tg["group"] = cand
        title = re.sub(r"[\x00-\x1f\x7f]", "", (chat.get("result") or {}).get("title") or "")
    o.ok(f"group '{title}' ({tg['group']}): topics on, @{tg['bot']} admin with Manage topics")
    # Who may talk to the agents (groupAllowFrom): the last human sender in the group, confirmed by the user. Done before
    # the channel is enabled: once the Gateway polls the bot, getUpdates is no longer ours to read.
    while not tg["owner_id"]:
        snd = None
        for u in tg_call(m, "getUpdates").get("result") or []:
            msg = u.get("message") or {}
            if str((msg.get("chat") or {}).get("id")) == tg["group"] and not (msg.get("from") or {}).get("is_bot"):
                snd = msg.get("from") or {}
        if snd:
            name = re.sub(r"[\x00-\x08\x0b-\x1f\x7f]", "",
                          " ".join(x for x in (snd.get("first_name"), snd.get("last_name")) if x))
            user = re.sub(r"[\x00-\x08\x0b-\x1f\x7f]", "", snd.get("username") or "")
            t.write(f"  Last message in the group from: {name or '?'}{' @' + user if user else ''} "
                    f"(Telegram id {snd.get('id')}). Is this you? [Y/n] ")
            if line() not in ("n", "N", "no", "No", "non", "Non"):
                tg["owner_id"] = str(snd.get("id"))
                break
        t.write("  Send a message in the group yourself, then press Enter (or paste your Telegram user id, or type skip): ")
        ans = line()
        if ans in ("skip", "SKIP"):
            o.warn("no Telegram user allowed in the group yet: set channels.telegram.groupAllowFrom to your id")
            break
        if ans and not ans.isdigit():
            t.say(f"  '{ans}' is not a Telegram user id (digits only).")
        elif ans:
            tg["owner_id"] = ans
    if tg["owner_id"]:
        o.ok(f"you: Telegram user {tg['owner_id']}")
    tg_into_openclaw(m)


def tg_pending(m):
    """After the Alta window's setup answers (R12), before alta-bootstrap creates the topics: the bot and group finished
    in the window after R11 are picked up now; then what alta-bootstrap reads (ALTA_TELEGRAM=skip, or the group)."""
    tg = m.tg
    if tg["pending"]:
        if m.handoff and os.path.isfile(m.handoff) and os.path.getsize(m.handoff) > 0:
            tg_from_window(m)
        else:
            m.out.ok("Telegram not finished in the Alta window: your agent sets it up with you after the install")
    if tg["skip"]:
        os.environ["ALTA_TELEGRAM"] = "skip"
    elif tg["group"]:
        os.environ["ALTA_TELEGRAM_GROUP"] = tg["group"]


def r11_telegram(m):
    if flag("SKIP_OPENCLAW_SETUP") or not which("openclaw"):
        return
    o, tg = m.out, m.tg
    o.step("R11")
    if not m.writes:
        if cfg_get("telegram") == "skip":
            o.ok("skipped earlier (telegram = \"skip\" in system.toml)")
        elif oc(["config", "get", "channels.telegram.botToken"])[0] == 0:
            o.ok("bot configured" + (f", group {cfg_get('telegram_group')}" if cfg_get("telegram_group") else ""))
        else:
            o.ok("later: your agent sets Telegram up with you after the install (ALTA_TELEGRAM=ask: asked at apply)")
        return
    # The Alta window asks Telegram among the setup questions: wait for them (or Enter here), so its answer counts
    if m.welcome_started and not answers_get("telegram") and cfg_get("telegram") != "skip":
        setup_wait(m)
    m.handoff = os.path.join(m.welcome_tmp, "telegram.json") if m.welcome_tmp else ""
    if cfg_get("telegram") == "skip":
        tg["skip"] = True
        o.ok(f"skipped earlier (to add it: remove telegram = \"skip\" from {cfg_path()} and re-run)")
    elif cfg_get("telegram_group") and oc(["config", "get", "channels.telegram.botToken"])[0] == 0:
        tg["group"] = cfg_get("telegram_group")
        o.ok(f"bot configured, group {tg['group']} (topics: alta-bootstrap)")
    elif m.handoff and os.path.isfile(m.handoff) and os.path.getsize(m.handoff) > 0:
        tg_from_window(m)
    elif m.welcome_started and answers_get("telegram") == "yes":
        # Said yes in the Alta window, the bot and group not finished there yet: read after the window's setup questions
        # (R12), before alta-bootstrap creates the topics. Clean M4 run on the reference Mac mini, 2026-12-02: the window's
        # handoff landed a few seconds after this step had already settled on "later", and was never read.
        tg.update(skip=True, pending=True)
        o.ok("you're setting Telegram up in the Alta window: picked up after your setup answers")
    elif answers_get("telegram") == "later":
        tg["skip"] = True
        o.ok("later (your answer in the journey): your agent sets Telegram up with you when you ask")
    elif env("ALTA_TELEGRAM", "later") != "ask":
        # Card 10ddaac5: not during the install; your agent sets Telegram up with you afterwards (it can drive the
        # browser). ALTA_TELEGRAM=ask keeps the old in-script setup.
        tg["skip"] = True
        o.ok("later: your agent sets Telegram up with you after the install")
    elif not m.tty.ok:
        o.need("telegram", "the Telegram bot token and group (ALTA_TELEGRAM=ask)",
               answer="re-run in Terminal, or answer skip there")
        o.warn("no terminal for the Telegram setup: re-run this script in Terminal (or answer skip there)")
    else:
        tg_ask(m)


# ------------------------------------------------------------------ R13 1Password (optional)
def install_cask(m, cask, share=(0, 1)):
    o = m.out
    if P.pkg_installed(cask, cask=True):
        o.ok(cask)
        return
    if not m.writes:
        o.diff(P.pkg_hint(cask, cask=True))
        return
    secs = int(env("CASK_TIMEOUT", "900"))
    ok, rc = with_percent(o, cask, P.cask_download(cask), lambda: install_pkg(cask, o, cask=True, timeout=secs), share)
    if ok:
        o.ok(f"{cask} (installed)")
    elif rc == 2:
        o.warn(f"{cask} is not installed by this installer here: {P.pkg_hint(cask, cask=True)}")
    elif P.pkg_installed(cask, cask=True):
        o.warn(f"{cask} installed, but its setup step did not finish (stopped after {secs} s)")
    else:
        o.warn(f"brew install --cask {cask} failed or timed out: install it later with 'brew install --cask {cask}'")


def r13_onepassword(m):
    if m.onepass != "yes" or flag("SKIP_GUI_APPS"):
        return
    m.out.step("R13")
    install_cask(m, "1password")
    install_cask(m, "1password-cli")


# ------------------------------------------------------------------ the machine phase inside plan / apply / check
def memory_answers(m):
    """The memory's server answers, waited for. False after a FAIL."""
    if BS.wait(say=m.out.say):
        return True
    m.out.fail(BS.NO_ANSWER)
    return False


def g1_memory_gateway(m):
    """G1 (part memory): gbrain in the runtime. plan/check read `mcp.servers.gbrain`; apply runs gbrain_into_gateway, once
    the memory's server answers."""
    m.out.step("G1")
    if m.writes and not memory_answers(m):
        return "fail"
    if RT.current() == "hermes":
        return g1_memory_hermes(m)
    if not which("openclaw"):
        m.out.diff("OpenClaw is not installed yet (part machine)") if not m.writes else m.out.fail("OpenClaw is not installed yet")
        return
    if oc(["config", "get", "mcp.servers.gbrain"])[0] == 0:
        m.out.ok("mcp.servers.gbrain is set: your agents reach your memory")
        return
    if not m.writes:
        m.out.diff(f"connect gbrain to the Gateway (one scoped token in {RT.runtime_home(tilde=True)}/.env, mcp.servers.gbrain, one restart)")
        return
    gbrain_into_gateway(m)


def hermes(argv, timeout=60):
    own = os.path.join(HOME, ".local", "bin", "hermes")   # where its installer puts it
    prog = which("hermes") or (own if os.access(own, os.X_OK) else None)
    return run([prog] + argv, timeout=timeout) if prog else (127, "", "hermes is not installed")


def g1_memory_hermes(m):
    """G1 with Hermes: its gateway looks at its settings once a minute, so nothing is restarted."""
    o = m.out
    rc = hermes(["config", "get", "mcp_servers.gbrain"])[0]
    if rc == 127:
        o.diff("Hermes is not installed yet") if not m.writes else o.fail("Hermes is not installed yet")
        return
    if rc == 0:
        o.ok("mcp_servers.gbrain is set: the agent reaches its memory")
        return
    if not m.writes:
        o.diff(f"connect gbrain to Hermes (one scoped token in {RT.runtime_home(tilde=True)}/.env, mcp_servers.gbrain)")
        return
    if not gbrain_token(o, "hermes"):
        return
    entry = json.loads(GBRAIN_MCP_ENTRY)
    entry.pop("transport")
    if hermes(["config", "set", "mcp_servers.gbrain", json.dumps(entry)])[0] != 0:
        o.fail("could not connect the memory to Hermes: run this step again")
        return
    o.ok(f"the agent reaches its memory (gbrain, on {P.HERE} only), within a minute")


def y1_rhythm(m):
    """Y1 (part modules): "Daemon · rhythm" turned on once (marker ~/.config/alta/rhythm-enabled)."""
    m.out.step("Y1")
    if os.path.exists(os.path.join(HOME, ".config", "alta", "rhythm-enabled")):
        m.out.ok("turned on once already (what the owner changed since is kept)")
        return
    if not m.writes:
        m.out.diff("turn \"Daemon · rhythm\" on (once)")
        return
    rhythm_on(m)


def y2_automations(m):
    """Y2 (part modules, last): every automation turned on once, then the install marker."""
    m.out.step("Y2")
    if os.path.exists(INSTALL_MARKER):
        m.out.ok(f"turned on once already ({INSTALL_MARKER.replace(HOME, '~', 1)}): what the owner paused stays paused")
        return
    if not m.writes:
        m.out.diff("turn every automation on (once; those needing a missing command stay off), then write the install marker")
        return
    automations_on(m)


STEP_FNS = dict(MACHINE_BASE)
STEP_FNS.update(R1=r1_bun_gbrain, R2=r2_model, R3=r3_claude_code, R4=r4_claude_signin, R5=r5_openclaw_app,
                R6=r6_openclaw_cli, R7=r7_provider, R8=r8_main_agent, R9=r9_gateway, R10=r10_inference,
                R11=r11_telegram, R13=r13_onepassword, G1=g1_memory_gateway, Y1=y1_rhythm, Y2=y2_automations)


# The steps that install or set up OpenClaw itself. Another runtime is installed and given its mind by its own adapter
# (runtimes/<id>), before the part mind: these steps then do not exist.
OPENCLAW_STEPS = ("R5", "R6", "R7", "R8", "R9", "R10", "R11", "Y1", "Y2")


def machine_phase(opts, report, need_fn, ids):
    """The machine-library steps of one part (alta-bootstrap --part, engine/STEPS.md), in the order given, as report
    lines. opts: mode, non_interactive, steps (an optional subset). True when apply may go on."""
    if RT.current() != RT.DEFAULT:
        ids = [i for i in ids if i not in OPENCLAW_STEPS]
    print("== machine steps " + " ".join(ids))
    why = P.supported()
    if why:
        report.line("FAIL", "machine", why)
        return False
    m = Machine(opts["mode"], Out("report", report=report, need_fn=need_fn), non_interactive=bool(opts.get("non_interactive")))
    only = set(opts.get("steps") or [])
    m.onepass = answers_get("onepassword")
    try:
        for rid in ids:
            if only and rid not in only:
                continue
            if rid in ("R3", "R4", "R7") and "R2" in m.needed:
                continue
            if STEP_FNS[rid](m) == "fail" and m.writes:
                return False
    except Stop as e:
        report.line("FAIL", m.out.where or "machine", str(e))
        return False
    return True


GBRAIN_MCP_ENTRY = ('{"url":"http://127.0.0.1:3131/mcp","transport":"streamable-http",'
                    '"headers":{"Authorization":"Bearer ${GBRAIN_MCP_BEARER}"}}')


def gbrain_token(o, client):
    """One token of the memory's server for the runtime's agents, scoped read,write, kept only in the runtime's .env
    (0600) as GBRAIN_MCP_BEARER. True when it is there. It stays in this process's memory: never in an argv, a log or
    the output."""
    gb = which("gbrain")
    if not gb:
        o.fail("your memory (gbrain) is not installed yet: run this step again")
        return False
    if not P.service_status("ai.altasystem.gbrain-mcp"):
        o.fail("your memory's server is not running yet: run this step again")
        return False
    envf = RT.runtime_path(".env")
    try:
        old = open(envf, encoding="utf-8").read().splitlines()
    except FileNotFoundError:
        old = []
    except (OSError, UnicodeDecodeError):   # never written over: it holds the runtime's other keys
        o.fail(f"could not read {RT.runtime_home(tilde=True)}/.env, so your memory is not connected: check who owns that file, "
               "then run this command again")
        return False
    if not any(l.startswith("GBRAIN_MCP_BEARER=gbrain_") for l in old):
        _, out, _ = run([gb, "auth", "create", client, "--scopes", "read,write"], timeout=60)
        tok = next((l.strip() for l in out.splitlines() if re.fullmatch(r"\s*gbrain_[A-Za-z0-9_-]+\s*", l)), "")
        if not re.fullmatch(r"gbrain_[A-Za-z0-9_-]{16,}", tok):
            o.fail("could not give your agents access to your memory: ask your Daemon (gbrain-local, shared serve)")
            return False
        new = [l for l in old if not l.startswith("GBRAIN_MCP_BEARER=")] + ["GBRAIN_MCP_BEARER=" + tok]
        os.makedirs(os.path.dirname(envf), exist_ok=True)
        tmp = envf + ".alta-tmp"
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write("\n".join(new) + "\n")
        os.chmod(tmp, 0o600)
        os.replace(tmp, envf)
        tok = ""
    return True


def gbrain_into_gateway(m):
    """Your Daemon's memory, in the Gateway: alta-bootstrap loads the one shared `gbrain serve --http` (127.0.0.1:3131)
    but never mints or stores a token, so a fresh install had a brain no agent could reach ("gbrain not connected",
    clean run on a Mac mini, 2026-12-02). A token scoped read,write, kept only in the runtime's .env (0600) as
    GBRAIN_MCP_BEARER; openclaw.json holds the ${} reference only; the Gateway reads .env when it starts, so it is
    restarted once. The token stays in this process's memory: never in an argv, a log or the output."""
    o = m.out
    if not which("openclaw"):
        return
    if oc(["config", "get", "mcp.servers.gbrain"])[0] == 0:
        return   # connected already, any form: kept
    if not gbrain_token(o, "openclaw-gateway"):
        return
    if oc(["config", "set", "mcp.servers.gbrain", GBRAIN_MCP_ENTRY, "--strict-json"])[0] != 0:
        o.fail("could not connect your memory to OpenClaw: ask your Daemon (gbrain-local, shared serve)")
        return
    oc(["gateway", "restart"], timeout=120)
    o.ok(f"your agents reach your memory (gbrain, on {P.HERE} only)")


def all_jobs():
    """Every OpenClaw automation, disabled ones too (every page of the list is read), or None when any page of it cannot
    be read: a part of the list is never taken for the whole."""
    def call(argv):
        rc, out, _ = oc(argv)
        try:
            return json.loads(out) if rc == 0 and out.strip() else None
        except ValueError:
            return None
    page, jobs = call(["automations", "list", "--all", "--json"]), []
    while isinstance(page, dict):
        found = page.get("jobs") or []
        jobs += found
        if not page.get("hasMore"):
            return jobs
        if not found:
            break   # a page that says there is more and gives nothing: never asked for again and again
        page = call(["gateway", "call", "cron.list", "--params",
                     json.dumps({"includeDisabled": True, "offset": page.get("nextOffset", len(jobs)), "limit": 200})])
    return None


def rhythm_job():
    """("on"|"off", id) of "Daemon · rhythm" (key alta:rhythms:ritual), or None."""
    for j in all_jobs() or []:
        if j.get("declarationKey") == "alta:rhythms:ritual" or j.get("name") == "Daemon · rhythm":
            return ("on" if j.get("enabled") else "off"), str(j.get("id"))
    return None


def rhythm_on(m):
    """"Daemon · rhythm" is created disabled by alta-bootstrap; a fresh install turns it on once (the owner chose Alta's
    rhythms by installing). The marker keeps a later run from turning it back on after the owner turned it off. The
    trigger needs no model: it fires an agent turn only on a checkpoint day."""
    o = m.out
    mark = os.path.join(HOME, ".config", "alta", "rhythm-enabled")
    if os.path.exists(mark) or not which("openclaw"):
        return
    job = rhythm_job()
    if not job:
        o.warn("\"Daemon · rhythm\" is not there yet: run this command again")
        return
    held = OW.paused() is not None
    if held:
        OW.pause(["alta:rhythms:ritual"])
    elif job[0] == "off" and oc(["automations", "enable", job[1]])[0] != 0:
        o.warn("could not turn on \"Daemon · rhythm\": ask your Daemon to turn it on")
        return
    os.makedirs(os.path.dirname(mark), exist_ok=True)
    open(mark, "a").close()
    if held:
        o.ok("\"Daemon · rhythm\" stays paused while this computer's AI is too slow for it")
        return
    o.ok("\"Daemon · rhythm\" is on: your Daemon runs the checkpoints of the cycle (planning, check-in, scorecard, cleanup)")


INSTALL_MARKER = os.path.join(HOME, ".local", "state", "alta", "bootstrap", "installed")

# Automations that cannot run without a command the Engine does not ship: left off by the install's last step when the
# command is not on PATH. "Task board · dispatcher" needs alta-protocol (OS repo module) for its idle gate; without it
# task-dispatch.py answers FAIL on every 5-min run (fresh install, 2026-12-04). The owner turns it on once it is there.
AUTOMATION_NEEDS = {"alta:task-board:dispatcher": "alta-protocol"}


def automations_on(m):
    """The install's last step: alta-bootstrap creates every automation disabled; a fresh install turns them all on once
    (the owner's choice, 2026-12-03: everything on, each can be paused in the Alta app), then writes the install marker.
    With the marker there, nothing is turned back on: what the owner paused stays paused."""
    o = m.out
    if os.path.exists(INSTALL_MARKER) or not which("openclaw"):
        return
    jobs = all_jobs()
    if jobs is None:
        o.warn("could not read your automations: run this command again to turn them on")
        return
    off = [j for j in jobs if not j.get("enabled") and j.get("id")]
    held = [j for j in off if AUTOMATION_NEEDS.get(j.get("declarationKey")) and not which(AUTOMATION_NEEDS[j["declarationKey"]])]
    slow = [j for j in off if OW.paused() is not None and OW.own(j)]
    off = [j for j in off if j not in held and j not in slow]
    failed = [j.get("name") or str(j.get("id")) for j in off if oc(["automations", "enable", str(j["id"])])[0] != 0]
    if failed:
        o.warn(f"could not turn on {len(failed)} automation(s) ({', '.join(failed[:3])}): run this command again")
        return
    for j in held:
        o.ok(f"\"{j.get('name') or j['id']}\" stays off: it needs {AUTOMATION_NEEDS[j['declarationKey']]}, "
               "which is not installed; turn it on in the Alta app once it is")
    if slow:
        OW.pause([j["declarationKey"] for j in slow])
        o.ok(f"{len(slow)} automations stay paused: this computer's AI is too slow to work on its own and to answer at the same time")
    os.makedirs(os.path.dirname(INSTALL_MARKER), exist_ok=True)
    with open(INSTALL_MARKER, "w") as f:
        f.write(time.strftime("%Y-%m-%dT%H:%M:%S%z") + "\n")
    o.ok(f"your {len(jobs) - len(held) - len(slow)} automations are on ({len(off)} turned on now); pause any of them in the Alta app, Automations")


def path_dirs_unsearchable():
    seen, bad = set(), []
    for d in list(PATH_REPAIRABLE) + os.environ.get("PATH", "").split(":"):
        if not d or d in seen:
            continue
        seen.add(d)
        if os.path.isdir(d) and not os.access(d, os.X_OK):
            bad.append(d)
    return bad
