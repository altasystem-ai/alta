#!/usr/bin/env python3
"""The core agents' automations, read two ways (lib/alta_chart.py): the engine block's wake list (`engine.wake.automations`,
by display title, or by key for a job another chart owns) and the chart's own declaration (`automations[]` and each
agent's `wake`, read by agent_automations()). Both must name the same automations, and each declaration must point at
the template alta-bootstrap step 6 creates (agents/<id>/automation/<file>.json, key alta:agent-<id>:<file>).

1. The repo: for every core agent, declared and engine lists agree; every template file is declared; agent() carries
   the declared list next to the old wake block.
2. A copy of agents/ with one declaration removed, or one wake title changed, disagrees (the check can fail).
Temp dirs only, offline. Usage: python3 engine/tests/test_core_agents_chart.py [ROOT]
"""
import glob
import json
import os
import re
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.realpath(__file__))
ENGINE = os.path.dirname(HERE)
ROOT = os.path.realpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(ENGINE)
sys.path.insert(0, os.path.join(ENGINE, "lib"))
import alta_chart  # noqa: E402

MODULE_KEY = re.compile(r"^alta:([a-z0-9][a-z0-9-]*):([a-z0-9][a-z0-9-]*)$")
passed, failed = [], []


def t(name, cond, detail=""):
    (passed if cond else failed).append(name)
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "\n  " + str(detail)[-1500:]))


def problems(agents_dir, aid):
    """Why the two lists of one agent disagree ([] when they agree)."""
    c = alta_chart.team(agents_dir) or {}
    a = next(x for x in c.get("agents") or [] if x.get("id") == aid)
    old = list(((a.get("engine") or {}).get("wake") or {}).get("automations") or [])
    new = alta_chart.agent_automations(agents_dir, aid)
    out = []
    titles = [x["title"] for x in new]
    for name in old:
        m = MODULE_KEY.match(name)
        if name in titles:
            continue
        if m and not m.group(1).startswith("agent-"):   # a job of another chart (alta-os's improve loop)
            if not os.path.isfile(os.path.join(ENGINE, "templates", "automations", m.group(1), m.group(2) + ".json")):
                out.append(f"{name}: no engine template")
            continue
        out.append(f"{name}: in engine.wake, not declared")
    for x in new:
        if x["title"] not in old:
            out.append(f"{x['chart_key']}: declared, not in engine.wake")
        p = os.path.join(agents_dir, x["template"])
        if not os.path.isfile(p):
            out.append(f"{x['chart_key']}: no template {x['template']}")
            continue
        with open(p, encoding="utf-8") as f:
            j = json.load(f)
        if j.get("displayName") != x["title"] or j.get("agentId") != aid:
            out.append(f"{x['chart_key']}: title or agent differs from {x['template']}")
    if sorted(a.get("wake") or []) != sorted(x["chart_key"] for x in new):
        out.append("wake keys differ from the declared automations")
    files = sorted(os.path.basename(p)[:-5] for p in glob.glob(os.path.join(agents_dir, aid, "automation", "*.json")))
    if files != sorted(x["key"].rsplit(":", 1)[1] for x in new):
        out.append(f"template files {files} are not all declared")
    return out


# 1. the repo
AG = os.path.join(ROOT, "agents")
ids = alta_chart.core_agents(AG)
t("repo: four core agents", ids == ["guardian", "operator", "reviewer", "architect"], ids)
for aid in ids:
    p = problems(AG, aid)
    t(f"repo: {aid}: declared automations and engine.wake name the same jobs", p == [], p)
    d = alta_chart.agent(AG, aid)
    t(f"repo: {aid}: agent() carries both lists", "wake" in d and isinstance(d.get("automations"), list)
      and [x["key"] for x in d["automations"]] == [x["key"] for x in alta_chart.agent_automations(AG, aid)], d.get("automations"))
keys = [x["key"] for aid in ids for x in alta_chart.agent_automations(AG, aid)]
t("repo: seven declared jobs with the keys of alta-bootstrap step 6",
  sorted(keys) == sorted(["alta:agent-guardian:night-plan", "alta:agent-guardian:over-budget", "alta:agent-operator:disk-cleanup",
                          "alta:agent-operator:pulse-anomaly", "alta:agent-reviewer:daily", "alta:agent-reviewer:weekly",
                          "alta:agent-reviewer:monthly"]), keys)

# 2. the check can fail
with tempfile.TemporaryDirectory() as tmp:
    for name, edit, aid in (
        ("a declaration removed", lambda c: c.__setitem__("automations", [a for a in c["automations"] if a["key"] != "reviewer-weekly"]), "reviewer"),
        ("a wake title changed", lambda c: c["agents"][0]["engine"]["wake"]["automations"].__setitem__(0, "Guardian · something else"), "guardian"),
        ("a wake key dropped", lambda c: c["agents"][1].__setitem__("wake", c["agents"][1]["wake"][:1]), "operator"),
    ):
        d = os.path.join(tmp, name.replace(" ", "-"))
        shutil.copytree(AG, d, symlinks=True)
        with open(os.path.join(d, "chart.json"), encoding="utf-8") as f:
            c = json.load(f)
        edit(c)
        with open(os.path.join(d, "chart.json"), "w", encoding="utf-8") as f:
            json.dump(c, f)
        t("refused: " + name, problems(d, aid) != [])

print(f"== core agents chart: {len(passed)} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
