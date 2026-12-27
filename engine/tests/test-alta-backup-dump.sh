#!/bin/zsh
# test-alta-backup-dump.sh: `alta-backup dump` against a fake pg_dump and pg_dumpall (ALTA_BACKUP_PG_BIN) in a temp HOME.
#   1. Alta's own Postgres: the port and the role of the address file (~/.config/alta/database.toml), no password;
#   2. the owner's Postgres with a password: the one Alta keeps goes in the environment of pg_dump, never in an
#      argument, the answer or the log; the roles are listed without their passwords;
#   3. no address file and no Homebrew cluster: the dump says why and fails;
#   4. a dump that fails never removes the ones of the days before; one that is made keeps the last three;
#   5. `tick`: a night with no target ready is tried again in the evening, and a state file cut short stops nothing.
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
[ -e "$HOME/pg.down" ] && exit 1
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

H=$T/own; D=$H/.local/share/backup/dumps
for d in 2020-01-01 2020-01-02 2020-01-03 2020-01-04; do mkdir -p $D/$d; print x > $D/$d/gbrain-postgres.dump; done
touch $H/pg.down; dump $H >/dev/null; rc=$?
[[ $rc == 1 && -s $D/2020-01-01/gbrain-postgres.dump && -s $D/2020-01-04/gbrain-postgres.dump ]] && ok "a failed dump removes none of the days before" || ko "failed dump ($rc): $(ls $D)"
rm $H/pg.down; dump $H >/dev/null; rc=$?
[[ $rc == 0 && ! -e $D/2020-01-01 && -s $D/2020-01-04/gbrain-postgres.dump && $(ls $D | wc -l | tr -d ' ') == 3 ]] && ok "a dump made keeps the last three days" || ko "kept ($rc): $(ls $D)"

H=$T/tick; S=$H/.local/share/backup/state; mkdir -p $S $H/.config/alta/backup
for c in local-disk r2; do print 'enabled: false' > $H/.config/alta/backup/$c.yaml; done   # never a real disk or bucket
print -n '{"nightly": "20' > $S/_schedule.json
tick() { HOME=$H ALTA_BACKUP_NOW=$1 $PY -I $AB tick --no-hold; }
out=$(tick 2030-01-02T01:00:00); rc=$?
[[ $rc == 2 && $out == *'"verb": "nightly"'* ]] && ! grep -q '"nightly": "2030' $S/_schedule.json \
  && ok "tick: a state file cut short stops nothing; a night with no target ready is not done" || ko "tick 01:00 ($rc): $out / $(cat $S/_schedule.json)"
out=$(tick 2030-01-02T18:00:00)
[[ $out == *'"verb": "nightly"'* && $out == *'"verb": "status"'* ]] && grep -q '"status": "2030-01-02"' $S/_schedule.json \
  && ok "tick: the evening tries the night's backup again, then says the status" || ko "tick 18:00: $out"

# A copy of the engine with one target of its own, which answers that its last snapshot is fresh.
C=$T/engine; mkdir -p $C/scripts; cp -R $E/lib $E/backup $C/; cp -R $E/scripts/backup $E/scripts/install $C/scripts/
rm -rf $C/backup/connectors/*; mkdir $C/backup/connectors/nas
print 'name: nas\ntype: custom' > $C/backup/connectors/nas/connector.yaml
print -r -- '#!/bin/sh
echo "{\"ok\": true, \"details\": {\"last_snapshot_age_h\": 2}}"' > $C/backup/connectors/nas/connector; chmod +x $C/backup/connectors/nas/connector
H=$T/incomplete; S=$H/.local/share/backup/state; mkdir -p $S
print -r '{"backup": {"ok": true, "exit": 0, "details": {"warning": "incomplete: some files could not be read (see log)"}}}' > $S/nas.json
out=$(HOME=$H $PY -I $C/scripts/backup/alta-backup status nas); rc=$?
[[ $rc == 0 && $out == *'"warn": "last backup incomplete: some files'* ]] && ok "status: a backup that left files out says so, however young" || ko "incomplete ($rc): $out"

print "alta-backup dump: $pass passed, $failn failed"
(( failn == 0 ))
