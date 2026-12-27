#!/bin/zsh
# A blank macOS VM for the clean-install test (Tart, on the owner's Mac): cloned from a blank image, logged in at boot,
# the app installed from a DMG exactly as a person does (mounted, copied to Applications, quarantined as a download:
# Gatekeeper checks it), then opened. Nothing else is installed: no Homebrew, no Node, no npm. Never touches the Mac's
# own setup. Usage: zsh scripts/vm-test/prepare-vm.sh <new vm> <dmg> [--from alta-blank27] [--memory 8192] [--sudo-free]
#   --memory: the VM's memory in MB; a model on the machine needs 16384 (below, the setup does not offer it).
#   --sudo-free: sudo asks no password in this VM (for the unattended run only: macOS's password dialog cannot be typed
#   into from here). `!authenticate` too: `sudo -A -v` (the installer's first sudo) still asks with NOPASSWD alone,
#   since macOS's own `%admin ALL=(ALL) ALL` line has no NOPASSWD (verifypw). A VM for a person never gets it.
set -euo pipefail
VM=$1 DMG=$2; shift 2
FROM=alta-blank27 MEMORY=8192 SUDOFREE=0
while (( $# )); do case $1 in --from) FROM=$2; shift 2;; --memory) MEMORY=$2; shift 2;; --sudo-free) SUDOFREE=1; shift;; *) echo "unknown option $1"; exit 2;; esac; done
SSH=$HOME/.alta-vm-test/ssh
here=${0:A:h}
tart clone "$FROM" "$VM"
tart set "$VM" --display 1440x900 --memory "$MEMORY" --cpu 4
(nohup tart run "$VM" >/dev/null 2>&1 &)
for i in {1..60}; do "$SSH" "$VM" true 2>/dev/null && break; sleep 3; done
# Logged in at boot (the account admin/admin of the blank images): the app needs a screen session.
python3 -I "$here/kcpassword.py" admin | "$SSH" "$VM" 'cat > /tmp/kcpassword'
"$SSH" "$VM" "echo admin | sudo -S sh -c 'install -m 600 -o root -g wheel /tmp/kcpassword /etc/kcpassword && rm /tmp/kcpassword && defaults write /Library/Preferences/com.apple.loginwindow autoLoginUser admin'"
if (( SUDOFREE )); then "$SSH" "$VM" "echo admin | sudo -S sh -c 'printf \"Defaults:admin !authenticate\\nadmin ALL=(ALL) NOPASSWD: ALL\\n\" > /etc/sudoers.d/zz-vm-test && chmod 440 /etc/sudoers.d/zz-vm-test'"; fi
"$SSH" "$VM" "sudo -S shutdown -r now <<< admin" 2>/dev/null || true
sleep 20
for i in {1..60}; do [[ -n "$("$SSH" "$VM" who 2>/dev/null)" ]] && break; sleep 3; done
# The DMG, as a download: quarantined, so Gatekeeper checks the app at its first launch.
"$SSH" "$VM" 'cat > ~/Downloads/'"${DMG:t}" < "$DMG"
"$SSH" "$VM" "cd ~/Downloads && xattr -w com.apple.quarantine \"0081;\$(printf %x \$(date +%s));Safari;\" '${DMG:t}' && spctl -a -t open --context context:primary-signature '${DMG:t}'"
echo "$VM is ready: ~/Downloads/${DMG:t}"
