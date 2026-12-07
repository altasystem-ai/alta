#!/bin/zsh
# In a VM made by prepare-vm.sh, for the unattended run: installs the app from the DMG in Downloads as a person does
# (mount, copy to Applications, eject) and opens it. Gatekeeper's first-launch question is the one step a person
# answers that this run cannot: the quarantine is lifted after spctl accepted the app.
set -euo pipefail
VM=$1; SSH=$HOME/.alta-vm-test/ssh
"$SSH" "$VM" 'set -e; cd ~/Downloads; d=$(ls Alta-World-*.dmg | tail -1); hdiutil attach -nobrowse -quiet "$d" -mountpoint /tmp/aw; ditto "/tmp/aw/Alta World.app" "/Applications/Alta World.app"; hdiutil detach -quiet /tmp/aw; spctl -a "/Applications/Alta World.app"; xattr -dr com.apple.quarantine "/Applications/Alta World.app"; open -a "Alta World"; for i in $(seq 1 60); do [ -f ~/.local/share/alta/server.json ] && break; sleep 2; done; test -f ~/.local/share/alta/server.json && echo "app open"'
