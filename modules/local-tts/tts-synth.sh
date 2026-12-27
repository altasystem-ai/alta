#!/usr/bin/env bash
# tts-synth.sh: turn a long text into one audio file with a local OpenAI-compatible TTS server
# (for example mlx-audio serving Qwen3-TTS with a reference voice). Nothing leaves the machine.
#
# Usage:
#   tts-synth.sh <in.txt> <out.ogg|out.opus|out.mp3|out.wav> [--silence 0.6] [--lang <code>]
#                [--ref-audio <wav>] [--ref-text "<text>"] [--model <id>] [--max-chars 350]
#   tts-synth.sh check        # read-only: server reachable + ffmpeg/jq present
#
# Input: plain text, paragraphs separated by blank lines. A line "[pause]" adds a
# longer silence (2x). Paragraphs longer than --max-chars are split on sentences.
#
# Voice settings, highest first: flags, environment (LOCAL_TTS_BASE_URL, LOCAL_TTS_MODEL, LOCAL_TTS_REF_AUDIO,
# LOCAL_TTS_REF_TEXT, LOCAL_TTS_LANG), then a JSON voice block in $LOCAL_TTS_CONFIG (default
# ${XDG_CONFIG_HOME:-~/.config}/local-tts/config.json): {"baseUrl", "model", "extraBody": {"ref_audio",
# "ref_text", "lang_code"}}. LOCAL_TTS_CONFIG_KEY (dot path, e.g. "tts.providers.openai") reads the block from
# inside a larger JSON file instead of its root. baseUrl defaults to http://127.0.0.1:8791/v1. No lang_code: the
# request carries none (the server's default). A block with "languages" ({"fr": {"lang_code":
# "french", "ref_audio"?, "ref_text"?}, ...}: what the server takes for each one) has each text said in the language it is
# written in, when that one is recognised, with the reference voice of that language when it has one.
set -euo pipefail

CONFIG="${LOCAL_TTS_CONFIG:-${XDG_CONFIG_HOME:-$HOME/.config}/local-tts/config.json}"
CONFIG_KEY="${LOCAL_TTS_CONFIG_KEY:-}"
[[ -z "$CONFIG_KEY" || "$CONFIG_KEY" =~ ^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$ ]] || { echo "ERROR bad LOCAL_TTS_CONFIG_KEY" >&2; exit 2; }
# cfg <dot path inside the voice block>: empty when the file, the block or the key is missing.
cfg() {
  [[ -r "$CONFIG" ]] || return 0
  jq -r --arg k "$CONFIG_KEY" --arg f "$1" \
    '(if $k == "" then . else getpath($k | split(".")) end) // {} | getpath($f | split(".")) // empty' "$CONFIG" 2>/dev/null || true
}
BASE="${LOCAL_TTS_BASE_URL:-$(cfg baseUrl)}"; BASE="${BASE:-http://127.0.0.1:8791/v1}"

if [[ "${1:-}" == "check" ]]; then
  command -v ffmpeg >/dev/null || { echo "FAIL ffmpeg missing"; exit 1; }
  command -v jq >/dev/null || { echo "FAIL jq missing"; exit 1; }
  curl -fsS -m 5 "$BASE/models" >/dev/null || { echo "FAIL tts server unreachable at $BASE"; exit 1; }
  echo "OK tts-synth ($BASE)"; exit 0
fi

[[ $# -ge 2 ]] || { sed -n '2,11p' "$0"; exit 2; }
IN="$1"; OUT="$2"; shift 2
[[ -s "$IN" ]] || { echo "ERROR input empty: $IN" >&2; exit 2; }

MODEL="${LOCAL_TTS_MODEL:-$(cfg model)}"
REF_AUDIO="${LOCAL_TTS_REF_AUDIO:-$(cfg extraBody.ref_audio)}"
REF_TEXT="${LOCAL_TTS_REF_TEXT:-$(cfg extraBody.ref_text)}"
LANG_CODE="${LOCAL_TTS_LANG:-}"   # asked for (or --lang): said as it is; else the language of the text, else the block's lang_code
SILENCE=0.6; MAX_CHARS=350

while [[ $# -gt 0 ]]; do
  case "$1" in
    --silence) SILENCE="$2"; shift 2;;
    --lang) LANG_CODE="$2"; shift 2;;
    --ref-audio) REF_AUDIO="$2"; shift 2;;
    --ref-text) REF_TEXT="$2"; shift 2;;
    --model) MODEL="$2"; shift 2;;
    --max-chars) MAX_CHARS="$2"; shift 2;;
    *) echo "ERROR unknown flag $1" >&2; exit 2;;
  esac
done
[[ -n "$MODEL" ]] || { echo "ERROR no model (config, LOCAL_TTS_MODEL or --model)" >&2; exit 2; }

WORK="$(mktemp -d "${TMPDIR:-/tmp}/tts-synth.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

if [[ -z "$LANG_CODE" ]]; then
  # Through a file: the bash of macOS (3.2) does not read a here-document inside "$( )" when it holds a quote.
  /usr/bin/python3 -I - "$IN" > "$WORK/spoken" <<'PY'
import re, sys, pathlib
text = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8").lower()
# A script says its language; the others are told by their commonest words. Too few of them, or two languages that come
# close: none, and the voice block's own language is used.
for code, chars in (("ja", "[\u3040-\u30ff]"), ("ko", "[\uac00-\ud7af]"), ("zh", "[\u4e00-\u9fff]"), ("ru", "[\u0400-\u04ff]")):
    if len(re.findall(chars, text)) * 5 > len(re.findall(r"\w", text)): print(code); sys.exit()
WORDS = {
    "en": "the and of to is that it you for with this are was what how your from not have be on as they who we but if would can there",
    "fr": "le la les des une est et que qui pour dans pas ce cette sur avec du au vous tu ton ta je il elle nous mais ou un en son sa ses comment sont plus ne c d l qu j n s bonjour merci oui voix",
    "es": "el los las una es y que para con por no se lo del al su tu yo pero como más está son un en qué cómo si muy hay",
    "de": "der die das und ist nicht ein eine zu den von mit für auf dem es sich ich du wir sie aber wie auch dein kann wenn hat sind",
    "it": "il gli una è e che per con non di del della sono un tu tuo come ma più questo si lo ha anche se nel perché ci",
    "pt": "o os as uma é e que para com não do da em um seu sua você mais como mas por se na no são isso está ao também",
}
words = re.findall(r"[^\W\d_]+", text)
score = sorted(((sum(w in set(v.split()) for w in words), k) for k, v in WORDS.items()), reverse=True)
if score[0][0] >= 2 and score[0][0] * 4 >= score[1][0] * 5: print(score[0][1])
PY
  spoken="$(cat "$WORK/spoken")"
  if [[ -n "$spoken" ]]; then
    LANG_CODE="$(cfg "languages.$spoken.lang_code")"; ref="$(cfg "languages.$spoken.ref_audio")"
    # A reference voice given by a flag or the environment stays.
    if [[ -n "$ref" && "$REF_AUDIO" == "$(cfg extraBody.ref_audio)" ]]; then REF_AUDIO="$ref"; REF_TEXT="$(cfg "languages.$spoken.ref_text")"; fi
  fi
  LANG_CODE="${LANG_CODE:-$(cfg extraBody.lang_code)}"
fi

# Split into chunks: one file per chunk, "PAUSE" marker files for [pause].
/usr/bin/python3 -I - "$IN" "$WORK" "$MAX_CHARS" <<'PY'
import re, sys, pathlib
src, work, maxc = sys.argv[1], pathlib.Path(sys.argv[2]), int(sys.argv[3])
text = pathlib.Path(src).read_text(encoding="utf-8")
paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n", text)]
chunks = []
for p in paras:
    if not p:
        continue
    if p.lower() == "[pause]":
        chunks.append(("pause", "")); continue
    if len(p) <= maxc:
        chunks.append(("text", p)); continue
    sents = re.split(r"(?<=[.!?…])\s+", p)
    cur = ""
    for s in sents:
        if cur and len(cur) + 1 + len(s) > maxc:
            chunks.append(("text-cont", cur)); cur = s
        else:
            cur = f"{cur} {s}".strip()
    if cur:
        chunks.append(("text", cur))
for i, (kind, t) in enumerate(chunks):
    (work / f"{i:04d}.{kind}").write_text(t, encoding="utf-8")
PY

ffmpeg_q() { ffmpeg -hide_banner -loglevel error -y "$@"; }
ffmpeg_q -f lavfi -i anullsrc=r=24000:cl=mono -t "$SILENCE" "$WORK/sil.wav"
ffmpeg_q -f lavfi -i anullsrc=r=24000:cl=mono -t 0.25 "$WORK/sil_short.wav"
ffmpeg_q -f lavfi -i anullsrc=r=24000:cl=mono -t "$(echo "$SILENCE*2" | bc)" "$WORK/sil_long.wav"

LIST="$WORK/list.txt"; : > "$LIST"
n=0
for f in "$WORK"/[0-9]*.*; do
  kind="${f##*.}"
  if [[ "$kind" == "pause" ]]; then echo "file '$WORK/sil_long.wav'" >> "$LIST"; continue; fi
  # A model sometimes misses the end of a text and goes on, for minutes. Speech is about one step (12.5 a second) per
  # character: a sound as long as this cap is one that ran on, and is made again.
  chars=$(wc -m < "$f" | tr -d ' '); cap=$(( chars * 3 / 2 + 60 ))
  body="$(jq -n --argjson n "$cap" --arg m "$MODEL" --arg t "$(cat "$f")" --arg ra "$REF_AUDIO" --arg rt "$REF_TEXT" --arg l "$LANG_CODE" \
    '{model:$m, input:$t, voice:"default", response_format:"wav", max_tokens:$n}
     + (if $l != "" then {lang_code:$l} else {} end)
     + (if $ra != "" then {ref_audio:$ra, ref_text:$rt} else {} end)')"
  raw="$WORK/raw_$n.wav"; ok=0
  for attempt in 1 2 3; do
    if curl -fsS -m 300 -H 'Content-Type: application/json' -d "$body" "$BASE/audio/speech" -o "$raw" && [[ -s "$raw" ]]; then
      len="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$raw")"
      if awk -v l="$len" -v n="$cap" 'BEGIN { exit !(l < n / 12.5 - 0.2) }'; then ok=1; break; fi
      echo "chunk $n ran on past its text (attempt $attempt)" >&2; continue
    fi
    sleep 3
  done
  [[ $ok == 1 ]] || { echo "ERROR synthesis failed on chunk $n" >&2; exit 1; }
  ffmpeg_q -i "$raw" -ar 24000 -ac 1 "$WORK/seg_$n.wav"
  echo "file '$WORK/seg_$n.wav'" >> "$LIST"
  if [[ "$kind" == "text-cont" ]]; then echo "file '$WORK/sil_short.wav'" >> "$LIST"; else echo "file '$WORK/sil.wav'" >> "$LIST"; fi
  n=$((n+1))
done

mkdir -p "$(dirname "$OUT")"
case "$OUT" in
  *.ogg|*.opus) ffmpeg_q -f concat -safe 0 -i "$LIST" -c:a libopus -b:a 32k -ac 1 "$OUT";;
  *.mp3) ffmpeg_q -f concat -safe 0 -i "$LIST" -c:a libmp3lame -b:a 64k -ac 1 "$OUT";;
  *) ffmpeg_q -f concat -safe 0 -i "$LIST" "$OUT";;
esac
dur="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")"
echo "$OUT duration=${dur%.*}s chunks=$n"
