"""automation_privacy.py : redaction of private automations in the automations/ export (plan 2026-11-27 engine flip, §5).

An automation is private when its agent keeps a repo of its own: a custom agent repo (~/alta_system/agents/<owner>-
<domain>/chart.json, an Agent Chart of kind agent: the owner's own private repo, personal content by definition, R-059),
or a pointer in the owner's core to the agent's own private repo (agents/<id>/chart.json with its repository)
(agent_configs(): ALTA_AGENTS_ROOT, else <core>/agents/<id>/ and ~/alta_system/agents), or when the job is labelled private:
`private: true` (or `labels: [private]`) on its MANIFEST.yaml entry (the repo-side label: Gateway jobs carry no
labels), a `labels` or `tags` list holding "private", or a "[private]" marker in its name, displayName or description.

A private job keeps every structural field (id, name, agent, schedule, enabled, delivery, ...). Its free-text fields
(description, trigger.script, and everything of the payload but PAYLOAD_KEPT: a message, a script, a system event's
text, a command and its arguments, a field added since) become "[private: <agent id>, sha256 <first 12 hex>]", the hash
of the original field so the export still notices a change. `refs` lists the ~/.local/bin/<name> and repo
paths the dependency fields used (explicit paths, ~/.local/bin/<name> for a linked-script name, skills/<name>/SKILL.md
for a skill mention), so depmap.py and alta-os-check keep their callers and path checks. `private: true` marks the job, so the plain-text check works without the agent configs.

Stdlib only, safe under python3 -I. Used by scripts/sync/export-automations.sh, scripts/checks/alta-os-check and
scripts/checks/depmap.py."""
import glob
import hashlib
import json
import os
import re

HOME = os.path.expanduser("~")
# (container, key) of the free-text fields outside the payload
TEXT_FIELDS = ((None, "description"), ("trigger", "script"))
# What a payload says of how it runs. Any other field of it is what it says or does: private content, a field this list
# does not know included.
PAYLOAD_KEPT = ("kind", "model", "fallbacks", "thinking", "toolsAllow", "timeoutSeconds")
# The payload fields depmap and alta-os-check read for dependencies (dep_text): `refs` stands in for these.
DEP_FIELDS = (("payload", "message"), ("payload", "script"), ("trigger", "script"), ("payload", "command"), ("payload", "argv"))
MARKER_RE = re.compile(r"^\[private: [A-Za-z0-9_.-]+, sha256 [0-9a-f]{12}\]$")
PATH_RE = re.compile(r"(?:~|\$HOME|\$\{HOME\}|/Users/[A-Za-z0-9_.-]+)/[^\s\"'`<>()|;,*\\]+")
LABEL_RE = re.compile(r"\[private\]", re.I)


def agent_configs():
    """[config path] of every agent the owner runs that can carry its own privacy flag, plus the number of agent
    sources read (form A core-agent folders count: a core agent has no personal content by definition).
    ALTA_AGENTS_ROOT (tests, explicit): <root>/*/chart.json (custom agent repos) only. Otherwise (plan 2026-11-28 core-agent overlays and
    hooks, R-059): the owner's core repo pointers agents/<id>/chart.json (kind agent, a repository: an agent with its
    own private repo, personal by R-059) and its form A folders agents/<id>/hooks.json (core agents: Engine template
    plus fillers, never personal), then the ~/alta_system/agents/<owner>-<domain>/chart.json repos (custom agents
    with their own repo on an OS repo install)."""
    env = os.environ.get("ALTA_AGENTS_ROOT")
    if env:
        paths = sorted(glob.glob(os.path.join(env, "*", "chart.json")))
        return paths, len(paths)
    paths, n = [], 0
    core = _core_repo()
    if core:
        for d in sorted(glob.glob(os.path.join(core, "agents", "*"))):
            if os.path.isfile(os.path.join(d, "chart.json")):
                paths.append(os.path.join(d, "chart.json")); n += 1
            elif os.path.isfile(os.path.join(d, "hooks.json")):
                n += 1
    custom = sorted(glob.glob(os.path.join(HOME, "alta_system", "agents", "*", "chart.json")))
    return paths + custom, n + len(custom)


def agents_sources():
    """Where agent_configs() reads, for messages."""
    env = os.environ.get("ALTA_AGENTS_ROOT")
    if env:
        return env
    core = _core_repo()
    return ", ".join(x for x in ((os.path.join(core, "agents") if core else None),
                                 os.path.join(HOME, "alta_system", "agents")) if x)


def _core_repo():
    try:
        import alta_owner
        return alta_owner.os_repo(alta_owner.code_root(__file__, 2))
    except (ImportError, SystemExit, Exception):
        return None


def _personal_ids(p):
    """Agent ids a chart.json makes personal. A core pointer (<core>/agents/<id>/chart.json, kind agent, a repository: the
    agent keeps its own private repo, R-059): its id. A custom agent repo (<repo>/chart.json, its one
    agent): that agent's id, the repo being the owner's own, unless its library extension says "privacy": "shareable" (then none:
    its automations are exported as they are). Anything else: none."""
    with open(p, encoding="utf-8") as f:
        c = json.load(f)
    if not isinstance(c, dict):
        return set()
    ext = c.get("extensions") if isinstance(c.get("extensions"), dict) else {}
    own, shop = (ext.get(k) if isinstance(ext.get(k), dict) else {} for k in ("ai.altasystem.engine", "ai.altasystem.store"))
    if shop.get("privacy") == "shareable":
        return set()
    agents = [c.get("name")] if c.get("agent") else list(c.get("agents") or {})
    if len(agents) == 1:
        return {str(agents[0])}
    return {str(c["name"])} if not agents and own.get("kind") == "agent" and isinstance(c.get("repository"), str) and c.get("name") else set()


def private_agents(root=None):
    """(set of agent ids with personal content, number of agent sources read): see _personal_ids.
    root: read <root>/*/chart.json only. A chart that cannot be read is a ValueError: skipped, the automations of a
    private agent would be exported as they are."""
    if root:
        paths = sorted(glob.glob(os.path.join(root, "*", "chart.json"))); n = len(paths)
    else:
        paths, n = agent_configs()
    ids = set()
    for p in paths:
        try:
            ids |= _personal_ids(p)
        except (OSError, ValueError, AttributeError, TypeError) as e:
            raise ValueError(f"{p} cannot be read ({e}): cannot tell which agents are private")
    return ids, n


def agent_of(job):
    return job.get("agentId") or "main"


def is_labelled_private(job):
    for k in ("labels", "tags"):
        v = job.get(k)
        if isinstance(v, list) and any(str(x).strip().lower() == "private" for x in v):
            return True
    return any(LABEL_RE.search(str(job.get(k) or "")) for k in ("name", "displayName", "description"))


def manifest_private_ids(man):
    """Automation ids labelled private in a parsed MANIFEST.yaml (modules.*.automations, external_automations,
    transient_automations): `private: true` or `labels` holding "private"."""
    man = man or {}
    rows = [a for m in (man.get("modules") or {}).values() if isinstance(m, dict) for a in (m.get("automations") or [])]
    rows += list(man.get("external_automations") or []) + list(man.get("transient_automations") or [])
    out = set()
    for a in rows:
        if isinstance(a, dict) and a.get("id") and (a.get("private") is True or "private" in [str(x).lower() for x in (a.get("labels") or [])]):
            out.add(str(a["id"]))
    return out


def load_manifest_private_ids(repo):
    """manifest_private_ids of <repo>/MANIFEST.yaml, parsed with the system ruby (stdlib python has no YAML)."""
    import subprocess
    p = os.path.join(repo, "MANIFEST.yaml")
    if not os.path.exists(p):
        return set()
    r = subprocess.run(["/usr/bin/ruby", "-ryaml", "-rjson", "-e", "puts JSON.dump(YAML.load_file(ARGV[0]))", p],
                       capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"FAIL {p} does not parse: cannot read private labels: {r.stderr.strip()[-200:]}")
    return manifest_private_ids(json.loads(r.stdout))


def is_private(job, priv_agents, private_ids=()):
    return bool(job.get("private") is True or agent_of(job) in priv_agents or job.get("id") in private_ids
                or is_labelled_private(job))


def marker(agent, text):
    return f"[private: {agent}, sha256 {hashlib.sha256(text.encode('utf-8')).hexdigest()[:12]}]"


def _norm(p):
    p = p.rstrip(".:)]}»")
    p = re.sub(r"^(\$HOME|\$\{HOME\})", "~", p)
    return "~" + p[len(HOME):] if p.startswith(HOME + "/") else p


def refs_in(text, scripts=(), skills=()):
    """~/.local/bin/<name> and repo paths a text depends on: explicit paths, plus ~/.local/bin/<name> for every linked
    script named in it and skills/<name>/SKILL.md for every skill mentioned (same patterns as depmap.py)."""
    out = set()
    for m in PATH_RE.findall(text or ""):
        m = _norm(m)
        if any(x in m for x in ("<", "{", "$(", "YYYY")) or "$" in m[1:]:   # placeholders, runtime-built names
            continue
        out.add(m)
    for sc in scripts:
        if re.search(r"(?<![\w.-])" + re.escape(sc) + r"(?![\w-])", text or ""):
            out.add(f"~/.local/bin/{sc}")
    for sk in skills:
        e = re.escape(sk)
        if re.search(rf"(skills?\W{{1,3}}`?{e}`?(?![\w-])|(?<![\w-])`?{e}`?\W{{1,3}}skill)", text or "", re.I):
            out.add(f"skills/{sk}/SKILL.md")   # repo-relative: portable across checkouts
    return sorted(out)


def _text_fields(job):
    """[(container, key)] of the fields of a job that hold something to say, whatever their type."""
    pl = job.get("payload")
    kept = [("payload", k) for k in sorted(pl) if k not in PAYLOAD_KEPT] if isinstance(pl, dict) else []
    out = []
    for cont, key in list(TEXT_FIELDS) + kept:
        box = job if cont is None else job.get(cont)
        v = box.get(key) if isinstance(box, dict) else None
        if v is None or v == "" or isinstance(v, (bool, int, float)) or (isinstance(v, str) and MARKER_RE.match(v)):
            continue
        out.append((cont, key))
    return out


def _as_text(v):
    if isinstance(v, str):
        return v
    if isinstance(v, list) and all(isinstance(x, str) for x in v):
        return " ".join(v)
    return json.dumps(v, ensure_ascii=False, sort_keys=True)


def redact(job, priv_agents, scripts=(), skills=(), private_ids=()):
    """Return the job unchanged when not private, else a copy with markers, `refs` and `private: true`."""
    if not is_private(job, priv_agents, private_ids):
        return job
    j = dict(job)
    agent, texts = agent_of(j), []
    for cont, key in _text_fields(job):
        box = j
        if cont is not None:
            box = j[cont] = dict(j[cont])
        text = _as_text(box[key])
        if (cont, key) in DEP_FIELDS:   # the fields depmap/alta-os-check read, so their callers stay the same
            texts.append(text)
        box[key] = marker(agent, text)
    j["refs"] = sorted(set(job.get("refs") or []) | set(refs_in("\n".join(texts), scripts, skills)))
    j["private"] = True
    return j


def plain_text_fields(job):
    """Free-text fields of a job that are not a redaction marker (empty list = clean)."""
    return [key if cont is None else f"{cont}.{key}" for cont, key in _text_fields(job)]


def dep_text(job):
    """Text depmap/alta-os-check read for dependencies: free text plus refs (the only source for a private job)."""
    pl, tr = job.get("payload") or {}, job.get("trigger") or {}
    # command payloads (kind: command) carry argv (or a shell string) instead of a message or script (salvaged from
    # Engine kuro/2026-11-25-owner-manifest-list, 85ebaac)
    argv = pl.get("argv")
    argv = " ".join(str(x) for x in argv) if isinstance(argv, list) else argv
    parts = [pl.get("message"), pl.get("script"), tr.get("script"), pl.get("command"), argv] + list(job.get("refs") or [])
    return "\n".join(str(x) for x in parts if x and not MARKER_RE.match(str(x)))
