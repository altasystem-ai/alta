"""Chooses today's batch, the sites that matter most first: at most PAGES sites the agent opens (a record may be shown there, or the
request is a form) and MAILS companies that take the request by email, for which nothing has to be opened. Adds what is due on
earlier requests: a reminder after 45 days, one last word after a refusal, a new look at a site 90 days after its answer.

The sites where the search of the web saw the person come first. A page that forbids programs is never given to the agent: its
company is written to, or the site is left to the owner."""
import os, sys
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import days, done, folder, host_of, items, one_line, order, put, read_json, site, stamp, step, tracker, write_json

PAGES, MAILS, ANSWER, AGAIN = 10, 10, 45, 90
KINDS = ("name", "age", "address", "past addresses", "phone", "email", "relatives", "employer", "photos", "court records", "property records")
HAND = {"phone": ("only a phone number is given", "seul un numéro de téléphone est donné"), "postal": ("only a postal address is given", "seule une adresse postale est donnée"),
        "phone_postal": ("only a phone number and a postal address are given", "seuls un numéro de téléphone et une adresse postale sont donnés"),
        "captcha_form": ("its form ends with a check that a person must pass", "son formulaire finit par une vérification à passer soi-même"),
        "captcha_no_form": ("its page has a check that a person must pass", "sa page a une vérification à passer soi-même")}
PUBLIC = ("a public service, to sign up to in person", "un service public, où s'inscrire soi-même")
RULES = ("its terms forbid programs", "ses conditions interdisent les programmes")


def seen(t, folder_):
    """Marks the sites where the search of the web saw the person: what the agent says, held to addresses of sites of the list."""
    given = read_json(os.path.join(folder_, "seen.json"))
    pages = given.get("pages") if isinstance(given, dict) else None
    n = 0
    for p in pages if isinstance(pages, list) else []:
        host = host_of(p.get("url")) if isinstance(p, dict) else ""
        for s in t["sites"].values():
            if host and site(host) == site(s["domain"]) and p.get("match") in ("listed", "possible"):
                n += 1
                s["priority"] = 1
                if s["status"] == "aside" and not s.get("owner"):
                    put(s, "todo")
                if p["match"] == "listed" and s["status"] in ("todo", "covered"):
                    s.update({"found": "listed", "listing": one_line(p["url"], 500), "shows": [k for k in KINDS if k in (p.get("shows") or [])]})
    if isinstance(pages, list):
        t["searched"] = stamp()
    return n


def due(s):
    """The email an earlier request calls for now, or None."""
    if not s.get("sent") or not s.get("mails") or s.get("route") != "email":
        return None
    if s["status"] == "sent" and not s.get("reminded") and (days(s["sent"]) or 0) > ANSWER:
        return "reminder"
    if s["status"] == "sent" and s.get("reminded") and (days(s["reminded"]) or 0) > ANSWER:
        put(s, "declined", ("no answer after a reminder", "sans réponse après une relance"))
    if s["status"] == "declined" and s.get("refused") and not s.get("insisted"):
        return "declined"
    return None


def main():
    i, to = step(), folder()
    given = read_json(os.path.join(i["reads"]["sites"], "sites.json"))
    out = i["writes"]["plan"]
    if given.get("hold"):
        write_json(os.path.join(out, "plan.json"), {"person": given["person"], "sites": {}, "mails": []})
        write_json(os.path.join(out, "items.json"), {"items": []})
        done("Nothing new is prepared", "Rien de nouveau n'est préparé")
    pages, mails = [], []
    with tracker(to) as t:
        for f in (i["reads"].get("seen") or {}).values():
            seen(t, f)
        for s in sorted(t["sites"].values(), key=order):
            kind = due(s)
            if kind:
                mails.append((s, kind))
            elif s["status"] == "email" and (days(s["sent"]) or 0) > 2:
                # The link never came, or was not used in time: the form once more, then an email.
                put(s, "todo", ("its confirmation email never came", "son email de confirmation n'est jamais arrivé"), broken=bool(s.get("resent")) or None, resent=True)
            elif s["status"] in ("confirmed", "none") and s["lookup"] and not s["byHand"] and (days(s.get("at")) or 0) > AGAIN:
                put(s, "todo", tries=0, resent=None, broken=None, found=None, shows=[], listing=None)
        for s in sorted((s for s in t["sites"].values() if s["status"] == "todo"), key=order):
            write = s["mails"] and not s.get("noMail")
            if s["public"]:
                put(s, "you", PUBLIC)
            elif s["byHand"] or s.get("broken") or (write and s["path"] == "email" and not s["lookup"] and not s.get("form")):
                # One email per address: a company is not written to twice for two of its names.
                same = next((x for x in t["sites"].values() if write and x is not s and x["mails"][:1] == s["mails"][:1]
                             and (x.get("route") == "email" and x.get("sent") or any(x is m for m, _ in mails))), None)
                if same:
                    put(s, "covered", (f"covered by {same['name']}", f"couvert par {same['name']}"), covered=same["name"])
                elif write:
                    mails.append((s, "broken" if s.get("broken") else "first"))
                else:
                    put(s, "you", s.get("why") if s.get("broken") else RULES if s["byHand"] else ("its email address does not work", "son adresse email ne fonctionne pas"))
            elif s["blocker"] in HAND and not s["lookup"]:
                put(s, "you", HAND[s["blocker"]])
            else:
                pages.append(s)
        pages, mails = pages[:PAGES], mails[:MAILS]
        for s in pages:
            put(s, "batch", s.get("why"))
        for s, kind in mails:
            if kind in ("first", "broken"):
                put(s, "batch", s.get("why"))
        listed, names = items(pages)
        plan = {k: {x: t["sites"][v].get(x) for x in ("id", "name", "category", "url", "domain", "search", "lookup", "mails", "listing", "form", "path")} for k, v in names.items()}
    write_json(os.path.join(out, "plan.json"), {"person": given["person"], "sites": plan, "mails": [{"id": s["id"], "kind": kind} for s, kind in mails]})
    write_json(os.path.join(out, "items.json"), {"items": listed})
    done(f"{len(pages)} site(s) to open, {len(mails)} company(ies) to write to", f"{len(pages)} site(s) à ouvrir, {len(mails)} entreprise(s) à qui écrire")


if __name__ == "__main__":
    main()
