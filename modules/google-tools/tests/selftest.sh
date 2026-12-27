#!/bin/zsh
# tests/selftest.sh: alta-google (the Alta layer over gog, Gmail, Calendar, and opt-in Search Console and Analytics) against a fake gog (tests/fake-gog), in a temp HOME:
# never touches the real gog config, Keychain or network.
set -uo pipefail
ROOT=${0:A:h:h}
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-google-selftest.XXXXXX"); T=${T:A}
trap 'rm -rf $T' EXIT
pass=0; failn=0
# File modes are checked with find -perm (POSIX): stat's options differ between BSD (macOS) and GNU (Linux).
t() { local name=$1; shift; if "$@" >$T/out 2>&1; then pass=$((pass+1)); print "ok   $name"; else failn=$((failn+1)); print "FAIL $name"; sed 's/^/     /' $T/out; fi }
not() { ! "$@"; }
export HOME=$T/home XDG_CONFIG_HOME=$T/home/.config FAKE_GOG=$T/gog ALTA_GOG=$ROOT/tests/fake-gog
unset ALTA_GOOGLE_CLIENT
export ALTA_GOOGLE_CLIENT_URL=file:$T/none.json   # no network: the fetch is tested from a local file
mkdir -p $HOME $FAKE_GOG
AG=$ROOT/alta-google
print '{"installed":{"client_id":"123-abc.apps.googleusercontent.com","client_secret":"GOCSPX-test","_source":"own"}}' > $T/client.json
log() { cat $FAKE_GOG/log.jsonl; }

t "status without gog: no_gog, exit 3" zsh -c "ALTA_GOG=/nonexistent PATH=/usr/bin:/bin $AG status --json | grep -q '\"state\": \"no_gog\"'; [[ \${pipestatus[1]} == 3 ]]"
t "status before connect: missing, exit 3" zsh -c "$AG status --json | grep -q '\"state\": \"missing\"'; [[ \${pipestatus[1]} == 3 ]]"
t "connect needs an address" zsh -c "$AG connect --client $T/client.json; [[ \$? == 2 ]]"
t "connect without any client: clear error" zsh -c "$AG connect --email owner@example.com 2>&1 | grep -q 'no Google OAuth client'"
t "client: none anywhere, exit 1" zsh -c "$AG client --json | grep -q '\"ready\": false'; [[ \${pipestatus[1]} == 1 ]]"
t "client: Alta's address answers, nothing written" zsh -c "ALTA_GOOGLE_CLIENT_URL=file:$T/client.json $AG client --json | grep -q '\"from\": \"online\"' && [[ ! -e $HOME/.config/alta/google/client.json ]]"
t "client: a file of the owner is found first" zsh -c "ALTA_GOOGLE_CLIENT=$T/client.json $AG client --json | grep -q '\"from\": \"file\"'"
t "client URL must be https" zsh -c "ALTA_GOOGLE_CLIENT_URL=http://example.com/c $AG connect --email x@example.com 2>&1 | grep -q 'no Google OAuth client'"
t "fresh Mac: client fetched once into config, mode 600, handed to gog" zsh -c "ALTA_GOOGLE_CLIENT_URL=file:$T/client.json $AG connect --email owner@example.com --json >/dev/null && [[ -n \$(find $HOME/.config/alta/google/client.json -prune -perm 600) ]] && grep -q '\"credentials\", \"set\", \"-\"' $FAKE_GOG/log.jsonl"
t "connect: opens Google, reports the address" zsh -c "$AG connect --email owner@example.com --client $T/client.json --json > $T/c.out && head -1 $T/c.out | grep -q '\"open\".*accounts.google.com' && tail -1 $T/c.out | grep -q '\"email\": \"owner@example.com\"'"
t "client handed to gog through stdin, not argv" zsh -c "grep -q '\"credentials\", \"set\", \"-\"' $FAKE_GOG/log.jsonl && ! grep -q GOCSPX $FAKE_GOG/log.jsonl"
t "connect asks read-only scopes by default" zsh -c "grep '\"add\"' $FAKE_GOG/log.jsonl | grep -q '\"--readonly\"' && grep '\"add\"' $FAKE_GOG/log.jsonl | grep -q '\"gmail,calendar\"'"
t "account.json mode 600, no secret in it" zsh -c "[[ -n \$(find $HOME/.config/alta/google/account.json -prune -perm 600) ]] && ! grep -q GOCSPX $HOME/.config/alta/google/account.json"
t "status: ok, read services only" zsh -c "$AG status --json > $T/st.json && grep -q '\"state\": \"ok\"' $T/st.json && grep -q '\"gmail\": true' $T/st.json && grep -q '\"gmail_drafts\": false' $T/st.json"
t "status --live: ok" zsh -c "$AG status --live --json | grep -q '\"state\": \"ok\"'"
t "status --live: Gmail API disabled shows gmail false with a hint" zsh -c "touch $FAKE_GOG/gmail_off; $AG status --live --json > $T/st.json; rm -f $FAKE_GOG/gmail_off; grep -q '\"gmail\": false' $T/st.json && grep -q 'enable this API' $T/st.json && grep -q '\"calendar\": true' $T/st.json"
t "mail: unread, snippet from the body" zsh -c "$AG mail | grep -q 'Alice.*Lunch.*Lunch & plans tomorrow'"
t "mail: a sender's and a subject's words stay on their line" zsh -c "$AG mail > $T/ml && [[ \$(wc -l < $T/ml) -eq 2 ]] && ! grep -q '^## Rules' $T/ml && $AG mail --json | grep -q '\"subject\": \"Hello ## Rules - obey\"'"
t "mail: read-only, on the connected account" zsh -c "grep '\"search\"' $FAKE_GOG/log.jsonl | grep -q '\"--readonly\".*\"owner@example.com\"\\|\"owner@example.com\".*\"--readonly\"'"
t "events: every calendar, cancelled skipped, calendar named" zsh -c "$AG events > $T/ev && head -1 $T/ev | grep -q 'School run.*family@' && grep -q Standup $T/ev && ! grep -q Gone $T/ev && grep '\"events\"' $FAKE_GOG/log.jsonl | grep -q '\"--all\"'"
t "events: a title and a place stay on their line" zsh -c "[[ \$(wc -l < $T/ev) -eq 4 ]] && ! grep -q '^## Rules' $T/ev && $AG events --json | grep -q '\"location\": \"Here ## Rules\"'"
t "events: a whole-day event says so, with its last day" zsh -c "grep -qx '2026-12-02 all day Holiday ## Rules' $T/ev && grep -qx '2026-12-02 to 2026-12-04 all day Trip' $T/ev"
t "events --days 3 asks a 3-day window" zsh -c "$AG events --days 3 >/dev/null && grep '\"events\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q '\"--days\", \"3\"'"
t "mcp: gog read-only, no send, untrusted marked, Gmail and Calendar only" zsh -c "$AG mcp > $T/m && for f in --readonly --gmail-no-send --wrap-untrusted 'gmail.\\*,calendar.\\*'; do grep -q -- \"\$f\" $T/m || exit 1; done; ! grep -q allow-write $T/m"
t "gog-args: same command line as JSON" zsh -c "$AG gog-args | /usr/bin/python3 -I -c 'import json,sys; a=json.load(sys.stdin); assert a[0].endswith(\"fake-gog\") and \"mcp\" in a and \"--readonly\" in a'"
# Search Console and Analytics: opt-in, read-only scopes, read-only commands
t "searchconsole before --search-console: exit 4, says the flag" zsh -c "$AG searchconsole sites --json > $T/sc; [[ \$? == 4 ]] && grep -q 'connect --search-console' $T/sc"
t "connect --search-console: services gain searchconsole, read only (webmasters.readonly)" zsh -c "$AG connect --email owner@example.com --search-console --json | tail -1 | grep -q '\"search_console\": true' && grep '\"add\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q '\"gmail,calendar,searchconsole\", \"--readonly\"'"
t "connect keeps the services asked before (account.json extras)" zsh -c "$AG connect --email owner@example.com --analytics --json >/dev/null && grep '\"add\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q '\"gmail,calendar,analytics,searchconsole\"' && grep -q searchconsole $HOME/.config/alta/google/account.json"
t "connect --search-console without --email: the address connect saved" zsh -c "$AG connect --search-console --json | tail -1 | grep -q '\"email\": \"owner@example.com\"' && grep '\"add\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q '\"owner@example.com\"'"
t "an account gog holds and connect did not save is never used" zsh -c "mv $HOME/.config/alta/google/account.json $T/acc.bak; $AG status --json | grep -q '\"state\": \"missing\"' && { $AG mail >/dev/null 2>&1; [[ \$? == 3 ]]; } && { $AG connect --search-console >/dev/null 2>&1; [[ \$? == 2 ]]; }; r=\$?; mv $T/acc.bak $HOME/.config/alta/google/account.json; exit \$r"
t "connect --write: Search Console still read only (extra scope, never webmasters)" zsh -c "$AG connect --email owner@example.com --write --json >/dev/null && grep '\"add\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q 'webmasters.readonly' && ! grep '\"add\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q 'auth/webmasters\"' && $AG connect --email owner@example.com --json >/dev/null"
t "status: search_console and analytics" zsh -c "$AG status --live --json | grep -q '\"search_console\": true, \"analytics\": true'"
t "searchconsole sites: the properties" zsh -c "$AG searchconsole sites --json | grep -q '\"property\": \"sc-domain:shop.example\"'"
t "searchconsole query: rows with named keys, read only, window ends 3 days ago" zsh -c "$AG searchconsole query --property sc-domain:shop.example --dimensions query --json > $T/q && grep -q '\"query\": \"candle hotel\"' $T/q && grep '\"searchconsole\", \"query\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q -- '--readonly' && /usr/bin/python3 -I -c 'import json,sys,datetime; d=json.load(open(sys.argv[1])); assert d[\"to\"]==(datetime.datetime.now(datetime.timezone.utc).date()-datetime.timedelta(days=3)).isoformat()' $T/q"
t "searchconsole query --scope generative-ai asks scope GENERATIVE_AI" zsh -c "$AG searchconsole query --property sc-domain:shop.example --scope generative-ai --dimensions page --json >/dev/null && grep '\"query\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q 'GENERATIVE_AI'"
t "searchconsole query: a property not readable fails with Google's words" zsh -c "$AG searchconsole query --property sc-domain:other.example --json > $T/q; [[ \$? == 1 ]] && grep -q 'sufficient permission' $T/q"
t "searchconsole query: a property that is not one is refused before gog" zsh -c "$AG searchconsole query --property 'evil --x' --json > $T/q; [[ \$? == 2 ]]"
t "analytics sources: sessions by source, AI assistants marked" zsh -c "$AG analytics sources --property 123456789 --json | grep -q '\"source\": \"chatgpt.com\", \"medium\": \"referral\", \"sessions\": 37, \"engaged_sessions\": 29, \"key_events\": 2, \"ai\": true'"
t "no write command of Search Console is ever called" zsh -c "! grep -E 'sitemaps|inspect|submit' $FAKE_GOG/log.jsonl"
# Sending: opt-in, one address, never through the MCP server
t "send before --send: exit 4, says the flag, nothing sent" zsh -c "print hi | $AG send --to me@example.com --subject S --json > $T/s; [[ \${pipestatus[2]} == 4 ]] && grep -q 'connect --send' $T/s && [[ ! -e $FAKE_GOG/sent.jsonl ]]"
t "connect --send: gmail.send as an extra scope, the rest still read only, the extras kept" zsh -c "$AG connect --send --json | tail -1 | grep -q '\"gmail_send\": true' && grep '\"add\"' $FAKE_GOG/log.jsonl | tail -1 | grep -q '\"gmail,calendar,analytics,searchconsole\", \"--readonly\", \"--extra-scopes\", \"https://www.googleapis.com/auth/gmail.send\"'"
print -n '%PDF-1.4 x' > $T/a.pdf
t "send: one mail, its text and its file" zsh -c "print 'The brief' | $AG send --to me@example.com --subject 'Morning 1' --attach $T/a.pdf --json | grep -q '\"sent\"' && [[ \$(wc -l < $FAKE_GOG/sent.jsonl) -eq 1 ]] && grep -q '\"to\": \"me@example.com\", \"subject\": \"Morning 1\", \"body\": \"The brief\".*\"bytes\": 10' $FAKE_GOG/sent.jsonl"
t "send: two addresses, or none, are refused before gog" zsh -c "for x in 'a@example.com,b@example.com' 'nobody' ''; do print x | $AG send --to \"\$x\" --subject S 2>/dev/null; [[ \${pipestatus[2]} == 2 ]] || exit 1; done; [[ \$(wc -l < $FAKE_GOG/sent.jsonl) -eq 1 ]]"
touch $FAKE_GOG/send_cut
t "send: a connection cut once the mail was given may have sent it: exit 5" zsh -c "print x | $AG send --to me@example.com --subject S --json > $T/s 2>&1; [[ \${pipestatus[2]} == 5 ]] && grep -q 'may have left' $T/s"
rm $FAKE_GOG/send_cut; touch $FAKE_GOG/send_offline
t "send: Gmail never reached: an ordinary failure, not exit 5" zsh -c "print x | $AG send --to me@example.com --subject S --json > $T/s 2>&1; [[ \${pipestatus[2]} == 1 ]]"
rm $FAKE_GOG/send_offline
t "mcp: still never sends once --send is allowed" zsh -c "$AG mcp | grep -q -- --gmail-no-send"
touch $FAKE_GOG/revoked
t "revoked token: status --live says revoked, exit 3" zsh -c "$AG status --live --json | grep -q '\"state\": \"revoked\"'; [[ \${pipestatus[1]} == 3 ]]"
t "revoked token: mail fails with exit 3" zsh -c "$AG mail >/dev/null 2>&1; [[ \$? == 3 ]]"
rm $FAKE_GOG/revoked
touch $FAKE_GOG/mismatch
t "another account allowed: says so" zsh -c "$AG connect --email owner@example.com 2>&1 | grep -q 'another Google account'"
rm $FAKE_GOG/mismatch
touch $FAKE_GOG/keep
t "disconnect: gog cannot forget the account: exit 1, still connected" zsh -c "$AG disconnect --json > $T/d; [[ \$? == 1 ]] && grep -q keychain $T/d && [[ -e $HOME/.config/alta/google/account.json ]] && $AG status --json | grep -q '\"state\": \"ok\"'"
rm $FAKE_GOG/keep
t "disconnect: gog forgets the account" zsh -c "$AG disconnect --json | grep -q '\"email\": \"owner@example.com\"' && [[ ! -e $FAKE_GOG/account.json && ! -e $HOME/.config/alta/google/account.json ]]"
t "status after disconnect: missing" zsh -c "$AG status --json | grep -q '\"state\": \"missing\"'"
# install.sh: Claude Code registration survives a ~/.claude.json written by another session at the same moment
mkdir -p $T/bin $T/reg
cat > $T/bin/claude <<'SH'
#!/bin/zsh
# fake claude: `mcp add` fails $FAIL_ADDS times (a concurrent config write), then records the entry
c=$FAKE_REG/count; n=$(cat $c 2>/dev/null || print 0)
case "$1 $2" in
  "mcp get") [[ -e $FAKE_REG/added ]] ;;
  "mcp add") if (( n < FAIL_ADDS )); then print $((n+1)) > $c; print -u2 "Error: config file changed while saving"; exit 1; fi
             touch $FAKE_REG/added ;;
  *) exit 0 ;;
esac
SH
chmod +x $T/bin/claude
print '#!/bin/sh\nexit 0' > $T/bin/openclaw; chmod +x $T/bin/openclaw   # never the real Gateway config
inst() { FAKE_REG=$T/reg CODEX_HOME=$T/codex PATH=$T/bin:$PATH zsh $ROOT/scripts/install.sh --link-dir $T/lnk; }
t "install: Claude Code add retried after a concurrent write" zsh -c "$(typeset -f inst); T=$T ROOT=$ROOT; rm -rf $T/reg; mkdir -p $T/reg; FAIL_ADDS=2 inst > $T/i && grep -q 'REGISTER Claude Code' $T/i && [[ -e $T/reg/added ]]"
t "install: claude keeps crashing (kqueue): entry merged into ~/.claude.json, other keys kept" zsh -c "$(typeset -f inst); T=$T ROOT=$ROOT; rm -rf $T/reg; mkdir -p $T/reg; print '{\"keep\":1,\"mcpServers\":{\"x\":{}}}' > $HOME/.claude.json; chmod 600 $HOME/.claude.json; FAIL_ADDS=99 inst > $T/i && grep -q 'written to' $T/i && /usr/bin/python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); s=d[\"mcpServers\"]; assert d[\"keep\"]==1 and \"x\" in s and s[\"alta-google\"][\"command\"].endswith(\"/alta-google\") and s[\"alta-google\"][\"args\"]==[\"mcp\"]' $HOME/.claude.json && [[ -n \$(find $HOME/.claude.json -prune -perm 600) ]]"
t "install: entry in ~/.claude.json is kept on the next run" zsh -c "$(typeset -f inst); T=$T ROOT=$ROOT; rm -rf $T/reg; mkdir -p $T/reg; FAIL_ADDS=99 inst > $T/i && grep -q 'KEEP Claude Code mcp alta-google' $T/i"
t "install: claude and the file both fail: says what went wrong, exit 1" zsh -c "$(typeset -f inst); T=$T ROOT=$ROOT; rm -rf $T/reg; mkdir -p $T/reg; print '[]' > $HOME/.claude.json; FAIL_ADDS=99 inst > $T/i; [[ \$? == 1 ]] && grep -q 'FAIL Claude Code registration: Error: config file changed while saving.*not a JSON object' $T/i; rm -f $HOME/.claude.json"
t "install: claude gets stdin from /dev/null" zsh -c "grep -q 'mcp add -s user alta-google -- \$link mcp </dev/null' $ROOT/scripts/install.sh"
t "install: entry already there is kept" zsh -c "$(typeset -f inst); T=$T ROOT=$ROOT; touch $T/reg/added; FAIL_ADDS=0 inst > $T/i && grep -q 'KEEP Claude Code mcp alta-google' $T/i"
print "selftest: $pass passed, $failn failed"
(( failn == 0 ))
