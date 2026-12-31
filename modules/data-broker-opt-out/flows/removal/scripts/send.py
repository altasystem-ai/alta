"""Sends the emails agreed to, as they were read: one message per company, from the person's own address, through its provider's
mail server, with no copy to anyone. The tracker is written after each one, so a step cut short and run again never writes
twice to the same company; one the server may have taken without answering is counted as sent."""
import email.message, email.utils, os, smtplib, ssl, sys
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import address, done, fail, folder, mail_server, one_line, password, put, read_json, stamp, step, tracker, write_json


def connect(server, who):
    context = ssl.create_default_context()
    if server["port"] == 465:
        box = smtplib.SMTP_SSL(server["smtp"], 465, timeout=60, context=context)
    else:
        box = smtplib.SMTP(server["smtp"], server["port"], timeout=60)
        box.starttls(context=context)
    box.login(who, password())
    return box


def message(r, who):
    m = email.message.EmailMessage()
    m["From"] = email.utils.formataddr((who["name"], who["email"]))
    m["To"], m["Subject"], m["Date"] = r["to"], r["subject"], email.utils.formatdate(localtime=True)
    m["Message-ID"] = email.utils.make_msgid(domain=who["email"].split("@")[1])
    if r["thread"] and r["kind"] in ("reminder", "declined"):
        m["In-Reply-To"] = m["References"] = r["thread"]
    m.set_content(r["text"])
    return m


def main():
    i, to = step(), folder()
    given = read_json(os.path.join(i["reads"]["go"], "mails.json"))
    who, out = given["person"], os.path.join(i["writes"]["sent"], "sent.json")
    sent = (read_json(out) or {}).get("sent", [])
    refused, box = [], None
    todo = [r for r in given["mails"] if r["id"] not in {s["id"] for s in sent} and address(r["to"])]
    try:
        for r in todo:
            if box is None:
                box = connect(mail_server(who["email"]), who["email"])
            m = message(r, who)
            unsure = False
            try:
                box.send_message(m, who["email"], [r["to"]])
            except smtplib.SMTPRecipientsRefused:
                refused.append(r["id"])
                with tracker(to) as t:
                    put(t["sites"][r["id"]], "todo", ("its email address does not work", "son adresse email ne fonctionne pas"), noMail=True)
                continue
            except smtplib.SMTPServerDisconnected:
                unsure, box = True, None
            sent.append({"id": r["id"], "to": r["to"], "at": stamp(), **({"unsure": True} if unsure else {})})
            write_json(out, {"sent": sent, "refused": refused})
            with tracker(to) as t:
                s = t["sites"][r["id"]]
                more = {"reminder": {"reminded": stamp()}, "declined": {"insisted": stamp()}}.get(r["kind"], {"sent": stamp(), "subject": r["subject"], "messageId": str(m["Message-ID"])})
                # Every message sent is kept: an answer names the one it answers.
                why = ("the mail server cut off without saying it took the email", "le serveur mail a coupé sans dire qu'il a pris l'email") if unsure else None
                put(s, "sent", why, route="email", broken=None, unsure=unsure or None, ids=(s.get("ids") or [])[-4:] + [str(m["Message-ID"])], **more)
    except smtplib.SMTPAuthenticationError:
        fail("The mail server refused the address or its app password.", "Le serveur mail a refusé l'adresse ou son mot de passe d'application.")
    except (smtplib.SMTPException, OSError) as e:
        fail(f"The mail server stopped the sending after {len(sent)} email(s): {one_line(e, 150)}", f"Le serveur mail a arrêté l'envoi après {len(sent)} email(s) : {one_line(e, 150)}")
    finally:
        if box:
            try:
                box.quit()
            except (smtplib.SMTPException, OSError):
                pass
    write_json(out, {"sent": sent, "refused": refused})
    doubt = sum(bool(s.get("unsure")) for s in sent)
    done(f"{len(sent) - doubt} email(s) sent" + (f", {doubt} not certain" if doubt else "") + (f", {len(refused)} refused" if refused else ""),
         f"{len(sent) - doubt} email(s) envoyé(s)" + (f", {doubt} incertain(s)" if doubt else "") + (f", {len(refused)} refusé(s)" if refused else ""))


if __name__ == "__main__":
    main()
