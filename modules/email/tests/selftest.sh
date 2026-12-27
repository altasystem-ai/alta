#!/bin/zsh
# tests/selftest.sh (module email): email-deliver against the real alta-google of ../google-tools over its fake gog, in a
# temp HOME. No network, no Keychain, no mail: what would leave is written in $T/gog/sent.jsonl. Exit 1 on any failure.
set -uo pipefail
ROOT=${0:A:h:h}
T=$(mktemp -d "${TMPDIR:-/tmp}/email-selftest.XXXXXX"); T=${T:A}
trap 'rm -rf $T' EXIT
pass=0; failn=0
t() { local name=$1; shift; if "$@" >$T/out 2>&1; then pass=$((pass+1)); print "ok   $name"; else failn=$((failn+1)); print "FAIL $name"; sed 's/^/     /' $T/out; fi }
is() { [[ $1 == $2 ]] || { print -r -- "got: $1"; return 1; } }
GT=$ROOT/../google-tools
[[ -x $GT/alta-google ]] || { print "SKIP no google-tools next to this module"; exit 0; }
export HOME=$T/home XDG_CONFIG_HOME=$T/home/.config FAKE_GOG=$T/gog ALTA_GOG=$GT/tests/fake-gog
export ALTA_GOOGLE=$GT/alta-google ALTA_HOOK=$T/alta-hook ALTA_GOOGLE_CLIENT=$T/client.json
mkdir -p $HOME $FAKE_GOG
print '{"installed":{"client_id":"123-abc.apps.googleusercontent.com","client_secret":"GOCSPX-test"}}' > $T/client.json
print '#!/bin/sh\n[ "$*" = "param email address" ] && cat "'$T'/address"' > $T/alta-hook; chmod +x $T/alta-hook
: > $T/address
print '%PDF-1.4 the brief' > $T/a.pdf
ED=$ROOT/email-deliver
sent() { [[ -e $FAKE_GOG/sent.jsonl ]] && wc -l < $FAKE_GOG/sent.jsonl | tr -d ' ' || print 0; }
put() { $ED put "${2:-$T/a.pdf}" /Alta "$1" 2>$T/err; }

t "no address chosen: no-address" is "$(put 'Morning 1')" "UPLOADFAIL no-address"
print 'a@example.com, b@example.com' > $T/address
t "two addresses are not one: no-address" is "$(put 'Morning 1')" "UPLOADFAIL no-address"
print 'reader@example.com' > $T/address
t "Google not connected: not-allowed" is "$(put 'Morning 1')" "UPLOADFAIL not-allowed"
$ALTA_GOOGLE connect --email owner@example.com --json >/dev/null
t "connected, sending not allowed: not-allowed" is "$(put 'Morning 1')" "UPLOADFAIL not-allowed"
t "nothing left so far" is "$(sent)" 0
$ALTA_GOOGLE connect --send --json >/dev/null
t "sent: the delivered path, without the address" is "$(put 'Morning 1')" "email/Morning 1"
t "one mail, to the chosen address, the title as subject and file name" grep -q '"to": "reader@example.com", "subject": "Morning 1", "body": "Morning 1", "attach": "[^"]*/Morning 1.pdf", "bytes": 19' $FAKE_GOG/sent.jsonl
t "the same title again: exists, not sent twice" is "$(put 'Morning 1') $(sent)" "UPLOADFAIL exists 1"
print 'other@example.com' > $T/address
t "the address changed: the same title goes to the new one" is "$(put 'Morning 1') $(sent)" "email/Morning 1 2"
touch $FAKE_GOG/send_refused
t "refused by Gmail: send-failed" is "$(put 'Morning 2')" "UPLOADFAIL send-failed"
t "the address is not in the reason" zsh -c "[[ -s $T/err ]] && ! grep -q other@example.com $T/err"
rm $FAKE_GOG/send_refused
t "refused once, sent the next time" is "$(put 'Morning 2')" "email/Morning 2"
print '#!/bin/sh\nexit 5' > $T/slow; chmod +x $T/slow
t "no answer in time: unanswered, then never again by itself" is "$(ALTA_GOOGLE=$T/slow put 'Morning 3') $(put 'Morning 3') $(sent)" "UPLOADFAIL unanswered UPLOADFAIL exists 3"
print 'text' > $T/a.txt
t "not a PDF, no file, a bad title" is "$(put X $T/a.txt) $(put X $T/none) $(put a/b)" "UPLOADFAIL not-a-pdf UPLOADFAIL no-file UPLOADFAIL bad-title"
t "no alta-google: no-backend" is "$(ALTA_GOOGLE=/nonexistent PATH=/usr/bin:/bin put X)" "UPLOADFAIL no-backend"
t "pull: NONE" is "$($ED pull /Alta 'Morning 1' $T/x)" "NONE"
$ED send x >/dev/null 2>&1; t "another verb: exit 2" is $? 2
t "the ledger is private and holds no address" zsh -c "[[ -n \$(find $HOME/.local/share/email/sent.jsonl -perm 600) ]] && ! grep -q '@' $HOME/.local/share/email/sent.jsonl"
print "selftest: $pass ok, $failn failed"
(( failn == 0 ))
