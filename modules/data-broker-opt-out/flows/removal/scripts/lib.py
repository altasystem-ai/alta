"""What the scripts of the chart data-broker-opt-out share: the step's input, the chart's answers, the person the requests are
for, and the tracker (what was asked of each site, and what it answered). Python 3.9, standard library only. A flow is
copied alone onto the machine, so each flow of the chart carries its own copy of this file."""
import contextlib, csv, datetime, fcntl, hashlib, json, os, re, shutil, subprocess, sys, unicodedata
from urllib.parse import urlsplit

HOME = os.path.expanduser("~")
CHART = "data-broker-opt-out"
ID = re.compile(r"[a-z][a-z0-9-]{0,31}")
EMAIL = re.compile(r"[a-z0-9._%+'-]{1,64}@(?:[a-z0-9-]{1,63}\.)+[a-z]{2,24}")
# The mail servers of each provider: where the requests leave from (SMTP) and where the answers are read (IMAP).
MAIL = {
    "gmail": {"imap": "imap.gmail.com", "smtp": "smtp.gmail.com", "port": 465, "domains": ["gmail.com", "googlemail.com"], "mx": ["google.com", "googlemail.com"]},
    "icloud": {"imap": "imap.mail.me.com", "smtp": "smtp.mail.me.com", "port": 587, "domains": ["icloud.com", "me.com", "mac.com"], "mx": ["icloud.com"]},
    "fastmail": {"imap": "imap.fastmail.com", "smtp": "smtp.fastmail.com", "port": 465, "domains": ["fastmail.com"], "mx": ["messagingengine.com"]},
    "ovh": {"imap": "ssl0.ovh.net", "smtp": "ssl0.ovh.net", "port": 465, "domains": [], "mx": ["ovh.net"]},
    "ionos-fr": {"imap": "imap.ionos.fr", "smtp": "smtp.ionos.fr", "port": 465, "domains": [], "mx": ["ionos.fr"]},
    "ionos": {"imap": "imap.ionos.com", "smtp": "smtp.ionos.com", "port": 465, "domains": [], "mx": ["ionos.com"]},
    "zoho-eu": {"imap": "imap.zoho.eu", "smtp": "smtp.zoho.eu", "port": 465, "domains": [], "mx": ["zoho.eu"]},
    "zoho": {"imap": "imap.zoho.com", "smtp": "smtp.zoho.com", "port": 465, "domains": ["zoho.com"], "mx": ["zoho.com"]},
    "infomaniak": {"imap": "mail.infomaniak.com", "smtp": "mail.infomaniak.com", "port": 465, "domains": ["ik.me"], "mx": ["infomaniak.ch"]},
    "gandi": {"imap": "mail.gandi.net", "smtp": "mail.gandi.net", "port": 465, "domains": [], "mx": ["gandi.net"]},
}
# Services that companies hand their privacy requests to: a form or a confirmation may be on their pages.
SERVICES = {"onetrust.com", "trustarc.com", "saymine.io", "transcend.io", "datagrail.io", "securiti.ai", "ketch.com", "osano.com",
            "peopleconnect.us", "truyo.com", "wirewheel.io", "ethyca.com", "relyance.ai", "clarip.com", "zendesk.com", "freshdesk.com"}
TWO = {"co.uk", "org.uk", "gov.uk", "com.au", "net.au", "org.au", "co.nz", "co.jp", "com.br", "co.in", "co.za", "com.mx", "gc.ca", "gouv.qc.ca"}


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


def write_text(path, text):
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    tmp = path + ".tmp"
    with os.fdopen(os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8", newline="") as f:
        f.write(text)
    os.replace(tmp, path)


def write_json(path, value):
    write_text(path, json.dumps(value, ensure_ascii=False, indent=1))


def answer(name):
    """What the owner answered to a question of the chart, or "". Settings that cannot be read stop the step: they are not empty."""
    hook = os.path.join(HOME, ".local/bin/alta-hook")
    hook = hook if os.access(hook, os.X_OK) else shutil.which("alta-hook")
    why = "alta-hook is not installed"
    if hook:
        try:
            r = subprocess.run([hook, "param", CHART, name], capture_output=True, text=True, timeout=30)
            if r.returncode == 0:
                return r.stdout.strip()
            why = (r.stderr or r.stdout).strip()
        except (OSError, subprocess.TimeoutExpired) as e:
            why = str(e)
    fail(f"Alta OS could not read the settings of the chart: {why}", f"Alta OS n'a pas pu lire les réglages du chart : {why}")


def yes(name):
    return answer(name).lower() in ("true", "yes", "1", "on")


def one_line(s, most=200):
    s = "".join(c for c in str(s or "") if unicodedata.category(c) not in ("Cf", "Cc") or c in "\n\t")
    return re.sub(r"\s+", " ", s).strip()[:most]


def plain(s):
    return "".join(c for c in unicodedata.normalize("NFKD", str(s)) if not unicodedata.combining(c)).lower()


def address(s):
    s = str(s or "").strip().lower()
    return s if EMAIL.fullmatch(s) and ".." not in s else None


def host_of(url):
    """The host of an https address without a user or a port, or ""."""
    try:
        u = urlsplit(str(url))
        return (u.hostname or "").lower() if u.scheme == "https" and not u.username and u.port in (None, 443) else ""
    except ValueError:
        return ""


def site(host):
    """The registered part of a host: "optout.example.co.uk" gives "example.co.uk"."""
    parts = str(host or "").lower().strip(".").split(".")
    return ".".join(parts[-3:] if ".".join(parts[-2:]) in TWO else parts[-2:])


def theirs(s, host):
    """Whether a host is the site's own, its opt-out page's, or a service companies hand their requests to."""
    return bool(host) and site(host) in {site(s["domain"]), site(host_of(s["url"])), *SERVICES} - {""}


def folder():
    """The folder of the tracker: inside the home folder, never the home folder itself or a hidden one."""
    path = os.path.realpath(os.path.expanduser(answer("folder") or "~/Data removal"))
    home = os.path.realpath(HOME)
    if not path.startswith(home + os.sep) or os.path.relpath(path, home).split(os.sep)[0].startswith("."):
        fail("The folder must be a folder of the home folder.", "Le dossier doit être un dossier du dossier personnel.")
    return path


def person():
    """Who the requests are for: the only details a request may carry."""
    name, city, region = (one_line(answer(k), 80) for k in ("name", "city", "region"))
    mail, country = address(answer("email")), answer("country") or "us"
    if len(name.split()) < 2 or not city or not region:
        fail("The full name, the city and the state or region are needed: complete the settings of the chart.",
             "Le nom complet, la ville et l'État ou la région sont nécessaires : compléter les réglages du chart.")
    if not mail:
        fail("The email address of the requests is missing or is not one.", "L'adresse email des demandes manque ou n'en est pas une.")
    words = name.split()
    return {"name": name, "first_name": words[0], "last_name": words[-1], "email": mail, "city": city, "region": region, "country": country}


def mail_server(mail):
    """The provider of a mailbox: by its domain, else by the mail servers (MX) its own domain names."""
    domain = mail.split("@")[1]
    for p in MAIL.values():
        if domain in p["domains"]:
            return p
    try:
        r = subprocess.run([shutil.which("dig") or "/usr/bin/dig", "+short", "+time=5", "MX", domain], capture_output=True, text=True, timeout=30)
        for line in r.stdout.lower().splitlines():
            mx = line.split()[-1].rstrip(".") if line.split() else ""
            for p in MAIL.values():
                if any(mx == end or mx.endswith("." + end) for end in p["mx"]):
                    return p
    except (OSError, subprocess.TimeoutExpired):
        pass
    fail(f"The mail server of {domain} is not one this chart speaks to.", f"Le serveur mail de {domain} n'est pas de ceux que ce chart utilise.")


def password():
    p = re.sub(r"\s", "", os.environ.get("REMOVAL_MAILBOX_PASSWORD", ""))
    return p or fail("The app password of the mailbox is missing.", "Le mot de passe d'application de la boîte mail manque.")


def now():
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0)


def stamp():
    return now().isoformat()


def days(iso):
    """How many days ago, or None."""
    try:
        return (now() - datetime.datetime.fromisoformat(iso)).total_seconds() / 86400
    except (TypeError, ValueError):
        return None


# ---- The tracker ----
# A site's status: todo (nothing sent), batch (in the batch of a run), trying (its form is being filled in), sent (asked, no
# result yet), email (an emailed link or code is still to use), you (waits for the owner), confirmed, none (holds nothing),
# covered (another site's request covers it), declined, aside (left out).
STATUS = {"confirmed": ("Removed or suppressed, said by the site", "Retiré ou masqué, dit par le site"),
          "sent": ("Asked, no result yet", "Demandé, pas encore de résultat"),
          "email": ("Asked, an emailed link is still to be used", "Demandé, un lien reçu par email reste à utiliser"),
          "you": ("Left to do by hand", "À faire à la main"), "todo": ("To come", "À venir"),
          "none": ("No record found", "Aucune fiche trouvée"), "covered": ("Covered by another site's request", "Couvert par la demande d'un autre site"),
          "declined": ("Refused or unanswered", "Refusé ou sans réponse"), "aside": ("Left out", "Laissé de côté")}
SHOWN = 25


@contextlib.contextmanager
def tracker(to):
    """The tracker, held for one reader-writer at a time; saved, with the files people read, when the block ends well."""
    os.makedirs(to, mode=0o700, exist_ok=True)
    with open(os.path.join(to, ".tracker.lock"), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        path = os.path.join(to, ".tracker.json")
        t = read_json(path)
        if t is None and os.path.exists(path):
            fail("The tracker cannot be read: .tracker.json is damaged.", "Le suivi ne peut pas être lu : .tracker.json est abîmé.")
        t = t or {"sites": {}}
        yield t
        write_json(path, t)
        write_text(os.path.join(to, "report.md"), report(t))
        write_text(os.path.join(to, "tracker.csv"), table(t))


def put(s, status, why=None, **more):
    """Moves a site to a status; `why` is what people read about it, in the two languages."""
    s.pop("unsure", None)   # whether its last email left: any news of the site settles it
    s.update({"status": status, "at": stamp(), **more})
    if why:
        s["why"] = [one_line(why[0], 240), one_line(why[1], 240)]
    else:
        s.pop("why", None)


def order(s):
    return (s.get("priority", 3), s.get("rank", 9), plain(s["name"]))


def by_hand(t):
    return sorted((s for s in t["sites"].values() if s["status"] == "you"), key=order)


def report(t):
    sites = t["sites"].values()
    count = {k: sum(("todo" if s["status"] in ("batch", "trying") else s["status"]) == k for s in sites) for k in STATUS}
    out = ["# Data removal / Retrait des données", "", f"{stamp()[:10]} · {len(sites)} sites", ""]
    out += [f"- {en} / {fr}: {count[k]}" for k, (en, fr) in STATUS.items() if count[k]]
    hand = by_hand(t)
    if hand:
        out += ["", "# To do by hand / À faire à la main", "", "Once done, put an x between the brackets: the next run reads it. / Une fois fait, mettre un x entre les crochets : le prochain passage le lit.", ""]
        for s in hand[:SHOWN]:
            why = s.get("why") or ["", ""]
            out.append(f"- [ ] {s['name']}: {why[0]} / {why[1]} <{s.get('page') or s['url']}> `{s['id']}`")
        if len(hand) > SHOWN:
            out += ["", f"{len(hand) - SHOWN} more after these / {len(hand) - SHOWN} autres après ceux-ci"]
    doubt = sorted((s for s in sites if s["status"] == "sent" and s.get("unsure")), key=order)
    if doubt:
        out += ["", "# Emails that may not have left / Emails peut-être pas partis", "", "The mail server cut off without an answer. A reminder leaves after 45 days without news. / Le serveur mail a coupé sans répondre. Un rappel part après 45 jours sans nouvelles.", ""]
        out += [f"- {s['name']}" for s in doubt]
    shown = sorted((s for s in sites if s.get("found") == "listed"), key=order)
    if shown:
        out += ["", "# Where a record was seen / Où une fiche a été vue", ""]
        out += [f"- {s['name']}: {', '.join(s.get('shows', [])) or '?'} · {' / '.join(STATUS.get(s['status'], STATUS['todo']))}" for s in shown]
    return "\n".join(out) + "\n"


def table(t):
    import io
    f = io.StringIO()
    w = csv.writer(f)
    w.writerow(["Site", "Category", "Status", "Priority", "Found", "What it shows", "Listing", "Format", "Note", "Covered by", "Opt-out link", "Last updated"])
    # A spreadsheet runs a cell that starts with one of these signs.
    cell = lambda v: "'" + v if v[:1] in ("=", "+", "-", "@") else v
    for s in sorted(t["sites"].values(), key=order):
        w.writerow([cell(str(x or "")) for x in (s["name"], s["category"], s["status"], {1: "High", 2: "Medium"}.get(s.get("priority"), "Low"), s.get("found"), ", ".join(s.get("shows", [])),
                    s.get("listing"), s.get("route"), (s.get("why") or [""])[0], s.get("covered"), s["url"], s.get("at", "")[:10])])
    return f.getvalue()


def ticked(to, t):
    """The sites the owner ticked in report.md since it was written."""
    try:
        with open(os.path.join(to, "report.md"), encoding="utf-8") as f:
            ids = re.findall(r"^- \[[xX]\] .*`([a-z0-9-]{1,80})`\s*$", f.read(), re.M)
    except OSError:
        return []
    return [t["sites"][i] for i in ids if t["sites"].get(i, {}).get("status") == "you"]


def items(sites):
    """The list a flow runs a step over: ids it can name (32 characters), each once, and the site each one is."""
    out, names = [], {}
    for s in sites:
        i = s["id"]
        if not ID.fullmatch(i):
            i = "s" + hashlib.sha256(i.encode()).hexdigest()[:12]
        names[i] = s["id"]
        out.append({"id": i, "title": s["name"][:120]})
    return out, names
