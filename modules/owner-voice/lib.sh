# lib.sh: what install.sh, check.sh and the command owner-voice share (module owner-voice). Sourced, never run.
OV_SHERPA=2.0.4                                         # sherpa-onnx on PyPI (Apache-2.0): runs the voice model
OV_NUMPY=2.5.5
OV_PYTHON=3.12
OV_MODEL=3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx
OV_REV=7829dca2f727a909e19d85983779c16db91a8f98         # csukuangfj/speaker-embedding-models on Hugging Face
OV_URL=${ALTA_OWNER_VOICE_URL:-https://huggingface.co/csukuangfj/speaker-embedding-models/resolve/$OV_REV/$OV_MODEL}
OV_SHA=${ALTA_OWNER_VOICE_SHA:-53cab20ba8f2eb2f6e2d89ecc18e88ef3222169b61b4419cbc13666744a4574b}
OV_MODEL_PATH=$HOME/.local/share/alta/models/speaker/$OV_MODEL
OV_ENV=$HOME/.local/share/alta/tools/owner-voice        # its own Python, apart from any other
OV_UV=${ALTA_UV:-$(command -v uv || print /opt/homebrew/bin/uv)}

ov_sha() { shasum -a 256 $1 2>/dev/null | cut -d' ' -f1 }
ov_model_ok() { [[ -f $OV_MODEL_PATH && $(ov_sha $OV_MODEL_PATH) == $OV_SHA ]] }
ov_engine_ok() { [[ -x $OV_ENV/bin/python && $(cat $OV_ENV/.installed 2>/dev/null) == "$OV_SHERPA $OV_NUMPY" ]] }
ov_source() {
  print -r -- "# Source of the model that tells voices apart

| what | version | date | source | licence | how it is used |
|---|---|---|---|---|---|
| CAM++ zh/en common advanced, 3D-Speaker (\`$OV_MODEL\`) | Hugging Face commit \`$OV_REV\` | downloaded $1 | $OV_URL | Apache-2.0 (3D-Speaker, https://github.com/modelscope/3D-Speaker) | downloaded by the module owner-voice, run by sherpa-onnx $OV_SHERPA on this machine |

sha256: \`$OV_SHA\` (checked before use)."
}
