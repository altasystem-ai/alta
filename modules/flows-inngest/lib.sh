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
FI_STATE=${ALTA_FLOWS_HOME:-$HOME/.local/state/alta/flows}   # the flows home (server/flows/store.mjs)
FI_ENV=$FI_STATE/inngest.env                            # keys and addresses, 0600; read by both services and by the server
FI_SQLITE=$FI_STATE/inngest                             # Inngest's own state when the machine has no Postgres
FI_DATA=${ALTA_FLOWS_INNGEST_DATA:-$HOME/.local/share/alta/flows-inngest}
FI_BIN=$FI_DATA/$FI_VERSION/inngest
FI_SERVER=ai.altasystem.flows-inngest
FI_WORKER=ai.altasystem.flows-worker
FI_AGENTS=$HOME/Library/LaunchAgents
FI_LOGS=$HOME/Library/Logs
# The machine's Postgres (the one the memory part installs, with the brain's database): Inngest gets a database of its own.
FI_PG_HOST=127.0.0.1; FI_PG_PORT=${ALTA_PG_PORT:-5432}; FI_PG_DB=inngest; FI_PG_BRAIN=gbrain

# overridable commands (tests)
FI_CURL=${ALTA_CURL:-/usr/bin/curl}
FI_SHASUM=${ALTA_SHASUM:-/usr/bin/shasum}
FI_TAR=${ALTA_TAR:-/usr/bin/tar}
FI_OPENSSL=${ALTA_OPENSSL:-/usr/bin/openssl}
FI_LAUNCHCTL=${ALTA_LAUNCHCTL:-/bin/launchctl}
FI_NODE=${ALTA_NODE:-$(command -v node || print /opt/homebrew/bin/node)}
FI_NPM=${ALTA_NPM:-$(command -v npm || print /opt/homebrew/bin/npm)}

fi_field() { print -r -- ${${(s:|:)1}[$2]}; }
# darwin_arm64, darwin_amd64, or nothing on a machine this module does not run on
fi_platform() {
  case ${ALTA_FI_PLATFORM:-$(uname -s)/$(uname -m)} in
    Darwin/arm64) print darwin_arm64 ;; Darwin/x86_64) print darwin_amd64 ;; *) return 1 ;;
  esac
}
fi_sha() { local e; for e in $FI_ARCHIVES; do [[ $(fi_field $e 1) == $1 ]] && { fi_field $e 2; return 0; }; done; return 1; }
# the folder of psql and createdb: the newest Homebrew postgresql@N, else the PATH's
fi_pgbin() {
  [[ -n ${ALTA_PGBIN:-} ]] && { print -r -- $ALTA_PGBIN; return; }
  local d; for d in /opt/homebrew/opt/postgresql@*/bin(NOn) /usr/local/opt/postgresql@*/bin(NOn); do [[ -x $d/psql ]] && { print -r -- $d; return; }; done
  local p=$(command -v psql 2>/dev/null); [[ -n $p ]] && print -r -- ${p:h}
}
fi_psql() { local b=$(fi_pgbin); [[ -n $b ]] || return 1; $b/psql -X -h $FI_PG_HOST -p $FI_PG_PORT -d postgres -Atc "$1" 2>/dev/null; }
# the machine's Postgres answers on the loopback and holds the brain's database: it is the one the memory part installed
fi_pg_there() { [[ $(fi_psql "select 1 from pg_database where datname = '$FI_PG_BRAIN'") == 1 ]]; }
fi_pg_db_there() { [[ $(fi_psql "select 1 from pg_database where datname = '$FI_PG_DB'") == 1 ]]; }
fi_pg_uri() { print -r -- "postgres://$(id -un)@$FI_PG_HOST:$FI_PG_PORT/$FI_PG_DB?sslmode=disable"; }
# one value of the settings file; never printed by install or check when it is a key
fi_env() { [[ -f $FI_ENV ]] && sed -nE "s/^$1=(.*)\$/\\1/p" $FI_ENV | head -1; }
fi_bin_ok() { [[ -x $FI_BIN && $(cat $FI_BIN.sha256 2>/dev/null) == $(fi_sha $(fi_platform)) ]]; }
fi_runner() { print -r -- ${ALTA_FLOW_RUNNER:-${${ALTA_ENGINE:-$(sed -nE 's/^engine[[:space:]]*=[[:space:]]*"(.*)"/\1/p' ${XDG_CONFIG_HOME:-$HOME/.config}/alta/system.toml 2>/dev/null | head -1)}:h}/runners/inngest}; }
# the worker's packages are the ones its lock file names now (an update of Alta may change the lock)
fi_lock_sha() { $FI_SHASUM -a 256 $1/package-lock.json 2>/dev/null | awk '{print $1}'; }
fi_packages_ok() { [[ -d $1/node_modules/inngest && $(cat $1/node_modules/.alta-lock 2>/dev/null) == $(fi_lock_sha $1) ]]; }
# the Inngest server answers on its port, and it is Inngest (another program on the port answers something else)
fi_server_ok() { $FI_CURL -s -m 2 http://127.0.0.1:$FI_PORT/health 2>/dev/null | grep -q '"status"[[:space:]]*:[[:space:]]*200'; }
fi_worker_ok() { $FI_CURL -s -m 2 http://127.0.0.1:$FI_WORKER_PORT/health 2>/dev/null | grep -q '"worker"[[:space:]]*:[[:space:]]*"alta-flows"'; }
