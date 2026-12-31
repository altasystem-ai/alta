#!/bin/zsh
# test-alta-postgres.sh: alta-postgres starts Alta's own Postgres after a stop without warning, and never beside a
# Postgres at work. With fakes; and, where a real Postgres is found (ALTA_TEST_PG_BIN, else the usual folders) and the
# test does not run as root, on a real cluster in a temporary folder.
set -u
S=${0:A:h:h}/scripts/run/alta-postgres
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-pg.XXXXXX"); T=${T:A}
typeset -a mine
trap 'for p in $mine; do kill -9 $p 2>/dev/null; done; rm -rf "$T"' EXIT
pass=0; failn=0
t() { if eval "$2"; then print "ok   $1"; pass=$((pass+1)); else print "FAIL $1"; failn=$((failn+1)); fi }
D="$T/data folder/postgres"; mkdir -p "$D"
# the fake server: says its process number and its arguments, and ends; "stay" waits (a server at work)
cat > $T/postgres <<'X'
#!/bin/sh
echo "$$ $*" > "$OUT"
[ -z "${STAY:-}" ] || while :; do sleep 1; done
X
chmod +x $T/postgres
export OUT=$T/out
start() { rm -f $OUT; $S $T/postgres -D "$D" -h 127.0.0.1 -p 5432 -k "$D" 2> $T/err; }
locks() { print -l $1 "$D" 1798000000 5432 "$D" 127.0.0.1 "  123456  0" ready > "$D/postmaster.pid"; print -l $1 "$D" 1798000000 5432 "$D" > "$D/.s.PGSQL.5432.lock"; }
first() { sed -n 1p "$D/$1"; }

start
t "no lock: the server starts with its arguments" '[[ $(cut -d" " -f2- $OUT) == "-D $D -h 127.0.0.1 -p 5432 -k $D" && ! -s $T/err ]]'
sleep 600 & other=$!; mine+=$other
locks $other; tail -n +2 "$D/postmaster.pid" > $T/rest; start
me=$(cut -d" " -f1 $OUT)
t "a number another program has now: both locks take the number the server starts with" '[[ $(first postmaster.pid) == $me && $(first .s.PGSQL.5432.lock) == $me ]]'
t "the rest of the lock is kept, nothing else is left, and the log says so" 'cmp -s $T/rest =(tail -n +2 "$D/postmaster.pid") && [[ $(ls -A "$D" | wc -l | tr -d " ") == 2 && $(grep -c "taken over" $T/err) == 2 ]]'
t "the other program still runs" 'kill -0 $other'
sleep 0 & gone=$!; wait $gone
locks $gone; start
t "a number nobody has: left to Postgres, which sees it by itself" '[[ $(first postmaster.pid) == $gone && ! -s $T/err ]]'
OUT=$T/out2 STAY=1 $T/postgres -D "$D" -k "$D" & srv=$!; mine+=$srv; sleep 1
locks $srv; start
t "a server at work on this folder keeps its lock" '[[ $(first postmaster.pid) == $srv && ! -s $T/err ]]'
child=$(ps -A -o pid= -o ppid= | awk -v p=$srv '$2 == p { print $1; exit }')
locks $child; start
t "a process of that server keeps its lock too" '[[ -n $child && $(first postmaster.pid) == $child && ! -s $T/err ]] || ! kill -0 $child 2>/dev/null'
kill -9 $srv
OUT=$T/out2 STAY=1 $T/postgres -D "$T/data folder/postgres2" & srv2=$!; mine+=$srv2; sleep 1
locks $srv2; start
t "a Postgres of another folder is another program" '[[ $(first postmaster.pid) == $(cut -d" " -f1 $OUT) ]]'
print "not a number" > "$D/postmaster.pid"; rm -f "$D/.s.PGSQL.5432.lock"; start
t "a lock that is not one is left as it is" '[[ $(first postmaster.pid) == "not a number" ]]'
$S $T/postgres 2>/dev/null; rc=$?
t "without -D DATA: refused" '(( rc == 2 ))'

found=(/opt/homebrew/opt/postgresql@*/bin(N) /usr/local/opt/postgresql@*/bin(N) /usr/lib/postgresql/*/bin(N))
PGB=${ALTA_TEST_PG_BIN:-${found[1]:-}}
if [[ -z $PGB || ! -x $PGB/postgres || $EUID == 0 ]]; then print "SKIP the real Postgres: none here, or run as root"
else
  C=$T/c; P=$(( 20000 + RANDOM % 20000 )); export LC_ALL=C
  $PGB/initdb -D $C -U alta --auth=trust -E UTF8 --locale=C > /dev/null 2>&1
  args=($PGB/postgres -D $C -h 127.0.0.1 -p $P -k $C)
  up() { for i in {1..60}; do $PGB/pg_isready -q -h 127.0.0.1 -p $P && return 0; sleep 0.25; done; return 1; }
  sql() { $PGB/psql -h 127.0.0.1 -p $P -U alta -d postgres -Atc "$1" 2>&1; }
  crash() { kill -9 $1; wait $1 2>/dev/null; for i in {1..40}; do pgrep -P $1 >/dev/null || break; sleep 0.25; done; sleep 1; }
  $S $args > $T/log 2>&1 & pg=$!; mine+=$pg; up
  sql "create table kept as select 42 as n" > /dev/null
  crash $pg
  sed -i.bak "1s/.*/$other/" $C/postmaster.pid $C/.s.PGSQL.$P.lock; rm -f $C/*.bak $C/.*.bak
  $args > $T/log1 2>&1; rc=$?
  t "real Postgres: started alone, it refuses its old lock (the breakdown)" '(( rc != 0 )) && grep -q "already exists" $T/log1'
  $S $args > $T/log2 2>&1 & pg=$!; mine+=$pg
  t "real Postgres: started by alta-postgres, it answers and its data is there" 'up && [[ $(sql "select n from kept") == 42 ]]'
  t "its lock has its own number" '[[ $(sed -n 1p $C/postmaster.pid) == $pg ]]'
  $S $args > $T/log3 2>&1; rc=$?
  t "real Postgres: a second start beside the one at work is refused, which goes on" '(( rc != 0 )) && [[ $(sed -n 1p $C/postmaster.pid) == $pg && $(sql "select 1") == 1 ]]'
  sed -i.bak "1s/.*/$other/" $C/postmaster.pid; rm -f $C/*.bak
  $S $args -c port=$((P+1)) > $T/log4 2>&1; rc=$?
  t "real Postgres: even with a wrong number in its lock, the one at work is not doubled (its shared memory)" '(( rc != 0 )) && [[ $(sql "select 1") == 1 ]]'
  kill -INT $pg; wait $pg 2>/dev/null
fi
print "\n$pass passed, $failn failed"
(( failn == 0 ))
