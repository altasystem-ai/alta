#!/bin/zsh
# scripts/check.sh [--install-only] [--link-dir DIR]   (module remarkable-channel)
# Read-only, offline. Prints OK / WARN / FAIL lines, then END. Exit 0 = no FAIL, 1 = at least one FAIL.
#   the Python of the pages, the command, the LaunchAgent; without --install-only, when the last round went well too
set -uo pipefail
ROOT=${0:A:h:h}
source $ROOT/lib.sh
LINKDIR=$HOME/.local/bin ONLY=0
while (( $# )); do
  case $1 in
    --install-only) ONLY=1 ;;
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    *) print -u2 "check.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
fails=0
ok() { print "OK $*"; }
warn() { print "WARN $*"; }
fail() { print "FAIL $*"; fails=$((fails+1)); }

rc_python_ok && ok "pages reader ($RC_VENV)" || fail "$RC_VENV lacks pymupdf, rmscene or rmc (scripts/install.sh)"
link=$LINKDIR/remarkable-channel
if [[ -L $link && -e $link ]]; then ok "$link -> ${link:A}"; else fail "$link missing (scripts/install.sh)"; fi
[[ -f $RC_PLIST ]] && ok "LaunchAgent $RC_AGENT" || fail "LaunchAgent $RC_AGENT missing (scripts/install.sh)"
if (( ! ONLY )); then
  $RC_LAUNCHCTL print gui/$UID/$RC_AGENT >/dev/null 2>&1 && ok "rounds loaded" || fail "the rounds are not loaded (scripts/install.sh)"
  s=$HOME/.local/share/remarkable-channel/state.json
  # a long answer holds a round for 15 minutes at most
  if [[ -f $s ]] && /usr/bin/python3 -I -c 'import json,sys,time; sys.exit(time.time() - json.load(open(sys.argv[1])).get("ok", 0) > 3600)' $s 2>/dev/null; then ok "a round went well in the last hour"
  else warn "no round went well in the last hour: remarkable-channel status, $RC_LOG"; fi
fi
print "END fail=$fails"
(( fails == 0 ))
