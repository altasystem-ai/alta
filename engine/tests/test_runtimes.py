#!/usr/bin/env python3
"""The engine's reader of runtimes (lib/alta_runtime.py) and the chart shapes of alta-runtime-0.1 (lib/alta_chart.py).

1. A fixture checkout (temp dir): runtimes() and runtime() read runtimes/*/runtime.json; bound() of a release; the tools
   floor, net and multi lists are columns of the Alta tools (TOOLS), never a manifest's; native_lists() gives the
   runtime's own units; check_manifest() refuses a wrong schema, id, chart, a missing or unknown capability, a wrong
   level, a map key that is not an Alta tool, an `always` tool that is not inner, an mcp name without {tool}, an
   unknown key; a broken manifest raises ManifestError.
2. Charts: an automation's trigger is read from x-openclaw.trigger (never from schedule.trigger), with its `optional`;
   requires.runtime (never the former requires.openclaw); a package of type skill; runtime_charts() finds kind runtime.
3. The repo: when runtimes/ exists, every manifest passes, and the chart runtime-openclaw is of kind runtime.
Temp dirs only, offline. Usage: python3 engine/tests/test_runtimes.py [ROOT]
"""
import copy
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.realpath(__file__))
ENGINE = os.path.dirname(HERE)
ROOT = os.path.realpath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(ENGINE)
sys.path.insert(0, os.path.join(ENGINE, "lib"))
import alta_chart  # noqa: E402
import alta_runtime as R  # noqa: E402

passed, failed = [], []


def t(name, cond, detail=""):
    (passed if cond else failed).append(name)
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or not detail else "\n  " + str(detail)[-1500:]))


def wjson(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f)


def manifest(rid="openclaw"):
    return {"schema": R.SCHEMA, "id": rid, "title": {"en": rid, "fr": rid}, "adapter": "0.1.0", "runtime": ">=2026.11.0",
            "chart": f"runtime-{rid}", "hosts": {"platforms": ["macos", "linux"], "hosted": "ok"}, "local": True,
            "capabilities": {c: "native" for c in R.CAPABILITIES},
            "provides": {"mind": ["claude"], "channel": ["telegram"], "browser": []}, "repairs": ["runtime.recover"],
            "tools": {"map": {"fs.read": "read", "shell.run": "exec", "web.fetch": "web_fetch", "agent.send": "sessions_send",
                              "runtime.admin": ["gateway", "openclaw"], "secrets.use": "secrets"}, "mcp": "{server}__{tool}"},
            "home": f"~/.{rid}", "bin": [f"~/.{rid}/bin"],
            "settings": ["talk.provider"]}


tmp = tempfile.mkdtemp(prefix="alta-runtimes-")
try:
    # ---- 1. the reader
    root = os.path.join(tmp, "repo")
    wjson(os.path.join(root, "runtimes", "openclaw", "runtime.json"), manifest())
    wjson(os.path.join(root, "runtimes", "other", "runtime.json"), manifest("other"))
    os.makedirs(os.path.join(root, "runtimes", "no-manifest"))
    rts = R.runtimes(root)
    t("runtimes(): every runtimes/*/runtime.json, by id", sorted(rts) == ["openclaw", "other"], sorted(rts))
    t("runtime(): one manifest by id", (R.runtime(root, "openclaw") or {}).get("chart") == "runtime-openclaw")
    t("runtime(): None for an unknown or malformed id", R.runtime(root, "nope") is None and R.runtime(root, "../x") is None)
    t("runtimes(): {} without a runtimes folder", R.runtimes(os.path.join(tmp, "empty")) == {})
    t("tools_floor(): the column Floor of the Alta tools",
      R.tools_floor() == ["shell.session", "agent.spawn", "runtime.admin", "devices.use", "secrets.use", "computer.use", "phone.see", "phone.act"], R.tools_floor())
    t("tools_net() / tools_multi(): the columns Net and Multi",
      R.tools_net() == ["web.browse", "web.search", "web.fetch", "channel.send", "media.make", "phone.act"]
      and R.tools_multi() == ["agent.start", "agent.send", "agent.spawn", "agent.wait"])
    t("is_alta_tool(): the table and mcp.<server>.<tool>, never a runtime's own name",
      R.is_alta_tool("fs.read") and R.is_alta_tool("mcp.gbrain.recall") and not R.is_alta_tool("read") and not R.is_alta_tool("mcp.x"))
    nl = R.native_lists({"allow": ["fs.read", "runtime.admin", "mcp.gbrain.recall", "code.run"], "deny": ["shell.run", "fs.read"]}, manifest())
    t("native_lists(): the units on in the order of allow, a tool in both denied, units of deny",
      nl == {"allow": ["gateway", "openclaw", "gbrain__recall"], "deny": ["exec", "read"]}, nl)
    t("chart_dir(): runtimes/<id>/runtime-<id>",
      R.chart_dir(root, "openclaw") == os.path.join(root, "runtimes", "openclaw", "runtime-openclaw"))

    t("bound(): the release's runtime.id", R.bound({"runtime": {"id": "other", "version": "1.0.0", "adapter": "0.1.0"}}) == "other")
    t("bound(): openclaw when the release names none", R.bound({}) == "openclaw" and R.bound(None) == "openclaw"
      and R.bound({"runtime": "x"}) == "openclaw" and R.bound({"runtime": {"id": "../x"}}) == "openclaw")

    t("check_manifest(): a good manifest has no problem", R.check_manifest(manifest()) == [], R.check_manifest(manifest()))

    def ids(mut):
        m = copy.deepcopy(manifest())
        mut(m)
        return sorted({p["id"] for p in R.check_manifest(m)})

    t("check_manifest(): wrong schema", ids(lambda m: m.__setitem__("schema", "alta.runtime/9")) == ["runtime.schema"])
    t("check_manifest(): malformed id", ids(lambda m: m.__setitem__("id", "Open Claw")) == ["runtime.id"])
    t("check_manifest(): chart is not runtime-<id>", ids(lambda m: m.__setitem__("chart", "openclaw")) == ["runtime.id"])
    t("check_manifest(): a capability missing", ids(lambda m: m["capabilities"].pop("schedule")) == ["runtime.capabilities"])
    t("check_manifest(): an unknown capability", ids(lambda m: m["capabilities"].__setitem__("teleport", "native")) == ["runtime.capabilities"])
    t("check_manifest(): a level that is not native, assisted or none",
      ids(lambda m: m["capabilities"].__setitem__("mcp", "partial")) == ["runtime.capabilities"])
    t("check_manifest(): a map key that is not an Alta tool", ids(lambda m: m["tools"]["map"].__setitem__("read", "read")) == ["runtime.tools"])
    t("check_manifest(): a unit that is not a word", ids(lambda m: m["tools"]["map"].__setitem__("fs.read", "Read File")) == ["runtime.tools"])
    t("check_manifest(): always names a tool that is not inner", ids(lambda m: m["tools"].__setitem__("always", ["fs.read"])) == ["runtime.tools"])
    t("check_manifest(): mcp without {tool}", ids(lambda m: m["tools"].__setitem__("mcp", "{server}")) == ["runtime.tools"])
    t("check_manifest(): the former tools.names is an unknown key", ids(lambda m: m["tools"].__setitem__("names", [])) == ["runtime.unknown-key"])
    t("check_manifest(): an unknown key", ids(lambda m: m.__setitem__("plugins", [])) == ["runtime.unknown-key"])
    t("check_manifest(): home is required, a folder", ids(lambda m: m.pop("home")) == ["runtime.home"]
      and ids(lambda m: m.__setitem__("home", ".x")) == ["runtime.home"] and ids(lambda m: m.__setitem__("home", "~/../x")) == ["runtime.home"])
    t("check_manifest(): a profile's home names {profile}, its env is a variable",
      ids(lambda m: m.__setitem__("profile", {"home": "~/.x-work"})) == ["runtime.home"]
      and ids(lambda m: m.__setitem__("profile", {"home": "~/.x-{profile}", "env": "x y"})) == ["runtime.home"]
      and ids(lambda m: m.__setitem__("profile", {"home": "~/.x-{profile}", "flag": "--p"})) == ["runtime.unknown-key"]
      and ids(lambda m: m.__setitem__("profile", {"home": "~/.x-{profile}", "env": "X_PROFILE"})) == [])
    t("check_manifest(): not an object", [p["id"] for p in R.check_manifest([])] == ["runtime.schema"])

    bad = os.path.join(tmp, "bad")
    wjson(os.path.join(bad, "runtimes", "x1", "runtime.json"), manifest("x1") | {"schema": "nope"})
    try:
        R.runtimes(bad)
        t("a manifest breaking a rule raises ManifestError", False)
    except R.ManifestError as e:
        t("a manifest breaking a rule raises ManifestError", "runtime.schema" in str(e), e)
    os.makedirs(os.path.join(bad, "runtimes", "x2"))
    shutil.rmtree(os.path.join(bad, "runtimes", "x1"))
    with open(os.path.join(bad, "runtimes", "x2", "runtime.json"), "w") as f:
        f.write("{not json")
    try:
        R.runtimes(bad)
        t("a manifest that is not JSON raises ManifestError", False)
    except R.ManifestError:
        t("a manifest that is not JSON raises ManifestError", True)
    wjson(os.path.join(bad, "runtimes", "x2", "runtime.json"), manifest("x3"))
    try:
        R.runtimes(bad)
        t("a manifest whose id is not its folder's name raises ManifestError", False)
    except R.ManifestError:
        t("a manifest whose id is not its folder's name raises ManifestError", True)

    # ---- 2. the chart shapes
    ag = os.path.join(tmp, "agents")
    chart = lambda name, own, **core: {"schema": alta_chart.SCHEMA, "name": name, "version": "1.0.0", "description": "s", **core,  # noqa: E731
                                       "extensions": {"ai.altasystem.engine": own}}
    team = chart(alta_chart.TEAM, {"kind": "team", "automations": {
                "guardian-daily": {"key": "guardian-daily"},
                "guardian-over-budget": {"title": {"en": "Guardian · over budget"}, "agent": "guardian",
                 "optional": True, "spends": "model", "message": "automations/guardian-over-budget.message.md",
                 "x-openclaw": {"trigger": "automations/guardian-over-budget.trigger.js"}},
                "guardian-old": {"title": {"en": "Guardian · old shape"}, "agent": "guardian", "spends": "none",
                 "schedule": {"trigger": "automations/guardian-old.trigger.js"}}}},
                 agents={"guardian": {"displayName": "Guardian", "instructions": "guardian/AGENTS.md"}},
                 automations={"guardian-daily": {"title": "Guardian · daily", "schedule": {"daily": "07:00"},
                                                 "prompt": {"file": "automations/guardian-daily.message.md"}}})
    wjson(os.path.join(ag, "chart.json"), team)
    autos = {a["chart_key"]: a for a in alta_chart.agent_automations(ag, "guardian")}
    t("agent_automations(): a scheduled automation has no trigger",
      autos["guardian-daily"]["schedule"] == {"daily": "07:00"} and autos["guardian-daily"]["trigger"] is None
      and autos["guardian-daily"]["optional"] is False, autos["guardian-daily"])
    ob = autos["guardian-over-budget"]
    t("agent_automations(): the trigger is read from x-openclaw.trigger, with optional",
      ob["trigger"] == "automations/guardian-over-budget.trigger.js" and ob["optional"] is True and ob["schedule"] == {}
      and ob["key"] == "alta:agent-guardian:over-budget", ob)
    t("agent_automations(): schedule.trigger is not read any more", autos["guardian-old"]["trigger"] is None)
    t("trigger(): None on anything without the block", alta_chart.trigger({}) is None and alta_chart.trigger(None) is None
      and alta_chart.trigger({"x-openclaw": {"trigger": ""}}) is None and alta_chart.trigger({"x-other": {"trigger": "a"}}) is None)
    t("agent(): carries the trigger in its automations",
      [a["trigger"] for a in alta_chart.agent(ag, "guardian")["automations"]]
      == [None, "automations/guardian-over-budget.trigger.js", None])

    t("requires_runtime(): requires.runtime", alta_chart.requires_runtime({"requires": {"runtime": {"openclaw": ">=2026.11.0"}}})
      == {"openclaw": ">=2026.11.0"})
    t("requires_runtime(): the former requires.openclaw is not read",
      alta_chart.requires_runtime({"requires": {"openclaw": ">=2026.10.0"}}) == {})
    t("requires_runtime(): every runtime of requires.runtime",
      alta_chart.requires_runtime({"requires": {"openclaw": ">=1.0.0", "runtime": {"openclaw": ">=2.0.0", "other": "^1.0.0"}}})
      == {"openclaw": ">=2.0.0", "other": "^1.0.0"})
    t("requires_runtime(): {} without requires", alta_chart.requires_runtime({}) == {})

    mods = os.path.join(tmp, "modules")
    wjson(os.path.join(mods, "a-skill", "chart.json"), chart("a-skill", {"kind": "package",
          "package": {"type": "skill", "ref": "@alta/a-skill", "version": "1.0.0", "sha256": "0" * 64}}, platforms=["macos"]))
    wjson(os.path.join(mods, "wf", "chart.json"), chart("wf", {"kind": "module",
          "requires": {"runtime": {"openclaw": ">=2026.11.0"}}, "package": {"type": "alta-module", "module": {"packages": {"a-skill": {}}}}}, platforms=["macos"]))
    m = alta_chart.module(os.path.join(mods, "a-skill"))
    t("module(): a package of type skill carries its pinned ref",
      m["skill"] == {"ref": "@alta/a-skill", "version": "1.0.0", "sha256": "0" * 64} and m["kind"] == "package", m)
    idx = alta_chart.index(mods)
    t("index(): a skill package is marked as such", idx["packages"]["a-skill"].get("type") == "skill"
      and idx["packages"]["a-skill"].get("ref") == "@alta/a-skill", idx["packages"])
    t("module(): requires.runtime passed through", alta_chart.module(os.path.join(mods, "wf"))["requires_runtime"]
      == {"openclaw": ">=2026.11.0"})

    # A chart required for one answer only (requires.charts[].when) is installed for that answer only: an iPad's owner is
    # never asked for the reMarkable's tool.
    req = {"charts": [{"id": "alta-os", "version": ">=0.5.0"}, {"id": "a", "version": "*"}, {"id": "opt", "version": "*", "optional": True},
                      {"id": "b", "version": "*", "when": {"value": "send-to", "is": ["b"]}},
                      {"id": "c", "version": "*", "when": {"value": "send-to", "is": ["c"]}}]}
    two = chart("two", {"kind": "module", "requires": req, "package": {"scripts": {"macos": {"install": "install.sh", "check": "check.sh"}}},
                        "values": {"send-to": {"choices": {"c": {"recommended": True}}}}}, platforms=["macos"],
                questions={"send-to": {"ask": "Where?", "type": "choice", "choices": {"b": "B", "c": "C"}}})
    wjson(os.path.join(mods, "two", "chart.json"), two)
    c = alta_chart.load(os.path.join(mods, "two"))
    c["values"]["send-to"]["default"] = "b"
    t("required(): the default's chart when nothing was chosen", alta_chart.required(c) == ["a", "b"], alta_chart.required(c))
    t("required(): the chosen answer's chart, under either spelling of the value", alta_chart.required(c, {"send-to": "c"}) == ["a", "c"]
      and alta_chart.required(c, {"send_to": "c"}) == ["a", "c"])
    del c["values"]["send-to"]["default"]
    t("required(): the recommended choice without a default", alta_chart.required(c) == ["a", "c"])
    got = alta_chart.index(mods, lambda cid: {"send_to": "b"} if cid == "two" else {})["workflows"]["two"]["requires"]
    t("index(): what a chart requires follows its owner's values", got == ["a", "b"], got)
    c["values"]["loud"] = {"kind": "boolean", "default": False}
    c["values"]["send-to"]["when"] = {"value": "loud", "is": [True]}
    t("required(): a value not asked with the other answers brings no chart", alta_chart.required(c) == ["a"]
      and alta_chart.required(c, {"loud": True}) == ["a", "c"], alta_chart.required(c))
    briefs = os.path.join(ROOT, "modules")
    if os.path.isfile(os.path.join(briefs, "briefing", "chart.json")):
        need = lambda to: alta_chart.index(briefs, lambda cid: {"delivery_target": to} if cid == "briefing" else {})["workflows"]["briefing"]
        t("the briefs to an iPad bring the iPad's module and nothing of the reMarkable",
          need("ipad")["requires"] == ["ipad"] and need("ipad")["packages"] == [], need("ipad"))
        t("the briefs to a reMarkable bring its module, which brings its package", need("remarkable")["requires"] == ["remarkable"]
          and alta_chart.index(briefs)["workflows"]["remarkable"]["packages"] == ["remarkable-tools"], need("remarkable"))

    wjson(os.path.join(root, "runtimes", "openclaw", "runtime-openclaw", "chart.json"),
          chart("runtime-openclaw", {"kind": "runtime", "runtime": "openclaw"}))
    wjson(os.path.join(root, "runtimes", "other", "runtime-other", "chart.json"),
          chart("runtime-other", {"kind": "module"}))
    rc = alta_chart.runtime_charts(root)
    t("runtime_charts(): only the charts of kind runtime", sorted(rc) == ["runtime-openclaw"], sorted(rc))

    # ---- 3. the repo
    if os.path.isdir(os.path.join(ROOT, "runtimes")):
        try:
            real = R.runtimes(ROOT)
            t("repo: every runtimes/*/runtime.json passes", True)
        except R.ManifestError as e:
            real = {}
            t("repo: every runtimes/*/runtime.json passes", False, e)
        for rid in real:
            t(f"repo: {rid}: its chart is of kind runtime and names it",
              (alta_chart.runtime_charts(ROOT).get(f"runtime-{rid}") or (None, {}))[1].get("runtime") == rid)
        if real:
            t("repo: every manifest maps only Alta tools", all(R.is_alta_tool(k) for m in real.values() for k in m["tools"]["map"]))
        c = alta_chart.load(R.chart_dir(ROOT, "openclaw"))
        if c:
            t("repo: runtime-openclaw is kind runtime, origin alta, runtime openclaw",
              c.get("kind") == "runtime" and c.get("origin") == "alta" and c.get("runtime") == "openclaw")
        team = alta_chart.team(os.path.join(ROOT, "agents")) or {}
        gp = os.path.join(ROOT, "tests", "fixtures", "runtimes", "openclaw-tools-golden.json")
        if os.path.isfile(gp):
            with open(gp, encoding="utf-8") as f:
                golden = json.load(f)["charts"].get("agents/chart.json") or {}
            same = lambda got, was: set(got["allow"]) == set(was["allow"]) and set(was["deny"]) <= set(got["deny"])  # noqa: E731
            for i, a in enumerate(team.get("agents") or []):
                got = alta_chart.agent(os.path.join(ROOT, "agents"), a["id"])["tools"]
                got = {"allow": got["allow"], "deny": got["deny"]}
                t(f"repo: {a['id']}: its Alta tools give OpenClaw what it had before, and refuse what it refused", same(got, golden.get(f"agents[{i}]")), got)
            with tempfile.TemporaryDirectory() as alone:   # agents/ copied away from runtimes/
                shutil.copytree(os.path.join(ROOT, "agents"), os.path.join(alone, "agents"))
                for i, a in enumerate(team.get("agents") or []):
                    got = alta_chart.agent(os.path.join(alone, "agents"), a["id"])["tools"]
                    t(f"agents/ elsewhere: {a['id']}: the same lists",
                      same(got, golden.get(f"agents[{i}]")), got)
        if os.path.isdir(os.path.join(ROOT, "runtimes", R.DEFAULT)):
            t("DEFAULT_TOOLS is the default runtime's manifest tools block", R.DEFAULT_TOOLS == R.runtime(ROOT, R.DEFAULT)["tools"])
            t("default_tools(): no manifest under the roots gives the engine's copy",
              R.default_tools(os.path.join(tmp, "nowhere")) == {"id": R.DEFAULT, "tools": R.DEFAULT_TOOLS})
        olds = [a["key"] for a in team.get("automations") or [] if "trigger" in (a.get("schedule") or {})]
        t("repo: no automation of agents/chart.json keeps schedule.trigger", not olds, olds)
    # where the runtime keeps its state (alta-runtime §2.3): the one helper, runtime_home
    if os.path.isdir(os.path.join(ROOT, "runtimes", R.DEFAULT)):
        dm = R.runtime(ROOT, R.DEFAULT)
        t("DEFAULT_HOME, DEFAULT_PROFILE_HOME and DEFAULT_BIN are the default runtime's manifest",
          (R.DEFAULT_HOME, R.DEFAULT_PROFILE_HOME, list(R.DEFAULT_BIN)) == (dm["home"], dm["profile"]["home"], dm["bin"]))
    h = os.path.join(tmp, "h")
    t("runtime_home(): the server's ALTA_RUNTIME_HOME first",
      R.runtime_home({"HOME": h, "ALTA_RUNTIME_HOME": "/srv/oc-work", "ALTA_RUNTIME_PROFILE": "x"}) == "/srv/oc-work")
    t("runtime_home(): a relative ALTA_RUNTIME_HOME is ignored",
      R.runtime_home({"HOME": h, "ALTA_RUNTIME_HOME": "rel"}, root=root) == os.path.join(h, ".openclaw"))
    t("runtime_home(): else the manifest's home", R.runtime_home({"HOME": h}, root=root) == os.path.join(h, ".openclaw")
      and R.runtime_home({"HOME": h, "ALTA_RUNTIME": "other"}, root=root) == os.path.join(h, ".other"))
    t("runtime_home(): with a profile, the manifest's profile home",
      R.runtime_home({"HOME": h, "ALTA_RUNTIME_PROFILE": "work"}) == os.path.join(h, ".openclaw-work")
      and R.runtime_home({"HOME": h, "ALTA_RUNTIME_PROFILE": "work"}, tilde=True) == "~/.openclaw-work")
    t("runtime_home(): no manifest reachable: the engine's copy",
      R.runtime_home({"HOME": h, "ALTA_RUNTIME_PROFILE": "w"}, root=os.path.join(tmp, "nowhere")) == os.path.join(h, ".openclaw-w"))
    for bad_env, why in (({"HOME": h, "ALTA_RUNTIME_PROFILE": "../x"}, "a malformed profile"),
                         ({"HOME": h, "ALTA_RUNTIME_PROFILE": "w"}, "a profile of a runtime that has none"),
                         ({"HOME": h, "ALTA_RUNTIME": "ghost"}, "a runtime with no manifest")):
        try:
            R.runtime_home(dict(bad_env, **({"ALTA_RUNTIME": "other"} if why.startswith("a profile of") else {})), root=root)
            t(f"runtime_home(): {why} is refused", False)
        except ValueError:
            t(f"runtime_home(): {why} is refused", True)
    e = {"HOME": h, "ALTA_RUNTIME_PROFILE": "work"}
    t("select_profile(): sets the runtime's own variable", R.select_profile(e) == {"OPENCLAW_PROFILE": "work"} and e["OPENCLAW_PROFILE"] == "work")
    e = {"HOME": h, "ALTA_RUNTIME_PROFILE": "work", "OPENCLAW_PROFILE": "other"}
    t("select_profile(): never overrides one already set", R.select_profile(e) == {} and e["OPENCLAW_PROFILE"] == "other")
    t("select_profile(): nothing without a profile", R.select_profile({"HOME": h}) == {})
    t("runtime_bins(): the manifest's bin, expanded", R.runtime_bins({"HOME": h, "ALTA_RUNTIME": "other"}, root=root) == [os.path.join(h, ".other", "bin")])
    out = subprocess.run([sys.executable, os.path.join(ROOT, "engine", "lib", "alta_runtime.py"), "home", "--tilde"],
                         env=dict(os.environ, HOME=h, ALTA_RUNTIME_PROFILE="work"), capture_output=True, text=True)
    t("alta_runtime.py home: prints it for the shell", out.stdout.strip() == "~/.openclaw-work", out)
    sh = os.path.join(h, "with space")
    out = subprocess.run(["/bin/zsh", "-c", '_rt=$("$1" "$2" shell) || exit 2; eval "$_rt"; print -r -- "$RUNTIME_HOME|$RUNTIME_BIN|$OPENCLAW_PROFILE"',
                          "zsh", sys.executable, os.path.join(ROOT, "engine", "lib", "alta_runtime.py")],
                         env={"PATH": "/usr/bin:/bin", "HOME": sh, "ALTA_RUNTIME_PROFILE": "work"}, capture_output=True, text=True)
    t("alta_runtime.py shell: a script evals the home, the bin and the profile variable (quoted)",
      out.stdout.strip() == f"{sh}/.openclaw-work|{sh}/.openclaw/bin|work", out)
    out = subprocess.run([sys.executable, os.path.join(ROOT, "engine", "lib", "alta_runtime.py"), "shell"],
                         env={"PATH": "/usr/bin:/bin", "HOME": h, "ALTA_RUNTIME_PROFILE": "Work;rm"}, capture_output=True, text=True)
    t("alta_runtime.py shell: a malformed profile prints nothing to eval, exit 2", out.returncode == 2 and out.stdout == "", out)
finally:
    shutil.rmtree(tmp, ignore_errors=True)

print(f"{len(passed)} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
