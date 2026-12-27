#!/usr/bin/env python3
"""The machine-library steps of the parts (lib/alta_machine.py), against fakes.
Usage: python3 tests/test_bootstrap_machine.py [ENGINE]
Run by engine/tests/run.sh (also with --quick).

These are the install steps that used to live in install.sh (its steps 6 to 14): the cases install/tests/flow.sh,
telegram-handoff.sh, embeddings-key.sh, gbrain-gateway.sh, answers.sh (consumers) and onboarding.sh (rhythm, workflow
selection) ran against slices of install.sh, now run against the Python steps. Every case is a child Python process
with a temp HOME, fake binaries first on PATH (brew, openclaw, claude, curl, hdiutil, gbrain, git, ...), a scripted
terminal (ALTA_MACHINE_FAKE_TTY) and no controlling terminal at all (new session). No network, no sudo, no Keychain,
no real Terminal window; nothing is written outside the temp dir.
"""
import hashlib
import json
import os
import re
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import time

ENGINE = os.path.realpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
LIB = os.path.join(ENGINE, "lib")
BOOTSTRAP = os.path.join(ENGINE, "scripts", "install", "alta-bootstrap")
PY = sys.executable
TMP = os.path.realpath(tempfile.mkdtemp(prefix="alta-machine-test-"))
passed, failed = [], []


def t(name, cond, detail=""):
    if cond:
        passed.append(name)
        print(f"PASS {name}")
    else:
        failed.append(name)
        print(f"FAIL {name}")
        if detail:
            print("  " + str(detail)[-3000:].replace("\n", "\n  "))


def write(path, text, mode=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    if mode is not None:
        os.chmod(path, mode)


def read(path):
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return ""


def fake(bindir, name, body):
    write(os.path.join(bindir, name), "#!/bin/bash\n" + body.lstrip("\n"), 0o755)


PRELUDE = f"""
import json, os, sys
sys.path.insert(0, {LIB!r})
import alta_machine as M
import alta_platform as P
"""


SUDO_FAKE = r"""
[ "$1" = -n ] || { echo "sudo without -n: $*" >> "$HOME/sudo.calls"; exit 1; }
shift
echo "sudo $*" >> "$HOME/sudo.calls"
[ "${FAKE_SUDO_DENY:-0}" = 1 ] && { echo "sudo: a password is required" >&2; exit 1; }
exec "$@"
"""
SCUTIL_FAKE = r"""
case "$1" in
  --get) cat "$HOME/scutil.$2" 2>/dev/null || echo "Test Mac" ;;
  --set) printf '%s\n' "$3" > "$HOME/scutil.$2" ;;
  *) exit 1 ;;
esac
"""
# launchd stand-in: loaded labels in $HOME/launchd.loaded, every call in $HOME/launchctl.calls (never this Mac's launchd)
LAUNCHCTL_FAKE = r"""
echo "$*" >> "$HOME/launchctl.calls"
L="$HOME/launchd.loaded"; touch "$L"
case "$1" in
  print) grep -qx "${2##*/}" "$L" || exit 113 ;;
  bootstrap) /usr/bin/plutil -extract Label raw "$3" >> "$L" ;;
  bootout) grep -qx "${2##*/}" "$L" || exit 113; grep -vx "${2##*/}" "$L" > "$L.t"; mv "$L.t" "$L" ;;
  kickstart) grep -qx "${4##*/}" "$L" || exit 113 ;;
  *) exit 2 ;;
esac
"""
PMSET_FAKE = r"""
if [ "$1 $2" = "-g custom" ]; then
  echo "AC Power:"
  if [ -f "$HOME/pmset.ac" ]; then cat "$HOME/pmset.ac"; else printf ' sleep 0\n disksleep 0\n autorestart 1\n womp 1\n'; fi
  exit 0
fi
if [ "$1" = -c ]; then shift; : > "$HOME/pmset.ac"
  while [ $# -ge 2 ]; do printf ' %s %s\n' "$1" "$2" >> "$HOME/pmset.ac"; shift 2; done; exit 0; fi
exit 1
"""


class Case:
    """One temp HOME, its own fake bin dir and scripted terminal; run() a driver snippet in a child process."""

    def __init__(self, name):
        self.name = name
        self.dir = os.path.join(TMP, name)
        self.home = os.path.join(self.dir, "home")
        self.bin = os.path.join(self.dir, "bin")
        self.tmp = os.path.join(self.dir, "tmp")
        for d in (self.home, self.bin, self.tmp):
            os.makedirs(d, exist_ok=True)
        self.tty_out = os.path.join(self.dir, "tty.out")
        self.out = ""

    def fake(self, name, body):
        fake(self.bin, name, body)

    def answers(self, data):
        write(os.path.join(self.home, ".config", "alta", "onboarding.json"), json.dumps(data, ensure_ascii=False), 0o600)

    def run(self, code, tty=(), env=None, path_extra=(), timeout=120):
        tty_file = os.path.join(self.dir, "tty.json")
        write(tty_file, json.dumps(list(tty)))
        e = {"HOME": self.home, "PATH": ":".join([self.bin] + list(path_extra) + ["/usr/bin", "/bin", "/usr/sbin", "/sbin"]),
             "TMPDIR": self.tmp, "USER": "tester", "LANG": "en_US.UTF-8", "PYTHONIOENCODING": "utf-8",
             "PYTHONDONTWRITEBYTECODE": "1", "ALTA_MACHINE_FAKE_TTY": tty_file, "ALTA_MACHINE_FAKE_TTY_OUT": self.tty_out,
             "ALTA_PLATFORM_SECURITY": os.path.join(self.bin, "security"), "ALTA_OPEN_CMD": "/usr/bin/false",
             "ALTA_PLATFORM_APPS": os.path.join(self.dir, "Apps"), "ALTA_TG_RELOAD_SLEEP": "0",
             "ALTA_GATEWAY_POLL": "0", "ALTA_OC_RETRY_SLEEP": "0", "ALTA_RETRY_PAUSES": "",
             "ALTA_WHISPER_URL": "file:///nonexistent/alta-whisper-model"}   # never the real 550 MB download
        # never this Mac's launchd or Ollama: a fake launchctl, and an Ollama URL nothing answers on (bounded waits)
        e.update({"ALTA_BOOTSTRAP_LAUNCHCTL": os.path.join(self.bin, "launchctl"), "ALTA_OLLAMA_URL": "http://127.0.0.1:9",
                  "ALTA_OLLAMA_WAIT": "0.5", "ALTA_OLLAMA_POLL": "0.1", "ALTA_OLLAMA_RETRY_SLEEP": "0.1"})
        if not os.path.exists(e["ALTA_BOOTSTRAP_LAUNCHCTL"]):
            fake(self.bin, "launchctl", LAUNCHCTL_FAKE)
        if not os.path.exists(e["ALTA_PLATFORM_SECURITY"]):
            fake(self.bin, "security", "exit 44\n")   # never this Mac's Keychain
        # never this Mac's sudo, name or power settings: sudo -n runs the command itself (logged), scutil and pmset
        # keep their state in files under the temp HOME (a server-ready AC section unless pmset.ac says otherwise)
        if not os.path.exists(os.path.join(self.bin, "brew")):   # never this Mac's Homebrew: everything listed, nothing installed
            fake(self.bin, "brew", '[ "$1" = list ] && exit 0; exit 1\n')
        for name, body in (("sudo", SUDO_FAKE), ("scutil", SCUTIL_FAKE), ("pmset", PMSET_FAKE)):
            e["ALTA_PLATFORM_" + name.upper()] = os.path.join(self.bin, name)
            if not os.path.exists(e["ALTA_PLATFORM_" + name.upper()]):
                fake(self.bin, name, body)
        os.makedirs(e["ALTA_PLATFORM_APPS"], exist_ok=True)
        e.update(env or {})
        argv = code if isinstance(code, list) else [PY, "-c", PRELUDE + code]
        try:
            p = subprocess.run(argv, env=e, cwd=self.dir, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                               stderr=subprocess.STDOUT, text=True, timeout=timeout, start_new_session=True)
            self.out, self.rc = p.stdout, p.returncode
        except subprocess.TimeoutExpired as x:
            self.out, self.rc = f"TIMEOUT {x}\n{x.stdout or ''}", -1
        return self.out

    @property
    def tty(self):
        return read(self.tty_out)

    def show(self):
        return f"--- out (rc {getattr(self, 'rc', '?')})\n{self.out}\n--- tty\n{self.tty}"


if sys.platform != "darwin":
    print("SKIP machine phase tests: macOS only (alta_platform has no other implementation yet)")
    print("MACHINE_TESTS_RC=0")
    sys.exit(0)

# ====================================================================== answers and the workflow selection
c = Case("answers")
c.answers({"telegram": "later", "briefing": "yes", "tablet": "ipad"})
out = c.run("""
print("TG=" + M.answers_get("telegram") + " NOTHING=" + M.answers_get("nothing"))
""")
t("answers: Telegram 'later' read back, a missing answer is empty", "TG=later NOTHING=\n" in out, c.show())
out = c.run("""
print("CHECK=" + str(M.answers_save({"model": "claude"})) + str(M.answers_save({"token": "x"})) + str(M.answers_save({"tablet": "shell"})))
d = json.load(open(M.ANSWERS_FILE)); print("MERGED=" + d["model"] + d["telegram"])
print("MODE=%o" % (os.stat(M.ANSWERS_FILE).st_mode & 0o777))
""")
t("answers: saved merged and 0600; credentials and options not offered refused",
  "CHECK=TrueFalseFalse" in out and "MERGED=claudelater" in out and "MODE=600" in out, c.show())

# ====================================================================== "Daemon · rhythm" turned on once
c = Case("rhythm")
c.fake("openclaw", r"""
echo "$*" >> "$HOME/oc.log"
case "$1 $2" in
  "automations list") printf '{"jobs":[{"id":"a1","name":"Other","enabled":false},{"id":"r9","name":"Daemon \\u00b7 rhythm","declarationKey":"alta:rhythms:ritual","enabled":false}],"hasMore":false}' ;;
  "automations enable") echo '{"ok":true}' ;;
esac
""")
code = 'm = M.Machine("apply", M.Out("install")); M.rhythm_on(m)'
out = c.run(code)
log1 = read(os.path.join(c.home, "oc.log"))
t("rhythm: \"Daemon · rhythm\" turned on (automations enable r9), marker written",
  'Daemon · rhythm" is on' in out and "automations enable r9\n" in log1
  and os.path.isfile(os.path.join(c.home, ".config", "alta", "rhythm-enabled")), c.show() + log1)
os.unlink(os.path.join(c.home, "oc.log"))
c.run(code)
t("rhythm: never again once the marker is there (the owner may have turned it off)",
  not os.path.exists(os.path.join(c.home, "oc.log")), c.show())
code = 'm = M.Machine("apply", M.Out("install")); M.automations_on(m)'
out = c.run(code)
log1 = read(os.path.join(c.home, "oc.log"))
marker = os.path.join(c.home, ".local", "state", "alta", "bootstrap", "installed")
t("install's last step: every disabled automation turned on, then the install marker",
  "automations enable a1\n" in log1 and "automations enable r9\n" in log1 and os.path.isfile(marker) and "automations are on" in out,
  c.show() + log1)
os.unlink(os.path.join(c.home, "oc.log"))
c.run(code)
t("install's last step: never again once the marker is there (what the owner paused stays paused)",
  not os.path.exists(os.path.join(c.home, "oc.log")), c.show())

# ====================================================================== the dispatcher stays off without alta-protocol
c = Case("needs")
c.fake("openclaw", r"""
echo "$*" >> "$HOME/oc.log"
case "$1 $2" in
  "automations list") printf '{"jobs":[{"id":"a1","name":"Other","enabled":false},{"id":"d5","name":"Task board \\u00b7 dispatcher","declarationKey":"alta:task-board:dispatcher","enabled":false}],"hasMore":false}' ;;
  "automations enable") echo '{"ok":true}' ;;
esac
""")
code = 'm = M.Machine("apply", M.Out("install")); M.automations_on(m)'
out = c.run(code)
log1 = read(os.path.join(c.home, "oc.log"))
marker = os.path.join(c.home, ".local", "state", "alta", "bootstrap", "installed")
t("install's last step: the dispatcher stays off without alta-protocol, the others are turned on, marker written",
  "automations enable a1\n" in log1 and "automations enable d5" not in log1 and "needs alta-protocol" in out
  and os.path.isfile(marker), c.show() + log1)
c = Case("needs-ok")
c.fake("openclaw", r"""
echo "$*" >> "$HOME/oc.log"
case "$1 $2" in
  "automations list") printf '{"jobs":[{"id":"d5","name":"Task board \\u00b7 dispatcher","declarationKey":"alta:task-board:dispatcher","enabled":false}],"hasMore":false}' ;;
  "automations enable") echo '{"ok":true}' ;;
esac
""")
c.fake("alta-protocol", "exit 0\n")
out = c.run(code)
log1 = read(os.path.join(c.home, "oc.log"))
t("install's last step: the dispatcher is turned on when alta-protocol is installed",
  "automations enable d5\n" in log1 and "needs alta-protocol" not in out, c.show() + log1)

# ====================================================================== R2 the model
c = Case("model")
for b in ("brew", "ollama"):
    c.fake(b, "exit 0\n")
code = """
m = M.Machine("apply", M.Out("install"), non_interactive=True)
try:
    M.r2_model(m)
except M.Stop as e:
    print("STOP", e)
print("MODEL=%s LOCAL=%s" % (m.model, m.local_model))
if m.ollama_pull: m.ollama_pull.wait()
"""
out = c.run(code, env={"ALTA_MODEL": "codex"})
t("model: ALTA_MODEL=codex, no local download", "MODEL=codex LOCAL=\n" in out, c.show())
c.answers({"model": "claude"})
out = c.run(code)
t("model: the journey's answer is used", "MODEL=claude LOCAL=\n" in out, c.show())
os.unlink(os.path.join(c.home, ".config", "alta", "onboarding.json"))
out = c.run(code, env={"ALTA_MODEL": "bogus", "ALTA_LOCAL_MODEL": "qwen3:4b"})
t("model: nothing valid and no terminal means local, said so (install keeps install.sh's default)",
  "MODEL=local LOCAL=qwen3:4b\n" in out and "no model chosen" in out
  and os.path.isfile(os.path.join(c.home, "Library", "Logs", "alta-ollama-pull.log")), c.show())
os.unlink(os.path.join(c.home, ".config", "alta", "onboarding.json"))
out = c.run(code.replace("non_interactive=True", "non_interactive=False"), tty=["7", "2"])
t("model: the menu on the terminal (a wrong key asked again, 2 = Claude), saved with the answers",
  "MODEL=claude" in out and "Type 1, 2 or 3" in c.tty and '"model": "claude"' in read(os.path.join(c.home, ".config/alta/onboarding.json")),
  c.show())
os.unlink(os.path.join(c.home, ".config", "alta", "onboarding.json"))
out = c.run(code.replace("non_interactive=True", "non_interactive=False"), tty=["<EOF>"])
t("model: end of input at the menu stops with the re-run hint", "STOP input closed (Ctrl-D?): run the same command again" in out,
  c.show())
out = c.run(code.replace("non_interactive=True", "non_interactive=False"), env={"ALTA_MODEL_WAIT": "10", "ALTA_LOCAL_MODEL": "qwen3:4b"})
t("model: the menu wait is bounded (ALTA_MODEL_WAIT), then local", "MODEL=local" in out and "no model chosen" in out, c.show())
# The background download is waited for with its percentage said as it moves (the game shows it on its progress line).
out = c.run("""
import subprocess, time
log = os.path.join(P.logs_dir(), "alta-ollama-pull.log")
os.makedirs(os.path.dirname(log), exist_ok=True)
script = 'for p in 3 3 41 97 100; do printf "pulling 3e4c:  %s%% \\r" $p >> "$1"; sleep 0.3; done'
m = M.Machine("apply", M.Out("install"), non_interactive=True)
m.local_model = "qwen3:4b"
m.ollama_pull = subprocess.Popen(["/bin/bash", "-c", script, "_", log])
M.wait_pull(m)
print("PULL=%s" % m.ollama_pull)
print("PCT=%s" % M.pull_percent(log))
""", env={"ALTA_PULL_POLL": "0.1"})
said = re.findall(r"downloading the local model qwen3:4b: (\d+)%", out)
t("model: waiting for the download says its percentage, once per change, never 100 before the end",
  "PULL=None" in out and "PCT=100" in out and said and said == sorted(set(said), key=said.index) and "100" not in said
  and "41" in said, c.show() + out)
# One Ollama per Mac: the mind step retires Homebrew's own job (two KeepAlive jobs on 11434 broke the memory step's
# first pull on fresh Macs), installs and loads the Alta LaunchAgent, and its download waits and retries.
import http.server
import threading


class _OllamaVersion(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        ok = self.path == "/api/version"
        b = b'{"version":"0.0.0-test"}' if ok else b"no"
        self.send_response(200 if ok else 404)
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)


_osrv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _OllamaVersion)
threading.Thread(target=_osrv.serve_forever, daemon=True).start()
OLLAMA_UP = {"ALTA_OLLAMA_URL": f"http://127.0.0.1:{_osrv.server_address[1]}"}
# fake ollama: the first pull of a model loses the server (connection refused), the next one prints progress slowly
OLLAMA_FLAKY = r"""
echo "$*" >> "$HOME/ollama.calls"
[ "$1" = pull ] || exit 0
n=$(grep -c "^pull $2" "$HOME/ollama.calls")
if [ "$n" = 1 ]; then printf 'pulling manifest\nError: pull model manifest: Get "http://127.0.0.1:11434/api/pull": dial tcp 127.0.0.1:11434: connect: connection refused\n'; exit 1; fi
for p in 5 37 88 100; do printf 'pulling 3e4c:  %s%% \r' $p; sleep 0.25; done; echo success
"""
c = Case("ollama-with-the-mind")
c.fake("brew", 'echo "$*" >> "$HOME/brew.calls"\n[ "$1 $3" = "list ollama" ] && [ ! -f "$HOME/ollama.done" ] && exit 1\n'
               '[ "$1 $3" = "install ollama" ] && touch "$HOME/ollama.done"; exit 0\n')
c.fake("ollama", "exit 0\n")
CODE_MIND = 'm = M.Machine("apply", M.Out("install"), non_interactive=True); M.r2_model(m)\nif m.ollama_pull: m.ollama_pull.wait()'
for want, model, when in ((0, "claude", "not for a cloud one"), (1, "local", "with a local one"), (1, "local", "not twice")):
    c.run(CODE_MIND, env={"ALTA_MODEL": model, "ALTA_LOCAL_MODEL": "qwen3:4b"})
    t(f"mind {model}: Ollama is installed with the mind, {when}",
      read(os.path.join(c.home, "brew.calls")).count("install --quiet ollama") == want, c.show() + read(os.path.join(c.home, "brew.calls")))
c = Case("one-ollama")
c.fake("ollama", OLLAMA_FLAKY)
c.fake("brew", "exit 0\n")
la = os.path.join(c.home, "Library", "LaunchAgents")
write(os.path.join(la, "homebrew.mxcl.ollama.plist"), "<plist/>\n")
write(os.path.join(c.home, "launchd.loaded"), "homebrew.mxcl.ollama\n")
write(os.path.join(c.home, ".local", "bin", "gbrain-local-ollama-serve.sh"), "#!/bin/sh\n", 0o755)
code = """
m = M.Machine("apply", M.Out("install"), non_interactive=True)
m.model = "local"
M.local_model_start(m)
M.wait_pull(m)
print("LOADED=" + open(os.path.join(os.environ["HOME"], "launchd.loaded")).read().replace(chr(10), ","))
"""
out = c.run(code, env=dict(OLLAMA_UP, ALTA_LOCAL_MODEL="qwen3:4b", ALTA_PULL_POLL="0.05"))
arch = [os.path.join(dp, f) for dp, _, fs in os.walk(os.path.join(c.home, ".local", "share", "archive")) for f in fs]
alta_pl = os.path.join(la, "ai.altasystem.ollama.plist")
pull_log = read(os.path.join(c.home, "Library", "Logs", "alta-ollama-pull.log"))
lc = read(os.path.join(c.home, "launchctl.calls"))
t("one Ollama: the mind step stops Homebrew's job and archives its plist (mode 600), loads ai.altasystem.ollama",
  "LOADED=ai.altasystem.ollama," in out and not os.path.exists(os.path.join(la, "homebrew.mxcl.ollama.plist"))
  and len(arch) == 1 and "/ollama/homebrew.mxcl.ollama-" in arch[0] and (os.stat(arch[0]).st_mode & 0o777) == 0o600
  and "bootout gui/" in lc and "/homebrew.mxcl.ollama" in lc and os.path.exists(alta_pl)
  and f"<string>{c.home}/.local/bin/gbrain-local-ollama-serve.sh</string>" in read(alta_pl)
  and "stopped Homebrew's Ollama service homebrew.mxcl.ollama" in out, c.show() + lc)
t("one Ollama: the background download retries a pull that lost the server, and its percentage reaches the caller",
  read(os.path.join(c.home, "ollama.calls")).count("pull qwen3:4b") == 2 and "trying again" in pull_log
  and "success" in pull_log and re.search(r"downloading the local model qwen3:4b: (37|88)%", out), c.show() + pull_log)
n_lc = lc.count("\n")
out = c.run(code, env=dict(OLLAMA_UP, ALTA_LOCAL_MODEL="qwen3:4b", ALTA_PULL_POLL="0.05"))
lc = read(os.path.join(c.home, "launchctl.calls"))
t("one Ollama: a second mind run archives nothing more, never bootstraps the Alta job twice nor rewrites it",
  len([1 for dp, _, fs in os.walk(os.path.join(c.home, ".local", "share", "archive")) for f in fs]) == 1
  and lc.count("bootstrap gui/") == 1 and "stopped Homebrew" not in out, c.show() + lc)
# a download on a bad connection: the first two pulls stay at 250 KB/s and never end; the third one is on a good one
c = Case("ollama-slow")
c.fake("ollama", r"""
echo "$*" >> "$HOME/ollama.calls"
n=$(grep -c "^pull" "$HOME/ollama.calls")
while [ "$n" -le "${SLOW:-2}" ]; do printf 'pulling manifest\npulling 3e4c:  3%% 19 MB/639 MB  250 KB/s 41m2s\n'; sleep 0.05; done
printf 'pulling manifest\npulling 3e4c:  64%% 410 MB/639 MB  71 MB/s 3s\n'; sleep 0.3; echo success
""")
SLOW = """
import alta_ollama as OL
print("PULL=%s" % OL.pull("ollama", "m:1b", os.path.join(os.environ["HOME"], "p.log"), say=print)[0])
"""
out = c.run(SLOW, env=dict(OLLAMA_UP, ALTA_PULL_POLL="0.05", ALTA_PULL_SLOW_AFTER="0.2"))
t("ollama pull: a download that stays slow is stopped and started again, on a new connection, and says so",
  "PULL=0" in out and out.count("m:1b comes slowly (250 KB/s): new connection") == 2
  and read(os.path.join(c.home, "ollama.calls")).count("pull m:1b") == 3, c.show() + out)
c = Case("ollama-silent")
c.fake("ollama", OLLAMA_FLAKY)
out = c.run("""
import alta_ollama as OL, time
t0 = time.time()
print("READY=%s" % OL.wait_ready())
print("PULL=%s" % (OL.pull("ollama", "qwen3:4b", os.path.join(os.environ["HOME"], "p.log"))[0]))
print("BOUNDED=%s" % (time.time() - t0 < 10))
""", env={"ALTA_OLLAMA_RETRIES": "2"})
t("one Ollama: a server that never answers /api/version: bounded wait, no `ollama pull` run at all",
  "READY=False" in out and "PULL=1" in out and "BOUNDED=True" in out
  and not os.path.exists(os.path.join(c.home, "ollama.calls")), c.show())
c = Case("ollama-stuck")
la = os.path.join(c.home, "Library", "LaunchAgents")
serve = os.path.join(c.home, ".local", "bin", "gbrain-local-ollama-serve.sh")
write(serve, "#!/bin/sh\n", 0o755)
write(os.path.join(c.home, "launchd.loaded"), "ai.altasystem.ollama\n")
stuck = """
import alta_ollama as OL
os.makedirs(os.path.dirname(OL.plist_path()), exist_ok=True)
open(OL.plist_path(), "w").write(OL.render()[0])
print("SERVE=%s|%s" % OL.ensure_serve(wait=False))
"""
out = c.run(stuck)
lc = read(os.path.join(c.home, "launchctl.calls"))
t("one Ollama: a loaded job that does not answer (its spawn failed) is unloaded and loaded again, not just kicked",
  "SERVE=True|ai.altasystem.ollama" in out and "bootout gui/" in lc and "/ai.altasystem.ollama" in lc
  and lc.index("bootout gui/") < lc.rindex("bootstrap gui/") and "kickstart" not in lc, c.show() + lc)
os.unlink(serve)
os.symlink(os.path.join(c.home, "alta_system", "alta-system", "os", "gone.sh"), serve)
n_lc = len(read(os.path.join(c.home, "launchctl.calls")))
out = c.run(stuck.split("os.makedirs")[0] + 'print("SERVE=%s|%s" % OL.ensure_serve(wait=False))\n')
t("one Ollama: a job whose program is a dangling link is said at once (which file), never waited 90 s for",
  "SERVE=False|ai.altasystem.ollama runs ~/.local/bin/gbrain-local-ollama-serve.sh, which is missing" in out
  and not re.search(r"bootstrap|bootout|kickstart", read(os.path.join(c.home, "launchctl.calls"))[n_lc:]), c.show())
# launchd lets go of a service a moment after bootout answered: a load that comes before is refused
c = Case("service-lingers")
c.fake("launchctl", """
echo "$*" >> "$HOME/launchctl.calls"
case "$1" in
  print) [ -f "$HOME/going" ] || exit 0; n=$(cat "$HOME/going"); [ "$n" -gt 0 ] || exit 113; echo $((n - 1)) > "$HOME/going" ;;
  bootout) echo "${LINGERS:-3}" > "$HOME/going" ;;
esac
""")
linger = """
import alta_platform as P
print("GONE=%s STATUS=%s" % (P.service_unload("ai.altasystem.x"), P.service_status("ai.altasystem.x")))
"""
out = c.run(linger)
t("a service asked to stop is waited for until launchd let go of it", "GONE=True STATUS=False" in out, c.show())
os.unlink(os.path.join(c.home, "going"))
out = c.run(linger, env={"LINGERS": "1000", "ALTA_SERVICE_STOP_WAIT": "0.5"})
t("a service that never stops: the wait is bounded, and it is said", "GONE=False STATUS=True" in out, c.show())
c = Case("ollama-bad-model")
c.fake("ollama", 'echo "$*" >> "$HOME/ollama.calls"; echo "Error: pull model manifest: file does not exist"; exit 1\n')
out = c.run("""
import alta_ollama as OL
print("PULL=%s|%s" % OL.pull("ollama", "nope:1b", os.path.join(os.environ["HOME"], "p.log")))
""", env=OLLAMA_UP)
t("one Ollama: a pull that fails for another reason is not retried, and says why",
  "PULL=1|Error: pull model manifest: file does not exist" in out
  and read(os.path.join(c.home, "ollama.calls")).count("pull") == 1, c.show())
c = Case("model")
os.unlink(os.path.join(c.home, ".config", "alta", "onboarding.json"))
out = c.run("""
class R:
    def line(self, kind, where, text): print(f"LINE {kind} {where} | {text}")
needs = []
m = M.Machine("apply", M.Out("report", report=R(), need_fn=lambda k, q, **h: needs.append(k)), non_interactive=True)
print("RET=%s NEEDS=%s NEEDED=%s" % (M.r2_model(m), needs, sorted(m.needed)))
""")
t("model, report style (apply --machine): no model and no terminal is a need and a FAIL, nothing defaulted",
  "LINE FAIL R2 your-daemon | no model chosen" in out and "RET=fail NEEDS=['model'] NEEDED=['R2']" in out, c.show())
out = c.run('m = M.Machine("apply", M.Out("install")); m.model = "local"; M.r3_claude_code(m); print("CLAUDE=" + m.claude)')
t("model: Claude Code is installed only when Claude is the model", "Claude Code" not in out and "CLAUDE=\n" in out, c.show())

# ====================================================================== R3/R4 Claude Code signed in before OpenClaw
FAKE_CLAUDE = r"""
echo "claude $*" >> "$HOME/claude.calls"
case "$1" in
  --version) echo "2.1.330 (Claude Code)"; exit 0 ;;
  auth) case "$2" in
          status) n=$(( $(cat "$HOME/status.n" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$HOME/status.n"
                  if [ -n "${FAKE_SIGNIN_AFTER:-}" ] && [ "$n" -ge "$FAKE_SIGNIN_AFTER" ]; then
                    [ "$(cat "$HOME/.fake-signed-in" 2>/dev/null)" = new ] || echo new > "$HOME/.fake-signed-in"
                    echo '{"hasCompletedOnboarding": true, "oauthAccount": {}}' > "$HOME/.claude.json"; fi
                  if [ -n "${FAKE_ONBOARD_AFTER:-}" ] && [ "$n" -ge "$FAKE_ONBOARD_AFTER" ] && { [ -z "${FAKE_SIGNIN_AFTER:-}" ] || [ "$n" -lt "$FAKE_SIGNIN_AFTER" ]; }; then
                    echo '{"hasCompletedOnboarding": true}' > "$HOME/.claude.json"; fi
                  [ -f "$HOME/.fake-signed-in" ] && echo "{\"loggedIn\": true, \"as\": \"$(cat "$HOME/.fake-signed-in")\"}" \
                    || echo '{"loggedIn": false}'; exit 0 ;;
          login) touch "$HOME/.fake-signed-in"; exit 0 ;;
        esac ;;
  -p) [ -z "${FAKE_CLAUDE_MUTE:-}" ] && [ -f "$HOME/.fake-signed-in" ] && grep -q '"hasCompletedOnboarding": true' "$HOME/.claude.json" 2>/dev/null \
        && [ -z "${FAKE_CLAUDE_REFUSAL:-}" ] && { echo OK; exit 0; }
      [ -n "${FAKE_CLAUDE_REFUSAL:-}" ] && { echo "$FAKE_CLAUDE_REFUSAL"; exit 1; }; echo "Invalid API key · Please run /login" >&2; exit 1 ;;
  "") echo "INTERACTIVE pwd=$PWD"; exit 0 ;;
esac
exit 0
"""
CLAUDE_RUN = """
m = M.Machine("apply", M.Out("install")); m.model = "claude"
try:
    M.r3_claude_code(m); M.r4_claude_signin(m)
except M.Stop as e:
    print("FAIL", e)
print("CLAUDE_OK=%s" % m.claude_ok)
"""


def claude_case(name):
    c = Case(name)
    fake(os.path.join(c.home, ".local", "bin"), "claude", FAKE_CLAUDE)
    return c


def calls(c):
    return read(os.path.join(c.home, "claude.calls"))


def never_opened(c):
    return not re.search(r"^claude $", calls(c), re.M) and "auth login" not in calls(c)


FAST = {"ALTA_CLAUDE_POLL": "1"}
c = claude_case("cfresh")
c.run(CLAUDE_RUN, env=dict(FAST, FAKE_SIGNIN_AFTER="3"))
t("Claude fresh (card 6ab98a8a): never opens Claude Code itself, tells to run it in a second window, continues once it answers",
  "open a SECOND Terminal window" in c.tty and "cd ~/alta_system && claude" in c.tty and "signed in, and it answers" in c.out
  and "CLAUDE_OK=True" in c.out and never_opened(c) and "claude -p --no-session-persistence" in calls(c), c.show() + calls(c))
c = claude_case("copen")
c.run(CLAUDE_RUN, env=dict(FAST, FAKE_SIGNIN_AFTER="3", ALTA_OPEN_CMD="/usr/bin/true"))
cmd = os.path.join(c.home, ".config", "alta", "claude-signin.command")
t("Claude fresh, Terminal opens: Claude Code in a second window (a .command file that parses), then continues",
  "SECOND Terminal window just opened" in c.tty and os.access(cmd, os.X_OK) and "type /exit" in read(cmd)
  and subprocess.run(["bash", "-n", cmd]).returncode == 0 and never_opened(c), c.show())
c = claude_case("cdone")
write(os.path.join(c.home, ".fake-signed-in"), "")
write(os.path.join(c.home, ".claude.json"), '{"hasCompletedOnboarding": true}')
c.run(CLAUDE_RUN)
t("Claude already signed in and onboarded (the rerun): no wait, no launch, just the answer check",
  "signed in, and it answers" in c.out and "SECOND Terminal" not in c.tty and never_opened(c), c.show())
c = claude_case("csigned")
write(os.path.join(c.home, ".fake-signed-in"), "")
write(os.path.join(c.home, ".claude.json"), '{"oauthAccount": {}}')
c.run(CLAUDE_RUN, env=dict(FAST, FAKE_ONBOARD_AFTER="5"))
t("Claude signed in, first run not done (the M4 Pro case): waits for /exit in the other window, says so once",
  "signed in, and it answers" in c.out and c.tty.count("waiting for Claude Code's first run") == 1 and never_opened(c), c.show())
c = claude_case("cstale")
write(os.path.join(c.home, ".fake-signed-in"), "old\n")
c.run(CLAUDE_RUN, env=dict(FAST, FAKE_ONBOARD_AFTER="3", FAKE_SIGNIN_AFTER="7"))
lines = calls(c).splitlines()
p1 = next((i for i, l in enumerate(lines) if l.startswith("claude -p")), None)
s7 = [i for i, l in enumerate(lines) if l.startswith("claude auth status")][6:7]
t("Claude: an older sign-in left in the Keychain does not count; only the owner's sign-in in the window does",
  "signed in, and it answers" in c.out and p1 is not None and s7 and p1 > s7[0] and never_opened(c), c.show() + calls(c))
c = claude_case("cmute")
c.run(CLAUDE_RUN, tty=["skip"], env=dict(FAST, FAKE_CLAUDE_MUTE="1"))
t("Claude never answers: skip continues with a warning", "Claude Code not signed in: run 'claude' once" in c.out
  and "CLAUDE_OK=False" in c.out and never_opened(c), c.show())
c = claude_case("cwait")
c.run(CLAUDE_RUN, env=dict(FAST, ALTA_CLAUDE_WAIT="3"))
t("Claude wait is bounded (ALTA_CLAUDE_WAIT): warning, the install continues", "still not answering after" in c.out
  and never_opened(c), c.show())
c = claude_case("ceof")
c.run(CLAUDE_RUN, tty=["<EOF>"], env=dict(FAST, ALTA_CLAUDE_WAIT="3"))
t("Claude wait: end of input never hangs (stops with the re-run hint)", "FAIL input closed (Ctrl-D?)" in c.out and never_opened(c),
  c.show())
c = claude_case("cnotty")
c.run(CLAUDE_RUN.replace('M.Out("install"))', 'M.Out("install"), non_interactive=True)'))
t("Claude, no terminal: no wait, the install keeps install.sh's warning (and records a need)",
  "no terminal to wait for the Claude Code sign-in" in c.out and never_opened(c), c.show())

# Signed in, the account refused (Mac mini, 2026-12-20: a payment past due). R4 said "no terminal", R7 asked for the
# OpenClaw setup and R10 for a command: none of them helps, and the reason was shown nowhere.
PAST_DUE = ("Claude Code can't use your Claude subscription, usually because a payment is past due \u00b7 Pay or renew at "
            "https://claude.ai/settings/billing")
REFUSED_RUN = """
m = M.Machine("apply", M.Out("install"), non_interactive=True); m.model = "claude"
M.r3_claude_code(m); M.r4_claude_signin(m); M.r7_provider(m); M.r10_inference(m)
print("NEEDS=" + ",".join(n["key"] for n in m.out.needs))
print("WHY=" + m.out.needs[0]["question"])
"""
c = claude_case("crefused")
write(os.path.join(c.home, ".fake-signed-in"), "")
write(os.path.join(c.home, ".claude.json"), '{"hasCompletedOnboarding": true}')
c.fake("openclaw", """
echo "openclaw $*" >> "$HOME/oc.calls"
[ "$1 $2" = "agent exec" ] && { printf '{"final":"","ok":false}\\n'; exit 1; }
exit 0
""")
c.run(REFUSED_RUN, env=dict(FAST, FAKE_CLAUDE_REFUSAL=PAST_DUE))
oc = read(os.path.join(c.home, "oc.calls"))
t("Claude signed in, its account refused: one need (claude_refused) with Claude's own words, no sign-in, no terminal, "
  "no OpenClaw setup asked", "NEEDS=claude_refused\n" in c.out and "a payment is past due" in c.out.split("WHY=")[-1]
  and "no terminal" not in c.out and "inference check failed" not in c.out and "onboard" not in oc and never_opened(c),
  c.show() + oc)
c.run(CLAUDE_RUN, env=dict(FAST, FAKE_CLAUDE_REFUSAL=PAST_DUE))
t("Claude refused, with a terminal: said at once, no sign-in window, no wait", "refuses to answer" in c.out
  and "SECOND Terminal" not in c.tty and "CLAUDE_OK=False" in c.out, c.show())
c.run("""
for s in ("Your organization has disabled Claude subscription access for Claude Code", "You've hit your session limit \u00b7 resets 5pm",
          "Credit balance is too low", "OAuth token has expired. Please run /login", "Invalid API key", "OK", ""):
    print("R=%d" % bool(M.claude_refusal(s)))
""")
t("a refusal is a closed access, a limit or no credit; never a sign-in to make again",
  re.findall(r"R=(\d)", c.out) == list("1110000"), c.show())

# claude_answers wants the word OK, not the letters (an expired-token error holds "ok": rehearsal 2026-11-29)
c = Case("cans")
for reply, want in (("OAuth token has expired. Please run /login", False), ("Invalid token", False), ("OK.", True), ("ok", True)):
    fake(c.bin, "fake-ans", f'echo "{reply}"\n')
    out = c.run(f'm = M.Machine("apply", M.Out("install")); m.claude = {os.path.join(c.bin, "fake-ans")!r}; print("ANS=%s" % M.claude_answers(m))')
    t(f"claude_answers: '{reply}' -> {want}", f"ANS={want}" in out, c.show())

# ====================================================================== the OpenClaw smoke turn (card 3be798e3)
c = Case("oc")
c.fake("openclaw", r"""
echo "openclaw $* cwd=$PWD" >> "$HOME/oc.calls"
if [ "${FAKE_OC_BUSY:-0}" -gt 0 ] && [ "$(grep -c 'agent exec' "$HOME/oc.calls")" -le "$FAKE_OC_BUSY" ]; then
  echo '{"ok":false,"final":"","error":{"message":"state is undergoing offline maintenance by sqlite-maintenance process 1; retry when it finishes"}}'; exit 0; fi
[ "${FAKE_OC_FINAL:-}" ] && printf '{"final":"%s","ok":true}\n' "$FAKE_OC_FINAL"; exit 0
""")
OA = """
m = M.Machine("apply", M.Out("install"))
print("ANSWERS" if M.oc_answers(m) else "SILENT"); print("CACHED" if M.oc_answers(m) else "")
print("LEFT=%d" % len(os.listdir(os.environ["TMPDIR"])))
"""
c.run(OA, env={"FAKE_OC_FINAL": "smoke-ok"})
oc_calls = read(os.path.join(c.home, "oc.calls"))
t("oc_answers: smoke-ok -> answers, cached (one call), every tool denied, in a temp dir (removed), not in $HOME",
  "ANSWERS" in c.out and "CACHED" in c.out and "LEFT=0" in c.out and oc_calls.count("\n") == 1
  and '--config-override {"tools":{"deny":["*"]}}' in oc_calls and f"cwd={c.home}\n" not in oc_calls and "--cwd " in oc_calls,
  c.show() + oc_calls)
os.unlink(os.path.join(c.home, "oc.calls"))
c.run(OA, env={"FAKE_OC_FINAL": "nope"})
t("oc_answers: wrong answer -> not answering", "SILENT" in c.out, c.show())
os.unlink(os.path.join(c.home, "oc.calls"))
c.run(OA, env={"FAKE_OC_FINAL": "Smoke OK."})
t("oc_answers: a small local model's 'Smoke OK.' (case, punctuation) -> answers", "ANSWERS" in c.out, c.show())
os.unlink(os.path.join(c.home, "oc.calls"))
c.run(OA, env={"FAKE_OC_FINAL": "smoke-ok", "FAKE_OC_BUSY": "2"})
t("oc_answers: Gateway state in maintenance -> waits and retries, then answers (no setup reopened)",
  "ANSWERS" in c.out and read(os.path.join(c.home, "oc.calls")).count("\n") == 3, c.show())

# ====================================================================== R7: no LAN discovery before the Gateway starts
# macOS asked 'Allow "node" to find devices on local networks?' during the mind part on a fresh VM (2026-12-05):
# OpenClaw's bonjour plugin advertises the Gateway by multicast unless discovery.mdns.mode is "off".
c = Case("mdns")
c.fake("openclaw", r"""
echo "openclaw $*" >> "$HOME/oc.calls"
case "$1 $2" in
  "config get") [ -f "$HOME/mdns" ] && { cat "$HOME/mdns"; exit 0; }; echo "Config path not found: $3" >&2; exit 1 ;;
  "config set") [ "$3" = discovery.mdns.mode ] && printf '%s\n' "$4" > "$HOME/mdns" ;;
  "agent exec") [ -f "$HOME/answers" ] && printf '{"final":"smoke-ok","ok":true}\n' ;;
esac
exit 0
""")
c.fake("ollama", "exit 0\n")
R7 = """
m = M.Machine("apply", M.Out("install"), non_interactive=True)
m.model = "local"; m.local_model = "qwen3:0.6b"
M.r7_provider(m)
"""
c.run(R7)
lines = read(os.path.join(c.home, "oc.calls")).splitlines()
set_at = next((i for i, l in enumerate(lines) if l == 'openclaw config set discovery.mdns.mode "off" --strict-json'), None)
onb_at = next((i for i, l in enumerate(lines) if l.startswith("openclaw onboard ")), None)
t("R7: discovery.mdns.mode set to off before `openclaw onboard --install-daemon` starts the Gateway",
  set_at is not None and onb_at is not None and set_at < onb_at and "--install-daemon" in lines[onb_at], c.show() + "\n".join(lines))
os.unlink(os.path.join(c.home, "oc.calls"))
write(os.path.join(c.home, "mdns"), '"minimal"\n')
c.run(R7)
t("R7: an owner's own discovery.mdns.mode is kept (never set again)",
  "config set discovery.mdns.mode" not in read(os.path.join(c.home, "oc.calls")), c.show())
for f in ("mdns", "oc.calls"):
    os.unlink(os.path.join(c.home, f))
write(os.path.join(c.home, "answers"), "")
c.run(R7)
lines = read(os.path.join(c.home, "oc.calls")).splitlines()
t("R7: the model connected before this step, so no onboarding: discovery.mdns.mode is set to off all the same",
  'openclaw config set discovery.mdns.mode "off" --strict-json' in lines
  and not any(l.startswith("openclaw onboard ") for l in lines), c.show() + "\n".join(lines))
os.unlink(os.path.join(c.home, "oc.calls"))
c.run(R7.replace('"apply"', '"plan"'))
t("R7 plan: nothing written", "config set" not in read(os.path.join(c.home, "oc.calls")), c.show())

# ====================================================================== R7: a local model registers its provider, no terminal
# Alta OS Setup, 2026-12-11 (OpenClaw 2026.12.8): `openclaw onboard --auth-choice ollama` keeps the Ollama credential
# in its state database, which `openclaw agent exec` (a temporary state dir) does not see: "Unknown model:
# ollama/qwen3:8b. Ollama requires authentication to be registered as a provider", and R7 ended on the need
# openclaw_onboard ("sign-in on the terminal") although a local model needs no sign-in. The fake answers only once
# models.providers.ollama is in the config, as the real one does; its onboarding fails like the real run did.
c = Case("ollama-provider")
c.fake("openclaw", r"""
echo "openclaw $*" >> "$HOME/oc.calls"
case "$1 $2" in
  "config get")
    case "$3" in
      models.providers.ollama) [ -f "$HOME/provider" ] && { cat "$HOME/provider"; exit 0; } ;;
      agents.defaults.model.primary) [ -f "$HOME/primary" ] && { cat "$HOME/primary"; exit 0; } ;;
    esac
    echo "Config path is valid but unset: $3." >&2; exit 1 ;;
  "config set") [ "$3" = models.providers.ollama ] && printf '%s\n' "$4" > "$HOME/provider"; exit 0 ;;
  "models set") printf '%s\n' "$3" > "$HOME/primary"; exit 0 ;;
  "agent exec")
    if [ -f "$HOME/provider" ]; then printf '{"final":"smoke-ok","ok":true}\n'; exit 0; fi
    echo 'Unknown model: ollama/qwen3:0.6b. Ollama requires authentication to be registered as a provider.' >&2
    printf '{"final":"","ok":false}\n'; exit 1 ;;
  "onboard --non-interactive") printf 'ollama/qwen3:0.6b\n' > "$HOME/primary"; exit "${FAKE_ONBOARD_RC:-0}" ;;
esac
exit 0
""")
c.fake("ollama", "exit 0\n")
LOCAL = """
m = M.Machine("{mode}", M.Out("install"), non_interactive=True)
m.model = "local"; m.local_model = "qwen3:0.6b"
M.r7_provider(m)
print("NEEDS=" + ",".join(n["key"] for n in m.out.needs))
print("LIVE=%s" % M.oc_answers(m))
"""
def local_r7(mode="apply", primary=None, provider=None, env=None):
    for f, v in (("primary", primary), ("provider", provider), ("oc.calls", None)):
        p = os.path.join(c.home, f)
        if os.path.exists(p):
            os.unlink(p)
        if v:
            write(p, v + "\n")
    c.run(LOCAL.format(mode=mode), env=env)
    return read(os.path.join(c.home, "oc.calls"))
oc = local_r7()
entry = json.loads(read(os.path.join(c.home, "provider")) or "{}")
t("R7 local, fresh: the Ollama provider is registered in the config (the server's native URL, ALTA_OLLAMA_URL in the "
  "cases; the ollama-local marker), then the "
  "onboarding; no need, the model answers",
  entry == {"baseUrl": "http://127.0.0.1:9", "apiKey": "ollama-local", "api": "ollama"} and "NEEDS=\n" in c.out
  and "LIVE=True" in c.out and oc.index("config set models.providers.ollama") < oc.index("onboard --non-interactive"),
  c.show() + oc)
oc = local_r7(env={"FAKE_ONBOARD_RC": "1"})
t("R7 local, the onboarding exits 1 after setting the model (the 2026-12-11 Setup): the registered provider answers, "
  "no openclaw_onboard need, no terminal asked", "NEEDS=\n" in c.out and "LIVE=True" in c.out
  and "no terminal for the OpenClaw setup" not in c.out, c.show() + oc)
oc = local_r7(primary="ollama/qwen3:0.6b")
t("R7 local, an earlier onboarding set the model without the provider (this Mac): the provider registered, no new "
  "onboarding (the Gateway service is not reinstalled)", "config set models.providers.ollama" in oc and "onboard" not in oc
  and "NEEDS=\n" in c.out and "LIVE=True" in c.out, c.show() + oc)
oc = local_r7(primary="ollama/qwen3:0.6b", provider='{"baseUrl":"http://gpu.local:11434","apiKey":"ollama-local"}')
t("R7 local, the owner's own Ollama provider entry: kept, never set again",
  "config set models.providers" not in oc and "gpu.local" in read(os.path.join(c.home, "provider")), c.show() + oc)
oc = local_r7(mode="plan")
t("R7 local plan: nothing written", "config set" not in oc and "onboard" not in oc and not os.path.exists(
  os.path.join(c.home, "provider")), c.show() + oc)

# ====================================================================== R10: a local model's settings, and its speed
# VM of 16 GB, 2026-12-24: the model read 7 to 19 tokens a second and unloaded after 2 minutes, so the agent never
# answered while the install said it was ready. The settings are written once, and a slow computer is a need.
import http.server
import threading


class Ollama(http.server.BaseHTTPRequestHandler):
    rate, asked = 200.0, []

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        Ollama.asked.append(body)
        n = 1200
        out = json.dumps({"prompt_eval_count": n, "prompt_eval_duration": int(n / Ollama.rate * 1e9), "eval_count": 20,
                          "eval_duration": int(20 / (Ollama.rate / 5) * 1e9)}).encode()
        self.send_response(200)
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    def log_message(self, *a):
        pass


srv = http.server.HTTPServer(("127.0.0.1", 0), Ollama)
threading.Thread(target=srv.serve_forever, daemon=True).start()
c = Case("local-speed")
c.fake("openclaw", r"""
echo "openclaw $*" >> "$HOME/oc.calls"
case "$1 $2" in
  "config get") [ "$3" = agents.defaults.model.primary ] && { echo "${FAKE_PRIMARY:-ollama/qwen3:8b}"; exit 0; }
    grep -qF "config set $3 " "$HOME/oc.kept" 2>/dev/null && { echo kept; exit 0; }; exit 1 ;;
  "config set") echo "$*" >> "$HOME/oc.kept"; exit 0 ;;
  "agent exec") printf '{"final":"smoke-ok","ok":true}\n'; exit 0 ;;
esac
exit 0
""")
R10 = """
m = M.Machine("{mode}", M.Out("install"), non_interactive=True)
m.model = "{model}"
M.r10_inference(m)
print("NEEDS=" + json.dumps(m.out.needs))
"""
def r10(rate=200.0, model="local", mode="apply", **env):
    Ollama.rate = rate
    Ollama.asked.clear()
    p = os.path.join(c.home, "oc.calls")
    if os.path.exists(p):
        os.unlink(p)
    c.run("import json" + R10.format(mode=mode, model=model), env=dict({"ALTA_OLLAMA_URL": f"http://127.0.0.1:{srv.server_port}"}, **env))
    return read(p)
oc = r10()
t("R10 local: fewer tools and a model that stays loaded are set for this provider only; a fast computer goes on",
  "config set tools.byProvider.ollama {\"deny\":[" in oc and 'config set agents.defaults.models["ollama/qwen3:8b"].params.keep_alive "1h"' in oc
  and "config set models.providers.ollama.timeoutSeconds 1800" in oc and "config set agents.defaults.compaction.timeoutSeconds 1800" in oc
  and "200 tokens read a second: about" in c.out and "NEEDS=[]" in c.out and "WARN" not in c.out, c.show() + oc)
t("R10 local: the speed is asked with the context of the agent, a text never asked before",
  len(Ollama.asked) == 1 and Ollama.asked[0]["options"]["num_ctx"] == 32768 and Ollama.asked[0]["model"] == "qwen3:8b", Ollama.asked)
oc = r10()
t("R10 local again: what is set is kept", "config set" not in oc, oc)
r10(rate=10.0)
t("R10 local, 10 tokens a second: the need local_slow, and the estimate in the log only",
  '"key": "local_slow"' in c.out and '"minutes"' not in c.out and "about 24 min" in c.out, c.show())
r10(rate=10.0, ALTA_LOCAL_SLOW="keep")
t("R10 local, slow and kept by choice: said, no need", "NEEDS=[]" in c.out and "kept, as chosen" in c.out, c.show())
oc = r10(rate=10.0, model="claude", FAKE_PRIMARY="anthropic/claude-opus-5")
t("R10 Claude: no setting of a local model, no speed asked", "byProvider" not in oc and not Ollama.asked and "NEEDS=[]" in c.out, c.show() + oc)
oc = r10(mode="plan")
t("R10 plan: nothing written, nothing asked", "config set" not in oc and not Ollama.asked, oc)
srv.shutdown()

# ====================================================================== R7: the mind asked for is followed (the game's "Change")
# A provider that still answers was kept whatever --model said: from Claude to the local mind, OpenClaw went on
# thinking with Claude. An explicit choice now moves OpenClaw's default model; nothing asked, the working one stays.
c = Case("follow")
c.fake("openclaw", r"""
echo "openclaw $*" >> "$HOME/oc.calls"
case "$1 $2" in
  "config get") [ "$3" = agents.defaults.model.primary ] && [ -f "$HOME/primary" ] && { cat "$HOME/primary"; exit 0; }; exit 1 ;;
  "models set") printf '%s\n' "$3" > "$HOME/primary"; exit 0 ;;
  "agent exec") printf '{"final":"smoke-ok","ok":true}\n'; exit 0 ;;
esac
exit 0
""")
c.fake("ollama", 'echo "ollama $*" >> "$HOME/ol.calls"; exit 0\n')
FOLLOW = """
m = M.Machine("{mode}", M.Out("install"), non_interactive=True)
m.model = "{model}"; m.model_asked = {asked}; m.local_model = "qwen3:0.6b"; m.claude_ok = True
M.r7_provider(m)
print("NEEDS=" + ",".join(n["key"] for n in m.out.needs))
"""
calls = os.path.join(c.home, "oc.calls")
def follow(mode="apply", model="local", asked=True, primary="anthropic/claude-opus-5"):
    write(os.path.join(c.home, "primary"), primary + "\n")
    if os.path.exists(calls):
        os.unlink(calls)
    c.run(FOLLOW.format(mode=mode, model=model, asked=asked))
    return read(calls), read(os.path.join(c.home, "primary")).strip()
oc, primary = follow()
t("R7: local asked, Claude answering -> OpenClaw's default model set to the local one (models set), no onboarding",
  "openclaw models set ollama/qwen3:0.6b" in oc and primary == "ollama/qwen3:0.6b" and "onboard" not in oc, c.show() + oc)
oc, primary = follow(primary="ollama/qwen3:0.6b")
t("R7: local asked, already local -> nothing written (idempotent)", "models set" not in oc and "auth login" not in oc, c.show() + oc)
oc, primary = follow(asked=False)
t("R7: nothing asked (the journey's answer only) -> the provider that answers is kept", "models set" not in oc, c.show() + oc)
oc, primary = follow(mode="plan")
t("R7 plan: the switch is shown, nothing written", "switch it to a local model" in c.out and "models set" not in oc, c.show() + oc)
oc, primary = follow(model="claude", primary="ollama/qwen3:0.6b")
t("R7: Claude asked without a terminal -> no login run, a need the game answers (openclaw_onboard), the default kept",
  "auth login" not in oc and "NEEDS=openclaw_onboard" in c.out and primary == "ollama/qwen3:0.6b", c.show() + oc)
oc, primary = follow(model="claude", primary="anthropic/claude-opus-5")
t("R7: Claude asked, Claude already the default -> nothing to do", "auth login" not in oc and "models set" not in oc
  and "NEEDS=\n" in c.out, c.show() + oc)

# ====================================================================== PATH directories searchable (card 06b6a2a6)
c = Case("pathdirs")
locked = os.path.join(c.dir, "locked")
os.makedirs(locked)
os.chmod(locked, 0)
out = c.run('print("\\n".join("BAD=" + d for d in M.path_dirs_unsearchable()))', path_extra=[locked])
os.chmod(locked, 0o755)
t("PATH check: a 000 directory in PATH is reported, a normal one is not", f"BAD={locked}\n" in out and f"BAD={c.bin}" not in out,
  c.show())

# ====================================================================== R5 the OpenClaw app: each failing stage named
c = Case("ocapp")
dmg = os.path.join(c.dir, "dmg-bytes")
write(dmg, "fake dmg bytes\n")
dmg_sum = hashlib.sha256(open(dmg, "rb").read()).hexdigest()
c.fake("curl", f"""
for a in "$@"; do case "$a" in https://api.github.com/*) api=1 ;; */appcast.xml) cast=1 ;; esac; done
if [ -n "${{cast:-}}" ]; then
  [ -n "${{FAKE_CAST_FAIL:-}}" ] && exit 22
  item() {{ printf '<item>\n<sparkle:shortVersionString>%s</sparkle:shortVersionString>\n<sparkle:minimumSystemVersion>%s</sparkle:minimumSystemVersion>\n</item>\n' "$1" "$2"; }}
  item 2026.10.9 15.0; item 2026.11.10 26.2; item 2026.10.7 15.0; exit 0
fi
if [ -n "${{api:-}}" ]; then
  printf '[{{"draft":false,"prerelease":false,"assets":[{{"name":"OpenClaw-2026.11.10-arm64.zip","browser_download_url":"https://x/zip","digest":"sha256:00"}},{{"name":"OpenClaw-2026.11.10-arm64.dmg","browser_download_url":"https://x/OpenClaw-2026.11.10-arm64.dmg","digest":"sha256:%s"}}]}}]' "${{FAKE_SUM:-{dmg_sum}}}"; exit 0
fi
[ -n "${{FAKE_DL_FAIL:-}}" ] && exit 22
while [ $# -gt 0 ]; do [ "$1" = -o ] && cp "{dmg}" "$2"; shift; done; exit 0
""")
c.fake("hdiutil", r"""
echo "hdiutil $*" >> "$HOME/hdiutil.calls"
if [ "$1" = attach ]; then
  [ -n "${FAKE_MOUNT_FAIL:-}" ] && { echo "hdiutil: attach failed - no mountable file systems" >&2; exit 1; }
  while [ $# -gt 0 ]; do [ "$1" = -mountpoint ] && mkdir -p "$2/OpenClaw.app"; shift; done; exit 0
fi
exit 0
""")
c.fake("codesign", "exit 0\n")
c.fake("spctl", "exit 0\n")
c.fake("sw_vers", 'echo "${FAKE_MACOS:-26.2}"\n')
apps = os.path.join(c.dir, "Apps")
APP = 'M.oc_app_install(M.Out("install"))'
hd = os.path.join(c.home, "hdiutil.calls")
c.run(APP)
t("OpenClaw app: arm64 DMG picked (not the zip), sha256 matches GitHub's digest, mounted read-only, copied",
  "downloading OpenClaw-2026.11.10-arm64.dmg" in c.out and "OpenClaw.app installed (signed, notarized)" in c.out
  and os.path.isdir(os.path.join(apps, "OpenClaw.app")) and "attach -nobrowse -readonly -noautoopen" in read(hd), c.show())
shutil.rmtree(os.path.join(apps, "OpenClaw.app"))
os.unlink(hd)
c.run(APP, env={"FAKE_DL_FAIL": "1"})
t("OpenClaw app: a failed download says so (curl exit code), no mount",
  "download of OpenClaw-2026.11.10-arm64.dmg failed (curl exit 22)" in c.out and not os.path.exists(hd), c.show())
c.run(APP, env={"FAKE_SUM": "deadbeef"})
t("OpenClaw app: sha256 mismatch -> not mounted, not installed", "does not match GitHub's sha256" in c.out
  and not os.path.exists(hd) and not os.path.isdir(os.path.join(apps, "OpenClaw.app")), c.show())
c.run(APP, env={"FAKE_MOUNT_FAIL": "1"})
t("OpenClaw app: a failed mount says so with hdiutil's own message",
  "hdiutil could not mount OpenClaw-2026.11.10-arm64.dmg: hdiutil: attach failed - no mountable file systems" in c.out
  and not os.path.isdir(os.path.join(apps, "OpenClaw.app")), c.show())
for old in ("13.6.1", "15.7", "26.1.2"):
    c.run(APP, env={"FAKE_MACOS": old})
    t(f"OpenClaw app: macOS {old} is older than the newest app opens on -> nothing downloaded, said why",
      f"it needs macOS 26.2 or later (here: {old})" in c.out and "downloading" not in c.out
      and not os.path.isdir(os.path.join(apps, "OpenClaw.app")), c.show())
for env in ({"FAKE_MACOS": "27.0"}, {"FAKE_MACOS": "13.6", "FAKE_CAST_FAIL": "1"}):
    c.run(APP, env=env)
    t(f"OpenClaw app: installed with {env}", "OpenClaw.app installed (signed, notarized)" in c.out, c.show())
    shutil.rmtree(os.path.join(apps, "OpenClaw.app"), ignore_errors=True)
os.makedirs(os.path.join(apps, "OpenClaw.app"))
c.run(APP)
t("OpenClaw app: already there -> nothing downloaded", "already in" in c.out and "downloading" not in c.out, c.show())

# ====================================================================== R11 Telegram: the Alta window's handoff
GOOD = "123456:" + "A" * 35
TG_RUN = """
m = M.Machine("apply", M.Out("install"))
M.r11_telegram(m)
late = os.environ.get("LATE")
if late:
    open(os.path.join(m.welcome_tmp, "telegram.json"), "w").write(late)
M.tg_pending(m)
tg = m.tg
print("TG_SKIP=%d TG_GROUP=%s EXPORT=%s%s" % (tg["skip"], tg["group"], os.environ.get("ALTA_TELEGRAM", ""), os.environ.get("ALTA_TELEGRAM_GROUP", "")))
"""


def tg_case(name, handoff, env=None, answers=None):
    c = Case(name)
    w = os.path.join(c.dir, "w")
    os.makedirs(w)
    if handoff:
        write(os.path.join(w, "telegram.json"), handoff, 0o600)
    if answers:
        c.answers(answers)
    c.fake("curl", f"""c="$(cat)"; case "$c" in *"bot{GOOD}/getMe"*) echo '{{"ok":true,"result":{{"id":42,"username":"nova_home_bot"}}}}' ;; *) echo '{{"ok":false}}' ;; esac\n""")
    c.fake("openclaw", f"""in=""; [ "$1 $2" = "secrets store" ] && in="$(cat)"
echo "argv=$* stdin=${{in:+got:$in}} env=${{TELEGRAM_BOT_TOKEN:+set}}" >> "{c.dir}/oc.log"
case "$1 $2" in "config get") exit 1 ;; esac; exit 0
""")
    c.run(TG_RUN, env=dict({"ALTA_WELCOME_TMP": w}, **(env or {})))
    c.oc = read(os.path.join(c.dir, "oc.log"))
    c.w = w
    return c


c = tg_case("tg-good", json.dumps({"token": GOOD, "group": "-1001234", "owner_id": "777"}))
t("Telegram handoff: read once and deleted", not os.path.exists(os.path.join(c.w, "telegram.json")), c.show())
t("Telegram handoff: bot checked, token to OpenClaw on stdin only, channel with --use-env, group and owner allowed",
  "bot @nova_home_bot and group -1001234, set up in the Alta window" in c.out
  and f"argv=secrets store set TELEGRAM_BOT_TOKEN --kind secret --value-file - stdin=got:{GOOD}" in c.oc
  and "argv=channels add --channel telegram --use-env stdin= env=set" in c.oc
  and "argv=config set channels.telegram.groups.-1001234" in c.oc
  and 'argv=config set channels.telegram.groupAllowFrom ["777"]' in c.oc, c.show() + c.oc)
t("Telegram handoff: the token never in an openclaw argv nor printed",
  all(GOOD not in l.split(" stdin=")[0] for l in c.oc.splitlines()) and GOOD not in c.out, c.show())
t("Telegram handoff: state after (not skipped, the group for alta-bootstrap)", "TG_SKIP=0 TG_GROUP=-1001234 EXPORT=-1001234" in c.out,
  c.show())
c = tg_case("tg-refused", json.dumps({"token": "999:" + "B" * 35, "group": "-1001234", "owner_id": "777"}))
t("Telegram refused token: dropped, nothing stored, Telegram later",
  not os.path.exists(os.path.join(c.w, "telegram.json")) and "the Telegram setup from the Alta window did not check out" in c.out
  and not c.oc and "TG_SKIP=1 TG_GROUP= EXPORT=skip" in c.out, c.show())
c = tg_case("tg-badgroup", json.dumps({"token": GOOD, "group": "12345", "owner_id": "777"}))
t("Telegram: a group id that is not a supergroup is dropped, not even checked",
  "did not check out" in c.out and not c.oc, c.show())
c = tg_case("tg-none", "")
t("Telegram, no handoff: later, as before", "later: your agent sets Telegram up with you after the install" in c.out, c.show())
c = tg_case("tg-late", "", env={"ALTA_WELCOME_STARTED": "1", "LATE": json.dumps({"token": GOOD, "group": "-1009876", "owner_id": "777"})},
            answers={"telegram": "yes"})
t("Telegram late handoff (Mac mini, 2026-12-02): picked up after the setup answers, group exported for the topics",
  "picked up after your setup answers" in c.out and "bot @nova_home_bot and group -1009876, set up in the Alta window" in c.out
  and not os.path.exists(os.path.join(c.w, "telegram.json")) and "argv=channels add --channel telegram --use-env stdin= env=set" in c.oc
  and GOOD not in c.out and "TG_SKIP=0 TG_GROUP=-1009876 EXPORT=-1009876" in c.out, c.show() + c.oc)
c = tg_case("tg-unfinished", "", env={"ALTA_WELCOME_STARTED": "1"}, answers={"telegram": "yes"})
t("Telegram: said yes, never finished in the window -> later, skipped for alta-bootstrap",
  "Telegram not finished in the Alta window" in c.out and not c.oc and "TG_SKIP=1 TG_GROUP= EXPORT=skip" in c.out, c.show())
c = tg_case("tg-journey-later", "", answers={"telegram": "later"})
t("Telegram: the journey's 'later' answer is read", "later (your answer in the journey)" in c.out, c.show())

# ====================================================================== gbrain in the Gateway
TOK = "gbrain_" + "k" * 40
c = Case("gbrain")
c.fake("gbrain", f"""echo "gbrain $*" >> "{c.dir}/calls"
[ "$1 $2" = "auth create" ] && printf 'Token created for "%s":\\n\\n  %s\\n\\nSave this token.\\n' "$3" "{TOK}"
exit 0
""")
c.fake("openclaw", f"""echo "openclaw $*" >> "{c.dir}/calls"
case "$1 $2" in "config get") [ -f "{c.dir}/entry" ] && exit 0; exit 1 ;; "config set") printf '%s' "$4" > "{c.dir}/entry" ;; esac
exit 0
""")
c.fake("launchctl", f'[ -f "{c.dir}/serve-up" ]\n')
GB = 'M.gbrain_into_gateway(M.Machine("apply", M.Out("install")))'
GENV = {"ALTA_BOOTSTRAP_LAUNCHCTL": os.path.join(c.bin, "launchctl")}
gcalls = os.path.join(c.dir, "calls")
c.run(GB, env=GENV)
t("gbrain: serve not running -> nothing minted", "your memory's server is not running yet" in c.out
  and "auth create" not in read(gcalls), c.show())
write(os.path.join(c.dir, "serve-up"), "")
write(gcalls, "")
envf = os.path.join(c.home, ".openclaw", ".env")
write(envf, "OTHER=1\n")
c.run(GB, env=GENV)
envs = read(envf).splitlines()
t("gbrain fresh: token minted once into .env (0600, other lines kept), reference in openclaw.json, Gateway restarted, never shown",
  "your agents reach your memory" in c.out and f"GBRAIN_MCP_BEARER={TOK}" in envs and "OTHER=1" in envs
  and stat.S_IMODE(os.stat(envf).st_mode) == 0o600 and "Bearer ${GBRAIN_MCP_BEARER}" in read(os.path.join(c.dir, "entry"))
  and TOK not in read(os.path.join(c.dir, "entry")) and TOK not in read(gcalls) and TOK not in c.out
  and "openclaw gateway restart" in read(gcalls) and read(gcalls).count("auth create openclaw-gateway --scopes read,write") == 1,
  c.show() + read(gcalls))
write(gcalls, "")
c.run(GB, env=GENV)
t("gbrain re-run: left as it is", not re.search(r"auth create|config set|restart", read(gcalls)), read(gcalls))
os.unlink(os.path.join(c.dir, "entry"))
write(gcalls, "")
c.run(GB, env=GENV)
t("gbrain entry lost: the saved token is reused (no second token)", "auth create" not in read(gcalls)
  and "openclaw config set mcp.servers.gbrain" in read(gcalls), read(gcalls))

# (Local transcription is the module chart local-transcription: modules/local-transcription/tests/selftest.sh, and
# the adapter's transcription.connect: tests/runtimes-transcription.test.ts.)

# ====================================================================== the parts' machine steps (report lines)
c = Case("machine-plan")
c.fake("openclaw", f'echo "openclaw $*" >> "{c.dir}/oc.calls"; case "$1" in --version) echo "OpenClaw 2026.11.10" ;; *) exit 1 ;; esac\n')
c.fake("gbrain", "exit 0\n")
c.fake("claude", f'echo "claude $*" >> "{c.dir}/claude.calls"; exit 0\n')
MP = """
class R:
    def line(self, kind, where, text): print(f"LINE {kind:<5} {where:<16} {text}")
needs = []
ok = M.machine_phase(dict(mode=os.environ.get("MODE", "plan"), non_interactive=True,
                          steps=[s for s in os.environ.get("ONLY", "").split(",") if s]),
                     R(), lambda k, q, **h: needs.append(k), os.environ["IDS"].split(","))
print("OK=%s NEEDS=%s" % (ok, needs))
"""
MACHINE_IDS = "H1,H2,H5,H6,R6"
MIND_IDS = "R2,R3,R4,R7,R8,R9,R10,R11,R13"
before = sorted(os.listdir(c.home))
out = c.run(MP, env={"IDS": MACHINE_IDS})
out_mind = c.run(MP, env={"IDS": MIND_IDS})
out_mem = c.run(MP, env={"IDS": "R1,G1"})
out_tools = c.run(MP, env={"IDS": "H3,H4,R5"})
t("plan, part machine: report lines for H1, H2, H5, H6, R6 only; nothing written",
  out.startswith("== machine steps H1") and "OK=True" in out and "LINE OK    H1 machine-nam" in out
  and " H3 " not in out and " H4 " not in out and " R5 " not in out and "LINE DIFF  H6 folders" in out
  and re.search(r"LINE OK +R6 openclaw-cl +OpenClaw 2026.11.10", out) and not re.search(r"LINE \w+ +R[12] ", out)
  and sorted(os.listdir(c.home)) == before, c.show())
t("plan, part tools: the packages (H3), the apps (H4) and the OpenClaw app (R5), nothing else, nothing written",
  "LINE OK    H3 cli-package   jq" in out_tools and re.search(r"LINE DIFF +R5 ", out_tools)
  and not re.search(r"LINE \w+ +(H[1256]|R[^5]\d*) ", out_tools)
  and sorted(os.listdir(c.home)) == before, out_tools)
t("plan, part mind: R2..R11 and no V1 (local transcription is a module), no paid call (no agent exec, no claude -p), nothing written",
  "OK=True" in out_mind and "LINE DIFF  R2 your-daemon" in out_mind and "LINE OK    R10 openclaw-in" in out_mind
  and "LINE OK    R11 telegram" in out_mind and not re.search(r"LINE \w+ +V1 ", out_mind) and not re.search(r"LINE \w+ +H1 ", out_mind)
  and sorted(os.listdir(c.home)) == before
  and "agent exec" not in read(os.path.join(c.dir, "oc.calls")) and " -p" not in read(os.path.join(c.dir, "claude.calls")),
  c.show() + read(os.path.join(c.dir, "oc.calls")))
t("plan, part memory: R1 then G1 (gbrain not in the Gateway yet: DIFF), nothing written",
  "LINE DIFF  R1 bun " in out_mem and re.search(r"LINE DIFF +G1 your-memory +connect gbrain", out_mem)
  and sorted(os.listdir(c.home)) == before, out_mem)
out = c.run(MP, env={"MODE": "apply", "IDS": MIND_IDS, "ONLY": "R2"})
t("apply, part mind, --steps R2 with no model and no terminal: a need, a FAIL, the part stops",
  "LINE FAIL  R2 your-daemon" in out and "OK=False NEEDS=['model']" in out and not re.search(r"LINE \w+ +R3 ", out), c.show())
c = Case("downloads")
MOVES = """
import os, time
def cli(cmd, f):
    d = os.path.join(os.path.expanduser("~"), ".npm", "_cacache", "tmp"); os.makedirs(d)
    for i in range(1, 5):
        with open(os.path.join(d, str(i)), "wb") as x: x.truncate(M.OC_CLI_BYTES // 4)
        time.sleep(0.3)
    return 7
M.shell, M.oc_find = cli, lambda: None
m = M.Machine("apply", M.Out("install"), non_interactive=True)
M.r6_openclaw_cli(m)
M.r5_openclaw_app(m)
"""
out = c.run(MOVES, env={"ALTA_PULL_POLL": "0.05"})
pct = [int(x) for x in re.findall(r"downloading OpenClaw: (\d+)%", out)]
t("part machine: while the command line downloads, how far it is is said, and only goes up",
  len(pct) >= 3 and all(a < b for a, b in zip(pct, pct[1:])) and pct[-1] <= 95 and "stopped with code 7" in out, c.show())
t("part tools: no OpenClaw app where OpenClaw is not installed", "OpenClaw app" not in out, c.show())
c = Case("downloads-casks")
# Homebrew writes to `<cache>.incomplete` and prints nothing: 1000 bytes in four times, then the app is there.
c.fake("brew", """
f="$HOME/cache.$3"
case "$1 $2" in
  "list --cask") [ -f "$HOME/cask.$3" ]; exit ;;
  "--cache --cask") echo "$f"; exit 0 ;;
  "info --json=v2") echo '{"casks":[{"url":"https://example.com/x.dmg"}]}'; exit 0 ;;
  "install --cask") f="$HOME/cache.$4"; for i in 1 2 3 4; do head -c 250 /dev/zero >> "$f.incomplete"; sleep 0.3; done
    mv "$f.incomplete" "$f"; touch "$HOME/cask.$4"; exit 0 ;;
esac
exit 1
""")
c.fake("curl", 'printf "HTTP/2 302\\r\\ncontent-length: 0\\r\\n\\r\\nHTTP/2 200\\r\\nContent-Length: 1000\\r\\n"\n')
out = c.run("""
m = M.Machine("apply", M.Out("install"), non_interactive=True)
M.chosen_apps = lambda: ["google-chrome", "obsidian"]
M.h4_apps(m)
""", env={"ALTA_PULL_POLL": "0.05"})
one, two = ([int(x) for x in re.findall(rf"downloading {k}: (\d+)%", out)] for k in ("google-chrome", "obsidian"))
t("part tools: while Homebrew downloads the apps, how far the step is is said, and only goes up from one app to the next",
  len(one) >= 3 and len(two) >= 3 and all(a < b for a, b in zip(one + two, (one + two)[1:])) and one[-1] < 50 < two[-1] <= 97, c.show())
c = Case("part-modules")
c.fake("openclaw", 'echo "openclaw $*" >> "$HOME/oc.log"\ncase "$1 $2" in "automations list") echo \'{"jobs":[{"id":"a1","name":"Other","enabled":false}],"hasMore":false}\' ;; esac\nexit 0\n')
out = c.run(MP, env={"IDS": "Y1,Y2"})
t("plan, part modules: Y1 and Y2 say what apply turns on, nothing enabled, no marker",
  re.search(r"LINE DIFF +Y1 ", out) and re.search(r"LINE DIFF +Y2 ", out) and "enable" not in read(os.path.join(c.home, "oc.log"))
  and not os.path.exists(os.path.join(c.home, ".local", "state", "alta", "bootstrap", "installed")), c.show())
out = c.run(MP, env={"MODE": "apply", "IDS": "Y2"})
out2 = c.run(MP, env={"MODE": "check", "IDS": "Y2"})
t("apply Y2: automations on, marker written; check then OK (what the owner pauses later stays paused)",
  "automations enable a1" in read(os.path.join(c.home, "oc.log"))
  and os.path.exists(os.path.join(c.home, ".local", "state", "alta", "bootstrap", "installed"))
  and re.search(r"LINE OK +Y2 ", out2), out + out2)

# ====================================================================== H1-H6 the machine itself (were install.sh's steps 1-9)
H_BREW = r"""
echo "brew $*" >> "$HOME/brew.calls"
case "$1 $2" in
  "list --formula") [ "$3" = jq ] && [ ! -f "$HOME/jq.done" ] && exit 1; exit 0 ;;
  "list --cask") [ -f "$HOME/cask.$3" ] && exit 0; exit 1 ;;
  "install --quiet") [ "$3" = jq ] && touch "$HOME/jq.done"; exit 0 ;;
  "install --cask") touch "$HOME/cask.$4"; exit 0 ;;
esac
exit 1
"""
H_RUN = """
M.PATH_REPAIRABLE = (os.environ["LOCKED"],)
m = M.Machine(os.environ["MODE"], M.Out("install"))
for _, fn in M.MACHINE_BASE:
    fn(m)
print("WARNS=%d" % len(m.out.warnings))
"""


def h_case(name):
    c = Case(name)
    c.fake("brew", H_BREW)
    c.locked = os.path.join(c.dir, "usr-local")
    os.makedirs(c.locked)
    os.chmod(c.locked, 0)
    write(os.path.join(c.home, "pmset.ac"), " sleep 1\n disksleep 10\n autorestart 0\n womp 1\n")
    return c


def h_run(c, mode, env=None):
    e = {"MODE": mode, "LOCKED": c.locked, "ALTA_COMPUTER_NAME": "Marie Mac"}
    e.update(env or {})
    c.run(H_RUN, env=e)
    return c.out


c = h_case("hplan")
h_run(c, "plan")
h_home = lambda c, *p: os.path.join(c.home, *p)
t("H1-H6 plan: says what it would do (rename, power, brew install jq, the casks, the 755 repair, the folders)",
  "rename this computer to Marie Mac (marie-mac.local)" in c.out and "never sleep on AC power" in c.out
  and "  brew install jq" in c.out and "brew install --cask obsidian" in c.out
  and f"{c.locked} is not searchable: set it to 755" in c.out and "create ~/alta_system, ~/.local/bin" in c.out, c.show())
t("H1-H6 plan: reads only (no sudo, no brew install, no rename, no folder)",
  not os.path.exists(h_home(c, "sudo.calls")) and " install" not in read(h_home(c, "brew.calls"))
  and not os.path.exists(h_home(c, "scutil.ComputerName")) and not os.path.isdir(h_home(c, "alta_system"))
  and "sleep 1" in read(h_home(c, "pmset.ac")), read(h_home(c, "brew.calls")) + read(h_home(c, "sudo.calls")))
h_run(c, "apply")
t("H1 apply: renamed through sudo -n scutil (ComputerName, HostName, LocalHostName = marie-mac)",
  read(h_home(c, "scutil.ComputerName")) == "Marie Mac\n" and read(h_home(c, "scutil.HostName")) == "marie-mac\n"
  and read(h_home(c, "scutil.LocalHostName")) == "marie-mac\n" and "ok\033[0m Marie Mac (marie-mac.local)" in c.out, c.show())
t("H2 apply: pmset -c sleep 0 disksleep 0 autorestart 1 womp 1 through sudo -n, read back",
  read(h_home(c, "pmset.ac")) == " sleep 0\n disksleep 0\n autorestart 1\n womp 1\n" and "the system does not (sleep 0" in c.out,
  c.show() + read(h_home(c, "sudo.calls")))
t("H3/H4 apply: only the missing formula and the casks are installed",
  "brew install --quiet jq" in read(h_home(c, "brew.calls")) and read(h_home(c, "brew.calls")).count("install --quiet") == 1
  and all(f"install --cask --quiet {k}" in read(h_home(c, "brew.calls")) for k in ("tailscale-app", "google-chrome", "obsidian"))
  and "jq (installed)" in c.out, read(h_home(c, "brew.calls")))
h_calls = read(h_home(c, "brew.calls")).splitlines()
t("H3/H4 apply: the apps are downloaded once, all together, before any of them is installed",
  sum(x.startswith("brew fetch --cask --quiet ") for x in h_calls) == 1
  and next(i for i, x in enumerate(h_calls) if x.startswith("brew fetch")) < next(i for i, x in enumerate(h_calls) if x.startswith("brew install --cask")), h_calls)
t("H5 apply: the unsearchable repairable directory set to 755 with sudo -n chmod; H6 folders created; no warning",
  stat.S_IMODE(os.stat(c.locked).st_mode) == 0o755 and f"sudo /bin/chmod 755 {c.locked}" in read(h_home(c, "sudo.calls"))
  and os.path.isdir(h_home(c, "alta_system")) and os.path.isdir(h_home(c, ".local", "bin")) and "WARNS=0" in c.out,
  c.show() + read(h_home(c, "sudo.calls")))
t("H1-H6: sudo never asked without -n", "without -n" not in read(h_home(c, "sudo.calls")), read(h_home(c, "sudo.calls")))
n_sudo, n_brew = read(h_home(c, "sudo.calls")).count("\n"), read(h_home(c, "brew.calls")).count("install")
h_run(c, "apply")
t("H1-H6 apply again: nothing to do (no sudo, no install), no warning",
  read(h_home(c, "sudo.calls")).count("\n") == n_sudo and read(h_home(c, "brew.calls")).count("install") == n_brew
  and "WARNS=0" in c.out, c.show())
h_run(c, "check")
t("H1-H6 check after apply: all ok, no change line", "WARNS=0" in c.out and "rename" not in c.out and "create" not in c.out, c.show())

c = h_case("hdeny")
h_run(c, "apply", {"FAKE_SUDO_DENY": "1"})
os.chmod(c.locked, 0o755)
t("H1/H2/H5 without admin rights (sudo -n refused): warnings with the fix, never a prompt, the run goes on",
  c.rc == 0 and "WARNS=3" in c.out and c.out.count("admin rights needed") == 2 and f"run 'sudo chmod 755 {c.locked}'" in c.out
  and os.path.isdir(h_home(c, "alta_system")), c.show())
c = Case("hkeep")
c.fake("brew", "exit 0\n")
c.run('m = M.Machine("apply", M.Out("install")); M.h1_machine_name(m); M.h4_apps(m)', env={"SKIP_GUI_APPS": "1"})
t("H1 without ALTA_COMPUTER_NAME keeps the name; H4 skipped with SKIP_GUI_APPS=1",
  "kept: Test Mac (set ALTA_COMPUTER_NAME to rename)" in c.out and "Apps" not in c.out
  and not os.path.exists(os.path.join(c.home, "sudo.calls")), c.show())
c.run('print("SLUG=" + M.host_slug("Marie\'s Mac 2"))')
t("host name slug: lower case, spaces to dashes, nothing else kept (as install.sh's tr did)", "SLUG=maries-mac-2\n" in c.out, c.show())

# ====================================================================== H1-H6 and R5 on Linux (ALTA_PLATFORM_OS=linux, apt)
L_LOG = 'echo "$(basename "$0") $*" >> "$HOME/linux.calls"\n'
c = Case("hlinux")
c.fake("hostnamectl", L_LOG + '[ "$1 $2" = "hostname --pretty" ] && { cat "$HOME/pretty" 2>/dev/null || echo box; }\n'
                      '[ "$1 $2" = "set-hostname --pretty" ] && echo "$3" > "$HOME/pretty"\n'
                      '[ "$1" = set-hostname ] && [ "$2" != --pretty ] && echo "$2" > "$HOME/host"; exit 0\n')
c.fake("hostname", 'cat "$HOME/host" 2>/dev/null || echo box\n')
c.fake("systemctl", L_LOG + 'case "$1" in is-enabled) [ -f "$HOME/masked" ] && echo masked || echo enabled ;; '
                    'mask) touch "$HOME/masked" ;; esac\n')
c.fake("dpkg-query", L_LOG + 'f="${!#}"; [ "$f" = jq ] && [ ! -f "$HOME/jq.done" ] && exit 1; printf "install ok installed"\n')
c.fake("apt-get", L_LOG + '[ "$1" = install ] && [ "${!#}" = jq ] && touch "$HOME/jq.done"; exit 0\n')
for cmd in ("uv", "ollama", "whisper-cli"):
    c.fake(cmd, "exit 0\n")
LX = {"ALTA_PLATFORM_OS": "linux", "ALTA_PLATFORM_PKG": "apt", "LOCKED": "/nonexistent", "ALTA_COMPUTER_NAME": "Marie Box",
      "ALTA_PLATFORM_WSL": "0"}
c.run(H_RUN, env=dict(LX, MODE="plan"))
plan_out = c.out
c.run(H_RUN, env=dict(LX, MODE="apply"))
lc, sc = read(os.path.join(c.home, "linux.calls")), read(os.path.join(c.home, "sudo.calls"))
t("Linux H1-H6 plan: hostnamectl rename, masked sleep targets, sudo apt-get install jq, desktop apps listed, no writes",
  "rename this computer to Marie Box (marie-box.local)" in plan_out and "  sudo apt-get install jq" in plan_out
  and "desktop apps are not installed on Linux" in plan_out and "obsidian.md" in plan_out
  and "never sleep on AC power" in plan_out, plan_out)
t("Linux H1-H6 apply: renamed with sudo -n hostnamectl, sleep targets masked, jq through sudo -n apt-get, no warning",
  read(os.path.join(c.home, "pretty")) == "Marie Box\n" and read(os.path.join(c.home, "host")) == "marie-box\n"
  and os.path.exists(os.path.join(c.home, "masked")) and "sleep.target suspend.target" in sc
  and "apt-get install -y -q jq" in sc and sc.count("apt-get update") == 1 and "WARNS=0" in c.out
  and os.path.isdir(os.path.join(c.home, "alta_system")), c.show() + sc + lc)
t("Linux H1-H6: no brew, scutil, pmset or Keychain call",
  not os.path.exists(os.path.join(c.home, "brew.calls")) and not os.path.exists(os.path.join(c.home, "scutil.ComputerName"))
  and "pmset" not in sc and "scutil" not in sc, sc)
c.fake("openclaw", "exit 0\n")
c.run('m = M.Machine("apply", M.Out("install")); M.r5_openclaw_app(m); print("WARNS=%d" % len(m.out.warnings))', env=LX)
t("Linux R5: no OpenClaw app, the CLI and its systemd --user Gateway do the work; nothing downloaded",
  "no OpenClaw app on Linux" in c.out and "WARNS=0" in c.out, c.show())
c.run('print("APT=" + " ".join(M.verify_tools("local")))', env=LX)
apt_tools = c.out
c.run('print("BREW=" + " ".join(M.verify_tools("claude")))', env={**LX, "ALTA_PLATFORM_PKG": "brew"})
t("Linux verification: python3 (not python3.13), brew only when Homebrew is the package manager",
  "APT=git gh uv node python3 jq" in apt_tools and "brew" not in apt_tools
  and "BREW=brew git gh uv node python3 jq" in c.out and c.out.strip().endswith("claude"), apt_tools + c.out)

# WSL2 on Windows: the name and sleep are Windows' (install.ps1 sets powercfg), never hostnamectl or systemctl mask
for f in ("pretty", "host", "masked", "linux.calls", "sudo.calls"):
    if os.path.exists(os.path.join(c.home, f)):
        os.remove(os.path.join(c.home, f))
c.run(H_RUN, env=dict(LX, MODE="apply", ALTA_PLATFORM_WSL="1"))
lc, sc = read(os.path.join(c.home, "linux.calls")), read(os.path.join(c.home, "sudo.calls"))
t("WSL H1/H2: the Windows computer's name kept, sleep left to Windows, no set-hostname, no mask, no warning",
  "the Windows computer's name" in c.out and "set on the Windows side by install.ps1" in c.out and "WARNS=0" in c.out
  and "set-hostname" not in lc + sc and "mask" not in lc + sc and not os.path.exists(os.path.join(c.home, "masked")),
  c.show() + sc + lc)

# ====================================================================== step titles: one per step, no install run left
src = read(os.path.join(LIB, "alta_machine.py"))
rids = re.findall(r'\.step\("([HRGVY]\d+)"', src)
want = [f"H{i}" for i in range(1, 7)] + [f"R{i}" for i in range(1, 12)] + ["R13", "G1", "Y1", "Y2"]
t("step titles: one o.step() per step (H1..H6, R1..R11, R13, G1, Y1, Y2); no R12/R14/R15, no install run",
  sorted(rids) == sorted(want) and "def install_main" not in src and "class Install" not in src
  and "welcome_selection" not in src, rids)
t("no macOS-only call outside alta_platform in the machine phase",
  not re.search(r"\[\s*['\"](brew|launchctl|hdiutil|codesign|spctl|pmset|scutil|ditto|security|open)['\"]|/usr/bin/open|/bin/launchctl",
                src), "")

shutil.rmtree(TMP, ignore_errors=True)
print(f"machine: {len(passed)} passed, {len(failed)} failed")
print(f"MACHINE_TESTS_RC={0 if not failed else 1}")
sys.exit(0 if not failed else 1)
