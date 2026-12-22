"""alta_agent_repo: an owner's custom agent repo (~/alta_system/agents/<owner>-<domain>/) read as an Agent Chart.

A custom agent with a repo of its own is a chart (docs/standards/alta-chart-0.1.md) of kind `agent`: <repo>/chart.json,
the definition files in <repo>/agents/<agent id>/ (SOUL.md, IDENTITY.md, AGENTS.md...), skills in <repo>/skills/<name>/.
Its chart's `privacy` says who may see it: `personal` (the default, also when absent: the owner's own repo, kept
private, R-019, R-059) or `shareable` (it may be published: the private keyword list applies to it, its automations are
exported as they are, and its hosted repo may be public).

  read(repo)                 {"chart", "id", "owner", "domain", "workspace", "files": [(src rel, dst rel)], "instance"}
                             of its one agent; AgentRepoError when chart.json is missing, not JSON or not such a chart
  find(root, target)         the repo of `target` (a repo folder, a folder name under root, or an agent id), or None
  repos(root)                [repo folder] of every custom agent repo under root (those holding a chart.json)
  privacy(chart)             "personal" or "shareable" of a parsed chart (absent or anything else: "personal")
  scaffold(repo, id, display)   writes the chart and its three definition files of a new repo (agent-sync.sh --init)

CLI (shell callers, Python 3.9, standard library only):
  alta_agent_repo.py meta <repo>          id, owner, domain, workspace, number of files, then one "src<TAB>dst" per
                                          file, then the instance globs; exit 1 with the reason on stderr
  alta_agent_repo.py find <root> <target> the repo folder; exit 1 when none
  alta_agent_repo.py privacy <repo>       personal or shareable; exit 1 with the reason on stderr
  alta_agent_repo.py scaffold <repo> <agent id> [<display name>]
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alta_runtime  # noqa: E402

CHART = "chart.json"
SCHEMA = "alta.chart/0.1"
DEFAULT_FILES = ("SOUL.md", "IDENTITY.md", "AGENTS.md")


class AgentRepoError(ValueError):
    pass


def _load(repo):
    p = os.path.join(repo, CHART)
    if not os.path.isfile(p):
        raise AgentRepoError(f"{p} missing")
    try:
        with open(p, encoding="utf-8") as f:
            c = json.load(f)
    except (OSError, ValueError) as e:
        raise AgentRepoError(f"{p} does not parse: {e}")
    if not isinstance(c, dict) or c.get("schema") != SCHEMA or c.get("kind") != "agent":
        raise AgentRepoError(f"{p} is not an {SCHEMA} chart of kind agent")
    agents = c.get("agents")
    if not isinstance(agents, list) or len(agents) != 1 or not isinstance(agents[0], dict) or not agents[0].get("id"):
        raise AgentRepoError(f"{p} needs exactly one agent with an id")
    return c


def privacy(c):
    """A chart's privacy: "shareable" only when it says so; absent (or anything else) is "personal"."""
    return "shareable" if isinstance(c, dict) and c.get("privacy") == "shareable" else "personal"


def read(repo):
    c = _load(repo)
    a = c["agents"][0]
    aid = str(a["id"])
    files = a.get("files") if isinstance(a.get("files"), list) else list(DEFAULT_FILES)
    inst = a.get("instance") if isinstance(a.get("instance"), list) else []
    return {"chart": c.get("id"), "id": aid, "owner": str(c.get("author") or ""), "domain": str(a.get("domain") or ""),
            "workspace": alta_runtime.runtime_path("workspace-" + aid),
            "files": [(f"agents/{aid}/{f}", f) for f in files if isinstance(f, str)],
            "instance": [g for g in inst if isinstance(g, str)], "privacy": privacy(c)}


def repos(root):
    if not os.path.isdir(root):
        return []
    return [os.path.join(root, d) for d in sorted(os.listdir(root))
            if not d.startswith(".") and os.path.isfile(os.path.join(root, d, CHART))]


def find(root, target):
    if os.path.isfile(os.path.join(target, CHART)):
        return os.path.realpath(target)
    if "/" not in target and os.path.isfile(os.path.join(root, target, CHART)):
        return os.path.join(root, target)
    for r in repos(root):
        try:
            if read(r)["id"] == target:
                return r
        except AgentRepoError:
            continue
    return None


def chart_for(name, aid, display):
    """The chart a new custom agent repo <owner>-<domain> gets. It passes `alta lint` (the source pin is a placeholder
    until the repo is pushed and packaged: a warning, not an error)."""
    owner, domain = name.split("-", 1)
    display = display or aid
    return {
        "schema": SCHEMA, "id": name, "version": "0.1.0", "kind": "agent",
        "title": {"en": display, "fr": display},
        "summary": {"en": f"{display}: the owner's own agent, kept in its own private repository.",
                    "fr": f"{display} : l'agent du propriétaire, gardé dans son propre dépôt privé."},
        "author": owner, "license": "LicenseRef-Proprietary", "price": "free", "origin": "community",
        "locality": "local-first",
        "source": {"git": f"https://example.invalid/{owner}-os/{domain}", "commit": "0" * 40, "sha256": "0" * 64},
        "support": {"platforms": [{"os": "macos"}]},
        "requires": {"charts": [{"id": "alta-os", "version": ">=0.5.0"}]},
        "capabilities": ["install"],
        "agents": [{"id": aid, "name": {"en": display, "fr": display}, "domain": domain, "files": list(DEFAULT_FILES),
                    "model": {"decision": f"{aid}-model"},
                    "permissions": {"tools": {"allow": ["fs.read", "channel.send"], "deny": ["shell.run", "web.browse"]}},
                    "instance": []}],
        "parts": [{"id": "agent", "do": "agent.create", "args": {"agent": aid}, "undo": "archive",
                   "proof": [{"type": "agent", "id": aid}]}],
        "proofs": {"ready": [{"type": "agent", "id": aid}]},
    }


def scaffold(repo, aid, display=None):
    name = os.path.basename(os.path.normpath(repo))
    c = chart_for(name, aid, display)
    with open(os.path.join(repo, CHART), "w", encoding="utf-8") as f:
        json.dump(c, f, indent=2, ensure_ascii=False)
        f.write("\n")
    d = os.path.join(repo, "agents", aid)
    os.makedirs(d, exist_ok=True)
    stub = {"SOUL.md": "Who this agent is: its voice, what it cares about.",
            "IDENTITY.md": "Its name, its emoji, how it presents itself.",
            "AGENTS.md": "What it does, step by step, and what it never does."}
    for f, line in stub.items():
        p = os.path.join(d, f)
        if not os.path.exists(p):
            with open(p, "w", encoding="utf-8") as fh:
                fh.write(f"# {display or aid}\n\n{line}\n")
    return c


def main(argv):
    try:
        if len(argv) >= 2 and argv[0] == "meta":
            m = read(argv[1])
            print(m["id"]); print(m["owner"]); print(m["domain"]); print(m["workspace"]); print(len(m["files"]))
            for s, d in m["files"]:
                print(f"{s}\t{d}")
            for g in m["instance"]:
                print(g)
            return 0
        if len(argv) == 2 and argv[0] == "privacy":
            print(read(argv[1])["privacy"])
            return 0
        if len(argv) == 3 and argv[0] == "find":
            r = find(argv[1], argv[2])
            if not r:
                return 1
            print(r)
            return 0
        if len(argv) in (3, 4) and argv[0] == "scaffold":
            scaffold(argv[1], argv[2], argv[3] if len(argv) == 4 else None)
            return 0
    except AgentRepoError as e:
        print(str(e), file=sys.stderr)
        return 1
    print(__doc__.split("CLI", 1)[1], file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
