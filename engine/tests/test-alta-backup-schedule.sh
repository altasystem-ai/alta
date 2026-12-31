#!/bin/zsh
# test-alta-backup-schedule.sh: `alta-backup schedule` against a fake launchctl in a temp HOME.
#   1. nothing there: off; `on` renders the job with this home, loads it, and says on; again: nothing changes;
#   2. `off` stops it and archives its file; again: nothing to do;
#   3. a job that does not load is said (exit 1), never "on"; an unknown word is refused (exit 3).
# Nothing real: no launchd, no Keychain, no disk.
set -u
E=${0:A:h:h}
AB=$E/scripts/backup/alta-backup
PY=${ALTA_PYTHON:-$(command -v python3.13 || command -v python3)}
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-backup-schedule.XXXXXX"); trap 'rm -rf "$T"' EXIT
pass=0; failn=0
ok() { print "ok   $1"; pass=$((pass+1)); }
ko() { print "FAIL $1"; failn=$((failn+1)); }
H=$T/home; mkdir -p $H; P=$H/Library/LaunchAgents/ai.altasystem.backup.plist
cat > $T/launchctl <<'EOS'
#!/bin/sh
# fake launchctl: one job, loaded while $HOME/loaded is there; `bootstrap` refuses while $HOME/refuse is
echo "$*" >> "$HOME/launchctl.calls"
case "$1" in
  print) [ -f "$HOME/loaded" ] ;;
  bootstrap) [ -f "$HOME/refuse" ] && exit 5; : > "$HOME/loaded" ;;
  bootout) rm -f "$HOME/loaded" ;;
esac
EOS
chmod +x $T/launchctl
sched() { HOME=$H ALTA_PLATFORM_OS=macos ALTA_BOOTSTRAP_LAUNCHCTL=$T/launchctl $PY -I $AB schedule "$@"; }

out=$(sched); rc=$?
[[ $rc == 0 && $out == *'"on": false'* && ! -e $P ]] && ok "nothing there: off" || ko "off ($rc): $out"
out=$(sched on); rc=$?
[[ $rc == 0 && $out == *'"on": true'* ]] && grep -q "<string>$H/.local/bin/alta-backup</string>" $P && ! grep -q "{{" $P && [[ -d $H/Library/Logs/alta-backup ]] \
  && ok "on: rendered with this home, loaded, its log folder made" || ko "on ($rc): $out"
n=$(grep -c "^bootstrap" $H/launchctl.calls); out=$(sched on); rc=$?
[[ $rc == 0 && $out == *'"on": true'* && $(grep -c "^bootstrap" $H/launchctl.calls) == $n ]] && ok "on again: not loaded twice" || ko "again ($rc): $out"
out=$(sched off); rc=$?
a=($H/.local/share/archive/*/services/ai.altasystem.backup.*.plist(N))
[[ $rc == 0 && $out == *'"on": false'* && ! -e $P && ! -e $H/loaded && ${#a} == 1 ]] && ok "off: stopped, its file archived" || ko "off ($rc): $out"
out=$(sched off); rc=$?
[[ $rc == 0 && $out == *'"on": false'* ]] && ok "off again: nothing to do" || ko "off again ($rc): $out"
: > $H/refuse; out=$(sched on); rc=$?
[[ $rc == 1 && $out == *'"on": false'* && $out == *'"reason"'* ]] && ok "a job that does not load is said" || ko "refused ($rc): $out"
out=$(sched maybe); rc=$?
[[ $rc == 3 ]] && ok "an unknown word is refused" || ko "maybe ($rc): $out"
print "== alta-backup schedule: $pass passed, $failn failed"
(( failn == 0 ))
