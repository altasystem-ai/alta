#!/bin/zsh
# scripts/install.sh [--dry-run]   (module owner-voice)
#
# Idempotent installer of what recognises the owner's voice on this machine:
#   1. the engine: sherpa-onnx (pinned) in a Python of its own, ~/.local/share/alta/tools/owner-voice/
#   2. the model that tells voices apart (CAM++, 28 MB, Apache-2.0), pinned to a Hugging Face commit and checked by its
#      sha256 before use, in ~/.local/share/alta/models/speaker/, with its SOURCE.md
#   3. the command: ~/.local/bin/owner-voice
# Learns no voice: the owner does that. A file in the way of the command is archived to
# ~/.local/share/archive/<date>/owner-voice/, never deleted. --dry-run writes nothing.
# Exit 0 = installed (or nothing to do), 1 = failed, 2 = bad usage.
# Tests only: ALTA_OWNER_VOICE_URL and ALTA_OWNER_VOICE_SHA replace the model and its sha256.
set -euo pipefail
ROOT=${0:A:h:h}
source $ROOT/lib.sh
DRY=0
while (( $# )); do
  case $1 in
    --dry-run) DRY=1 ;;
    -h|--help) sed -n '2,14p' $0; exit 0 ;;
    *) print -u2 "install.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done
[[ -x $OV_UV ]] || { print "FAIL uv is missing (brew install uv); the Alta installer installs it"; exit 1; }
command -v ffmpeg >/dev/null || print "WARN ffmpeg is not installed yet: no recording can be read without it"

if ov_engine_ok; then print "KEEP engine sherpa-onnx $OV_SHERPA"
else
  print "INSTALL engine sherpa-onnx $OV_SHERPA (about 70 MB, once)"
  if (( ! DRY )); then
    mkdir -p ${OV_ENV:h}
    $OV_UV venv --quiet --clear --python $OV_PYTHON $OV_ENV && $OV_UV pip install --quiet --python $OV_ENV/bin/python "sherpa-onnx==$OV_SHERPA" "numpy==$OV_NUMPY" \
      || { print "FAIL the engine did not install"; exit 1; }
    print -r -- "$OV_SHERPA $OV_NUMPY" > $OV_ENV/.installed
  fi
fi

if ov_model_ok; then print "KEEP model $OV_MODEL"
else
  print "DOWNLOAD model $OV_MODEL (28 MB, once)"
  if (( ! DRY )); then
    mkdir -p ${OV_MODEL_PATH:h}
    part=$OV_MODEL_PATH.part
    curl -fsSL --retry 3 --speed-limit 1 --speed-time 120 -o $part $OV_URL || { print "FAIL the model did not download: run this again"; exit 1; }
    if [[ $(ov_sha $part) != $OV_SHA ]]; then
      mv -f $part $part.bad
      print "FAIL the model downloaded is not the expected file (sha256): it was set aside, run this again"; exit 1
    fi
    mv -f $part $OV_MODEL_PATH
  fi
fi
src=${OV_MODEL_PATH:h}/SOURCE.md
if (( ! DRY )) && [[ ! -f $src ]]; then ov_source $(date +%F) > $src; print "WROTE ${src/#$HOME/~}"; fi

cmd=$ROOT/owner-voice; link=$HOME/.local/bin/owner-voice
if [[ -L $link && ${link:A} == ${cmd:A} ]]; then print "KEEP $link"
else
  print "LINK $link -> $cmd"
  if (( ! DRY )); then
    mkdir -p ${link:h}
    if [[ -e $link && ! -L $link ]]; then
      arch=$HOME/.local/share/archive/$(date +%F)/owner-voice; mkdir -p $arch; mv $link $arch/owner-voice.$(date +%H%M%S); print "ARCHIVE $link to $arch/"
    fi
    ln -sfn $cmd $link
  fi
fi
(( DRY )) || print "OK owner-voice: ready to learn the owner's voice"
