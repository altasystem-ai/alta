#!/bin/zsh
# The sort of imported recordings (engine/scripts/collect/sort-data-collection.sh): two files of the same name on the
# same day are both kept, a second run adds nothing, and the sorted copies stay when the originals go. Temp HOME only.
set -u
S=${0:A:h:h}/scripts/collect/sort-data-collection.sh
T=$(mktemp -d "${TMPDIR:-/tmp}/alta-sort-test.XXXXXX"); trap 'rm -rf "$T"' EXIT
export HOME=$T/home
DC=$HOME/alta_system/data_collection; IN=$DC/_inbox/recordings; DAY=$DC/recordings/2026/2026-12-20
fails=0
t() { if [[ $2 == $3 ]]; then print "PASS $1"; else print "FAIL $1: got '$2', want '$3'"; fails=$((fails + 1)); fi }
mkdir -p $IN/Phone $IN/Watch $IN/Other
for d in Phone Watch; do print $d > "$IN/$d/2026-12-20 Note.m4a"; print $d > "$IN/$d/2026-12-20 raw"; done
print Phone > "$IN/Other/2026-12-20 Note.m4a"   # the same recording, brought twice
zsh $S; zsh $S
t "two recordings of one name: both kept, once each" "$(cat $DAY/*Note*.m4a | sort | tr '\n' ' ')" "Phone Watch "
t "their names" "$(ls $DAY | tr '\n' ',')" "2026-12-20 Note (2).m4a,2026-12-20 Note.m4a,2026-12-20 raw,2026-12-20 raw (2),"
rm -rf $IN/Phone $IN/Watch; zsh $S
t "the originals gone: the sorted copies stay" "$(ls $DAY | wc -l | tr -d ' ')" 4
(( fails == 0 ))
