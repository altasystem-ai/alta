#!/bin/zsh
# test-alta-backup-dump.sh: `alta-backup dump` against a fake pg_dump and pg_dumpall (ALTA_BACKUP_PG_BIN) in a temp HOME.
#   1. Alta's own Postgres: the port and the role of the address file (~/.config/alta/database.toml), no password;
#   2. the owner's Postgres with a password: the one Alta keeps goes in the environment of pg_dump, never in an
#      argument, the answer or the log; the roles are listed without their passwords;
#   3. no address file and no Homebrew cluster: the dump says why and fails.
# Nothing real: no Postgres, no Keychain, no network.
set -u
E=${0:A:h:h}
AB=$E/scripts/backup/alta-backup
PY=${ALTA_PYTHON:-$(command -v python3.13 || command -v python3)}
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-backup-dump.XXXXXX"); trap 'rm -rf "$T"' EXIT
pass=0; failn=0
ok() { print "ok   $1"; pass=$((pass+1)); }
ko() { print "FAIL $1"; failn=$((failn+1)); }
mkdir -p $T/pg
for n in pg_dump pg_dumpall; do
  cat > $T/pg/$n <<'EOS'
#!/bin/sh
# fake: records its argv, its role and whether a password was given (never its value); writes a dump on stdout
echo "$(basename "$0") $* user=${PGUSER:-} password=${PGPASSWORD:+given}" >> "$HOME/pg.calls"
echo "fake dump"
EOS
  chmod +x $T/pg/$n
done
SECRET=k3pt-by-alta-0123456789
mkdir -p $T/pgdata   # no Homebrew data folder: the machine's own running cluster is never found
dump() { HOME=$1 ALTA_BACKUP_PG_BIN=$T/pg ALTA_BACKUP_PG_DATA=$T/pgdata ALTA_DATABASE_KEYCHAIN=file $PY -I $AB dump --no-hold; }
addr() { mkdir -p $1/.config/alta; printf 'provider = "%s"\nhost = "127.0.0.1"\nport = %s\nrole = "%s"\npassword = "%s"\n' $2 $3 $4 $5 > $1/.config/alta/database.toml; chmod 600 $1/.config/alta/database.toml; }

H=$T/own; mkdir -p $H; addr $H own 5433 me none
out=$(dump $H); rc=$?
[[ $rc == 0 && $out == *'"ok": true'* && $out == *'"via": "local-pg_dump"'* ]] && ok "own Postgres: the dump is made" || ko "own ($rc): $out"
grep -q "^pg_dump -h 127.0.0.1 -p 5433 -d gbrain -Fc user=me password=$" $H/pg.calls && grep -q "^pg_dumpall -h 127.0.0.1 -p 5433 -g user=me password=$" $H/pg.calls \
  && ok "own Postgres: the port and the role of the address file, no password" || ko "calls: $(cat $H/pg.calls 2>&1)"
f=($H/.local/share/backup/dumps/*/gbrain-postgres.dump(N))
[[ -n $f && $(stat -c %a $f[1] 2>/dev/null || stat -f %Lp $f[1]) == 600 ]] && ok "the dump file is the owner's only (600)" || ko "dump file: $f"

H=$T/existing; mkdir -p $H; addr $H existing 5432 alta keychain
print -r -- $SECRET > $H/.config/alta/database.key; chmod 600 $H/.config/alta/database.key
out=$(dump $H); rc=$?
[[ $rc == 0 && $out == *'"ok": true'* ]] && grep -q "^pg_dump -h 127.0.0.1 -p 5432 -d gbrain -Fc user=alta password=given$" $H/pg.calls \
  && grep -q "^pg_dumpall -h 127.0.0.1 -p 5432 -g --no-role-passwords user=alta password=given$" $H/pg.calls \
  && ok "the owner's Postgres: Alta's role, its password in the environment, the roles without their passwords" || ko "existing ($rc): $out / $(cat $H/pg.calls 2>&1)"
! grep -rq -- $SECRET $H/pg.calls $H/.local 2>/dev/null && [[ $out != *$SECRET* ]] \
  && ok "the password is in no argument, no answer, no log and no file of the backup" || ko "the password leaked"

H=$T/none; mkdir -p $H
out=$(dump $H); rc=$?
[[ $rc == 1 && $out == *'"ok": false'* && $out == *'no running Homebrew'* && ! -e $H/pg.calls ]] && ok "no address file and no cluster: a failure that says why, nothing run" || ko "none ($rc): $out"

print "alta-backup dump: $pass passed, $failn failed"
(( failn == 0 ))
