#!/bin/zsh
# scripts/check.sh [--install-only]   (module local-transcription)
# Read-only, offline. Prints OK / WARN / FAIL lines, then END. Exit 0 = no FAIL, 1 = at least one FAIL.
#   - chart.json present
#   - whisper-cli found (the machine part of Alta OS installs it)
#   - the voice model is there with its sha256, and its SOURCE.md
# --install-only is accepted (the check bootstrap runs after install) and checks the same things.
set -uo pipefail
ROOT=${0:A:h:h}
source $ROOT/lib.sh
case ${1:-} in --install-only|'') ;; *) print -u2 "usage: check.sh [--install-only]"; exit 2 ;; esac
fails=0
ok() { print "OK $*"; }
fail() { print "FAIL $*"; fails=$((fails+1)); }
[[ -f $ROOT/chart.json ]] && ok "chart.json" || fail "chart.json missing at $ROOT"
cli=$(lt_whisper_cli) && ok "whisper-cli ${cli/#$HOME/~}" || fail "whisper-cli missing (the machine part of Alta OS installs whisper.cpp)"
if [[ ! -f $LT_MODEL_PATH ]]; then fail "voice model missing (scripts/install.sh)"
elif lt_model_ok; then ok "voice model $LT_MODEL (sha256 checked)"
else fail "voice model $LT_MODEL is not the expected file (sha256): run scripts/install.sh"
fi
[[ -f ${LT_MODEL_PATH:h}/SOURCE.md ]] && ok "SOURCE.md" || fail "SOURCE.md missing next to the voice model (scripts/install.sh)"
print "END fail=$fails"
(( fails == 0 ))
