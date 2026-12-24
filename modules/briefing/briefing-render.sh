#!/bin/zsh
# briefing-render.sh [--no-upload] <body.html> <title> [folder] : wrap body in the A5 reMarkable template (brief.css), render PDF with headless Chrome, upload to [folder] (default /Briefs). Prints the PDF path.
# --no-upload (dry run, off by default): render only, never call rmapi, works offline; prints the PDF path and a NOUPLOAD note on stderr.
# ALTA_RMAPI (tests only): rmapi binary to call, default ~/.local/bin/rmapi. ALTA_CHROME (tests only): the browser that renders.
# BRIEFING_PAGES (optional): the most pages the brief may have. Longer, it is made again in a smaller type; still longer, it is
# not sent: `TOOLONG <pages> <most> <pdf>` and exit 3. A box typed at the start of a to-do is taken away: the CSS draws it.
# BRIEFING_DELIVERY_TARGET (optional; unset or "remarkable" = the rmapi put below, unchanged): another module id hands
# the PDF to that module's deliver backend (<module>/chart.json package.module files.deliver, provides.deliver = 1; contract
# DELIVER.md of the workflow ipad) as `put <pdf> <folder> <title>`. Its failure, or no such backend, prints the reason on stderr
# (UPLOADFAIL no-backend, ...) and the usual "UPLOADFAIL <pdf>" with exit 2; the PDF stays next to body.html.
NOUP=0; [ "${1:-}" = "--no-upload" ] && { NOUP=1; shift; }
B="$1"; T="$2"; F="${3:-/Briefs}"; D=$(cd "$(dirname "$B")" && pwd); P="$D/$T.pdf"
CSS="${0:A:h}/brief.css"
make() {   # make [class]: full.html, then the PDF
python3 -I - "$B" "$CSS" "$D/full.html" "${1:-}" "${BRIEFING_LANG:-en}" <<'PY' || return 1
import re, sys
body, css, out, cls, lang = sys.argv[1:]
text = open(body, encoding="utf-8").read()
# In a list of things to do, the box is drawn by the CSS: one typed before the words would be a second one.
box = re.compile(r"(<li\b[^>]*>\s*)(?:[\u2610\u25a1\u25a2\u2751\u2752]|&#9744;|&#x2610;|\[ ?\])\s*", re.I)
text = re.sub(r"(<ul\b[^>]*\bclass=[\"']?[^\"'>]*\bck\b[^>]*>)(.*?)(</ul>)", lambda m: m[1] + box.sub(r"\1", m[2]) + m[3], text, flags=re.I | re.S)
text = re.sub(r"[\u2610\u25a1\u25a2\u2751\u2752]|&#9744;|&#x2610;", '<span class="bx"></span>', text, flags=re.I)
open(out, "w", encoding="utf-8").write(f'<!doctype html><html lang="{re.sub(r"[^A-Za-z-]", "", lang) or "en"}"><meta charset="utf-8"><style>\n{open(css, encoding="utf-8").read()}\n</style><body class="{cls}">\n{text}\n</body></html>\n')
PY
rm -f "$P"; "${ALTA_CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="$P" "file://$D/full.html" >/dev/null 2>&1
}
pages() { python3 -I -c 'import re,sys; print(len(re.findall(rb"/Type\s*/Page(?![A-Za-z])", open(sys.argv[1],"rb").read())))' "$P" 2>/dev/null || echo 0; }
make || exit 1
MOST="${BRIEFING_PAGES:-0}"
if [ "$MOST" -gt 0 ] && [ "$(pages)" -gt "$MOST" ]; then
  make compact || exit 1
  N=$(pages); [ "$N" -gt "$MOST" ] && { echo "TOOLONG $N $MOST $P"; exit 3; }
fi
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
