# lib.sh: what install.sh and check.sh share (module local-transcription). Sourced, never run.
LT_MODEL=ggml-large-v3-turbo-q5_0.bin
LT_REV=5359861c739e955e79d9a303bcbc70fb988958b1          # ggerganov/whisper.cpp on Hugging Face, published 2024-10-29
LT_DATE=2024-10-29
LT_URL=${ALTA_WHISPER_URL:-https://huggingface.co/ggerganov/whisper.cpp/resolve/$LT_REV/$LT_MODEL}
LT_SHA=${ALTA_WHISPER_SHA:-394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2}
LT_MB=548                                               # its size, for the percentage
LT_MODEL_PATH=$HOME/.local/share/alta/models/whisper/$LT_MODEL

lt_sha() { shasum -a 256 $1 2>/dev/null | cut -d' ' -f1 }
lt_model_ok() { [[ -f $LT_MODEL_PATH && $(lt_sha $LT_MODEL_PATH) == $LT_SHA ]] }
lt_whisper_cli() {
  local p=${commands[whisper-cli]:-}
  [[ -z $p && -x $HOME/.local/bin/whisper-cli ]] && p=$HOME/.local/bin/whisper-cli
  [[ -n $p ]] && print -r -- $p
}
# lt_watch <pid> <file or folder> <MB> <what>: waits for a download started in the background and says how far it is,
# "downloading <what>: N%" (a new percentage, or a minute of the same one that still moves). Returns its exit code.
lt_watch() {
  local pid=$1 kb=0 seen=0 pct=0 told=-1 at=$SECONDS
  while kill -0 $pid 2>/dev/null; do
    kb=$(du -sk $2 2>/dev/null | cut -f1); kb=${kb:-0}
    pct=$(( kb * 100 / ($3 * 1024) )); (( pct > 99 )) && pct=99
    if (( kb > seen && (pct != told || SECONDS - at >= 60) )); then print "downloading $4: $pct%"; told=$pct; at=$SECONDS; seen=$kb; fi
    sleep ${ALTA_DOWNLOAD_POLL:-2}
  done
  wait $pid
}
# lt_alone <lock> <file> <MB> <what>: takes the lock for the rest of the script; while another run holds it, says how far
# that one is.
lt_alone() {
  zmodload zsh/system
  local kb
  while ! zsystem flock -t ${ALTA_DOWNLOAD_POLL:-2} $1 2>/dev/null; do
    kb=$(du -sk $2 2>/dev/null | cut -f1) || kb=0   # nothing written yet
    kb=$(( ${kb:-0} * 100 / ($3 * 1024) ))
    print "downloading $4: $(( kb > 99 ? 99 : kb ))%"
  done
}
lt_source() {
  print -r -- "# Source of the voice model

| what | version | date | source | licence | how it is used |
|---|---|---|---|---|---|
| whisper large-v3-turbo, ggml q5_0 (\`$LT_MODEL\`) | Hugging Face commit \`$LT_REV\` | published $LT_DATE, downloaded $1 | $LT_URL | MIT (whisper.cpp model repo; OpenAI Whisper weights, MIT) | downloaded by the module local-transcription, run by whisper-cli for local transcription |

sha256: \`$LT_SHA\` (checked before use)."
}
