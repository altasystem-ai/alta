"""Reads the messages that answer a request of the tracker (IMAP over TLS, the mailbox opened read only, nothing marked as read).

A message answers a request when it came after it and is a reply to the email sent, comes from the company's own domain, or
names the company or its site while speaking of a request. Its links are kept only when they lead to the company, to the
service its form is on, or to the sender. A delivery failure is written in the tracker here, never by the agent.

With the question `tidy` on, the messages already dealt with are then moved from the inbox to the folder "Data Broker Opt-Outs".
Writes `mail`: mail.json, and items.json with one item per message to understand."""
import datetime, email, email.policy, email.utils, html, imaplib, os, re, ssl, sys
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import (SERVICES, address, days, done, fail, folder, host_of, mail_server, one_line, password, person, plain, put, site, stamp, step, theirs,
                 tracker, write_json, yes)

MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
ABOUT = re.compile(r"opt.?out|remov|delet|suppress|privacy|personal (information|data)|confirm|verif|your request|data request|one more step|action required|code", re.I)
BOUNCE = re.compile(r"mailer-daemon|postmaster|mail delivery", re.I)
AWAY = re.compile(r"unsubscribe|preferences|view.?in.?browser|/unsub", re.I)
# Services that carry a company's emails: their links pass through these addresses first.
CARRIERS = {"sendgrid.net", "mandrillapp.com", "list-manage.com", "mailgun.org", "awstrack.me", "hubspotlinks.com", "exacttarget.com", "customeriomail.com", "zendesk.com"}
FOLDER, MOST, EVERY = "Data Broker Opt-Outs", 20, 3000


def connect(mail):
    try:
        box = imaplib.IMAP4_SSL(mail_server(mail)["imap"], 993, ssl_context=ssl.create_default_context(), timeout=60)
        box.login(mail, password())
        return box
    except imaplib.IMAP4.error:
        fail("The mail server refused the address or its app password.", "Le serveur mail a refusé l'adresse ou son mot de passe d'application.")
    except OSError:
        fail("The mail server did not answer.", "Le serveur mail n'a pas répondu.")


def places(box):
    """Where an answer may be: everything (Gmail keeps the archived mail in the folder marked \\All) or the inbox and the folder of this chart, and the spam."""
    everything, junk, own = None, None, None
    for line in box.list()[1] or []:
        m = re.match(rb'\(([^)]*)\) (?:"[^"]*"|NIL) (.+)$', line if isinstance(line, bytes) else b"")
        if m:
            name = m.group(2).decode("ascii", "replace")
            everything = name if b"\\All" in m.group(1) else everything
            junk = name if b"\\Junk" in m.group(1) else junk
            own = name if name.strip('"') == FOLDER else own
    return [x for x in ([everything] if everything else ["INBOX", own]) + [junk] if x]


def recent(box, since):
    """The headers of the messages come since a day: (uid, message)."""
    ok, data = box.uid("SEARCH", "SINCE", f"{since.day}-{MONTHS[since.month - 1]}-{since.year}")
    uids = data[0].split()[-EVERY:] if ok == "OK" and data and data[0] else []
    for n in range(0, len(uids), 200):
        ok, data = box.uid("FETCH", b",".join(uids[n:n + 200]).decode(), "(UID BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE MESSAGE-ID IN-REPLY-TO REFERENCES)])")
        for d in data or []:
            uid = re.search(rb"UID (\d+)", d[0]) if isinstance(d, tuple) else None
            if uid:
                yield uid.group(1), email.message_from_bytes(d[1], policy=email.policy.default)


def text_of(part):
    try:
        return part.get_content()
    except (LookupError, KeyError, ValueError):
        return (part.get_payload(decode=True) or b"").decode("utf-8", "replace")


def whole(box, uid):
    """(words, links) of a message."""
    ok, data = box.uid("FETCH", uid, "(BODY.PEEK[]<0.1000000>)")
    raw = next((d[1] for d in data or [] if isinstance(d, tuple)), None) if ok == "OK" else None
    words, page = "", ""
    for part in email.message_from_bytes(raw or b"", policy=email.policy.default).walk():
        if part.get_content_type() == "text/plain":
            words += str(text_of(part)) + "\n"
        elif part.get_content_type() == "text/html":
            page += str(text_of(part))
        elif part.get_content_type() == "message/delivery-status":
            words += part.as_string() + "\n"
    links = [html.unescape(u) for u in re.findall(r'href=["\'](https://[^"\'\s]{4,2000})["\']', page) + re.findall(r"https://[^\s<>\"')\]]{4,2000}", words)]
    text = html.unescape(re.sub(r"(?s)<(style|script).*?</\1>|<[^>]+>", " ", page))
    return (words if len(words.strip()) > 40 else words + text), list(dict.fromkeys(links))


def header(m, name):
    try:
        return one_line(m.get(name), 400)
    except (ValueError, IndexError, AttributeError):
        return ""


def came(m):
    try:
        d = email.utils.parsedate_to_datetime(header(m, "Date"))
        return d if d.tzinfo else d.replace(tzinfo=datetime.timezone.utc)
    except (TypeError, ValueError):
        return None


def asked(s):
    return s.get("at") if s["status"] == "trying" else s.get("sent")


def tidy(box, done_):
    """Moves the messages dealt with out of the inbox, to one folder. Nothing is deleted, and nothing else is touched."""
    if b"MOVE" not in b" ".join(c if isinstance(c, bytes) else c.encode() for c in box.capabilities).upper().split():
        return 0
    box.create(f'"{FOLDER}"')   # already there: the server says no, and it is used as it is
    if box.select("INBOX")[0] != "OK":
        return 0
    n = 0
    for i in done_:
        ok, data = box.uid("SEARCH", "HEADER", "Message-ID", '"' + re.sub(r'["\\\r\n]', "", i) + '"')
        for uid in data[0].split() if ok == "OK" and data and data[0] else []:
            n += box.uid("MOVE", uid, f'"{FOLDER}"')[0] == "OK"
    return n


def main():
    i, who, to = step(), person(), folder()
    out = i["writes"]["mail"]
    with tracker(to) as t:
        sites = {k: s for k, s in t["sites"].items() if asked(s) and s.get("route") != "hand" and (days(asked(s)) or 0) < 150 and s["status"] in ("trying", "sent", "email", "you", "declined", "todo")}
        handled, moved, tries = set(t.get("handled", [])), set(t.get("moved", [])), t.get("unread", {})
    messages, bounced = [], []
    if sites:
        first = min(datetime.datetime.fromisoformat(asked(s)) for s in sites.values())
        read = t.get("read")
        since = max(first, datetime.datetime.fromisoformat(read) - datetime.timedelta(days=3)) if read else first
        by_id = {i: k for k, s in sites.items() for i in s.get("ids", [])}
        box = connect(who["email"])
        try:
            for place in places(box):
                if box.select(place, readonly=True)[0] != "OK":
                    continue
                for uid, m in recent(box, since.date()):
                    mid, sender = header(m, "Message-ID"), address(email.utils.parseaddr(header(m, "From"))[1]) or ""
                    if not mid or mid in handled or tries.get(mid, 0) >= 2 or sender == who["email"] or any(x["id"] == mid for x in messages) or len(messages) >= MOST:
                        continue
                    subject, at, mine = header(m, "Subject"), came(m), site(sender.split("@")[-1])
                    reply = next((by_id[r] for r in re.findall(r"<[^<>\s]+>", header(m, "In-Reply-To") + " " + header(m, "References")) if r in by_id), None)
                    bounce = bool(BOUNCE.search(header(m, "From")))
                    near = [k for k, s in sites.items() if mine and mine in (site(s["domain"]), site(host_of(s["url"])), *(site(x.split("@")[1]) for x in s["mails"])) and mine not in SERVICES]
                    if not (reply or near or bounce or ABOUT.search(subject)) or not at:
                        continue
                    words, links = whole(box, uid)
                    if bounce:
                        failed = next((k for k, s in sites.items() if s.get("route") == "email" and s["mails"] and (reply == k or any(x in words for x in s.get("ids", [])))), None)
                        if failed:
                            bounced.append((failed, mid))
                        continue
                    said = plain(subject + " " + header(m, "From") + " " + words[:20000])
                    # The longest name first: "Data Co Plus" is not "Data Co".
                    named = [k for k, s in sorted(sites.items(), key=lambda x: -len(x[1]["name"])) if s["domain"] in said or (len(s["name"]) > 5 and re.search(r"(?<!\w)" + re.escape(plain(s["name"])) + r"(?!\w)", said))]
                    k = reply or next((k for k in named if k in near), None) or (near[0] if len(near) == 1 else None) or (named[0] if named and ABOUT.search(subject) else None) or (near[0] if near else None)
                    if not k or at < datetime.datetime.fromisoformat(asked(sites[k])) - datetime.timedelta(minutes=5):
                        continue
                    s = sites[k]
                    good = [u for u in links if (theirs(s, host_of(u)) or site(host_of(u)) in {mine, *CARRIERS} - {""}) and not AWAY.search(u)]
                    messages.append({"id": mid, "site": k, "name": s["name"], "asked": asked(s)[:16], "came": at.isoformat()[:16], "from": one_line(header(m, "From")), "subject": one_line(subject),
                                     "text": one_line(words, 5000), "links": good[:8], "page": s.get("page") or s["url"], "listing": s.get("listing") or ""})
            if yes("tidy"):
                fresh = [x for x in t.get("handled", []) if x not in moved]
                if fresh:
                    tidy(box, fresh)
                    moved |= set(fresh)
        except (imaplib.IMAP4.error, OSError):
            fail("The reading of the mailbox was cut before its end.", "La lecture de la boîte mail a été coupée avant la fin.")
        finally:
            try:
                box.logout()
            except (imaplib.IMAP4.error, OSError):
                pass
    # A code or a link that expires first.
    messages.sort(key=lambda m: m["came"], reverse=True)
    with tracker(to) as t:
        t["read"], t["moved"] = stamp(), sorted(moved)[-2000:]
        for k, mid in bounced:
            t["handled"] = (t.get("handled", []) + [mid])[-2000:]
            put(t["sites"][k], "todo", ("its email address does not work", "son adresse email ne fonctionne pas"), noMail=True)
        for m in messages:
            t.setdefault("unread", {})[m["id"]] = t.get("unread", {}).get(m["id"], 0) + 1
    listed = {f"m{n}": m for n, m in enumerate(messages, 1)}
    write_json(os.path.join(out, "mail.json"), {"person": {k: who[k] for k in ("name", "email", "city", "region")}, "messages": listed})
    write_json(os.path.join(out, "items.json"), {"items": [{"id": k, "title": f"{m['name']}: {m['subject']}"[:120]} for k, m in listed.items()]})
    done(f"{len(messages)} answer(s) to read" + (f", {len(bounced)} address(es) that do not work" if bounced else ""),
         f"{len(messages)} réponse(s) à lire" + (f", {len(bounced)} adresse(s) qui ne fonctionnent pas" if bounced else ""))


if __name__ == "__main__":
    main()
