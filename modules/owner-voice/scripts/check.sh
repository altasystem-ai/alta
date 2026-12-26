#!/bin/zsh
# scripts/check.sh [--install-only]   (module owner-voice)
# Read-only, offline. Prints OK / WARN / FAIL lines, then END. Exit 0 = no FAIL, 1 = at least one FAIL.
#   - chart.json, the engine at its pinned version, the model with its sha256 and SOURCE.md, the command, ffmpeg
# --install-only is accepted (the check bootstrap runs after install) and checks the same things.
set -uo pipefail
ROOT=${0:A:h:h}
source $ROOT/lib.sh
case ${1:-} in --install-only|'') ;; *) print -u2 "usage: check.sh [--install-only]"; exit 2 ;; esac
fails=0
ok() { print "OK $*"; }
fail() { print "FAIL $*"; fails=$((fails+1)); }
[[ -f $ROOT/chart.json ]] && ok "chart.json" || fail "chart.json missing at $ROOT"
ov_engine_ok && ok "engine sherpa-onnx $OV_SHERPA" || fail "the engine is missing (scripts/install.sh)"
if [[ ! -f $OV_MODEL_PATH ]]; then fail "the voice model is missing (scripts/install.sh)"
elif ov_model_ok; then ok "voice model $OV_MODEL (sha256 checked)"
else fail "the voice model is not the expected file (sha256): run scripts/install.sh"
fi
[[ -f ${OV_MODEL_PATH:h}/SOURCE.md ]] && ok "SOURCE.md" || fail "SOURCE.md missing next to the voice model (scripts/install.sh)"
link=$HOME/.local/bin/owner-voice
[[ -L $link && ${link:A} == ${ROOT:A}/owner-voice ]] && ok "command ${link/#$HOME/~}" || fail "the command owner-voice is not linked (scripts/install.sh)"
command -v ffmpeg >/dev/null && ok "ffmpeg" || print "WARN ffmpeg is missing: no recording can be read (brew install ffmpeg)"
print "END fail=$fails"
(( fails == 0 ))
