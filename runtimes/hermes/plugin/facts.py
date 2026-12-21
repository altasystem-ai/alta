"""What the plugin writes down of Hermes' own hooks: facts only (who, how it ended), never the words of a conversation,
a command, an error's text or a person's address. An event in, a fact or None out: the facts of alta-runtime-0.1 §3.7."""

import re

LIMIT = {"billing", "rate_limit"}
SIGNED_OUT = {"auth", "auth_permanent"}
NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$")
ALTA_JOB = re.compile(r"^alta:[a-z0-9-]+:([a-z][a-z0-9-]{0,63})(:once)?$")
CHANGED = {"created", "patched", "edited", "restored"}


def turn_fact(agent, event):
    """A turn that ended badly, after Hermes' own retries and fallbacks."""
    if not event.get("failed") or event.get("interrupted"):
        return None
    why = event.get("failure_class")
    return {"name": "turn.failed", "agent": agent, "reason": "limit" if why in LIMIT else "signed-out" if why in SIGNED_OUT else "error"}


def automation_fact(agent, event, execution):
    """A run of a scheduled job that ended. Its name is the automation's key, else Hermes' id, as in `observe`."""
    if execution is None or event.get("platform") != "cron":
        return None
    named = ALTA_JOB.match(execution.job_name or "")
    done = bool(event.get("completed")) and not event.get("failed") and not event.get("interrupted")
    return {"name": "automation.ended", "automation": named.group(1) if named else execution.job_id, "agent": agent, "status": "done" if done else "failed"}


def skill_fact(agent, event):
    """A skill an agent wrote, changed or put away on its own: its name, never its text."""
    skill, action = event.get("skill_name") or "", event.get("action")
    if event.get("provenance") not in ("local", "agent_created") or not re.match(r"^[a-z0-9][a-z0-9-]{0,62}$", skill):
        return None
    if action == "archived":
        return {"name": "skill.changed", "agent": agent, "skill": skill, "removed": True}
    return {"name": "skill.changed", "agent": agent, "skill": skill} if action in CHANGED else None


def approval_fact(agent, event, name):
    """A run that waits for the owner's yes before a command, or no longer does."""
    asked = str(event.get("request_id") or "")
    if event.get("kind") != "approval" or not NAME.match(asked):
        return None
    fact = {"name": name, "agent": agent, "approval": asked}
    if event.get("session_id"):
        fact["session"] = str(event["session_id"])
    return fact
