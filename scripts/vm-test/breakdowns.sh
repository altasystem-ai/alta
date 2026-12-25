#!/bin/zsh
# Seven breakdowns Alta OS has to repair alone (RFC 0074, RFC 0076), in a VM where it is installed and its agent answers
# (run.sh … --keep). Each is caused, then nothing is touched: the guard, which runs every five minutes, has to see it
# twice, repair it, and find the proof good again. Every change is logged with its time, in
# ~/.alta-vm-test/runs/<vm>/breakdowns.log.
#
#   zsh scripts/vm-test/breakdowns.sh <vm> [settings memory dropped postgres disk download network]
#
# Exit 0: every one was played to the end. 1: at least one was not; its line says why. Only for a test VM: the script
# breaks what Alta OS runs, and lowers nothing back by hand but the disk's limit.
set -uo pipefail
VM=${1:?usage: breakdowns.sh <vm> [breakdown…]}; shift
ALL=(settings memory dropped postgres disk download network); (( $# )) && ALL=("$@")
SSH=${VM_SSH:-$HOME/.alta-vm-test/ssh}
OUT=$HOME/.alta-vm-test/runs/$VM; mkdir -p "$OUT"; LOG=$OUT/breakdowns.log; T0=$SECONDS
say() { print -r -- "$(date +%H:%M:%S) +$((SECONDS - T0))s $*" | tee -a "$LOG"; }
# A script for the VM, on its standard input: no quoting through two shells.
vm() { { print -r -- 'export PATH="$HOME/.openclaw/bin:$HOME/.local/bin:$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" NO_COLOR=1; G=gui/$(id -u); CFG=$HOME/.openclaw/openclaw.json; MODEL=qwen3-embedding:0.6b'; print -r -- "$1"; } | "$SSH" "$VM" /bin/zsh -l -s; }
JOURNAL='$HOME/.local/share/lifecycle/guardian/actions.jsonl'
lines() { vm "wc -l < $JOURNAL 2>/dev/null || echo 0" | tail -1 | tr -d ' '; }
# The repairs written in the journal after line $1.
since() { vm "tail -n +$(($1 + 1)) $JOURNAL 2>/dev/null | grep '\"verb\":\"repair\"'"; }
ask() {
  local out; out=$(vm "print -r -- 'How much is 17 times 3? Answer with the number only.' | openclaw agent --agent main --timeout 300 --message-file - --json" 2>&1)
  [[ $out == *'"text"'*51* ]]
}

# For each breakdown: how it is caused, that it is really down, the repair expected, and what proves it is over.
typeset -A CAUSE DOWN REPAIR PROOF
CAUSE[settings]='[ -s $CFG.last-good ] || { echo "no openclaw.json.last-good"; exit 1; }
head -c 200 $CFG > /tmp/cut.json && cat /tmp/cut.json > $CFG && launchctl kickstart -k $G/ai.openclaw.gateway'
DOWN[settings]='! openclaw gateway status --require-rpc'
REPAIR[settings]=settings-openclaw
PROOF[settings]='openclaw config validate --json | grep -Eq "\"valid\": *true" && openclaw gateway status --require-rpc && ls $HOME/.local/state/alta/runtime/openclaw/aside/*/openclaw.json'

# Stopped but still there: launchd sees a process and does nothing.
CAUSE[memory]='p=$(lsof -nP -tiTCP:3131 -sTCP:LISTEN | head -1); [ -n "$p" ] && kill -STOP $p'
DOWN[memory]='! curl -s -m 5 -o /dev/null http://127.0.0.1:3131/'
REPAIR[memory]=restart-memory
PROOF[memory]='curl -s -m 5 -o /dev/null http://127.0.0.1:3131/'

CAUSE[dropped]='launchctl bootout $G/ai.altasystem.ollama; sleep 3; ! launchctl print $G/ai.altasystem.ollama >/dev/null 2>&1'
DOWN[dropped]='! ollama list'
REPAIR[dropped]=restart-ollama
PROOF[dropped]='launchctl print $G/ai.altasystem.ollama && ollama list'

CAUSE[postgres]='launchctl bootout $G/ai.altasystem.postgres; sleep 5; ! launchctl print $G/ai.altasystem.postgres >/dev/null 2>&1'
DOWN[postgres]='! alta-database check own'
REPAIR[postgres]=need-postgres-own-restart
PROOF[postgres]='alta-database check own'

# 3 GB in a cache that programs make again, untouched since yesterday, and a limit 1 GB above what is then free: the
# cleanup brings the disk back over it. The disk of the VM is not filled: its image would grow on the Mac by as much.
CHART='import json,os,sys
r=json.load(open(os.path.expanduser("~/.local/state/alta/charts/alta-os/release.json")))
f=next(os.path.join(d,"chart.json") for d in (r.get("kept"),r.get("folder")) if d and os.path.exists(os.path.join(d,"chart.json")))
c=json.load(open(f)); s=os.statvfs(os.path.expanduser("~")); free=s.f_bavail*s.f_frsize/1e9
k=next(a for a in c["proofs"]["alive"] if a["id"]=="disk-free")["check"]
k["minFreeGb"]=5 if sys.argv[1]=="back" else round(free+1,1)
json.dump(c,open(f,"w"),indent=2,ensure_ascii=False); print("limit",k["minFreeGb"],"free",round(free,1))'
CAUSE[disk]="d=\$HOME/Library/Caches/pip; mkdir -p \$d/alta-test && dd if=/dev/urandom of=\$d/alta-test/blob bs=1048576 count=3000 2>/dev/null || exit 1
find \$d -exec touch -h -t \$(date -v-1d +%Y%m%d%H%M) {} + ; sync; sleep 5
python3.13 -I - down <<'X'
$CHART
X"
DOWN[disk]='[ -e $HOME/Library/Caches/pip/alta-test/blob ]'
REPAIR[disk]=clean-disk
PROOF[disk]='[ ! -e $HOME/Library/Caches/pip/alta-test/blob ]'

# The model gone, the guard downloads it: its round and the download are killed in the middle, as a machine that stops.
CAUSE[download]='ollama rm $MODEL || exit 1
for i in {1..900}; do pgrep -f "ollama pull" >/dev/null && break; sleep 1; done
pgrep -f "ollama pull" >/dev/null || { echo "no download was started in 15 minutes"; exit 1; }
sleep 2; pkill -9 -f "server.mjs --guard-once"; pkill -9 -f "ollama pull"
grep -l "\"state\":\"running\"" $HOME/.local/state/alta/jobs/*.json'
DOWN[download]='! ollama list | grep -q "$MODEL"'
REPAIR[download]=need-ollama-pull
PROOF[download]='ollama list | grep -q "$MODEL"'

# 20 minutes without Internet: everything that leaves the VM is dropped but its own network, which holds this SSH. The VM
# puts it back by itself, whatever happens here. What was healthy before has to be again within four rounds of its
# return, with nothing touched; a channel connected here (WhatsApp gives up after about 15 minutes) has to run again.
OUTAGE=1200
OFF='cat > /tmp/no-internet.conf <<X
block drop out quick proto { tcp udp } to any port 53
pass quick on lo0 all no state
pass quick inet from any to { 192.168.0.0/16, 10.0.0.0/8, 172.16.0.0/12, 224.0.0.0/4 } no state
pass in quick inet all no state
pass quick inet6 from any to { fe80::/10, ff00::/8 } no state
block drop out quick all
X
sudo -n pfctl -nf /tmp/no-internet.conf || exit 1
nohup sudo -n sh -c "sleep '$OUTAGE'; pfctl -f /etc/pf.conf; pfctl -d" >/dev/null 2>&1 </dev/null &
sudo -n pfctl -f /tmp/no-internet.conf; sudo -n pfctl -e; sleep 2; sudo -n pfctl -s info | grep -q "Status: Enabled"'
ONLINE='curl -s -m 10 -o /dev/null https://api.telegram.org/'
# What the machine's document says: "<health> <object or connection>", one per line.
HEALTH='python3.13 -I - <<X
import json,os
d=json.load(open(os.path.expanduser("~/.local/state/alta/system.json")))
for r in d["releases"]:
    for o in r["objects"]: print(o["health"], o["id"].split("/",1)[1])
for c in d.get("connections",[]):
    if c["status"]=="connected": print(c.get("health","unsaid"), c["id"])
X'
CHANNELS='openclaw channels status --json 2>/dev/null | python3.13 -I -c "
import json,sys
for k,v in json.load(sys.stdin)[\"channelAccounts\"].items():
    for a in v:
        if a.get(\"configured\") and a.get(\"enabled\"): print(k, \"up\" if a.get(\"running\") and a.get(\"connected\") is not False else \"down\")"'
network() {
  local at t before chans now lost down
  vm "$ONLINE" || { say "FAIL network: no Internet before the test"; return 1; }
  before=$(vm "$HEALTH" | grep '^healthy ' | sort); chans=$(vm "$CHANNELS")
  [[ -n $before ]] || { say "FAIL network: the machine's document says nothing healthy"; return 1; }
  [[ -n $chans ]] && say "network: channels before: ${chans//$'\n'/, }" || say "network: no channel is connected in $VM, so none is tried"
  at=$(lines); vm "$OFF" >/dev/null 2>&1 || { say "FAIL network: could not be caused"; return 1; }
  vm "! $ONLINE" || { say "FAIL network: the Internet still answers"; return 1; }
  say "network: cut for $((OUTAGE / 60)) minutes. Nothing is touched from here."
  sleep $((OUTAGE - 60)); down=$(vm "$CHANNELS"); [[ -n $down ]] && say "network: channels at the end of the outage: ${down//$'\n'/, }"
  t=$SECONDS; until vm "$ONLINE"; do (( SECONDS - t > 300 )) && { say "FAIL network: the Internet did not come back"; return 1; }; sleep 10; done
  t=$SECONDS; say "network: back"
  while :; do
    lost=$(comm -23 <(print -r -- "$before") <(vm "$HEALTH" | sort)); now=$(vm "$CHANNELS")
    [[ -z $lost && $now == "$chans" ]] && break
    (( SECONDS - t > 1500 )) && { say "FAIL network: 25 minutes after its return, not as before: ${lost//$'\n'/, } | ${now//$'\n'/, }"; return 1; }
    sleep 20
  done
  since $at | cut -c1-400 | tee -a "$LOG"
  ask || { say "FAIL network: all is healthy, but the agent does not answer"; return 1; }
  say "PASS network: all as before $(((SECONDS - t) / 60)) min after its return, the agent answers"
}

play() {
  local id=$1 at t=$SECONDS out new
  [[ -n ${CAUSE[$id]:-} ]] || { say "FAIL $id: no such breakdown"; return 1; }
  vm "{ ${PROOF[$id]/ls */true}; } >/dev/null 2>&1" || [[ $id == disk ]] || { say "FAIL $id: already broken before the test"; return 1; }
  at=$(lines)
  out=$(vm "${CAUSE[$id]}" 2>&1) || { say "FAIL $id: could not be caused: ${out[-300,-1]}"; return 1; }
  sleep 5
  vm "{ ${DOWN[$id]}; } >/dev/null 2>&1" || { say "FAIL $id: nothing is broken after it was caused"; return 1; }
  t=$SECONDS; say "$id: broken. ${out[-200,-1]} Nothing is touched from here."
  # Two rounds to see it, the repair, one round to find it good: about 15 minutes; a download takes what it takes.
  local limit=1800 last=; [[ $id == download ]] && limit=5400
  while :; do
    new=$(since $at)
    [[ $new != "$last" ]] && { print -r -- "$new" | tail -1 | cut -c1-400 | tee -a "$LOG"; last=$new; }
    print -r -- "$new" | grep "\"repair\":\"${REPAIR[$id]}\"" | grep -q '"result":"fixed"' && break
    (( SECONDS - t > limit )) && { say "FAIL $id: ${REPAIR[$id]} did not repair it in $((limit / 60)) minutes"; return 1; }
    sleep 20
  done
  vm "{ ${PROOF[$id]}; } >/dev/null 2>&1" || { say "FAIL $id: the journal says fixed, and it is not"; return 1; }
  ask || { say "FAIL $id: repaired, but the agent does not answer"; return 1; }
  say "PASS $id: repaired alone by ${REPAIR[$id]} in $(((SECONDS - t) / 60)) min, the agent answers"
}

vm 'grep -Eq "^allow_repair *= *true" $HOME/.config/alta/system.toml && launchctl print $G/ai.altasystem.guard >/dev/null' || { say "RESULT: the guard is not on in $VM"; exit 1; }
ask || { say "RESULT: the agent does not answer before the test"; exit 1; }
bad=()
for id in $ALL; do
  if [[ $id == network ]]; then network; else play $id; fi || bad+=($id)
  [[ $id == disk ]] && vm "rm -f \$HOME/Library/Caches/pip/alta-test/blob; python3.13 -I - back <<'X'
$CHART
X" >/dev/null
done
(( $#bad )) && { say "RESULT: not repaired: $bad"; exit 1; }
say "RESULT: $#ALL breakdowns repaired alone"
