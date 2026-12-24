#!/bin/zsh
# tests/sunrise-selftest.sh: sunrise.py (the sunrise line of the briefs) in a temp HOME with a fake openclaw and a fake alta-hook
# (no network, never touches ~/.local or the real location cache).
set -uo pipefail
ROOT=${0:A:h:h}
T=$(mktemp -d /tmp/sunrise-selftest.XXXXXX); T=${T:A}
trap 'rm -rf $T' EXIT
pass=0; failn=0
t() { local name=$1; shift; if "$@" >$T/out 2>&1; then pass=$((pass+1)); print "ok   $name"; else failn=$((failn+1)); print "FAIL $name"; sed 's/^/     /' $T/out; fi }
not() { ! "$@"; }
H=$T/home; mkdir -p $H/.local/share/bedtime-briefing
FAKE=$T/fakebin; mkdir -p $FAKE
LOC=$H/.local/share/bedtime-briefing/location.json
# fake alta-hook: prints $T/node for "param briefing sunrise-node" and records ALTA_TOOL_DIRS
print -r -- "#!/bin/sh
[ \"\$1 \$2 \$3\" = 'param briefing sunrise-node' ] || exit 64
echo \"\$ALTA_TOOL_DIRS\" > $T/tooldirs; cat $T/node 2>/dev/null; exit 0" > $FAKE/alta-hook
# fake openclaw: answers with $T/fix for the node in $T/node, records the args
print -r -- "#!/bin/sh
echo \"\$*\" > $T/oc-args; [ -f $T/fix ] && cat $T/fix || exit 1" > $FAKE/openclaw
chmod +x $FAKE/*
ENVS=(HOME=$H PATH=$FAKE:/usr/bin:/bin)
sr() { env $ENVS TZ=UTC /usr/bin/python3 -I $ROOT/sunrise.py "$@"; }

print '{"name": "London", "lat": 51.5074, "lon": -0.1278, "tz": "Europe/London"}' > $LOC
# London, 2026-06-21: NOAA sunrise 04:43 / sunset 21:21 BST (Europe/London)
t "cached place, no node: known London midsummer times in the place's tz" eval 'out=$(sr 2026-06-21) && [[ $out == "SUNRISE 2026-06-21 04:4"[2-4]" sunset 21:2"[0-2]" place=London source=config" ]]'
t "no node: openclaw is never called" eval '[[ ! -e $T/oc-args ]]'
print -n 'node-abc123' > $T/node
print '{"location": {"latitude": 13.756, "longitude": 100.502}}' > $T/fix
t "node from alta-hook: phone fix used, source=phone" eval 'out=$(sr 2026-06-21) && [[ $out == *"place=current position source=phone"* ]]'
t "alta-hook got this clone's parent in ALTA_TOOL_DIRS; openclaw got --node" eval '[[ $(<$T/tooldirs) == ${ROOT:h} && $(<$T/oc-args) == "nodes location get --node node-abc123 --json" ]]'
t "the phone fix rewrote the cache and kept tz" eval '/usr/bin/python3 -I -c "import json,sys; d=json.load(open(sys.argv[1])); assert d[\"lat\"]==13.756 and d[\"tz\"]==\"Europe/London\" and d[\"name\"]==\"last phone fix\"" $LOC'
t "SUNRISE_NODE wins over alta-hook" eval 'rm -f $T/tooldirs; env $ENVS SUNRISE_NODE=other-node /usr/bin/python3 -I $ROOT/sunrise.py 2026-06-21 >/dev/null && [[ ! -e $T/tooldirs && $(<$T/oc-args) == *"--node other-node"* ]]'
t "a malformed node value is ignored (no openclaw call)" eval 'rm -f $T/oc-args; env $ENVS "SUNRISE_NODE=bad node;rm" /usr/bin/python3 -I $ROOT/sunrise.py 2026-06-21 >/dev/null && [[ ! -e $T/oc-args ]]'
rm $T/fix
t "phone fails: falls back to the cache" eval 'out=$(sr 2026-06-21) && [[ $out == *"source=config"* ]]'
print '{"name": "Svalbard", "lat": 78.22, "lon": 15.65, "tz": "Arctic/Longyearbyen"}' > $LOC
t "polar day: SUNRISE_UNKNOWN, exit 0" eval 'out=$(sr 2026-06-21) && [[ $out == "SUNRISE_UNKNOWN polar day/night" ]]'
rm $LOC $T/node
print -r -- $'# table\nTH\t+1345+10031\tAsia/Bangkok\nUS\t+404251-0740023\tAmerica/New_York\tEastern' > $T/zone.tab
ENVS+=(SUNRISE_ZONES=$T/zone.tab)
print -r -- "#!/bin/sh
[ \"\$3\" = timezone ] && cat $T/tz; exit 0" > $FAKE/alta-hook
print Asia/Bangkok > $T/tz
t "no place known: the city of the time zone" eval 'out=$(sr 2026-12-24) && [[ $out == "SUNRISE 2026-12-24 06:3"*" place=Bangkok source=timezone" ]]'
t "--place: where the weather is asked for" eval '[[ $(sr --place) == $'"'"'13.75,100.517\tBangkok'"'"' ]]'
print America/New_York > $T/tz
t "--place: west and seconds, the name in words" eval '[[ $(sr --place) == $'"'"'40.714,-74.006\tNew York'"'"' ]]'
print UTC > $T/tz
t "a time zone that is no city: no place" eval 'out=$(sr --place); [[ $? == 1 && -z $out ]]'
t "no place at all: SUNRISE_UNKNOWN no location, exit 0" eval 'out=$(sr 2026-06-21) && [[ $out == "SUNRISE_UNKNOWN no location"* ]]'
print '{"name": "NoTz", "lat": 0.0, "lon": 0.0}' > $LOC
t "no tz in the place: local time (TZ=UTC here), equator ~06:0x" eval 'out=$(sr 2026-03-20) && [[ $out == "SUNRISE 2026-03-20 06:0"* ]]'
t "default date: today or tomorrow" eval 'out=$(sr) && d=$(TZ=UTC date +%F) && d2=$(TZ=UTC /usr/bin/python3 -I -c "import datetime as d; print(d.date.today() + d.timedelta(days=1))") && [[ $out == "SUNRISE $d "* || $out == "SUNRISE $d2 "* ]]'
print "selftest: $pass passed, $failn failed"
(( failn == 0 ))
