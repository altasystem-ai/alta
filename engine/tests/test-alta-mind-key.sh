#!/bin/zsh
# Selftest of scripts/brain/alta-mind-key: the API key of a cloud mind (gemini), kept as the line GEMINI_API_KEY= of
# OpenClaw's ~/.openclaw/.env, mode 600, every other line kept; `status` by exit code only. A temporary HOME, fake
# keys only.
# usage: zsh engine/tests/test-alta-mind-key.sh   -> exit 0 when every case passes
set -u
E=${0:A:h:h}
K=$E/scripts/brain/alta-mind-key
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-mind-key.XXXXXX")
trap 'rm -rf "$T"' EXIT
pass=0 failn=0
t() { if [[ $2 == 0 ]]; then print -r -- "OK   $1"; (( pass++ )); else print -r -- "FAIL $1${3:+ :: $3}"; (( failn++ )); fi }
ok() { "$@" >/dev/null 2>&1; print -n $?; }
mode() { stat -c %a "$1" 2>/dev/null || stat -f %Lp "$1"; }
KEY=AIzaMindKeyTest-$(printf 'q%.0s' {1..23})
KEY2=AIzaMindKeyTwo_$(printf 'v%.0s' {1..24})

export HOME=$T/home
mkdir -p $HOME
F=$HOME/.openclaw/.env

# usage: exactly two arguments, a known command; the key never comes as an argument
for args in "" "set" "set gemini extra" "get gemini"; do
  out=$("$K" ${=args} </dev/null 2>&1); rc=$?
  t "usage refused: '${args}' -> exit 2" $(( rc != 2 )) "$rc $out"
done
# an unknown provider: exit 2 with a message naming the known ones
for p in mistral openai; do
  out=$(print -r -- "$KEY" | "$K" set $p 2>&1); rc=$?
  t "unknown provider '$p' -> exit 2, says so" $(( rc != 2 )) "$rc $out"
  [[ $out == *gemini* && $out != *$KEY* ]]; t "unknown provider '$p': the message names gemini, not the key" $?
done
t "status of an unknown provider -> exit 2" $(( $(ok "$K" status cohere) != 2 ))
[[ ! -e $F ]]; t "nothing written by a refused call" $?

# status with no file: 1, nothing printed
out=$("$K" status gemini 2>&1); rc=$?
t "status, no .env: exit 1, prints nothing" $(( rc != 1 || ${#out} != 0 )) "$rc $out"

# set before OpenClaw exists: the file is created with the line only, folder 700, file 600
out=$(print -r -- "  $KEY  " | "$K" set gemini 2>&1); rc=$?
t "set gemini before OpenClaw: exit 0" $(( rc != 0 )) "$rc $out"
[[ $out != *$KEY* ]]; t "set: the key is not in the output" $?
t "set: .env mode 600, .openclaw mode 700" $(( $(mode $F) != 600 || $(mode $HOME/.openclaw) != 700 )) "$(mode $F) $(mode $HOME/.openclaw)"
[[ $(<$F) == "GEMINI_API_KEY=$KEY" ]]; t "set: the file holds the line only, the key trimmed" $?

out=$("$K" status gemini 2>&1); rc=$?
t "status gemini after set: exit 0, prints nothing" $(( rc != 0 || ${#out} != 0 )) "$rc $out"

# set on an existing .env: every other line kept in place, the old key replaced, one line only
print -r -- $'# OpenClaw\nGBRAIN_TOKEN=abc123\nexport GEMINI_API_KEY=old\nOTHER=1\nGEMINI_API_KEY=older' > $F
chmod 644 $F
print -r -- "$KEY2" | "$K" set gemini >/dev/null 2>&1; rc=$?
[[ $(<$F) == $'# OpenClaw\nGBRAIN_TOKEN=abc123\nGEMINI_API_KEY='$KEY2$'\nOTHER=1' ]]
t "set on an existing .env: exit $rc, other lines kept, one key line" $(( rc != 0 || $? != 0 )) "$(<$F)"
t "set: the file is mode 600 again" $(( $(mode $F) != 600 )) "$(mode $F)"
ls $HOME/.openclaw | grep -q tmp; t "no temporary file left" $(( $? == 0 ))

# a file with no trailing newline: the key line is added after the last line
print -rn -- "A=1" > $F
print -r -- "$KEY" | "$K" set gemini >/dev/null 2>&1
[[ $(<$F) == $'A=1\nGEMINI_API_KEY='$KEY ]]; t "set on a file with no final newline: line added after it" $?

# refused keys: nothing written
cp $F $T/before
for bad in "" "short" "has a space inside it, so not a key" "$(printf 'x%.0s' {1..201})" 'AIzaWithAQuote"$(whoami)xxxxxxx' "AIza#comment-is-not-a-key-ok"; do
  print -r -- "$bad" | "$K" set gemini >/dev/null 2>&1; rc=$?
  t "set refuses '${bad[1,24]}' -> exit 1" $(( rc != 1 ))
done
printf '%s\n%s\n' "$KEY" "$KEY2" | "$K" set gemini >/dev/null 2>&1; rc=$?
t "set refuses two lines -> exit 1" $(( rc != 1 ))
cmp -s $F $T/before; t "refused keys wrote nothing" $?
printf '%s\r\n' "$KEY2" | "$K" set gemini >/dev/null 2>&1; rc=$?
grep -qx "GEMINI_API_KEY=$KEY2" $F; t "set takes a key typed with CRLF, without the CR" $(( rc != 0 || $? != 0 ))

# status: an empty value is no key
for empty in "GEMINI_API_KEY=" 'GEMINI_API_KEY=""' "GEMINI_API_KEY=   " "# GEMINI_API_KEY=$KEY" "XGEMINI_API_KEY=$KEY"; do
  print -r -- "$empty" > $F
  t "status with '${empty[1,30]}': exit 1" $(( $(ok "$K" status gemini) != 1 ))
done
print -r -- "  export GEMINI_API_KEY='$KEY'" > $F
t "status with an exported, quoted key: exit 0" $(( $(ok "$K" status gemini) != 0 ))

# the runtime's home comes from engine/lib/alta_runtime.py: a profile, the server's ALTA_RUNTIME_HOME, a linked script
print -r -- "$KEY" | ALTA_RUNTIME_PROFILE=work "$K" set gemini >/dev/null 2>&1; rc=$?
grep -qx "GEMINI_API_KEY=$KEY" $HOME/.openclaw-work/.env 2>/dev/null; t "a profile: the key goes to ~/.openclaw-work/.env" $(( rc != 0 || $? != 0 )) "$rc"
t "status with the profile: exit 0" $(( $(ALTA_RUNTIME_PROFILE=work ok "$K" status gemini) != 0 ))
print -r -- "$KEY" | ALTA_RUNTIME_HOME=$T/rh "$K" set gemini >/dev/null 2>&1
grep -qx "GEMINI_API_KEY=$KEY" $T/rh/.env 2>/dev/null; t "ALTA_RUNTIME_HOME: the key goes to its .env" $?
mkdir -p $T/bin && ln -s $K $T/bin/alta-mind-key
rm -f $F
print -r -- "$KEY" | $T/bin/alta-mind-key set gemini >/dev/null 2>&1; rc=$?
grep -qx "GEMINI_API_KEY=$KEY" $F 2>/dev/null; t "run through a link (~/.local/bin): the engine's library is found" $(( rc != 0 || $? != 0 )) "$rc"

# the key is never in an argv: only shell builtins see it
! grep -nE '^[^#]*(grep|cat|mv|chmod|mkdir|sed|awk|python|perl)[^|]*\$key' $K; t "the key reaches no external program" $?

# live: the provider is asked with the key on curl's standard input, never in its arguments (a fake curl)
B=$T/bin; mkdir -p $B
print -r -- '#!/bin/bash
printf "%s\n" "$*" >"$FAKE_DIR/argv"; cat >"$FAKE_DIR/stdin"; printf %s "$FAKE_CODE"' >$B/curl; chmod +x $B/curl
live() { FAKE_DIR=$T FAKE_CODE=$1 PATH=$B:$PATH "$K" live $2 2>$T/err; print -r -- "rc=$?"; }
print -r -- "export GEMINI_API_KEY=\"$KEY\"" >$F
[[ $(live 200 gemini) == $'accepted\nrc=0' ]]; t "live: a key Google accepts" $?
grep -qF "x-goog-api-key: $KEY\"" $T/stdin && ! grep -qF "$KEY" $T/argv; t "live: the key on standard input only, without its quotes" $?
[[ $(live 400 gemini) == "rc=1" && $(live 401 gemini) == "rc=1" ]] && ! grep -qF "$KEY" $T/err; t "live: a refused key, exit 1, the key not printed" $?
[[ $(live 000 gemini) == "rc=3" ]]; t "live: Google not reached, exit 3" $?
rm -f $F $T/argv
[[ $(live 200 gemini) == "rc=1" && ! -e $T/argv ]]; t "live with no key: exit 1, nobody asked" $?

print "alta-mind-key: $pass passed, $failn failed"
(( failn == 0 ))
