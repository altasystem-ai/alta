#!/bin/zsh
# guard-selftest.sh: offline self-test of the two day-1 blocks of plan foundation step 1.6.
#   A. OS repo private/ block: hooks/pre-push refuses a push carrying a path under private/, hooks/pre-commit refuses
#      a staged private/ path, a clean push passes.
#   B. agent-precommit.sh --scan-text --engine-paths: documented Engine layout paths pass, real owner/instance values
#      (dated or named memory files, concrete data kinds, store paths, e-mail, keyword) are still refused.
# Only temp repos, local bare remotes and fake data (fake keyword list). No network, nothing
# installed, nothing under ~ written except mktemp dirs (removed at exit). usage: scripts/checks/guard-selftest.sh [-v]
set -uo pipefail
ROOT=${0:A:h:h:h}
VERBOSE=${1:-}
T=$(mktemp -d "${TMPDIR:-/tmp}/guard-selftest.XXXXXX")
trap 'rm -rf "$T"' EXIT
pass=0; failn=0
ok()  { pass=$((pass+1)); [[ "$VERBOSE" == -v ]] && echo "PASS $*"; return 0; }
bad() { failn=$((failn+1)); echo "FAIL $*"; }
expect() { local want=$1 got=$2 what=$3; [[ "$want" == "$got" ]] && ok "$what" || bad "$what (want rc=$want, got rc=$got)"; }
export GIT_AUTHOR_NAME=selftest GIT_AUTHOR_EMAIL=selftest@example.invalid GIT_COMMITTER_NAME=selftest GIT_COMMITTER_EMAIL=selftest@example.invalid
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1

# ---------------------------------------------------------------- A. private/ path block
git init -q --bare "$T/remote.git"
git init -q -b main "$T/os"
cd "$T/os"
mkdir -p hooks scripts/checks
cp "$ROOT/hooks/pre-push" "$ROOT/hooks/pre-commit" hooks/
printf '#!/bin/sh\nexit 0\n' > scripts/checks/alta-os-check; chmod +x scripts/checks/alta-os-check hooks/*   # stub: only the private/ part is under test
printf 'private/\n' > .gitignore
git config core.hooksPath hooks
git remote add origin "$T/remote.git"
echo "clean content" > README.md
git add README.md .gitignore hooks scripts && git commit -qm "clean" || bad "A setup commit"
git push -q origin main 2>/dev/null; expect 0 $? "A1 clean push passes"

mkdir -p private && echo "fake private draft" > private/fake-note.md
git add -f private/fake-note.md
git commit -qm "try private" 2>/dev/null; expect 1 $? "A2 pre-commit refuses a staged private/ file"
git commit -q --no-verify -m "private via --no-verify" 2>/dev/null || bad "A3 setup (--no-verify commit)"
before=$(git --git-dir="$T/remote.git" rev-parse main)
git push -q origin main 2>/dev/null; expect 1 $? "A3 pre-push refuses a commit adding private/"
[[ "$(git --git-dir="$T/remote.git" rev-parse main)" == "$before" ]] && ok "A3 remote unchanged" || bad "A3 remote moved"

git rm -q --cached private/fake-note.md && git commit -q -m "untrack it again" 2>/dev/null; expect 0 $? "A3b pre-commit allows untracking a private/ file (no --no-verify)"
git push -q origin main 2>/dev/null; expect 1 $? "A4 removal on top does not help: history still carries private/"
git checkout -q -b feat/x "$before"
echo more >> README.md && git commit -qam "clean branch"
git push -q origin feat/x 2>/dev/null; expect 0 $? "A5 new clean branch passes"
git checkout -q -b feat/y main
git push -q origin feat/y 2>/dev/null; expect 1 $? "A6 new branch built on the private commit is refused"

# A name git quotes (an accent): the same refusals
git checkout -q -b feat/z "$before"
mkdir -p private && echo "fake" > "private/été.md" && git add -f "private/été.md"
git commit -qm "try private, accent" 2>/dev/null; expect 1 $? "A7 pre-commit refuses a private/ file with an accent in its name"
git commit -q --no-verify -m "accent via --no-verify" 2>/dev/null; git rm -q --cached "private/été.md"; git commit -q --no-verify -m "untrack it"
git push -q origin feat/z 2>/dev/null; expect 1 $? "A8 pre-push refuses a history that carried one"

KW="$T/fake-keywords.txt"
printf '# fake list for the self-test\nzebrafakeword\n' > "$KW"
export ALTA_PRIVACY_KEYWORDS="$KW"

# ---------------------------------------------------------------- B. --scan-text --engine-paths allowlist
SC="$ROOT/scripts/checks/agent-precommit.sh"
st() { print -r -- "$2" | zsh "$SC" --scan-text $1 c 2>/dev/null; echo $?; }   # $1 = flag (or ""), $2 = text
stc() { print -r -- "$2" | zsh "$SC" --scan-text $1 c 2>&1 >/dev/null; }        # categories printed
layout=$'| Rule file | `~/.openclaw/workspace/memory/<file>` | workspace |\n| Data | `~/alta_system/data_collection/<kind>/YYYY/YYYY-MM-DD/` | never in the repo |\nReports in `~/.openclaw/workspace/memory/reviewer-report-<date>.md`.\nNever modify `MEMORY.md`, `USER.md`; data in `data_collection/`.\nNever touch `rmapi`, `wacli`; rmapi/plaud/wacli stores.\nHome form: {{OWNER_HOME}}/.openclaw/workspace/memory/YYYY-MM-DD.md'
# Large input (card c909c9ad): grep -q on a pipe exited early and the SIGPIPE made the verdict nondeterministic.
big="$(head -c 400000 /dev/zero | tr '\0' x)"$'\n'"sk-""ant-abcdefghijklmnopqrstuv"
for i in 1 2 3; do expect 1 "$(st "" "$big")" "B0 large input: a secret after 400 KB is always found (run $i)"; done
# Secret patterns (salvaged from Engine kuro/2026-11-26-host-checks): sk- is anchored, JWTs and sk-proj- keys caught.
sk="sk"; dash="-"
expect 0 "$(st "" "task${dash}abcdefghijklmnopqrstuvwxyz0123456789ABCD and desk${dash}abcdefghijklmnopqrstuvwxyz0123456789")" "B0 task-/desk- words are not sk- keys"
expect 1 "$(st "" "key ${sk}${dash}proj${dash}abcdefghijklmnopqrstuvwxyz012345")" "B0 hyphenated sk-proj- key is a secret"
expect 1 "$(st "" "token eyJ""hbGciOiJIUzI1NiIsInR5cCI6.eyJ""zdWIiOiIxMjM0NTY3ODkwIiwibmFt.sig")" "B0 a JWT is a secret"
expect 1 "$(st "" "$layout")" "B1 without --engine-paths the layout text is still an instance path (default unchanged)"
expect 0 "$(st --engine-paths "$layout")" "B2 --engine-paths: documented layout paths pass"
for v in '~/.openclaw/workspace/memory/2026-11-27.md' '~/.openclaw/workspace/memory/profile-health.md' \
         '~/alta_system/data_collection/journal/2026/' 'data_collection/health/2026-11-27/' '~/.wacli/store.db' \
         '/Users/someone/.wacli' '~/.openclaw/workspace-spirit-guide/journal/2026-11-27-ceremony.md' \
         '~/.openclaw/workspace/journal/' 'see /transcripts/ here' 'network-digest output' \
         '~/.openclaw/workspace/memory/USER.md.bak' '~/.openclaw-work/workspace/memory/notes.md'; do
  [[ "$(stc --engine-paths "$layout $v")" == *"instance path"* ]] && ok "B3 still flagged: $v" || bad "B3 owner/instance value passed the allowlist: $v"
done
# Personal-agent journal paths are never layout (Reviewer send-back on 7ccdd156): this exact file must stay flagged.
for v in '~/.openclaw/workspace-spirit-guide/journal/ALTA-LIFECYCLE-MODEL.md' \
         '{{OWNER_HOME}}/.openclaw/workspace-spirit-guide/journal/ALTA-LIFECYCLE-MODEL.md'; do
  [[ "$(stc --engine-paths "$layout $v")" == *"instance path"* ]] && ok "B3 journal path still flagged: $v" || bad "B3 journal path passed the allowlist: $v"
done
expect 1 "$(st --engine-paths "$layout"$'\nmail fake.person@example.org')" "B4 --engine-paths: an e-mail is still refused"
expect 1 "$(st --engine-paths "$layout zebrafakeword")" "B5 --engine-paths: a keyword is still refused"
expect 1 "$(st --engine-paths "data_collection/ zebrafakeword in ~/.openclaw/workspace/memory/zebrafakeword.md")" "B6 a keyword inside an allowlisted-looking path is still refused"
[[ "$(stc --engine-paths "$layout data_collection/journal/")" == *"instance path"* ]] && ok "B7 one real path among allowlisted ones is flagged" || bad "B7 real path hidden by allowlisted neighbours"

# ---------------------------------------------------------------- C. the commit guard of an agent's repository
git init -q -b main "$T/agent"; cd "$T/agent"
staged() { git add -A; zsh "$SC" >/dev/null 2>&1; echo $?; }   # the guard on what is staged, then nothing is left
clean()  { git rm -rqf --cached . ; rm -rf -- "$T/agent"/*(N); }
echo "clean text" > note.md;                              expect 0 "$(staged)" "C1 clean content passes"; clean
mkdir memory; echo "fake" > "memory/été.md";              expect 1 "$(staged)" "C2 an instance path with an accent in its name is refused"
git -c core.hooksPath=/dev/null commit -qm "in the tree"; zsh "$SC" --scan-tree "$T/agent" >/dev/null 2>&1; expect 1 $? "C3 and by --scan-tree"; clean
echo "+999 12 34 56 78" > note.md;                        expect 1 "$(staged)" "C4 a line that begins with a phone number is read"; clean
git config color.ui always; echo "+999 12 34 56 78" > note.md; expect 1 "$(staged)" "C5 also with git's colours always on"; clean
cd /
echo "guard-selftest: shell checks $pass passed, $failn failed"
(( failn == 0 ))
