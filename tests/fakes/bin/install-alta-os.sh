#!/bin/sh
# A fake engine/install-alta-os.sh for the tests: logs the call and says what the real one would do. Never real sudo,
# never Homebrew, never a clone. The game's Terminal window runs it through the fake `open`.
#
# Without a Terminal (SUDO_ASKPASS set, the page way): like the real one, every sudo is `sudo -A` (the fake sudo runs
# the askpass helper and checks the password it prints), the Command Line Tools come from softwareupdate under sudo -A,
# and the report goes to standard output step by step. A refused password stops at the preflight (exit 1).
node "${0%/*}/../lib/log-call.mjs" install-alta-os.sh "$@"
if [ -z "${SUDO_ASKPASS:-}" ]; then
  echo "fake install-alta-os.sh: preflight, packages, Alta OS: ok"
  exit 0
fi
echo "==> [01] Preflight  (0m00s)"
echo "  Your Mac password is asked without a Terminal (sudo -A)."
sudo -A -v || { echo "  FAIL sudo refused the password."; exit 1; }
echo "==> [02] Packages  (0m01s)"
echo "  Installing Apple's Command Line Tools (softwareupdate, no window; a few minutes)."
sudo -A /usr/sbin/softwareupdate -i "Command Line Tools for Xcode-26.1" || { echo "  FAIL Command Line Tools install failed."; exit 1; }
echo "  ok Command Line Tools: Command Line Tools for Xcode-26.1"
echo "==> Installing Homebrew (NONINTERACTIVE=${NONINTERACTIVE:-})"
sudo -A /usr/sbin/chown -R me /opt/homebrew || { echo "  FAIL Homebrew install failed (see log)."; exit 1; }
echo "  ok git (installed)"
echo "==> [03] Alta OS  (0m02s)"
echo "  ok the steps answer (alta-step list)"
echo "Alta OS base installed. Nothing else was changed: the rest is one step at a time (engine/STEPS.md)."
exit 0
