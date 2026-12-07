#!/bin/zsh
# tests/selftest.sh (module ipad): offline, temp HOME, no device. Exit 1 on any failure.
#   deliver contract test (tests/test_deliver_contract.py --no-render; the modules remarkable-tools and briefing
#   next to this one are used when present)
set -u
ROOT=${0:A:h:h}
out=$(/usr/bin/python3 -I $ROOT/tests/test_deliver_contract.py --no-render 2>&1); rc=$?
print -r -- $out | grep -E '^(FAIL|SKIP)' | head -20
print -r -- $out | tail -1
exit $rc
