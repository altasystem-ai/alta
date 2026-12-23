#!/bin/zsh
# Whether this Mac has room for one more test VM, asked before one is made: a VM that starves the Mac fails late, and for
# reasons that look like the app's. Says the first thing that is missing and exits 1; says nothing and exits 0 otherwise.
#   zsh scripts/vm-test/room.sh [memory of the VM in MB, default 16384]
set -euo pipefail
NEED=${1:-16384}
DISK_GB=30     # a run writes about 20 GB in its VM; the Mac keeps the rest
MAC_MB=6144    # what the Mac keeps for itself beside its VMs
no() { echo "No room for the test VM: $1"; exit 1; }
command -v tart >/dev/null || no "Tart is not installed (brew install cirruslabs/cli/tart)."
running=(${(f)"$(tart list --format json | /usr/bin/python3 -I -c 'import json,sys
for v in json.load(sys.stdin):
    if v.get("State") == "running": print(v["Name"])')"})
(( ${#running} < 2 )) || no "two VMs run already (${(j:, :)running}), macOS allows no more. Stop one: tart stop <vm>."
total=$(( $(sysctl -n hw.memsize) / 1048576 )) taken=0
for v in $running; do
  mb=$(tart get "$v" --format json | /usr/bin/python3 -I -c 'import json,sys; print(json.load(sys.stdin)["Memory"])'); (( taken += mb ))
done
(( total >= NEED + MAC_MB )) || no "it needs $(( NEED / 1024 )) GB of memory beside the Mac's own, and this Mac has $(( total / 1024 )) GB. Use a Mac of $(( (NEED + MAC_MB + 1023) / 1024 )) GB or more."
(( total >= taken + NEED + MAC_MB )) || no "${(j:, :)running} holds $(( taken / 1024 )) of this Mac's $(( total / 1024 )) GB of memory, and the test needs $(( NEED / 1024 )). Stop it once its own test is over: tart stop <vm>."
[[ $(sysctl -n kern.memorystatus_vm_pressure_level) != 4 ]] || no "this Mac is out of memory now. Close some apps, then try again."
free=$(df -g "$HOME" | awk 'END { print $4 }')
(( free >= DISK_GB )) || no "$free GB free on the disk, and a run needs $DISK_GB. Free some space (tart list shows the VMs kept)."
