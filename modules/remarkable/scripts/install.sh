#!/bin/zsh
# scripts/install.sh [--dry-run] [--link-dir DIR] [--no-skills] [--skills-dir DIR]   (module remarkable)
#
# Idempotent installer, run from the module folder remarkable (~/alta_system/alta-os/modules/remarkable). The device commands (rm-*) are linked by the module remarkable-tools' own scripts/install.sh, not here.
#   link    ~/.local/bin/remarkable-night-writes.sh -> this workflow's copy (KEEP | RELINK | ARCHIVE a regular file | LINK)
#   config  ~/.config/remarkable/config.json missing and ~/.config/alta/remarkable.json (package 0.1) present: copied
#           over with "data_dir" = ${ALTA_DATA_COLLECTION:-~/alta_system/data_collection}/remarkable added, mode 600.
#           The old file is kept. Neither there: a first config is written (folder "home" = the tablet's top folder,
#           rmapi's path when found), mode 600. An existing new config is never touched.
#   skills  plugins/remarkable/skills/<name>/ copied into the OpenClaw workshop skills dir ($ALTA_WORKSHOP_SKILLS, default
#           ~/.openclaw/agents/main/agent/workshop-skills; a differing live copy is archived first). --no-skills skips.
#   package NOTE when ~/.local/bin/rm-deliver is not linked into the module remarkable-tools.
# --dry-run prints the actions and writes nothing. Exit 0 = installed (or nothing to do), 1 = something failed,
# 2 = bad usage.
set -euo pipefail
ROOT=${0:A:h:h}
ID=remarkable
CMDS=(remarkable-night-writes.sh)
SKILLS=(remarkable remarkable-redraw)
LINKDIR=$HOME/.local/bin
SKILLDIR=${ALTA_WORKSHOP_SKILLS:-$HOME/.openclaw/agents/main/agent/workshop-skills}
DRY=0 NOSKILLS=0
while (( $# )); do
  case $1 in
    --dry-run) DRY=1 ;;
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    --skills-dir) shift; SKILLDIR=${1:?--skills-dir needs a path} ;;
    --no-skills) NOSKILLS=1 ;;
    -h|--help) sed -n '2,16p' $0; exit 0 ;;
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

new=$HOME/.config/remarkable/config.json old=$HOME/.config/alta/remarkable.json
if [[ -f $new ]]; then print "KEEP config $new"
elif [[ -f $old ]]; then
  data=${ALTA_DATA_COLLECTION:-$HOME/alta_system/data_collection}/remarkable
  print "MOVE config $old -> $new (data_dir $data; the old file is kept)"
  if (( ! DRY )); then
    mkdir -p ${new:h}; chmod 700 ${new:h}
    ( umask 077; /usr/bin/python3 -I -c 'import json, os, sys
c = json.load(open(sys.argv[1], encoding="utf-8"))
d, h = sys.argv[3], os.path.expanduser("~")
c.setdefault("data_dir", "~" + d[len(h):] if d.startswith(h + "/") else d)
with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump(c, f, indent=2, ensure_ascii=False); f.write("\n")' $old $new $data ) || { print "FAIL config move"; rc=1; }
    [[ -f $new ]] && chmod 600 $new
  fi
else
  # A fresh machine: the smallest config that works, so a paired tablet receives documents with no file to write.
  # The tablet's top folder always exists (rm-send.py never creates one); the owner adds folders later.
  data=${ALTA_DATA_COLLECTION:-$HOME/alta_system/data_collection}/remarkable
  rm_bin=$(command -v rmapi 2>/dev/null || true)
  for c in $HOME/.local/bin/rmapi /opt/homebrew/bin/rmapi; do [[ -z $rm_bin && -x $c ]] && rm_bin=$c; done
  print "WRITE config $new (folder home = the tablet's top folder; data_dir $data)"
  if (( ! DRY )); then
    mkdir -p ${new:h}; chmod 700 ${new:h}
    ( umask 077; /usr/bin/python3 -I -c 'import json, os, sys
d, h, rm = sys.argv[2], os.path.expanduser("~"), sys.argv[3]
c = {"folders": {"home": "/"}, "default": "home", "max_bytes": 104857600,
     "data_dir": "~" + d[len(h):] if d.startswith(h + "/") else d}
if rm: c["rmapi"] = rm
with open(sys.argv[1], "w", encoding="utf-8") as f:
    json.dump(c, f, indent=2); f.write("\n")' $new $data "$rm_bin" ) || { print "FAIL config write"; rc=1; }
    [[ -f $new ]] && chmod 600 $new
  fi
fi

if (( NOSKILLS )); then
  print "SKIP skills (--no-skills): ${SKILLS[*]}"
elif [[ ! -d $SKILLDIR ]]; then
  print "NOTE skills dir $SKILLDIR missing (no OpenClaw agent here yet): skills not installed"
else
  for s in $SKILLS; do
    src=$ROOT/plugins/remarkable/skills/$s dst=$SKILLDIR/$s
    if [[ -f $dst/SKILL.md ]] && diff -q $src/SKILL.md $dst/SKILL.md >/dev/null; then print "KEEP skill $s"; continue; fi
    if [[ -e $dst ]]; then print "ARCHIVE skill $s to $ARCH/skills/, then COPY"; run mkdir -p $ARCH/skills; run mv $dst $ARCH/skills/$s.$(date +%H%M%S)
    else print "COPY skill $s"; fi
    run mkdir -p $dst; run cp -R $src/. $dst/
  done
fi

d=$LINKDIR/rm-deliver
if [[ -L $d && ${d:A} == */remarkable-tools/rm-deliver ]]; then print "KEEP package remarkable (${d:A:h})"
else print "NOTE package remarkable not linked ($d): run ${ROOT:h}/remarkable-tools/scripts/install.sh"; fi
exit $rc
