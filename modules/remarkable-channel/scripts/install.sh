#!/bin/zsh
# scripts/install.sh [--dry-run] [--no-service] [--link-dir DIR]   (module remarkable-channel)
#
# Idempotent installer:
#   1. the Python that reads and draws the pages: ~/.local/share/rmc-venv (pymupdf, rmscene, rmc), made with uv when missing
#   2. the command: ~/.local/bin/remarkable-channel
#   3. the channel's folder on the tablet, with one subfolder per agent (`remarkable-channel folders`)
#   4. a LaunchAgent that runs one round every 30 seconds: it starts again on its own after a restart or a lost connection
# Never deletes: a file in the way is archived to ~/.local/share/archive/<date>/remarkable-channel/. --dry-run writes nothing.
# Exit 0 = installed (or nothing to do), 1 = failed, 2 = bad usage.
set -euo pipefail
ROOT=${0:A:h:h}
source $ROOT/lib.sh
LINKDIR=$HOME/.local/bin; DRY=0; SERVICE=1
while (( $# )); do
  case $1 in
    --dry-run) DRY=1 ;;
    --no-service) SERVICE=0 ;;
    --link-dir) shift; LINKDIR=${1:?--link-dir needs a path} ;;
    -h|--help) sed -n '2,11p' $0; exit 0 ;;
    *) print -u2 "install.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
run() { if (( DRY )); then print "  would run: ${(q-)@}"; else "$@"; fi }

# 1 · Python
if rc_python_ok; then print "KEEP $RC_VENV"
else
  [[ -x $RC_UV ]] || { print "FAIL uv is missing (brew install uv); the Alta installer installs it"; exit 1; }
  print "INSTALL $RC_VENV (${RC_PACKAGES[*]})"
  [[ -x $RC_VENV/bin/python ]] || run $RC_UV venv --quiet --python 3.13 $RC_VENV
  run $RC_UV pip install --quiet --python $RC_VENV/bin/python $RC_PACKAGES || { print "FAIL the page reader did not install"; exit 1; }
fi

# 2 · command
src=$ROOT/remarkable-channel; link=$LINKDIR/remarkable-channel
if [[ -L $link && ${link:A} == ${src:A} ]]; then print "KEEP $link"
else
  if [[ -e $link && ! -L $link ]]; then arch=$HOME/.local/share/archive/$(date +%F)/remarkable-channel
    print "ARCHIVE $link to $arch/"; run mkdir -p $arch; run mv $link $arch/remarkable-channel.$(date +%H%M%S); fi
  print "LINK $link -> $src"; run mkdir -p $LINKDIR; run ln -sfn $src $link
fi

# 3 · folders on the tablet (the rounds make them too: without a connection now, they come later)
if (( DRY )); then print "  would make the folders on the tablet: remarkable-channel folders"
else $RC_VENV/bin/python $src folders || print "WARN the folders are not on the tablet yet: the next rounds make them"; fi

# 4 · rounds
if (( SERVICE )); then
  plist=$(cat <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$RC_AGENT</string>
  <key>ProgramArguments</key><array><string>$RC_VENV/bin/python</string><string>$link</string><string>tick</string></array>
  <key>RunAtLoad</key><true/><key>StartInterval</key><integer>30</integer><key>ProcessType</key><string>Standard</string>
  <key>Umask</key><integer>63</integer>
  <key>StandardOutPath</key><string>$RC_LOG</string><key>StandardErrorPath</key><string>$RC_LOG</string>
</dict></plist>
PLIST
)
  if [[ -f $RC_PLIST && $(cat $RC_PLIST) == $plist ]]; then print "KEEP LaunchAgent $RC_AGENT"
  else
    print "WRITE LaunchAgent $RC_AGENT (every 30 seconds)"
    if (( ! DRY )); then
      mkdir -p ${RC_PLIST:h} ${RC_LOG:h}; print -r -- $plist > $RC_PLIST.tmp && mv $RC_PLIST.tmp $RC_PLIST
      if $RC_LAUNCHCTL print gui/$UID/$RC_AGENT >/dev/null 2>&1; then
        $RC_LAUNCHCTL bootout gui/$UID/$RC_AGENT >/dev/null 2>&1 || true
        for (( i = 0; i < 40; i++ )); do $RC_LAUNCHCTL print gui/$UID/$RC_AGENT >/dev/null 2>&1 || break; sleep 0.5; done
      fi
    fi
  fi
  if $RC_LAUNCHCTL print gui/$UID/$RC_AGENT >/dev/null 2>&1; then print "KEEP rounds loaded"
  else print "LOAD rounds"; run $RC_LAUNCHCTL bootstrap gui/$UID $RC_PLIST || { print "FAIL the rounds did not load ($RC_LOG)"; exit 1; }; fi
fi
