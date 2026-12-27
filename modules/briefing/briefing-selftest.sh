#!/bin/zsh
# briefing-selftest.sh : offline selftest of the briefing tool's hook points (plan section 5, R-053).
# Temp HOME, a fake owner core repo and fake owner hooks: good, failing, slow, out-of-contract and missing. Runs both
# collects with --dry-run --offline under each scenario: every run must exit 0, good sections in, the others left out,
# the title default used when the title hook breaks, one hooks.log line per skipped hook. No network, no upload, no
# real owner file read (HOME is the temp dir). Exit 1 on any failed assertion. Run with zsh by path; not executable, so never linked.
set -u
REALHOME="$HOME"; TOOL="${0:A:h}"; ENGINE="${ALTA_ENGINE:-$(sed -nE 's/^engine[[:space:]]*=[[:space:]]*"([^"]+)".*/\1/p' $HOME/.config/alta/system.toml 2>/dev/null | head -1)}"; ENGINE="${ENGINE/#\~/$HOME}"
# alta-hook comes from the Engine checkout ($ALTA_ENGINE, else `engine` in ~/.config/alta/system.toml)
HOOKBIN="$ENGINE/scripts/run/alta-hook"
[ -x "$HOOKBIN" ] || { echo "FAIL alta-hook not found at $HOOKBIN (set ALTA_ENGINE)"; exit 2; }
T=$(mktemp -d "${TMPDIR:-/tmp}/briefing-selftest.XXXXXX"); T=${T:A}; if [ -n "${KEEP:-}" ]; then echo "kept $T"; else trap 'rm -rf "$T"' EXIT; fi
H="$T/home"; C="$T/core"; mkdir -p "$H/.local/bin" "$C/overlays/briefing/hooks"
print -r -- 'schema = 1
owner = "fakeowner"
display_name = "Fake Owner"' > "$T/system.toml"
export HOME="$H" ALTA_OS_REPO="$C" ALTA_SYSTEM_TOML="$T/system.toml" ALTA_TOOL_DIRS="${TOOL:h}" ALTA_HOOK="$HOOKBIN" ALTA_ENGINE="${ENGINE:A}"
export ALTA_EXEC_APPROVALS="$T/none.json"
P=0 F=0
ok() { P=$((P+1)); print -r -- "PASS $1"; }
ko() { F=$((F+1)); print -r -- "FAIL $1"; }
chk() { local n="$1"; shift; if "$@"; then ok "$n"; else ko "$n"; fi; }
not() { local n="$1"; shift; if "$@"; then ko "$n"; else ok "$n"; fi; }
mk() { print -r -- "#!/bin/sh
$2" > "$C/overlays/briefing/hooks/$1"; chmod +x "$C/overlays/briefing/hooks/$1"; ln -sf "$C/overlays/briefing/hooks/$1" "$H/.local/bin/$1"; }
mk good-status 'echo "STATUS days_logged=7/7 avg_passion=7.1 avg_day=6.9"'
mk good-trend 'echo "7d (5/7 soirs) : day 7.0"; echo "- $1 fine"'
mk good-routine 'echo "- Read for 10 minutes."'
mk good-title 'echo "Fake Title $1 $2"'
mk failing 'echo partial; exit 4'
mk slow 'sleep 30; echo late'
mk too-long 'i=0; while [ $i -lt 40 ]; do echo "line $i"; i=$((i+1)); done'
mk bad-title 'echo "a/b/c"'
mk good-record 'echo "OK logged $1"'
LOG="$H/.local/share/briefing/hooks.log"
nlog() { local n; n=$(grep -c " briefing\.$1 " "$LOG" 2>/dev/null); print -r -- "${n:-0}"; }
reg() {  # reg <passion-status> <evening-trend> <evening-routine> <title> [passion-log]: command names, "-" = not registered
  local h="" p pts=(passion-status evening-trend evening-routine title passion-log) i=1
  for p in "$@"; do [ "$p" != - ] && h+="${h:+, }\"${pts[$i]}\": {\"command\": [\"$p\"]}"; i=$((i+1)); done
  print -r -- "{\"schema\": 1, \"tool\": \"briefing\", \"contract_checked\": {\"title\": 1, \"evening-trend\": 1, \"evening-log\": 1, \"passion-status\": 1, \"passion-log\": 1, \"evening-routine\": 1}, \"hooks\": {$h}}" > "$C/overlays/briefing/hooks.json"
}
collect() {  # collect <script> -> path of inputs.md in $OUT, exit code in $RC
  OUT=$(zsh "$TOOL/$1" --dry-run --offline 2>/dev/null); RC=$?
}
D=$(date +%Y-%m-%d)
# What the collects start of the network sections is always a fake, found before the programs of the machine: a real
# plaud, claude or alta-google (the owner's accounts) is never started from here. Silent; alta-google is signed out.
FB="$T/fakes"; mkdir -p "$FB"; export ALTA_COLLECT_BIN="$FB"
prog() { print -r -- "#!/bin/sh
$2" > "$FB/$1"; chmod +x "$FB/$1"; }
prog curl "exit 0"; prog claude "exit 0"; prog alta-google "exit 1"; prog plaud "echo '{\"recordings\": []}'"
prog timeout "exit 127"   # not on macOS: nothing here may need it

print "== A. all hooks good"
reg good-status good-trend good-routine good-title
collect briefing-collect.sh; M=$OUT; chk "A morning collect exits 0" [ $RC -eq 0 -a -s "$M" ]
chk "A passion-status section in" grep -q '^## Passion check, last 7 days' "$M"
chk "A passion-status body in" grep -q '^STATUS days_logged=7/7' "$M"
collect bedtime-collect.sh; B=$OUT; chk "A bedtime collect exits 0" [ $RC -eq 0 -a -s "$B" ]
chk "A evening-trend section in" grep -q '^## Evening check, last 7 days' "$B"
chk "A evening-routine section in" grep -q '^- Read for 10 minutes.' "$B"
chk "A title from the owner hook" [ "$("$HOOKBIN" run briefing title morning 2026-11-25)" = "Fake Title morning 2026-11-25" ]
chk "A record hook passes its markers" [ "$("$HOOKBIN" run briefing passion-log 2026-11-25 day=7 passion=6 2>/dev/null | head -1)" = "FAIL briefing.passion-log missing: no hook registered" ]
chk "A no hooks.log line for good hooks" [ "$(nlog passion-status)$(nlog evening-trend)$(nlog evening-routine)$(nlog title)" = "0000" ]
rm -rf "${M:h}" "${B:h}"

print "== B. failing, slow, out-of-contract hooks"
reg failing too-long slow bad-title
collect briefing-collect.sh; M=$OUT; chk "B morning collect exits 0" [ $RC -eq 0 -a -s "$M" ]
not "B failing passion-status left out" grep -q 'Passion check' "$M"
not "B failing hook's partial output not leaked" grep -q '^partial' "$M"
collect bedtime-collect.sh; B=$OUT; chk "B bedtime collect exits 0" [ $RC -eq 0 -a -s "$B" ]
not "B out-of-contract evening-trend (40 > 15 lines) left out" grep -q 'Evening check' "$B"
not "B slow evening-routine (timeout 10 s) left out" grep -qE 'Evening shutdown|late' "$B"
chk "B other bedtime sections still there" grep -q '^## Open loops' "$B"
chk "B out-of-contract title: default with display name" [ "$("$HOOKBIN" run briefing title bedtime 2026-11-25)" = "Fake Owner bedtime 2026-11-25" ]
chk "B one hooks.log line per skip" [ "$(nlog passion-status)$(nlog evening-trend)$(nlog evening-routine)$(nlog title)" = "1111" ]
rm -rf "${M:h}" "${B:h}"

print "== C. missing hooks (no registry at all) and a record hook"
rm -f "$C/overlays/briefing/hooks.json"; : > "$LOG"
collect briefing-collect.sh; M=$OUT; chk "C morning collect exits 0" [ $RC -eq 0 -a -s "$M" ]
collect bedtime-collect.sh; B=$OUT; chk "C bedtime collect exits 0" [ $RC -eq 0 -a -s "$B" ]
not "C no owner section" grep -qE 'Passion check|Evening check|Evening shutdown' "$M" "$B"
chk "C title default" [ "$("$HOOKBIN" run briefing title morning 2026-11-25)" = "Fake Owner morning 2026-11-25" ]
chk "C one hooks.log line per missing hook" [ "$(nlog passion-status)$(nlog evening-trend)$(nlog evening-routine)$(nlog title)" = "1111" ]
reg - - - - good-record
chk "C record hook: OK marker passed through" [ "$("$HOOKBIN" run briefing passion-log 2026-11-25 day=7 passion=6)" = "OK logged 2026-11-25" ]
chk "C record hook missing: FAIL marker, exit 0" [ "$("$HOOKBIN" run briefing evening-log 2026-11-25 day=7; echo rc=$?)" = "FAIL briefing.evening-log missing: no hook registered
rc=0" ]
chk "C params: tool default without owner value" [ "$("$HOOKBIN" param briefing journal_folder)" = "/Briefs" ]
chk "C contract check of the fake registry exits 0" "$HOOKBIN" check briefing --no-approvals
not "C no real owner file read: inputs come from the temp HOME" grep -qF "$REALHOME/" "$M" "$B"
rm -rf "${M:h}" "${B:h}"
print "== D. Plaud: its recordings in the brief, its failures never"
fakeplaud() { prog plaud "echo \"\$*\" >> $T/plaud.args
$1"; }
plaudrun() {  # both collects, the sections that read the network left out
  : > "$LOG"; : > "$T/plaud.args"
  M=$(PLAUD_TIMEOUT=2 BRIEF_SECTIONS=" recap " zsh "$TOOL/briefing-collect.sh" --dry-run 2>/dev/null); RC=$?
  B=$(PLAUD_TIMEOUT=2 BRIEF_SECTIONS=" recap " zsh "$TOOL/bedtime-collect.sh" --dry-run 2>/dev/null); RC=$((RC+$?)); }
NOWMS=$(( $(date +%s) * 1000 ))
fakeplaud "cat <<'J'
{\"schema_version\": 1, \"recordings\": [{\"file_id\": \"f1\", \"name\": \"Call with\\nthe bank\", \"created_at_ms\": $NOWMS, \"duration_ms\": 720000}], \"next_cursor\": null}
J"
plaudrun; chk "D both collects exit 0" [ $RC -eq 0 -a -s "$M" -a -s "$B" ]
for f in "$M" "$B"; do chk "D the recording is one line, with its length" grep -qE '^- [0-9]{2}:[0-9]{2} Call with the bank \(12 min\)$' "$f"; done
chk "D the command of the official tool" [ "$(grep -cE '^recordings list --json --start-date [0-9]{13} --end-date [0-9]{13} --limit 16$' "$T/plaud.args")" = 2 ]
rm -rf "${M:h}" "${B:h}"
# seventeen recordings, the first one's title with half an emoji in it: fifteen lines, then one that says there are more
rows=""; for i in {1..17}; do rows+="${rows:+,}{\"name\": \"Note \\\\ud83d $i\", \"created_at_ms\": $NOWMS}"; done
print -r -- "{\"recordings\": [${rows//\\\\/\\}]}" > "$T/plaud.json"; fakeplaud "cat $T/plaud.json"; plaudrun
for f in "$M" "$B"; do chk "D more than fifteen: fifteen, and a line that says so" [ "$(grep -cE '^- [0-9]{2}:[0-9]{2} Note \? [0-9]+$' "$f")$(grep -c '^- (more recordings are not listed here)$' "$f")" = 151 ]; done
not "D a broken title: no title in hooks.log" grep -q Note "$LOG"; rm -rf "${M:h}" "${B:h}"
plaudbad() {  # plaudbad <name> <script> <reason in hooks.log, "" = none>
  fakeplaud "$2"; plaudrun; chk "D $1: both collects exit 0" [ $RC -eq 0 -a -s "$M" -a -s "$B" ]
  not "D $1: nothing of it in the brief" grep -qiE 'plaud|UNSUPPORTED|Traceback|refused' "$M" "$B"
  if [ -n "$3" ]; then chk "D $1: the reason in hooks.log, twice" [ "$(grep -cF "$3" "$LOG")" = 2 ]; else not "D $1: no line in hooks.log" grep -q plaud "$LOG"; fi
  rm -rf "${M:h}" "${B:h}"; }
plaudbad "no recording" "echo '{\"recordings\": []}'" ""
plaudbad "refused on stderr" "echo '[UNSUPPORTED] plaud is not available' >&2; exit 1" "refused: UNSUPPORTED"
plaudbad "refused on stdout" "echo '[AUTH_FAILED] Run plaud login'; exit 3" "refused: AUTH_FAILED"
plaudbad "words in place of JSON, exit 0" "echo 'plaud: a new version is out'" "answer not understood"
plaudbad "another shape" "echo '{\"recordings\": [{\"name\": \"plaud\"}]}'" "answer not understood"
plaudbad "no answer" "sleep 20" "no answer in 2 s"

print "== E. the calendar and the mails: an error of the program that reads them is never in the inputs"
asked() { : > "$LOG"
  M=$(BRIEF_SECTIONS=" agenda " zsh "$TOOL/briefing-collect.sh" --dry-run 2>/dev/null); RC=$?
  B=$(BRIEF_SECTIONS=" tomorrow " zsh "$TOOL/bedtime-collect.sh" --dry-run 2>/dev/null); RC=$((RC+$?)); }
prog plaud "echo '{\"recordings\": []}'"
prog claude "echo '10:00 Dentist'; echo 'a warning' >&2"; asked
chk "E claude answers: its answer in both" [ $RC -eq 0 -a "$(cat "$M" "$B" | grep -c '^10:00 Dentist$')" = 2 ]
not "E claude answers: its warnings in none" grep -q 'a warning' "$M" "$B"
chk "E claude answers: its warnings in errors.log" [ "$(cat "${M:h}/errors.log" "${B:h}/errors.log" | grep -c '^a warning$')" = 2 ]; rm -rf "${M:h}" "${B:h}"
prog claude "echo 'Not logged in · Please run /login'; exit 1"; asked
chk "E claude signed out: NOT_READ in both" [ $RC -eq 0 -a "$(cat "$M" "$B" | grep -c '^NOT_READ')" = 2 ]
not "E claude signed out: its words in none" grep -q 'login' "$M" "$B"
chk "E claude signed out: the reason in hooks.log, twice" [ "$(grep -c 'tool:claude missing no answer (exit 1)' "$LOG")" = 2 ]; rm -rf "${M:h}" "${B:h}"
prog claude 'case "$2" in *NO_CALENDAR*NO_MAILS*) echo NO_CALENDAR; echo NO_MAILS ;; *) echo "the connector failed to connect" ;; esac'; asked
chk "E no connector: both collects ask for the two fixed words" [ $RC -eq 0 -a "$(cat "$M" "$B" | grep -cE '^NO_(CALENDAR|MAILS)$')" = 4 ]; rm -rf "${M:h}" "${B:h}"
prog claude "sleep 20; echo late"; export ALTA_COLLECT_LIMIT=1; asked; unset ALTA_COLLECT_LIMIT
chk "E claude does not answer: stopped, NOT_READ in both, exit 124 in hooks.log" [ $RC -eq 0 -a "$(cat "$M" "$B" | grep -c '^NOT_READ')$(grep -c 'exit 124' "$LOG")" = 22 ]; rm -rf "${M:h}" "${B:h}"
prog alta-google 'exit 0'; asked
chk "E alta-google has nothing: none, not NOT_READ" [ $RC -eq 0 -a "$(cat "$M" "$B" | grep -c '^none$')" -ge 4 -a "$(cat "$M" "$B" | grep -c '^NOT_READ')" = 0 ]; rm -rf "${M:h}" "${B:h}"
prog alta-google '[ "$1" = status ] && exit 0; echo "error: token expired"; echo Traceback >&2; exit 2'; asked
chk "E alta-google fails: NOT_READ for the calendar and the mails" [ $RC -eq 0 -a "$(cat "$M" "$B" | grep -c '^NOT_READ')" = 4 ]
not "E alta-google fails: its words in none" grep -qE 'token expired|Traceback' "$M" "$B"; rm -rf "${M:h}" "${B:h}"
print "briefing selftest: $P/$((P+F)) passed"
[ $F -eq 0 ]
