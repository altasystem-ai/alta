#!/bin/zsh
# Refresh the Obsidian snapshot vault of gbrain every 30 min (LaunchAgent ai.altasystem.gbrain-archive).
# Conversation archiving, embedding and fact extraction are done by gbrain autopilot (com.gbrain.autopilot),
# which reads OpenClaw sessions because ~/.gbrain/env puts the runtime's program folder on its PATH.
set -u
_rt=$(/usr/bin/python3 -I "${0:A:h:h:h}/lib/alta_runtime.py" shell) || exit 2; eval "$_rt"   # RUNTIME_HOME, RUNTIME_BIN (engine/lib/alta_runtime.py)
export PATH="$RUNTIME_BIN:$HOME/.bun/bin:$HOME/.local/bin:/opt/homebrew/bin:/usr/bin:/bin"
echo "== $(date '+%F %T')"
"$HOME/.local/bin/gbrain-obsidian-sync.sh" 2>&1 | tail -1
