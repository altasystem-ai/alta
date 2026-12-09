#!/bin/zsh
# scripts/check.sh [--install-only] [--skills-dir DIR]   (workflow google). Read-only, offline. OK/WARN/FAIL, END.
set -uo pipefail
ROOT=${0:A:h:h}
SKILLDIR=${ALTA_WORKSHOP_SKILLS:-$HOME/.openclaw/agents/main/agent/workshop-skills}
ONLY=0
while (( $# )); do case $1 in --install-only) ONLY=1 ;; --skills-dir) shift; SKILLDIR=$1 ;; esac; shift; done
fails=0
[[ -f $ROOT/skills/mail-calendar/SKILL.md ]] && print "OK skill source" || { print "FAIL skills/mail-calendar/SKILL.md missing"; fails=1; }
# The skill is what OpenClaw reads: without it the agents never use Gmail or Calendar, so it fails.
if [[ -d $SKILLDIR ]]; then
  if [[ ! -f $SKILLDIR/mail-calendar/SKILL.md ]]; then print "FAIL skill mail-calendar not installed in OpenClaw (scripts/install.sh)"; fails=1
  elif diff -q $ROOT/skills/mail-calendar/SKILL.md $SKILLDIR/mail-calendar/SKILL.md >/dev/null 2>&1; then print "OK skill mail-calendar installed"
  else print "WARN skill mail-calendar differs from this version (scripts/install.sh)"; fi
elif (( ONLY )); then print "WARN no OpenClaw agent yet ($SKILLDIR): skill not checked"
else print "FAIL no OpenClaw skills folder ($SKILLDIR): the agents cannot use Gmail or Calendar (scripts/install.sh)"; fails=1; fi
AG=$(command -v alta-google || print $HOME/.local/bin/alta-google)
if [[ -x $AG ]]; then print "OK alta-google at $AG"
  (( ONLY )) || { $AG status >/dev/null 2>&1 && print "OK Google connected" || print "WARN Google not connected (alta-google connect)"; }
else print "WARN alta-google not linked (package google)"; fi
print END
(( fails == 0 ))
