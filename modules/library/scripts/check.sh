#!/bin/zsh
# scripts/check.sh [--link-dir DIR] [--install-only]   (module library)
# Read-only, offline. Prints OK / WARN / FAIL lines, then END. Exit 0 = no FAIL, 1 = at least one FAIL.
#   - chart.json, the skill, the three agents' files, the flow's files (flow.json parses, each brief and script it
#     names is there)
#   - the package library-tools is linked (~/.local/bin/alta-library); not linked yet = WARN with the setup command
set -uo pipefail
ROOT=${0:A:h:h}
LINKDIR=$HOME/.local/bin
while (( $# )); do
  case $1 in
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    --install-only) ;;
    *) print -u2 "check.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
fails=0
ok() { print "OK $*"; }
warn() { print "WARN $*"; }
fail() { print "FAIL $*"; fails=$((fails+1)); }
PY=${ALTA_PYTHON:-$(command -v python3 || true)}

[[ -f $ROOT/chart.json ]] && ok "chart.json" || fail "chart.json missing at $ROOT"
[[ -f $ROOT/plugins/library/skills/alta-library/SKILL.md ]] && ok "skill alta-library" || fail "plugins/library/skills/alta-library/SKILL.md missing"
for a in librarian library-reader library-reviewer; do
  [[ -f $ROOT/agents/$a/SOUL.md && -f $ROOT/agents/$a/AGENTS.md ]] && ok "agent $a" || fail "agents/$a: SOUL.md or AGENTS.md missing"
done
flow=$ROOT/flows/learn-topic
if [[ -z $PY ]]; then warn "python3 missing: the flow's files are not checked"
elif missing=$($PY -I -c 'import json, os, sys
d = sys.argv[1]
f = json.load(open(os.path.join(d, "flow.json"), encoding="utf-8"))
print(" ".join(p for s in f["steps"] for p in (s.get("brief"), s.get("run")) if p and not os.path.isfile(os.path.join(d, p))))' $flow 2>&1); then
  [[ -z $missing ]] && ok "flow learn-topic: every brief and script is there" || fail "flow learn-topic: missing $missing"
else fail "flow learn-topic: flow.json does not parse"; fi

d=$LINKDIR/alta-library
if [[ -L $d && -e $d ]]; then ok "package library-tools linked (${d:A})"
else warn "package library-tools not installed yet (setup: ${ROOT:h}/library-tools/scripts/install.sh)"; fi
print "END fail=$fails"
(( fails == 0 ))
