#!/bin/zsh
# test-engine-link-dangling.sh: alta-engine-link re-points a dangling link (an older layout's folder, gone) at this
# Engine, keeps a live foreign link and a plain file untouched, and creates the missing ones. Writes only in a mktemp dir.
set -u
E=${0:A:h:h}
T=$(mktemp -d "${TMPDIR:-/tmp}/engine-link.XXXXXX"); trap 'rm -rf "$T"' EXIT
pass=0 failn=0
ok() { print "ok   $1"; pass=$((pass+1)); }
ko() { print "FAIL $1"; failn=$((failn+1)); }
B=$T/bin; mkdir -p $B $T/other
rels=(${(f)"$(/usr/bin/python3 -I -c 'import sys; sys.path.insert(0, sys.argv[1] + "/lib"); import alta_owner; print("\n".join(alta_owner.linked_files(sys.argv[1])))' "$E")"})
(( ${#rels} >= 3 )) || { ko "linked_files lists at least 3 commands (${#rels})"; exit 1; }
d=${rels[1]:t} f=${rels[2]:t} p=${rels[3]:t}
ln -s "$T/gone/alta-system/os/$d" "$B/$d"            # dangling
print '#!/bin/sh' > $T/other/$f; ln -s $T/other/$f "$B/$f"   # live, another checkout
print 'mine' > "$B/$p"                                 # a plain file
out=$(zsh $E/scripts/install/alta-engine-link --bin-dir $B 2>&1)
[[ -L $B/$d && ! -e $B/$d ]] && ok "dry run changes nothing" || ko "dry run changed $d"
[[ $out == *"would relink dangling $d"* ]] && ok "dry run names the dangling link" || ko "dry run: $out"
out=$(zsh $E/scripts/install/alta-engine-link --apply --bin-dir $B 2>&1)
[[ "${${:-$B/$d}:A}" == "${${:-$E/${rels[1]}}:A}" ]] && ok "dangling link re-pointed at the Engine" || ko "dangling not relinked: $(readlink $B/$d)"
[[ $out == *"RELINK $d (was $T/gone/alta-system/os/$d)"* ]] && ok "RELINK says what it was" || ko "RELINK line: $out"
[[ $(readlink $B/$f) == $T/other/$f ]] && ok "live foreign link kept" || ko "foreign link replaced"
[[ ! -L $B/$p && $(cat $B/$p) == mine ]] && ok "plain file kept" || ko "plain file replaced"
n=0; for r in $rels; do [[ -e $B/${r:t} ]] && (( n++ )); done
(( n == ${#rels} )) && ok "every command reachable (${#rels})" || ko "$n of ${#rels} reachable"
print "== $pass passed, $failn failed"
(( failn == 0 ))
