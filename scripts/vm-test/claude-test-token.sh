#!/bin/zsh
# Once, on the owner's Mac: a long-lived Claude token for the clean-install test in a VM (scripts/vm-test/). It is
# made by Claude Code itself (`claude setup-token`: a browser sign-in, then the token is printed), pasted here in a
# hidden field, and kept in this Mac's login keychain (service alta-test-claude-token). It never goes to a file, a
# log or a chat. The VM test reads it from the keychain and gives it to the VM only for the length of a test.
# To remove it: security delete-generic-password -s alta-test-claude-token
set -euo pipefail
command -v claude >/dev/null || { echo "Claude Code is not installed on this Mac (https://claude.ai/install.sh)."; exit 1; }
echo "1. Claude Code opens your browser: sign in and allow. Then it prints a token that starts with sk-ant-oat."
echo
claude setup-token
echo
printf "2. Paste that token here (nothing shows), then Enter: "
read -rs TOKEN; echo
[[ "$TOKEN" == sk-ant-* ]] || { echo "That does not look like a Claude token (sk-ant-…). Nothing was saved."; exit 1; }
security add-generic-password -U -s alta-test-claude-token -a alta-vm-test -l "Alta VM test: Claude token" -w "$TOKEN"
unset TOKEN
echo "Saved in your keychain (alta-test-claude-token). The VM test can now sign in to Claude by itself."
