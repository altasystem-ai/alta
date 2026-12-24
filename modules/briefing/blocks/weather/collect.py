#!/usr/bin/env -S /usr/bin/python3 -I
"""weather block: sunrise line (sunrise.py, optional tool) and the current weather (wttr.in) for the place sunrise.py gives.
Read-only. Prints the block JSON on stdout; exit 2 when there is nothing at all."""
import argparse, datetime as dt, json, os, shutil, subprocess, sys, urllib.parse, urllib.request

a = argparse.ArgumentParser()
a.add_argument("--date", required=True); a.add_argument("--owner", default=""); a.add_argument("--params-json", default="{}")
o = a.parse_args()
items, missing = [], []

sr = shutil.which("sunrise.py")
if sr:
    try:
        r = subprocess.run([sr, o.date], capture_output=True, text=True, timeout=15, stdin=subprocess.DEVNULL)
        line = (r.stdout.strip().splitlines() or [""])[0]
        if r.returncode == 0 and line:
            items.append({"kind": "sunrise", "text": line})
        else:
            missing.append("sunrise: no output")
    except Exception as e:
        missing.append(f"sunrise: {e.__class__.__name__}")
else:
    missing.append("sunrise: sunrise.py not installed")


def lang():
    hk = os.environ.get("ALTA_HOOK") or "alta-hook"
    try:
        v = subprocess.run([hk, "param", "briefing", "language"], capture_output=True, text=True, timeout=10).stdout.strip()
    except Exception:
        v = ""
    return {"french": "fr", "english": "en", "spanish": "es", "german": "de", "thai": "th"}.get(v.lower(), "en")


if o.date != dt.date.today().isoformat():
    missing.append("weather: only fetched for today")
else:
    loc = name = ""
    try:
        r = subprocess.run([sr or "", "--place"], capture_output=True, text=True, timeout=40, stdin=subprocess.DEVNULL)
        loc, _, name = r.stdout.strip().partition("\t")
    except Exception:
        pass
    fmt = "%C+%t+(ressenti+%f),+humidité+%h,+pluie+%p"
    url = "https://wttr.in/" + urllib.parse.quote(loc) + "?format=" + urllib.parse.quote(fmt, safe="+%") + "&lang=" + lang()
    try:   # with no place known, no weather: wttr.in would answer for the network address
        if not loc:
            raise LookupError
        txt = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "curl/8"}), timeout=15).read().decode("utf-8", "replace").strip()
        if txt and "<html" not in txt.lower() and len(txt) < 200:
            items.append({"kind": "weather", "text": f"{name}: {txt}"})
        else:
            missing.append("weather: unexpected answer")
    except LookupError:
        missing.append("weather: no place known")
    except Exception as e:
        missing.append(f"weather: {e.__class__.__name__}")

print(json.dumps({"items": items, "missing": missing}, ensure_ascii=False))
sys.exit(0 if items else 2)
