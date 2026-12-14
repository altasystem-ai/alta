#!/bin/zsh
# scripts/install.sh [--dry-run] [--link-dir DIR] [--no-deps]   (package library-tools)
#
# Idempotent installer, run from this folder of the checkout:
#   deps    a Python that holds PyYAML, pypdf and BeautifulSoup: the machine's python3 when it has them (KEEP),
#           else a venv of its own, ~/.local/share/alta-library/venv, filled from PyPI (the only step that needs
#           the network; --no-deps leaves it out)
#   link    ~/.local/bin/alta-library and ~/.local/bin/library-fetch -> this folder's bin/
#             KEEP already linked here · RELINK a link to another path · LINK no entry yet
#             ARCHIVE a regular file: moved to ~/.local/share/archive/<date>/library-tools/ first (never deleted)
#   config  ~/.config/alta/library-channels.yaml from the template, when absent (never overwritten)
#   library the library's folders (alta-library init: $ALTA_LIBRARY_ROOT, else ~/alta_system/library)
# --dry-run prints the actions and writes nothing. Exit 0 = installed (or nothing to do), 1 = failed, 2 = bad usage.
set -euo pipefail
ROOT=${0:A:h:h}
ID=library-tools
CMDS=(alta-library library-fetch)
LINKDIR=$HOME/.local/bin
VENV=$HOME/.local/share/alta-library/venv
DRY=0; DEPS=1
while (( $# )); do
  case $1 in
    --dry-run) DRY=1 ;;
    --no-deps) DEPS=0 ;;
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    -h|--help) sed -n '2,13p' $0; exit 0 ;;
    *) print -u2 "install.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
run() { if (( DRY )); then print "  would run: $*"; else "$@"; fi }
ARCH=$HOME/.local/share/archive/$(date +%F)/$ID
PY=${ALTA_PYTHON:-$(command -v python3.13 || command -v python3.12 || command -v python3.11 || command -v python3.10 || command -v python3 || true)}
has_deps() { [[ -x $1 ]] && $1 -I -c 'import yaml, pypdf, bs4' 2>/dev/null }
rc=0

# deps
if [[ -z $PY ]]; then print "FAIL python3 is missing (3.10 or later)"; exit 1; fi
if has_deps $VENV/bin/python; then print "KEEP dependencies ($VENV)"
elif has_deps $PY; then print "KEEP dependencies ($PY has PyYAML, pypdf and BeautifulSoup)"
elif (( ! DEPS )); then print "WARN dependencies not installed (--no-deps): PyYAML, pypdf and BeautifulSoup are missing from $PY"
else
  print "INSTALL dependencies in $VENV (PyYAML, pypdf, BeautifulSoup, from PyPI)"
  run mkdir -p ${VENV:h}
  run $PY -m venv $VENV
  log=$(mktemp ${TMPDIR:-/tmp}/library-tools-pip.XXXXXX)
  if (( DRY )); then print "  would run: $VENV/bin/python -m pip install -r $ROOT/requirements.txt"
  elif ! $VENV/bin/python -m pip install --quiet --disable-pip-version-check -r $ROOT/requirements.txt >$log 2>&1; then
    tail -15 $log; rm -f $log; print "FAIL the dependencies did not install: check the network, then run this again"; exit 1
  fi
  rm -f $log
fi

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
for c in $CMDS; do link_one $ROOT/bin/$c $c; done

# config
cfg=${ALTA_LIBRARY_CONFIG:-$HOME/.config/alta/library-channels.yaml}
if [[ -f $cfg ]]; then print "KEEP config $cfg"
else print "COPY config template to $cfg"; run mkdir -p ${cfg:h}; run cp $ROOT/library_fetch/templates/library-channels.yaml $cfg; run chmod 600 $cfg; fi

# library
if (( DRY )); then print "  would run: $ROOT/bin/alta-library init"
elif out=$($ROOT/bin/alta-library init 2>&1); then print "OK $(print -r -- $out | grep '^OK ' | sed 's/^OK //')"
else print "FAIL alta-library init: $(print -r -- $out | tail -1)"; rc=1; fi

exit $rc
