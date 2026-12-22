#!/bin/zsh
# The whole clean-install test in one command: the Claude test token checked, a new VM from the blank image, the DMG as
# a download, the app installed and opened, then its setup played by drive-setup.mjs until the agent answers a question
# (or the first failure, with its screenshot). See README.md next to this file.
#
#   zsh scripts/vm-test/run.sh <dmg> [--play setup|world] [--mind claude|local] [--vm NAME] [--until settle|wake] [--keep]
#
# --play world: Alta World's prologue (drive.mjs) instead of Alta OS's setup; --until is for it only.
# The VM stays when the run stops on a failure (to look into it: tart run <vm>); after a run played to the end it is
# deleted unless --keep.
set -euo pipefail
here=${0:A:h}; root=${here:h:h}
DMG=${1:?usage: run.sh <dmg> [--play setup|world] [--mind claude|local] [--vm NAME] [--until settle|wake] [--keep]}; shift
PLAY=setup MIND=claude VM=alta-vmtest-$(date +%m%d-%H%M) UNTIL=settle KEEP=0
while (( $# )); do case $1 in --play) PLAY=$2; shift 2;; --mind) MIND=$2; shift 2;; --vm) VM=$2; shift 2;; --until) UNTIL=$2; shift 2;; --keep) KEEP=1; shift;; *) echo "unknown option $1"; exit 2;; esac; done
OUT=$HOME/.alta-vm-test/runs/$VM  # outside test-results: Playwright empties it at each run
mkdir -p "$OUT"
# Before anything long: a run never finds out at the sign-in that Claude refuses the token.
if [[ $MIND == claude ]]; then echo "== Claude test token"; zsh "$here/claude-test-token.sh"; fi
echo "== $VM: prepare (blank image, auto-login, the DMG as a download)"
zsh "$here/prepare-vm.sh" "$VM" "$DMG" --sudo-free $([[ $MIND == local ]] && echo --memory 16384)
echo "== $VM: install the app$([[ $MIND == claude ]] && echo ', Claude test token')"
zsh "$here/install-app.sh" "$VM" $([[ $MIND == claude ]] && echo --claude)
echo "== $VM: play (log and screenshots in $OUT)"
set +e
if [[ $PLAY == world ]]; then node "$here/drive.mjs" --vm "$VM" --mind "$MIND" --until "$UNTIL" --out "$OUT"
else node "$here/drive-setup.mjs" --vm "$VM" --mind "$MIND" --out "$OUT"; fi
rc=$?
set -e
if (( rc == 0 )) && (( ! KEEP )); then tart stop "$VM" >/dev/null 2>&1 || true; tart delete "$VM"; echo "== passed, $VM deleted"
else echo "== $([[ $rc == 0 ]] && echo passed || echo stopped): $VM kept (tart run $VM to look), log in $OUT"; fi
exit $rc
