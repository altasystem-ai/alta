#!/usr/bin/env bash
# scripts/ci/live-openclaw.sh: the conformance charts on a real OpenClaw, in a throwaway home.
#
# usage: scripts/ci/live-openclaw.sh [openclaw-version]      (default: latest; run from anywhere in the repository)
#
# What the nightly run does on the maintainers' Mac (the "live" job of .github/workflows/ci.yml), and what a maintainer
# can run by hand on a test machine. The unit and end-to-end tests only meet the fakes of tests/fakes; this script
# meets the real program: it installs OpenClaw from npm, sets it up without a mind, starts its Gateway in the
# foreground and runs `alta runtime test openclaw --live` against it: each conformance chart's agents rendered,
# checked, located, their automations turned on and off, observed, then removed (hello, clock, drill: two agents
# that talk to each other), and the two instances of one space kept apart (threads). Then the channel connections of
# the app's cards are played on that same OpenClaw and compared with the fake of the tests (scripts/ci/live-channels.mjs),
# and the Telegram group with one topic per agent is played to its end (scripts/ci/live-telegram-group.mjs), then Telegram
# connected and paired after an install made without a channel (scripts/ci/live-telegram-install.mjs).
# Then an agent is sent a video and answers with a voice note (scripts/ci/live-agent-voice.mjs).
# WhatsApp follows on a Gateway of its own (scripts/ci/live-whatsapp.mjs): the phone linked by the QR code, then a contact
# and a group that write and get nothing, and the owner who writes and gets the agent's answer.
# A release of the Mac app waits for this script to pass on the machine that builds it (docs/oss/RELEASE-PROCESS.md).
#
# Nothing of the account's own OpenClaw is read or changed:
#   - HOME and ALTA_USER_HOME are a new folder under the system's temporary folder (TMPDIR), removed at the end. Not
#     under RUNNER_TEMP: a runner of the account keeps it inside the account's home, which the sandbox refuses;
#   - the OpenClaw profile "alta-ci" (its own state folder, its own service name: a `gateway restart` never names the
#     account's service), every OPENCLAW_* variable inherited from the caller dropped;
#   - its own Gateway port (ALTA_LIVE_PORT, default 29789, far from 18789 and the ports derived from it), refused when
#     something already listens there;
#   - the Gateway runs in the foreground of this script, never as a service: nothing is installed in launchd or
#     systemd, and the end checks that no service of the profile exists;
#   - no mind is signed in (auth skipped); telemetry is off;
#   - the only channel set up is the test profile's own Telegram, removed at the end, with a made-up token (the run must then be refused in clear), or with the
#     token of a bot kept for tests when the account holds one in ~/.alta-live/telegram-token (a file of the owner's,
#     mode 600, read here and nowhere else, never printed). ALTA_LIVE_WHATSAPP=1 also asks WhatsApp for a QR code;
#   - the token never goes to the login keychain: ALTA_PLATFORM_SECURITY names a program that does nothing.

set -euo pipefail

VERSION="${1:-latest}"
PORT="${ALTA_LIVE_PORT:-29789}"
PROFILE="alta-ci"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OWN_HOME="${HOME:?}"

say() { printf '%s\n' "$*"; }
die() { printf 'live-openclaw: %s\n' "$*" >&2; exit 2; }

case "$VERSION" in latest|[0-9]*.[0-9]*.[0-9]*) ;; *) die "version: latest or a version number, not $VERSION" ;; esac
case "$PORT" in *[!0-9]*|"") die "ALTA_LIVE_PORT: a port number" ;; esac
[ "$PORT" -ge 20000 ] && [ "$PORT" -le 60000 ] || die "ALTA_LIVE_PORT: between 20000 and 60000, away from OpenClaw's own"
command -v node >/dev/null || die "node is not on PATH"
command -v npm >/dev/null || die "npm is not on PATH"
if (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then die "something already listens on 127.0.0.1:$PORT"; fi

BASE="${TMPDIR:-/tmp}"
WORK="$(mktemp -d "${BASE%/}/alta-live.XXXXXX")"
WORK="$(cd "$WORK" && pwd -P)"
case "$WORK" in
  "$OWN_HOME"|"$OWN_HOME/.openclaw"*) die "the work folder $WORK is the account's own home" ;;
esac
GW_PID=""
# The test bot's token, from the account's own home, before HOME changes. Only a file the owner alone can read.
LIVE_TOKEN_FILE="$OWN_HOME/.alta-live/telegram-token"
ALTA_LIVE_TELEGRAM_TOKEN=""
if [ -f "$LIVE_TOKEN_FILE" ]; then
  case "$(ls -l "$LIVE_TOKEN_FILE" | cut -c5-10)" in
    ------) ALTA_LIVE_TELEGRAM_TOKEN="$(head -n 1 "$LIVE_TOKEN_FILE" | tr -d '[:space:]')" ;;
    *) die "$LIVE_TOKEN_FILE can be read by others: chmod 600 it" ;;
  esac
fi
export ALTA_LIVE_TELEGRAM_TOKEN

cleanup() {
  local code=$?
  if [ -n "$GW_PID" ] && kill -0 "$GW_PID" 2>/dev/null; then
    kill "$GW_PID" 2>/dev/null || true
    for _ in $(seq 1 30); do kill -0 "$GW_PID" 2>/dev/null || break; sleep 1; done
  fi
  # Only this run's own processes: each one's command names the work folder.
  pkill -f "$WORK/" 2>/dev/null || true
  sleep 1
  pkill -9 -f "$WORK/" 2>/dev/null || true
  if [ "$code" -ne 0 ] && [ -f "$WORK/gateway.log" ]; then
    say "--- the last lines of the Gateway's log"
    tail -n 60 "$WORK/gateway.log" | sed -e 's/\x1b\[[0-9;]*m//g' || true
  fi
  rm -rf "$WORK"
  exit "$code"
}
trap cleanup EXIT INT TERM

# The environment of everything below: nothing inherited from the account's OpenClaw.
for v in $(env | sed -n 's/^\(OPENCLAW_[A-Z0-9_]*\)=.*/\1/p'); do unset "$v"; done
unset ALTA_SANDBOX ALTA_BIN_PATH ALTA_OPENCLAW ALTA_MAP ALTA_SAVE_DIR
mkdir -p "$WORK/home" "$WORK/prefix"
export HOME="$WORK/home" ALTA_USER_HOME="$WORK/home" ALTA_RUNTIME_PROFILE="$PROFILE" OPENCLAW_PROFILE="$PROFILE"
export OPENCLAW_TELEMETRY=0 DO_NOT_TRACK=1 NO_COLOR=1 npm_config_cache="$WORK/npm-cache" npm_config_update_notifier=false
export PATH="$WORK/prefix/bin:$PATH"
export ALTA_PLATFORM_SECURITY="$(command -v true)"

say "== OpenClaw $VERSION from npm, in $WORK/prefix"
npm install --global --prefix "$WORK/prefix" "openclaw@$VERSION" \
  --allow-scripts=openclaw,@google/genai,esbuild,protobufjs --no-audit --no-fund --loglevel=error
OC="$WORK/prefix/bin/openclaw"
[ -x "$OC" ] || die "npm installed no openclaw program"
"$OC" --version

CONFIG="$("$OC" config file 2>/dev/null | tail -n 1)"
case "$CONFIG" in "$WORK/home/"*) ;; *) die "OpenClaw's config would be $CONFIG, outside the work folder" ;; esac

say "== setup (local, no mind, no channel, no service), Gateway on 127.0.0.1:$PORT"
"$OC" setup --non-interactive --accept-risk --mode local --auth-choice skip --gateway-port "$PORT" --gateway-bind loopback \
  --no-install-daemon --skip-channels --skip-health --skip-search >"$WORK/setup.log" 2>&1 || { cat "$WORK/setup.log"; die "setup failed"; }

"$OC" gateway run --port "$PORT" >"$WORK/gateway.log" 2>&1 &
GW_PID=$!
for _ in $(seq 1 90); do
  "$OC" gateway status --require-rpc >/dev/null 2>&1 && break
  kill -0 "$GW_PID" 2>/dev/null || die "the Gateway stopped while starting"
  sleep 2
done
"$OC" gateway status --require-rpc >/dev/null 2>&1 || die "the Gateway did not answer on 127.0.0.1:$PORT"
[ "$("$OC" config get gateway.port 2>/dev/null | tail -n 1)" = "$PORT" ] || die "the profile's gateway.port is not $PORT"

say "== alta runtime test openclaw --live"
cd "$ROOT"
set +e
node tools/cli/bin/alta.mjs runtime test openclaw --live
result=$?

say "== the app's channel connections on the same OpenClaw"
node scripts/ci/live-channels.mjs
channels=$?
[ "$channels" -eq 0 ] || result=1

say "== the Telegram group with one topic per agent on the same OpenClaw"
node scripts/ci/live-telegram-group.mjs
group=$?
[ "$group" -eq 0 ] || result=1

say "== Telegram connected and paired after an install without a channel"
node scripts/ci/live-telegram-install.mjs
install=$?
[ "$install" -eq 0 ] || result=1

say "== an agent hears a video and answers aloud"
node scripts/ci/live-agent-voice.mjs
voice=$?
[ "$voice" -eq 0 ] || result=1

say "== WhatsApp linked, a stranger writes, the owner writes"
kill "$GW_PID" 2>/dev/null || true
for _ in $(seq 1 30); do kill -0 "$GW_PID" 2>/dev/null || break; sleep 1; done
node scripts/ci/live-whatsapp.mjs --port "$PORT"
whatsapp=$?
[ "$whatsapp" -eq 0 ] || result=1
set -e

# No service of the profile was left behind (the Gateway ran in the foreground only).
if [ "$(uname -s)" = "Darwin" ] && launchctl print "gui/$(id -u)/ai.openclaw.$PROFILE" >/dev/null 2>&1; then
  say "live-openclaw: a launchd service ai.openclaw.$PROFILE exists after the run"; result=1
fi

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    say "### Live conformance on a real OpenClaw"
    say ""
    say "OpenClaw \`$("$OC" --version 2>/dev/null | head -n 1)\`, profile \`$PROFILE\`, a throwaway home, Gateway on port $PORT."
    say ""
    if [ "$result" -eq 0 ]; then say "Result: conformant, channels connected."; else say "Result: **failed** (exit $result; channels: exit $channels; Telegram group: exit $group; Telegram after the install: exit $install; a video heard and an answer aloud: exit $voice; WhatsApp: exit $whatsapp), see the job's log."; fi
    if [ -n "$ALTA_LIVE_TELEGRAM_TOKEN" ]; then say "Telegram: played with the test bot."; else say "Telegram: a made-up token; the bot's answer was not tried."; fi
  } >>"$GITHUB_STEP_SUMMARY"
fi
exit "$result"
