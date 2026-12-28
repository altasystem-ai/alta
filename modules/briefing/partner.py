#!/usr/bin/env python3
"""partner.py: a Telegram bot of its own, in one topic of a group, to reach the person who handles the business while the
owner is away.

Usage:
  partner.py connect        ask for the bot's token in a hidden field, check it, keep it in the system's secret store
  partner.py status         what is ready: the token, the group, the person
  partner.py read           take what the person wrote in the topic, and print their messages of the last 4 days
  partner.py send FILE      post the text of FILE in the topic

This bot is not a channel of the agent: no agent listens to it, and what is written there reaches one only as material of the
morning brief. Its place is given once by the owner, known by their numeric id (paired.json): their /start in a group with
topics, where the bot is an administrator. Written in a topic, it is that topic; else the bot makes one with its own name. The
person is known by their username (partner_telegram) the first time, when they are added or write there, then by their numeric
id alone. What anybody else writes, or writes elsewhere, is dropped and never shown.
They may answer through a bot of theirs, once they said themselves in the topic that it is: "my bot is @name_bot" ("mon bot"), or
those words in reply to one of its messages. That bot is then known by its numeric id, and only its numbered yes or no is kept.
No other bot is read. A message of theirs that starts with "brief" is a word for the owner: the next morning brief shows it.
Telegram gives a bot the messages of others when the owner turned on Bot-to-Bot Communication Mode for it
in BotFather and it is an administrator of the group.
Telegram keeps a message for a day: `read` runs morning and evening, and keeps the person's in inbox.jsonl.

Exit codes: 0 done; 1 Telegram did not take it; 2 bad arguments; 3 no token; 4 no group yet; 5 no answer in time (a
message may have left).
"""
import datetime as dt, getpass, json, os, re, shutil, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

HOME = Path.home()
HOOK = os.environ.get("ALTA_HOOK") or str(HOME / ".local/bin/alta-hook")
DIR = HOME / ".local/share/briefing/partner"
PLACE, WHO, INBOX, OFFSET = DIR / "place.json", DIR / "who.json", DIR / "inbox.jsonl", DIR / "offset"
PAIRED = HOME / ".local/state/alta/paired.json"
SERVICE, ACCOUNT = "ai.altasystem.briefing-partner-bot", "default"
SANDBOX = os.environ.get("ALTA_SANDBOX") == "1"
API = (SANDBOX and os.environ.get("ALTA_TELEGRAM_API")) or "https://api.telegram.org"
MAC = sys.platform == "darwin"
STORE = os.environ.get("ALTA_PLATFORM_SECURITY") or ("/usr/bin/security" if MAC else shutil.which("secret-tool") or "secret-tool")
MAX = 4000        # Telegram takes 4096 characters a message
HELLO = ("La connexion est faite. Pendant cette absence, les sujets de l'entreprise arrivent dans ce sujet, le soir au plus. "
         "Quand une ligne demande s'il faut prévenir, répondre par son numéro et oui ou non. "
         "Un message qui commence par « brief : » est montré tel quel dans le prochain brief du matin.\n\n"
         "The connection is made. During this absence, the matters of the business come in this topic, in the evening at most. "
         "When a line asks whether to tell, answer with its number and yes or no. "
         "A message that starts with \"brief:\" is shown as it is in the next morning brief.")


FOR_OWNER = re.compile(r"\s*brief\b", re.I)
OWN_BOT = re.compile(r"\b(?:my|mon) (?:own )?bot\b", re.I)
BOT_NAME = re.compile(r"@([A-Za-z][A-Za-z0-9_]{1,28}bot)\b", re.I)
VERDICT = re.compile(r"(?<!\d)(\d{1,2})\s*[).:,=-]*\s*(yes|no|oui|non)\b", re.I)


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
            raise Failed(4, "the bot is no longer in the group, or may not write there") from None
        raise Failed(1, f"Telegram refused ({e.code})") from None
    except (OSError, ValueError, KeyError):
        raise Failed(5, "Telegram did not answer") from None


def username():
    return param("partner_telegram").lstrip("@").casefold()


def person():
    """Who was recognised, as long as the settings still name them."""
    who = load(WHO)
    return who if who and username() and who.get("username") == username() else None


def owner():
    try:
        return int(load(PAIRED)["telegram"]["who"])
    except (TypeError, KeyError, ValueError):
        return None


def settle(tok, m):
    """The owner's /start in a group with topics says where the bot writes."""
    chat, sender = m.get("chat") or {}, m.get("from") or {}
    if not (chat.get("is_forum") and sender.get("id") == owner() and (m.get("text") or "").startswith("/start")):
        return
    topic = m.get("message_thread_id") if m.get("is_topic_message") else None
    if not topic:
        name = call(tok, "getMe")["first_name"][:128]
        topic = call(tok, "createForumTopic", chat_id=chat["id"], name=name)["message_thread_id"]
    private(PLACE, json.dumps({"chat": chat["id"], "topic": topic}) + "\n")
    call(tok, "sendMessage", chat_id=chat["id"], message_thread_id=topic, text=HELLO)


def meet(m):
    """The person, seen by their username in the group: from now on, their id."""
    for u in [m.get("from") or {}, *(m.get("new_chat_members") or [])]:
        if not person() and not u.get("is_bot") and (u.get("username") or "").casefold() == username():
            private(WHO, json.dumps({"id": u["id"], "username": username()}) + "\n")


def their_bot(who, m):
    """The person says which bot is theirs; its first message gives the id that counts from then on. Gives who they are now."""
    said, by, about = m.get("text") or "", m.get("from") or {}, (m.get("reply_to_message") or {}).get("from") or {}
    bot = who.get("bot")
    if by.get("id") == who["id"] and OWN_BOT.search(said):
        name = BOT_NAME.search(said)
        if name:
            bot = {"username": name[1].casefold()}
        elif about.get("is_bot"):
            bot = {"id": about["id"], "username": (about.get("username") or "").casefold()}
    elif bot and "id" not in bot and by.get("is_bot") and (by.get("username") or "").casefold() == bot["username"]:
        bot = {**bot, "id": by["id"]}
    if bot == who.get("bot"):
        return who
    who = {**who, "bot": bot}
    private(WHO, json.dumps(who) + "\n")
    return who


def pull(tok):
    """Keep what the person wrote in the topic and forget the rest. The next call tells Telegram that these are taken."""
    if not username():
        raise Failed(2, "no Telegram username is given (partner_telegram)")
    after = load(OFFSET) or 0
    while True:
        batch = call(tok, "getUpdates", offset=after, limit=100, allowed_updates=["message"])
        for u in batch:
            m = u.get("message") or {}
            chat = (m.get("chat") or {}).get("id")
            if not load(PLACE):
                settle(tok, m)
            place = load(PLACE)
            if place and chat == place["chat"]:
                meet(m)
                who = person()
                here = who and m.get("message_thread_id") == place["topic"] and not m.get("new_chat_members")
                if here:
                    who = their_bot(who, m)
                by = (m.get("from") or {}).get("id")
                text = m.get("text") or m.get("caption") or "(something other than text: it was not read)"
                if here and by != who["id"]:
                    # Of their bot, the verdicts alone: the rest is the text of a program, and could be an instruction.
                    text = ", ".join(f"{n} {word.lower()}" for n, word in VERDICT.findall(text)) if by == (who.get("bot") or {}).get("id") else ""
                if here and by and text:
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
    # Another bot has its own count of messages, and its place is to be given again.
    for path in (OFFSET, PLACE):
        path.unlink(missing_ok=True)
    print(f"CONNECTED https://t.me/{bot['username']}")


def status(_):
    tok = token()
    bot = call(tok, "getMe")
    pull(tok)
    print(f"BOT https://t.me/{bot['username']}")
    print("GROUP known" if load(PLACE) else "GROUP missing: the owner writes /start in a group with topics where the bot is an administrator")
    if person() and person().get("bot"):
        print("THEIR BOT known" if "id" in person()["bot"] else "THEIR BOT named, not heard yet")
    print("PERSON known" if person() else "PERSON not seen in the group yet")


def read(_):
    try:
        pull(token())
    except Failed as e:
        # Telegram is busy with another reader, or away: what is kept already is still read. Its absence is said, not hidden.
        if e.code not in (1, 5) or not INBOX.exists():
            raise
        print(f"(kept before: {e}, so a message of the last hours may be missing)")
    if not load(PLACE):
        raise Failed(4, "the bot has no group yet")
    since = dt.datetime.now().timestamp() - 4 * 86400
    lines = [json.loads(x) for x in INBOX.read_text(encoding="utf-8").splitlines()] if INBOX.exists() else []
    lines = [x for x in lines if x["at"] >= since]
    for x in lines:
        about = f" (about: {' '.join(x['to'].split())})" if x["to"] else ""
        about += " FOR THE OWNER" if FOR_OWNER.match(x["text"]) else ""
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
    place = load(PLACE)
    if not place:
        raise Failed(4, "the bot has no group yet")
    parts = [""]
    for line in text.splitlines():
        for cut in [line[i:i + MAX] for i in range(0, max(len(line), 1), MAX)]:
            if len(parts[-1]) + len(cut) + 1 > MAX:
                parts.append("")
            parts[-1] += cut + "\n"
    for part in parts:
        if part.strip():
            call(tok, "sendMessage", chat_id=place["chat"], message_thread_id=place["topic"], text=part.strip(), link_preview_options={"is_disabled": True})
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
