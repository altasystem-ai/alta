#!/bin/zsh
# tests/selftest.sh (module library): offline, temp HOME, no network, no model. Exit 1 on any failure.
#   check.sh on a fresh HOME (WARN only); install.sh copies the skill and keeps it on a second run; the scripts of
#   the flow parse; no book file in the folder
set -u
ROOT=${0:A:h:h}; f=0
say() { print -r -- "$1 $2"; [[ $1 == FAIL ]] && f=$((f+1)); return 0; }
T=$(mktemp -d)
out=$(HOME=$T zsh $ROOT/scripts/check.sh 2>&1); rc=$?
(( rc == 0 )) && ! print -r -- $out | grep -q '^FAIL' && print -r -- $out | grep -q 'WARN package library-tools not installed yet' \
  && say OK "check.sh on a fresh HOME: WARN only" || { say FAIL "check.sh on a fresh HOME rc=$rc"; print -r -- $out | grep FAIL | head -3; }
mkdir -p $T/skills
out=$(HOME=$T zsh $ROOT/scripts/install.sh --skills-dir $T/skills --link-dir $T/bin 2>&1); rc=$?
(( rc == 0 )) && [[ -f $T/skills/alta-library/SKILL.md ]] && say OK "install.sh copies the skill" || { say FAIL "install.sh rc=$rc"; print -r -- $out | tail -3; }
out=$(HOME=$T zsh $ROOT/scripts/install.sh --skills-dir $T/skills --link-dir $T/bin 2>&1)
print -r -- $out | grep -q '^KEEP skill alta-library' && say OK "install.sh twice: the skill is kept" || say FAIL "install.sh twice: $out"
if command -v node >/dev/null 2>&1; then
  bad=""; for s in $ROOT/flows/learn-topic/scripts/*.mjs; do node --check $s 2>/dev/null || bad="$bad ${s:t}"; done
  [[ -z $bad ]] && say OK "the flow's scripts parse" || say FAIL "the flow's scripts do not parse:$bad"
else say OK "the flow's scripts not parsed: no node on this machine"; fi
hits=$(find $ROOT \( -name '*.epub' -o -name '*.pdf' -o -name '*.mobi' -o -name '_sources' -o -name 'chapters' \) 2>/dev/null)
[[ -z $hits ]] && say OK "no book file in the folder" || { say FAIL "a book file is in the folder"; print -r -- $hits | head -3; }
rm -rf $T
print "END selftest fail=$f"
(( f == 0 ))
