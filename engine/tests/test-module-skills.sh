#!/bin/zsh
# test-module-skills.sh: a module's own install script copies every skill its folder holds
# (modules/<id>/plugins/<plugin>/skills/<name>/ or modules/<id>/skills/<name>/) into the main agent's skills, and the copy
# of an earlier version is replaced, never left empty. Each script that takes --skills-dir runs for real, in a temporary
# HOME; one that starts a service does not take it, and is not run here. Offline; writes only under a mktemp dir it removes.
set -u
E=${0:A:h:h} ROOT=${0:A:h:h:h}
T=$(mktemp -d "${TMPDIR:-/tmp}/module-skills.XXXXXX"); trap 'rm -rf "$T"' EXIT
fails=0 seen=()
ok() { print "ok   $1"; }
ko() { print "FAIL $1"; fails=$((fails+1)); }
for script in $ROOT/modules/*/scripts/install.sh(N); do
  grep -q -- '--skills-dir)' $script || continue
  m=${script:h:h} id=${script:h:h:t}; seen+=($id)
  H=$T/$id S=$T/$id/live; mkdir -p $H/.local/bin $S
  ln -s $E/scripts/run/alta-rhythm $H/.local/bin/alta-rhythm   # linked by the machine's own setup; rhythms asks for it
  skills=($m/skills/*/SKILL.md(N:h) $m/plugins/*/skills/*/SKILL.md(N:h))
  (( $#skills )) || { ko "$id takes --skills-dir and holds no skill"; continue; }
  for s in $skills; do mkdir -p $S/${s:t}; print "an earlier version" > $S/${s:t}/SKILL.md; done
  out=$(env HOME=$H ALTA_ENGINE=$E ALTA_OS_REPO=$H/none ALTA_WORKSHOP_SKILLS=$S zsh $script 2>&1) || { ko "$id: exit $? $out"; continue; }
  for s in $skills; do
    out=$(diff -r $s $S/${s:t} 2>&1) && ok "$id: the skill ${s:t} is the module's" || ko "$id: the skill ${s:t} differs: $out"
  done
done
[[ " $seen " == *" briefing "* ]] && ok "read: $seen" || ko "no install script read ($seen)"
print "module skills: $fails failed"
(( fails == 0 ))
