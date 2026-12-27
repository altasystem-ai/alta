"""alta_own_work: what the engine's agents do on their own, paused while the AI of this computer is too slow for it.

A model of this computer answers one request at a time. On a computer it does not suit (the need `local_slow`, kept with
--slow keep), an automation that asks it something holds back, for tens of minutes, the answer a person waits for. So
the engine's own automations are paused then, except those that carry out a task the owner gave. The automations of the
charts the owner chose are left as they are.

The file says why they are off and which ones Alta paused: the app shows it, and they are turned on again once the AI
is another one (the part mind; else the guard's repair, `alta-bootstrap automations repair`). One the owner turned off
is not in it, and is never turned on.
"""
import json
import os

PATH = os.path.join(os.path.expanduser("~"), ".local", "state", "alta", "bootstrap", "paused-automations.json")
ASKED = ("alta:task-board:dispatcher",)   # it starts only on a task the owner gave


def paused():
    """The keys of the automations paused, or None when none is to be."""
    try:
        with open(PATH, encoding="utf-8") as f:
            return [k for k in json.load(f)["keys"] if isinstance(k, str)]
    except (OSError, ValueError, KeyError, TypeError):
        return None


def pause(keys):
    """Adds keys to those paused; with none, the ones made later stay off."""
    os.makedirs(os.path.dirname(PATH), exist_ok=True)
    with open(PATH + ".tmp", "w", encoding="utf-8") as f:
        json.dump({"reason": "slow-ai", "keys": sorted({*(paused() or []), *keys})}, f)
    os.replace(PATH + ".tmp", PATH)


def over():
    if os.path.exists(PATH):
        os.unlink(PATH)


def own(job):
    """An automation of the engine that asks its AI something nobody asked for."""
    key = job.get("declarationKey") or ""
    return key.startswith("alta:") and key not in ASKED
