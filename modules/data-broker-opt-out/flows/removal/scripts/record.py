"""Writes what each form answered in the tracker, and the report. A form the agent could not finish goes to the owner's list with the
reason; one that does not work is written to instead, in the next batch, when the company has an address."""
import os, sys
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from gather import HAND
from lib import done, folder, host_of, one_line, put, read_json, report, stamp, step, theirs, tracker, write_text


def main():
    i, to = step(), folder()
    forms = read_json(os.path.join(i["reads"]["go"], "forms.json"))["forms"]
    results, count = i["reads"].get("result") or {}, {"asked": 0, "you": 0, "again": 0}
    with tracker(to) as t:
        for k, f in forms.items():
            s = t["sites"].get(f["id"])
            if not s or s["status"] != "trying":
                continue
            r = read_json(os.path.join(results.get(k, ""), "result.json")) if k in results else None
            r = r if isinstance(r, dict) else {}
            state, said, page = r.get("state"), one_line(r.get("said"), 200), one_line(r.get("page"), 500)
            page = page if theirs(s, host_of(page)) else None
            quote = (f"the site said: {said}", f"le site a dit : {said}") if said else None
            if state in ("submitted", "email", "confirmed"):
                put(s, {"submitted": "sent"}.get(state, state), quote, sent=stamp(), said=said, page=None)
                count["asked"] += 1
            elif state == "none":
                put(s, "none", quote)
            elif state in HAND:
                put(s, "you", HAND[state], page=page)
                count["you"] += 1
            else:
                # "broken", or an answer that says nothing.
                s["tries"] = s.get("tries", 0) + 1
                why = ("its form does not work", "son formulaire ne fonctionne pas")
                if state == "broken" and s["mails"] and not s.get("noMail"):
                    put(s, "todo", why, broken=True)
                else:
                    put(s, "todo" if s["tries"] < 2 else "you", why)
                count["again"] += 1
        text = report(t)
    write_text(os.path.join(i["writes"]["report"], "report.md"), text)
    done(f"{count['asked']} form(s) sent, {count['you']} left to do by hand, {count['again']} to try again",
         f"{count['asked']} formulaire(s) envoyé(s), {count['you']} à faire à la main, {count['again']} à reprendre")


if __name__ == "__main__":
    main()
