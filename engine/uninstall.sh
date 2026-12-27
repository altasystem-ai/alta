#!/bin/bash
# uninstall.sh (Alta OS): removes what the Alta OS steps set up on this Mac (engine/STEPS.md).
#
#   curl -fsSL https://world.altasystem.ai/uninstall | bash          (or: bash uninstall.sh)
#   options:  --dry-run (show, change nothing)   --yes (no questions: services only, your data stays)
#             --all (also move your data, OpenClaw and the local models to the Trash, after one confirmation)
#
# Always removed: the Alta background services (LaunchAgents ai.altasystem.*), the OpenClaw Gateway service,
# ~/.config/alta and the PATH block in ~/.zprofile.
# Asked one by one (default: keep): your Alta folder (~/alta_system: memory, agents, your repos), Alta's own database
# server (~/.local/share/alta/postgres; a Postgres of yours is never touched), OpenClaw's state
# (its home: ~/.openclaw, or the folder ALTA_RUNTIME_HOME names), the OpenClaw app, the local models (Ollama). Nothing is deleted outright: folders go to the Trash.
# Never touched: Homebrew and its tools, Claude Code, Codex, Tailscale, 1Password, your Keychain. Listed at the end.
{
set -uo pipefail
DRY=0; YES=0; ALL=0
for a in "$@"; do case "$a" in
  --dry-run) DRY=1 ;; --yes) YES=1 ;; --all) ALL=1 ;;
  -h|--help) sed -n '2,13p' "$0" 2>/dev/null | sed 's/^# \{0,1\}//'; exit 0 ;;
  *) echo "unknown option: $a (try --help)" >&2; exit 2 ;; esac; done
[ "$(uname -s)" = Darwin ] || { echo "macOS only." >&2; exit 1; }

# Where the runtime lives (alta-runtime §2.3): the engine's helper when this script sits in an engine checkout; run
# alone (curl | bash), ALTA_RUNTIME_HOME, else OpenClaw's default home. A profile needs one of the first two.
RT_LIB="$(cd "$(dirname "$0")" 2>/dev/null && pwd)/lib/alta_runtime.py"
if [ -z "${ALTA_RUNTIME_HOME:-}" ] && [ -f "$RT_LIB" ]; then
  _rt=$(/usr/bin/python3 -I "$RT_LIB" shell) || exit 2; eval "$_rt"
elif [ -n "${ALTA_RUNTIME_HOME:-}" ]; then RUNTIME_HOME="$ALTA_RUNTIME_HOME"
elif [ -n "${ALTA_RUNTIME_PROFILE:-}" ]; then
  echo "ALTA_RUNTIME_PROFILE needs the engine's copy (bash ~/alta_system/alta-os/engine/uninstall.sh) or ALTA_RUNTIME_HOME." >&2; exit 2
else RUNTIME_HOME="$HOME/.openclaw"; fi
case "$RUNTIME_HOME" in "$HOME"/*) RT_SHOW="~${RUNTIME_HOME#"$HOME"}" ;; *) RT_SHOW="$RUNTIME_HOME" ;; esac
[ "$(id -u)" != 0 ] || { echo "Run it as yourself, not with sudo." >&2; exit 1; }

c_g=$'\033[32m'; c_y=$'\033[33m'; c_off=$'\033[0m'; [ -t 1 ] && [ -z "${NO_COLOR:-}" ] || { c_g=""; c_y=""; c_off=""; }
ok()   { printf '  %s[ok]%s %s\n' "$c_g" "$c_off" "$*"; }
note() { printf '  %s!!%s %s\n' "$c_y" "$c_off" "$*"; }
run()  { if [ "$DRY" = 1 ]; then printf '  would run: %s\n' "$*"; else "$@"; fi; }
TTY=0; { : </dev/tty; } 2>/dev/null && TTY=1
ask() {   # ask "question" -> 0 for yes. Default no. --yes answers no (keeps data); --all answers yes.
  [ "$ALL" = 1 ] && return 0
  [ "$YES" = 0 ] && [ "$TTY" = 1 ] || return 1
  local a; printf '  %s [y/N] ' "$1" >/dev/tty; IFS= read -r a </dev/tty || return 1
  case "$a" in y|Y|yes|YES) return 0 ;; esac; return 1
}
to_trash() {   # to_trash PATH: recoverable from the Trash
  local p="$1"; [ -e "$p" ] || return 0
  if [ "$DRY" = 1 ]; then printf '  would move to the Trash: %s\n' "$p"; return 0; fi
  if [ -x /usr/bin/trash ]; then /usr/bin/trash "$p" && ok "moved to the Trash: $p" && return 0; fi
  local dest="$HOME/.Trash/$(basename "$p")-$(date +%Y%m%d-%H%M%S)"
  mv "$p" "$dest" && ok "moved to the Trash: $p"
}

echo "Alta OS: uninstall"; [ "$DRY" = 0 ] || echo "  (dry run: nothing changes)"
if [ "$ALL" = 1 ] && [ "$DRY" = 0 ]; then
  [ "$TTY" = 1 ] || { echo "--all needs a terminal to confirm." >&2; exit 1; }
  printf '  --all moves ~/alta_system (your memory and repos), %s, the OpenClaw app and the local models to the Trash.\n  Type yes to continue: ' "$RT_SHOW" >/dev/tty
  IFS= read -r a </dev/tty; [ "$a" = yes ] || { echo "  cancelled"; exit 1; }
fi

# 1. Background services
echo "== Background services"
UID_N="$(id -u)"; n=0
for plist in "$HOME"/Library/LaunchAgents/ai.altasystem.*.plist "$HOME"/Library/LaunchAgents/com.gbrain.autopilot.plist; do
  [ -f "$plist" ] || continue
  label="$(basename "$plist" .plist)"
  run launchctl bootout "gui/$UID_N/$label" 2>/dev/null || true
  if [ "$DRY" = 1 ]; then printf '  would remove: %s\n' "$plist"; else rm -f "$plist"; fi
  n=$((n + 1))
done
if [ "$DRY" = 1 ]; then echo "  $n Alta service(s) to stop and remove"; else ok "$n Alta service(s) stopped and removed"; fi
if command -v openclaw >/dev/null 2>&1; then
  if [ "$DRY" = 1 ]; then echo "  would run: openclaw gateway uninstall"
  elif openclaw gateway uninstall >/dev/null 2>&1; then ok "OpenClaw Gateway service removed"
  else note "OpenClaw Gateway service: nothing to remove"; fi
fi

# 2. Settings, and the Alta app (only Alta's own build: it carries alta-onboarding.marker)
echo "== Settings"
to_trash "$HOME/.config/alta"
for app in /Applications/Alta.app "$HOME/Applications/Alta.app"; do
  [ -f "$app/Contents/Resources/alta-onboarding.marker" ] || continue
  [ "$DRY" = 1 ] || /usr/bin/pkill -f "$app/Contents/MacOS/" 2>/dev/null || true
  to_trash "$app"
done
if grep -qF "# >>> alta-system >>>" "$HOME/.zprofile" 2>/dev/null; then
  # The end mark is looked for after the start one: without it, all that follows would go with the block.
  if ! /usr/bin/awk '/# >>> alta-system >>>/{b=1} b && /# <<< alta-system <<</{b=0} END{exit b}' "$HOME/.zprofile"; then
    echo "  ~/.zprofile: the alta-system block has no end mark; left as it is, to remove by hand"
  elif [ "$DRY" = 1 ]; then echo "  would remove the alta-system block from ~/.zprofile"
  else cp "$HOME/.zprofile" "$HOME/.zprofile.before-alta-uninstall"
    /usr/bin/sed -i '' '/# >>> alta-system >>>/,/# <<< alta-system <<</d' "$HOME/.zprofile"
    ok "PATH block removed from ~/.zprofile (copy: ~/.zprofile.before-alta-uninstall)"; fi
fi

# 3. Your data: asked one by one
echo "== Your data (kept unless you say yes)"
if [ -d "$HOME/alta_system" ]; then
  if ask "Move ~/alta_system (your memory, agents and repos) to the Trash?"; then to_trash "$HOME/alta_system"
  else ok "kept ~/alta_system"; fi
fi
if [ -d "$HOME/.local/share/alta/postgres" ]; then
  # Alta's own Postgres (its service ai.altasystem.postgres is stopped above); a Postgres of yours is never touched
  if ask "Move Alta's own database server (~/.local/share/alta/postgres: the memory's database) to the Trash?"; then to_trash "$HOME/.local/share/alta/postgres"
  else ok "kept ~/.local/share/alta/postgres"; fi
fi
if [ -d "$RUNTIME_HOME" ]; then
  if ask "Move OpenClaw's state ($RT_SHOW: chats, workspaces, sign-ins) to the Trash?"; then to_trash "$RUNTIME_HOME"
  else ok "kept $RT_SHOW"; fi
fi
if [ -d /Applications/OpenClaw.app ]; then
  if ask "Move the OpenClaw app to the Trash?"; then to_trash /Applications/OpenClaw.app; else ok "kept OpenClaw.app"; fi
fi
if [ -d "$HOME/.ollama/models" ]; then
  if ask "Move the local models (~/.ollama/models, $(du -sh "$HOME/.ollama/models" 2>/dev/null | cut -f1)) to the Trash?"; then
    command -v brew >/dev/null 2>&1 && run brew services stop ollama >/dev/null 2>&1
    to_trash "$HOME/.ollama/models"
  else ok "kept the local models"; fi
fi

cat <<'EOF'

Done. Not touched (shared with other apps; remove them yourself if you want):
  Homebrew tools:  brew list            (e.g. brew uninstall ollama gbrain restic)
  OpenClaw CLI:    npm uninstall -g openclaw   (after `openclaw uninstall --all` if you kept its state)
  Claude Code, Codex, Tailscale, 1Password: their own uninstallers.
  Keychain items Alta saved (Telegram bot, API keys): Keychain Access, search "alta" or "openclaw".
Folders you moved are in the Trash until you empty it.
EOF
exit 0
}
