"""Lays the requests out as they will leave: each email with its recipient, its subject and its text, each form with its page and the
value of every field. What is read is what leaves: the steps after it send these very words. Said no, it leaves out the
sites the comment names, or all of them when it names none."""
import os, re, sys
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import done, plain, read_json, step, write_json, write_text

ASK = """Please remove my personal information from your databases and products. Specifically, please:

1. Delete the records you hold about me.
2. Opt me out of any sale or sharing of my personal information.
3. Add me to your suppression list so the information isn't collected or sold again."""
END = "Please include any related brands you operate, and reply when this is done. If you hold nothing about me, a short reply saying so is all I need. If you need more to find my record, please tell me what and why."


def email(r, who):
    """(subject, text) of a request, from the skill's own templates; a line with nothing to say is left out."""
    lines = [f"Name: {who['name']}", f"City and state: {who['city']}, {who['region']}", f"Email: {who['email']}"] + ([f"Listing: {r['listing']}"] if r["listing"] else [])
    me, again = "\n".join(lines), "Re: " + re.sub(r"^(Re: )+", "", r["subject"])
    if r["kind"] == "reminder":
        return again, f"Hello,\n\nI sent the request below on {r['sent']} and haven't heard back. Could you tell me whether it's complete?\n\n{ASK}\n\n{me}\n\nThank you,\n{who['name']}"
    if r["kind"] == "declined":
        return again, ("Hello,\n\nThank you for the reply. I understand that you may not be required to act on this. I'm asking you to do it voluntarily.\n\n"
                       f"Please delete the information you hold about me, or suppress my record so it isn't included in your products.\n\n{me}\n\nPlease let me know either way.\n\nThank you,\n{who['name']}")
    if r["kind"] == "broken":
        return ("Opt-out form not working: please remove me manually",
                f"Hello,\n\nI could not complete your opt-out form at {r['url']}. Please complete the request manually.\n\n{ASK}\n\n{me}\n\nPlease reply when this is done.\n\nThank you,\n{who['name']}")
    return "Privacy request: opt out and delete my personal information", f"Hello,\n\n{ASK}\n\n{me}\n\n{END}\n\nThank you,\n{who['name']}"


def main():
    i = step()
    given = read_json(os.path.join(i["reads"]["batch"], "batch.json"))
    who, kept, left = given["person"], [], []
    said = [plain(c.get("text", "")) for c in i.get("comments") or []]
    for r in given["requests"]:
        named = [plain(r["name"]) in c for c in said]
        # A no that names no site of the batch leaves out all of it.
        none = any(not any(plain(x["name"]) in c for x in given["requests"]) for c in said)
        (left if none or any(named) else kept).append(r)
    for r in kept:
        if r["route"] == "email":
            r["subject"], r["text"] = email(r, who)
    forms, mails = [r for r in kept if r["route"] != "email"], [r for r in kept if r["route"] == "email"]
    out = [f"# {len(kept)} request(s) for {who['name']} / {len(kept)} demande(s) pour {who['name']}", ""]
    if forms:
        out += ["## Forms to fill in / Formulaires à remplir", ""]
        for r in forms:
            out.append(f"- **{r['name']}** · {r['page']}")
            out += [f"  - {f['field']}: {f['value']}" for f in r["fields"]] + ([f"  - → {r['choose']}"] if r["choose"] else [])
        out.append("")
    if mails:
        out += [f"## Emails, from {who['email']} / Emails, depuis {who['email']}", ""]
        texts = {}
        for r in mails:
            texts.setdefault((r["subject"], r["text"]), []).append(r)
        for (subject, text), rs in texts.items():
            out += [f"- **{r['name']}** · {r['to']}" for r in rs] + ["", f"> **{subject}**", ">"] + [f"> {x}".rstrip() for x in text.split("\n")] + [""]
    if left:
        out += ["## Left out / Laissés de côté", ""] + [f"- {r['name']}" for r in left] + [""]
    folder = i["writes"]["requests"]
    write_text(os.path.join(folder, "requests.md"), "\n".join(out))
    # A name with a dot: the page that asks shows the text to read, not the file the next steps read.
    write_json(os.path.join(folder, ".requests.json"), {"person": who, "requests": kept, "left": [r["id"] for r in left]})
    done(f"{len(forms)} form(s) and {len(mails)} email(s) to read", f"{len(forms)} formulaire(s) et {len(mails)} email(s) à lire")


if __name__ == "__main__":
    main()
