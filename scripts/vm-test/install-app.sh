#!/bin/zsh
# In a VM made by prepare-vm.sh, for the unattended run: installs the app from the DMG in Downloads as a person does
# (mount, copy to Applications, eject) and opens it. Gatekeeper's first-launch question is the one step a person
# answers that this run cannot: the quarantine is lifted after spctl accepted the app.
#
#   zsh scripts/vm-test/install-app.sh <vm> [--claude]
#
# --claude: the VM's Claude Code is signed in with the owner's test token (claude-test-token.sh, in this Mac's
# keychain) before the app opens, so the run can go the Claude way. The token goes over SSH's stdin into the VM's
# login session (launchctl setenv CLAUDE_CODE_OAUTH_TOKEN), never in an argument on this Mac, never in a file in the
# repository. ~/.claude.json gets hasCompletedOnboarding, as Claude Code's first run writes it. The one thing this
# leaves out is the browser sign-in at claude.ai itself: a person's step.
set -euo pipefail
VM=$1; CLAUDE=${2:-}; SSH=${VM_SSH:-$HOME/.alta-vm-test/ssh}
if [[ $CLAUDE == --claude ]]; then
  security find-generic-password -s alta-test-claude-token -a alta-vm-test -w 2>/dev/null | "$SSH" "$VM" '
    read -r t; [ -n "$t" ] || { echo "no test token: run scripts/vm-test/claude-test-token.sh on the Mac first" >&2; exit 1; }
    # Into the login (gui) session, where the app opened by `open` gets its environment: a plain `launchctl setenv`
    # from SSH lands in the SSH session only, and the app'"'"'s server never sees the token (`claude auth status`: loggedIn
    # false, the sign-in step waits for a browser). asuser needs root: the VM is prepared with --sudo-free.
    sudo -n launchctl asuser "$(id -u)" sudo -u "$(id -un)" launchctl setenv CLAUDE_CODE_OAUTH_TOKEN "$t" \
      || launchctl setenv CLAUDE_CODE_OAUTH_TOKEN "$t"
    [ -f ~/.claude.json ] || echo "{\"hasCompletedOnboarding\": true}" > ~/.claude.json
    echo "Claude test token set in the VM session"'
fi
"$SSH" "$VM" 'set -e; cd ~/Downloads; d=$(ls -t *.dmg | head -1); hdiutil attach -nobrowse -quiet "$d" -mountpoint /tmp/aw; ditto "/tmp/aw/Alta OS.app" "/Applications/Alta OS.app"; hdiutil detach -quiet /tmp/aw; spctl -a "/Applications/Alta OS.app"; xattr -dr com.apple.quarantine "/Applications/Alta OS.app"; open "/Applications/Alta OS.app"; for i in $(seq 1 60); do [ -f ~/.local/share/alta/server.json ] && break; sleep 2; done; test -f ~/.local/share/alta/server.json && echo "app open"'
