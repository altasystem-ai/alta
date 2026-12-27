#!/bin/zsh
# In a VM made by prepare-vm.sh, for the unattended run: installs the app from the DMG in Downloads as a person does
# (mount, copy to Applications, eject) and opens it. Gatekeeper's first-launch question is the one step a person
# answers that this run cannot: the quarantine is lifted after spctl accepted the app.
#
#   zsh scripts/vm-test/install-app.sh <vm> [--claude]
#
# --claude: the VM's Claude Code is signed in with the test token (claude-test-token.sh --vm) before the app opens, so
# the run goes the Claude way.
set -euo pipefail
VM=$1; CLAUDE=${2:-}; SSH=${VM_SSH:-$HOME/.alta-vm-test/ssh}
if [[ $CLAUDE == --claude ]]; then zsh "${0:A:h}/claude-test-token.sh" --vm "$VM"; fi
"$SSH" "$VM" 'set -e; cd ~/Downloads; d=$(ls -t *.dmg | head -1); hdiutil attach -nobrowse -quiet "$d" -mountpoint /tmp/aw; ditto "/tmp/aw/Alta OS.app" "/Applications/Alta OS.app"; hdiutil detach -quiet /tmp/aw; spctl -a "/Applications/Alta OS.app"; xattr -dr com.apple.quarantine "/Applications/Alta OS.app"; open "/Applications/Alta OS.app"; for i in $(seq 1 60); do [ -f ~/.local/share/alta/server.json ] && break; sleep 2; done; test -f ~/.local/share/alta/server.json && echo "app open"'
