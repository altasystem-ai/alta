#!/bin/zsh
# test-alta-backup-r2.sh: `alta-backup r2-init` against a fake `security` (ALTA_BACKUP_SECURITY) in a temp HOME.
#   1. the two keys go to the Keychain items of connectors/r2 through `security -i` on standard input, never argv;
#   2. ~/.config/alta/backup/r2.yaml is written once (endpoint, bucket; mode 600), never overwritten; no key in it;
#   3. refusals: a bad endpoint, a missing key, an unknown name, a line that is not JSON (exit 3, no value echoed).
# Nothing real: no Keychain, no network.
set -u
E=${0:A:h:h}
AB=$E/scripts/backup/alta-backup
PY=${ALTA_PYTHON:-$(command -v python3.13 || command -v python3)}
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-backup-r2.XXXXXX"); trap 'rm -rf "$T"' EXIT
pass=0; failn=0
ok() { print "ok   $1"; pass=$((pass+1)); }
ko() { print "FAIL $1"; failn=$((failn+1)); }
H=$T/home; mkdir -p $H
cat > $T/security <<'EOF'
#!/bin/sh
# fake security: records its argv and what it reads on stdin; find-generic-password succeeds once stored
echo "argv: $*" >> "$HOME/security.argv"
case "$1" in
  -i) cat >> "$HOME/security.stdin"; : > "$HOME/stored" ;;
  find-generic-password) [ -f "$HOME/stored" ] ;;
esac
EOF
chmod +x $T/security
KID=AKIDtest0123456789; SEC=SECRETtest+abc/def=0123456789
lines() { printf '{"name":"access_key_id","value":"%s"}\n{"name":"secret_access_key","value":"%s"}\n' "$1" "$2"; }
r2() { HOME=$H ALTA_BACKUP_SECURITY=$T/security $PY -I $AB r2-init "$@"; }

out=$(lines $KID $SEC | r2 --endpoint https://acc123.r2.cloudflarestorage.com --bucket alta-backup-test); rc=$?
[[ $rc == 0 && $out == *'"ok": true'* && $out == *'"override_created": true'* ]] && ok "r2-init: ok, override created" || ko "r2-init ($rc): $out"
grep -q "add-generic-password -U -s alta-backup-r2 -a access-key-id .* -w $KID" $H/security.stdin \
  && grep -q "add-generic-password -U -s alta-backup-r2 -a secret-access-key .* -w $SEC" $H/security.stdin \
  && ok "the two keys reach security -i on standard input, as the connector's Keychain items" || ko "security stdin: $(cat $H/security.stdin)"
! grep -q -e $KID -e $SEC $H/security.argv && [[ $out != *$SEC* && $out != *$KID* ]] \
  && ok "no key in any argv of security, nor in the answer" || ko "a key leaked: $(cat $H/security.argv)"
Y=$H/.config/alta/backup/r2.yaml
[[ -f $Y && $(stat -c %a $Y 2>/dev/null || stat -f %Lp $Y) == 600 ]] && grep -q 'endpoint: "https://acc123.r2.cloudflarestorage.com"' $Y && grep -q 'bucket: "alta-backup-test"' $Y \
  && ! grep -q -e $KID -e $SEC $Y && ok "r2.yaml: endpoint and bucket, mode 600, no key" || ko "r2.yaml: $(cat $Y 2>&1)"
print "# mine" >> $Y
out=$(lines $KID $SEC | r2 --endpoint https://other.example.com --bucket other-bucket); rc=$?
[[ $rc == 0 && $out == *'"override_created": false'* ]] && grep -q '^# mine$' $Y && ! grep -q other $Y \
  && ok "a second run updates the keys (-U) and never overwrites r2.yaml" || ko "rerun ($rc): $out"
for args in "--endpoint http://plain.example.com --bucket b-ok" "--endpoint https://x.example.com --bucket B_AD" "--bucket alta-x"; do
  out=$(lines $KID $SEC | r2 ${=args}); rc=$?
  [[ $rc == 3 ]] && ok "refused: $args" || ko "not refused ($rc): $args"
done
out=$(printf '{"name":"access_key_id","value":"%s"}\n' $KID | r2 --endpoint https://x.example.com --bucket alta-x); rc=$?
[[ $rc == 3 && $out != *$KID* ]] && ok "refused: one key missing (value not echoed)" || ko "one key ($rc): $out"
out=$(printf '{"name":"password","value":"%s"}\n' $SEC | r2 --endpoint https://x.example.com --bucket alta-x); rc=$?
[[ $rc == 3 && $out != *$SEC* ]] && ok "refused: an unknown name (value not echoed)" || ko "unknown ($rc): $out"
out=$(printf 'not json %s\n' $SEC | r2 --endpoint https://x.example.com --bucket alta-x); rc=$?
[[ $rc == 3 && $out != *$SEC* ]] && ok "refused: a line that is not JSON (value not echoed)" || ko "not json ($rc): $out"
print "alta-backup r2-init: $pass passed, $failn failed"
(( failn == 0 ))
