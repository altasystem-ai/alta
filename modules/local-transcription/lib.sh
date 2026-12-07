# lib.sh: what install.sh and check.sh share (module local-transcription). Sourced, never run.
LT_MODEL=ggml-large-v3-turbo-q5_0.bin
LT_REV=5359861c739e955e79d9a303bcbc70fb988958b1          # ggerganov/whisper.cpp on Hugging Face, published 2024-10-29
LT_DATE=2024-10-29
LT_URL=${ALTA_WHISPER_URL:-https://huggingface.co/ggerganov/whisper.cpp/resolve/$LT_REV/$LT_MODEL}
LT_SHA=${ALTA_WHISPER_SHA:-394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2}
LT_MODEL_PATH=$HOME/.local/share/alta/models/whisper/$LT_MODEL

lt_sha() { shasum -a 256 $1 2>/dev/null | cut -d' ' -f1 }
lt_model_ok() { [[ -f $LT_MODEL_PATH && $(lt_sha $LT_MODEL_PATH) == $LT_SHA ]] }
lt_whisper_cli() {
  local p=${commands[whisper-cli]:-}
  [[ -z $p && -x $HOME/.local/bin/whisper-cli ]] && p=$HOME/.local/bin/whisper-cli
  [[ -n $p ]] && print -r -- $p
}
lt_source() {
  print -r -- "# Source of the voice model

| what | version | date | source | licence | how it is used |
|---|---|---|---|---|---|
| whisper large-v3-turbo, ggml q5_0 (\`$LT_MODEL\`) | Hugging Face commit \`$LT_REV\` | published $LT_DATE, downloaded $1 | $LT_URL | MIT (whisper.cpp model repo; OpenAI Whisper weights, MIT) | downloaded by the module local-transcription, run by whisper-cli for local transcription |

sha256: \`$LT_SHA\` (checked before use)."
}
