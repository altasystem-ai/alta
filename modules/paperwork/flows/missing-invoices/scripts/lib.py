"""What the scripts of the flow missing-invoices share: the step's input, the chart's answers, the list of expenses, and
the text and the amounts of a PDF. Python 3.9, standard library only."""
import json, os, re, shutil, subprocess, sys, unicodedata

HOME = os.path.expanduser("~")
MAX_PDF = 20 * 1024 * 1024
WORDS = re.compile(r"\b(invoice|receipt|facture|re[cç]u|rechnung|quittung|factura|recibo|fattura|ricevuta|faktuur|arve|tax statement)\b", re.I)


def step():
    return json.load(sys.stdin)


def say(kind, en, fr):
    print(json.dumps({kind: {"en": en[:300], "fr": fr[:300]}}, ensure_ascii=False), flush=True)


def done(en, fr):
    say("note", en, fr)
    sys.exit(0)


def fail(en, fr):
    say("error", en, fr)
    sys.exit(1)


def read_json(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def write_json(path, value):
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    tmp = path + ".tmp"
    with os.fdopen(os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def answer(name):
    """What the owner answered to a question of the chart, or ""."""
    hook = os.path.join(HOME, ".local/bin/alta-hook")
    hook = hook if os.access(hook, os.X_OK) else shutil.which("alta-hook")
    if not hook:
        return ""
    try:
        r = subprocess.run([hook, "param", "paperwork", name], capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired):
        return ""
    return r.stdout.strip() if r.returncode == 0 else ""


def folder():
    """The folder the invoices go to: inside the home folder, never the home folder itself or a hidden one."""
    path = os.path.realpath(os.path.expanduser(answer("folder") or "~/Invoices"))
    home = os.path.realpath(HOME)
    inside = os.path.relpath(path, home)
    if not path.startswith(home + os.sep) or inside.split(os.sep)[0].startswith("."):
        fail("The folder of the invoices must be a folder of the home folder.", "Le dossier des factures doit être un dossier du dossier personnel.")
    return path


def one_line(s, most=200):
    return re.sub(r"\s+", " ", str(s or "")).strip()[:most]


def cents(s):
    """The amount written in `s` ("1,234.56", "1.234,56", "1 234,56", "25"), in cents, or None."""
    s = re.sub(r"[\s\u00a0\u202f']", "", str(s))
    if not re.fullmatch(r"\d[\d.,]*", s):
        return None
    m = re.fullmatch(r"(.*?)[.,](\d{1,2})", s)
    whole, part = (m.group(1), m.group(2).ljust(2, "0")) if m else (s, "00")
    whole = re.sub(r"[.,]", "", whole)
    return int(whole or 0) * 100 + int(part) if len(whole) <= 9 else None


NUMBER = re.compile(r"\d{1,3}(?:[ \u00a0\u202f'.,]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d{1,2})?(?!\d)")


def has_amount(text, amount):
    """Whether the amount (cents) is written in the text. A round amount counts only with its decimals or a currency."""
    for m in NUMBER.finditer(text):
        if cents(m.group()) != amount:
            continue
        around = text[max(0, m.start() - 5):m.end() + 5]
        if re.search(r"[.,]\d{2}$", m.group()) or re.search(r"[$€£¥]|\b[A-Z]{3}\b", around):
            return True
    return False


def plain(s):
    return "".join(c for c in unicodedata.normalize("NFKD", str(s)) if not unicodedata.combining(c)).lower()


# Words of a bank line that name no supplier.
NOISE = set("the and inc ltd llc gmbh sarl sas srl oue limited corp company payment purchase card paypal stripe sumup www com net org "
            "http https bill billing invoice subscription services service europe ireland international usd eur gbp".split())


def names(supplier):
    """The words that name the supplier in a bank line: "PAYPAL *CLOUDFLARE INC" gives ["cloudflare"]."""
    out = [w for w in re.findall(r"[a-z][a-z0-9]{2,}", plain(supplier)) if w not in NOISE]
    return list(dict.fromkeys(out))[:3]


SUPPLIERS = """# Where the suppliers keep their invoices, one per line: name, page, and the Google account when the site signs in with Google.
# Où les fournisseurs gardent leurs factures, un par ligne : nom, page, et le compte Google quand le site se connecte avec Google.
# Acme https://acme.com/billing name@example.com
"""


def suppliers(to):
    """The pages of invoices the owner wrote in <folder>/suppliers.txt, made at the first run, and the lines not understood."""
    path = os.path.join(to, "suppliers.txt")
    try:
        os.makedirs(to, exist_ok=True)
        with open(path, "x", encoding="utf-8") as f:
            f.write(SUPPLIERS)
    except FileExistsError:
        pass
    with open(path, encoding="utf-8-sig", errors="replace") as f:
        lines = [one_line(x, 600) for x in f.read(200_000).splitlines()]
    known, unread = [], []
    for line in lines:
        if not line or line.startswith("#"):
            continue
        words = line.split(" ")
        pages = [w for w in words if re.fullmatch(r"https://[a-z0-9.-]+\.[a-z]{2,24}(/\S*)?", w, re.I)]
        accounts = [w for w in words if re.fullmatch(r"[\w.%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}", w, re.I)]
        if len(pages) != 1 or len(accounts) > 1:
            unread.append(line[:120])
            continue
        # Its name, and the one its site carries: "dashboard.webshare.io" gives "webshare".
        said = " ".join(w for w in words if w not in pages + accounts)
        known.append({"names": {*names(said), *names(pages[0].split("/")[2].split(".")[-2])}, "page": pages[0],
                      **({"google": accounts[0].lower()} if accounts else {})})
    return known, unread


def site_of(supplier, known):
    """The page (and the Google account) of the supplier of a bank line, or None."""
    who = set(names(supplier))
    return next(({k: s[k] for k in ("page", "google") if k in s} for s in known if who & s["names"]), None)


def expenses(path):
    """The expenses the first step wrote, checked: an id the flow can name, a date, a supplier, an amount."""
    given = read_json(os.path.join(path, "expenses.json"))
    rows = given.get("expenses") if isinstance(given, dict) else None
    if not isinstance(rows, list) or len(rows) > 100:
        fail("The list of the expenses could not be read.", "La liste des dépenses n'a pas pu être lue.")
    out, seen = [], {}
    for n, x in enumerate(rows, 1):
        x = x if isinstance(x, dict) else {}
        date, supplier, amount = str(x.get("date") or ""), one_line(x.get("supplier"), 80), cents(str(x.get("amount") or "").lstrip("-"))
        currency = str(x.get("currency") or "").upper()
        if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])", date) or not supplier or not amount or not re.fullmatch(r"[A-Z]{3}", currency):
            fail(f"Expense {n} has no readable date, supplier, amount or currency.", f"La dépense {n} n'a pas de date, de fournisseur, de montant ou de devise lisible.")
        key = f"{date}|{plain(supplier)}|{amount}|{currency}"
        seen[key] = seen.get(key, 0) + 1
        out.append({"id": f"e{n}", "date": date, "supplier": supplier, "cents": amount, "currency": currency,
                    "key": key + (f"|{seen[key]}" if seen[key] > 1 else "")})
    return out


def label(x):
    return f"{x['date']} {x['supplier']} {x['cents'] // 100}.{x['cents'] % 100:02d} {x['currency']}"


# The text of a PDF with what macOS has (PDFKit, through osascript); the path is an argument, never part of the program.
JXA = """function run(argv) { ObjC.import("PDFKit"); const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(argv[0]));
  return d.isNil() ? "" : (ObjC.unwrap(d.string) || ""); }"""


def pdf_text(path):
    """The words of a PDF, or "" when it has none that can be read (a scan, a locked file)."""
    tries = []
    if shutil.which("pdftotext"):
        tries.append(["pdftotext", "-layout", "-enc", "UTF-8", path, "-"])
    if sys.platform == "darwin":
        tries.append(["/usr/bin/osascript", "-l", "JavaScript", "-e", JXA, path])
    for argv in tries:
        try:
            r = subprocess.run(argv, capture_output=True, timeout=60)
        except (OSError, subprocess.TimeoutExpired):
            continue
        text = r.stdout.decode("utf-8", "replace").strip()
        if r.returncode == 0 and text:
            return text[:200_000]
    return ""


def is_pdf(path):
    try:
        with open(path, "rb") as f:
            return b"%PDF-" in f.read(1024) and os.path.getsize(path) <= MAX_PDF
    except OSError:
        return False
