#!/bin/sh
# SUDO_ASKPASS helper of the base install (server/exec/setup-base.mjs). sudo runs it, without a terminal of the
# player's, when it needs the Mac password; it prints the password on its standard output, which is a pipe read by
# sudo only.
#
# The password is typed in macOS's own dialog (osascript, Standard Additions: no Automation permission needed), with
# a hidden field. It goes from that dialog to osascript's standard output, which is sudo's pipe: never through this
# script (no variable holds it), the game, its server, a file, an argument or an environment variable. Cancel:
# osascript exits 1, sudo stops, the install stops and says so. The text is fixed here; the prompt sudo passes as $1
# is not shown (it is sudo's, in English).
#
# The game is told that the dialog is open, never what is typed: an empty file `waiting.<pid>` in the private folder
# WORLD_ASKPASS_DIR (made by the game's server for this install), removed when the dialog closes. The game then says
# so and steps aside, so the dialog is not left behind its window (macOS does not let osascript take the front).
# In the test sandbox (WORLD_SANDBOX=1) the dialog is the fake osascript named by WORLD_FAKE_OSASCRIPT.
osa=/usr/bin/osascript
if [ "${WORLD_SANDBOX:-}" = 1 ]; then osa="${WORLD_FAKE_OSASCRIPT:-/nonexistent}"; fi
mark=""
case "${WORLD_ASKPASS_DIR:-}" in
  /*) if [ -d "$WORLD_ASKPASS_DIR" ] && [ -O "$WORLD_ASKPASS_DIR" ] && [ ! -L "$WORLD_ASKPASS_DIR" ]; then mark="$WORLD_ASKPASS_DIR/waiting.$$"; fi ;;
esac
if [ -n "$mark" ]; then
  trap '/bin/rm -f "$mark"' EXIT
  trap 'exit 1' HUP INT TERM
  : > "$mark" 2>/dev/null || mark=""
fi
"$osa" \
  -e 'set t to "Alta installs the base tools of your Mac (Homebrew, Git, Python, Node).
macOS asks for your Mac login password.

Alta installe les outils de base de ton Mac (Homebrew, Git, Python, Node).
macOS demande le mot de passe de ta session."' \
  -e 'activate' \
  -e 'display dialog t default answer "" with hidden answer with title "Alta" with icon caution buttons {"Cancel", "OK"} default button "OK" cancel button "Cancel"' \
  -e 'return text returned of result'
