#!/bin/zsh
# An OpenClaw update that breaks, in a VM where Alta OS is installed and its agent answers (run.sh … --keep): the next
# version is installed with npm as an update does, and its Gateway stops as soon as it starts (broken-openclaw.mjs).
# From there nothing is touched: Alta OS has to see it, restart, go back to the version before by itself, and the agent
# has to answer again. Every change is logged with its time, in ~/.alta-vm-test/runs/<vm>/broken-update.log.
#
#   zsh scripts/vm-test/broken-update.sh <vm>
#
# Exit 0: played to the end. 1: a step failed, the last line says which. Only for a test VM: OpenClaw is broken there.
set -uo pipefail
VM=${1:?usage: broken-update.sh <vm>}; here=${0:A:h}; SSH=${VM_SSH:-$HOME/.alta-vm-test/ssh}
OUT=$HOME/.alta-vm-test/runs/$VM; mkdir -p "$OUT"; LOG=$OUT/broken-update.log; T0=$SECONDS
say() { print -r -- "$(date +%H:%M:%S) +$((SECONDS - T0))s $*" | tee -a "$LOG"; }
finish() { say "RESULT: $2"; exit $1; }
# Where the setup puts OpenClaw and its Node, whatever the shell of the VM.
vm() { "$SSH" "$VM" "/bin/zsh -lc 'export PATH=\"\$HOME/.openclaw/bin:\$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:\$PATH\" NO_COLOR=1; $1'"; }
version() { vm 'openclaw --version' 2>/dev/null | grep -oE '[0-9]{4}\.[0-9]+\.[0-9]+' | head -1; }
up() { vm 'openclaw gateway status --require-rpc >/dev/null 2>&1'; }
POINTS='$HOME/.local/state/alta/runtime/openclaw/points.json'
kept() { vm "cat $POINTS" 2>/dev/null | grep -oE '"version":"[^"]+"' | cut -d'"' -f4 | tr '\n' ' '; }
# The journal of the repairs, without its long lines.
repairs() { vm 'tail -n 60 $HOME/.local/share/lifecycle/guardian/actions.jsonl' 2>/dev/null | grep '"verb":"repair"' | grep openclaw; }
ask() {
  local out; out=$(print -r -- 'How much is 17 times 3? Answer with the number only.' | vm 'openclaw agent --agent main --timeout 300 --message-file - --json' 2>&1)
  [[ $out == *'"text"'*51* ]] && return 0
  say "answer: ${out[-600,-1]}"; return 1
}

GOOD=$(version); [[ -n $GOOD ]] || finish 1 "no openclaw command in $VM"
up || finish 1 "the Gateway of OpenClaw $GOOD does not answer before the test"
ask || finish 1 "the agent does not answer before the test"
say "OpenClaw $GOOD, the agent answers"
for i in {1..45}; do [[ " $(kept)" == *" $GOOD "* ]] && break; (( i == 45 )) && finish 1 "no copy of $GOOD was made in 15 minutes"; sleep 20; done
say "Alta OS keeps a copy of $GOOD"
SEEN=$(repairs)

"$SSH" "$VM" 'cat > /tmp/broken-openclaw.mjs' < "$here/broken-openclaw.mjs"
BROKEN=$(vm "rm -rf /tmp/broken-openclaw; node /tmp/broken-openclaw.mjs $GOOD /tmp/broken-openclaw" | tail -1)
[[ $BROKEN == '{'* ]] || finish 1 "the broken version was not made"
BAD=$(print -r -- "$BROKEN" | cut -d'"' -f4); TGZ=$(print -r -- "$BROKEN" | cut -d'"' -f8)
vm "p=\$(realpath \$(command -v openclaw)); p=\${p%%/lib/node_modules/openclaw/*}; echo prefix \$p; npm install --global --prefix \$p $TGZ --allow-scripts=openclaw --no-audit --no-fund; openclaw gateway restart" 2>&1 | tail -15 | tee -a "$LOG"
[[ $(version) == "$BAD" ]] || finish 1 "the broken version $BAD is not the one installed"
sleep 15; up && finish 1 "the Gateway of $BAD still answers: nothing is broken"
say "OpenClaw is now $BAD, its Gateway does not answer. Nothing is touched from here."

LAST=; for (( ; ; )); do
  NOW="version=$(version) gateway=$(up && echo up || echo down) repairs=$(repairs | wc -l | tr -d ' ')"
  if [[ $NOW != "$LAST" ]]; then say "$NOW"; repairs | tail -1 | cut -c1-500 | tee -a "$LOG"; LAST=$NOW; fi
  [[ $NOW == "version=$GOOD gateway=up"* ]] && break
  (( SECONDS - T0 > 5400 )) && finish 1 "OpenClaw is not back after 90 minutes"
  sleep 20
done
ask || finish 1 "OpenClaw is back to $GOOD, but the agent does not answer"
say "repairs of this outage:"; repairs | tail -n +$(( $(print -r -- "$SEEN" | grep -c .) + 1 )) | cut -c1-500 | tee -a "$LOG"
finish 0 "broken by $BAD, back to $GOOD by itself, the agent answers"
