#!/bin/zsh
# briefing-render.sh [--no-upload] <body.html> <title> [folder] : wrap body in the A5 reMarkable template (brief.css), render PDF with headless Chrome, upload to [folder] (default /Alta). Prints the PDF path.
# --no-upload (dry run, off by default): render only, never call rmapi, works offline; prints the PDF path and a NOUPLOAD note on stderr.
# ALTA_RMAPI (tests only): rmapi binary to call, default ~/.local/bin/rmapi. ALTA_CHROME (tests only): the browser that renders.
# BRIEFING_DELIVERY_TARGET (optional; unset or "remarkable" = the rmapi put below, unchanged): another module id hands
# the PDF to that module's deliver backend (<module>/chart.json package.module files.deliver, provides.deliver = 1; contract
# DELIVER.md of the workflow ipad) as `put <pdf> <folder> <title>`. Its failure, or no such backend, prints the reason on stderr
# (UPLOADFAIL no-backend, ...) and the usual "UPLOADFAIL <pdf>" with exit 2; the PDF stays next to body.html.
NOUP=0; [ "${1:-}" = "--no-upload" ] && { NOUP=1; shift; }
B="$1"; T="$2"; F="${3:-/Briefs}"; D=$(cd "$(dirname "$B")" && pwd); P="$D/$T.pdf"
cat > "$D/full.html" <<HTML
<!doctype html><html lang="fr"><meta charset="utf-8"><style>
$(cat "${0:A:h}/brief.css")
</style><body>
$(cat "$B")
</body></html>
HTML
rm -f "$P"; "${ALTA_CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="$P" "file://$D/full.html" >/dev/null 2>&1 || exit 1
[ $NOUP = 1 ] && { echo "NOUPLOAD would put to $F" >&2; echo "$P"; exit 0; }
DT="${BRIEFING_DELIVERY_TARGET:-remarkable}"
if [ "$DT" != remarkable ]; then
  # backend module: a sibling module (<modules dir>/<id>, e.g. ipad or remarkable-tools)
  TD="${0:A:h:h}/$DT"; DS=""
  if [[ "$DT" =~ '^[a-z0-9][a-z0-9-]{0,40}$' ]] && [ -f "$TD/chart.json" ]; then
    DS=$(/usr/bin/python3 -I -c 'import json,re,sys
m=((json.load(open(sys.argv[1])).get("package") or {}).get("module") or {})
d=(m.get("files") or {}).get("deliver")
print(d if (m.get("provides") or {}).get("deliver") == 1 and isinstance(d,str) and re.fullmatch(r"[A-Za-z0-9._-]+",d) else "")' "$TD/chart.json" 2>/dev/null)
  fi
  [ -n "$DS" ] && [ -x "$TD/$DS" ] || { echo "UPLOADFAIL no-backend ($DT)" >&2; echo "UPLOADFAIL $P"; exit 2; }
  R=$("$TD/$DS" put "$P" "$F" "$T" | tail -1)
  case "$R" in ""|UPLOADFAIL*) echo "${R:-UPLOADFAIL no-output} ($DT)" >&2; echo "UPLOADFAIL $P"; exit 2 ;; esac
  echo "DELIVERED $R" >&2; echo "$P"; exit 0
fi
# the folder chosen may be new: each level is made (one already there is refused, which changes nothing)
RM="${ALTA_RMAPI:-$HOME/.local/bin/rmapi}"; L=""
for x in ${(s:/:)F}; do L="$L/$x"; "$RM" mkdir "$L" >/dev/null 2>&1 </dev/null; done
"$RM" put "$P" "$F" >/dev/null 2>&1 || { echo "UPLOADFAIL $P"; exit 2; }
echo "$P"
