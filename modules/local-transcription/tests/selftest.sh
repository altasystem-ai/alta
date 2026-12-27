#!/bin/zsh
# tests/selftest.sh: install.sh and check.sh in a temp HOME, the model from a local file (file://), a fake whisper-cli
# (no network, never touches the real ~/.local).
set -uo pipefail
ROOT=${0:A:h:h}
T=$(mktemp -d /tmp/local-transcription-selftest.XXXXXX); T=${T:A}
trap 'rm -rf $T' EXIT
GIT0=$(git -C $ROOT status --porcelain --untracked-files=all -- . 2>/dev/null)
cd $T
pass=0; failn=0
t() { local name=$1; shift; if "$@" >$T/out 2>&1; then pass=$((pass+1)); print "ok   $name"; else failn=$((failn+1)); print "FAIL $name"; sed 's/^/     /' $T/out; fi }
not() { ! "$@"; }
H=$T/home; mkdir -p $H; F=$T/fakebin; mkdir -p $F
print -r -- "#!/bin/sh
exit 0" > $F/whisper-cli; chmod +x $F/whisper-cli
print 'fake whisper model' > $T/model.src
SHA=$(shasum -a 256 $T/model.src | cut -d' ' -f1)
M=$H/.local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin
ENVS=(HOME=$H PATH=$F:/usr/bin:/bin ALTA_WHISPER_URL=file://$T/model.src ALTA_WHISPER_SHA=$SHA)
inst() { env $ENVS "$@" zsh $ROOT/scripts/install.sh $INSTARGS; }
chk() { env $ENVS zsh $ROOT/scripts/check.sh "$@"; }
INSTARGS=(--dry-run)

t "check before install: FAIL, the model is missing" not chk
t "dry run writes nothing" sh -c "$(print -r -- env $ENVS zsh $ROOT/scripts/install.sh --dry-run) | grep -q DOWNLOAD && [ ! -e $H/.local ]"
INSTARGS=()
t "a model with the wrong sha256 is never used (set aside)" sh -c "$(print -r -- env $ENVS ALTA_WHISPER_SHA=$(printf '0%.0s' {1..64}) zsh $ROOT/scripts/install.sh); [ \$? -eq 1 ] && [ ! -e $M ] && [ -e $M.part.bad ]"
t "install: the model downloaded, checked, with its SOURCE.md" sh -c "$(print -r -- env $ENVS zsh $ROOT/scripts/install.sh) | grep -q 'OK local transcription' && cmp -s $M $T/model.src && grep -q 'published 2024-10-29' ${M:h}/SOURCE.md && grep -q 'file://$T/model.src' ${M:h}/SOURCE.md"
t "check after install: no FAIL" chk
t "check --install-only: no FAIL" chk --install-only
t "rerun: nothing downloaded again" sh -c "$(print -r -- env $ENVS zsh $ROOT/scripts/install.sh) | grep -q 'KEEP voice model'"
mv $M $T/model.kept
print -r -- 'zmodload zsh/system; zsystem flock $1; print held > $2; sleep 3; mv $3 $4' > $T/holder.zsh
zsh $T/holder.zsh $M.lock $T/held $T/model.kept $M & while [[ ! -e $T/held ]]; do sleep 0.1; done
waited() { local o=$(env $ENVS ALTA_DOWNLOAD_POLL=1 zsh $ROOT/scripts/install.sh); [[ $o == *"downloading the voice model: "*KEEP* && $o != *DOWNLOAD* ]]; }
t "a download already going is waited for, never started twice" waited
wait
rm ${M:h}/SOURCE.md
t "a model already there without SOURCE.md gets one" sh -c "$(print -r -- env $ENVS zsh $ROOT/scripts/install.sh) | grep -q WROTE && [ -f ${M:h}/SOURCE.md ]"
print 'changed' >> $M
t "check: a model that changed is a FAIL" not chk
t "check without whisper-cli: FAIL" not env HOME=$H PATH=/usr/bin:/bin ALTA_WHISPER_SHA=$SHA zsh $ROOT/scripts/check.sh
t "the URL is pinned to a commit, never a moving branch" sh -c "grep -Eq '^LT_REV=[0-9a-f]{40}' $ROOT/lib.sh && ! grep -q '/resolve/main/' $ROOT/lib.sh"
t "install writes no runtime setting" sh -c "! grep -Eq 'openclaw|tools\.media' $ROOT/scripts/install.sh $ROOT/lib.sh"
t "the checkout is unchanged" test "$(git -C $ROOT status --porcelain --untracked-files=all -- . 2>/dev/null)" = "$GIT0"
print "selftest local-transcription: $pass passed, $failn failed"
(( failn == 0 ))
