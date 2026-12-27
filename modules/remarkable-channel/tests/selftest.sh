#!/bin/zsh
# tests/selftest.sh (module remarkable-channel): offline, temp HOME, no tablet. Exit 1 on any failure.
#   install.sh --dry-run writes nothing; an install with a fake Python, launchctl and no network links the command and writes
#   a LaunchAgent that runs every 30 seconds, Standard; a second run keeps everything; check.sh passes; the rounds are played by
#   tests/test_channel.py against a fake cloud and fake agents when the Python of the pages is on this machine (said when not).
set -u
ROOT=${0:A:h:h}; f=0
say() { print -r -- "$1 $2"; [[ $1 == FAIL ]] && f=$((f+1)); return 0; }
T=$(mktemp -d "${TMPDIR:-/tmp}/remarkable-channel-selftest.XXXXXX"); T=${T:A}; trap 'rm -rf "$T"' EXIT
REAL=${ALTA_RMC_VENV:-$HOME/.local/share/rmc-venv}
H=$T/home; mkdir -p $H/.local/share/rmc-venv/bin $T/bin
print -r -- '#!/bin/sh
exit 0' | tee $H/.local/share/rmc-venv/bin/python > $H/.local/share/rmc-venv/bin/rmc; chmod +x $H/.local/share/rmc-venv/bin/*
print -r -- '#!/bin/sh
case $1 in print) [ -f "'$T'/loaded" ];; bootstrap) touch "'$T'/loaded";; bootout) rm -f "'$T'/loaded";; esac' > $T/bin/launchctl; chmod +x $T/bin/launchctl
go() { HOME=$H ALTA_LAUNCHCTL=$T/bin/launchctl zsh $ROOT/scripts/$@ 2>&1 }
out=$(go install.sh --dry-run); [[ $? == 0 && ! -e $H/Library && ! -e $H/.local/bin ]] && say OK "dry run writes nothing" || say FAIL "dry run: $out"
out=$(go install.sh) && say OK "install exit 0" || say FAIL "install: $out"
l=$H/.local/bin/remarkable-channel; [[ -L $l && ${l:A} == $ROOT/remarkable-channel ]] && say OK "command linked" || say FAIL "command link"
p=$H/Library/LaunchAgents/ai.altasystem.remarkable-channel.plist
[[ -f $p && $(<$p) == *StartInterval*30*Standard* && -f $T/loaded ]] && say OK "rounds every 30 seconds, loaded" || say FAIL "LaunchAgent"
out=$(go install.sh); [[ $out == *"KEEP LaunchAgent"* && $out == *"KEEP rounds"* && $out != *LINK\ * ]] && say OK "second run keeps everything" || say FAIL "second run: $out"
out=$(go check.sh) && say OK "check passes" || say FAIL "check: $out"
if [[ -x $REAL/bin/rmc ]]; then
  out=$($REAL/bin/python $ROOT/tests/test_channel.py 2>&1) && say OK "rounds: $(print -r -- $out | grep '^Ran')" || say FAIL "rounds: $(print -r -- $out | grep -E '^(FAIL|ERROR|[A-Za-z]*Error)' | tr '\n' ' ')"
else say SKIP "rounds: no $REAL on this machine"; fi
print "END selftest fail=$f"
(( f == 0 ))
