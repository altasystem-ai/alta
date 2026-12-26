#!/bin/zsh
# scripts/install.sh [--dry-run] [--link-dir DIR] [--no-skills] [--skills-dir DIR]   (module briefing)
#
# Idempotent installer, run from the folder briefing (the Engine; the OS repo until
# the flip):
#   link    ~/.local/bin/<cmd> -> <modules dir>/briefing/<cmd> (~/alta_system/alta-os/modules/briefing) for each command of CMDS
#             KEEP    already linked here
#             RELINK  a symlink to another path (not this module's copy, or dangling): re-pointed
#             ARCHIVE a regular file: moved to ~/.local/share/archive/<date>/briefing/ first (never deleted)
#             LINK    no entry yet
#   retire  ~/.local/bin/briefing-hook (the package's wrapper; callers use alta-hook now): moved to the archive
#   fillers each hook command named in <core>/overlays/briefing/hooks.json is linked to the owner's executable
#           <core>/overlays/briefing/hooks/<name> (owner code; alta-hook refuses anything outside the core repo)
#   skills  plugins/briefing/skills/<name>/ copied into the OpenClaw workshop skills dir ($ALTA_WORKSHOP_SKILLS, default
#           ~/.openclaw/agents/main/agent/workshop-skills; a differing live copy is archived first). --no-skills skips.
# <core> = $ALTA_OS_REPO, else os_repo of the machine config (lib/alta_owner.py of this checkout).
# --dry-run prints the actions and writes nothing. Exit 0 = installed (or nothing to do), 1 = something missing or
# failed, 2 = bad usage.
set -euo pipefail
ROOT=${0:A:h:h}
CHECKOUT=${ROOT:h}   # the modules dir (~/alta_system/alta-os/modules)
ENGINE=${ALTA_ENGINE:-$(sed -nE 's/^engine[[:space:]]*=[[:space:]]*"([^"]+)".*/\1/p' ${ALTA_SYSTEM_TOML:-$HOME/.config/alta/system.toml} 2>/dev/null | head -1)}; ENGINE=${~ENGINE}
[[ -z $ENGINE && -L $HOME/.local/bin/alta-hook ]] && ENGINE=${${:-$HOME/.local/bin/alta-hook}:A:h:h:h}   # <engine>/scripts/run/alta-hook
ID=briefing
CMDS=(briefing-collect.sh bedtime-collect.sh briefing-annot-watch.sh ai-news.py plaud-recent.py sunrise.py cloud-speech.py brief.py)
SKILLS=(morning-briefing bedtime-briefing)
LINKDIR=$HOME/.local/bin
SKILLDIR=${ALTA_WORKSHOP_SKILLS:-$HOME/.openclaw/agents/main/agent/workshop-skills}
DRY=0 NOSKILLS=0
while (( $# )); do
  case $1 in
    --dry-run) DRY=1 ;;
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    --skills-dir) shift; SKILLDIR=${1:?--skills-dir needs a path} ;;
    --no-skills) NOSKILLS=1 ;;
    -h|--help) sed -n '2,19p' $0; exit 0 ;;
    *) print -u2 "install.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
run() { if (( DRY )); then print "  would run: $*"; else "$@"; fi }
ARCH=$HOME/.local/share/archive/$(date +%F)/$ID
rc=0

link_one() {   # link_one <src> <name>
  local src=$1 link=$LINKDIR/$2
  [[ -x $src ]] || { print "FAIL $src missing or not executable"; rc=1; return; }
  if [[ -L $link ]]; then
    if [[ ${link:A} == ${src:A} ]]; then print "KEEP $link -> $src"
    else print "RELINK $link: $(readlink $link) -> $src"; run ln -sfn $src $link; fi
  elif [[ -e $link ]]; then
    print "ARCHIVE $link (regular file) to $ARCH/, then LINK -> $src"
    run mkdir -p $ARCH; run mv $link $ARCH/$2.$(date +%H%M%S); run ln -s $src $link
  else
    print "LINK $link -> $src"; run mkdir -p $LINKDIR; run ln -s $src $link
  fi
}

for c in $CMDS; do link_one $ROOT/$c $c; done

old=$LINKDIR/briefing-hook
if [[ -L $old || -e $old ]]; then
  print "RETIRE $old (package wrapper; use alta-hook) to $ARCH/"
  run mkdir -p $ARCH; run mv $old $ARCH/briefing-hook.$(date +%H%M%S)
fi

owner_repo() {   # $ALTA_OS_REPO, else os_repo of the machine config (this checkout's lib), else empty
  if [[ -n ${ALTA_OS_REPO:-} ]]; then print -r -- ${~ALTA_OS_REPO}; return; fi
  [[ -f $ENGINE/lib/alta_owner.py ]] || return 0
  local r; r=$(/usr/bin/python3 -I $ENGINE/lib/alta_owner.py $ENGINE 2>/dev/null) || return 0
  r=${${(f)r}[1]}; [[ $r == os_repo$'\t'* ]] && print -r -- ${r#os_repo$'\t'}
}

core=$(owner_repo)
reg=$core/overlays/$ID/hooks.json
if [[ -z $core || ! -f $reg ]]; then
  print "NOTE no owner registry ($reg): no hook fillers to link (the workflow uses its defaults)"
else
  for name in ${(u)$(/usr/bin/python3 -I -c 'import json,re,sys
d=json.load(open(sys.argv[1]))
for h in (d.get("hooks") or {}).values():
    c=h.get("command") if isinstance(h,dict) else None
    if isinstance(c,list) and c and isinstance(c[0],str) and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*",c[0]): print(c[0])' $reg 2>/dev/null)}; do
    f=$core/overlays/$ID/hooks/$name
    if [[ -x $f ]]; then link_one $f $name
    else print "WARN filler $name (overlays/$ID/hooks.json) missing or not executable at $f; the hook falls back to its default"; fi
  done
fi

if (( NOSKILLS )); then
  print "SKIP skills (--no-skills): ${SKILLS[*]}"
elif [[ ! -d $SKILLDIR ]]; then
  print "NOTE skills dir $SKILLDIR missing (no OpenClaw agent here yet): skills not installed"
else
  for s in $SKILLS; do
    src=$ROOT/plugins/briefing/skills/$s dst=$SKILLDIR/$s
    [[ -f $src/SKILL.md ]] || { print "FAIL $src/SKILL.md missing: the skill $s in place is left as it is"; rc=1; continue; }
    if [[ -f $dst/SKILL.md ]] && diff -q $src/SKILL.md $dst/SKILL.md >/dev/null; then print "KEEP skill $s"; continue; fi
    if [[ -e $dst ]]; then print "ARCHIVE skill $s to $ARCH/skills/, then COPY"; run mkdir -p $ARCH/skills; run mv $dst $ARCH/skills/$s.$(date +%H%M%S)
    else print "COPY skill $s"; fi
    run mkdir -p $dst; run cp -R $src/. $dst/
  done
fi

exit $rc
