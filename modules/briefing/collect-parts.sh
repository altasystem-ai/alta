# collect-parts.sh: read by both collects (not a command). What a program answers goes in the inputs only when it succeeded:
# an error of a tool is never material for a brief. It uses their `net`, `skiplog`, $OFF and $TZV; $HERE is this directory.
# limited <seconds> <command...>: stopped at the time limit with what it started, exit 124. macOS has no `timeout`.
limited() { python3 -I -c 'import os, signal, subprocess, sys
p = subprocess.Popen(sys.argv[2:], start_new_session=True)
try: sys.exit(p.wait(float(sys.argv[1])))
except subprocess.TimeoutExpired: os.killpg(p.pid, signal.SIGKILL); p.wait(); sys.exit(124)' "$@"; }
# answered <tool> <lines> <seconds> <command...>: the first lines of what it answers. `none` when there is
# nothing. A failure: NOT_READ, so that the brief says that it could not be read, never that there is
# nothing; the exit code goes to hooks.log, what the program complains of to errors.log, beside the inputs.
answered() {
  local tool=$1 n=$2 max=${ALTA_COLLECT_LIMIT:-$3} out rc; shift 3   # ALTA_COLLECT_LIMIT: tests only
  out=$(net limited $max "$@"); rc=$?
  if [ $rc = 0 ]; then print -r -- "${out:-none}" | head -$n
  else echo "NOT_READ (this part could not be read: the brief says so in one short line, and never that there is nothing in it)"; skiplog "$tool" "no answer (exit $rc)"; fi
  return 0
}
# plaud_part <heading> <today|hours>: the recordings under their heading. None, no Plaud, or a Plaud that fails: nothing in
# the brief, not even the heading; the reason goes to hooks.log.
plaud_part() {
  [ $OFF = 1 ] && return 0
  command -v plaud >/dev/null || { skiplog plaud-pull "plaud CLI not installed"; return 0; }
  local l; if l=$( [ -n "$TZV" ] && export TZ="$TZV"; python3 -I "$HERE/plaud-recent.py" "$2"); then [ -n "$l" ] && { echo "$1"; print -r -- "$l"; }
  else skiplog plaud-pull "plaud ${l:-failed}"; fi; return 0; }
