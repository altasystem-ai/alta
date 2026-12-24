#!/bin/zsh
# Selftest of scripts/brain/alta-voice-key: the API key of an online voice (elevenlabs), kept in a file of its own, mode
# 600; `status` by exit code only, `live` with the key on curl's standard input. A temporary HOME, fake keys only.
# usage: zsh engine/tests/test-alta-voice-key.sh   -> exit 0 when every case passes
set -u
E=${0:A:h:h}
K=$E/scripts/brain/alta-voice-key
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-voice-key.XXXXXX")
trap 'rm -rf "$T"' EXIT
pass=0 failn=0
t() { if [[ $2 == 0 ]]; then print -r -- "OK   $1"; (( pass++ )); else print -r -- "FAIL $1${3:+ :: $3}"; (( failn++ )); fi }
ok() { "$@" >/dev/null 2>&1; print -n $?; }
mode() { stat -c %a "$1" 2>/dev/null || stat -f %Lp "$1"; }
KEY=sk_voiceKeyTest$(printf 'q%.0s' {1..30})
KEY2=sk_voiceKeyTwo$(printf 'v%.0s' {1..30})
export HOME=$T/home
unset XDG_CONFIG_HOME
mkdir -p $HOME
F=$HOME/.config/alta/voice/elevenlabs.key

for args in "" "set" "set elevenlabs extra" "get elevenlabs" "set openai"; do
  out=$(print -r -- "$KEY" | "$K" ${=args} 2>&1); rc=$?
  t "usage refused: '${args}' -> exit 2" $(( rc != 2 )) "$rc $out"
done
out=$("$K" status elevenlabs 2>&1); rc=$?
t "status, no key: exit 1, prints nothing" $(( rc != 1 || ${#out} != 0 )) "$rc $out"
out=$(print -r -- "  $KEY  " | "$K" set elevenlabs 2>&1); rc=$?
[[ $rc == 0 && $out != *$KEY* ]]; t "set: exit 0, the key is not in the output" $? "$rc"
t "set: file 600, folder 700" $(( $(mode $F) != 600 || $(mode ${F:h}) != 700 ))
[[ $(<$F) == $KEY ]]; t "set: the key trimmed, alone in the file" $?
out=$("$K" status elevenlabs 2>&1); rc=$?
t "status after set: exit 0, prints nothing" $(( rc != 0 || ${#out} != 0 )) "$rc $out"
for bad in "" "short" "has a space inside it, so not a key" "$(printf 'x%.0s' {1..201})" 'sk_WithAQuote"$(whoami)xxxxxxx'; do
  print -r -- "$bad" | "$K" set elevenlabs >/dev/null 2>&1; rc=$?
  t "set refuses '${bad[1,24]}' -> exit 1" $(( rc != 1 ))
done
printf '%s\n%s\n' "$KEY2" "$KEY2" | "$K" set elevenlabs >/dev/null 2>&1; rc=$?
[[ $rc == 1 && $(<$F) == $KEY ]]; t "two lines refused, the key kept is untouched" $?
printf '%s\r\n' "$KEY2" | "$K" set elevenlabs >/dev/null 2>&1
[[ $(<$F) == $KEY2 ]]; t "a key typed with CRLF replaces the other, without the CR" $?
[[ $(ls ${F:h}) == elevenlabs.key ]]; t "no temporary file left" $?
! grep -nE '^[^#]*(grep|cat|mv|chmod|mkdir|sed|awk|python|perl)[^|]*\$key"' $K; t "the key reaches no external program's arguments" $?

B=$T/bin; mkdir -p $B
print -r -- '#!/bin/bash
printf "%s\n" "$*" >"$FAKE_DIR/argv"; cat >"$FAKE_DIR/stdin"; printf "%s\n%s" "${FAKE_BODY:-}" "$FAKE_CODE"' >$B/curl; chmod +x $B/curl
live() { FAKE_DIR=$T FAKE_CODE=$1 FAKE_BODY=${2:-} PATH=$B:$PATH "$K" live elevenlabs 2>$T/err; print -r -- "rc=$?"; }
[[ $(live 200) == $'accepted\nrc=0' ]]; t "live: an accepted key" $?
grep -qF "xi-api-key: $KEY2" $T/stdin && ! grep -qF "$KEY2" $T/argv; t "live: the key on standard input only" $?
[[ $(live 401 '{"detail":{"status":"missing_permissions"}}') == $'accepted\nrc=0' ]]; t "live: a key limited to some permissions is accepted" $?
[[ $(live 401 '{"detail":{"status":"invalid_api_key"}}') == "rc=1" ]] && ! grep -qF "$KEY2" $T/err; t "live: a refused key, exit 1, not printed" $?
[[ $(live 000) == "rc=3" ]]; t "live: not reached, exit 3" $?
rm -f $F $T/argv
[[ $(live 200) == "rc=1" && ! -e $T/argv ]]; t "live with no key: exit 1, nobody asked" $?

print "alta-voice-key: $pass passed, $failn failed"
(( failn == 0 ))
