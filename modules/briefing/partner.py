#!/usr/bin/env python3
"""partner.py: a Telegram bot of its own to reach the person who handles the business while the owner is away.

Usage:
  partner.py connect        ask for the bot's token in a hidden field, check it, keep it in the system's secret store
  partner.py status         what is ready: the token, the person
  partner.py read           take what the person wrote, and print their messages of the last 4 days
  partner.py send FILE      send the text of FILE to the person

This bot is not a channel of the agent: no agent answers there and nothing written to it reaches one but as material of the
morning brief. Telegram lets a bot write only to someone who opened it, so the person opens t.me/<bot> first. They are known by their
username (partner_telegram) the first time, then by their numeric id alone; what anybody else writes is dropped unread.
Telegram keeps a message for a day: `read` runs morning and evening, and keeps the person's in inbox.jsonl.

Exit codes: 0 done; 1 Telegram did not take it; 2 bad arguments; 3 no token; 4 the person has not opened the bot yet;
5 no answer in time (a message may have left).
"""
import datetime as dt, getpass, json, os, shutil, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

HOME = Path.home()
HOOK = os.environ.get("ALTA_HOOK") or str(HOME / ".local/bin/alta-hook")
DIR = HOME / ".local/share/briefing/partner"
WHO, INBOX, OFFSET = DIR / "who.json", DIR / "inbox.jsonl", DIR / "offset"
SERVICE, ACCOUNT = "ai.altasystem.briefing-partner-bot", "default"
SANDBOX = os.environ.get("ALTA_SANDBOX") == "1"
API = (SANDBOX and os.environ.get("ALTA_TELEGRAM_API")) or "https://api.telegram.org"
MAC = sys.platform == "darwin"
STORE = os.environ.get("ALTA_PLATFORM_SECURITY") or ("/usr/bin/security" if MAC else shutil.which("secret-tool") or "secret-tool")
MAX = 4000        # Telegram takes 4096 characters a message
HELLO = ("La connexion est faite. Pendant cette absence, les sujets de l'entreprise arrivent ici, le soir au plus. "
         "Quand une ligne demande s'il faut prévenir, répondre par son numéro et oui ou non.\n\n"
         "The connection is made. During this absence, the matters of the business come here, in the evening at most. "
         "When a line asks whether to tell, answer with its number and yes or no.")


class Failed(Exception):
    def __init__(self, code, why):
        super().__init__(why)
        self.code = code


def param(name):
    try:
        r = subprocess.run([HOOK, "param", "briefing", name], capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired):
        return ""
    return r.stdout.strip() if r.returncode == 0 else ""


def private(path, text, append=False):
    """Written for the owner alone, and whole: a file cut half way would lose who the person is."""
    os.umask(0o077)
    DIR.mkdir(parents=True, exist_ok=True)
    if append:
        with path.open("a", encoding="utf-8") as f:
            f.write(text)
        return
    tmp = path.with_name(path.name + ".new")
    tmp.write_text(text, encoding="utf-8")
    tmp.replace(path)


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def token():
    args = (["find-generic-password", "-s", SERVICE, "-a", ACCOUNT, "-w"] if MAC
            else ["lookup", "service", SERVICE, "account", ACCOUNT])
    try:
        r = subprocess.run([STORE, *args], capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.TimeoutExpired):
        raise Failed(3, "the secret store does not answer") from None
    if r.returncode or not r.stdout.strip():
        raise Failed(3, "the bot is not connected: partner.py connect")
    return r.stdout.strip()


def keep(value):
    """The token goes to the store by stdin, never in the arguments of a program."""
    if MAC:
        cmd, said = [STORE, "-i"], f'add-generic-password -U -s {SERVICE} -a {ACCOUNT} -l "Alta: the partner\'s bot" -w {value}\n'
    else:
        cmd, said = [STORE, "store", "--label", "Alta: the partner's bot", "service", SERVICE, "account", ACCOUNT], value
    r = subprocess.run(cmd, input=said, capture_output=True, text=True, timeout=60)
    if r.returncode or token() != value:
        raise Failed(1, "the secret store did not keep the token")


def call(tok, method, timeout=30, **body):
    """One call to Telegram. The token is in the address, so no error of the network is ever printed as it is."""
    req = urllib.request.Request(f"{API}/bot{tok}/{method}", json.dumps(body).encode(), {"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.load(r)["result"]
    except urllib.error.HTTPError as e:
        if e.code in (401, 404):
            raise Failed(3, "Telegram does not accept the bot's token") from None
        if e.code == 403:
            raise Failed(4, "the person closed the bot or has not opened it") from None
        raise Failed(1, f"Telegram refused ({e.code})") from None
    except (OSError, ValueError, KeyError):
        raise Failed(5, "Telegram did not answer") from None


def username():
    return param("partner_telegram").lstrip("@").casefold()


def person():
    """Who was recognised, as long as the settings still name them."""
    who = load(WHO)
    return who if who and username() and who.get("username") == username() else None


def pull(tok):
    """Keep what the person wrote and forget the rest. The next call tells Telegram that these are taken."""
    if not username():
        raise Failed(2, "no Telegram username is given (partner_telegram)")
    after = load(OFFSET) or 0
    while True:
        batch = call(tok, "getUpdates", offset=after, limit=100, allowed_updates=["message"])
        for u in batch:
            m = u.get("message") or {}
            sender, chat = m.get("from") or {}, m.get("chat") or {}
            who = person()
            if chat.get("type") == "private" and not sender.get("is_bot"):
                if not who and (sender.get("username") or "").casefold() == username():
                    who = {"id": sender["id"], "username": username()}
                    private(WHO, json.dumps(who) + "\n")
                    call(tok, "sendMessage", chat_id=who["id"], text=HELLO)
                if who and sender.get("id") == who["id"]:
                    text = m.get("text") or m.get("caption") or "(something other than text: it was not read)"
                    if not text.startswith("/start"):
                        line = {"at": m.get("date", 0), "text": text[:4096], "to": ((m.get("reply_to_message") or {}).get("text") or "")[:300]}
                        private(INBOX, json.dumps(line, ensure_ascii=False) + "\n", append=True)
            after = u["update_id"] + 1
            private(OFFSET, f"{after}\n")
        if len(batch) < 100:
            break
    if after:
        call(tok, "getUpdates", offset=after, limit=1, allowed_updates=["message"])


def connect(_):
    if sys.stdin.isatty():
        value = getpass.getpass("Token of the bot, given by BotFather (hidden): ")
    elif MAC and not SANDBOX:
        ask = ('display dialog "Telegram: the token that BotFather gave for this bot.\nTelegram : le jeton donné par BotFather pour ce bot." '
               'default answer "" with title "Alta" with hidden answer buttons {"Cancel", "OK"} default button "OK" cancel button "Cancel"')
        r = subprocess.run(["osascript", "-e", "tell me to activate", "-e", ask, "-e", "text returned of result"], capture_output=True, text=True)
        value = r.stdout
    else:
        value = sys.stdin.readline()
    value = value.strip()
    head, _, tail = value.partition(":")
    if not (head.isdigit() and len(tail) >= 20 and tail.replace("-", "").replace("_", "").isalnum()):
        raise Failed(2, "this is not a bot's token: nothing is kept")
    bot = call(value, "getMe")
    keep(value)
    # Another bot has its own count of messages.
    OFFSET.unlink(missing_ok=True)
    print(f"CONNECTED https://t.me/{bot['username']}")


def status(_):
    bot = call(token(), "getMe")
    print(f"BOT https://t.me/{bot['username']}")
    print("PERSON known" if person() else "PERSON has not opened the bot yet")


def read(_):
    pull(token())
    if not person():
        raise Failed(4, "the person has not opened the bot yet")
    since = dt.datetime.now().timestamp() - 4 * 86400
    lines = [json.loads(x) for x in INBOX.read_text(encoding="utf-8").splitlines()] if INBOX.exists() else []
    lines = [x for x in lines if x["at"] >= since]
    for x in lines:
        about = f" (about: {' '.join(x['to'].split())})" if x["to"] else ""
        print(f"- {dt.datetime.fromtimestamp(x['at']):%Y-%m-%d %H:%M}{about}: {' '.join(x['text'].split())}")
    if not lines:
        print("none")


def send(args):
    try:
        text = Path(args[0]).read_text(encoding="utf-8").strip()
    except (IndexError, OSError, UnicodeDecodeError):
        raise Failed(2, "send takes a file of text") from None
    if not text:
        raise Failed(2, "the file is empty")
    tok = token()
    pull(tok)
    who = person()
    if not who:
        raise Failed(4, "the person has not opened the bot yet")
    parts = [""]
    for line in text.splitlines():
        for cut in [line[i:i + MAX] for i in range(0, max(len(line), 1), MAX)]:
            if len(parts[-1]) + len(cut) + 1 > MAX:
                parts.append("")
            parts[-1] += cut + "\n"
    for part in parts:
        if part.strip():
            call(tok, "sendMessage", chat_id=who["id"], text=part.strip(), link_preview_options={"is_disabled": True})
    print("SENT")


if __name__ == "__main__":
    do = {"connect": connect, "status": status, "read": read, "send": send}.get(sys.argv[1] if len(sys.argv) > 1 else "")
    if not do:
        print(__doc__, file=sys.stderr)
        sys.exit(2)
    try:
        do(sys.argv[2:])
    except Failed as e:
        print(f"partner.py: {e}", file=sys.stderr)
        sys.exit(e.code)
