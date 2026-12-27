#!/bin/zsh
# scripts/install.sh [--dry-run] [--link-dir DIR] [--no-skills] [--skills-dir DIR]   (module library)
#
# Idempotent installer, run from the module folder. The commands (alta-library, library-fetch) are linked by the
# package library-tools' own scripts/install.sh, which bootstrap runs first.
#   skills  plugins/library/skills/alta-library/ copied into the workshop skills dir ($ALTA_WORKSHOP_SKILLS, default
#           ~/.openclaw/agents/main/agent/workshop-skills; a differing live copy is archived first). --no-skills skips.
#   package NOTE when ~/.local/bin/alta-library is not linked into the package library-tools.
# The agents and the flow of the module are installed by the chart's parts (agent.create, flow.add), not here.
# --dry-run prints the actions and writes nothing. Exit 0 = installed (or nothing to do), 1 = failed, 2 = bad usage.
set -euo pipefail
ROOT=${0:A:h:h}
ID=library
SKILLS=(alta-library)
LINKDIR=$HOME/.local/bin
SKILLDIR=${ALTA_WORKSHOP_SKILLS:-$HOME/.openclaw/agents/main/agent/workshop-skills}
DRY=0 NOSKILLS=0
while (( $# )); do
  case $1 in
    --dry-run) DRY=1 ;;
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    --skills-dir) shift; SKILLDIR=${1:?--skills-dir needs a path} ;;
    --no-skills) NOSKILLS=1 ;;
    -h|--help) sed -n '2,10p' $0; exit 0 ;;
    *) print -u2 "install.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
run() { if (( DRY )); then print "  would run: $*"; else "$@"; fi }
ARCH=$HOME/.local/share/archive/$(date +%F)/$ID

if (( NOSKILLS )); then
  print "SKIP skills (--no-skills): ${SKILLS[*]}"
elif [[ ! -d $SKILLDIR ]]; then
  print "NOTE skills dir $SKILLDIR missing (no agent here yet): skills not installed"
else
  for s in $SKILLS; do
    src=$ROOT/plugins/library/skills/$s dst=$SKILLDIR/$s
    if [[ -f $dst/SKILL.md ]] && diff -q $src/SKILL.md $dst/SKILL.md >/dev/null; then print "KEEP skill $s"; continue; fi
    if [[ -e $dst ]]; then print "ARCHIVE skill $s to $ARCH/skills/, then COPY"; run mkdir -p $ARCH/skills; run mv $dst $ARCH/skills/$s.$(date +%H%M%S)
    else print "COPY skill $s"; fi
    run mkdir -p $dst; run cp -R $src/. $dst/
  done
fi

d=$LINKDIR/alta-library
if [[ -L $d && ${d:A} == */library-tools/bin/alta-library ]]; then print "KEEP package library-tools (${d:A:h:h})"
else print "NOTE package library-tools not linked ($d): run ${ROOT:h}/library-tools/scripts/install.sh"; fi
exit 0
