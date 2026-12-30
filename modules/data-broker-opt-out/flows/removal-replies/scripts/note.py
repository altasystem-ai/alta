"""Writes in the tracker what each answer says, and the report. "Received" is never written as "removed"."""
import os, sys
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import done, folder, host_of, one_line, put, read_json, report, step, theirs, tracker, write_text

YOU = {"more": ("it asks for one more detail", "il demande un renseignement de plus"), "id": ("it asks for an ID document or number", "il demande une pièce ou un numéro d'identité"),
       "captcha": ("a check that a person must pass", "une vérification à passer soi-même"), "terms": ("terms or a certification to accept in person", "des conditions ou une attestation à accepter soi-même"),
       "account": ("it asks for an account", "il demande un compte"), "payment": ("it asks for a payment", "il demande un paiement")}


def main():
    i, to = step(), folder()
    messages = read_json(os.path.join(i["reads"]["mail"], "mail.json"))["messages"]
    results, count = i["reads"].get("result") or {}, {"confirmed": 0, "sent": 0, "you": 0}
    with tracker(to) as t:
        # The oldest first: the last thing a company said is what stays.
        for k, m in sorted(messages.items(), key=lambda x: x[1]["came"]):
            s = t["sites"].get(m["site"])
            r = read_json(os.path.join(results.get(k, ""), "result.json")) if k in results else None
            if not s or not isinstance(r, dict) or not r.get("state"):
                continue
            state, said, page = r["state"], one_line(r.get("said"), 200), one_line(r.get("page"), 500)
            page = page if theirs(s, host_of(page)) else None
            quote = (f"the company said: {said}", f"l'entreprise a dit : {said}") if said else None
            t["handled"] = (t.get("handled", []) + [m["id"]])[-2000:]
            t.get("unread", {}).pop(m["id"], None)
            # What came before a result does not undo it.
            if s["status"] in ("confirmed", "aside", "covered") or state == "ignore":
                continue
            started = s.get("sent") or s.get("at")
            if state in ("confirmed", "none"):
                put(s, state, quote, sent=started, said=said)
                count["confirmed"] += state == "confirmed"
            elif state in ("submitted", "email"):
                put(s, "sent" if state == "submitted" else "email", quote, sent=started, said=said)
                count["sent"] += 1
            elif state == "form":
                put(s, "todo", ("it refuses emails and asks for its form", "il refuse les emails et demande son formulaire"), form=page or s["url"], noMail=True, tries=0)
            elif state == "expired":
                put(s, "todo" if not s.get("resent") else "you", ("its link had expired", "son lien avait expiré"), resent=True)
            elif state == "declined":
                put(s, "declined", quote, refused=True, said=said)
            elif state in YOU:
                put(s, "you", (f"{YOU[state][0]}{': ' + said if said else ''}", f"{YOU[state][1]}{' : ' + said if said else ''}"), page=page)
                count["you"] += 1
        text = report(t)
    write_text(os.path.join(i["writes"]["report"], "report.md"), text)
    done(f"{count['confirmed']} removed, {count['sent']} received, {count['you']} to do by hand", f"{count['confirmed']} retiré(s), {count['sent']} reçu(s), {count['you']} à faire à la main")


if __name__ == "__main__":
    main()
