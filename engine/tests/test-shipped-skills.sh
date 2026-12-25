#!/bin/zsh
# test-shipped-skills.sh: a skill a module ships, in a plugin (modules/<id>/plugins/<plugin>/skills/<name>/) or in its own
# skills/, is never taken for the owner's by scripts/sync/sync-skills.sh, and its live copy is compared with its source.
# Offline; writes only under a mktemp dir it removes.
set -u
E=${0:A:h:h}
T=$(mktemp -d "${TMPDIR:-/tmp}/shipped-skills.XXXXXX"); trap 'rm -rf "$T"' EXIT
fails=0
ok() { print "ok   $1"; }
ko() { print "FAIL $1"; fails=$((fails+1)); }
M=$T/modules S=$T/live R=$T/core
for d in $M/days/plugins/days/skills/tea $M/walks/skills/walks $S/tea $S/walks $S/mine $R/skills; do mkdir -p $d; done
for s in tea walks mine; do print -r -- $s > $S/$s/SKILL.md; done
cp $S/tea/SKILL.md $M/days/plugins/days/skills/tea/; cp $S/walks/SKILL.md $M/walks/skills/walks/
sync() { env HOME=$T ALTA_OS_REPO=$R ALTA_WORKSHOP_SKILLS=$S ALTA_WORKFLOWS_DIR=$M ALTA_PACKAGES_DIR=$M zsh $E/scripts/sync/sync-skills.sh "$@" 2>&1; }

out=$(sync) && [[ "$(ls $R/skills)" == mine ]] && ok "only the owner's skill is mirrored" || ko "mirror: $(ls $R/skills | tr '\n' ' ') $out"
out=$(sync --check) && [[ $out == *"2 shipped skills"* ]] && ok "the shipped skills agree with their source" || ko "check: $out"
print changed >> $S/tea/SKILL.md
out=$(sync --check) && ko "a changed skill of a plugin is not seen: $out" \
  || { [[ $out == *"tea/ (live copy differs from its source $M/days/plugins/days/skills/tea)"* ]] && ok "a changed skill of a plugin is seen" || ko "drift: $out"; }
# An update of the app writes over its copy of Alta OS: the folder the module had before may still be there.
mkdir -p $M/days/skills/tea; print old > $M/days/skills/tea/SKILL.md; cp $S/tea/SKILL.md $M/days/plugins/days/skills/tea/
out=$(sync --check) && ok "the plugin's skill counts, not a folder left from before" || ko "left folder: $out"
print "shipped skills: $fails failed"
(( fails == 0 ))
