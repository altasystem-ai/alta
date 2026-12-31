#!/bin/zsh
# engine/tests/run.sh: every offline test of the Alta OS engine, its modules and its core agents, from this repo.
#
# Sandbox: the whole run gets a temporary HOME (each test also builds its own temp HOME and fake binaries: brew,
# openclaw, launchctl, glab, gbrain, docker...). No network, no sudo, nothing installed, no live OpenClaw, no LaunchAgent.
# As a guard, no test may write in the real ~/.openclaw, ~/Library/LaunchAgents or ~/.config/alta. On macOS the system
# itself enforces it (sandbox-exec): a program of a test that writes there is killed at once, so its own test fails and
# is named, and the Alta OS or the OpenClaw of the same Mac can go on writing there meanwhile. The guard is tried first on
# a folder of the run, and the run fails when it does not hold. Elsewhere the three are fingerprinted before and after,
# and any change fails the run.
#
# usage: zsh engine/tests/run.sh [--quick | --selftest PARTS] [--only WORD]
#   --quick skips the long bootstrap selftest; --only runs the tests whose label contains WORD
#   --selftest PARTS runs only these parts of the bootstrap selftest (comma-separated, each its own
#   `alta-bootstrap selftest --section`), no other test: core = the parts' steps against fakes, services = its S3 store
#   and S5 galaxy cases, full = the fresh-HOME apply. On macOS CI runs --quick, --selftest core,full and
#   --selftest services as parallel jobs. Without either flag: every test and every part.
#   ALTA_TESTS_LOGDIR=<dir> keeps each test's whole output there (<label>.log)
#   ALTA_TEST_TIMEOUT=<seconds> the time limit of one test (default 300; the long bootstrap selftest
#   gets 1200 at least): past it the test's process group is killed and it fails with its output so far
# Exit 0 = every test passed.
set -u
E=${0:A:h:h}            # engine/
ROOT=${E:h}             # the Alta OS repo
PY=${ALTA_PYTHON:-$(command -v python3.13 || command -v python3)}
SELFTEST=all ONLY=''
usage() { print -u2 "usage: zsh engine/tests/run.sh [--quick | --selftest core,services,full] [--only WORD]"; exit 64; }
while (( $# )); do
  case $1 in
    --quick) SELFTEST=none ;;
    --selftest) SELFTEST=,${2:-},; shift
      for x in ${(s:,:)SELFTEST}; do [[ $x == (core|services|full) ]] || usage; done; [[ $SELFTEST != ,, ]] || usage ;;
    --only) ONLY=${2:-}; shift ;;
    *) usage ;;
  esac
  shift
done
REAL_HOME=$HOME
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-engine-tests.XXXXXX")
trap 'rm -rf "$T"' EXIT
fingerprint() {
  { stat -c '%n %Y %s' "$REAL_HOME/.openclaw/openclaw.json" 2>/dev/null || stat -f '%N %m %z' "$REAL_HOME/.openclaw/openclaw.json" 2>/dev/null
    ls -l "$REAL_HOME/Library/LaunchAgents" 2>/dev/null
    ls -lR "$REAL_HOME/.config/alta" 2>/dev/null; } | shasum | cut -c1-16
}
before=$(fingerprint)
GUARD=()   # what each test runs under
if [[ $OSTYPE == darwin* ]]; then
  mkdir -p $T/guarded
  # ps is set-user-id: the system refuses it inside a sandbox, so it alone runs outside (it writes nothing)
  cat > $T/guard.sb <<'SB'
(version 1)
(allow default)
(deny file-write* (subpath (param "OPENCLAW")) (subpath (param "AGENTS")) (subpath (param "ALTA")) (subpath (param "PROBE"))
  (with send-signal SIGKILL))
(allow process-exec (literal "/bin/ps") (with no-sandbox))
SB
  GUARD=(/usr/bin/sandbox-exec -D OPENCLAW=${${:-$REAL_HOME/.openclaw}:A} -D AGENTS=${${:-$REAL_HOME/Library/LaunchAgents}:A}
    -D ALTA=${${:-$REAL_HOME/.config/alta}:A} -D PROBE=${${:-$T/guarded}:A} -f $T/guard.sb)
  # 137 = killed by the guard, not a write merely refused, which a test could pass over
  said=$($GUARD /usr/bin/touch $T/free 2>&1); free=$?
  said+=$($GUARD /usr/bin/touch $T/guarded/x 2>&1); held=$?
  if (( free != 0 || held != 137 )) || [[ -e $T/guarded/x ]]; then
    print -r -- "FAIL sandbox guard: it does not hold on this Mac (a free write: exit $free, a guarded one: exit $held) ${said:0:400}"; exit 1
  fi
fi
export HOME=$T/home; mkdir -p $HOME
# The XDG folders follow the temporary HOME too: a CI runner sets XDG_CONFIG_HOME to the real ~/.config.
unset XDG_CONFIG_HOME XDG_DATA_HOME XDG_STATE_HOME XDG_CACHE_HOME
unset ALTA_OS_REPO ALTA_OWNER ALTA_SYSTEM_TOML ALTA_ENGINE ALTA_WORKFLOWS TELEGRAM_BOT_TOKEN
for v in ${(k)parameters[(I)GIT_*]}; do unset $v; done
export GIT_CEILING_DIRECTORIES=$T PYTHONDONTWRITEBYTECODE=1
git config --global user.name alta-tests; git config --global user.email alta-tests@example.invalid
git config --global init.defaultBranch main

# a fixture owner core (what agents apply seeds at O3), for the tests that read owner content (overlays, decisions)
OWNER=$T/owner-core
$GUARD $PY -I $E/scripts/install/alta-bootstrap seed-core --slug testowner --os-repo $OWNER >/dev/null 2>&1 \
  || { print "FAIL fixture: alta-bootstrap seed-core"; exit 1; }
WITH_OWNER=(env ALTA_OS_REPO=$OWNER ALTA_OWNER=testowner)

pass=() fail=() ntest=0
# Each test runs in a process group of its own, its output in a file (not a pipe: a process the test left behind
# can no longer hold the run), under a time limit: past ALTA_TEST_TIMEOUT seconds (default 300) the whole group is
# killed and the test fails with what it printed so far. Its name is printed before it starts, so a log always
# says which test is running. Anything still running in its group after it ends is named, then killed.
TEST_TIMEOUT=${ALTA_TEST_TIMEOUT:-300}
# a process group of its own (zsh has no job control without a terminal, as on CI): setpgid, then exec the test
NEWPGRP=($PY -I -c 'import os, sys; os.setpgid(0, 0); os.execvp(sys.argv[1], sys.argv[1:])')
run() {   # [--timeout SECONDS] label, command...
  local limit=$TEST_TIMEOUT; [[ $1 == --timeout ]] && { limit=$2; shift 2; }
  local label=$1; shift
  [[ -z $ONLY || $label == *$ONLY* ]] || return 0
  [[ $SELFTEST == (all|none) || $label == "alta-bootstrap selftest "* ]] || return 0   # --selftest PARTS: these alone
  # the timeout marker is the test's own: a watchdog that outlives its test can never fail the next one
  local out rc pid wd left t0=$SECONDS log=$T/test.out mark=$T/test.$(( ++ntest )).timeout
  print -r -- "...  $label"
  ( cd $T && exec $NEWPGRP $GUARD "$@" ) >$log 2>&1 </dev/null &
  pid=$!
  ( exec $NEWPGRP zsh -fc 'sleep $1 && : > $2 && kill -TERM -$3 && sleep 5 && kill -KILL -$3' watchdog $limit $mark $pid ) >/dev/null 2>&1 &
  wd=$!
  wait $pid; rc=$?
  # the watchdog's group, or the watchdog itself when a quick test ends before it has a group of its own: without the
  # second kill, the wait below lasts the whole limit and the test is counted as timed out
  kill -TERM -$wd 2>/dev/null || kill -TERM $wd 2>/dev/null; wait $wd 2>/dev/null
  left=$(pgrep -g $pid 2>/dev/null | while read -r p; do ps -o pid=,args= -p $p; done)
  [[ -z $left ]] || { print -r -- "    left running after the test, killed:"; print -r -- "$left" | cut -c1-200 | sed 's/^/      /'; }
  kill -KILL -$pid 2>/dev/null
  out=$(<$log)
  # a timeout only past a full sleep: stopping the watchdog can kill its sleep first, and the marker alone is not proof
  [[ -f $mark ]] && (( SECONDS - t0 >= limit )) && { rc=124; out+=$'\n'"TIMEOUT after ${limit}s: the test's process group was killed"; }
  [[ -z ${ALTA_TESTS_LOGDIR:-} ]] || print -r -- "$out" > "$ALTA_TESTS_LOGDIR/${label//[^A-Za-z0-9_.-]/_}.log"
  if (( rc == 0 )); then pass+=($label); print -r -- "PASS $label ($((SECONDS - t0))s)"
    # the bootstrap selftest's time per section, so a log says where the time goes
    print -r -- "$out" | grep -E '^  time ' | sed 's/^/  /'
  else fail+=($label); print -r -- "FAIL $label (exit $rc, $((SECONDS - t0))s)"; { print -r -- "$out" | grep -E '^ *FAIL' | head -40; print -r -- '    ...'; print -r -- "$out" | tail -25; } | sed 's/^/    /'; fi
}

print "== engine $E (python $($PY -c 'import sys; print(sys.version.split()[0])'), HOME $HOME)"
run "install-alta-os.sh (the base installer)"      bash $E/install/tests/install-alta-os.sh
run "install-alta-os.sh pin (ALTA_OS_SHA)"         bash $E/install/tests/engine-pin.sh
run "engine-selftest.sh"                           zsh $E/tests/engine-selftest.sh
run "test_template_commands.py"                    $PY -I $E/tests/test_template_commands.py $E
run "manifests: [platforms] everywhere (test_manifests.py)" $PY -I $E/tests/test_manifests.py $ROOT
run "the skills modules ship (test-shipped-skills.sh)" zsh $E/tests/test-shipped-skills.sh
run "the skills an install copies (test-module-skills.sh)" zsh $E/tests/test-module-skills.sh
run "core agents: declared automations = engine wake (test_core_agents_chart.py)" $PY -I $E/tests/test_core_agents_chart.py $ROOT
run "runtimes: the manifests and the chart shapes (test_runtimes.py)" $PY -I $E/tests/test_runtimes.py $ROOT
run "steps: the contract of STEPS.md (test_steps.py)" $PY -I $E/tests/test_steps.py
run "machine: what a step reads before it writes (test_machine_reads.py)" $PY -I $E/tests/test_machine_reads.py
run "fresh start: set a previous install aside (test_fresh_start.py)" $PY -I $E/tests/test_fresh_start.py
run "programs and install scripts: limits, progress (test_run_script.py)" $PY -I $E/tests/test_run_script.py
run "machine steps (test_bootstrap_machine.py)"    $PY -I $E/tests/test_bootstrap_machine.py $E
run "test_python_floor.py (system python 3.9)"     /usr/bin/python3 -I $E/tests/test_python_floor.py $E
run "test_alta_rhythm.py"                          $PY -I -m unittest discover -s $E/tests -p test_alta_rhythm.py
run "test_alta_event.py"                           $WITH_OWNER $PY -I -m unittest discover -s $E/tests -p test_alta_event.py
run "test_alta_output.py"                          $WITH_OWNER $PY -I -m unittest discover -s $E/tests -p test_alta_output.py
run "test_alta_manifest.py"                        $PY -I -m unittest discover -s $E/tests -p test_alta_manifest.py
run "test_decision_cache.py"                       $WITH_OWNER $PY -I -m unittest discover -s $E/tests -p test_decision_cache.py
run "test_precommit_index.py"                      $PY -I -m unittest discover -s $E/tests -p test_precommit_index.py
run "guard-selftest.sh (the hooks and the privacy guard)" zsh $E/scripts/checks/guard-selftest.sh
run "agent-prepush-test.sh (where an agent's repository may be pushed)" zsh $E/scripts/checks/agent-prepush-test.sh --quiet
run "test_platform_linux.py"                       $PY -I $E/tests/test_platform_linux.py
run "test-alta-git-host.sh"                        zsh $E/tests/test-alta-git-host.sh
run "test-alta-package-ready.sh"                   zsh $E/tests/test-alta-package-ready.sh
run "test-gbrain-engine-guard.sh"                  zsh $E/tests/test-gbrain-engine-guard.sh
run "test-alta-memory-key.sh"                      zsh $E/tests/test-alta-memory-key.sh
run "test-alta-mind-key.sh"                        zsh $E/tests/test-alta-mind-key.sh
run "test-alta-voice-key.sh"                       zsh $E/tests/test-alta-voice-key.sh
run "test_alta_say.py (a text said aloud, the three voices)" $PY -I $E/tests/test_alta_say.py
run "test_alta_hear.py (the words of a video)"     $PY -I $E/tests/test_alta_hear.py
run "alta-database: the owner's Postgres (test_alta_database.py)" $PY -I $E/tests/test_alta_database.py
run "alta-knowledge-meaning: a space's search by meaning (test_alta_knowledge_meaning.py)" $PY -I $E/tests/test_alta_knowledge_meaning.py
run "test-alta-backup-dump.sh"                     zsh $E/tests/test-alta-backup-dump.sh
run "test_config_moved.py (older layout paths)"    $PY -I $E/tests/test_config_moved.py $E
run "test_target.py (the server names the machine)"     $PY -I $E/tests/test_target.py $E
run "alta-instructions selftest (the main agent's rules, checked and put back)" $PY -I $E/scripts/run/alta-instructions selftest
run "test-alta-postgres.sh (Postgres starts after a power cut)" zsh $E/tests/test-alta-postgres.sh
run "test_service_files.py (an installed service takes the settings of the version)" $PY -I $E/tests/test_service_files.py $E
run "test_allow_repair.py (automatic repair on at install)"    $PY -I $E/tests/test_allow_repair.py $E
run "test_agent_keys.py (one line per key, topics of the group)"    $PY -I $E/tests/test_agent_keys.py $E
run "test_bootstrap_runtime_home.py (the runtime's home)"    $PY -I $E/tests/test_bootstrap_runtime_home.py $E
run "test_other_runtime.py (an agent that is not OpenClaw)"    $PY -I $E/tests/test_other_runtime.py $E
run "test_runtime_home_guard.py (no ~/.openclaw in engine code; backup scope)"    $PY -I $E/tests/test_runtime_home_guard.py $E
run "export-automations selftest (private jobs redacted)" zsh $E/scripts/sync/export-automations.sh --selftest
for x in run/{alta-hook,alta-guard,alta-prefs,alta-event,pulse.py,task-dispatch.py} checks/state-watch.py install/alta-relink; do
  run "${x:t} selftest"                            $WITH_OWNER $PY -I $E/scripts/$x selftest
done
for x in state-act intake-act; do run "$x selftest"  $WITH_OWNER $PY -I $E/tools/daemon-memory/$x selftest; done
run "test-engine-link-dangling.sh"                 zsh $E/tests/test-engine-link-dangling.sh
run "test-sort-data-collection.sh"                 zsh $E/tests/test-sort-data-collection.sh
run "test-alta-backup-r2.sh"                       zsh $E/tests/test-alta-backup-r2.sh
run "test-alta-backup-schedule.sh"                 zsh $E/tests/test-alta-backup-schedule.sh
run "improve selftest"                             zsh $E/tests/improve/selftest.sh
run "alta-map tests (views/galaxy/tests)"          $PY -I $E/views/galaxy/tests/test_alta_map.py
run "modules: index + selftests"                   env ALTA_ENGINE=$E zsh $ROOT/modules/tests/run.sh
run "agents: reviewer merge-gate argPattern"       node --test $ROOT/agents/reviewer/tests/merge-argpattern.test.mjs
# the long bootstrap selftest, in its three parts (each its own process and temp HOME)
selftest_part() {   # part, label
  [[ $SELFTEST == all || $SELFTEST == *,$1,* ]] || return 0
  run --timeout $(( TEST_TIMEOUT > 1200 ? TEST_TIMEOUT : 1200 )) "alta-bootstrap selftest $1 ($2)" $PY $E/scripts/install/alta-bootstrap selftest --section $1
}
selftest_part core "the parts' steps against fakes"
selftest_part services "S3 store, add-on supabase, S5 galaxy against fakes"
selftest_part full "fresh-HOME apply --with external-drive-ingest"

after=$(fingerprint)
if (( ${#GUARD} )); then
  print "PASS sandbox guard: no test can write in the real ~/.openclaw, ~/Library/LaunchAgents or ~/.config/alta"
  [[ $before == $after ]] || print "     (they changed meanwhile: another program of this Mac wrote there)"
elif [[ $before != $after ]]; then fail+=("sandbox guard"); print "FAIL sandbox guard: the real ~/.openclaw, ~/Library/LaunchAgents or ~/.config/alta changed"
else print "PASS sandbox guard: nothing real changed"; fi
print "== engine tests: ${#pass} passed, ${#fail} failed${fail:+ (${(j:, :)fail})}"
(( ${#fail} == 0 ))
