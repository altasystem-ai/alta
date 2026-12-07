#!/bin/zsh
# engine/tests/run.sh: every offline test of the Alta OS engine, its modules and its core agents, from this repo.
#
# Sandbox: the whole run gets a temporary HOME (each test also builds its own temp HOME and fake binaries: brew,
# openclaw, launchctl, glab, gbrain, docker...). No network, no sudo, nothing installed, no live OpenClaw, no LaunchAgent.
# As a guard, the real ~/.openclaw/openclaw.json, ~/Library/LaunchAgents and ~/.config/alta are fingerprinted before
# and after: any change fails the run.
#
# usage: zsh engine/tests/run.sh [--quick] [--only WORD]
#   --quick skips the long bootstrap selftest; --only runs the tests whose label contains WORD
#   ALTA_TESTS_LOGDIR=<dir> keeps each test's whole output there (<label>.log)
# Exit 0 = every test passed.
set -u
E=${0:A:h:h}            # engine/
ROOT=${E:h}             # the Alta OS repo
PY=${ALTA_PYTHON:-$(command -v python3.13 || command -v python3)}
QUICK=0 ONLY=''
while (( $# )); do
  case $1 in
    --quick) QUICK=1 ;;
    --only) ONLY=${2:-}; shift ;;
    *) print -u2 "usage: zsh engine/tests/run.sh [--quick] [--only WORD]"; exit 64 ;;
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
$PY -I $E/scripts/install/alta-bootstrap seed-core --slug testowner --os-repo $OWNER >/dev/null 2>&1 \
  || { print "FAIL fixture: alta-bootstrap seed-core"; exit 1; }
WITH_OWNER=(env ALTA_OS_REPO=$OWNER ALTA_OWNER=testowner)

pass=() fail=()
run() {   # label, command...
  local label=$1; shift
  [[ -z $ONLY || $label == *$ONLY* ]] || return 0
  local out rc t0=$SECONDS
  out=$(cd $T && "$@" 2>&1 </dev/null); rc=$?
  [[ -z ${ALTA_TESTS_LOGDIR:-} ]] || print -r -- "$out" > "$ALTA_TESTS_LOGDIR/${label//[^A-Za-z0-9_.-]/_}.log"
  if (( rc == 0 )); then pass+=($label); print -r -- "PASS $label ($((SECONDS - t0))s)"
  else fail+=($label); print -r -- "FAIL $label (exit $rc)"; { print -r -- "$out" | grep -E '^ *FAIL' | head -40; print -r -- '    ...'; print -r -- "$out" | tail -25; } | sed 's/^/    /'; fi
}

print "== engine $E (python $($PY -c 'import sys; print(sys.version.split()[0])'), HOME $HOME)"
run "install-alta-os.sh (the base installer)"      bash $E/install/tests/install-alta-os.sh
run "install-alta-os.sh pin (ALTA_OS_SHA)"         bash $E/install/tests/engine-pin.sh
run "engine-selftest.sh"                           zsh $E/tests/engine-selftest.sh
run "test_template_commands.py"                    $PY -I $E/tests/test_template_commands.py $E
run "manifests: [platforms] everywhere (test_manifests.py)" $PY -I $E/tests/test_manifests.py $ROOT
run "core agents: declared automations = engine wake (test_core_agents_chart.py)" $PY -I $E/tests/test_core_agents_chart.py $ROOT
run "runtimes: the manifests and the chart shapes (test_runtimes.py)" $PY -I $E/tests/test_runtimes.py $ROOT
run "steps: the contract of STEPS.md (test_steps.py)" $PY -I $E/tests/test_steps.py
run "fresh start: set a previous install aside (test_fresh_start.py)" $PY -I $E/tests/test_fresh_start.py
run "machine steps (test_bootstrap_machine.py)"    $PY -I $E/tests/test_bootstrap_machine.py $E
run "test_python_floor.py (system python 3.9)"     /usr/bin/python3 -I $E/tests/test_python_floor.py $E
run "test_alta_rhythm.py"                          $PY -I -m unittest discover -s $E/tests -p test_alta_rhythm.py
run "test_alta_event.py"                           $WITH_OWNER $PY -I -m unittest discover -s $E/tests -p test_alta_event.py
run "test_alta_manifest.py"                        $PY -I -m unittest discover -s $E/tests -p test_alta_manifest.py
run "test_decision_cache.py"                       $WITH_OWNER $PY -I -m unittest discover -s $E/tests -p test_decision_cache.py
run "test_precommit_index.py"                      $PY -I -m unittest discover -s $E/tests -p test_precommit_index.py
run "test_platform_linux.py"                       $PY -I $E/tests/test_platform_linux.py
run "test-alta-git-host.sh"                        zsh $E/tests/test-alta-git-host.sh
run "test-alta-package-ready.sh"                   zsh $E/tests/test-alta-package-ready.sh
run "test-gbrain-engine-guard.sh"                  zsh $E/tests/test-gbrain-engine-guard.sh
run "test-automation-path-at-merge.sh"             zsh $E/tests/test-automation-path-at-merge.sh
run "test-legacy-link.sh"                          zsh $E/tests/test-legacy-link.sh
run "test_config_moved.py (older layout paths)"    $PY -I $E/tests/test_config_moved.py $E
run "test_bootstrap_runtime_home.py (the runtime's home)"    $PY -I $E/tests/test_bootstrap_runtime_home.py $E
run "test_runtime_home_guard.py (no ~/.openclaw in engine code; backup scope)"    $PY -I $E/tests/test_runtime_home_guard.py $E
run "test-engine-link-dangling.sh"                 zsh $E/tests/test-engine-link-dangling.sh
run "test-alta-backup-r2.sh"                       zsh $E/tests/test-alta-backup-r2.sh
run "test-transient-automations.sh"                zsh $E/tests/test-transient-automations.sh
run "improve selftest"                             zsh $E/tests/improve/selftest.sh
run "alta-map tests (views/galaxy/tests)"          $PY -I $E/views/galaxy/tests/test_alta_map.py
run "modules: index + selftests"                   env ALTA_ENGINE=$E zsh $ROOT/modules/tests/run.sh
run "agents: reviewer merge-gate argPattern"       node --test $ROOT/agents/reviewer/tests/merge-argpattern.test.mjs
if (( ! QUICK )); then
  run "alta-bootstrap selftest (steps, full workflow, machine against fakes)" $PY $E/scripts/install/alta-bootstrap selftest
fi

after=$(fingerprint)
if [[ $before != $after ]]; then fail+=("sandbox guard"); print "FAIL sandbox guard: the real ~/.openclaw, ~/Library/LaunchAgents or ~/.config/alta changed"
else print "PASS sandbox guard: nothing real changed"; fi
print "== engine tests: ${#pass} passed, ${#fail} failed${fail:+ (${(j:, :)fail})}"
(( ${#fail} == 0 ))
