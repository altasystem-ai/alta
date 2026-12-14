#!/bin/zsh
# tests/selftest.sh (package library-tools): offline, temp HOME, no network. Exit 1 on any failure.
#   the Python tests (the fetch layer and its connector contract, get, the EPUB reader); check.sh on a fresh HOME;
#   install.sh then check.sh; a dangling link; no AGPL import; no book file in the folder
set -u
ROOT=${0:A:h:h}; f=0
say() { print -r -- "$1 $2"; [[ $1 == FAIL ]] && f=$((f+1)); return 0; }
PY=${ALTA_PYTHON:-$(command -v python3.13 || command -v python3.12 || command -v python3.11 || command -v python3.10 || command -v python3)}
for p in $HOME/.local/share/alta-library/venv/bin/python $PY; do [[ -x $p ]] && $p -I -c 'import yaml, pypdf, bs4' 2>/dev/null && { PY=$p; break; }; done
T=$(mktemp -d)
if $PY -I -c 'import yaml, pypdf, bs4' 2>/dev/null; then
  out=$(cd $ROOT && HOME=$T $PY -W ignore -m unittest discover -s tests 2>&1) && say OK "python tests ($(print -r -- $out | grep -m1 '^Ran '))" || { say FAIL "python tests"; print -r -- $out | grep -E '^(FAIL|ERROR)' | head -5; }
else say OK "python tests skipped: the dependencies are not installed on this machine"; fi
hits=$(grep -rnE '^\s*(import|from)\s+ebooklib' $ROOT --include='*.py' 2>/dev/null)
[[ -z $hits ]] && say OK "no AGPL import (EPUB files are read with zipfile)" || { say FAIL "ebooklib is imported"; print -r -- $hits | head -3; }
hits=$(find $ROOT \( -name '*.epub' -o -name '*.pdf' -o -name '*.mobi' -o -name '*.azw*' -o -name '_sources' -o -name 'chapters' \) 2>/dev/null)
[[ -z $hits ]] && say OK "no book file in the folder" || { say FAIL "a book file is in the folder"; print -r -- $hits | head -3; }
out=$(HOME=$T zsh $ROOT/scripts/check.sh --no-selftest 2>&1); rc=$?
(( rc == 0 )) && ! print -r -- $out | grep -q '^FAIL' && print -r -- $out | grep -q 'WARN .*not installed yet' \
  && say OK "check.sh on a fresh HOME: WARN only (not installed)" || { say FAIL "check.sh on a fresh HOME rc=$rc"; print -r -- $out | grep FAIL | head -3; }
mkdir -p $T/bin; out=$(HOME=$T zsh $ROOT/scripts/install.sh --link-dir $T/bin --no-deps 2>&1); rc=$?
(( rc == 0 )) && [[ -f $T/.config/alta/library-channels.yaml ]] && say OK "install.sh: links, config template" || { say FAIL "install.sh rc=$rc"; print -r -- $out | tail -3; }
out=$(HOME=$T zsh $ROOT/scripts/check.sh --link-dir $T/bin --no-selftest 2>&1); rc=$?
(( rc == 0 )) && [[ $(print -r -- $out | grep -c '^OK .* -> this folder') -eq 2 ]] && say OK "install.sh then check.sh: 2 links into this folder" || { say FAIL "install.sh then check.sh rc=$rc"; print -r -- $out | tail -4; }
out=$(HOME=$T ALTA_LIBRARY_PYTHON=$PY $T/bin/alta-library version 2>&1) && [[ $out == "OK alta-library "* ]] && say OK "the linked command runs ($out)" || say FAIL "the linked command: $out"
ln -sfn $T/nowhere $T/bin/library-fetch; HOME=$T zsh $ROOT/scripts/check.sh --link-dir $T/bin --no-selftest >/dev/null 2>&1 && say FAIL "dangling link not reported" || say OK "dangling link = FAIL"
rm -rf $T
print "END selftest fail=$f"
(( f == 0 ))
