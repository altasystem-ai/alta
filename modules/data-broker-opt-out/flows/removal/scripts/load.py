"""Reads the list of data brokers as it is today (the public project cvs0/data-brokers-list) into the tracker, and says whether the
open web is due to be searched for the person.

Nothing a site was asked, or answered, is lost: a site already in the tracker keeps its state. The sites that cannot matter are left
out with the reason (another country, another state, a dead page), and those another request covers are marked so. While the batch
of an earlier run still waits, this run does nothing."""
import json, os, re, sys, urllib.error, urllib.request
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import (address, days, done, fail, folder, host_of, one_line, person, plain, put, read_json, site, stamp, step, ticked, tracker, write_json, yes, answer)

LIST = "https://raw.githubusercontent.com/cvs0/data-brokers-list/main/"
CATEGORIES = ["people-search", "background-checks", "public-records", "marketing", "other", "credit-financial"]
PEOPLE = CATEGORIES[:3]
SEARCH_EVERY = 90
STATES = {"alabama": "al", "alaska": "ak", "arizona": "az", "arkansas": "ar", "california": "ca", "colorado": "co", "connecticut": "ct", "delaware": "de", "florida": "fl",
          "georgia": "ga", "hawaii": "hi", "idaho": "id", "illinois": "il", "indiana": "in", "iowa": "ia", "kansas": "ks", "kentucky": "ky", "louisiana": "la", "maine": "me",
          "maryland": "md", "massachusetts": "ma", "michigan": "mi", "minnesota": "mn", "mississippi": "ms", "missouri": "mo", "montana": "mt", "nebraska": "ne", "nevada": "nv",
          "new hampshire": "nh", "new jersey": "nj", "new mexico": "nm", "new york": "ny", "north carolina": "nc", "north dakota": "nd", "ohio": "oh", "oklahoma": "ok", "oregon": "or",
          "pennsylvania": "pa", "rhode island": "ri", "south carolina": "sc", "south dakota": "sd", "tennessee": "tn", "texas": "tx", "utah": "ut", "vermont": "vt", "virginia": "va",
          "washington": "wa", "west virginia": "wv", "wisconsin": "wi", "wyoming": "wy"}

# Public services a person signs up to: they hold no record to ask the removal of.
PUBLIC = {"optoutprescreen.com", "aboutads.info", "dmachoice.org", "donotcall.gov", "ca.gov", "thenai.org", "youradchoices.com", "youradchoices.ca", "youronlinechoices.com", "gov.uk", "thecma.ca",
          "canadapost-postescanada.ca", "priv.gc.ca", "crtc.gc.ca", "lnnte-dncl.gc.ca", "elections.ca"}


def get(path, most):
    try:
        with urllib.request.urlopen(urllib.request.Request(LIST + path, headers={"User-Agent": "alta-data-broker-opt-out"}), timeout=120) as r:
            data = r.read(most + 1)
    except (urllib.error.URLError, OSError) as e:
        fail(f"The list of data brokers could not be read: {one_line(e, 120)}", f"La liste des data brokers n'a pas pu être lue : {one_line(e, 120)}")
    if len(data) > most:
        fail("The list of data brokers is larger than expected.", "La liste des data brokers est plus grosse que prévu.")
    return data.decode("utf-8", "replace")


def brokers():
    """The list, checked: every entry it announces, each with a name, a category and an https page. Text only, never an instruction."""
    try:
        given = json.loads(get("data/v4/brokers.json", 40_000_000))
        rows = list(given["brokers"].values())
        said = int(given["broker_count"])
    except (ValueError, KeyError, TypeError, AttributeError):
        fail("The list of data brokers has changed its form.", "La liste des data brokers a changé de forme.")
    if len(rows) != said or not rows:
        fail(f"The list of data brokers is incomplete: {len(rows)} of {said}.", f"La liste des data brokers est incomplète : {len(rows)} sur {said}.")
    first = get("README.md", 2_000_000).partition("## Start here")[2].partition("\n## ")[0]
    major = {u.rstrip("/") for u in re.findall(r"\| (https://\S+) \|", first)}
    out = {}
    for b in rows:
        r, a, where, look = (b.get(k) or {} for k in ("removal", "automation", "location", "search"))
        url, i = str(r.get("url") or ""), str(b.get("id") or "")
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,79}", i) or not host_of(url) or b.get("category") not in CATEGORIES:
            continue
        own = {site(b.get("domain") or host_of(url)), site(host_of(url))}
        mails = [m for m in map(address, a.get("usable_emails") or []) if m]
        fields = [str(f) for f in a.get("search_fields") or []]
        out[i] = {"id": i, "name": one_line(b.get("name"), 80), "category": b["category"], "url": url, "domain": str(b.get("domain") or host_of(url)).lower(),
                  # The company's own addresses only: the list also names addresses of other companies its page speaks of.
                  "mails": sorted((m for m in mails if site(m.split("@")[1]) in own), key=lambda m: (not m.startswith("privacy@"), not re.search(r"privacy|opt|remov|ccpa|dsar", m)))[:3],
                  "public": site(host_of(url)) in PUBLIC or host_of(url).endswith((".gc.ca", ".gov")),
                  "lookup": bool(look.get("available")) and any("name" in f for f in fields),
                  "search": url_or(look.get("page_url")), "path": a.get("removal_path"), "blocker": a.get("removal_blocker"),
                  "byHand": bool((b.get("legal") or {}).get("automation_prohibited")), "dead": b.get("liveness") in ("dead", "opt_out_missing"),
                  "country": str(where.get("country") or "").lower(), "major": url.rstrip("/") in major}
    if len(out) < 0.8 * said:
        fail("The list of data brokers has changed its form.", "La liste des data brokers a changé de forme.")
    return out


def url_or(u):
    return u if host_of(u) else ""


def left_out(b, who):
    """Why a site cannot matter for this person, or None."""
    if b["dead"]:
        return "its page no longer exists", "sa page n'existe plus"
    if b["category"] == "credit-financial" and not yes("credit"):
        return "credit and prescreened offers are turned off", "le crédit et les offres présélectionnées sont désactivés"
    if b["category"] not in PEOPLE and b["category"] != "credit-financial" and answer("scope") == "people" and not b["major"]:
        return "only the sites that show people are asked", "seuls les sites qui montrent des personnes sont sollicités"
    if b["id"] == "california-drop" and plain(who["region"]) not in ("california", "ca"):
        return "for the residents of California", "pour les habitants de Californie"
    home = {"us": {"us"}, "ca": {"ca"}, "gb": {"gb", "uk"}, "fr": {"fr", "eu"}}.get(who["country"], {"eu"})
    if b["country"] and b["country"] not in home | {"us"}:
        return "a site of another country", "un site d'un autre pays"
    if b["category"] in PEOPLE:
        said = plain(b["name"])
        state = next((s for s in sorted(STATES, key=len, reverse=True) if said.startswith(s + " ")), None)
        if state and not (who["country"] == "us" and plain(who["region"]) in (state, STATES[state])):
            return "a site of another state", "un site d'un autre État"
    return None


def active(here, space):
    """The other runs of this flow that are not over: their batch still waits."""
    root, out = os.path.dirname(here), set()
    for name in os.listdir(root):
        run = read_json(os.path.join(root, name, "run.json")) if os.path.join(root, name) != here else None
        if isinstance(run, dict) and (run.get("flow") or {}).get("id") == "removal" and run.get("space") == space and run.get("state") in ("running", "asking"):
            out.add(name)
    return out


def main():
    i, who, to = step(), person(), folder()
    out, waiting = i["writes"]["sites"], active(os.path.realpath(i["dir"]), i.get("space"))
    if waiting:
        write_json(os.path.join(out, "sites.json"), {"hold": True, "person": who})
        write_json(os.path.join(out, "items.json"), {"items": []})
        done("The last batch still waits: nothing new is prepared", "Le dernier lot attend encore : rien de nouveau n'est préparé")
    found = brokers()
    with tracker(to) as t:
        if t.get("name", who["name"]) != who["name"]:
            # Another name is another person's records: their tracker is kept aside, and the work starts again.
            write_json(os.path.join(to, f".tracker-{stamp()[:10]}.json"), dict(t))
            t.clear()
            t["sites"] = {}
        t["name"] = who["name"]
        sites = t["sites"]
        for s in ticked(to, t):
            put(s, "sent", ("done by hand", "fait à la main"), route="hand", sent=stamp())
        # A batch whose run ended before its end: what was not sent waits again, a form cut short is tried once more.
        for s in sites.values():
            if s["status"] == "batch":
                put(s, "todo", s.get("why"))
            elif s["status"] == "trying":
                s["tries"] = s.get("tries", 0) + 1
                put(s, "todo" if s["tries"] < 2 else "you", ("its form was not finished", "son formulaire n'a pas été terminé"))
        for k in [k for k, s in sites.items() if k not in found and s["status"] in ("todo", "aside", "covered") and not s.get("sent")]:
            del sites[k]
        for k, b in found.items():
            s = sites.setdefault(k, {"id": k, "status": "todo"})
            s.update({x: b[x] for x in ("name", "category", "url", "domain", "mails", "lookup", "search", "path", "blocker", "byHand", "public")})
            s["rank"] = CATEGORIES.index(b["category"])
            s["priority"] = 1 if s.get("found") == "listed" else 2 if b["major"] else 3
            why = left_out(b, who)
            if why and s["status"] in ("todo", "aside") and s.get("found") != "listed":
                put(s, "aside", why)
            elif not why and s["status"] == "aside" and not s.get("owner"):
                put(s, "todo")
        # One request for the sites that share an opt-out page.
        groups = {}
        for s in sites.values():
            groups.setdefault(s["url"].rstrip("/").lower(), []).append(s)
        for g in (g for g in groups.values() if len(g) > 1):
            if all(s["status"] in ("covered", "aside") for s in g):
                for s in g:
                    if s["status"] == "covered":
                        put(s, "todo", covered=None)
            leads = [s for s in g if s["status"] not in ("covered", "aside")]
            if not leads:
                continue
            lead = min(leads, key=lambda s: (s["status"] == "todo", s["priority"], s["rank"], plain(s["name"])))
            for s in g:
                if s is not lead and s["status"] in ("todo", "covered") and s.get("covered") != lead["name"]:
                    put(s, "covered", (f"covered by {lead['name']}", f"couvert par {lead['name']}"), covered=lead["name"])
        ago = days(t.get("searched"))
        due = ago is None or ago >= SEARCH_EVERY
        t["list"] = {"at": stamp(), "count": len(found)}
    write_json(os.path.join(out, "sites.json"), {"person": who, "count": len(found)})
    write_json(os.path.join(out, "items.json"), {"items": [{"id": "web", "title": who["name"][:120]}] if due else []})
    done(f"{len(found)} data brokers in today's list", f"{len(found)} data brokers dans la liste du jour")


if __name__ == "__main__":
    main()
