#!/bin/zsh
# tests/selftest.sh (module briefing): offline, temp HOME, fake owner. Exit 1 on any failure.
#   1. briefing-selftest.sh: hook points of both collects (good, failing, slow, out-of-contract, missing hooks)
#   2. alta-hook of this checkout finds the module's chart.json (value default with an empty owner registry)
#   3. brief.py with fake programs (the sections kept, a refusal, the delivery, the audio); cloud-speech.py against a fake API
set -u
ROOT=${0:A:h:h}; f=0
E=${ALTA_ENGINE:-$(sed -nE 's/^engine[[:space:]]*=[[:space:]]*"([^"]+)".*/\1/p' $HOME/.config/alta/system.toml 2>/dev/null | head -1)}; export ALTA_ENGINE=${${E/#\~/$HOME}:A}   # the checkout holding the Engine (alta-hook); resolved before HOME is swapped
export ALTA_WORKFLOWS=${ALTA_WORKFLOWS:-${ROOT:h}}   # alta-hook finds briefing/chart.json in this checkout
say() { print -r -- "$1 $2"; [[ $1 == FAIL ]] && f=$((f+1)); return 0; }
out=$(zsh $ROOT/briefing-selftest.sh 2>&1); rc=$?
(( rc == 0 )) && say OK "briefing-selftest.sh ($(print -r -- $out | grep -c '^PASS') PASS)" || { say FAIL "briefing-selftest.sh rc=$rc"; print -r -- $out | grep '^FAIL' | head -5; }
T=$(mktemp -d "${TMPDIR:-/tmp}/briefing-pkg-selftest.XXXXXX"); trap 'rm -rf "$T"' EXIT
mkdir -p $T/home/.local/bin $T/home/.config/alta $T/core/overlays; print -r -- fakeowner-private-word > $T/home/.config/alta/privacy-keywords.txt
print -r -- $'schema = 1\nowner = "fakeowner"' > $T/system.toml
v=$(HOME=$T/home ALTA_OS_REPO=$T/core ALTA_SYSTEM_TOML=$T/system.toml $ALTA_ENGINE/scripts/run/alta-hook param briefing journal_folder 2>&1)
[[ $v == /Briefs ]] && say OK "alta-hook param briefing journal_folder = /Briefs (workflow default)" || say FAIL "alta-hook param briefing journal_folder: $v"
out=$(zsh $ROOT/tests/sunrise-selftest.sh 2>&1) && say OK "sunrise-selftest.sh ($(print -r -- $out | grep -c '^ok') ok)" || { say FAIL "sunrise-selftest.sh"; print -r -- $out | grep '^FAIL' | head -5; }
/usr/bin/python3 -I $ROOT/brief.py --help >/dev/null 2>&1 && say OK "brief.py --help" || say FAIL "brief.py --help"
out=$(/usr/bin/python3 -I $ROOT/tests/brief-selftest.py 2>&1) && say OK "brief-selftest.py ($(print -r -- $out | grep -c '^ok') ok)" || { say FAIL "brief-selftest.py"; print -r -- $out | grep '^FAIL' | head -5; }
out=$(/usr/bin/python3 -I $ROOT/tests/cloud-speech-selftest.py 2>&1) && say OK "cloud-speech-selftest.py ($(print -r -- $out | grep -c '^ok') ok)" || { say FAIL "cloud-speech-selftest.py"; print -r -- $out | grep '^FAIL' | head -5; }
print "END selftest fail=$f"
(( f == 0 ))
