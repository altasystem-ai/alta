"""Looks for the invoice of each expense in the owner's mailboxes, read only (IMAP over TLS; the mailbox is opened with
EXAMINE and the messages read with BODY.PEEK, so nothing is even marked as read).

Around the date of each expense, the messages that name the supplier or hold the amount are read. A PDF is the invoice
(`found`) when it says it is an invoice or a receipt, names the supplier, holds the exact amount, came within 12 days of the
expense, and no other expense took it. Everything else that looks close is left as candidates, for the next step.

Writes `mail`: mail.json, files/*.pdf, and items.json with the expenses still open. An open expense carries the page of invoices
the owner gave for its supplier (`site`)."""
import datetime, email, email.policy, email.utils, hashlib, html, imaplib, os, re, shutil, socket, ssl, subprocess, sys
from urllib.parse import urlsplit
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import (MAX_PDF, WORDS, answer, done, expenses, fail, folder, has_amount, is_pdf, label, names, one_line, pdf_text, plain,
                 read_json, site_of, step, suppliers, write_json)

# The mail servers this script speaks to: the same list as the service `mailboxes` of the flow.
HOSTS = {"imap.gmail.com": ["gmail.com", "googlemail.com"], "imap.mail.me.com": ["icloud.com", "me.com", "mac.com"],
         "imap.fastmail.com": ["fastmail.com"], "imap.mail.yahoo.com": ["yahoo.com", "yahoo.fr", "ymail.com"], "ssl0.ovh.net": [],
         "imap.ionos.fr": [], "imap.ionos.com": [], "imap.zoho.eu": [], "imap.zoho.com": ["zoho.com"],
         "mail.infomaniak.com": ["ik.me"], "mail.gandi.net": []}
# Whose mail servers (MX) a company's own domain names.
MX = [("google.com", "imap.gmail.com"), ("googlemail.com", "imap.gmail.com"), ("icloud.com", "imap.mail.me.com"),
      ("messagingengine.com", "imap.fastmail.com"), ("ovh.net", "ssl0.ovh.net"), ("ionos.fr", "imap.ionos.fr"), ("ionos.com", "imap.ionos.com"),
      ("zoho.eu", "imap.zoho.eu"), ("zoho.com", "imap.zoho.com"), ("infomaniak.ch", "mail.infomaniak.com"), ("gandi.net", "mail.gandi.net")]
# Services that write in a supplier's name: a link of theirs may be opened, like one of the supplier's own domain.
BILLERS = ("stripe.com", "paddle.com", "paddle.net", "lemonsqueezy.com", "chargebee.com", "recurly.com", "quickbooks.com", "xero.com", "fastspring.com")
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
BEFORE, AFTER, SURE, MOST = 35, 12, 12, 25


def server_of(entry):
    """(address, host) of `address` or `address=host`; host None when nothing says which server it is."""
    address, _, host = entry.partition("=")
    address, host = address.strip().lower(), host.strip().lower()
    if not re.fullmatch(r"[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}", address):
        return address, None
    if host:
        return address, host if host in HOSTS else None
    domain = address.split("@")[1]
    for h, domains in HOSTS.items():
        if domain in domains:
            return address, h
    dig = shutil.which("dig") or "/usr/bin/dig"
    try:
        r = subprocess.run([dig, "+short", "+time=5", "MX", domain], capture_output=True, text=True, timeout=30)
        for line in r.stdout.lower().splitlines():
            mx = line.split()[-1].rstrip(".")
            for end, h in MX:
                if mx == end or mx.endswith("." + end):
                    return address, h
    except (OSError, IndexError, subprocess.TimeoutExpired):
        pass
    return address, None


def connect(address, host, password):
    box = imaplib.IMAP4_SSL(host, 993, ssl_context=ssl.create_default_context(), timeout=60)
    box.login(address, password)
    everything = "INBOX"
    for line in box.list()[1] or []:      # Gmail: the mail archived out of the inbox is in the folder marked \All
        m = re.match(rb'\(([^)]*)\) (?:"[^"]*"|NIL) (.+)$', line if isinstance(line, bytes) else b"")
        if m and b"\\All" in m.group(1):
            everything = m.group(2).decode("ascii", "replace")
    ok, _ = box.select(everything, readonly=True)
    if ok != "OK":
        raise imaplib.IMAP4.error("the mailbox could not be opened")
    return box


def day(d):
    return f"{d.day}-{MONTHS[d.month - 1]}-{d.year}"


def search(box, x):
    """The uids of the messages around the expense that name its supplier, else that hold its amount."""
    at = datetime.date.fromisoformat(x["date"])
    window = ["SINCE", day(at - datetime.timedelta(days=BEFORE)), "BEFORE", day(at + datetime.timedelta(days=AFTER + 1))]
    whole, part = divmod(x["cents"], 100)
    uids = []
    for words in ([w for w in names(x["supplier"])], [f"{whole}.{part:02d}", f"{whole},{part:02d}"]):
        for w in words:
            ok, data = box.uid("SEARCH", *window, "TEXT", f'"{w}"')
            if ok == "OK" and data and data[0]:
                uids += [u for u in data[0].split() if u not in uids]
        if uids:
            break
    return uids[-MOST:]


def fetch(box, uid):
    ok, data = box.uid("FETCH", uid, "(RFC822.SIZE)")
    size = re.search(rb"RFC822\.SIZE (\d+)", b" ".join(d if isinstance(d, bytes) else d[0] for d in data or [] if d))
    if ok != "OK" or not size or int(size.group(1)) > 2 * MAX_PDF:
        return None
    ok, data = box.uid("FETCH", uid, "(BODY.PEEK[])")
    raw = next((d[1] for d in data or [] if isinstance(d, tuple)), None)
    return email.message_from_bytes(raw, policy=email.policy.default) if raw else None


def text_of(part):
    try:
        return part.get_content()
    except (LookupError, KeyError, ValueError):
        return (part.get_payload(decode=True) or b"").decode("utf-8", "replace")


def site(host):
    return ".".join(host.lower().split(".")[-2:])


def read(msg, files):
    """What a message holds: who, when, its words, its PDFs (kept in `files`), the links that may lead to the invoice."""
    name, sender = email.utils.parseaddr(str(msg.get("From", "")))
    try:
        sent = email.utils.parsedate_to_datetime(str(msg.get("Date"))).date().isoformat()
    except (TypeError, ValueError):
        sent = ""
    words, page, pdfs = "", "", []
    for part in msg.walk():
        if part.is_multipart():
            continue
        kind, file = part.get_content_type(), one_line(part.get_filename() or "", 120)
        if kind == "application/pdf" or file.lower().endswith(".pdf"):
            data = part.get_payload(decode=True) or b""
            if b"%PDF-" not in data[:1024] or len(data) > MAX_PDF:
                continue
            sha = hashlib.sha256(data).hexdigest()
            path = os.path.join(files, sha[:16] + ".pdf")
            if not os.path.exists(path):
                with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT, 0o600), "wb") as f:
                    f.write(data)
            pdfs.append({"file": "files/" + os.path.basename(path), "name": file, "text": pdf_text(path)})
        elif kind == "text/plain":
            words += text_of(part) + "\n"
        elif kind == "text/html":
            page += text_of(part)
    links = []
    for url in re.findall(r'href="(https://[^"\s]{8,600})"', page) + re.findall(r"https://[^\s<>\"')\]]{8,600}", words):
        url = html.unescape(url)
        try:
            host = urlsplit(url).hostname or ""
        except ValueError:
            continue
        if site(host) in (site(sender.split("@")[-1]), *BILLERS) and re.search(r"invoice|receipt|factur|billing|pdf|stripe|paddle", url, re.I) and url not in links:
            links.append(url)
    words = words or html.unescape(re.sub(r"(?s)<(style|script).*?</\1>|<[^>]+>", " ", page))
    return {"from": one_line(f"{name} <{sender}>"), "subject": one_line(msg.get("Subject")), "date": sent, "words": words, "pdfs": pdfs, "links": links[:5]}


def apart(a, b):
    try:
        return abs((datetime.date.fromisoformat(a) - datetime.date.fromisoformat(b)).days)
    except ValueError:
        return 999


def main():
    i = step()
    out = i["writes"]["mail"]
    files = os.path.join(out, "files")
    os.makedirs(files, mode=0o700, exist_ok=True)
    rows = expenses(i["reads"]["expenses"])
    known, unread = suppliers(folder())
    kept = (read_json(os.path.join(folder(), ".invoices.json")) or {}).get("filed", {})
    results = {x["id"]: {"state": "filed", "file": kept[x["key"]]} if is_pdf(os.path.join(folder(), kept.get(x["key"], " "))) else {"state": "open", "candidates": []} for x in rows}
    todo = [x for x in rows if results[x["id"]]["state"] == "open"]
    mailboxes = []
    if todo:
        entries = [e for e in re.split(r"[,;\s]+", answer("mailboxes")) if e]
        passwords = [re.sub(r"\s", "", p) for p in os.environ.get("MAILBOX_PASSWORDS", "").split(",")]
        if not entries or len(entries) != len(passwords) or not all(passwords):
            fail(f"{len(entries)} mailbox(es) and {len([p for p in passwords if p])} password(s): one password is needed for each mailbox, in the same order, separated by commas.",
                 f"{len(entries)} boîte(s) mail et {len([p for p in passwords if p])} mot(s) de passe : il en faut un par boîte, dans le même ordre, séparés par des virgules.")
        pairs = []
        for entry, password in zip(entries, passwords):
            address, host = server_of(entry)
            if not host:
                mailboxes.append({"address": address, "ok": False, "why": ("its mail server is not known: write address=server", "son serveur mail n'est pas connu : écrire adresse=serveur")})
                continue
            try:
                box = connect(address, host, password)
            except imaplib.IMAP4.error:
                mailboxes.append({"address": address, "ok": False, "why": ("the mail server refused the address or its app password", "le serveur mail a refusé l'adresse ou son mot de passe d'application")})
                continue
            except (OSError, socket.timeout):
                mailboxes.append({"address": address, "ok": False, "why": ("the mail server did not answer", "le serveur mail n'a pas répondu")})
                continue
            try:
                seen = {}
                for x in todo:
                    for uid in search(box, x):
                        if uid not in seen:
                            msg = fetch(box, uid)
                            seen[uid] = read(msg, files) if msg else None
                        if seen[uid]:
                            pairs += weigh(x, seen[uid], address)
                mailboxes.append({"address": address, "ok": True})
            except (imaplib.IMAP4.error, OSError):
                mailboxes.append({"address": address, "ok": False, "why": ("the reading was cut before its end", "la lecture a été coupée avant la fin")})
            finally:
                try:
                    box.logout()
                except (imaplib.IMAP4.error, OSError):
                    pass
        if not any(m["ok"] for m in mailboxes):
            fail("No mailbox could be read. " + "; ".join(f"{m['address']}: {m['why'][0]}" for m in mailboxes),
                 "Aucune boîte mail n'a pu être lue. " + " ; ".join(f"{m['address']} : {m['why'][1]}" for m in mailboxes))
        settle(todo, pairs, results)
    left = [x for x in rows if results[x["id"]]["state"] == "open"]
    for x in left:
        site = site_of(x["supplier"], known)
        results[x["id"]].update({"site": site} if site else {})
    write_json(os.path.join(out, "mail.json"), {"mailboxes": mailboxes, "suppliers": unread, "expenses": [{**x, "label": label(x), **results[x["id"]]} for x in rows]})
    write_json(os.path.join(out, "items.json"), {"items": [{"id": x["id"], "title": label(x)[:120]} for x in left]})
    found = sum(r["state"] == "found" for r in results.values())
    done(f"{len(rows)} expense(s): {found} invoice(s) found in the mail, {len(left)} still open",
         f"{len(rows)} dépense(s) : {found} facture(s) trouvée(s) dans les mails, {len(left)} encore à chercher")


def weigh(x, m, address):
    """The pairs (expense, PDF or message) worth keeping, each with what was seen in it."""
    who = names(x["supplier"])
    head = plain(m["from"] + " " + m["subject"])
    base = {"mailbox": address, "from": m["from"], "subject": m["subject"], "date": m["date"], "apart": apart(x["date"], m["date"])}
    out = []
    for p in m["pdfs"]:
        said = p["text"] + "\n" + p["name"]
        named = any(w in head or w in plain(said) for w in who)
        amount = has_amount(p["text"], x["cents"])
        bill = bool(WORDS.search(said))
        out.append((x["id"], {**base, "file": p["file"], "name": p["name"], "named": named, "amount": amount, "invoice": bill,
                              "sure": named and amount and bill and base["apart"] <= SURE}))
    if not m["pdfs"] and m["links"] and (any(w in head for w in who) or has_amount(m["words"], x["cents"])):
        out.append((x["id"], {**base, "links": m["links"], "amount": has_amount(m["words"], x["cents"]), "sure": False}))
    return out


def settle(todo, pairs, results):
    """Each sure PDF to one expense only, the closest date first, an invoice before a receipt; the rest as candidates."""
    order = lambda p: (p[1]["apart"], not re.search(r"invoice|facture|rechnung|factura", p[1]["name"], re.I), p[1]["name"])
    taken = set()
    for x, c in sorted((p for p in pairs if p[1]["sure"]), key=order):
        if results[x]["state"] == "open" and c["file"] not in taken:
            taken.add(c["file"])
            results[x] = {"state": "found", **{k: c[k] for k in ("file", "mailbox", "from", "subject", "date")}}
    for x in todo:
        r = results[x["id"]]
        if r["state"] == "open":
            mine = {}
            for y, c in pairs:
                if y == x["id"] and c.get("file") not in taken:
                    mine.setdefault(c.get("file") or c["links"][0], {k: v for k, v in c.items() if k != "sure"})
            r["candidates"] = sorted(mine.values(), key=lambda c: (not c["amount"], c["apart"]))[:8]


if __name__ == "__main__":
    main()
