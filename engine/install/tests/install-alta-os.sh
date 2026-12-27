#!/bin/bash
# engine/install/tests/install-alta-os.sh: the Alta OS base installer (engine/install-alta-os.sh), run as slices and
# as a whole against a temp HOME and fake binaries (brew, sudo, git clone, apt-get, uname, id). No network, no sudo,
# nothing installed, nothing written outside the temp dir.
#   1. parses; pipe-safe (one { ... } group); three steps of its own; no step run, no window, no exec into a step
#   2. die(): FAIL line, re-run hint, log path
#   3. sudo: asked once, keepalive never prompts, HOMEBREW_SUDO_CHECKED after sudo -v
#   4. macOS packages: only git, python@3.13, node (SKIP_NODE=1: no node); the rest belongs to the steps
#   5. Linux packages: git, python3, unzip, nodejs via sudo -n apt-get (one update); PATH block once in ~/.profile
#      with Linuxbrew (ALTA_BREW, never the host's own): git, python@3.13, unzip, node from brew, no sudo
#   6. preflight: root refused (ALTA_ALLOW_ROOT=1 on Linux only), Windows refused, Linux needs systemd; the
#      clean-start note on a new machine, never over a previous install
#   7. a whole run from this checkout on a faked Mac: no clone, alta-step list answered, next command printed
#   8. no Terminal (SUDO_ASKPASS): sudo -A through engine/scripts/install/alta-askpass fed by a FIFO, Command Line Tools
#      by softwareupdate, Homebrew's installer NONINTERACTIVE; a wrong password stops at the preflight; on a
#      pseudo-terminal (the Mac app's way) the timestamp is kept alive
set -u
cd "$(dirname "$0")/../.." || exit 1
E=$PWD
SRC="$E/install-alta-os.sh"
fail=0; pass=0
ok()  { printf 'OK   %s\n' "$*"; pass=$((pass + 1)); }
bad() { printf 'FAIL %s\n' "$*"; fail=$((fail + 1)); }
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
case "$TMP" in /*) ;; *) exit 1 ;; esac
slice() { awk -v a="$1" -v b="$2" 'index($0,a)==1{f=1} index($0,b)==1{f=0} f' "$SRC"; }

# --- 1. shape
bash -n "$SRC" && ok "install-alta-os.sh parses (bash -n)" || bad "install-alta-os.sh does not parse"
first="$(grep -v -E '^[[:space:]]*(#|$)' "$SRC" | head -n1)"; last="$(grep -v -E '^[[:space:]]*$' "$SRC" | tail -n1)"
[ "$first" = "{" ] && [ "$last" = "}" ] && ok "pipe-safe: the body is one { ... } group" || bad "pipe-safe group ($first ... $last)"
[ "$(grep -cE '^step "' "$SRC")" = 3 ] && ok "three steps of its own (Preflight, Packages, Alta OS)" || bad "step count"
! grep -qE 'alta-bootstrap"? +(install|apply)|alta-step[^ ]* +[a-z]+ +apply|^exec "?\$PY|welcome|onboarding|launchctl|openclaw +[a-z]' "$SRC" \
  && ok "runs no step: no alta-bootstrap install/apply, no alta-step apply, no exec, no welcome window, no launchctl, no openclaw" \
  || bad "the installer runs more than the base"

# --- 2. die()
{ echo 'set -u; set -o pipefail; LOG="$HOME/test.log"'; slice "c_blue=" '# ---------- Alta OS pin'; } > "$TMP/prelude.sh"
grep -q '^die()' "$TMP/prelude.sh" && ok "slice helpers found" || bad "slice helpers empty (section markers moved?)"
{ cat "$TMP/prelude.sh"; echo 'step "a step"; die "boom"'; } > "$TMP/die.sh"
out="$(HOME="$TMP" bash "$TMP/die.sh" 2>&1)"; rc=$?
[ "$rc" = 1 ] && grep -q 'FAIL.*boom' <<<"$out" && grep -q 'run the same command again' <<<"$out" && grep -q "Log: $TMP/test.log" <<<"$out" \
  && grep -q '\[01\] a step' <<<"$out" && ok "die(): FAIL line + re-run hint + log path, numbered step" || { bad "die"; echo "$out"; }

# --- 3. sudo
pre="$(slice '# ---------- 0. Preflight' '# ---------- 1.')"
ka="$(awk '/^sudo_keepalive\(\) \{/{f=1} f; f && /^\}/{exit}' <<<"$pre")"
grep -q '^  export HOMEBREW_SUDO_CHECKED=1$' <<<"$ka" \
  && grep -q 'while kill -0 "\$\$" 2>/dev/null; do sudo -n true; sleep 50; done ) </dev/null >/dev/null 2>&1 &' <<<"$ka" \
  && grep -A1 '^  sudo -v || die' <<<"$pre" | grep -q '^  sudo_keepalive$' \
  && grep -A4 '^  sudo -A -v || die' <<<"$pre" | grep -q '^  if (exec </dev/tty) 2>/dev/null; then sudo_keepalive; fi$' \
  && ok "sudo: asked once, keepalive never prompts (-n) and is detached, HOMEBREW_SUDO_CHECKED after sudo -v; without a Terminal only on a pseudo-terminal" || bad "sudo block"

# --- 4. macOS packages: a faked brew records what it installs
M="$TMP/mac"; mkdir -p "$M/bin" "$M/home"
cat > "$M/bin/brew" <<'EOF'
#!/bin/bash
echo "brew $*" >> "$CALLS"
case "$1" in shellenv) echo 'export HOMEBREW_PREFIX=/opt/homebrew' ;; list) exit 1 ;; esac
exit 0
EOF
printf '#!/bin/bash\necho /Library/Developer/CommandLineTools\n' > "$M/bin/xcode-select"; chmod +x "$M/bin/"*
pk="$(slice '# ---------- 1. Packages' '# ---------- 2. Alta OS')"
{ cat "$TMP/prelude.sh"; echo 'OS=Darwin'; slice '# Idempotent block' '# ---------- 0. Preflight'
  printf '%s\n' "$pk"; } > "$TMP/mac.sh"
out="$(HOME="$M/home" CALLS="$M/calls" ALTA_BREW="$M/bin/brew" PATH="$M/bin:/usr/bin:/bin" bash "$TMP/mac.sh" 2>&1)"
inst="$(grep '^brew install' "$M/calls" | sed 's/brew install --quiet //' | tr '\n' ' ')"
[ "$inst" = "git python@3.13 node " ] && grep -q 'PATH block written' <<<"$out" \
  && ok "macOS: Homebrew installs git, python@3.13 and node only (every other package is a step's)" || { bad "macOS packages: $inst"; echo "$out"; }
: > "$M/calls"
HOME="$M/home" CALLS="$M/calls" ALTA_BREW="$M/bin/brew" SKIP_NODE=1 PATH="$M/bin:/usr/bin:/bin" bash "$TMP/mac.sh" >/dev/null 2>&1
! grep -q 'install --quiet node' "$M/calls" && grep -q 'install --quiet git' "$M/calls" && ok "SKIP_NODE=1: no node" || bad "SKIP_NODE"

# --- 5. Linux packages
L="$TMP/linux"; mkdir -p "$L/bin" "$L/home"
for c in awk cat grep touch rm printf; do ln -sf "$(command -v $c)" "$L/bin/$c"; done
printf '#!/bin/bash\necho "sudo $*" >> "$CALLS"; shift; [ "$1" = env ] && shift 2; exec "$@"\n' > "$L/bin/sudo"
printf '#!/bin/bash\necho "apt-get $*" >> "$CALLS"\n' > "$L/bin/apt-get"; chmod +x "$L/bin/sudo" "$L/bin/apt-get"
{ cat "$TMP/prelude.sh"; echo 'OS=Linux; SUDO="sudo -n"'
  slice '# Idempotent block' '# ---------- 0. Preflight'; awk 'index($0,"linux_packages() {")==1{f=1} f{print} f&&/^}$/{exit}' "$SRC"
  echo 'printf "keep me\n" > "$HOME/.profile"; linux_packages; linux_packages; echo "BREW=$BREW_BIN"'; } > "$TMP/linux.sh"
# ALTA_BREW points at no brew: the case of a machine without Linuxbrew, even on a host that has one (a CI runner)
out="$(HOME="$L/home" CALLS="$L/calls" ALTA_BREW="$L/no-brew" PATH="$L/bin" /bin/bash "$TMP/linux.sh" 2>&1)"
prof="$(cat "$L/home/.profile")"
[ "$(grep -c '^sudo -n apt-get update' "$L/calls")" = 1 ] && grep -q 'apt-get install -y -q git$' "$L/calls" \
  && grep -q 'apt-get install -y -q python3$' "$L/calls" && grep -q 'apt-get install -y -q unzip$' "$L/calls" \
  && grep -q 'apt-get install -y -q nodejs$' "$L/calls" && grep -q 'packages from apt' <<<"$out" \
  && [ "$(grep -c '>>> alta-system >>>' <<<"$prof")" = 1 ] && grep -q '^keep me$' <<<"$prof" && ! grep -q 'brew shellenv' <<<"$prof" \
  && ok "Linux: git, python3, unzip and nodejs via sudo -n apt-get (one update), PATH block once in ~/.profile" \
  || { bad "Linux packages"; echo "$out"; cat "$L/calls"; echo "$prof"; }
# Linuxbrew there (ALTA_BREW: the faked brew of 4.): it is the manager, python@3.13 from it, no sudo, no apt-get
mkdir -p "$L/home-brew"
out="$(HOME="$L/home-brew" CALLS="$L/calls-brew" ALTA_BREW="$M/bin/brew" PATH="$L/bin" /bin/bash "$TMP/linux.sh" 2>&1)"
inst="$(grep '^brew install' "$L/calls-brew" | sed 's/brew install --quiet //' | tr '\n' ' ')"
prof="$(cat "$L/home-brew/.profile")"
[ "$inst" = "git python@3.13 unzip node git python@3.13 unzip node " ] && grep -q 'packages from brew' <<<"$out" \
  && ! grep -q '^sudo\|^apt-get' "$L/calls-brew" && grep -q "BREW=$M/bin/brew" <<<"$out" \
  && [ "$(grep -c "^eval \"\$($M/bin/brew shellenv)\"$" <<<"$prof")" = 1 ] \
  && ok "Linux with Homebrew: brew installs git, python@3.13, unzip and node, no sudo; its shellenv in ~/.profile" \
  || { bad "Linux packages (Homebrew)"; echo "$out"; cat "$L/calls-brew"; echo "$prof"; }

# --- 6. preflight (whole script up to the packages, with faked uname/id/sudo/df)
P="$TMP/pre"; mkdir -p "$P/bin" "$P/home"
fakeos() { printf '#!/bin/bash\ncase "$1" in -s) echo "%s" ;; -m) echo "%s" ;; *) echo "%s" ;; esac\n' "$1" "$2" "$1" > "$P/bin/uname"
           printf '#!/bin/bash\ncase "$1" in -u) echo "%s" ;; -Gn) echo "staff admin" ;; *) echo 501 ;; esac\n' "$3" > "$P/bin/id"
           chmod +x "$P/bin/uname" "$P/bin/id"; }
printf '#!/bin/bash\necho "sudo $*" >> "$HOME/sudo.calls"\n' > "$P/bin/sudo"
printf '#!/bin/bash\necho x; echo "fs 1 1 524288000 x"\n' > "$P/bin/df"
printf '#!/bin/bash\necho 15.0\n' > "$P/bin/sw_vers"; printf '#!/bin/bash\necho "Apple M4"\n' > "$P/bin/sysctl"
chmod +x "$P/bin/"*
{ awk 'index($0,"# ---------- 1. Packages")==1{exit} {print}' "$SRC"; echo 'echo PREFLIGHT-PASSED; exit 0'; echo '}'; } > "$TMP/pre.sh"
runpre() { HOME="$P/home" PATH="$P/bin:/usr/bin:/bin" "$@" bash "$TMP/pre.sh" 2>&1; }
fakeos MINGW64_NT x86_64 501; out="$(runpre env)"
grep -q 'Windows is not supported by Alta OS yet' <<<"$out" && ! grep -q PREFLIGHT-PASSED <<<"$out" && ok "preflight: Windows refused (no step tested there)" || { bad "Windows"; echo "$out"; }
fakeos Darwin arm64 0; out="$(runpre env ALTA_ALLOW_ROOT=1)"
grep -q 'not with sudo' <<<"$out" && ! grep -q PREFLIGHT-PASSED <<<"$out" && ok "preflight: root refused on macOS, even with ALTA_ALLOW_ROOT=1" || { bad "root mac"; echo "$out"; }
fakeos Linux x86_64 0; out="$(runpre env ALTA_ALLOW_ROOT=1)"
grep -q PREFLIGHT-PASSED <<<"$out" && [ ! -f "$P/home/sudo.calls" ] && ok "preflight: ALTA_ALLOW_ROOT=1 on Linux (a container build): no sudo, no systemd needed" || { bad "root linux"; echo "$out"; }
fakeos Linux x86_64 501; out="$(runpre env PATH="$P/bin:/usr/bin:/bin")"
if [ -d /run/systemd/system ]; then ok "preflight: Linux systemd case skipped (this host runs systemd)"
else grep -q 'systemd is not running' <<<"$out" && ! grep -q PREFLIGHT-PASSED <<<"$out" && ok "preflight: Linux without systemd refused" || { bad "systemd"; echo "$out"; }; fi
fakeos Darwin x86_64 501; out="$(runpre env)"
grep -q 'Apple Silicon expected' <<<"$out" && ok "preflight: an Intel Mac refused" || { bad "intel"; echo "$out"; }
fakeos Darwin arm64 501; rm -f "$P/home/sudo.calls"; out="$(runpre env)"
grep -q PREFLIGHT-PASSED <<<"$out" && grep -q '^sudo -v$' "$P/home/sudo.calls" && ok "preflight: Apple silicon admin passes, sudo asked once" || { bad "mac pass"; echo "$out"; }
# the clean-start note: written before any package on a machine with no previous install, never over one
mk="$P/home/.local/state/alta/fresh-start.json"
rm -f "$mk"; out="$(runpre env)"
grep -q '"schema": "alta.fresh-start/1", "status": "done"' "$mk" 2>/dev/null && grep -q '"clean": true, "by": "base"' "$mk" \
  && grep -q 'clean start: noted' <<<"$out" && ok "clean start: a new machine is noted clean before anything is installed" || { bad "clean note"; cat "$mk"; echo "$out"; }
out="$(runpre env)"; grep -q 'clean start: already noted' <<<"$out" && ok "clean start: a note already there is kept" || { bad "clean note kept"; echo "$out"; }
for sign in .openclaw/openclaw.json Library/LaunchAgents/ai.altasystem.pulse.plist .config/alta/system.toml .local/state/alta/steps/machine.json; do
  rm -rf "$P/home/.local" "$P/home/.openclaw" "$P/home/Library" "$P/home/.config"
  mkdir -p "$(dirname "$P/home/$sign")"; echo x > "$P/home/$sign"
  out="$(runpre env)"
  [ ! -f "$mk" ] && grep -q 'a previous install is here' <<<"$out" && grep -q PREFLIGHT-PASSED <<<"$out" \
    && ok "clean start: not noted over a previous install ($sign)" || { bad "clean note over $sign"; echo "$out"; }
done
rm -rf "$P/home/.local" "$P/home/.openclaw" "$P/home/Library" "$P/home/.config"
mkdir -p "$P/home/.openclaw/bin"; out="$(runpre env)"
[ -f "$mk" ] && ok "clean start: only OpenClaw's bin folder is not a previous install" || { bad "bin only"; echo "$out"; }
rm -rf "$P/home/.local" "$P/home/.openclaw"
# the keys the game server writes (RFC 0004 §8) are no install: a system.toml with only `target` and `server_dir`
mkdir -p "$P/home/.config/alta"; printf '# the name\ntarget = "m-abc123"\nserver_dir = "/Applications/Alta.app/Contents/Resources/app"\n' > "$P/home/.config/alta/system.toml"; out="$(runpre env)"
[ -f "$mk" ] && ok "clean start: a system.toml with only the server's own keys is not a previous install" || { bad "server keys only"; echo "$out"; }
rm -rf "$P/home/.local" "$P/home/.config"

# --- 7. the whole script from this checkout on a faked Mac (brew, python via brew --prefix, sudo): no clone
W="$TMP/whole"; mkdir -p "$W/bin" "$W/home" "$W/py/bin"
cp "$P/bin/"{uname,id,df,sw_vers,sysctl,sudo} "$W/bin/"; cp "$M/bin/xcode-select" "$W/bin/"
printf '#!/bin/bash\ncase "$1" in -s) echo Darwin ;; -m) echo arm64 ;; *) echo Darwin ;; esac\n' > "$W/bin/uname"
printf '#!/bin/bash\ncase "$1" in -u) echo 501 ;; -Gn) echo "staff admin" ;; *) echo 501 ;; esac\n' > "$W/bin/id"
cat > "$W/bin/brew" <<EOF
#!/bin/bash
echo "brew \$*" >> "\$HOME/brew.calls"
case "\$1" in shellenv) echo 'export HOMEBREW_PREFIX=/opt/homebrew' ;; --prefix) echo "$W/py" ;; esac
exit 0
EOF
printf '#!/bin/bash\necho "git $*" >> "$HOME/git.calls"; exit 1\n' > "$W/bin/git"
ln -sf "$(command -v python3.13 || command -v python3)" "$W/py/bin/python3.13"
chmod +x "$W/bin/"*
out="$(cd "$TMP" && HOME="$W/home" ALTA_BREW="$W/bin/brew" PATH="$W/bin:/usr/bin:/bin" bash "$SRC" 2>&1 </dev/null)"; rc=$?
[ "$rc" = 0 ] && grep -q "ok.* this checkout: $(cd "$E/.." && pwd -P)" <<<"$out" && ! grep -qE 'clone|fetch|pull' "$W/home/git.calls" 2>/dev/null \
  && grep -q 'the steps answer (alta-step list)' <<<"$out" && grep -q 'alta-step machine plan$' <<<"$out" \
  && [ -f "$W/home/.zprofile" ] && ls "$W/home/Library/Logs/"alta-os-install-*.log >/dev/null 2>&1 \
  && ! grep -q '^brew install' "$W/home/brew.calls" \
  && ok "whole run from this checkout: no clone, nothing installed past the base, alta-step list answers, next command printed" \
  || { bad "whole run (rc $rc)"; echo "$out" | tail -20; }

# --- 7b. run from inside a Mac app ("Alta OS.app": a space in the path): never from there, from the app's copy
A="$TMP/apps/Alta OS.app/Contents/Resources/app"; C="$TMP/copy of alta-os"
for d in "$A" "$C"; do mkdir -p "$d/modules" "$d/agents"; cp -R "$E" "$d/engine"; done
out="$(cd "$TMP" && HOME="$W/home" ALTA_OS_DIR="$C" ALTA_BREW="$W/bin/brew" PATH="$W/bin:/usr/bin:/bin" bash "$A/engine/install-alta-os.sh" 2>&1 </dev/null)"; rc=$?
[ "$rc" = 0 ] && grep -qF "this checkout: $(cd "$C" && pwd -P)" <<<"$out" && ! grep -qF ".app/Contents" <<<"$out" \
  && grep -qF "$(cd "$C" && pwd -P)/engine/scripts/install/alta-step machine plan" <<<"$out" \
  && ok "run from inside an app (a path with a space): Alta OS is its copy (ALTA_OS_DIR), never the app" \
  || { bad "run from inside an app (rc $rc)"; echo "$out" | tail -20; }
out="$(cd "$TMP" && HOME="$W/home" ALTA_OS_DIR="$TMP/no-copy" ALTA_BREW="$W/bin/brew" PATH="$W/bin:/usr/bin:/bin" bash "$A/engine/install-alta-os.sh" 2>&1 </dev/null)"; rc=$?
[ "$rc" = 1 ] && grep -q 'FAIL.*inside an app.*never runs from there' <<<"$out" && ! grep -qE 'clone' "$W/home/git.calls" 2>/dev/null \
  && ok "run from inside an app without its copy: FAIL, nothing cloned" || { bad "inside an app, no copy (rc $rc)"; echo "$out" | tail -5; }

# --- 8. no Terminal (the game): sudo -A through the askpass helper, the Command Line Tools by softwareupdate, Homebrew's
#        installer non-interactive with SUDO_ASKPASS. The fake sudo runs the helper and checks the password it prints.
G="$TMP/game"; mkdir -p "$G/bin" "$G/home" "$G/py/bin"
cp "$W/bin/"{uname,id,df,sw_vers,sysctl,git} "$G/bin/"; ln -sf "$(command -v python3.13 || command -v python3)" "$G/py/bin/python3.13"
cat > "$G/bin/sudo" <<'EOF'
#!/bin/bash
# fake sudo: -A runs $SUDO_ASKPASS and compares what it prints with the expected password; logs never the password
[ "$*" = "-n true" ] && { echo "sudo -n true" >> "$HOME/keepalive.calls"; exit 0; }   # the keepalive: never asks
[ "$1" = -A ] || { echo "sudo $* (no -A)" >> "$HOME/sudo.calls"; exit 1; }
shift
pw="$("$SUDO_ASKPASS")" || { echo "sudo -A $* askpass-failed" >> "$HOME/sudo.calls"; exit 1; }
[ "$pw" = "$FAKE_SUDO_PASSWORD" ] || { echo "sudo -A $* wrong" >> "$HOME/sudo.calls"; exit 1; }
echo "sudo -A $*" >> "$HOME/sudo.calls"
[ "$1" = -v ] && exit 0
# Only a fake runs, by itself or in the installer's own "bash -c … clt <softwareupdate>"; /usr/bin/touch, rm,
# xcode-select are logged.
case "$1 ${5:-}" in "$FAKE_ROOT"/*|"/bin/bash $FAKE_ROOT"/*) "$@" ;; esac
EOF
cat > "$G/bin/xcode-select" <<'EOF'
#!/bin/bash
echo "xcode-select $*" >> "$HOME/clt.calls"
[ "$1" = -p ] && { [ -f "$HOME/clt.installed" ] && echo /Library/Developer/CommandLineTools && exit 0; exit 2; }
exit 0
EOF
cat > "$G/bin/softwareupdate" <<'EOF'
#!/bin/bash
echo "softwareupdate $*" >> "$HOME/clt.calls"
case "$1" in
  -l) printf 'Software Update Tool\n\n* Label: Command Line Tools for Xcode-16.0\n\tTitle: Command Line Tools for Xcode, Version: 16.0\n* Label: Command Line Tools for Xcode-26.1\n\tTitle: Command Line Tools for Xcode, Version: 26.1\n' ;;
  -i) touch "$HOME/clt.installed" ;;
esac
EOF
cat > "$G/brew-install.sh" <<EOF
#!/bin/bash
# fake Homebrew installer: what the real one checks first (NONINTERACTIVE, sudo -A when SUDO_ASKPASS is set)
echo "installer NONINTERACTIVE=\${NONINTERACTIVE:-} ASKPASS=\${SUDO_ASKPASS:+set}" >> "\$HOME/brew.calls"
# FAKE_WAIT_KEEPALIVE: the install waits (5 s at most) for the keepalive's first refresh, started in the background
# at the preflight; without it a fast run can end before that loop ever ran (seen on a loaded CI runner).
if [ -n "\${FAKE_WAIT_KEEPALIVE:-}" ]; then for i in \$(seq 50); do [ -f "\$HOME/keepalive.calls" ] && break; sleep 0.1; done; fi
sudo -A -v || exit 1
cp "$G/brew.real" "$G/bin/brew"
EOF
cat > "$G/brew.real" <<EOF
#!/bin/bash
echo "brew \$*" >> "\$HOME/brew.calls"
case "\$1" in shellenv) echo 'export HOMEBREW_PREFIX=/opt/homebrew' ;; --prefix) echo "$G/py" ;; list) exit 1 ;; esac
exit 0
EOF
chmod +x "$G/bin/"* "$G/brew-install.sh" "$G/brew.real"
mkfifo "$G/pw.fifo"
# Served until the run ends ($G/stop), not a fixed count: on a loaded machine the slow run asks sudo -A more often,
# and a 21st ask after a 20-line server blocked forever on the pipe (parallel worktrees, 2026-12-05).
# SIGPIPE ignored: the server can open the pipe while the last reader is still on it and write after that reader has
# closed it. Killed by SIGPIPE there (printf is a builtin: the whole server died), the next sudo -A waited forever on
# a pipe nobody served: the macOS CI job hung about one run in two, cancelled at 30 min (2026-12-07). Now that write
# just fails and the loop serves the next reader.
serve() { trap '' PIPE; while [ ! -f "$G/stop" ]; do printf '%s\n' 'c0rrect horse' 2>/dev/null > "$G/pw.fifo"; done; } 2>/dev/null
serve & SERVE=$!
out="$(cd "$TMP" && HOME="$G/home" ALTA_BREW="$G/bin/brew" ALTA_BREW_INSTALLER="$G/brew-install.sh" ALTA_SOFTWAREUPDATE="$G/bin/softwareupdate" \
  SUDO_ASKPASS="$E/scripts/install/alta-askpass" ALTA_ASKPASS_FIFO="$G/pw.fifo" FAKE_SUDO_PASSWORD='c0rrect horse' FAKE_ROOT="$G" \
  PATH="$G/bin:/usr/bin:/bin" bash "$SRC" 2>&1 </dev/null)"; rc=$?
touch "$G/stop"; kill "$SERVE" 2>/dev/null; wait "$SERVE" 2>/dev/null; exec 9<>"$G/pw.fifo"; exec 9>&-
sc="$(cat "$G/home/sudo.calls" 2>/dev/null)"
[ "$rc" = 0 ] && [ "$(head -n 1 <<<"$sc")" = "sudo -A -v" ] && ! grep -qE 'no -A|wrong|failed' <<<"$sc" \
  && grep -q 'asked without a Terminal (sudo -A)' <<<"$out" && ! grep -q 'c0rrect' <<<"$out$sc" \
  && ! grep -rq 'c0rrect' "$G/home" \
  && ok "no Terminal: every sudo is sudo -A through alta-askpass; the password is in no output, log or file" \
  || { bad "askpass run (rc $rc)"; echo "$out" | tail -20; echo "$sc"; }
grep -q 'softwareupdate -i Command Line Tools for Xcode-26.1$' "$G/home/clt.calls" \
  && grep -q '^sudo -A /usr/bin/touch /tmp/.com.apple.dt.CommandLineTools.installondemand.in-progress$' <<<"$sc" \
  && grep -q '^sudo -A /bin/bash -c ' <<<"$sc" && grep -q " clt $G/bin/softwareupdate Command Line Tools for Xcode-26.1 " <<<"$sc" \
  && grep -q '^sudo -A /usr/bin/xcode-select --switch /Library/Developer/CommandLineTools$' <<<"$sc" \
  && ok "Command Line Tools: the newest label by softwareupdate -i under sudo -A, no GUI prompt" \
  || { bad "CLT"; cat "$G/home/clt.calls"; echo "$sc"; }
grep -q '^installer NONINTERACTIVE=1 ASKPASS=set$' "$G/home/brew.calls" && grep -q 'brew install --quiet git' "$G/home/brew.calls" \
  && ok "Homebrew's installer runs NONINTERACTIVE=1 with SUDO_ASKPASS, then the base formulae" || { bad "brew installer"; cat "$G/home/brew.calls"; }
# a wrong password stops at the preflight, nothing installed
rm -f "$G/stop" "$G/home/sudo.calls" "$G/home/clt.installed"; rm -f "$G/bin/brew"
serve & SERVE=$!
out="$(cd "$TMP" && HOME="$G/home" ALTA_BREW="$G/bin/brew" ALTA_BREW_INSTALLER="$G/brew-install.sh" ALTA_SOFTWAREUPDATE="$G/bin/softwareupdate" \
  SUDO_ASKPASS="$E/scripts/install/alta-askpass" ALTA_ASKPASS_FIFO="$G/pw.fifo" FAKE_SUDO_PASSWORD='other' FAKE_ROOT="$G" \
  PATH="$G/bin:/usr/bin:/bin" bash "$SRC" 2>&1 </dev/null)"; rc=$?
touch "$G/stop"; kill "$SERVE" 2>/dev/null; wait "$SERVE" 2>/dev/null; exec 9<>"$G/pw.fifo"; exec 9>&-
[ "$rc" = 1 ] && grep -q 'sudo refused the password' <<<"$out" && [ ! -f "$G/home/clt.installed" ] && [ ! -x "$G/bin/brew" ] \
  && ok "a wrong password stops at the preflight: nothing installed" || { bad "wrong password (rc $rc)"; echo "$out" | tail -5; }
# on a pseudo-terminal (how the Mac app runs it: /usr/bin/script), the timestamp is kept alive like in a Terminal
if [ -x /usr/bin/script ] && [ "$(uname -s)" = Darwin ]; then
  rm -f "$G/stop" "$G/home/sudo.calls" "$G/home/keepalive.calls" "$G/home/clt.installed"; rm -f "$G/bin/brew"
  serve & SERVE=$!
  out="$(cd "$TMP" && HOME="$G/home" ALTA_BREW="$G/bin/brew" ALTA_BREW_INSTALLER="$G/brew-install.sh" ALTA_SOFTWAREUPDATE="$G/bin/softwareupdate" \
    SUDO_ASKPASS="$E/scripts/install/alta-askpass" ALTA_ASKPASS_FIFO="$G/pw.fifo" FAKE_SUDO_PASSWORD='c0rrect horse' FAKE_ROOT="$G" FAKE_WAIT_KEEPALIVE=1 \
    PATH="$G/bin:/usr/bin:/bin" /usr/bin/script -q /dev/null /bin/bash "$SRC" 2>&1 </dev/null)"; rc=$?
  touch "$G/stop"; kill "$SERVE" 2>/dev/null; wait "$SERVE" 2>/dev/null; exec 9<>"$G/pw.fifo"; exec 9>&-
  [ "$rc" = 0 ] && grep -q '^sudo -n true$' "$G/home/keepalive.calls" 2>/dev/null && grep -q 'Alta OS base installed' <<<"$out" \
    && ok "on a pseudo-terminal (the Mac app): the sudo timestamp is kept alive, the install ends" \
    || { bad "pseudo-terminal run (rc $rc)"; echo "$out" | tail -8; }
fi
# the helper refuses anything but a FIFO of this user
printf 'x\n' > "$G/plain"
ALTA_ASKPASS_FIFO="$G/plain" "$E/scripts/install/alta-askpass" >/dev/null 2>&1 && bad "askpass read a plain file" \
  || { env -u ALTA_ASKPASS_FIFO "$E/scripts/install/alta-askpass" >/dev/null 2>&1 && bad "askpass without a pipe" \
       || ok "alta-askpass refuses a plain file and a missing pipe"; }

echo "install-alta-os: $pass passed, $fail failed"
[ "$fail" = 0 ]
