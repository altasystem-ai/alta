#!/bin/zsh
# tests/selftest.sh: install.sh and check.sh in a temp HOME, the model from a local file (file://), a fake uv that makes
# a fake Python (no network, never touches the real ~/.local).
set -uo pipefail
ROOT=${0:A:h:h}
T=$(mktemp -d /tmp/owner-voice-selftest.XXXXXX); T=${T:A}
trap 'rm -rf $T' EXIT
cd $T
pass=0; failn=0
t() { local name=$1; shift; if "$@" >$T/out 2>&1; then pass=$((pass+1)); print "ok   $name"; else failn=$((failn+1)); print "FAIL $name"; sed 's/^/     /' $T/out; fi }
not() { ! "$@"; }
has() { local want=$1; shift; local o=$("$@" 2>&1); [[ $o == *"$want"* ]] || { print -r -- "$o"; return 1; } }
H=$T/home; F=$T/fakebin; mkdir -p $H $F
# uv venv … <dir> makes <dir>/bin/python, which says what it was asked to run; uv pip does nothing.
cat > $F/uv <<'EOF'
#!/bin/sh
[ "$1" = venv ] || exit 0
for d; do :; done
mkdir -p "$d/bin"; printf '#!/bin/sh\necho "ran $*"\n' > "$d/bin/python"; chmod +x "$d/bin/python"
EOF
print '#!/bin/sh' > $F/ffmpeg; chmod +x $F/uv $F/ffmpeg
print 'fake voice model' > $T/model.src
SHA=$(shasum -a 256 $T/model.src | cut -d' ' -f1)
source $ROOT/lib.sh
M=$H/.local/share/alta/models/speaker/$OV_MODEL
ENVS=(HOME=$H PATH=$F:$PATH ALTA_UV=$F/uv ALTA_OWNER_VOICE_URL=file://$T/model.src ALTA_OWNER_VOICE_SHA=$SHA)
inst() { env $ENVS zsh $ROOT/scripts/install.sh "$@"; }
chk() { env $ENVS zsh $ROOT/scripts/check.sh "$@"; }
bad() { env $ENVS ALTA_OWNER_VOICE_SHA=$(printf "0%.0s" {1..64}) zsh $ROOT/scripts/install.sh; [[ $? -eq 1 && ! -e $M && -e $M.part.bad ]]; }

t "check before install: FAIL" not chk
t "dry run says what it would do" has "DOWNLOAD model" inst --dry-run
t "dry run writes nothing" test ! -e $H/.local
t "a model with the wrong sha256 is never used (set aside)" bad
t "install" has "OK owner-voice" inst
t "the model is there, with its source" sh -c "cmp -s '$M' '$T/model.src' && grep -q Apache-2.0 '${M:h}/SOURCE.md'"
t "check after install: no FAIL" chk --install-only
t "again: nothing downloaded or installed" has "KEEP model" inst
t "the command starts the program with the module's own Python, apart from any other" has "ran -I $ROOT/owner_voice.py status" env $ENVS $H/.local/bin/owner-voice status
rm $H/.local/bin/owner-voice; print mine > $H/.local/bin/owner-voice
t "a file in the way of the command is archived" sh -c "$(print -r -- env $ENVS zsh $ROOT/scripts/install.sh) >/dev/null && grep -rqx mine '$H/.local/share/archive'"
print changed >> $M
t "check: a model that changed is a FAIL" not chk
t "a missing uv is said" has "uv is missing" env $ENVS ALTA_UV=$T/none zsh $ROOT/scripts/install.sh
# The sound itself, with a Python that has numpy (ALTA_TEST_PYTHON, else python3); without one, said and not run.
PY=${ALTA_TEST_PYTHON:-python3}
if $PY -c 'import numpy' 2>/dev/null; then
  t "a passage of any length is read, from nothing to half a second" $PY -c "
import sys; sys.path.insert(0, '$ROOT')
import numpy as np, owner_voice as o
for n in range(0, 8001, 40): o.speech(np.random.default_rng(n).normal(0, .1, n).astype('float32'))"
else print "skip the sound: no numpy here"; fi
print "selftest owner-voice: $pass passed, $failn failed"
(( failn == 0 ))
