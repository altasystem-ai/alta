#!/bin/zsh
# Sorts files Syncthing drops in data_collection/_inbox/<kind> into
# data_collection/<kind>/YYYY/YYYY-MM-DD/ using hard links (no extra disk space,
# sorted copies survive if the phone deletes the originals).
setopt null_glob
BASE="$HOME/alta_system/data_collection"
for kind in meta recordings; do
  in="$BASE/_inbox/$kind"; out="$BASE/$kind"
  [ -d "$in" ] || continue
  find "$in" -type f ! -path '*/.stfolder*' ! -path '*/.stversions/*' ! -name '.syncthing.*' ! -name '*.tmp' ! -name '.DS_Store' ! -name '.stignore' -print0 |
  while IFS= read -r -d '' f; do
    name="${f:t}"; d=""
    # 1) date in filename: 20251121 / 2025-11-21 / 2025_11_21
    if [[ "$name" =~ '(20[0-9]{2})[-_]?(0[1-9]|1[0-2])[-_]?(0[1-9]|[12][0-9]|3[01])' ]]; then
      d="${match[1]}-${match[2]}-${match[3]}"
    fi
    # 2) media creation date from metadata
    if [ -z "$d" ]; then
      c=$(mdls -raw -name kMDItemContentCreationDate "$f" 2>/dev/null)
      [[ "$c" == 20* ]] && d=$(date -j -u -f '%Y-%m-%d %H:%M:%S %z' "$c" '+%Y-%m-%d' 2>/dev/null)
    fi
    # 3) file modification time
    [ -z "$d" ] && d=$(stat -f '%Sm' -t '%Y-%m-%d' "$f")
    dest="$out/${d:0:4}/$d"; mkdir -p "$dest"
    # another file of that name on that day (a second device, another folder): "name (2).ext", never left out
    t="$dest/$name"; n=1; ext="${name:e}"
    while [ -e "$t" ] && ! [ "$t" -ef "$f" ] && ! cmp -s "$t" "$f"; do
      n=$((n + 1)); t="$dest/${name:r} ($n)${ext:+.$ext}"
    done
    [ -e "$t" ] || ln "$f" "$t" 2>/dev/null || cp -p "$f" "$t"
  done
done
