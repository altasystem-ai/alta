#!/bin/zsh
# tests/selftest.sh: install.sh, check.sh and flows-inngest in a temp HOME with fake curl, shasum, tar, openssl, npm,
# node, launchctl, brew, valkey and alta-database (no network, no Inngest, no queue, no Postgres; never touches the real ~/.local, the real
# LaunchAgents or the checkout).
set -uo pipefail
ROOT=${0:A:h:h}
T=$(mktemp -d /tmp/flows-inngest-selftest.XXXXXX); T=${T:A}
trap 'rm -rf $T' EXIT
GIT0=$(git -C $ROOT status --porcelain --untracked-files=all -- . 2>/dev/null)
cd $T
pass=0; failn=0
zmodload -F zsh/stat b:zstat
t() { local name=$1; shift; if "$@" >$T/out 2>&1; then pass=$((pass+1)); print "ok   $name"; else failn=$((failn+1)); print "FAIL $name"; sed 's/^/     /' $T/out; fi }
not() { ! "$@"; }
H=$T/home; F=$T/fakebin; R=$T/checkout/runners/inngest; mkdir -p $H $F $R $T/checkout/engine
print '// fake worker' > $R/worker.mjs; print '{"lockfileVersion": 3}' > $R/package-lock.json
source $ROOT/lib.sh
SHA=$(fi_sha darwin_arm64)
# fake curl: a download (-o FILE) writes the file and records the URL; /health answers as the state files say
print -r -- "#!/bin/sh
out=; url=
while [ \$# -gt 0 ]; do case \$1 in -o) out=\$2; shift ;; http*) url=\$1 ;; esac; shift; done
if [ -n \"\$out\" ]; then echo \"\$url\" >> $T/dl.log; [ -f $T/offline ] && exit 22; printf 'archive' > \"\$out\"; exit 0; fi
case \$url in
  *:8288/health) [ -f $T/server-up ] && echo '{\"status\":200,\"message\":\"OK\"}' ;;
  *:3939/health) [ -f $T/worker-up ] && echo '{\"worker\":\"alta-flows\",\"flows\":[\"translate-review\"]}' ;;
esac; exit 0" > $F/curl
print -r -- "#!/bin/sh
case \$3 in */package-lock.json) echo \"\$(cksum < \"\$3\" | tr -d ' ')  \$3\"; exit 0 ;; esac
[ -f $T/bad-sha ] && { echo \"0000  \$3\"; exit 0; }; echo \"$SHA  \$3\"" > $F/shasum
print -r -- "#!/bin/sh
while [ \$# -gt 0 ]; do case \$1 in -C) d=\$2; shift ;; esac; shift; done; printf '#!/bin/sh\necho fake inngest \"\$@\" >> $T/inngest.log\n{ echo \"redis=\$INNGEST_REDIS_URI\"; echo \"pg=\$INNGEST_POSTGRES_URI\"; echo \"pw=\$PGPASSWORD\"; } > $T/inngest.env.log\n' > \"\$d/inngest\"" > $F/tar
print -r -- "#!/bin/sh
[ \"\$3\" = 24 ] && { echo 99887766554433221100ffeeddccbbaa9988776655443322; exit 0; }
[ \"\$3\" = 16 ] && echo 00112233445566778899aabbccddeeff || echo 00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff" > $F/openssl
# fake Homebrew: `install valkey` puts a fake valkey-server (keeps its settings, given on standard input) and a fake
# valkey-cli (PONG when the queue is "up" and the password is the one of the settings) in $T/brewbin
B=$T/brewbin
print -r -- "#!/bin/sh
echo \"\$*\" >> $T/brew.log; [ -f $T/brew-down ] && exit 1; mkdir -p $B
printf '#!/bin/sh\necho \"valkey-server \$*\" >> $T/valkey.log; cat > $T/valkey.conf\n' > $B/valkey-server
printf '#!/bin/sh\n[ -f $T/queue-up ] && [ \"\$VALKEYCLI_AUTH\" = 99887766554433221100ffeeddccbbaa9988776655443322 ] && echo PONG; exit 0\n' > $B/valkey-cli
chmod +x $B/valkey-server $B/valkey-cli" > $F/brew
print -r -- "#!/bin/sh
echo \"\$*\" >> $T/npm.log; mkdir -p node_modules/inngest" > $F/npm
print -r -- "#!/bin/sh
echo \"node \$*\" >> $T/node.log" > $F/node
print -r -- "#!/bin/sh
echo \"\$*\" >> $T/lc.log; l=\$(echo \"\$2\" | sed 's|.*/||; s|\\.plist\$||')
case \$1 in print) [ -f $T/stopping.\$l ] && { rm -f $T/stopping.\$l $T/loaded.\$l; exit 0; }; [ -f $T/loaded.\$l ] && exit 0; exit 1 ;;
  bootout) if [ -f $T/slow-stop ]; then touch $T/stopping.\$l; else rm -f $T/loaded.\$l; fi ;; bootstrap) l=\$(basename \"\$3\" .plist); touch $T/loaded.\$l ;; esac; exit 0" > $F/launchctl
# fake alta-database: the address file is $T/db-address (its provider; absent = a machine with no database yet), the
# databases are the lines of $T/dbs, $T/pg-down = Postgres stopped, $T/db-pw = the password Alta gets in with
print -r -- "#!/bin/sh
echo \"\$*\" >> $T/adb.log
[ -f $T/db-address ] || exit 1
case \$1 in
  address) echo \"provider = \$(cat $T/db-address)\"; echo 'host = 127.0.0.1'; echo 'port = 5433'; echo 'role = alta' ;;
  check) [ \"\$2\" = \"\$(cat $T/db-address)\" ] || { echo other-provider; exit 1; }
    [ -f $T/pg-down ] && { echo no-answer; exit 1; }; [ -f $T/pg-locked ] && { echo no-access; exit 1; }
    grep -qx \"\$4\" $T/dbs 2>/dev/null || { echo no-database; exit 1; } ;;
  create) [ -f $T/pg-down ] && exit 1; grep -qx \"\$2\" $T/dbs 2>/dev/null || echo \"\$2\" >> $T/dbs ;;
  url) echo \"postgresql://alta@127.0.0.1:5433/\$2\" ;;
  env) [ -f $T/db-pw ] && echo \"PGPASSWORD=\$(cat $T/db-pw)\" ;;
esac; exit 0" > $F/alta-database
chmod +x $F/*
ENVS=(HOME=$H PATH=$F:/usr/bin:/bin ALTA_CURL=$F/curl ALTA_SHASUM=$F/shasum ALTA_TAR=$F/tar ALTA_OPENSSL=$F/openssl ALTA_NPM=$F/npm ALTA_NODE=$F/node
      ALTA_LAUNCHCTL=$F/launchctl ALTA_BREW=$F/brew ALTA_QUEUE_DIRS=$B ALTA_FI_WAIT=0 ALTA_FI_QUEUE_WAIT=1 ALTA_FI_DB_WAIT=1 ALTA_DATABASE_BIN=$F/alta-database ALTA_FI_PLATFORM=Darwin/arm64 ALTA_FLOW_RUNNER=$R ALTA_ENGINE=$T/checkout/engine TMPDIR=$T)
inst() { env $ENVS zsh $ROOT/scripts/install.sh "$@"; }
chk() { env $ENVS zsh $ROOT/scripts/check.sh "$@"; }
cmd() { env $ENVS zsh $ROOT/flows-inngest "$@"; }
S=$H/.local/state/alta/flows; ENVF=$S/inngest.env; LA=$H/Library/LaunchAgents
BIN=$H/.local/share/alta/flows-inngest/$FI_VERSION/inngest

t "not a Mac: WARN, nothing installed, exit 0" eval 'out=$(env $ENVS ALTA_FI_PLATFORM=Linux/x86_64 zsh $ROOT/scripts/install.sh) && [[ $out == *WARN*"macOS only"* && ! -d $H/.local ]]'
print own > $T/db-address
t "dry run writes nothing" eval 'out=$(inst --dry-run) && [[ $out == *"DOWNLOAD Inngest"* && $out == *"would run: alta-database create inngest"* && ! -e $T/dbs && $out == *"would run: $F/brew install valkey"* && ! -d $H/.local && ! -d $H/Library && ! -e $T/dl.log && ! -e $T/brew.log && ! -d $R/node_modules ]]'
t "check fails before install" not chk
touch $T/bad-sha
t "an archive that is not the pinned one is refused, nothing installed" eval 'out=$(inst); [[ $? -eq 1 && $out == *"not the pinned one"* && ! -e $BIN && ! -e $ENVF ]]'
rm $T/bad-sha; touch $T/offline
t "no network: a clear FAIL" eval 'out=$(inst); [[ $? -eq 1 && $out == *"did not download"* ]]'
rm $T/offline $T/db-address; : > $T/dl.log
t "a machine with no database yet: a clear FAIL that names the memory part, no settings, no service" eval 'out=$(inst); [[ $? -eq 1 && $out == *"no database yet"*"memory part"* && ! -e $ENVF && ! -e $T/loaded.ai.altasystem.flows-inngest ]]'
rm -rf $H/.local $R/node_modules; : > $T/dl.log; : > $T/npm.log
print own > $T/db-address; print gbrain > $T/dbs
touch $T/brew-down
t "Homebrew cannot install the queue: a clear FAIL, no service loaded" eval 'out=$(inst); [[ $? -eq 1 && $out == *"Valkey did not install"* && ! -e $T/loaded.ai.altasystem.flows-inngest ]]'
rm $T/brew-down; : > $T/adb.log; print gbrain > $T/dbs; rm -rf $H/.local $R/node_modules; : > $T/dl.log; : > $T/npm.log; : > $T/brew.log
t "install: Inngest from its pinned release over https, the worker packages from the lock file" eval 'inst && grep -qx "https://github.com/inngest/inngest/releases/download/v$FI_VERSION/inngest_${FI_VERSION}_darwin_arm64.tar.gz" $T/dl.log && [[ -x $BIN && $(cat $BIN.sha256) == $SHA ]] && grep -q "^ci --omit=dev" $T/npm.log'
t "install: a database of its own next to the brain, never the brain's" eval 'grep -qx "create inngest" $T/adb.log && [[ $(grep -c "^create" $T/adb.log) -eq 1 && $(tr "\n" , < $T/dbs) == gbrain,inngest, ]] && ! grep -q -i -e postgres -e sqlite $ENVF && [[ ! -e $S/inngest ]]'
t "install: settings 0600 with both keys and the address" eval '[[ $(zstat -o +mode $ENVF) == *600 ]] && grep -q "^INNGEST_BASE_URL=http://127.0.0.1:8288$" $ENVF && grep -q "^INNGEST_EVENT_KEY=[0-9a-f]\{32\}$" $ENVF && grep -q "^INNGEST_SIGNING_KEY=[0-9a-f]\{64\}$" $ENVF'
t "install: the queue from Homebrew, its password in the settings only" eval 'grep -qx "install valkey" $T/brew.log && [[ -x $B/valkey-server ]] && grep -q "^ALTA_FLOWS_QUEUE_PASSWORD=[0-9a-f]\{48\}$" $ENVF && [[ $(zstat -o +mode $ENVF) == *600 ]]'
t "install: the command linked, three LaunchAgents loaded (the queue first), no key in a plist or in the output" eval '[[ -L $H/.local/bin/flows-inngest && -f $T/loaded.ai.altasystem.flows-queue && -f $T/loaded.ai.altasystem.flows-inngest && -f $T/loaded.ai.altasystem.flows-worker ]] && [[ $(grep -n bootstrap $T/lc.log | head -1) == *flows-queue* ]] && grep -q "<string>queue</string>" $LA/ai.altasystem.flows-queue.plist && grep -q "<string>server</string>" $LA/ai.altasystem.flows-inngest.plist && grep -q "<string>worker</string>" $LA/ai.altasystem.flows-worker.plist && ! grep -rq -e 00112233 -e 99887766 $LA && out=$(inst) && [[ $out != *00112233* && $out != *99887766* ]]'
K0=$(cat $ENVF); : > $T/dl.log; : > $T/npm.log; : > $T/adb.log; : > $T/brew.log; : > $T/lc.log
t "install again: nothing downloaded, created or rewritten; the keys kept; the worker starts again with the code as it is now, Inngest does not" eval 'out=$(inst) && ! grep -q "^create" $T/adb.log && grep -q "^kickstart -k gui/.*/ai.altasystem.flows-worker$" $T/lc.log && ! grep -q "kickstart.*flows-inngest$" $T/lc.log && [[ ! -s $T/dl.log && ! -s $T/npm.log && ! -s $T/brew.log && $out == *"KEEP queue program"* && $(cat $ENVF) == $K0 && $out == *"KEEP settings"* && $out == *"KEEP database inngest"* && $out != *WRITE* ]]'
print '{"lockfileVersion": 3, "changed": true}' > $R/package-lock.json
t "an update that changes the worker's lock file: check says so, install brings the packages again, and only them" eval 'not chk --install-only && out=$(inst) && grep -q "^ci --omit=dev" $T/npm.log && [[ ! -s $T/dl.log && $(cat $ENVF) == $K0 ]] && chk --install-only'
: > $T/npm.log
t "check passes (install-only) while the services start, and prints no key" eval 'out=$(chk --install-only) && [[ $out == *"WARN  Inngest does not answer"* && $out == *"OK    store: database inngest in the machine"*"Postgres (port 5433)"* && $out != *00112233* ]]'
t "check fails while a service does not answer" not chk
touch $T/server-up $T/worker-up
t "check fails while the queue does not answer" not chk
touch $T/queue-up
t "check passes when the three answer" chk
t "install waits for the three services and says they are ready" eval 'out=$(inst) && [[ $out == *"READY the queue, Inngest and the worker answer"* ]]'
t "queue: on 127.0.0.1 only, with a password and a file of its own, nothing of it in its arguments" eval 'cmd queue && grep -qx "valkey-server -" $T/valkey.log && grep -qx "bind 127.0.0.1" $T/valkey.conf && grep -qx "port 8287" $T/valkey.conf && grep -qx "appendonly yes" $T/valkey.conf && grep -qx "save \"\"" $T/valkey.conf && grep -qx "dir $S/queue" $T/valkey.conf && grep -q "^requirepass 99887766" $T/valkey.conf && [[ $(zstat -o +mode $S/queue) == *700 ]]'
t "status: the three services, the store, the flows served" eval 'out=$(cmd status) && [[ $out == *"queue answers on 127.0.0.1:8287 (valkey-server)"* && $out == *"Inngest $FI_VERSION answers"* && $out == *"flows: translate-review"* && $out == *"OK    store: database inngest"* ]]'
t "no service is slowed by macOS on a busy machine: the queue and Inngest Interactive, the worker Standard" eval 'for a in queue:Interactive inngest:Interactive worker:Standard; do grep -q "<key>ProcessType</key><string>${a#*:}</string>" $LA/ai.altasystem.flows-${a%:*}.plist || return 1; done'
# the lines of a real stop (Inngest 1.53.0, its queue held for 14 s), the old one 8 days back
LOGF=$H/Library/Logs/alta-flows-inngest.log; zmodload zsh/datetime
stopline() { print -r -- "{\"time\":\"$(TZ=UTC strftime %Y-%m-%dT%H:%M:04.128731743Z $(( EPOCHSECONDS - $1 )))\",\"level\":\"ERROR\",\"msg\":\"service run errored\",\"caller\":\"$2\",\"error\":\"${3:-error peeking partition items: i/o timeout}\"}"; }
t "a service that never stopped by itself: nothing said" eval 'out=$(cmd status; chk) && [[ $out != *"stopped by itself"* ]]'
{ stopline 691200 executor; stopline 7200 executor; stopline 7200 runner; stopline 3600 executor; stopline 1800 executor "error scanning partition: context canceled"; stopline 900 executor "error peeking partition items: dial tcp 127.0.0.1:8287: connect: connection refused"; } > $LOGF
t "status and check say how many times Inngest stopped by itself in 7 days (neither a shutdown of the machine nor an install is one), and still pass" eval 'out=$(cmd status) && [[ $out == *"WARN  Inngest stopped by itself 2 time(s)"* ]] && out=$(chk) && [[ $out == *"WARN  Inngest stopped by itself 2 time(s)"* ]]'
rm $LOGF
t "server: Inngest on 127.0.0.1 only; the keys and the queue's address in its environment, never its arguments" eval 'cmd server && grep -q -- "start --host 127.0.0.1 --port 8288" $T/inngest.log && grep -q -- "--sdk-url http://127.0.0.1:3939/api/inngest" $T/inngest.log && grep -qx "redis=redis://:99887766554433221100ffeeddccbbaa9988776655443322@127.0.0.1:8287" $T/inngest.env.log && grep -qx "pg=postgresql://alta@127.0.0.1:5433/inngest" $T/inngest.env.log && grep -qx "pw=" $T/inngest.env.log && ! grep -q -e 00112233 -e 99887766 -e sqlite -e postgres -e redis $T/inngest.log'
print s3cr3t-of-the-database > $T/db-pw
t "server: a database with a password gets it in the environment, never in an argument, the address or the output" eval ': > $T/inngest.log; out=$(cmd server 2>&1) && grep -qx "pw=s3cr3t-of-the-database" $T/inngest.env.log && grep -qx "pg=postgresql://alta@127.0.0.1:5433/inngest" $T/inngest.env.log && ! grep -q s3cr3t $T/inngest.log && [[ $out != *s3cr3t* ]] && out=$(cmd status; chk; inst) && [[ $out != *s3cr3t* ]] && ! grep -rq s3cr3t $S $LA'
rm $T/db-pw; touch $T/pg-down; : > $T/inngest.log
t "server: does not start while the machine's Postgres does not answer, and says so (launchd tries again)" eval 'out=$(cmd server 2>&1); [[ $? -eq 1 && $out == *"Postgres does not answer"* && ! -s $T/inngest.log ]]'
t "status and check say the store does not answer" eval 'out=$(cmd status); [[ $? -eq 1 && $out == *"FAIL  store: the machine"*"Postgres does not answer"* ]] && not chk && out=$(chk --install-only) && [[ $out == *"WARN  store:"* ]]'
rm $T/pg-down; touch $T/pg-locked
t "a Postgres that no longer lets Alta in: the server does not start, check fails, both name the way back" eval 'out=$(cmd server 2>&1); [[ $? -eq 1 && $out == *"alta-database set"* ]] && not chk --install-only'
rm $T/pg-locked
rm $T/queue-up
t "server: does not start without its queue (launchd tries again)" eval 'out=$(cmd server 2>&1); [[ $? -eq 1 && $out == *"the queue does not answer"* ]]'
touch $T/queue-up
# a machine installed before the queue: its settings have no password
sed -i.bak "/ALTA_FLOWS_QUEUE_PASSWORD/d" $ENVF; rm -f $ENVF.bak; : > $T/lc.log
t "a machine installed before the queue: check says a run would be lost; install adds the password, keeps the keys, restarts Inngest" eval 'not chk --install-only && out=$(inst) && [[ $out == *"RESTART ai.altasystem.flows-inngest"* ]] && grep -q "^kickstart -k gui/.*/ai.altasystem.flows-inngest$" $T/lc.log && grep -q "^INNGEST_EVENT_KEY=00112233" $ENVF && grep -q "^ALTA_FLOWS_QUEUE_PASSWORD=" $ENVF && [[ $(zstat -o +mode $ENVF) == *600 ]] && chk'
t "worker: node runs the checkout's worker" eval 'cmd worker && grep -q "node $R/worker.mjs" $T/node.log'
chmod 644 $ENVF
t "settings readable by others: check fails" not chk --install-only
chmod 600 $ENVF
# the engine moved (an app now carries it): every plist is rewritten; launchd still answers for a service it is stopping
R2=$T/checkout2/runners/inngest; mkdir -p $R2 $T/checkout2/engine; cp -R $R/. $R2/; touch $T/slow-stop; : > $T/lc.log
t "the engine moved: each service is stopped, waited for, and loaded again from its new plist" eval 'out=$(env $ENVS ALTA_FLOW_RUNNER=$R2 ALTA_ENGINE=$T/checkout2/engine ALTA_FI_STOP_WAIT=2 zsh $ROOT/scripts/install.sh) && [[ $out == *"WRITE LaunchAgent ai.altasystem.flows-queue"* && $out == *"LOAD ai.altasystem.flows-queue"* && $out == *"LOAD ai.altasystem.flows-inngest"* && $out == *"LOAD ai.altasystem.flows-worker"* && $out != *"KEEP ai.altasystem.flows-worker loaded"* ]] && [[ $(grep -c "^bootstrap " $T/lc.log) -eq 3 && -f $T/loaded.ai.altasystem.flows-queue && -f $T/loaded.ai.altasystem.flows-inngest && -f $T/loaded.ai.altasystem.flows-worker ]] && grep -q "$T/checkout2/engine" $LA/ai.altasystem.flows-worker.plist'
rm $T/slow-stop
rm $T/server-up
t "services that do not answer after the wait: a FAIL, exit 1 (never a step done with its services down)" eval 'out=$(env $ENVS ALTA_FLOW_RUNNER=$R2 ALTA_ENGINE=$T/checkout2/engine ALTA_FI_WAIT=1 zsh $ROOT/scripts/install.sh); [[ $? -eq 1 && $out == *"FAIL the services do not all answer after 1s"* ]]'
touch $T/server-up
print 'mine' > $T/mine; mkdir -p $T/home3/.local/bin; cp $T/mine $T/home3/.local/bin/flows-inngest
t "a file in the way of the command is archived, not deleted" eval 'env $ENVS HOME=$T/home3 zsh $ROOT/scripts/install.sh >/dev/null && [[ -L $T/home3/.local/bin/flows-inngest ]] && grep -qx mine $T/home3/.local/share/archive/*/flows-inngest/flows-inngest.*'
REPO=${ROOT:h:h}; NODE=$(command -v node)
t "event and flow: the events and flows commands of the engine, on the PATH" eval 'out=$(env $ENVS ALTA_NODE=$NODE ALTA_FLOW_RUNNER=$REPO/runners/inngest ALTA_EVENTS_HOME=$T/events ALTA_USER_HOME=$H zsh $ROOT/flows-inngest event emit custom.selftest.one n=1 --source selftest 2>&1) && [[ $out == *"custom.selftest.one"*"n=1"* ]] && grep -q custom.selftest.one $T/events/events.jsonl && out=$(env $ENVS ALTA_NODE=$NODE ALTA_FLOW_RUNNER=$REPO/runners/inngest ALTA_USER_HOME=$H zsh $ROOT/flows-inngest flow list 2>&1) && [[ $out == *"no flow on this machine yet"* ]]'
t "without the settings, the command says the module is not installed" eval 'out=$(env $ENVS HOME=$T/nohome zsh $ROOT/flows-inngest status 2>&1); [[ $? -eq 1 && $out == *"not installed"* ]]'
# an engine whose path holds a space (the copy of an app, "Alta OS.app"): the worker found next to it, never a path
# split on its space ("/…/apps OS.app/…"), by ALTA_ENGINE and by the engine of system.toml
A="$T/apps/Alta OS.app/Contents/Resources/app"; mkdir -p "$A/engine" "$A/runners/inngest"; cp -R $R/. "$A/runners/inngest/"; rm -rf "$A/runners/inngest/node_modules"; : > $T/npm.log
ENVA=(${${ENVS:#ALTA_FLOW_RUNNER=*}:#ALTA_ENGINE=*})   # the settings without the worker's and the engine's paths
t "an engine path with a space (ALTA_ENGINE): the worker's packages installed next to it, the services given that engine" eval 'out=$(env $ENVA ALTA_ENGINE=$A/engine zsh $ROOT/scripts/install.sh) && [[ $out == *"INSTALL worker packages"*"$A/runners/inngest/package-lock.json"* && $out != *"no worker"* && -d $A/runners/inngest/node_modules/inngest ]] && grep -q "^ci --omit=dev" $T/npm.log && grep -qF "<string>$A/engine</string>" $LA/ai.altasystem.flows-worker.plist'
H4=$T/home4; mkdir -p $H4/.config/alta; print -r -- "engine = \"$A/engine\"" > $H4/.config/alta/system.toml; rm -rf "$A/runners/inngest/node_modules"
t "an engine path with a space (system.toml): the same worker, the same packages" eval 'out=$(env -u ALTA_FLOW_RUNNER -u ALTA_ENGINE $ENVA HOME=$H4 zsh $ROOT/scripts/install.sh --no-service) && [[ $out == *"INSTALL worker packages"*"$A/runners/inngest/package-lock.json"* && -d $A/runners/inngest/node_modules/inngest ]] && out=$(env -u ALTA_FLOW_RUNNER -u ALTA_ENGINE $ENVA HOME=$H4 zsh $ROOT/scripts/install.sh --no-service) && [[ $out == *"KEEP worker packages ($A/runners/inngest)"* ]]'
t "nothing was written inside the checkout" eval '[[ $(git -C $ROOT status --porcelain --untracked-files=all -- . 2>/dev/null) == $GIT0 ]]'
print "flows-inngest selftest: $pass passed, $failn failed"
(( failn == 0 ))
