#!/usr/bin/env bash
# Builds the game and Alta OS's page if needed, then starts the local server on this Mac and opens Alta World (an app
# for Alta OS, in Alta OS's page) in the browser.
# It reads ~/.local/share/galaxy/system-map.json (written by alta-map). Sending a quest's message to an agent is on
# (the owner said go on 4 December 2026); start with --no-ask to turn it off.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --no-fund --no-audit
if [ ! -f dist/index.html ] || [ ! -f desktop/ui-dist/index.html ] || [ -n "$(find core content universes client desktop/src -newer dist/index.html -type f -print -quit)" ]; then
  npm run build
fi
ASK=--allow-ask
for a in "$@"; do [ "$a" = "--no-ask" ] && ASK=""; done
args=(); for a in "$@"; do [ "$a" != "--no-ask" ] && args+=("$a"); done
# The port this Mac keeps from launch to launch, the Mac app's too (server/lib/port.mjs): the agents reach Alta's tools
# at it. `--port <n>` or ALTA_PORT chooses another one for this launch only.
PORT_ARGS=(--port kept)
for a in "$@"; do [ "$a" = "--port" ] && PORT_ARGS=(); done
[ -n "${ALTA_PORT:-}" ] && PORT_ARGS=()
exec node server/server.mjs "${PORT_ARGS[@]+"${PORT_ARGS[@]}"}" --open --open-at '#app/alta.world' $ASK "${args[@]+"${args[@]}"}"
