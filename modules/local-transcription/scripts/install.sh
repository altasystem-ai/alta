#!/bin/zsh
# scripts/install.sh [--dry-run]   (module local-transcription)
#
# Idempotent installer of the voice model that transcribes voice notes on this machine:
#   the whisper model (large-v3-turbo, ggml q5_0, about 550 MB, MIT), pinned to a Hugging Face commit and checked by its
#   sha256 before use, in ~/.local/share/alta/models/whisper/, with its SOURCE.md (where it came from, when, licence).
# whisper-cli itself comes with the machine part of Alta OS (whisper.cpp). Telling the runtime to use both is the
# chart's next part (transcription.connect), never this script: it writes no setting of any runtime.
# A download that stops resumes on the next run; a file with the wrong sha256 is never used (kept as .bad).
# Never deletes. --dry-run writes nothing. Exit 0 = installed (or nothing to do), 1 = failed, 2 = bad usage.
# Tests only: ALTA_WHISPER_URL and ALTA_WHISPER_SHA replace the source and its sha256.
set -euo pipefail
ROOT=${0:A:h:h}
source $ROOT/lib.sh
DRY=0
while (( $# )); do
  case $1 in
    --dry-run) DRY=1 ;;
    -h|--help) sed -n '2,12p' $0; exit 0 ;;
    *) print -u2 "install.sh: unknown argument $1"; exit 2 ;;
  esac
  shift
done

lt_whisper_cli >/dev/null || print "WARN whisper-cli is not installed yet: the machine part of Alta OS installs it (whisper.cpp)"

# One download of the file at a time: started ahead of the install (module.download), it is waited for, never doubled.
if (( ! DRY )); then
  mkdir -p ${LT_MODEL_PATH:h}; : >> $LT_MODEL_PATH.lock
  lt_alone $LT_MODEL_PATH.lock $LT_MODEL_PATH.part $LT_MB "the voice model"
fi
if lt_model_ok; then print "KEEP voice model $LT_MODEL"
else
  print "DOWNLOAD voice model $LT_MODEL (about 550 MB, once), so your voice stays on this machine"
  if (( ! DRY )); then
    part=$LT_MODEL_PATH.part
    # A line that no longer moves for two minutes is dropped and tried again, from where it was.
    curl -fsSL --retry 3 --speed-limit 1 --speed-time 120 -C - -o $part $LT_URL & pid=$!
    if ! lt_watch $pid $part $LT_MB "the voice model"; then
      print "FAIL the voice model did not download completely: run this again (it resumes)"; exit 1
    fi
    if [[ $(lt_sha $part) != $LT_SHA ]]; then
      mv -f $part $part.bad
      print "FAIL the voice model downloaded is not the expected file (sha256): it was set aside, run this again"; exit 1
    fi
    mv -f $part $LT_MODEL_PATH
  fi
fi

src=${LT_MODEL_PATH:h}/SOURCE.md
if [[ ! -f $src ]] && (( ! DRY )) && [[ -f $LT_MODEL_PATH ]]; then
  when=$(date -r $(stat -f %m $LT_MODEL_PATH 2>/dev/null || stat -c %Y $LT_MODEL_PATH) +%Y-%m-%d 2>/dev/null || date +%Y-%m-%d)
  lt_source $when > $src
  print "WROTE ${src/#$HOME/~}"
fi
print "OK local transcription: the voice model is ready"
