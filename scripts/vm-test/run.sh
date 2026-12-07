#!/bin/zsh
# The whole clean-install test in one command: a new VM from the blank image, the DMG as a download, the app
# installed and opened, then played by drive.mjs until the Daemon is named and its home is built (or the first
# failure, with its screenshot). See README.md next to this file.
#
#   zsh scripts/vm-test/run.sh <dmg> [--mind claude|local] [--vm NAME] [--until settle|wake] [--keep]
#
# The VM stays when the run stops on a failure (to look into it: tart run <vm>); after a run played to the end it is
# deleted unless --keep.
set -euo pipefail
here=${0:A:h}; root=${here:h:h}
DMG=${1:?usage: run.sh <dmg> [--mind claude|local] [--vm NAME] [--until settle|wake] [--keep]}; shift
MIND=claude VM=alta-vmtest-$(date +%m%d-%H%M) UNTIL=settle KEEP=0
while (( $# )); do case $1 in --mind) MIND=$2; shift 2;; --vm) VM=$2; shift 2;; --until) UNTIL=$2; shift 2;; --keep) KEEP=1; shift;; *) echo "unknown option $1"; exit 2;; esac; done
OUT=$HOME/.alta-vm-test/runs/$VM  # outside test-results: Playwright empties it at each run
mkdir -p "$OUT"
echo "== $VM: prepare (blank image, auto-login, the DMG as a download)"
zsh "$here/prepare-vm.sh" "$VM" "$DMG" --sudo-free
echo "== $VM: install the app$([[ $MIND == claude ]] && echo ', Claude test token')"
zsh "$here/install-app.sh" "$VM" $([[ $MIND == claude ]] && echo --claude)
echo "== $VM: play (log and screenshots in $OUT)"
set +e
node "$here/drive.mjs" --vm "$VM" --mind "$MIND" --until "$UNTIL" --out "$OUT"
rc=$?
set -e
if (( rc == 0 )) && (( ! KEEP )); then tart stop "$VM" >/dev/null 2>&1 || true; tart delete "$VM"; echo "== passed, $VM deleted"
else echo "== $([[ $rc == 0 ]] && echo passed || echo stopped): $VM kept (tart run $VM to look), log $OUT/drive.log"; fi
exit $rc
