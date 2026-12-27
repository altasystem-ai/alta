# lib.sh: shared settings of the module flows-inngest (sourced by scripts/install.sh, scripts/check.sh, flows-inngest).
# Everything is pinned here: the Inngest server's version and the sha256 of each archive, the ports. Change them here only.
FI_VERSION=1.53.0
# <system>_<arch>|sha256 of inngest_<version>_<system>_<arch>.tar.gz (checksums.txt of the release, checked 2026-12-10)
FI_ARCHIVES=(
  "darwin_arm64|41a8410a936680ebee520ec0a6cc4c98f8a8da9f2410feaba73d75c8b6c78871"
  "darwin_amd64|06cdb4e98fe0e419ea2a8f1aa76d93ebe6090a138f580a1ab142d45a77285224"
)
FI_URL=https://github.com/inngest/inngest/releases/download/v$FI_VERSION
FI_PORT=${ALTA_INNGEST_PORT:-8288}                      # the Inngest server: its API and its dashboard, 127.0.0.1 only
FI_GATEWAY_PORT=${ALTA_INNGEST_GATEWAY_PORT:-8289}
FI_WORKER_PORT=${ALTA_FLOW_WORKER_PORT:-3939}           # the worker that does the steps, 127.0.0.1 only
FI_QUEUE_PORT=${ALTA_FLOWS_QUEUE_PORT:-8287}            # the queue (Valkey or Redis) Inngest keeps its runs in progress in, 127.0.0.1 only
FI_STATE=${ALTA_FLOWS_HOME:-$HOME/.local/state/alta/flows}   # the flows home (server/flows/store.mjs)
FI_ENV=$FI_STATE/inngest.env                            # keys and addresses, 0600; read by both services and by the server
FI_DATA=${ALTA_FLOWS_INNGEST_DATA:-$HOME/.local/share/alta/flows-inngest}
FI_BIN=$FI_DATA/$FI_VERSION/inngest
FI_QUEUE_DIR=$FI_STATE/queue                            # the queue's own file (append-only), so a run in progress survives a restart
FI_QUEUE=ai.altasystem.flows-queue
FI_SERVER=ai.altasystem.flows-inngest
FI_WORKER=ai.altasystem.flows-worker
FI_AGENTS=$HOME/Library/LaunchAgents
FI_LOGS=$HOME/Library/Logs
# The database the owner's need `database` is bound to (the memory part sets it up): Inngest gets a database of its own.
FI_DB=inngest

# overridable commands (tests)
FI_CURL=${ALTA_CURL:-/usr/bin/curl}
FI_SHASUM=${ALTA_SHASUM:-/usr/bin/shasum}
FI_TAR=${ALTA_TAR:-/usr/bin/tar}
FI_OPENSSL=${ALTA_OPENSSL:-/usr/bin/openssl}
FI_LAUNCHCTL=${ALTA_LAUNCHCTL:-/bin/launchctl}
FI_NODE=${ALTA_NODE:-$(command -v node || print /opt/homebrew/bin/node)}
FI_NPM=${ALTA_NPM:-$(command -v npm || print /opt/homebrew/bin/npm)}
FI_BREW=${ALTA_BREW:-$(command -v brew || print /opt/homebrew/bin/brew)}

fi_field() { print -r -- ${${(s:|:)1}[$2]}; }
# darwin_arm64, darwin_amd64, or nothing on a machine this module does not run on
fi_platform() {
  case ${ALTA_FI_PLATFORM:-$(uname -s)/$(uname -m)} in
    Darwin/arm64) print darwin_arm64 ;; Darwin/x86_64) print darwin_amd64 ;; *) return 1 ;;
  esac
}
fi_sha() { local e; for e in $FI_ARCHIVES; do [[ $(fi_field $e 1) == $1 ]] && { fi_field $e 2; return 0; }; done; return 1; }
# one value of the settings file; never printed by install or check when it is a key
fi_env() { [[ -f $FI_ENV ]] && sed -nE "s/^$1=(.*)\$/\\1/p" $FI_ENV | head -1; }
fi_bin_ok() { [[ -x $FI_BIN && $(cat $FI_BIN.sha256 2>/dev/null) == $(fi_sha $(fi_platform)) ]]; }
# the engine's checkout: ALTA_ENGINE, else the machine's settings (a leading ~ there is the home)
fi_engine() { local e=${ALTA_ENGINE:-$(sed -nE 's/^engine[[:space:]]*=[[:space:]]*"(.*)"/\1/p' ${XDG_CONFIG_HOME:-$HOME/.config}/alta/system.toml 2>/dev/null | head -1)}; print -r -- ${e/#\~\//$HOME/}; }
# alta-database: the one program that knows where the owner's database is and how Alta gets in (no secret in what it
# prints, except `env`, read here into the environment of the program started next and never shown)
fi_adb() { local b=${ALTA_DATABASE_BIN:-$(fi_engine)/scripts/install/alta-database}; [[ -x $b ]] || return 3; $b "$@"; }
# own or existing: the provider of the address file; nothing when the machine has no database yet
fi_db_provider() { fi_adb address 2>/dev/null | sed -nE 's/^provider = (own|existing)$/\1/p' | head -1; }
fi_db_port() { fi_adb address 2>/dev/null | sed -nE 's/^port = ([0-9]+)$/\1/p' | head -1; }
# Inngest's database is there and lets Alta in; else one word on standard output (alta-database check), or no-address
fi_db_check() { local p=$(fi_db_provider); [[ -n $p ]] || { print no-address; return 1; }; fi_adb check $p --name $FI_DB; }
# what a word of fi_db_check means, for a person
fi_db_why() {
  case $1 in
    no-address) print "this machine has no database yet (the memory part sets it up)" ;;
    no-answer) print "the machine's Postgres does not answer" ;;
    no-access) print "the machine's Postgres does not let Alta in (its password changed: alta-database set)" ;;
    no-database) print "the database $FI_DB is missing (install the module again)" ;;
    *) print "the machine's Postgres is not usable (${1:-no answer from alta-database})" ;;
  esac
}
# the worker's folder: runners/inngest next to the engine. The engine's path goes through a variable: ${$(…):h} would
# split it on its spaces ("/Applications/Alta OS.app/…" -> "/Applications OS.app/…").
fi_runner() { [[ -n ${ALTA_FLOW_RUNNER:-} ]] && { print -r -- $ALTA_FLOW_RUNNER; return; }; local e=$(fi_engine); print -r -- ${e:h}/runners/inngest; }
# The queue's program: Valkey, or a Redis the machine already has. Inngest keeps its queue and the state of its runs
# in progress there; without it Inngest holds them in memory only, and a restart loses them (seen on Inngest 1.53.0).
fi_queue_bin() {
  [[ -n ${ALTA_QUEUE_BIN:-} ]] && { print -r -- $ALTA_QUEUE_BIN; return; }
  local n d dirs
  # the folders: ALTA_QUEUE_DIRS (tests, split on spaces), else Homebrew's and PATH's (split on ":" only: a folder of
  # PATH may hold a space)
  if [[ -n ${ALTA_QUEUE_DIRS:-} ]]; then dirs=(${=ALTA_QUEUE_DIRS}); else dirs=(/opt/homebrew/bin /usr/local/bin ${(s.:.)PATH}); fi
  for n in valkey-server redis-server; do
    for d in $dirs; do [[ -x $d/$n ]] && { print -r -- $d/$n; return; }; done
  done
  return 1
}
# the queue answers on its port with its password (given in the environment, never an argument)
fi_queue_ok() {
  local b=$(fi_queue_bin) pass=$(fi_env ALTA_FLOWS_QUEUE_PASSWORD); [[ -n $b && -n $pass ]] || return 1
  local c=${b%-server}-cli; [[ -x $c ]] || return 1
  [[ $(REDISCLI_AUTH=$pass VALKEYCLI_AUTH=$pass $c -h 127.0.0.1 -p $FI_QUEUE_PORT ping 2>/dev/null) == PONG ]]
}
# the worker's packages are the ones its lock file names now (an update of Alta may change the lock)
fi_lock_sha() { $FI_SHASUM -a 256 $1/package-lock.json 2>/dev/null | awk '{print $1}'; }
fi_packages_ok() { [[ -d $1/node_modules/inngest && $(cat $1/node_modules/.alta-lock 2>/dev/null) == $(fi_lock_sha $1) ]]; }
# the Inngest server answers on its port, and it is Inngest (another program on the port answers something else)
fi_server_ok() { $FI_CURL -s -m 2 http://127.0.0.1:$FI_PORT/health 2>/dev/null | grep -q '"status"[[:space:]]*:[[:space:]]*200'; }
fi_worker_ok() { $FI_CURL -s -m 2 http://127.0.0.1:$FI_WORKER_PORT/health 2>/dev/null | grep -q '"worker"[[:space:]]*:[[:space:]]*"alta-flows"'; }
# How many times Inngest stopped by itself in the last 7 days, from its log (launchd starts it again, so
# a look at its port rarely sees it). One stop writes several lines: they count once per minute. Only a queue that
# answered too late counts ("i/o timeout"): the machine shutting down writes "context canceled", an install that stops the
# queue first "connection refused".
fi_stops() {
  local log=$FI_LOGS/alta-flows-inngest.log since
  [[ -f $log ]] || { print 0; return; }
  zmodload zsh/datetime
  since=$(TZ=UTC strftime %Y-%m-%dT%H:%M $(( EPOCHSECONDS - 7 * 86400 )))
  tail -c 20000000 $log | grep -a '"msg":"service run errored"' | grep -a 'i/o timeout' | sed -nE 's/.*"time":"([0-9T:-]{16}).*/\1/p' | sort -u |
    awk -v since=$since '$1 >= since { n++ } END { print n + 0 }'
}
fi_stops_why() { print "Inngest stopped by itself $1 time(s) in the last 7 days and started again: its queue answered too late ($FI_LOGS/alta-flows-inngest.log)"; }
