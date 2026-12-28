"""Files the invoices found: checks each one, copies it to <folder>/<year-month>/<date supplier amount>.pdf and writes what
is still missing in <folder>/missing.md. Nothing is ever overwritten or deleted in the folder but that list.

An agent's word is not enough: a PDF of the mail must be one the step `mail` kept, a downloaded one must be in the
browser's own download folder and written since this run began, and both must be PDFs. An invoice whose words do not hold the
exact amount (another currency, a scan), or not the company's name (an accountant may refuse it), is filed and marked
`to check`."""
import hashlib, os, re, shutil, sys, tempfile
sys.dont_write_bytecode = True   # the engine refuses a copy of the flow that holds a file more
from lib import answer, done, folder, has_amount, is_pdf, one_line, pdf_text, plain, read_json, step, write_json

ROOTS = [os.path.realpath(p) for p in ("/tmp/openclaw", os.path.join(tempfile.gettempdir(), "openclaw"))]
WHY = {"signin": ("sign-in needed", "connexion nécessaire"), "missing": ("not found", "introuvable"), "shop": ("the receipt of the shop", "le ticket du magasin"), "refused": ("the file given is not a usable PDF", "le fichier donné n'est pas un PDF utilisable"),
       "lost": ("the search stopped before its end", "la recherche s'est arrêtée avant la fin")}


def inside(path, root):
    return os.path.commonpath([os.path.realpath(path), root]) == root


def file_of(answer, mail, began):
    """The PDF an answer of the step `sites` names, when it may be taken, else None."""
    if answer.get("state") == "mail" and re.fullmatch(r"files/[0-9a-f]{16}\.pdf", str(answer.get("file"))):
        path = os.path.join(mail, answer["file"])
    elif answer.get("state") == "downloaded" and os.path.isabs(str(answer.get("file"))):
        path = str(answer["file"])
        if not any(inside(path, r) for r in ROOTS) or not os.path.isfile(path) or os.path.getmtime(path) < began:
            return None
    else:
        return None
    return path if is_pdf(path) else None


def sha(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def words(s):
    return " ".join(re.findall(r"[a-z0-9]+", plain(s)))


def keep(path, x, to):
    """Copies the PDF under the expense's name; the same file already there is left, another one gets a number."""
    name = re.sub(r"[^\w .,&+-]", " ", x["label"])
    name = re.sub(r"\s+", " ", name).strip(" .")[:120]
    os.makedirs(os.path.join(to, x["date"][:7]), exist_ok=True)
    for n in range(1, 100):
        rel = os.path.join(x["date"][:7], name + (f" ({n})" if n > 1 else "") + ".pdf")
        full = os.path.join(to, rel)
        if not os.path.exists(full):
            shutil.copyfile(path, full + ".part")
            os.replace(full + ".part", full)
            return rel
        if sha(full) == sha(path):
            return rel
    return None


def main():
    i = step()
    mail, to, company = i["reads"]["mail"], folder(), one_line(answer("company"), 80)
    given = read_json(os.path.join(mail, "mail.json"))
    began = os.path.getmtime(os.path.join(mail, "mail.json"))
    sites = i["reads"].get("sites") or {}
    book = read_json(os.path.join(to, ".invoices.json")) or {"filed": {}}
    filed, check, missing, before, used = [], [], [], 0, set()
    for x in given["expenses"]:
        why, where, path = "missing", "", None
        if x["state"] == "filed":
            before += 1
            continue
        if x["state"] == "found":
            path = os.path.join(mail, x["file"])
        else:
            a = read_json(os.path.join(sites.get(x["id"], ""), "found.json")) if x["id"] in sites else None
            a = a if isinstance(a, dict) else {"state": "lost"}
            path, where = file_of(a, mail, began), one_line(a.get("page"), 200)
            why = a.get("state") if a.get("state") in ("signin", "missing", "shop", "lost") else "refused"
            # One invoice never answers two expenses.
            if path and sha(path) in used:
                path = None
        rel = keep(path, x, to) if path else None
        if not rel:
            where = where if where.startswith("https://") else (x.get("site") or {}).get("page", "")
            missing.append({**{k: x[k] for k in ("id", "label")}, "why": why, "where": where if why != "shop" else ""})
            continue
        used.add(sha(path))
        book["filed"][x["key"]] = rel
        text = pdf_text(path)
        doubts = [] if has_amount(text, x["cents"]) else [("the exact amount was not read in it", "le montant exact n'y a pas été lu")]
        if company and words(company) not in words(text):
            doubts.append((f"{company} is not named in it", f"{company} n'y est pas nommé"))
        (check if doubts else filed).append({"id": x["id"], "label": x["label"], "file": rel, **({"doubts": doubts} if doubts else {})})
    write_json(os.path.join(to, ".invoices.json"), book)
    lines = ["# Missing invoices / Factures manquantes", ""]
    lines += [f"- {m['label']}: {WHY[m['why']][0]} / {WHY[m['why']][1]}" + (f" ({m['where']})" if m["where"] else "") for m in missing] or ["None / Aucune"]
    if check:
        lines += ["", "# To check / À vérifier", ""]
        lines += [f"- {c['file']}: " + "; ".join(d[0] for d in c["doubts"]) + " / " + " ; ".join(d[1] for d in c["doubts"]) for c in check]
    unread = [m for m in given["mailboxes"] if not m["ok"]]
    if unread:
        lines += ["", "# Mailboxes not read / Boîtes mail non lues", ""] + [f"- {m['address']}: {m['why'][0]} / {m['why'][1]}" for m in unread]
    if given.get("suppliers"):
        lines += ["", "# Lines of suppliers.txt not understood / Lignes de suppliers.txt non comprises", ""] + [f"- {s}" for s in given["suppliers"]]
    text = "\n".join(lines) + "\n"
    out = i["writes"]["report"]
    write_json(os.path.join(out, "report.json"), {"folder": to, "filed": filed, "check": check, "missing": missing, "before": before, "unread": unread})
    for path in (os.path.join(out, "report.md"), os.path.join(to, "missing.md")):
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
    n = len(filed) + len(check)
    done(f"{n} invoice(s) filed" + (f", {len(check)} to check" if check else "") + f", {len(missing)} missing" + (f", {len(unread)} mailbox(es) not read" if unread else ""),
         f"{n} facture(s) rangée(s)" + (f", {len(check)} à vérifier" if check else "") + f", {len(missing)} manquante(s)" + (f", {len(unread)} boîte(s) mail non lue(s)" if unread else ""))


if __name__ == "__main__":
    main()
