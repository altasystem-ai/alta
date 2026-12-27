"""alta_brain_server: whether the memory's shared server (ai.altasystem.gbrain-mcp, `gbrain serve --http`) answers.

Loaded is not enough: a server that is still starting, or that stops as it starts, is loaded too. A port that opens is
not enough either: GBrain also listens when it cannot open the brain, and answers 503. So: GET /health is a 200.

Test knobs: ALTA_GBRAIN_URL (default http://127.0.0.1:3131), ALTA_GBRAIN_WAIT (seconds, 180).
Python 3.9 compatible.
"""
import os
import time
import urllib.request

import alta_platform as P

NO_ANSWER = "the memory's server does not answer on 127.0.0.1:3131: run this step again"


def answers():
    try:
        with urllib.request.urlopen((os.environ.get("ALTA_GBRAIN_URL") or "http://127.0.0.1:3131") + "/health", timeout=3) as r:
            return r.status == 200
    except (OSError, ValueError):   # refused, late, a 503, or no HTTP
        return False


def wait(say=None):
    """True once it answers, False after ALTA_GBRAIN_WAIT. A container starts it later: nothing to wait for."""
    if getattr(P, "CONTAINER", False) or answers():
        return True
    if say:
        say("waiting for the memory's server to answer")
    end = time.monotonic() + float(os.environ.get("ALTA_GBRAIN_WAIT") or 180)
    while time.monotonic() < end:
        time.sleep(0.5)
        if answers():
            return True
    return False
