#!/bin/zsh
# scripts/install.sh [--dry-run] [--no-service] [--store auto|postgres|sqlite] [--link-dir DIR]   (module flows-inngest)
#
# Idempotent installer of the engine of flows (Inngest, self-hosted on this machine):
#   1. the Inngest server, at its pinned version, downloaded from its release and checked by its sha256
#   2. the worker's packages (runners/inngest of this checkout: the Inngest SDK), as its lock file says
#   3. the store: a database of its own, "inngest", in the machine's Postgres when the memory part installed one
#      (127.0.0.1:5432, next to the brain's database, never inside it); else Inngest's own SQLite file. Chosen once: a
#      machine keeps the store it has (its runs in progress live there)
#   4. the queue: Valkey (from Homebrew), or a Redis the machine already has. Inngest keeps its runs in progress
#      there, in a file of the flows home: without it a restart of Inngest or of the machine loses them
#   5. the settings: an event key, a signing key and the queue's password made here, in <flows home>/inngest.env (0600)
#   6. the command: ~/.local/bin/flows-inngest
#   7. three services kept running by LaunchAgents, on 127.0.0.1 only: the queue (8287), the Inngest server (8288)
#      and the worker (3939); then it waits until they answer
# Never deletes: a file in the way is archived to ~/.local/share/archive/<date>/flows-inngest/. --dry-run writes nothing.
# Exit 0 = installed (or nothing to do; also on a machine it does not run on, with a WARN), 1 = failed, 2 = bad usage.
set -euo pipefail
ROOT=${0:A:h:h}
source $ROOT/lib.sh
LINKDIR=$HOME/.local/bin; DRY=0; SERVICE=1; STORE=auto
while (( $# )); do
  case $1 in
    --dry-run) DRY=1 ;;
    --no-service) SERVICE=0 ;;
    --store) shift; STORE=${1:?--store needs auto, postgres or sqlite}; [[ $STORE == (auto|postgres|sqlite) ]] || { print -u2 "install.sh: --store is auto, postgres or sqlite"; exit 2; } ;;
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    -h|--help) sed -n '2,17p' $0; exit 0 ;;
    *) print -u2 "install.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
run() { if (( DRY )); then print "  would run: ${(q-)@}"; else "$@"; fi }
rc=0

plat=$(fi_platform) || { print "WARN the flows engine is installed on macOS only for now; nothing installed on this machine"; exit 0; }
[[ -x $FI_NODE ]] || { print "FAIL node is missing; the Alta installer installs it"; exit 1; }

# 1 · the Inngest server
if fi_bin_ok; then print "KEEP Inngest $FI_VERSION"
else
  want=$(fi_sha $plat); name=inngest_${FI_VERSION}_$plat.tar.gz
  print "DOWNLOAD Inngest $FI_VERSION ($name, checked by its sha256)"
  if (( ! DRY )); then
    tmp=$(mktemp -d ${TMPDIR:-/tmp}/flows-inngest.XXXXXX); trap 'rm -rf $tmp' EXIT
    $FI_CURL -sfL --proto '=https' -o $tmp/$name $FI_URL/$name || { print "FAIL Inngest did not download: check the network, then run this again"; exit 1; }
    got=$($FI_SHASUM -a 256 $tmp/$name | awk '{print $1}')
    [[ $got == $want ]] || { print "FAIL the archive is not the pinned one (sha256 $got, expected $want): nothing installed"; exit 1; }
    $FI_TAR -xzf $tmp/$name -C $tmp inngest || { print "FAIL the archive could not be opened"; exit 1; }
    mkdir -p ${FI_BIN:h}; mv $tmp/inngest $FI_BIN.tmp && chmod 755 $FI_BIN.tmp && mv $FI_BIN.tmp $FI_BIN
    print -r -- $want > $FI_BIN.sha256
  fi
fi

# 2 · the worker's packages
runner=$(fi_runner)
if [[ ! -f $runner/worker.mjs ]]; then print "FAIL no worker at $runner (ALTA_ENGINE names the engine's checkout)"; exit 1
elif fi_packages_ok $runner; then print "KEEP worker packages ($runner)"
else print "INSTALL worker packages (the Inngest SDK, as $runner/package-lock.json says)"
  npmlog=$(mktemp ${TMPDIR:-/tmp}/flows-inngest-npm.XXXXXX)
  ( cd $runner && run $FI_NPM ci --omit=dev --no-audit --no-fund >$npmlog 2>&1 ) || { tail -20 $npmlog; rm -f $npmlog; print "FAIL the worker's packages did not install"; exit 1; }
  (( DRY )) && cat $npmlog; rm -f $npmlog
  (( DRY )) || fi_lock_sha $runner > $runner/node_modules/.alta-lock
fi

# 3 · the store, chosen once
have=""; [[ -f $FI_ENV ]] && { [[ -n $(fi_env ALTA_INNGEST_POSTGRES_URI) ]] && have=postgres || have=sqlite; }
if [[ -n $have ]]; then
  [[ $STORE != auto && $STORE != $have ]] && print "WARN this machine's flows engine already keeps its state in $have: kept (its runs in progress live there)"
  store=$have
elif [[ $STORE == sqlite ]]; then store=sqlite
elif fi_pg_there; then store=postgres
elif [[ $STORE == postgres ]]; then print "FAIL no Postgres with the brain's database answers on $FI_PG_HOST:$FI_PG_PORT: install the memory part first, or use --store sqlite"; exit 1
else store=sqlite; fi
if [[ $store == postgres ]]; then
  if fi_pg_db_there; then print "KEEP database $FI_PG_DB (Postgres on $FI_PG_HOST:$FI_PG_PORT)"
  else print "CREATE database $FI_PG_DB in the machine's Postgres ($FI_PG_HOST:$FI_PG_PORT), next to $FI_PG_BRAIN"
    run $(fi_pgbin)/createdb -h $FI_PG_HOST -p $FI_PG_PORT $FI_PG_DB || { print "FAIL the database $FI_PG_DB could not be created"; exit 1; }
  fi
else print "$([[ -d $FI_SQLITE ]] && print KEEP || print USE) Inngest's own SQLite file ($FI_SQLITE): this machine has no Postgres with the brain's database"
  run mkdir -p $FI_SQLITE
fi

# 4 · the queue's program
if qbin=$(fi_queue_bin); then print "KEEP queue program ($qbin)"
else
  print "INSTALL Valkey with Homebrew: the queue Inngest keeps its runs in progress in"
  [[ -x $FI_BREW ]] || { print "FAIL Homebrew is missing; the Alta installer installs it"; exit 1; }
  if (( DRY )); then print "  would run: $FI_BREW install valkey"
  else
    brewlog=$(mktemp ${TMPDIR:-/tmp}/flows-inngest-brew.XXXXXX)
    HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_ENV_HINTS=1 $FI_BREW install valkey >$brewlog 2>&1 || { tail -20 $brewlog; rm -f $brewlog; print "FAIL Valkey did not install: check the network, then run this again"; exit 1; }
    rm -f $brewlog
    qbin=$(fi_queue_bin) || { print "FAIL Valkey is installed but valkey-server is not found"; exit 1; }
  fi
fi

# 5 · the settings (keys are made once and never printed)
if [[ -n $(fi_env INNGEST_EVENT_KEY) && -n $(fi_env INNGEST_SIGNING_KEY) ]]; then print "KEEP settings $FI_ENV"
else
  print "WRITE settings $FI_ENV (0600): an event key and a signing key made on this machine"
  if (( ! DRY )); then
    mkdir -p -m 700 $FI_STATE
    ( umask 077
      { print "INNGEST_BASE_URL=http://127.0.0.1:$FI_PORT"
        print "INNGEST_EVENT_KEY=$($FI_OPENSSL rand -hex 16)"
        print "INNGEST_SIGNING_KEY=$($FI_OPENSSL rand -hex 32)"
        if [[ $store == postgres ]]; then print "ALTA_INNGEST_POSTGRES_URI=$(fi_pg_uri)"; fi
      } > $FI_ENV.tmp && mv $FI_ENV.tmp $FI_ENV )
    [[ -n $(fi_env INNGEST_EVENT_KEY) && -n $(fi_env INNGEST_SIGNING_KEY) ]] || { print "FAIL the keys could not be made (openssl)"; exit 1; }
  fi
fi
# the queue's password: added once, also to the settings of a machine installed before the queue
newqueue=0
if [[ -z $(fi_env ALTA_FLOWS_QUEUE_PASSWORD) ]]; then
  print "WRITE the queue's password in $FI_ENV"
  newqueue=1
  if (( ! DRY )); then
    qpass=$($FI_OPENSSL rand -hex 24)
    [[ -n $qpass ]] || { print "FAIL the queue's password could not be made (openssl)"; exit 1; }
    ( umask 077; print -r -- "ALTA_FLOWS_QUEUE_PASSWORD=$qpass" >> $FI_ENV ); chmod 600 $FI_ENV
  fi
fi

# 6 · command
src=$ROOT/flows-inngest; link=$LINKDIR/flows-inngest
if [[ -L $link && ${link:A} == ${src:A} ]]; then print "KEEP $link"
else
  if [[ -e $link && ! -L $link ]]; then arch=$HOME/.local/share/archive/$(date +%F)/flows-inngest
    print "ARCHIVE $link to $arch/"; run mkdir -p $arch; run mv $link $arch/flows-inngest.$(date +%H%M%S); fi
  print "LINK $link -> $src"; run mkdir -p $LINKDIR; run ln -sfn $src $link
fi

# 7 · services
service() {   # service <label> <verb> <log name> <port>
  local label=$1 verb=$2 log=$FI_LOGS/$3.log port=$4 file=$FI_AGENTS/$1.plist plist
  plist=$(cat <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key><array>
    <string>/bin/zsh</string><string>$src</string><string>$verb</string>
  </array>
  <key>WorkingDirectory</key><string>$FI_STATE</string>
  <key>EnvironmentVariables</key><dict><key>ALTA_ENGINE</key><string>${runner:h:h}/engine</string><key>ALTA_FLOWS_HOME</key><string>$FI_STATE</string></dict>
  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ProcessType</key><string>Background</string>
  <key>StandardOutPath</key><string>$log</string><key>StandardErrorPath</key><string>$log</string>
</dict></plist>
EOF
)
  if [[ -f $file && $(cat $file) == $plist ]]; then print "KEEP LaunchAgent $label"
  else
    print "WRITE LaunchAgent $label (127.0.0.1:$port)"
    if (( ! DRY )); then mkdir -p $FI_AGENTS $FI_LOGS; print -r -- $plist > $file.tmp && mv $file.tmp $file
      # A service whose plist changed is stopped, then loaded again from the new one. launchd takes a moment to let go
      # of a service it stops (it still answers `print` meanwhile): wait until it is gone, or the load below would be
      # skipped and the service would stay stopped.
      if $FI_LAUNCHCTL print gui/$UID/$label >/dev/null 2>&1; then
        $FI_LAUNCHCTL bootout gui/$UID/$label >/dev/null 2>&1 || true
        local n=$(( ${ALTA_FI_STOP_WAIT:-20} * 2 )) i
        for (( i = 0; i < n; i++ )); do $FI_LAUNCHCTL print gui/$UID/$label >/dev/null 2>&1 || break; sleep 0.5; done
        if $FI_LAUNCHCTL print gui/$UID/$label >/dev/null 2>&1; then print "FAIL $label did not stop: it still runs its old settings ($log)"; rc=1; return; fi
      fi
    fi
  fi
  if $FI_LAUNCHCTL print gui/$UID/$label >/dev/null 2>&1; then print "KEEP $label loaded"
  else print "LOAD $label"; run $FI_LAUNCHCTL bootstrap gui/$UID $file || { print "FAIL $label did not load ($log)"; rc=1; }; fi
}
if (( SERVICE )); then
  busy=$( { /usr/sbin/lsof -nP -iTCP:$FI_PORT -sTCP:LISTEN 2>/dev/null || true; } | awk 'NR==2{print $1 " pid " $2}')
  [[ -n $busy ]] && ! fi_server_ok && print "WARN port $FI_PORT is used by $busy: set ALTA_INNGEST_PORT to a free port and run this again"
  wasup=0; $FI_LAUNCHCTL print gui/$UID/$FI_SERVER >/dev/null 2>&1 && wasup=1
  workerup=0; $FI_LAUNCHCTL print gui/$UID/$FI_WORKER >/dev/null 2>&1 && workerup=1
  service $FI_QUEUE queue alta-flows-queue $FI_QUEUE_PORT
  service $FI_SERVER server alta-flows-inngest $FI_PORT
  service $FI_WORKER worker alta-flows-worker $FI_WORKER_PORT
  # a server that ran before the queue was there starts again, to keep its runs in the queue from now on
  if (( newqueue && wasup )); then print "RESTART $FI_SERVER (it now keeps its runs in the queue)"; run $FI_LAUNCHCTL kickstart -k gui/$UID/$FI_SERVER || true; fi
  # a worker that already ran keeps the code it loaded: it starts again, to run this checkout as it is now (an update
  # of Alta changes that code). Its runs in progress go on: Inngest calls it again.
  if (( workerup )); then print "RESTART $FI_WORKER (it runs the worker's code as it is now)"; run $FI_LAUNCHCTL kickstart -k gui/$UID/$FI_WORKER || true; fi
  # the services take up to a minute to answer on a busy machine: wait for them, so that what comes next finds them
  if (( ! DRY && rc == 0 )); then
    wait=${ALTA_FI_WAIT:-90}; up=0
    for (( i = 0; i < wait; i++ )); do fi_queue_ok && fi_server_ok && fi_worker_ok && { up=1; break; }; sleep 1; done
    if (( up )) || { fi_queue_ok && fi_server_ok && fi_worker_ok; }; then print "READY the queue, Inngest and the worker answer"
    elif (( wait > 0 )); then print "FAIL the services do not all answer after ${wait}s: flows-inngest status says which, and where its log is"; rc=1
    else print "WARN the services do not all answer yet: flows-inngest status says which, and where its log is"; fi
  fi
fi
exit $rc
