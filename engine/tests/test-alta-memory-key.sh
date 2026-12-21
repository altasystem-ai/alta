#!/bin/zsh
# Selftest of scripts/brain/alta-memory-key: the key of a cloud embeddings provider (openai, voyage), kept in gbrain's
# own config file, mode 600, every other key kept; `status` by exit code only. A temporary HOME, fake keys only.
# usage: zsh engine/tests/test-alta-memory-key.sh   -> exit 0 when every case passes
set -u
E=${0:A:h:h}
K=$E/scripts/brain/alta-memory-key
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-memory-key.XXXXXX")
trap 'rm -rf "$T"' EXIT
pass=0 failn=0
t() { if [[ $2 == 0 ]]; then print -r -- "OK   $1"; (( pass++ )); else print -r -- "FAIL $1${3:+ :: $3}"; (( failn++ )); fi }
ok() { "$@" >/dev/null 2>&1; print -n $?; }
mode() { stat -c %a "$1" 2>/dev/null || stat -f %Lp "$1"; }
KEY=sk-memkeytest-$(printf 'q%.0s' {1..30})
KEY2=pa-memkeytest-$(printf 'v%.0s' {1..30})

export HOME=$T/home GBRAIN_HOME=
mkdir -p $HOME
CF=$HOME/.gbrain/config.json

# usage: exactly two arguments, a known command and provider; the key never comes as an argument
for args in "" "set" "set openai extra" "get openai" "set mistral" "status cohere"; do
  out=$("$K" ${=args} </dev/null 2>&1); rc=$?
  t "usage refused: '${args}' -> exit 2" $(( rc != 2 )) "$rc $out"
done

# status with no config file: 1, nothing printed
out=$("$K" status openai 2>&1); rc=$?
t "status, no config file: exit 1, prints nothing" $(( rc != 1 || ${#out} != 0 )) "$rc $out"

# set before the brain exists: the file is created with the key only, folder 700, file 600
out=$(print -r -- "$KEY" | "$K" set openai 2>&1); rc=$?
t "set openai before the brain: exit 0, the key never printed" $(( rc != 0 )) "$rc $out"
[[ $out != *$KEY* ]]; t "set: the key is not in the output" $?
t "set: config.json mode 600, .gbrain mode 700" $(( $(mode $CF) != 600 || $(mode $HOME/.gbrain) != 700 )) "$(mode $CF) $(mode $HOME/.gbrain)"
python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); sys.exit(0 if d == {"openai_api_key": sys.argv[2]} else 1)' $CF $KEY
t "set: the file holds openai_api_key only" $?

# status: exit 0 for the provider set, 1 for the other; never prints
out=$("$K" status openai 2>&1); rc=$?
t "status openai after set: exit 0, prints nothing" $(( rc != 0 || ${#out} != 0 )) "$rc $out"
t "status voyage: exit 1" $(( $(ok "$K" status voyage) != 1 ))

# set on an existing brain config: every other key kept, the file still 600
print -r -- '{"engine": "postgres", "database_url": "postgresql://u@127.0.0.1:5432/gbrain", "openai_api_key": "old"}' > $CF
chmod 644 $CF
print -r -- "$KEY2" | "$K" set voyage >/dev/null 2>&1; rc=$?
python3 -I -c '
import json, sys
d = json.load(open(sys.argv[1]))
sys.exit(0 if d.get("engine") == "postgres" and d.get("database_url", "").startswith("postgresql://") and d.get("openai_api_key") == "old" and d.get("voyage_api_key") == sys.argv[2] else 1)' $CF $KEY2
t "set voyage on a brain config: exit $rc, other keys kept" $(( rc != 0 || $? != 0 ))
t "set: the file is mode 600 again" $(( $(mode $CF) != 600 )) "$(mode $CF)"
t "status voyage after set: exit 0" $(( $(ok "$K" status voyage) != 0 ))

# refused keys: nothing written
cp $CF $T/before.json
for bad in "" "short" "has a space inside it, so not a key" "$(printf 'x%.0s' {1..201})"; do
  print -r -- "$bad" | "$K" set openai >/dev/null 2>&1; rc=$?
  t "set refuses '${bad[1,24]}' -> exit 1" $(( rc != 1 ))
done
printf '%s\n%s\n' "$KEY" "$KEY2" | "$K" set openai >/dev/null 2>&1; rc=$?
t "set refuses two lines -> exit 1" $(( rc != 1 ))
cmp -s $CF $T/before.json; t "refused keys wrote nothing" $?
printf '%s\r\n' "$KEY" | "$K" set openai >/dev/null 2>&1; rc=$?
python3 -I -c 'import json,sys; sys.exit(0 if json.load(open(sys.argv[1]))["openai_api_key"] == sys.argv[2] else 1)' $CF $KEY
t "set takes a key typed with CRLF, without the CR" $(( rc != 0 || $? != 0 ))

# a config file that is not JSON: left as it is, exit 3
print -r -- "not json" > $CF
print -r -- "$KEY" | "$K" set openai >/dev/null 2>&1; rc=$?
t "set on a broken config file: exit 3, left as it is" $(( rc != 3 )) "$rc"
[[ $(<$CF) == "not json" ]]; t "the broken file is untouched" $?
t "status on a broken config file: exit 1" $(( $(ok "$K" status openai) != 1 ))

# GBRAIN_HOME moves the file, as gbrain does
GBRAIN_HOME=$T/gh; mkdir -p $GBRAIN_HOME
print -r -- "$KEY" | GBRAIN_HOME=$GBRAIN_HOME "$K" set openai >/dev/null 2>&1
[[ -f $T/gh/.gbrain/config.json ]]; t "GBRAIN_HOME: the key goes to \$GBRAIN_HOME/.gbrain/config.json" $?
GBRAIN_HOME=

# with no Python (a Mac before the install): Perl does the same
if perl -MJSON::PP -e 1 2>/dev/null; then
  N=$T/nopy; mkdir -p $N
  for c in bash cat mkdir uname perl; do ln -s "$(whence -p $c)" $N/$c; done
  rm -f $CF
  print -r -- "$KEY" | PATH=$N "$K" set openai >/dev/null 2>&1; rc=$?
  t "no Python: set exits 0, file mode 600" $(( rc != 0 || $(mode $CF) != 600 )) "$rc"
  PATH=$N "$K" status openai >/dev/null 2>&1; a=$?
  PATH=$N "$K" status voyage >/dev/null 2>&1; b=$?
  t "no Python: status openai 0, voyage 1" $(( a != 0 || b != 1 )) "$a $b"
  print -r -- '{"engine": "postgres", "port": 5432, "deep": {"on": true}}' > $CF
  print -r -- "$KEY2" | PATH=$N "$K" set voyage >/dev/null 2>&1
  python3 -I -c '
import json, sys
d = json.load(open(sys.argv[1]))
sys.exit(0 if d == {"engine": "postgres", "port": 5432, "deep": {"on": True}, "voyage_api_key": sys.argv[2]} else 1)' $CF $KEY2
  t "no Python: every other key kept as it was" $?
  print -r -- "not json" > $CF
  print -r -- "$KEY" | PATH=$N "$K" set openai >/dev/null 2>&1; rc=$?
  t "no Python: a broken config file is left as it is, exit 3" $(( rc != 3 )) "$rc"
fi

# live: the provider is asked with the key on curl's standard input, never in its arguments (a fake curl)
B=$T/bin; mkdir -p $B
print -r -- '#!/bin/bash
printf "%s\n" "$*" >"$FAKE_DIR/argv"; cat >"$FAKE_DIR/stdin"; printf %s "$FAKE_CODE"' >$B/curl; chmod +x $B/curl
live() { FAKE_DIR=$T FAKE_CODE=$1 PATH=$B:$PATH "$K" live $2 2>$T/err; print -r -- "rc=$?"; }
rm -f $CF
[[ $(live 200 openai) == "rc=1" && ! -e $T/argv ]]; t "live with no key: exit 1, nobody asked" $?
print -r -- "$KEY" | "$K" set openai >/dev/null; print -r -- "$KEY2" | "$K" set voyage >/dev/null
[[ $(live 200 openai) == $'accepted\nrc=0' ]]; t "live: a key OpenAI accepts" $?
grep -qF "Bearer $KEY" $T/stdin && ! grep -qF "$KEY" $T/argv; t "live: the key on standard input only" $?
[[ $(live 200 voyage) == $'accepted\nrc=0' ]] && grep -qF "Bearer $KEY2" $T/stdin && grep -q api.voyageai.com $T/argv; t "live: Voyage is asked with its own key" $?
[[ $(live 401 openai) == "rc=1" ]] && ! grep -qF "$KEY" $T/err; t "live: a refused key, exit 1, the key not printed" $?
[[ $(live 000 openai) == "rc=3" && $(live 500 openai) == "rc=3" ]]; t "live: the provider not reached, exit 3" $?

# the key is never in an argv: the Python child gets the path and the field name only
grep -q '"$key"' $K && ! grep -qE '(PY|PERL)"[^|]*\$key' $K; t "the script hands the key to python or perl on its standard input only" $?

print "alta-memory-key: $pass passed, $failn failed"
(( failn == 0 ))
