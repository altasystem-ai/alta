#!/bin/zsh
# In a VM made by prepare-vm.sh, for the unattended run: installs the app from the DMG in Downloads as a person does
# (mount, copy to Applications, eject) and opens it. Gatekeeper's first-launch question is the one step a person
# answers that this run cannot: the quarantine is lifted after spctl accepted the app.
#
#   zsh scripts/vm-test/install-app.sh <vm> [--claude]
#
# --claude: the VM's Claude Code is signed in with the owner's test token (claude-test-token.sh, in this Mac's
# keychain) before the app opens, so the run can go the Claude way. The token goes over SSH's stdin into Claude Code's
# own credentials file in the VM (~/.claude/.credentials.json, mode 600, `claudeAiOauth` as `claude auth login`
# writes it), never in an argument on this Mac, never in a file of the repository or of the run folder. An
# environment variable is not enough: OpenClaw clears CLAUDE_CODE_OAUTH_TOKEN before it runs `claude auth status`,
# then reads Claude Code's stored credentials (keychain "Claude Code-credentials", else that file), so
# "Connect OpenClaw to the chosen AI" stopped on "Claude CLI is not authenticated on this host". ~/.claude.json gets
# hasCompletedOnboarding, as Claude Code's first run writes it. The one thing this leaves out is the browser sign-in at
# claude.ai itself: a person's step.
set -euo pipefail
VM=$1; CLAUDE=${2:-}; SSH=${VM_SSH:-$HOME/.alta-vm-test/ssh}
if [[ $CLAUDE == --claude ]]; then
  security find-generic-password -s alta-test-claude-token -a alta-vm-test -w 2>/dev/null | "$SSH" "$VM" '
    read -r t; [ -n "$t" ] || { echo "no test token: run scripts/vm-test/claude-test-token.sh on the Mac first" >&2; exit 1; }
    umask 077; mkdir -p ~/.claude
    # No python3 on a blank macOS (it comes with the command line tools): the shell writes the file. printf is a builtin,
    # so the token is never in an argument of a program.
    printf "{\"claudeAiOauth\": {\"accessToken\": \"%s\", \"expiresAt\": %s000, \"scopes\": [\"user:inference\"], \"subscriptionType\": \"max\"}}" "$t" "$(($(date +%s) + 330 * 86400))" > ~/.claude/.credentials.json
    chmod 600 ~/.claude/.credentials.json
    [ -f ~/.claude.json ] || echo "{\"hasCompletedOnboarding\": true}" > ~/.claude.json
    echo "Claude test token stored as the Claude Code credentials in the VM"'
fi
"$SSH" "$VM" 'set -e; cd ~/Downloads; d=$(ls -t *.dmg | head -1); hdiutil attach -nobrowse -quiet "$d" -mountpoint /tmp/aw; ditto "/tmp/aw/Alta OS.app" "/Applications/Alta OS.app"; hdiutil detach -quiet /tmp/aw; spctl -a "/Applications/Alta OS.app"; xattr -dr com.apple.quarantine "/Applications/Alta OS.app"; open "/Applications/Alta OS.app"; for i in $(seq 1 60); do [ -f ~/.local/share/alta/server.json ] && break; sleep 2; done; test -f ~/.local/share/alta/server.json && echo "app open"'
