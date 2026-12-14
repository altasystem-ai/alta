#!/bin/zsh
# spirit-guide selftest (offline, writes nothing): the dates of the skill lunar-cycles are those the Engine computes
# (ALTA_ENGINE: the Engine's folder, set by modules/tests/run.sh).
set -uo pipefail
HERE=${0:A:h}
PY=${ALTA_PYTHON:-$(command -v python3)}
$PY -I $HERE/lunar-table.py ${ALTA_ENGINE:?ALTA_ENGINE: the Engine folder}/lib --check
