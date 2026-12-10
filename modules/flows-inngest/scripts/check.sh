#!/bin/zsh
# scripts/check.sh [--install-only] [--link-dir DIR]   (module flows-inngest)
# Read-only, offline. OK / WARN / FAIL lines, then END. Exit 0 = no FAIL, 1 = at least one FAIL. Never prints a key.
# --install-only: what install.sh puts in place (the server's program, the worker's packages, the queue's program,
# the settings, the command, the LaunchAgents); the three services answering are WARN only, since they may still be
# starting.
set -uo pipefail
ROOT=${0:A:h:h}
source $ROOT/lib.sh
LINKDIR=$HOME/.local/bin; INSTALL_ONLY=0
while (( $# )); do
  case $1 in --install-only) INSTALL_ONLY=1 ;; --link-dir) shift; LINKDIR=$1 ;; *) print "FAIL unknown argument $1"; print END; exit 1 ;; esac
  shift
done
fails=0
ok() { print "OK    $*"; }; warn() { print "WARN  $*"; }; fail() { print "FAIL  $*"; fails=$((fails+1)); }
soft() { if (( INSTALL_ONLY )); then warn "$@"; else fail "$@"; fi }

fi_platform >/dev/null || { warn "the flows engine is installed on macOS only for now: not checked on this machine"; print END; exit 0; }
for f in flows-inngest lib.sh scripts/install.sh scripts/check.sh; do zsh -n $ROOT/$f 2>/dev/null || fail "$f: syntax error"; done
fi_bin_ok && ok "Inngest $FI_VERSION, the pinned archive" || fail "Inngest $FI_VERSION missing or not the pinned one (scripts/install.sh)"
runner=$(fi_runner)
fi_packages_ok $runner && ok "worker packages ($runner)" || fail "worker packages missing in $runner, or not the ones its lock file names now (scripts/install.sh)"
qbin=$(fi_queue_bin) && ok "queue program ($qbin)" || fail "no valkey-server or redis-server: a run in progress would be lost when Inngest restarts (scripts/install.sh)"
if [[ -f $FI_ENV ]]; then
  [[ -n $(fi_env ALTA_FLOWS_QUEUE_PASSWORD) ]] && ok "the queue has its password" || fail "settings $FI_ENV lack the queue's password: Inngest keeps its runs in memory only (scripts/install.sh)"
  [[ -n $(fi_env INNGEST_EVENT_KEY) && -n $(fi_env INNGEST_SIGNING_KEY) ]] && ok "settings $FI_ENV" || fail "settings $FI_ENV lack a key (move the file away, then scripts/install.sh)"
  zmodload -F zsh/stat b:zstat; mode=$(zstat -o +mode $FI_ENV 2>/dev/null); mode=${mode[-3,-1]}
  [[ $mode == 600 ]] && ok "settings readable by the owner only" || fail "settings $FI_ENV are readable by others (mode $mode): chmod 600"
  if [[ -n $(fi_env ALTA_INNGEST_POSTGRES_URI) ]]; then
    [[ $(fi_env ALTA_INNGEST_POSTGRES_URI) == postgres://*@$FI_PG_HOST:$FI_PG_PORT/$FI_PG_DB\?* ]] && ok "store: Postgres, database $FI_PG_DB on $FI_PG_HOST:$FI_PG_PORT" || fail "store: the Postgres address is not the machine's ($FI_PG_HOST:$FI_PG_PORT/$FI_PG_DB)"
    fi_pg_db_there && ok "database $FI_PG_DB is there" || soft "database $FI_PG_DB does not answer (is the machine's Postgres running?)"
  else ok "store: SQLite, $FI_SQLITE"; fi
else fail "settings $FI_ENV missing (scripts/install.sh)"; fi
link=$LINKDIR/flows-inngest
[[ -L $link && ${link:A} == ${ROOT:A}/flows-inngest ]] && ok "command $link" || fail "command $link not linked to this checkout (scripts/install.sh)"
for a in $FI_QUEUE $FI_SERVER $FI_WORKER; do
  if [[ -f $FI_AGENTS/$a.plist ]]; then
    grep -q -i -e 'signing' -e 'event[_-]key' -e 'password' $FI_AGENTS/$a.plist && fail "LaunchAgent $a holds a key: it must not" || ok "LaunchAgent $a"
  else soft "LaunchAgent $a missing (scripts/install.sh)"; fi
done
fi_queue_ok && ok "queue answers on 127.0.0.1:$FI_QUEUE_PORT" || soft "queue does not answer on 127.0.0.1:$FI_QUEUE_PORT ($FI_LOGS/alta-flows-queue.log)"
fi_server_ok && ok "Inngest answers on 127.0.0.1:$FI_PORT" || soft "Inngest does not answer on 127.0.0.1:$FI_PORT ($FI_LOGS/alta-flows-inngest.log)"
fi_worker_ok && ok "worker answers on 127.0.0.1:$FI_WORKER_PORT" || soft "worker does not answer on 127.0.0.1:$FI_WORKER_PORT ($FI_LOGS/alta-flows-worker.log)"
print END
(( fails == 0 ))
