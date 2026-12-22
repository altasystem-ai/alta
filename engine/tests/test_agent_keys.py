#!/usr/bin/env python3
"""What alta-bootstrap writes under [agents.<id>] of system.toml: one line per key, whatever was there, and no topic of
the group before when the Telegram group changes. Loads the script only (no step runs). Temp HOME only."""
import importlib.machinery
import importlib.util
import os
import sys
import tempfile
import tomllib

E = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
os.environ["HOME"] = home = tempfile.mkdtemp(prefix="alta-agent-keys.")
sys.dont_write_bytecode = True
_l = importlib.machinery.SourceFileLoader("boot", os.path.join(E, "scripts", "install", "alta-bootstrap"))
B = importlib.util.module_from_spec(importlib.util.spec_from_loader("boot", _l))
_l.exec_module(B)
fails = passes = 0


def t(name, ok, detail=""):
    global fails, passes
    passes += bool(ok)
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"\n    {detail}"))
    fails += not ok


def write(text):
    os.makedirs(os.path.dirname(B.config_path()), exist_ok=True)
    with open(B.config_path(), "w", encoding="utf-8") as f:
        f.write(text)


def read():
    with open(B.config_path(), encoding="utf-8") as f:
        text = f.read()
    try:
        return tomllib.loads(text), text
    except tomllib.TOMLDecodeError as e:
        return None, f"{e}\n{text}"


a, b = B.CORE_AGENTS[:2]
START = (f'telegram_group = "-1001"\n\n[agents.{a}]\n# my note\ntelegram_topic = 7\ndisplay_name = "A"\n\n'
         f'[agents.{b}]\ntelegram_topic = 8\n')

write(START)
B.write_agent_key(a, "telegram_topic", 21)
cfg, text = read()
t("a key already recorded is replaced, the other lines and tables kept",
  cfg and cfg["agents"][a] == {"telegram_topic": 21, "display_name": "A"} and cfg["agents"][b] == {"telegram_topic": 8}
  and "# my note" in text, text)

write(f'[agents.{a}]\ndisplay_name = "A"\n\n[agents.{b}]\ntelegram_topic = 8\n')
B.write_agent_key(a, "telegram_topic", 21)
cfg, text = read()
t("a key only another agent has is added to this one",
  cfg and cfg["agents"][a]["telegram_topic"] == 21 and cfg["agents"][b]["telegram_topic"] == 8, text)

# The file is written whole: a write that fails half way leaves the one before, and nothing next to it.
write(START)
real, d = os.replace, os.path.dirname(B.config_path())


def refuse(*_a, **_k):
    raise OSError("no")


os.replace = refuse
try:
    B.write_agent_key(a, "telegram_topic", 99)
    said = False
except OSError:
    said = True
finally:
    os.replace = real
t("a write that fails is said, and leaves the file before it", said and read()[1] == START and os.listdir(d) == ["system.toml"], os.listdir(d))
kept = os.path.join(home, "kept.toml")
os.rename(B.config_path(), kept)
os.symlink(kept, B.config_path())
B.write_agent_key(a, "telegram_topic", 21)
t("a linked system.toml stays a link, its file is 0600", os.path.islink(B.config_path()) and "= 21" in open(kept, encoding="utf-8").read()
  and os.stat(kept).st_mode & 0o777 == 0o600)
os.unlink(B.config_path())

write(START)
B.forget_topics("-1001", "-1001", {"cfg": B.load_config()})
t("the same group: its topics stay", read()[1] == START, read()[1])

ctx = {"cfg": B.load_config()}
B.forget_topics("-1001", "-1002", ctx)
B.write_agent_key(a, "telegram_topic", 31)   # what O8 does next, in the new group
cfg, text = read()
t("another group: the old topics are forgotten, the new one is recorded, the file still parses",
  cfg and not ctx["cfg"]["agents"][b]["telegram_topic"] and cfg["agents"][a]["telegram_topic"] == 31, text)

print(f"== {passes} passed, {fails} failed")
sys.exit(1 if fails else 0)
