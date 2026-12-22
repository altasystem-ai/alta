#!/bin/zsh
# The Claude account of the tests: a long-lived token of Claude Code (`claude setup-token`, one year), in this Mac's
# login keychain (service alta-test-claude-token). Every test that needs Claude takes it from here, so none stops at a
# sign-in. The token goes from the keychain to the program that needs it (standard input, its environment, or a file of
# mode 600 in the test's own home): never on a screen, in an argument, a log, the repository or a chat.
#
#   zsh scripts/vm-test/claude-test-token.sh               ready to use: asks Claude one short question with the token,
#                                                          and makes a new one only if Claude refuses it or none is kept
#   zsh scripts/vm-test/claude-test-token.sh --check       the same question, nothing made
#   zsh scripts/vm-test/claude-test-token.sh --renew       a new token, whatever the state of the kept one
#   zsh scripts/vm-test/claude-test-token.sh --vm NAME     signs the Claude Code of a test VM in
#   zsh scripts/vm-test/claude-test-token.sh --home DIR    signs Claude Code in for a test's temporary home on this Mac
#
# Exit: 0 ready · 1 no token, or Claude refuses it · 3 Claude could not be asked (network, limit reached): the token may
# be good, a new one would not help.
# A new token needs one Authorize on claude.ai, in the browser: README.md, "When the token is refused".
# To remove it: security delete-generic-password -s alta-test-claude-token
set -euo pipefail
SERVICE=alta-test-claude-token ACCOUNT=alta-vm-test here=${0:A:h}
kept() { security find-generic-password -s $SERVICE -a $ACCOUNT -w 2>/dev/null || true; }

# One question to Claude with a token and nothing else: a configuration folder of its own, no key of the environment.
ask() {
  command -v claude >/dev/null || { echo "Claude Code is not installed on this Mac (https://claude.ai/install.sh)."; return 3; }
  local dir said rc=0
  dir=$(mktemp -d "${TMPDIR:-/tmp}/alta-token.XXXXXX")
  said=$(cd "$dir" && unset ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN ANTHROPIC_BASE_URL && CLAUDE_CONFIG_DIR="$dir" CLAUDE_CODE_OAUTH_TOKEN="$1" claude -p "Answer with the single word: ok" </dev/null 2>&1) || rc=$?
  rm -rf "$dir"
  if (( rc == 0 )) && [[ ${said:l} == *ok* ]]; then return 0; fi
  said=${said//$1/(the token)}
  echo "Claude's answer: ${said:0:400}"
  if [[ ${said:l} == *(limit|overloaded|timed out|timeout|network|"connection error"|"unable to connect"|enotfound|econn|" 500"|" 529")* ]]; then return 3; fi
  return 1
}

check() {
  local t rc=0; t=$(kept)
  [[ -n $t ]] || { echo "No Claude test token in this Mac's keychain ($SERVICE)."; return 1; }
  ask "$t" || rc=$?
  case $rc in
    0) echo "The Claude test token answers.";;
    3) echo "Claude could not be asked: the token is left as it is.";;
    *) echo "Claude refuses the test token.";;
  esac
  return $rc
}

renew() {
  local t rc=0
  command -v claude >/dev/null || { echo "Claude Code is not installed on this Mac (https://claude.ai/install.sh)."; return 3; }
  echo "Claude Code opens the browser: sign in, choose the organization that has the subscription, then Authorize."
  echo "The account signed in to this Mac's Claude Code, for the choice:"
  claude auth status 2>/dev/null | grep -E '"(email|orgName|subscriptionType)"' || echo "  (none)"
  t=$(python3 -I "$here/claude-setup-token.py") || { echo "Nothing was saved."; return 1; }
  echo; echo "Checking the new token with one short question to Claude…"
  ask "$t" || rc=$?
  if (( rc )); then echo "The new token does not answer. The kept one, if any, is unchanged."; return $rc; fi
  # On standard input (security -i), so the token is in no program's arguments.
  printf 'add-generic-password -U -s %s -a %s -l "Alta tests: Claude token" -w "%s"\n' $SERVICE $ACCOUNT "$t" | security -i
  [[ "$(kept)" == "$t" ]] || { echo "The keychain did not keep the token."; return 1; }
  echo "Done: the token answers, and it is in this Mac's keychain ($SERVICE)."
}

# Claude Code's own credentials, as `claude auth login` writes them, in the home of the shell that reads the token on its
# standard input. A variable of the environment is not enough: OpenClaw clears CLAUDE_CODE_OAUTH_TOKEN before it runs
# `claude auth status`, then reads the stored credentials. No python on a blank macOS: the shell writes the file, and
# printf is a builtin, so the token is in no argument. hasCompletedOnboarding: as Claude Code's first run writes it.
SIGN_IN='
  read -r t; [ -n "$t" ] || { echo "no Claude test token" >&2; exit 1; }
  umask 077; mkdir -p "$HOME/.claude"
  printf "{\"claudeAiOauth\": {\"accessToken\": \"%s\", \"expiresAt\": %s000, \"scopes\": [\"user:inference\"], \"subscriptionType\": \"max\"}}" "$t" "$(($(date +%s) + 330 * 86400))" > "$HOME/.claude/.credentials.json"
  chmod 600 "$HOME/.claude/.credentials.json"
  [ -f "$HOME/.claude.json" ] || echo "{\"hasCompletedOnboarding\": true}" > "$HOME/.claude.json"
  echo "Claude Code is signed in with the test token"'

case ${1:-} in
  "") rc=0; check || rc=$?; if (( rc == 1 )); then renew; else exit $rc; fi;;
  --check) check;;
  --renew) renew;;
  --vm) kept | "${VM_SSH:-$HOME/.alta-vm-test/ssh}" "${2:?--vm NAME}" "$SIGN_IN";;
  --home)
    dir=${2:?--home DIR}; [[ -d $dir ]] || { echo "$dir: no such folder"; exit 2; }
    [[ ${dir:A} != ${HOME:A} ]] || { echo "--home is for a test's temporary home, never this Mac's own"; exit 2; }
    kept | HOME=${dir:A} /bin/sh -c "$SIGN_IN";;
  *) echo "unknown option $1"; exit 2;;
esac
