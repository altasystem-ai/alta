"""After the yes: hands the forms to the agent, one at a time, and the emails to the step that sends them."""
import os, sys
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import done, folder, items, put, read_json, stamp, step, tracker, write_json


def main():
    i, to = step(), folder()
    forms, mails, who = [], [], {}
    with tracker(to) as t:
        for f in (i["reads"].get("requests") or {}).values():
            given = read_json(os.path.join(f, ".requests.json"))
            who = given["person"]
            for k in given["left"]:
                s = t["sites"].get(k) or {}
                if s.get("status") == "batch":
                    put(s, "aside", ("left out by the owner", "laissé de côté par le propriétaire"), owner=True)
                elif s.get("status") in ("sent", "declined"):
                    # A reminder, or a last word, that the owner does not want: it is not proposed again.
                    s["reminded" if s["status"] == "sent" else "insisted"] = stamp()
            for r in given["requests"]:
                if r["id"] in t["sites"]:
                    (mails if r["route"] == "email" else forms).append(r)
        for r in forms:
            put(t["sites"][r["id"]], "trying", route=r["route"])
    listed, names = items(forms)
    out, by = i["writes"]["go"], {r["id"]: r for r in forms}
    write_json(os.path.join(out, "forms.json"), {"person": who, "forms": {k: by[v] for k, v in names.items()}})
    write_json(os.path.join(out, "mails.json"), {"person": who, "mails": mails})
    write_json(os.path.join(out, "items.json"), {"items": listed})
    done(f"{len(forms)} form(s), {len(mails)} email(s)", f"{len(forms)} formulaire(s), {len(mails)} email(s)")


if __name__ == "__main__":
    main()
