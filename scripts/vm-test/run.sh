#!/bin/zsh
# The whole clean-install test in one command: the Claude test token checked, a new VM from the blank image, the DMG as
# a download, the app installed and opened, its setup played by drive-setup.mjs until the agent answers a question, then
# the app used by play-app.mjs, one line per step. See README.md next to this file.
#
#   zsh scripts/vm-test/run.sh <dmg> [--play setup|world] [--runtime openclaw|hermes] [--mind claude|local] [--vm NAME] [--until agent|settle|wake] [--keep]
#
# --until agent: stops at the agent's first answer, the app is not played.
# --play world: Alta World's prologue (drive.mjs) instead of Alta OS; its --until is settle (the default) or wake.
# The VM stays when the run stops on a failure (to look into it: tart run <vm>); after a run played to the end it is
# deleted unless --keep.
set -euo pipefail
here=${0:A:h}; root=${here:h:h}
DMG=${1:?usage: run.sh <dmg> [--play setup|world] [--runtime openclaw|hermes] [--mind claude|local] [--vm NAME] [--until agent|settle|wake] [--keep]}; shift
PLAY=setup RUNTIME=openclaw MIND=claude VM=alta-vmtest-$(date +%m%d-%H%M) UNTIL="" KEEP=0
while (( $# )); do case $1 in --play) PLAY=$2; shift 2;; --runtime) RUNTIME=$2; shift 2;; --mind) MIND=$2; shift 2;; --vm) VM=$2; shift 2;; --until) UNTIL=$2; shift 2;; --keep) KEEP=1; shift;; *) echo "unknown option $1"; exit 2;; esac; done
OUT=$HOME/.alta-vm-test/runs/$VM  # outside test-results: Playwright empties it at each run
mkdir -p "$OUT"
zsh "$here/room.sh" 16384
# Before anything long: a run never finds out at the sign-in that Claude refuses the token.
if [[ $MIND == claude ]]; then echo "== Claude test token"; zsh "$here/claude-test-token.sh"; fi
echo "== $VM: prepare (blank image, auto-login, the DMG as a download)"
zsh "$here/prepare-vm.sh" "$VM" "$DMG" --sudo-free --memory 16384  # the memory kept on the machine needs it, whatever the AI
echo "== $VM: install the app$([[ $MIND == claude ]] && echo ', Claude test token')"
zsh "$here/install-app.sh" "$VM" $([[ $MIND == claude ]] && echo --claude)
[[ $PLAY == world ]] || node "$here/accounts.mjs" --vm "$VM" --only remarkable || true  # not connected: its steps say so
echo "== $VM: play (log and screenshots in $OUT)"
set +e
if [[ $PLAY == world ]]; then node "$here/drive.mjs" --vm "$VM" --mind "$MIND" --until "${UNTIL:-settle}" --out "$OUT"
else node "$here/drive-setup.mjs" --vm "$VM" --runtime "$RUNTIME" --mind "$MIND" --out "$OUT"; fi
rc=$?
if [[ $PLAY == setup && $UNTIL != agent ]] && (( rc == 0 )); then node "$here/play-app.mjs" --vm "$VM" --out "$OUT"; rc=$?; fi
set -e
if (( rc == 0 )) && (( ! KEEP )); then tart stop "$VM" >/dev/null 2>&1 || true; tart delete "$VM"; echo "== passed, $VM deleted"
else echo "== $([[ $rc == 0 ]] && echo passed || echo stopped): $VM kept (tart run $VM to look), log in $OUT"; fi
exit $rc
