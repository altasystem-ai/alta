#!/bin/zsh
# away-collect.sh [--evening] [--dry-run [--offline]] : gather the inputs of the morning brief while the owner is away, into
# ~/.local/share/morning-briefing/<date>/inputs.md: the mail and the messages among which the agent looks for what cannot
# wait, and what the briefs of this time away told already. No news, no weather, no agenda, no notes.
# --dry-run (off by default): write to a new temp dir instead, never touch today's inputs; prints the path.
# --offline (with --dry-run): skip the mail.
# --evening: the same, for the evening message to the person who handles the business, in ~/.local/share/bedtime-briefing.
# Three days are read each time, so that a morning missed loses nothing.
# ALTA_HOOK, ALTA_COLLECT_BIN (tests only): as in briefing-collect.sh.
DRY=0 OFF=0 PLACE=morning-briefing; for a in "$@"; do case "$a" in --dry-run) DRY=1 ;; --offline) OFF=1 ;; --evening) PLACE=bedtime-briefing ;; *) echo "unknown option $a" >&2; exit 64 ;; esac; done
[ $OFF = 1 ] && [ $DRY = 0 ] && { echo "--offline needs --dry-run" >&2; exit 64; }
umask 077   # the inputs hold mails: the owner's only
export PATH="${ALTA_COLLECT_BIN:+$ALTA_COLLECT_BIN:}/opt/homebrew/bin:$HOME/.local/bin:$PATH"
HK="${ALTA_HOOK:-${ALTA_ENGINE:+$ALTA_ENGINE/scripts/run/alta-hook}}"; HK="${HK:-$HOME/.local/bin/alta-hook}"
net() { [ $OFF = 1 ] && { echo "(skipped: --offline)"; return 0; }; "$@"; }
param() { "$HK" param briefing "$1" 2>/dev/null; }
skiplog() { mkdir -p ~/.local/share/briefing; print -r -- "$(date +%Y-%m-%dT%H:%M:%S%z) briefing.tool:$1 missing $2" >> ~/.local/share/briefing/hooks.log; }
TZV=$(param timezone)
HERE=${0:A:h}; . "$HERE/collect-parts.sh"
D=$(if [ -n "$TZV" ]; then TZ="$TZV" date +%Y-%m-%d; else date +%Y-%m-%d; fi); O=~/.local/share/$PLACE/$D
[ $DRY = 1 ] && O=$(mktemp -d "${TMPDIR:-/tmp}/away-briefing-dry.XXXXXX")
mkdir -p $O; F=$O/inputs.md
{
echo "# Inputs $D, the owner is away until $(param away_until)"
echo; [ $PLACE = morning-briefing ] && cat "$HERE/away-rule.md"
echo "\n## Told already in the briefs of this time away"
python3 -I -c 'import json, pathlib, sys
first, today, told = sys.argv[1], sys.argv[2], []
for p in sorted((pathlib.Path.home() / ".local/share/alta/output/briefing").glob("20*/away.json")):
    if first <= p.parent.name < today and (pathlib.Path.home() / ".local/share/morning-briefing" / p.parent.name / "done.json").exists():
        try: told += [f"- {p.parent.name}: " + str(i["text"]) for i in json.loads(p.read_text(encoding="utf-8"))["sections"]["outside"]["items"]]
        except (OSError, ValueError, KeyError, TypeError): pass
print("\n".join(told) or "none")' "$(param away_from)" "$D"
WHO=$(param partner_name) TO=$(param partner_telegram)
AG=${commands[alta-google]:-$HOME/.local/bin/alta-google}
if [ -n "$WHO" ] && [ -n "$TO" ]; then
echo "\n## What $WHO, who handles the business meanwhile, was sent these last days"
none=1; for f in ~/.local/share/bedtime-briefing/20*/partner.md(N[-3,-1]); do
  grep -qE '"partner": "(sent|unanswered)"' ${f:h}/done.json 2>/dev/null && { none=0; echo "### ${f:h:t}"; head -c 6000 $f; echo; }; done
[ $none = 1 ] && echo none
echo "\n## What $WHO wrote back, by Telegram"
answered partner 60 90 $HERE/partner.py read
fi
echo "\n## Mail of the last 3 days, read or not (sender | subject | first words)"
if [ -x $AG ] && $AG status >/dev/null 2>&1; then
# alta-google gives 25 mails at most: the days are read by slices of six hours, and a full slice is said.
mails() {
  local i now=$(date +%s) out n
  for i in {1..12}; do
    out=$($AG mail --query "after:$((now - i * 21600)) before:$((now - (i - 1) * 21600)) -in:sent -in:drafts -category:promotions -category:social" --max 25) || return 1
    [ -n "$out" ] && print -r -- "$out"
    n=$(print -r -- "$out" | wc -l); (( n >= 25 )) && echo "(more mails in these six hours than are listed: look at them with the Gmail tool)"
  done; return 0; }
if [ $OFF = 1 ]; then echo "(skipped: --offline)"
elif LIST=$(mails); then print -r -- "${LIST:-none}"
else echo "NOT_READ (this part could not be read: the brief says so in one short line, and never that there is nothing in it)"; skiplog google "no answer (away)"; fi
else
# A mail is someone else's text: only the connector's reading tools are allowed, never one that sends or changes.
cd /tmp && answered claude 150 240 claude -p "Using only the Gmail connector, list the mails received in the last 3 days, read or not, except promotions, social networks and newsletters: sender, subject, one line on what it says. If the connector is missing or does not answer, write only the word NOT_READ. Do not send, archive or modify anything. Plain text, no preamble." --allowedTools "mcp__claude_ai_Gmail__get_*" "mcp__claude_ai_Gmail__list_*" "mcp__claude_ai_Gmail__search_*"
fi
echo "\n## WhatsApp messages of the last 3 days"
# Kept on this machine when the owner gave access to them; read by the agent with its tool, which only reads.
if python3 -I -c 'import json, pathlib, sys; sys.exit(json.loads((pathlib.Path.home() / ".openclaw/alta/whatsapp-read.json").read_text())["on"] is not True)' 2>/dev/null; then
echo "To read with the tool whatsapp_messages: {\"action\": \"read\", \"days\": 3, \"limit\": 200}, then one discussion at a time where something may be serious. The tool is missing or fails: this part is NOT_READ."
else echo "The owner gave no access to them: say nothing of it."; fi
} > $F 2>$O/errors.log   # what a program complains of stays out of the inputs
echo $F
