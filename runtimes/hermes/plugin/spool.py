"""The plugin's own folder in Hermes' home, `~/.hermes/alta/` (mode 700, files 600), shared by the plugin of every
profile:

  events.jsonl        the facts, one per line, newest last, each with a number that only grows (`seq`); turned over at
                      1 MB (events.1.jsonl, one older file kept)
  seq                 the last number given; locked while a fact is written
  limits.json         Alta's caps (cap.py), written by the adapter
  link/<agent>.json   the plugin of that agent, loaded: { version, pid, at }

The adapter reads the facts and the links, and writes the caps. A write that fails never reaches Hermes' turn."""

import contextlib
import datetime
import fcntl
import json
import os
import sys
import time
import types

MAX = 1024 * 1024
TWO_DAYS = 48 * 3600 * 1000


def _shared():
    """One table for the plugins of every profile: Hermes loads each on its own, in one process."""
    table = sys.modules.setdefault("_alta_link_waiting", types.ModuleType("_alta_link_waiting"))
    return table.__dict__.setdefault("waiting", [])


class Spool:
    def __init__(self, folder):
        self.folder = folder

    def _open(self, name, flags):
        self.folder.mkdir(mode=0o700, parents=True, exist_ok=True)
        return os.fdopen(os.open(self.folder / name, flags | os.O_CREAT, 0o600), "r+")

    def _all(self):
        facts = []
        for name in ("events.1.jsonl", "events.jsonl"):
            try:
                lines = (self.folder / name).read_text().splitlines()
            except OSError:
                continue
            for line in lines:
                with contextlib.suppress(ValueError):
                    facts.append(json.loads(line))
        return facts

    @contextlib.contextmanager
    def _locked(self):
        """Gives the function that writes a fact and answers its number; one writer at a time, in any process."""
        with self._open("seq", os.O_RDWR) as numbers:
            fcntl.flock(numbers, fcntl.LOCK_EX)

            def put(fact, now):
                numbers.seek(0)
                last = numbers.read().strip()
                seq = max(int(last) + 1 if last.isdigit() else 0, now * 1000)
                numbers.seek(0)
                numbers.write(str(seq))
                numbers.truncate()
                numbers.flush()
                events = self.folder / "events.jsonl"
                if events.exists() and events.stat().st_size > MAX:
                    events.replace(self.folder / "events.1.jsonl")
                with os.fdopen(os.open(events, os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o600), "a") as out:
                    out.write(json.dumps({"seq": seq, "at": now, **fact}) + "\n")

            yield put

    def add(self, fact):
        with contextlib.suppress(OSError), self._locked() as put:
            put(fact, int(time.time() * 1000))

    def message(self, sender, to, held_back):
        """Writes a message from an agent to another down, or that it was held back; answers why, or None."""
        now = int(time.time() * 1000)
        with contextlib.suppress(OSError), self._locked() as put:
            seen = [f for f in self._all() if f.get("name") == "agent.messaged" and now - f["at"] < TWO_DAYS]
            held = held_back(self._limits(), seen, to, now)
            put({"name": "agent.capped", "agent": to, "from": sender, **held} if held else {"name": "agent.messaged", "agent": to, "from": sender}, now)
            return held
        return None

    def _limits(self):
        try:
            return json.loads((self.folder / "limits.json").read_text())
        except (OSError, ValueError):
            return None

    def linked(self, agent, version):
        with contextlib.suppress(OSError):
            (self.folder / "link").mkdir(mode=0o700, parents=True, exist_ok=True)
            with os.fdopen(os.open(self.folder / "link" / f"{agent}.json", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as out:
                out.write(json.dumps({"version": version, "pid": os.getpid(), "at": datetime.datetime.now(datetime.timezone.utc).isoformat()}) + "\n")

    @contextlib.contextmanager
    def waiting(self, sender, to):
        """While an agent waits for another's answer. False when that agent already waits, by itself or through others,
        for the sender: the two would wait for each other for ever."""
        table = _shared()
        reached, left = set(), [to]
        while left:
            agent = left.pop()
            if agent not in reached:
                reached.add(agent)
                left += [b for a, b in list(table) if a == agent]
        if sender in reached:
            yield False
            return
        table.append((sender, to))
        try:
            yield True
        finally:
            table.remove((sender, to))
