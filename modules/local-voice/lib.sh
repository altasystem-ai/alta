# lib.sh: shared settings of the local-voice workflow (sourced by scripts/install.sh, scripts/check.sh, local-voice).
# Everything is pinned here: the engine version, each model's Hugging Face commit, the port. Change them here only.
LV_MLX_AUDIO_VERSION=0.6.9
LV_PORT=${LOCAL_VOICE_PORT:-8797}                      # its own port (8791, local-tts's default, is often taken); local-tts gets it in its voice block
LV_DATA=${LOCAL_VOICE_DATA:-$HOME/.local/share/alta}
LV_MODELS=$LV_DATA/models/tts
LV_VOICE=$LV_DATA/voice                                 # voice.json + reference.wav: the Daemon's voice
LV_PRESET_REFS=$LV_DATA/voices                          # <preset>/<code>.wav + .txt: a preset saying the reference sentence of each language
LV_AGENT=ai.altasystem.local-voice
LV_PLIST=$HOME/Library/LaunchAgents/$LV_AGENT.plist
LV_LOG=$HOME/Library/Logs/alta-local-voice.log
LV_DL_LOG=$LV_MODELS/.download.log                      # what the last download said
LV_LOCAL_TTS_CONFIG=${XDG_CONFIG_HOME:-$HOME/.config}/local-tts/config.json

# name|Hugging Face repo|commit|size|role. "base" speaks every line with the saved reference voice (cloning);
# "custom" holds the preset voices (to make a reference or preview one); "design" makes a voice from a description.
LV_MODEL_LIST=(
  "base|mlx-community/Qwen3-TTS-12Hz-0.6B-Base-8bit|50f45ef0047cde7e84c2ef04326acb8ada2436a7|2.0 GB|speaks with the saved voice"
  "custom|mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-8bit|049ef77fe8816b536193c0c25f9a214d17921282|2.0 GB|preset voices"
  "design|mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit|f90d617701d9f7f4ca499291e0b57f2b3c2fd2ee|3.1 GB|a voice from a description (downloaded on demand)"
)
LV_SHARED=speech_tokenizer/model.safetensors           # the same file in each model of the list
LV_PRESETS=(ryan aiden eric dylan serena vivian uncle_fu ono_anna sohee)

# overridable commands (tests)
LV_UV=${ALTA_UV:-$(command -v uv || print /opt/homebrew/bin/uv)}
LV_LAUNCHCTL=${ALTA_LAUNCHCTL:-/bin/launchctl}
LV_FFMPEG=${ALTA_FFMPEG:-$(command -v ffmpeg || print /opt/homebrew/bin/ffmpeg)}

lv_field() { print -r -- ${${(s:|:)1}[$2]}; }                 # lv_field "<entry>" <n>
lv_model() { local e; for e in $LV_MODEL_LIST; do [[ $(lv_field $e 1) == $1 ]] && { print -r -- $e; return 0; }; done; return 1; }
lv_model_dir() { local r=$(lv_field "$(lv_model $1)" 2); print -r -- $LV_MODELS/${r:t}; }
lv_model_ok() { local d=$(lv_model_dir $1); [[ -f $d/config.json && $(cat $d/.revision 2>/dev/null) == $(lv_field "$(lv_model $1)" 3) ]]; }
# paths through a variable or in quotes: an unquoted $(…) is split on spaces
lv_tool_bin() { [[ -n ${ALTA_LV_BIN:-} ]] && { print -r -- $ALTA_LV_BIN; return; }; local d=$($LV_UV tool dir 2>/dev/null); print -r -- $d/mlx-audio/bin; }
lv_python() { print -r -- "$(lv_tool_bin)/python"; }
lv_gen() { [[ -n ${ALTA_TTS_GEN:-} ]] && { print -r -- $ALTA_TTS_GEN; return; }; print -r -- "$(lv_tool_bin)/mlx_audio.tts.generate"; }
# the voice server answers, and it is a TTS server (another app on the port answers too, with something else)
lv_server_ok() { curl -s -m 2 http://127.0.0.1:$LV_PORT/v1/models 2>/dev/null | grep -q '"object"[[:space:]]*:[[:space:]]*"list"'; }
lv_engine_ok() { $LV_UV tool list 2>/dev/null | grep -q "^mlx-audio v$LV_MLX_AUDIO_VERSION\$"; }

# the owner's language (onboarding answers), as a two-letter code; English by default
lv_lang() {
  local l=$(sed -nE 's/.*"language"[[:space:]]*:[[:space:]]*"([^"]*)".*/\1/p' ${ALTA_ANSWERS:-$HOME/.config/alta/onboarding.json} 2>/dev/null | head -1)
  case ${l:l} in fr*|fran*) print fr ;; es*|spa*) print es ;; de*|ger*|deu*) print de ;; it*) print it ;; pt*|por*) print pt ;; *) print en ;; esac
}
# the languages the models speak, "code|the name they know it by": they take a name only, a code is passed over in silence
LV_LANGUAGES=("en|english" "fr|french" "es|spanish" "de|german" "it|italian" "pt|portuguese" "ru|russian" "ja|japanese" "ko|korean" "zh|chinese")
LV_SPOKEN=(en fr es de it pt)                          # those with a reference sentence (lv_ref_text): a preset speaks them all
lv_lang_name() { local e; for e in $LV_LANGUAGES; do [[ $(lv_field $e 1) == ${1:l} ]] && { lv_field $e 2; return 0; }; done; print auto; }
# local-tts's voice block, made from the saved voice (voice.json): written when there is none or when it is ours (made_by
# local-voice). It names every language, so that each text is said in its own, by the voice as it speaks that language: a
# reference in another language gives its accent, and words nobody understands.
lv_write_block() {
  /usr/bin/python3 -I - $LV_VOICE/voice.json $LV_LOCAL_TTS_CONFIG "http://127.0.0.1:$LV_PORT/v1" $LV_PRESET_REFS $LV_LANGUAGES <<'PY'
import json, os, sys
vj, lt, url, refs, *langs = sys.argv[1:]
names = dict(x.split("|") for x in langs)
def write(path, d):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"; json.dump(d, open(tmp, "w"), ensure_ascii=False, indent=2); os.replace(tmp, path)
v = json.load(open(vj))
if v.get("server") != url: v["server"] = url; write(vj, v)
said = {c: {"lang_code": n} for c, n in names.items()}
if v["mode"] == "preset":
    for c in names:
        wav, txt = (os.path.join(refs, v["detail"], c + e) for e in (".wav", ".txt"))
        if c != v["lang"] and os.path.isfile(wav) and os.path.isfile(txt): said[c].update(ref_audio=wav, ref_text=open(txt, encoding="utf-8").read().strip())
try: cur = json.load(open(lt))
except Exception: cur = None
if cur is None or cur.get("made_by") == "local-voice":
    blk = {"made_by": "local-voice", "baseUrl": url, "model": v["model"], "languages": said,
           "extraBody": {"ref_audio": v["ref_audio"], "ref_text": v["ref_text"], "lang_code": names.get(v["lang"], "auto")}}
    if blk != cur: write(lt, blk); print(f"UPDATE {os.path.basename(lt)}: {url}")
PY
}
# the sentence a reference voice says (and the owner reads when cloning): known word for word, so the voice never drifts
lv_ref_text() {
  case $1 in
    fr) print -r -- "Bonjour. Je suis ton Daemon. À partir de maintenant, c'est avec cette voix que je te parle." ;;
    es) print -r -- "Hola. Soy tu Daemon. A partir de ahora, esta es la voz con la que te hablo." ;;
    de) print -r -- "Hallo. Ich bin dein Daemon. Ab jetzt spreche ich mit dieser Stimme zu dir." ;;
    it) print -r -- "Ciao. Sono il tuo Daemon. Da adesso in poi, questa è la voce con cui ti parlo." ;;
    pt) print -r -- "Olá. Eu sou o seu Daemon. A partir de agora, esta é a voz com que falo com você." ;;
    *)  print -r -- "Hello. I'm your Daemon. From now on, this is the voice I use to talk to you." ;;
  esac
}
# why the last download stopped, as " (…)": its last error line, without the signed part of an address; empty when it said none
lv_dl_why() {
  local w=$(tr '\r' '\n' < $LV_DL_LOG 2>/dev/null | grep -E '^[A-Za-z_.]*(Error|Exception)|[Rr]ate limited|HTTP Error' | tail -1 | sed -E "s/\\?[^ '\"]*//g" | cut -c1-240)
  [[ -z $w ]] || print -r -- " ($w)"
}
# lv_watch <pid> <file or folder> <MB> <what>: waits for a download started in the background and says how far it is,
# "downloading <what>: N%" (a new percentage, or a minute of the same one that still moves). Returns its exit code.
lv_watch() {
  local pid=$1 kb=0 seen=0 pct=0 told=-1 at=$SECONDS
  while kill -0 $pid 2>/dev/null; do
    kb=$(du -sk $2 2>/dev/null | cut -f1); kb=${kb:-0}
    pct=$(( kb * 100 / ($3 * 1024) )); (( pct > 99 )) && pct=99
    if (( kb > seen && (pct != told || SECONDS - at >= 60) )); then print "downloading $4: $pct%"; told=$pct; at=$SECONDS; seen=$kb; fi
    sleep ${ALTA_DOWNLOAD_POLL:-2}
  done
  wait $pid
}
