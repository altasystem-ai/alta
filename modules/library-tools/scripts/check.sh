#!/bin/zsh
# scripts/check.sh [--link-dir DIR] [--no-selftest]   (package library-tools)
# Read-only, offline. Prints OK / WARN / FAIL lines, then END. Exit 0 = no FAIL, 1 = at least one FAIL.
#   - chart.json present; every Python file compiles
#   - each <link dir>/<cmd> is a symlink resolving into this folder (scripts/install.sh links it). Not installed, or
#     installed from another checkout = WARN with the setup command; a dangling link or a regular file = FAIL
#   - the dependencies: a Python that imports PyYAML, pypdf and BeautifulSoup (WARN when none yet)
#   - library-fetch check and alta-library doctor, when the dependencies are there
#   - tests/selftest.sh (temp HOME, no network), unless --no-selftest
set -uo pipefail
ROOT=${0:A:h:h}
CMDS=(alta-library library-fetch)
LINKDIR=$HOME/.local/bin
VENV=$HOME/.local/share/alta-library/venv
SELF=1
while (( $# )); do
  case $1 in
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    --no-selftest) SELF=0 ;;
    --install-only) SELF=0 ;;
    *) print -u2 "check.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
fails=0
ok() { print "OK $*"; }
warn() { print "WARN $*"; }
fail() { print "FAIL $*"; fails=$((fails+1)); }
PY=${ALTA_PYTHON:-$(command -v python3.13 || command -v python3.12 || command -v python3.11 || command -v python3.10 || command -v python3 || true)}

[[ -f $ROOT/chart.json ]] && ok "chart.json" || fail "chart.json missing at $ROOT"
if [[ -z $PY ]]; then fail "python3 is missing (3.10 or later)"
else
  bad=$($PY -I -c 'import sys
bad = []
for p in sys.argv[1:]:
    try: compile(open(p, encoding="utf-8").read(), p, "exec")
    except Exception as e: bad.append(p)
print(" ".join(bad))' $ROOT/bin/_run.py $ROOT/alta_library/*.py $ROOT/library_fetch/*.py $ROOT/library_fetch/channels/*.py 2>&1)
  [[ -z $bad ]] && ok "the Python files compile" || fail "does not compile: $bad"
fi
for c in $CMDS; do
  src=$ROOT/bin/$c link=$LINKDIR/$c
  [[ -x $src ]] || { fail "bin/$c missing or not executable"; continue; }
  if [[ -L $link ]]; then
    if [[ ! -e $link ]]; then fail "$link dangles ($(readlink $link)); run scripts/install.sh"
    elif [[ ${link:A} == ${src:A} ]]; then ok "$link -> this folder"
    else warn "$link is installed from another checkout (${link:A}); to use this one: $ROOT/scripts/install.sh"; fi
  elif [[ -e $link ]]; then fail "$link is a regular file (scripts/install.sh archives it and links)"
  else warn "$link not installed yet (setup: $ROOT/scripts/install.sh)"; fi
done

deps=""
for p in $VENV/bin/python $PY; do [[ -x $p ]] && $p -I -c 'import yaml, pypdf, bs4' 2>/dev/null && { deps=$p; break; }; done
if [[ -z $deps ]]; then warn "dependencies not installed yet (PyYAML, pypdf, BeautifulSoup; setup: $ROOT/scripts/install.sh)"
else
  ok "dependencies ($deps)"
  lib=$(ALTA_LIBRARY_PYTHON=$deps $ROOT/bin/alta-library root 2>/dev/null)
  if [[ ! -d $lib ]]; then warn "no library yet at $lib (setup: $ROOT/scripts/install.sh)"
  else
    out=$(ALTA_LIBRARY_PYTHON=$deps $ROOT/bin/alta-library doctor 2>&1); r=$?
    print -r -- $out | grep -E '^(WARN|FAIL) ' | while IFS= read -r line; do
      case $line in WARN*) warn "${line#WARN }" ;; FAIL*) fail "${line#FAIL }" ;; esac
    done
    (( r == 0 )) && ok "alta-library doctor"
  fi
  if (( SELF )) && [[ -f $ROOT/tests/selftest.sh ]]; then
    if out=$(zsh $ROOT/tests/selftest.sh 2>&1); then ok "selftest ($(print -r -- $out | tail -1))"
    else fail "selftest: $(print -r -- $out | grep -m3 FAIL | tr '\n' ' ')"; fi
  fi
fi
print "END fail=$fails"
(( fails == 0 ))
