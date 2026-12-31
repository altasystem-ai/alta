"""Puts the batch together: what the agent found on each page, checked, and the companies to write to. A record that may be someone
else's, a page that asks for more than the name, the email address, the city and the state, or that ends with a step only a
person may do, goes to the owner's list instead. Writes `batch`: batch.json, and one item when there is something to send."""
import os, sys
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import address, done, folder, host_of, one_line, put, read_json, site, stamp, step, theirs, tracker, write_json
from plan import KINDS

GIVE = ("name", "first_name", "last_name", "email", "city", "region", "country", "listing")
HAND = {"captcha": ("a check that a person must pass", "une vérification à passer soi-même"), "terms": ("terms or a certification to accept in person", "des conditions ou une attestation à accepter soi-même"),
        "id": ("it asks for an ID document or number", "il demande une pièce ou un numéro d'identité"), "account": ("it asks for an account", "il demande un compte"),
        "payment": ("it asks for a payment", "il demande un paiement"), "more": ("it asks for more details", "il demande plus de renseignements"),
        "phone": ("only by phone or by post", "seulement par téléphone ou par courrier"), "which": ("several people have this name: the record is to be chosen", "plusieurs personnes portent ce nom : la fiche est à choisir")}


def request(s, r, who):
    """(request, None) or (None, (status, why)): what the agent's answer becomes once checked."""
    shows = [k for k in KINDS if k in (r.get("shows") if isinstance(r.get("shows"), list) else [])]
    found = r.get("found") if r.get("found") in ("listed", "possible", "none", "unchecked", "nosearch") else "unchecked"
    listing = one_line(r.get("listing"), 500) if theirs(s, host_of(r.get("listing"))) else ""
    s.update({"found": found, "shows": shows, "listing": listing or (s.get("listing") if found == "listed" else None), "checked": stamp(), "page": None})
    if found == "none":
        return None, ("none", ("searched, nothing in this name in this place", "cherché, rien à ce nom à cet endroit"))
    if found == "possible":
        s["page"] = listing or None
        return None, ("you", HAND["which"])
    page, route = one_line(r.get("page"), 500), r.get("route")
    if route == "hand":
        s["page"] = page if theirs(s, host_of(page)) else None
        return None, ("you", HAND.get(r.get("blocker"), HAND["more"]))
    if route == "email" and s.get("form"):
        return None, ("you", ("it refuses emails, and its form was not found", "il refuse les emails, et son formulaire n'a pas été trouvé"))
    if route == "email":
        mail = address(r.get("email"))
        own = {site(s["domain"]), site(host_of(s["url"])), *(site(m.split("@")[1]) for m in s["mails"])}
        if mail and site(mail.split("@")[1]) in own:
            s["mails"] = [mail] + [m for m in s["mails"] if m != mail]
            return {"route": "email", "kind": "first"}, None
        return None, ("you", ("the address it gives is not its own", "l'adresse qu'il donne n'est pas la sienne"))
    if route in ("form", "visit") and theirs(s, host_of(page)):
        fields = r.get("fields") if isinstance(r.get("fields"), list) else []
        if any(not isinstance(f, dict) or f.get("give") not in GIVE for f in fields) or (route == "form" and not fields):
            return None, ("you", HAND["more"])
        if any(f["give"] == "listing" for f in fields) and not s["listing"]:
            return None, ("you", ("it asks for the address of a record, and none could be looked for", "il demande l'adresse d'une fiche, et aucune n'a pu être cherchée"))
        values = {**who, "listing": s["listing"]}
        return {"route": route, "page": page, "fields": [{"field": one_line(f.get("field"), 80), "value": values[f["give"]]} for f in fields[:12]], "choose": one_line(r.get("choose"), 160)}, None
    return None, None


def main():
    i, to = step(), folder()
    plan = read_json(os.path.join(i["reads"]["plan"], "plan.json"))
    answers, batch = i["reads"].get("request") or {}, []
    with tracker(to) as t:
        for k, p in plan["sites"].items():
            s = t["sites"].get(p["id"])
            if not s or s["status"] != "batch":
                continue
            r = read_json(os.path.join(answers.get(k, ""), "request.json"))
            ask, other = request(s, r if isinstance(r, dict) else {}, plan["person"]) if k in answers else (None, None)
            if ask:
                batch.append({"id": s["id"], "name": s["name"], **ask})
            elif other:
                put(s, other[0], other[1])
            else:
                s["tries"] = s.get("tries", 0) + 1
                put(s, "todo" if s["tries"] < 2 else "you", ("its page could not be opened or read", "sa page n'a pas pu être ouverte ou lue"))
        batch += [{"id": m["id"], "name": t["sites"][m["id"]]["name"], "route": "email", "kind": m["kind"]} for m in plan["mails"] if m["id"] in t["sites"]]
        for b in batch:
            s = t["sites"][b["id"]]
            if b["route"] == "email":
                b.update({"to": s["mails"][0], "listing": s.get("listing") or "", "url": s["url"], "sent": (s.get("sent") or "")[:10], "subject": s.get("subject") or "", "thread": s.get("messageId") or "", "said": s.get("said") or ""})
    out = i["writes"]["batch"]
    write_json(os.path.join(out, "batch.json"), {"person": plan["person"], "requests": batch})
    write_json(os.path.join(out, "items.json"), {"items": [{"id": "batch", "title": f"{len(batch)}"}] if batch else []})
    done(f"{len(batch)} request(s) ready", f"{len(batch)} demande(s) prête(s)")


if __name__ == "__main__":
    main()
