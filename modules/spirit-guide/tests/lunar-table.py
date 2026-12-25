#!/usr/bin/env python3
"""lunar-table.py <engine lib folder> [--check]: the dates of the skill lunar-cycles (phases.md, in the plugin inner-practices).

The phases of the moon and the solstices and equinoxes come from the engine's own astronomy (engine/lib/alta_rhythm.py:
J. Meeus, Astronomical Algorithms, chapters 27 and 49), so the guide and the rhythms say the same dates. Without
--check, prints the file; with it, exits 1 when the file of the skill differs from what the engine computes now."""
import calendar, os, sys, time

lib = sys.argv[1]
sys.path.insert(0, lib)
import alta_rhythm as R  # noqa: E402

FIRST, LAST = 2026, 2031
start, end = calendar.timegm((FIRST, 12, 1, 0, 0, 0)), calendar.timegm((LAST + 1, 1, 1, 0, 0, 0))
fmt = lambda t: time.strftime("%Y-%m-%d %H:%M", time.gmtime(t))

out = ["# The moon and the seasons, " + str(FIRST) + " to " + str(LAST), "",
       "Times in UTC, to the minute (J. Meeus, Astronomical Algorithms). Convert to the owner's time zone before saying a",
       "day: a phase late in the evening UTC may fall on the next day in Asia, early in the morning UTC on the day before",
       "in the Americas.", "", "## Phases of the moon", "",
       "| New moon | First quarter | Full moon | Last quarter |", "|---|---|---|---|"]
rows, row = [], None
for e in R.moon_events(start, end):
    if e["kind"] == "new":
        row = {}
        rows.append(row)
    if row is not None:
        row[e["kind"]] = fmt(e["at"])
for r in rows:
    out.append("| " + " | ".join(r.get(k, "") for k in ("new", "first-quarter", "full", "last-quarter")) + " |")
out += ["", "## Solstices and equinoxes (northern hemisphere names)", "", "| Event | UTC |", "|---|---|"]
NAMES = {"march": "March equinox", "june": "June solstice", "september": "September equinox", "december": "December solstice"}
for e in R.solar_events(start, end):
    out.append(f"| {NAMES[e['kind']]} | {fmt(e['at'])} |")
text = "\n".join(out) + "\n"

path = os.path.join(os.path.dirname(os.path.realpath(__file__)), "..", "plugins", "inner-practices", "skills", "lunar-cycles", "phases.md")
if "--check" in sys.argv:
    same = os.path.exists(path) and open(path, encoding="utf-8").read() == text
    print("OK lunar table" if same else "FAIL lunar table: run tests/lunar-table.py <engine>/lib > plugins/inner-practices/skills/lunar-cycles/phases.md")
    sys.exit(0 if same else 1)
sys.stdout.write(text)
