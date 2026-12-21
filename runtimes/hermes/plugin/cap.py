"""The cap of messages between agents (alta-activity-0.1 §3), as the plugin holds it inside Hermes. The owner's caps and
what the engine already counted today come in limits.json (alta.limits/0.1, written by the adapter's verb `limits.set`);
the plugin adds the messages it saw since. No disk, no clock."""

import datetime
import re
import zoneinfo

LIMITS = "alta.limits/0.1"
ID = re.compile(r"^[a-z0-9][a-z0-9_-]{0,63}$")


def day_of(ms, tz):
    """The day (YYYY-MM-DD) of a time in a time zone."""
    try:
        zone = zoneinfo.ZoneInfo(tz)
    except (zoneinfo.ZoneInfoNotFoundError, ValueError, TypeError):
        zone = datetime.timezone.utc
    return datetime.datetime.fromtimestamp(ms / 1000, zone).date().isoformat()


def held_back(limits, seen, agent, now):
    """Why one more message to `agent` is held back now ({ over, cap, used }), or None when it may go. `seen`: the
    messages written down, { seq, at, agent }."""
    if not isinstance(limits, dict) or limits.get("schema") != LIMITS:
        return None  # nothing said by Alta yet: nothing is held
    tz = limits.get("tz")
    today = day_of(now, tz)
    counted = limits.get("day") == today
    space_of = lambda a: limits.get("spaces", {}).get(a, limits.get("rest"))
    used_before = limits.get("used", {}) if counted else {}
    mine = [m for m in seen if day_of(m["at"], tz) == today and not (counted and m["seq"] <= limits.get("seq", 0))]
    used = used_before.get("agents", {}).get(agent, 0) + sum(1 for m in mine if m["agent"] == agent)
    if used >= limits["perAgent"]:
        return {"over": "agent", "cap": limits["perAgent"], "used": used}
    space = space_of(agent)
    in_space = used_before.get("spaces", {}).get(space, 0) + sum(1 for m in mine if space_of(m["agent"]) == space)
    return {"over": "space", "cap": limits["perSpace"], "used": in_space} if in_space >= limits["perSpace"] else None


def recipient(tool, args, caller):
    """Who a call of one of Hermes' own tools gives work to, or None when it is no such tool. `agent_send` counts its own."""
    if tool == "delegate_task":
        return caller  # a helper: a copy of the agent itself
    if tool != "message_agent":
        return None
    target = (args or {}).get("target")
    target = target[0] if isinstance(target, list) and target else target
    named = str(target or "").lstrip("@").lower()
    return "main" if named in ("default", "hermes") else named if ID.match(named) else caller
