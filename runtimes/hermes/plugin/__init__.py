"""Alta link: the plugin the adapter `hermes` puts in each Hermes profile (alta-runtime-0.1 §3.7, §3.8).

  - it writes down facts of what happens (a turn that failed, a run that waits for a yes, an automation that ended, a
    skill an agent learned, a message an agent gave another), which the adapter's verb `events` gives to Alta;
  - it gives the agent the tool `agent_send`, to write to the other agents of its chart and read their answer;
  - it holds a message between agents back once the owner's cap of the day is reached.

It never writes down the words of a conversation, a tool's arguments or an error's text. It opens no network connection.
"""

import json
import os
import pathlib
import shutil
import subprocess
import sys

from .cap import held_back, recipient
from .facts import approval_fact, automation_fact, skill_fact, turn_fact
from .spool import Spool

HERE = pathlib.Path(__file__).resolve().parent
PROFILE = HERE.parents[1]
NAMED = PROFILE.parent.name == "profiles"
#: Hermes' home, and the agent of this profile (Alta calls Hermes' default profile `main`).
HOME = PROFILE.parents[1] if NAMED else PROFILE
AGENT = PROFILE.name if NAMED else "main"

VERSION = next(line.split(":", 1)[1].strip().strip('"') for line in (HERE / "plugin.yaml").read_text().splitlines() if line.startswith("version:"))
ANSWER_SECONDS = 30 * 60

SEND = {
    "name": "agent_send",
    "description": "Write to another agent of your team and get its answer. The other agent sees only this message: say who asks, what is needed, and everything it needs to know.",
    "parameters": {
        "type": "object",
        "properties": {
            "agent": {"type": "string", "description": "The id of the agent to write to."},
            "message": {"type": "string", "description": "The message."},
        },
        "required": ["agent", "message"],
    },
}


def peers():
    """The agents this one may write to: the other agents of its instance (RenderInput.instanceAgents)."""
    try:
        return [a for a in json.loads((PROFILE / "alta-peers.json").read_text())["agents"] if a != AGENT]
    except (OSError, ValueError, KeyError, TypeError):
        return []


def program():
    return shutil.which("hermes") or str(pathlib.Path.home() / ".local" / "bin" / "hermes")


def register(ctx):
    spool = Spool(HOME / "alta")
    # A command of Hermes loads its plugins too, for a moment: only the gateway, where the agents run, is a link.
    if "gateway" in sys.argv and "run" in sys.argv:
        spool.linked(AGENT, VERSION)

    def admit(to):
        """Counts one message from this agent to `to`; the reason it is held back, or None when it may go."""
        held = spool.message(AGENT, to, held_back)
        if held is None:
            return None
        whose = f"{to} reached its cap" if held["over"] == "agent" else "the space reached its cap"
        return f"Alta holds this message back: {whose} of {held['cap']} messages today. Do not try again today; tell the owner."

    def write(fact):
        if fact:
            spool.add(fact)

    def before_tool(tool_name="", args=None, **_kwargs):
        to = recipient(tool_name, args, AGENT)
        reason = admit(to) if to else None
        return {"action": "block", "message": reason} if reason else None

    def ended(**event):
        write(turn_fact(AGENT, event))
        write(automation_fact(AGENT, event, ctx.current_cron_execution()))

    def send(params, **_kwargs):
        to, text = str(params.get("agent") or ""), str(params.get("message") or "").strip()
        known = peers()
        if to not in known:
            return json.dumps({"ok": False, "error": f"{to or 'no agent'} is not an agent of this team. The agents: {', '.join(known) or 'none'}."})
        if not text:
            return json.dumps({"ok": False, "error": "the message is empty"})
        with spool.waiting(AGENT, to) as free:
            if not free:
                return json.dumps({"ok": False, "error": f"{to} already waits for an answer of yours: end your turn with that answer instead."})
            reason = admit(to)
            if reason:
                return json.dumps({"ok": False, "error": reason})
            command = [program(), "-p", to, "chat", "-Q", "--continue", f"Alta {AGENT}", "--create-if-missing", "--query-file", "-"]
            env = {**os.environ, "HERMES_HOME": str(HOME), "NO_COLOR": "1"}
            try:
                done = subprocess.run(command, input=f"Message from the agent {AGENT}:\n\n{text}", capture_output=True, text=True, timeout=ANSWER_SECONDS, env=env, check=False)
            except (OSError, subprocess.TimeoutExpired):
                return json.dumps({"ok": False, "error": f"{to} did not answer"})
        if done.returncode != 0:
            return json.dumps({"ok": False, "error": f"{to} did not answer"})
        return json.dumps({"ok": True, "answer": done.stdout.strip()[:16000]}, ensure_ascii=False)

    ctx.register_hook("pre_tool_call", before_tool)
    ctx.register_hook("on_session_end", ended)
    ctx.register_hook("on_skill_lifecycle", lambda **event: write(skill_fact(AGENT, event)))
    ctx.register_hook("on_human_input_request", lambda **event: write(approval_fact(AGENT, event, "approval.asked")))
    ctx.register_hook("on_human_input_resolved", lambda **event: write(approval_fact(AGENT, event, "approval.closed")))
    if peers():
        ctx.register_tool(name="agent_send", toolset="alta", schema=SEND, handler=send)
