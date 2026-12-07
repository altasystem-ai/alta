#!/bin/zsh
# Once, on the owner's Mac: a long-lived Claude token for the clean-install test in a VM (scripts/vm-test/). Claude
# Code makes it (`claude setup-token`: a browser sign-in, then it prints the token); this script reads the token from
# that output itself (nothing to copy, even when the token wraps over two lines), checks that it answers, and keeps it
# in this Mac's login keychain (service alta-test-claude-token). The recording of the output is a private temporary file,
# deleted at once; the token never goes to the screen of this script, a log, or a chat.
# To remove it: security delete-generic-password -s alta-test-claude-token
set -euo pipefail
command -v claude >/dev/null || { echo "Claude Code is not installed on this Mac (https://claude.ai/install.sh)."; exit 1; }
umask 077
rec=$(mktemp -t alta-token)
trap 'rm -f "$rec"' EXIT
echo "Claude Code opens your browser: sign in and allow. Nothing to copy afterwards."
echo
script -q "$rec" claude setup-token
TOKEN=$(python3 -I - "$rec" <<'PY'
import re, sys
raw = open(sys.argv[1], "rb").read().decode("utf-8", "replace")
raw = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07|\r", "", raw)
lines = raw.split("\n")
for i, l in enumerate(lines):
    m = re.search(r"sk-ant-[A-Za-z0-9_-]+", l)
    if not m: continue
    tok = m.group(0)
    # A token the terminal wrapped: the next lines made only of token characters are its end.
    for nxt in lines[i + 1:]:
        n = nxt.strip()
        if n and re.fullmatch(r"[A-Za-z0-9_-]+", n): tok += n
        else: break
    print(tok); break
PY
)
rm -f "$rec"
[[ "$TOKEN" == sk-ant-* ]] || { echo; echo "No token found in Claude Code's output. Nothing was saved."; exit 1; }
echo; echo "Checking the token with one short question to Claude…"
if ! CLAUDE_CODE_OAUTH_TOKEN="$TOKEN" claude -p "Answer with the single word: ok" </dev/null 2>/dev/null | grep -qi ok; then
  unset TOKEN; echo "The token does not answer. Nothing was saved."; exit 1
fi
security add-generic-password -U -s alta-test-claude-token -a alta-vm-test -l "Alta VM test: Claude token" -w "$TOKEN"
unset TOKEN
echo "Done: the token answers, and it is in your keychain (alta-test-claude-token). The VM test signs in to Claude by itself."
