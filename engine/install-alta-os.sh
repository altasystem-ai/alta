#!/bin/bash
# install-alta-os.sh: the base of Alta OS on a fresh Mac (Apple silicon) or a Linux machine with systemd. Nothing more.
#
# Usage (as the admin user, NOT with sudo):
#   bash engine/install-alta-os.sh                 from a checkout of Alta OS: uses that checkout as it is
#   curl -fsSL <raw URL of this file> | bash        anywhere else: clones Alta OS into ~/alta_system/alta-os
#
# It installs only what the steps need to run, then stops:
#   0. Preflight: macOS on Apple silicon (admin user) or Linux with systemd; 20 GB free; the password once (sudo);
#      on a machine with no previous install, the clean-start note (~/.local/state/alta/fresh-start.json).
#   1. Packages: Homebrew (macOS; it brings the Command Line Tools) with git, python@3.13 and node; on Linux git,
#      python3, unzip and nodejs from Homebrew if present, else apt or dnf. The PATH block in ~/.zprofile (~/.profile).
#   2. Alta OS: this checkout, or a clone of https://github.com/$ALTA_REPO (pinned when ALTA_OS_SHA is set).
# Then it prints the next command. Everything else (machine settings, apps, OpenClaw, the model, memory, agents, map,
# modules) is a separate step the owner, or the game, runs one at a time: `alta-step <part> plan|apply|check`
# (engine/STEPS.md). This script runs no step, opens no window, signs in nowhere, creates nothing hosted.
#
# Re-runnable: every action checks first. Log: ~/Library/Logs/alta-os-install-<timestamp>.log (Linux:
# ~/.local/state/alta/logs/). Exit 0 = the base is there; 1 = stopped (the FAIL line says why); 2 = usage.
#
# Environment:
#   ALTA_OS_DIR=<dir>    where the clone goes (default ~/alta_system/alta-os; ignored when run from a checkout)
#   ALTA_OS_SHA=<sha>    full 40-hex commit to pin the clone to (detached, verified clean). Unset: the default branch
#   ALTA_REPO=<owner/name> (default altasystem-ai/alta)    ALTA_MIN_FREE_GB=20
#   ALTA_ALLOW_ROOT=1    container images only (a Linux Dockerfile whose build runs as root): no sudo then
#   SKIP_NODE=1          do not install node (a machine that only runs the engine)
#   SUDO_ASKPASS=<helper> no Terminal (the game): every sudo is sudo -A, the helper engine/scripts/install/alta-askpass
#                        reads the password from a pipe its caller serves (never a file, argv or the environment)
#   (tests only: ALTA_BREW, ALTA_BREW_INSTALLER, ALTA_SOFTWAREUPDATE replace brew, its installer and softwareupdate)
# A future Linux Dockerfile reuses it as is: COPY the repo, then `RUN ALTA_ALLOW_ROOT=1 bash engine/install-alta-os.sh`.

# Piped install (curl ... | bash): bash reads this script from stdin as it runs; a command that reads stdin would
# swallow the rest. The whole body is one { ... } group: parsed completely before anything runs.
{
set -u
set -o pipefail

for a in "$@"; do
  case "$a" in
    -h|--help) sed -n '2,28p' "${BASH_SOURCE[0]:-/dev/null}" 2>/dev/null; exit 0 ;;
    *) echo "install-alta-os.sh: unknown argument $a (it takes none; see the header for the environment)" >&2; exit 2 ;;
  esac
done

# ---------- Helpers ----------
TS="$(date +%Y%m%d-%H%M%S)"
OS="$(uname -s)"
if [ "$OS" = Linux ]; then LOG_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/alta/logs"; else LOG_DIR="$HOME/Library/Logs"; fi
LOG="$LOG_DIR/alta-os-install-$TS.log"
mkdir -p "$LOG_DIR"
exec > >(tee -a "$LOG") 2>&1

c_blue=$'\033[1;34m'; c_green=$'\033[1;32m'; c_yellow=$'\033[1;33m'; c_red=$'\033[1;31m'; c_off=$'\033[0m'
STEP_N=0; T0=$SECONDS
elapsed() { local s=$((SECONDS - T0)); printf '%dm%02ds' $((s / 60)) $((s % 60)); }
step() { STEP_N=$((STEP_N + 1)); printf '\n%s==> [%02d] %s%s  (%s)\n' "$c_blue" "$STEP_N" "$*" "$c_off" "$(elapsed)"; }
ok()   { printf '%s  ok%s %s\n' "$c_green" "$c_off" "$*"; }
warn() { printf '%s  !!%s %s\n' "$c_yellow" "$c_off" "$*"; WARNINGS="${WARNINGS}\n  - $*"; }
die()  { printf '%s  FAIL%s %s\n' "$c_red" "$c_off" "$*"
         printf '  Fix the cause, then run the same command again: finished steps are checked and skipped.\n  Log: %s\n' "$LOG"
         exit 1; }
WARNINGS=""
is_wsl() { grep -qiE 'microsoft|wsl' /proc/version 2>/dev/null; }
AS_ROOT=0; [ "$(id -u)" -eq 0 ] && AS_ROOT=1
SUDO="sudo -n"; [ "$AS_ROOT" = 1 ] && SUDO=""

# ---------- Alta OS pin ----------
# ALTA_OS_SHA: an immutable commit, never a branch or tag. Unset: the default branch (no Alta OS release is pinned yet).
ENGINE_SHA="${ALTA_OS_SHA:-}"
ALTA_REPO="${ALTA_REPO:-altasystem-ai/alta}"
ENGINE_URL="https://github.com/$ALTA_REPO.git"
pilot_validate() {
  [ -z "$ENGINE_SHA" ] || [[ "$ENGINE_SHA" =~ ^[0-9a-f]{40}$ ]] || die "ALTA_OS_SHA must be a full 40-character lowercase commit SHA."
}
engine_pin_git_env() {
  # Do not let a caller's hook/worktree environment redirect Git outside the verified checkout.
  unset GIT_DIR GIT_WORK_TREE GIT_COMMON_DIR GIT_INDEX_FILE GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES
  export GIT_NO_REPLACE_OBJECTS=1
}
engine_pin_ours() {
  # A real checkout of its own (no symlink, not inside another repository) whose origin is Alta OS.
  local repo="$1" origin top
  [ -e "$repo/.git" ] && [ ! -L "$repo" ] || return 1
  top="$(git -C "$repo" rev-parse --show-toplevel 2>/dev/null)" || return 1
  [ "$top" = "$(cd "$repo" && pwd -P)" ] || return 1
  origin="$(git -C "$repo" config --local --get remote.origin.url)" || return 1
  case "$origin" in "$ENGINE_URL"|${ENGINE_URL%.git}) ;; *) return 1 ;; esac
  git -C "$repo" rev-parse --quiet --verify HEAD >/dev/null
}
engine_pin_verify() (
  engine_pin_git_env
  local repo="$1" status
  engine_pin_ours "$repo" || return 1
  [ "$(git -C "$repo" rev-parse --verify HEAD)" = "$ENGINE_SHA" ] || return 1
  status="$(git -C "$repo" status --porcelain=v1 --untracked-files=all)" || return 1
  [ -z "$status" ]
)
engine_pin_online() {
  # repo, then a Git command that talks to origin: anonymous first; a gh sign-in with access while the repo is private.
  local repo="$1"; shift
  GIT_TERMINAL_PROMPT=0 git -C "$repo" -c credential.helper= "$@" </dev/null 2>/dev/null ||
    { command -v gh >/dev/null 2>&1 && gh auth status --hostname github.com >/dev/null 2>&1 &&
      GIT_TERMINAL_PROMPT=0 git -C "$repo" -c credential.helper= -c 'credential.https://github.com.helper=!gh auth git-credential' \
        "$@" </dev/null; }
}
engine_pin_fetch() { local repo="$1"; shift; engine_pin_online "$repo" fetch --quiet --no-tags "$@"; }
ENGINE_FETCH_FAIL="Cannot download Alta OS ($ENGINE_URL). Check your network. While the repository is private: sign in with 'gh auth login' (an account with access), then run the same command again."
engine_pin_local_changes() {
  # Untracked files count (engine_pin_verify rejects them); ignored files do not. First path and how many more.
  local status first n
  status="$(git -C "$1" status --porcelain=v1 --untracked-files=all)" || { echo "(git status failed)"; return; }
  [ -n "$status" ] || return 0
  first="$(printf '%s\n' "$status" | head -n 1)"; n="$(printf '%s\n' "$status" | wc -l | tr -d ' ')"
  printf '%s' "${first:3}"; [ "$n" -le 1 ] || printf ' (and %d more)' $((n - 1))
}
engine_pin_head_published() {
  # HEAD is safe to leave only if origin has it: an ancestor of the new pin, else on a branch of origin.
  local repo="$1" tip tips
  git -C "$repo" merge-base --is-ancestor HEAD "$ENGINE_SHA" 2>/dev/null && return 0
  tips="$(engine_pin_online "$repo" ls-remote --heads origin | cut -f1)" || die "$ENGINE_FETCH_FAIL"
  [ -n "$tips" ] || return 1
  # shellcheck disable=SC2086 # one SHA per word
  engine_pin_fetch "$repo" origin $tips || die "$ENGINE_FETCH_FAIL"
  for tip in $tips; do
    git -C "$repo" merge-base --is-ancestor HEAD "$tip" 2>/dev/null && return 0
  done
  return 1
}
engine_pin_upgrade() {
  # An earlier install left Alta OS at another commit: move it to this one (detached at the pin). Every refusal
  # happens before the checkout, so a refused run changes nothing.
  local repo="$1" changes old
  engine_pin_ours "$repo" || die "Existing Alta OS checkout must be clean, from Alta OS ($ENGINE_URL) and at $ENGINE_SHA. Use a fresh machine or resolve that checkout yourself."
  changes="$(engine_pin_local_changes "$repo")"
  [ -z "$changes" ] || die "Existing Alta OS checkout at $repo has local changes: $changes. Nothing was changed. Commit or stash them (git -C $repo stash -u), or move $repo aside, then run the same command again."
  old="$(git -C "$repo" rev-parse --verify HEAD)"
  engine_pin_fetch "$repo" origin "$ENGINE_SHA" || die "$ENGINE_FETCH_FAIL"
  engine_pin_head_published "$repo" || die "Existing Alta OS checkout at $repo is at $old, which is not on Alta OS ($ENGINE_URL): local commits would be lost. Nothing was changed. Push them or put them on a branch elsewhere, or move $repo aside, then run the same command again."
  git -C "$repo" checkout --quiet --detach "$ENGINE_SHA" || die "Cannot move Alta OS at $repo from $old to $ENGINE_SHA."
  ok "Alta OS moved from ${old:0:7} to ${ENGINE_SHA:0:7}"
}
engine_pin_install() (
  engine_pin_git_env
  # Install into a fresh destination, reuse an exact clean checkout, or move a clean Alta OS checkout to the new pin.
  if [ -e "$ENGINE_DIR" ] || [ -L "$ENGINE_DIR" ]; then
    engine_pin_verify "$ENGINE_DIR" || engine_pin_upgrade "$ENGINE_DIR"
    engine_pin_verify "$ENGINE_DIR" || die "Pinned Alta OS at $ENGINE_DIR did not match after the move."
  else
    local parent="${ENGINE_DIR%/*}" staged
    mkdir -p "$parent" || die "Cannot create install parent $parent."
    staged="$(mktemp -d "$parent/.alta-os-pinned.XXXXXXXX")" || die "Cannot stage pinned Alta OS in $parent."
    trap 'if [ -n "$staged" ]; then rm -rf "$staged"; fi' EXIT
    git -C "$staged" init --quiet &&
      git -C "$staged" remote add origin "$ENGINE_URL" &&
      engine_pin_fetch "$staged" --depth=1 origin "$ENGINE_SHA" &&
      git -C "$staged" checkout --quiet --detach "$ENGINE_SHA" &&
      engine_pin_verify "$staged" || die "$ENGINE_FETCH_FAIL"
    [ ! -e "$ENGINE_DIR" ] && [ ! -L "$ENGINE_DIR" ] && mv -n "$staged" "$ENGINE_DIR" ||
      die "Cannot install pinned Alta OS at $ENGINE_DIR (already present or inaccessible)."
    engine_pin_verify "$ENGINE_DIR" || die "Pinned Alta OS at $ENGINE_DIR did not match after installation."
    staged=""
  fi
  ok "Alta OS verified at $ENGINE_SHA"
)
pilot_validate

# Idempotent block in ~/.zprofile (Linux: ~/.profile) between markers
if [ "$OS" = Linux ]; then ZPROFILE="$HOME/.profile"; else ZPROFILE="$HOME/.zprofile"; fi
HB="${ALTA_BREW:-/opt/homebrew/bin/brew}"   # ALTA_BREW: tests only (a fake brew)
BREW_BIN=""; [ "$OS" = Darwin ] && BREW_BIN="$HB"   # Linux: set by linux_packages if Homebrew is there
write_zprofile_block() {
  local begin="# >>> alta-system >>>" end="# <<< alta-system <<<"
  touch "$ZPROFILE"
  if grep -qF "$begin" "$ZPROFILE"; then
    # drop the old block, keep everything else (awk: BSD and GNU sed -i differ)
    awk -v b="$begin" -v e="$end" 'index($0,b)==1{d=1} !d{print} index($0,e)==1{d=0}' "$ZPROFILE" > "$ZPROFILE.alta-tmp" \
      && cat "$ZPROFILE.alta-tmp" > "$ZPROFILE"; rm -f "$ZPROFILE.alta-tmp"
  fi
  { echo "# >>> alta-system >>>"
    [ -n "$BREW_BIN" ] && [ -x "$BREW_BIN" ] && printf 'eval "$(%s shellenv)"\n' "$BREW_BIN"
    cat <<'EOF'
export PATH="$HOME/.local/bin:$HOME/.bun/bin:$PATH"
export HOMEBREW_NO_ANALYTICS=1
export HF_HUB_DISABLE_XET=1
# <<< alta-system <<<
EOF
  } >> "$ZPROFILE"
}
export HF_HUB_DISABLE_XET=1   # known issue D1 (engine/docs/known-issues.md): Hugging Face's xet backend stalls

# ---------- 0. Preflight ----------
step "Preflight"
case "$OS" in
  Darwin|Linux) ;;
  MINGW*|MSYS*|CYGWIN*) die "Windows is not supported by Alta OS yet (no step is tested there). Use a Mac, or Linux." ;;
  *) die "macOS or Linux only (got $OS)." ;;
esac
if [ "$AS_ROOT" = 1 ]; then
  [ "${ALTA_ALLOW_ROOT:-0}" = 1 ] && [ "$OS" = Linux ] \
    || die "Run as your admin user, not with sudo. The script asks for the password once. (ALTA_ALLOW_ROOT=1: Linux container images only.)"
fi
if [ "$OS" = Darwin ]; then
  [ "$(uname -m)" = "arm64" ]  || die "Apple Silicon expected (got $(uname -m))."
  id -Gn | tr ' ' '\n' | grep -qx admin || die "User $(whoami) is not an administrator."
  ok "macOS $(sw_vers -productVersion), $(sysctl -n machdep.cpu.brand_string), user $(whoami)"
else
  # The services run as systemd --user units. A container image build has no systemd: ALTA_ALLOW_ROOT=1 skips this.
  if [ "${ALTA_ALLOW_ROOT:-0}" != 1 ]; then
    command -v systemctl >/dev/null 2>&1 && [ -d /run/systemd/system ] \
      || { is_wsl && die "systemd is not running in this WSL distribution: add [boot] systemd=true to /etc/wsl.conf, run wsl --shutdown in PowerShell, then rerun this command."; \
           die "systemd is not running: Alta OS runs its services as systemd --user units."; }
  fi
  ok "$( (. /etc/os-release 2>/dev/null && printf '%s' "${PRETTY_NAME:-Linux}") || echo Linux) $(uname -m), user $(whoami)"
fi
ok "Log: $LOG"
MIN_FREE_GB="${ALTA_MIN_FREE_GB:-20}"
FREE_GB=$(df -k "$HOME" 2>/dev/null | awk 'NR==2{print int($4/1048576)}')
if [ -n "$FREE_GB" ] && [ "$FREE_GB" -lt "$MIN_FREE_GB" ]; then
  die "Only ${FREE_GB} GB free on the disk, ${MIN_FREE_GB} GB needed. Free some space, then run this command again."
fi
ok "Disk: ${FREE_GB:-?} GB free"
# Keep the sudo timestamp valid until the script ends: refresh it every 50 s without ever asking (-n), stop when this
# script is gone. The loop reads and writes nothing of ours (safe under curl | bash; never holds the log pipe open).
# sudo keys its timestamp by terminal; with no terminal, by the parent process: then neither this loop nor Homebrew's
# installer could use the script's timestamp, so the loop is only started when there is a terminal.
sudo_keepalive() {
  ( while kill -0 "$$" 2>/dev/null; do sudo -n true; sleep 50; done ) </dev/null >/dev/null 2>&1 &
  SUDO_KEEPALIVE=$!
  trap '[ -z "${SUDO_KEEPALIVE:-}" ] || kill "$SUDO_KEEPALIVE" 2>/dev/null || true' EXIT
  # Homebrew's first sudo resets the timestamp unless told sudo was checked (system_command.rb sudo_available?).
  export HOMEBREW_SUDO_CHECKED=1
}
if [ "$AS_ROOT" = 0 ] && [ -n "${SUDO_ASKPASS:-}" ]; then
  # Started without a Terminal (the game): sudo -A asks the SUDO_ASKPASS helper every time it needs the password.
  # Two helpers: the Mac app's (server/exec/askpass.sh, macOS's own password dialog) or, with no screen,
  # engine/scripts/install/alta-askpass, which reads it from a pipe the caller serves (never a file, an argument or
  # the environment). Homebrew's installer (NONINTERACTIVE with SUDO_ASKPASS) uses sudo -A too, and apt or dnf.
  # The Mac app runs this script on a pseudo-terminal of its own (/usr/bin/script, no window): every sudo of the
  # install, Homebrew's included, then shares one timestamp, kept alive, and the password is asked once. With no
  # terminal at all, each process's first sudo goes through the helper again.
  [ -x "$SUDO_ASKPASS" ] || die "SUDO_ASKPASS is not an executable helper."
  echo "  Your Mac password is asked without a Terminal (sudo -A)."
  sudo -A -v || die "sudo refused the password."
  SUDO="sudo -A"
  export SUDO_ASKPASS
  if (exec </dev/tty) 2>/dev/null; then sudo_keepalive; fi
elif [ "$AS_ROOT" = 0 ]; then
  if [ "$OS" = Linux ]; then echo "  Your password is needed once (system packages)."
  else echo "  Your Mac password is needed once (Homebrew)."; fi
  sudo -v || die "sudo refused."
  sudo_keepalive
fi

# The clean-start note (engine/STEPS.md §7): on a machine with no previous install, written before anything is
# installed, so this install is never taken later for an old one (the check `fresh` reads it). A machine that has one
# is left unmarked: the game then offers to set it aside first (alta-fresh-start). Files only, nothing run; the same
# signs as `alta-fresh-start check`.
mark_clean_start() {
  local st="$HOME/.local/state/alta" n rh="${ALTA_RUNTIME_HOME:-}"
  # The runtime's home (alta-runtime §2.3), as alta-fresh-start reads it: ALTA_RUNTIME_HOME when the server gives it,
  # else OpenClaw's default, a profile's own (~/.openclaw-<profile>) with ALTA_RUNTIME_PROFILE. The engine that reads
  # the manifest is not here yet, so its default is written once, here (allowed in engine/tests/test_runtime_home_guard.py).
  if [ -z "$rh" ]; then
    case "${ALTA_RUNTIME_PROFILE:-}" in
      "") ;;
      [a-z]*) printf '%s' "$ALTA_RUNTIME_PROFILE" | grep -qE '^[a-z][a-z0-9-]{0,31}$' \
                || { warn "clean start: not noted (ALTA_RUNTIME_PROFILE: a lowercase name)"; return 0; } ;;
      *) warn "clean start: not noted (ALTA_RUNTIME_PROFILE: a lowercase name)"; return 0 ;;
    esac
    rh="$HOME/.openclaw${ALTA_RUNTIME_PROFILE:+-$ALTA_RUNTIME_PROFILE}"
  fi
  if [ -f "$st/fresh-start.json" ]; then ok "clean start: already noted"; return 0; fi
  for n in "$HOME"/Library/LaunchAgents/*.plist; do
    [ -e "$n" ] || continue
    if printf '%s\n' "${n##*/}" | grep -qE '^(ai\.altasystem\.[A-Za-z0-9._-]+|ai\.openclaw\.[A-Za-z0-9._-]+|com\.gbrain\.autopilot)\.plist$'; then
      ok "clean start: a previous install is here (it can be set aside first)"; return 0
    fi
  done
  for n in "$rh"/* "$rh"/.[!.]*; do
    [ -e "$n" ] || continue
    case "${n##*/}" in bin|.DS_Store) ;; *) ok "clean start: a previous install is here (it can be set aside first)"; return 0 ;; esac
  done
  # a system.toml that sets nothing but the game server's own keys (`target`, `server_dir`) is no install
  if { [ -f "$HOME/.config/alta/system.toml" ] && grep -qvE '^[[:space:]]*(#.*)?$|^[[:space:]]*(target|server_dir)[[:space:]]*=' "$HOME/.config/alta/system.toml"; } \
     || ls "$st"/steps/*.json >/dev/null 2>&1; then
    ok "clean start: a previous install is here (it can be set aside first)"; return 0
  fi
  mkdir -p "$st" && printf '{"schema": "alta.fresh-start/1", "status": "done", "at": "%s", "clean": true, "by": "base"}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$st/fresh-start.json.tmp" && mv "$st/fresh-start.json.tmp" "$st/fresh-start.json" \
    && ok "clean start: noted (no previous install)" || warn "clean start: the note could not be written in $st"
}
mark_clean_start

# ---------- 1. Packages ----------
# Linux: from Homebrew when it is already installed, else apt or dnf. lib/alta_platform.py picks the same manager later.
linux_packages() {
  local lb="${ALTA_BREW:-/home/linuxbrew/.linuxbrew/bin/brew}" mgr="" f pkg   # ALTA_BREW: tests only, as on macOS
  [ -x "$lb" ] || lb="$HOME/.linuxbrew/bin/brew"
  if [ -x "$lb" ]; then BREW_BIN="$lb"; eval "$("$lb" shellenv)"; mgr=brew
  elif command -v apt-get >/dev/null 2>&1; then mgr=apt
  elif command -v dnf >/dev/null 2>&1; then mgr=dnf
  else die "No package manager found (apt, dnf or Homebrew): install git and python3, then run this command again."; fi
  ok "packages from $mgr"
  for f in git python3 unzip node; do   # unzip: the Bun installer needs it; node: the game
    [ "$f" = node ] && [ "${SKIP_NODE:-0}" = 1 ] && continue
    if command -v "$f" >/dev/null 2>&1; then ok "$f"; continue; fi
    pkg="$f"
    case "$mgr:$f" in brew:python3) pkg=python@3.13 ;; apt:node|dnf:node) pkg=nodejs ;; esac
    case "$mgr" in
      brew) "$lb" install --quiet "$pkg" ;;
      apt) { [ -n "${APT_UPDATED:-}" ] || { $SUDO apt-get update -q >/dev/null; APT_UPDATED=1; }; } \
             && $SUDO env DEBIAN_FRONTEND=noninteractive apt-get install -y -q "$pkg" ;;
      dnf) $SUDO dnf install -y -q "$pkg" ;;
    esac && ok "$f (installed)" || warn "$f install failed ($mgr)"
  done
  write_zprofile_block
  ok "PATH block written to $ZPROFILE"
}
# macOS: Apple's Command Line Tools without the GUI prompt of `xcode-select --install`, the way Homebrew's own
# NONINTERACTIVE path does it: the on-demand placeholder makes softwareupdate list the tools, then the newest label is
# installed (sudo: -A from the game, else the Terminal's timestamp). ALTA_SOFTWAREUPDATE, ALTA_SOFTWAREUPDATE_CACHE:
# tests only.
# softwareupdate says nothing while it downloads (about 500 MB): the folders it fills are measured against the size it
# announced, in the same sudo, so nothing outlives it. They are its cache, which only root reads, then /Library/Updates,
# where each package moves once it is whole. $1 softwareupdate, $2 the label, $3 the size in KiB (0: unknown, nothing
# said), $4 the folders (patterns: only root can expand them). Never above 95, never back.
CLT_INSTALL='
  last=0
  "$1" -i "$2" </dev/null & job=$!
  while kill -0 "$job" 2>/dev/null; do
    sleep "${5:-5}"
    [ "$3" -gt 0 ] || continue
    now=$(du -skc $4 2>/dev/null | tail -n 1 | cut -f1); pct=$(( ${now:-0} * 100 / $3 ))
    [ "$pct" -le 95 ] || pct=95
    if [ "$pct" -gt "$last" ]; then last=$pct; echo "  downloading the Command Line Tools: $pct%"; fi
  done
  wait "$job"'
install_clt() {
  local swu="${ALTA_SOFTWAREUPDATE:-/usr/sbin/softwareupdate}" ph=/tmp/.com.apple.dt.CommandLineTools.installondemand.in-progress label list size cache
  local s="sudo -n"; [ -n "${SUDO_ASKPASS:-}" ] && s="sudo -A"
  echo "  Installing Apple's Command Line Tools (softwareupdate, no window; a few minutes)."
  $s /usr/bin/touch "$ph" || die "Cannot prepare the Command Line Tools install (sudo)."
  list="$("$swu" -l 2>/dev/null)" || true
  label="$(printf '%s\n' "$list" | grep -B 1 -E 'Command Line Tools' | awk -F'*' '/^ *\*/ {print $2}' \
            | sed -e 's/^ *Label: //' -e 's/^ *//' | sort -V | tail -n 1)"
  if [ -z "$label" ]; then
    $s /bin/rm -f "$ph"
    die "softwareupdate lists no Command Line Tools. Run xcode-select --install once, then run this command again."
  fi
  size="$(printf '%s\n' "$list" | grep -F -A 1 "$label" | sed -n 's/.*Size: *\([0-9]*\)KiB.*/\1/p' | head -n 1)"
  cache="${ALTA_SOFTWAREUPDATE_CACHE:-/private/var/folders/zz/*/C/com.apple.SoftwareUpdate /Library/Updates}"
  $s /bin/bash -c "$CLT_INSTALL" clt "$swu" "$label" "${size:-0}" "$cache" "${ALTA_PULL_POLL:-5}" || { $s /bin/rm -f "$ph"; die "Command Line Tools install failed ($label)."; }
  $s /usr/bin/xcode-select --switch /Library/Developer/CommandLineTools || warn "xcode-select --switch failed"
  $s /bin/rm -f "$ph"
  ok "Command Line Tools: $label"
}
step "Packages"
if [ "$OS" = Linux ]; then
  linux_packages
else
  xcode-select -p >/dev/null 2>&1 || install_clt
  if [ -x "$HB" ]; then
    ok "Homebrew already installed"
  elif [ -n "${ALTA_BREW_INSTALLER:-}" ]; then   # tests only: a fake of Homebrew's installer
    NONINTERACTIVE=1 /bin/bash "$ALTA_BREW_INSTALLER" </dev/null || die "Homebrew install failed (see log)."
  else
    NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" </dev/null \
      || die "Homebrew install failed (see log)."
  fi
  eval "$("$HB" shellenv)"
  export HOMEBREW_NO_ANALYTICS=1 HOMEBREW_NO_ENV_HINTS=1
  xcode-select -p >/dev/null 2>&1 && ok "Command Line Tools: $(xcode-select -p)" || warn "Command Line Tools missing: run xcode-select --install"
  write_zprofile_block
  ok "PATH block written to ~/.zprofile"
  # The base only: git (Alta OS), python@3.13 (the engine), node (the game). Every other package is a step's (H3).
  BASE_FORMULAE="git python@3.13"; [ "${SKIP_NODE:-0}" = 1 ] || BASE_FORMULAE="$BASE_FORMULAE node"
  for f in $BASE_FORMULAE; do
    if "$HB" list --formula "$f" >/dev/null 2>&1; then ok "$f"; else
      "$HB" install --quiet "$f" </dev/null && ok "$f (installed)" || warn "brew install $f failed"
    fi
  done
fi

# ---------- 2. Alta OS ----------
step "Alta OS"
# Run from a checkout (engine/ next to modules/ and agents/): that checkout is Alta OS, nothing is cloned.
SELF_DIR=""
case "${BASH_SOURCE[0]:-}" in */install-alta-os.sh) SELF_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." 2>/dev/null && pwd -P)" ;; esac
COPY_DIR="${ALTA_OS_DIR:-$HOME/alta_system/alta-os}"
case "$SELF_DIR" in
  */*.app/Contents/*)
    # Inside a Mac app (signed, read only, replaced by its updates): never run from there. The app copies Alta OS to
    # ~/alta_system/alta-os (ALTA_OS_DIR) when it starts, and every engine command runs from that copy.
    [ -d "$COPY_DIR/engine/lib" ] && [ -d "$COPY_DIR/modules" ] && [ -d "$COPY_DIR/agents" ] \
      || die "This Alta OS is inside an app ($SELF_DIR) and never runs from there; its copy $COPY_DIR is missing: open the app once, then run this again."
    SELF_DIR="$(cd "$COPY_DIR" && pwd -P)" ;;
esac
if [ -n "$SELF_DIR" ] && [ -d "$SELF_DIR/engine/lib" ] && [ -d "$SELF_DIR/modules" ] && [ -d "$SELF_DIR/agents" ]; then
  ENGINE_DIR="$SELF_DIR"
  ok "this checkout: $ENGINE_DIR"
else
  ENGINE_DIR="${ALTA_OS_DIR:-$HOME/alta_system/alta-os}"
  if [ -n "$ENGINE_SHA" ]; then
    engine_pin_install || exit 1
  elif [ -d "$ENGINE_DIR/.git" ]; then
    GIT_TERMINAL_PROMPT=0 git -C "$ENGINE_DIR" pull --ff-only --quiet </dev/null && ok "updated: $ENGINE_DIR" \
      || warn "update failed (local changes?): $ENGINE_DIR"
  else
    mkdir -p "$(dirname "$ENGINE_DIR")"
    GIT_TERMINAL_PROMPT=0 git clone --quiet "$ENGINE_URL" "$ENGINE_DIR" </dev/null && ok "cloned to $ENGINE_DIR (unpinned: ALTA_OS_SHA pins it)" \
      || die "$ENGINE_FETCH_FAIL"
  fi
fi
STEP_CMD="$ENGINE_DIR/engine/scripts/install/alta-step"
[ -f "$STEP_CMD" ] || die "This Alta OS checkout has no engine/scripts/install/alta-step ($ENGINE_DIR): too old for this installer."
if [ "$OS" = Linux ]; then
  PY="$(command -v python3.13 || command -v python3 || true)"
  [ -n "$PY" ] && "$PY" -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>/dev/null \
    || die "Python 3.11 or later is missing (python3): install it, then run this command again."
else
  PY="$("$HB" --prefix python@3.13 2>/dev/null)/bin/python3.13"
  [ -x "$PY" ] || die "Python 3.13 is missing (brew install python@3.13 failed): run this command again."
fi
"$PY" "$STEP_CMD" list --json </dev/null >/dev/null || die "alta-step list failed: the engine does not run with $PY."
ok "the steps answer (alta-step list)"

echo
echo "Alta OS base installed. Nothing else was changed: the rest is one step at a time (engine/STEPS.md)."
[ -z "$WARNINGS" ] || printf 'Warnings:%b\n' "$WARNINGS"
echo "Next:"
echo "  $PY $STEP_CMD list"
echo "  $PY $STEP_CMD machine plan"
exit 0
}
