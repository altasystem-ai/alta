#!/usr/bin/env python3
"""Offline tests of views/alta-map (stdlib unittest). Temp folders only; no network, nothing written outside /tmp.

  python3 views/galaxy/tests/test_alta_map.py      # exit 0 when every test passes

Fixtures: a fake OS repo with a MANIFEST (states running / building / degraded / incomplete / available, pending
module, mock stub) and a demo-only repo (the day-1 case of a new owner: no MANIFEST, one demos/<owner>.toml).
"""
import json, os, shutil, subprocess, sys, tempfile, textwrap, unittest

HERE = os.path.dirname(os.path.realpath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
TOOL = os.path.join(REPO, "views", "alta-map")
EXAMPLE = os.path.join(REPO, "views", "galaxy", "examples", "example.toml")

MANIFEST = textwrap.dedent("""\
    version: 1
    modules:
      ok-mod:      {layer: catalogue, phase: run, check: ["true"], requires: {bins: [sh]}}
      new-mod:     {layer: catalogue, phase: build, phase_since: 2026-11-25}
      broken-mod:  {layer: catalogue, phase: run, check: ["false"]}
      needy-mod:   {layer: catalogue, phase: run, requires: {bins: [{name: no-such-bin-xyz, how: "install it"}], devices: [a-device], min_ram_gb: 1}}
      paused-mod:  {layer: owner, phase: paused}
    """)


def run(*args, env=None):
    e = {k: v for k, v in os.environ.items() if not k.startswith(("GIT_", "ALTA_"))}
    e.update(env or {})
    e = {k: v for k, v in e.items() if v != ""}
    r = subprocess.run([sys.executable, "-I", TOOL, *args], capture_output=True, text=True, env=e, timeout=300)
    return r.returncode, r.stdout, r.stderr


class AltaMapTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="alta-map-test-")
        self.env = {"ALTA_MAP_HOME": os.path.join(self.tmp, "out"), "ALTA_CONFIG_DIR": os.path.join(self.tmp, "cfg"),
                    "ALTA_SYSTEM_TOML": os.path.join(self.tmp, "cfg", "system.toml"), "ALTA_OS_REPO": "",
                    "ALTA_OWNER": "", "HOME": self.tmp,
                    "ALTA_AUTOMATIONS_LIST": "",   # no test reads a real Gateway or the real journals
                    "ALTA_LIFE_DIR": os.path.join(self.tmp, "life"), "ALTA_REVIEWER_STATE": os.path.join(self.tmp, "rev")}
        # an OS repo with a MANIFEST, under <root>/tester-system/tester-os
        self.root = os.path.join(self.tmp, "root")
        self.os_repo = os.path.join(self.root, "tester-system", "tester-os")
        os.makedirs(os.path.join(self.os_repo, "overlays", "galaxy"))
        open(os.path.join(self.os_repo, "MANIFEST.yaml"), "w").write(MANIFEST)
        open(os.path.join(self.os_repo, "overlays", "galaxy", "pending.toml"), "w").write(
            '[[pending]]\nid = "soon-mod"\nkind = "feature"\nnote = "fixture"\n')

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def collect(self, *extra):
        rc, out, err = run("collect", "--json", "--alta-root", self.root, *extra, env=self.env)
        self.assertEqual(rc, 0, err)
        return json.loads(out)

    def test_a_check_too_slow_is_unknown_never_broken(self):
        # a check stopped at its time limit (a busy machine) proves nothing broken
        man = os.path.join(self.os_repo, "MANIFEST.yaml")
        with open(man, encoding="utf-8") as f:
            text = f.read()
        with open(man, "w", encoding="utf-8") as f:
            f.write(text.replace('check: ["true"]', 'check: ["sleep 20"]'))
        self.env["ALTA_MAP_CHECK_SECONDS"] = "1"
        m = self.collect("--os-repo", self.os_repo)
        row = {r["module"]: r for r in m["installs"]}
        self.assertEqual((row["ok-mod"]["state"], row["ok-mod"]["check"]["check"], row["ok-mod"]["check"]["detail"]), ("unknown", "unknown", "timeout"))
        self.assertEqual(row["broken-mod"]["state"], "degraded")    # one that answers "no" is still broken

    def test_states_from_manifest(self):
        m = self.collect("--os-repo", self.os_repo)
        self.assertEqual(m["schema"], "alta.map/1")
        self.assertEqual(m["generated_on"]["owner"], "tester")      # derived from the org folder <owner>-system
        st = {r["module"]: r["state"] for r in m["installs"]}
        self.assertEqual(st["ok-mod"], "running")
        self.assertEqual(st["new-mod"], "building")
        self.assertEqual(st["broken-mod"], "degraded")
        self.assertEqual(st["needy-mod"], "incomplete")
        self.assertEqual(st["paused-mod"], "paused")
        self.assertEqual(st["soon-mod"], "building")                # pending overlay
        needy = next(r for r in m["installs"] if r["module"] == "needy-mod")
        kinds = {(x["kind"], x["ok"]) for x in needy["missing"]}
        self.assertIn(("bins", False), kinds)
        self.assertIn(("devices", None), kinds)                    # no probe -> "not checked", never ok
        self.assertEqual(next(x for x in needy["missing"] if x["kind"] == "bins")["how"], "install it")
        ok = next(r for r in m["installs"] if r["module"] == "ok-mod")
        self.assertEqual(ok["prov"], "measured")                    # check ran here
        self.assertEqual(m["counts"]["mock"], 4)                    # the four core agents: no definition in the fixture

    def test_no_checks_is_declared(self):
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        ok = next(r for r in m["installs"] if r["module"] == "ok-mod")
        self.assertEqual(ok["prov"], "declared")

    def test_demo_only_system(self):
        # day 1 of a new owner: no MANIFEST, one demo file; catalogue from a snapshot of the first system
        rc, out, err = run("catalogue", "--os-repo", self.os_repo, "--out", os.path.join(self.tmp, "cat.json"), env=self.env)
        self.assertEqual(rc, 0, err)
        demo_repo = os.path.join(self.tmp, "other", "example-system", "example-core")
        os.makedirs(os.path.join(demo_repo, "demos"))
        d = open(EXAMPLE).read().replace('"os-core", "agent-repos", "backup"', '"ok-mod", "needy-mod", "new-mod"')
        d = d.replace('"briefing", "plaud-pull"', '"broken-mod"')
        open(os.path.join(demo_repo, "demos", "example.toml"), "w").write(d)
        m = self.collect("--os-repo", demo_repo, "--catalogue", os.path.join(self.tmp, "cat.json"))
        self.assertEqual(m["generated_on"]["owner"], "example")
        st = {r["module"]: r["state"] for r in m["installs"]}
        self.assertEqual(st["ok-mod"], "running")          # bins/requires probed on this machine
        self.assertEqual(st["needy-mod"], "incomplete")
        self.assertEqual(st["new-mod"], "declared")        # selected, no probe available
        self.assertEqual(st["broken-mod"], "available")    # optional
        self.assertEqual(st["paused-mod"], "available")    # in the catalogue, not selected
        self.assertEqual(st["not-a-catalogue-module"], "unknown")
        stub = next(c for c in m["catalogue"] if c["id"] == "not-a-catalogue-module")
        self.assertEqual(stub["prov"], "mock")
        self.assertEqual(m["counts"]["mock"], 5)                    # the stub + the four undefined core agents
        rc, out, err = run("check", "--os-repo", demo_repo, "--catalogue", os.path.join(self.tmp, "cat.json"),
                           "--alta-root", self.root, env=self.env)
        self.assertEqual(rc, 0, out + err)
        self.assertIn("5 MAQUETTE", out)
        self.assertIn("MOCK catalogue not-a-catalogue-module", out)

    def test_examples_are_marked(self):
        m = self.collect("--os-repo", self.os_repo, "--no-checks", "--examples")
        ex = [o for o in m["owners"] if o["slug"] == "example"]
        self.assertEqual(ex[0]["prov"], "example")
        self.assertTrue(all(r["prov"] == "example" for r in m["installs"] if r["owner"] == "example"))

    def test_build_and_modules(self):
        rc, out, err = run("build", "--os-repo", self.os_repo, "--alta-root", self.root, "--no-checks", env=self.env)
        self.assertEqual(rc, 0, err)
        page = open(os.path.join(self.env["ALTA_MAP_HOME"], "site", "modules.html")).read()
        self.assertIn("needy-mod", page)
        for name in ("rhythms.html", "universe.html"):   # module rhythms: rendered next to the Modules list
            self.assertTrue(os.path.exists(os.path.join(self.env["ALTA_MAP_HOME"], "site", name)), out)
        rc, out, err = run("modules", "--os-repo", self.os_repo, "--alta-root", self.root, "--state", "incomplete", env=self.env)
        self.assertEqual(rc, 0, err)
        self.assertIn("needy-mod", out)
        self.assertNotIn("ok-mod", out)

    def write_system_toml(self, body):
        os.makedirs(os.path.join(self.tmp, "cfg"), exist_ok=True)
        open(self.env["ALTA_SYSTEM_TOML"], "w").write(body)

    def test_owner_from_system_toml_and_peers_opaque(self):
        self.write_system_toml('owner = "alice"\nos_repo = "%s"\n\n[peers.bob]\nname = "Bob"\nvia = "alta-exchange"\n'
                               'modules = ["x"]\nstatus = "running"\n' % self.os_repo)
        rc, out, err = run("collect", "--json", "--no-checks", "--alta-root", self.root, env=self.env)
        self.assertEqual(rc, 0, err)
        m = json.loads(out)
        self.assertEqual(m["generated_on"]["owner"], "alice")       # system.toml wins over the org folder name
        self.assertEqual([o["slug"] for o in m["owners"]], ["alice"])
        self.assertEqual(len(m["peers"]), 1)
        peer = m["peers"][0]
        self.assertEqual(set(peer), {"slug", "name", "kind", "via", "src", "prov"})   # no modules, no status
        self.assertEqual(peer["prov"], "declared")
        self.assertFalse(any(r["owner"] == "bob" for r in m["installs"]))

    def test_malformed_system_toml_is_an_error(self):
        self.write_system_toml('owner = \n')
        rc, out, err = run("collect", "--json", "--no-checks", env=self.env)
        self.assertEqual(rc, 2, out + err)

    def test_other_owner_demos_not_read(self):
        os.makedirs(os.path.join(self.os_repo, "demos"))
        shutil.copy(EXAMPLE, os.path.join(self.os_repo, "demos", "someone.toml"))
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        self.assertEqual([o["slug"] for o in m["owners"]], ["tester"])
        self.assertFalse(any(r["owner"] != "tester" for r in m["installs"]))

    def test_core_agents_sources_and_holders(self):
        views = os.path.join(self.os_repo, "architect")
        os.makedirs(views)
        open(os.path.join(views, "views.yaml"), "w").write(textwrap.dedent("""\
            modules: {}
            holders:
              run: {element: Fire, holder: "operator", watched_by: {controller: {element: Water, who: "pulse.py"}, mother: {element: Wood, who: "main"}}}
            """))
        eng = os.path.join(self.tmp, "engine")
        os.makedirs(os.path.join(eng, "agents", "operator"))
        open(os.path.join(eng, ".alta-engine"), "w").close()
        open(os.path.join(eng, "agents", "chart.json"), "w").write(json.dumps(
            {"schema": "alta.chart/0.2", "name": "core-agents", "version": "0.5.0", "agents": {"operator": {"instructions": "operator/AGENTS.md"}},
             "extensions": {"ai.altasystem.engine": {"kind": "team", "agents": {"operator": {"domain": "operations"}}}}}))
        m = self.collect("--os-repo", self.os_repo, "--no-checks", "--engine", eng)
        core = {a["id"]: a for a in m["core_agents"]}
        self.assertEqual(list(core), ["architect", "operator", "reviewer", "guardian"])
        self.assertEqual(core["operator"]["element"], "Fire")
        self.assertEqual(core["operator"]["prov"], "declared")
        self.assertEqual(core["operator"]["definition"]["where"], "engine")
        self.assertEqual(core["operator"]["holder"]["watched_by"]["controller"]["who"], "pulse.py")
        self.assertEqual(core["guardian"]["prov"], "mock")           # no definition, no workspace: MAQUETTE
        cat = {c["id"]: c for c in m["catalogue"]}
        self.assertEqual(cat["agent-operator"]["source"], "engine")
        self.assertEqual(cat["ok-mod"]["source"], "owner")
        self.assertEqual(m["counts"]["sources"]["engine"], 1)

    def test_daemon_from_workspace_and_name_never_a_template_hint(self):
        # A fresh OpenClaw: IDENTITY.md still in its template state, the name set by `openclaw agents set-identity`.
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        self.assertEqual(m["daemon"]["prov"], "mock")                  # no workspace, no config: no source
        self.assertIsNone(m["daemon"]["name"])
        ws = os.path.join(self.tmp, ".openclaw", "workspace")
        os.makedirs(ws)
        with open(os.path.join(ws, "IDENTITY.md"), "w") as f:
            f.write("# IDENTITY.md - Who Am I?\n\n- **Name:**\n  _(pick something you like)_\n- **Creature:**\n  _(AI? robot?)_\n")
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        self.assertEqual(m["daemon"]["prov"], "measured")              # its workspace is there
        self.assertIsNone(m["daemon"]["name"])                         # the template's hint is no name
        with open(os.path.join(self.tmp, ".openclaw", "openclaw.json"), "w") as f:
            json.dump({"agents": {"entries": {"main": {"identity": {"name": "nova"}}}}}, f)
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        self.assertEqual(m["daemon"]["name"], "nova")
        self.assertEqual(m["daemon"]["name_src"]["key"], "agents.entries.main.identity.name")
        with open(os.path.join(ws, "IDENTITY.md"), "w") as f:
            f.write("- **Name:** Vega\n")
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        self.assertEqual(m["daemon"]["name"], "Vega")                  # IDENTITY.md first
        self.assertEqual(m["counts"]["mock"], 4)                       # the Daemon is not one of the counted rows

    def test_daemon_read_from_the_runtime_profile_home(self):
        # A named second install (alta-runtime §2.3): ALTA_RUNTIME_PROFILE=work, the runtime's home is ~/.openclaw-work.
        self.env["ALTA_RUNTIME_PROFILE"] = "work"
        ws = os.path.join(self.tmp, ".openclaw-work", "workspace")
        os.makedirs(ws)
        with open(os.path.join(ws, "IDENTITY.md"), "w") as f:
            f.write("- **Name:** Orion\n")
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        self.assertEqual(m["daemon"]["name"], "Orion")
        self.assertEqual(m["daemon"]["prov"], "measured")
        self.assertFalse(os.path.exists(os.path.join(self.tmp, ".openclaw")), [os.path.join(d, f) for d, _, fs in os.walk(os.path.join(self.tmp, ".openclaw")) for f in fs + ["/"]])   # nothing read or written there
        # The server's ALTA_RUNTIME_HOME wins over the profile.
        other = os.path.join(self.tmp, "elsewhere")
        os.makedirs(os.path.join(other, "workspace"))
        with open(os.path.join(other, "workspace", "IDENTITY.md"), "w") as f:
            f.write("- **Name:** Lyra\n")
        self.env["ALTA_RUNTIME_HOME"] = other
        self.assertEqual(self.collect("--os-repo", self.os_repo, "--no-checks")["daemon"]["name"], "Lyra")

    def write_layout(self, body):
        open(os.path.join(self.os_repo, "overlays", "galaxy", "layout.toml"), "w").write(body)

    def test_layout_mock_unless_linked(self):
        self.write_layout('[[group]]\nid = "co"\nname = "A company"\nkind = "company"\n'
                          'items = [{name = "Drawn only"}, {name = "Real", module = "ok-mod"}, {name = "Ghost", module = "no-such"}]\n')
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        lay = {e["id"]: e for e in m["layout"]}
        self.assertEqual(lay["co"]["prov"], "mock")                  # hand-drawn group: MAQUETTE
        self.assertEqual(lay["co"]["kind"], "company")
        self.assertEqual(lay["co/0"]["prov"], "mock")
        self.assertIsNone(lay["co/0"]["src"])
        self.assertEqual(lay["co/0"]["drawn_from"]["key"], "group[0].items[0]")
        self.assertEqual(lay["co/1"]["prov"], "declared")             # linked to a catalogue module: real
        self.assertEqual(lay["co/1"]["state"], "running")
        self.assertEqual(lay["co/2"]["prov"], "mock")                 # unknown module: stays MAQUETTE, WARN
        self.assertTrue(any("no-such" in w for w in m["notes"]["warn"]))
        self.assertEqual(m["counts"]["mock"], 4 + 3)                  # four undefined core agents + three drawn
        rc, out, err = run("check", "--os-repo", self.os_repo, "--alta-root", self.root, env=self.env)
        self.assertIn("MOCK layout co/0", out)

    def test_automations_from_the_repo_export(self):
        # the automations of the map come from the repo's automations export (schedule,
        # module named in MANIFEST), the installed ai.altasystem LaunchAgents and the pulse's failing list.
        # A disabled automation is idle, a KeepAlive service is none; no payload text is copied.
        import plistlib, time
        auto = os.path.join(self.os_repo, "automations")
        os.makedirs(auto)
        jobs = [{"id": "a1", "name": "Morning brief", "agentId": "main", "enabled": True,
                 "schedule": {"kind": "cron", "expr": "10 6 * * *", "tz": "UTC"},
                 "payload": {"kind": "agentTurn", "message": "PRIVATE-PAYLOAD"}, "description": "PRIVATE-DESC"},
                {"id": "a2", "name": "Ops watch", "agentId": "operator", "enabled": True,
                 "schedule": {"kind": "every", "everyMs": 300000}},
                {"id": "a3", "name": "Old job", "agentId": "reviewer", "enabled": False,
                 "schedule": {"kind": "cron", "expr": "0 20 * * 0"}}]
        for j in jobs:
            open(os.path.join(auto, j["id"] + ".json"), "w").write(json.dumps(j))
        open(os.path.join(self.os_repo, "MANIFEST.yaml"), "w").write(MANIFEST.replace(
            'ok-mod:      {layer: catalogue, phase: run, check: ["true"], requires: {bins: [sh]}}',
            'ok-mod:      {layer: catalogue, phase: run, check: ["true"], requires: {bins: [sh]}, '
            'automations: [{id: a1, name: "Morning brief"}]}'))
        la = os.path.join(self.tmp, "LaunchAgents")
        os.makedirs(la)
        with open(os.path.join(la, "ai.altasystem.galaxy-status.plist"), "wb") as f:
            plistlib.dump({"Label": "ai.altasystem.galaxy-status", "StartInterval": 900}, f)
        with open(os.path.join(la, "ai.altasystem.daemon.plist"), "wb") as f:
            plistlib.dump({"Label": "ai.altasystem.daemon", "KeepAlive": True}, f)
        st = os.path.join(self.tmp, "status.json")
        open(st, "w").write(json.dumps({"ts_s": time.time() - 60,
                                        "vitals": {"automations": {"failing": ["Ops watch"], "overdue": []}}}))
        self.env.update(ALTA_LIFECYCLE_STATUS=st, ALTA_LAUNCHAGENTS_DIR=la)
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        a = {x["id"]: x for x in m["automations"]}
        self.assertEqual(sorted(a), ["a1", "a2", "a3", "ai.altasystem.galaxy-status"])
        self.assertEqual((a["a1"]["module"], a["a1"]["period_s"], a["a1"]["times"]), ("ok-mod", 86400, ["06:10"]))
        self.assertEqual((a["a2"]["state"], a["a2"]["period_s"], a["a2"]["prov"]), ("error", 300, "measured"))
        self.assertEqual(a["a3"]["state"], "idle")
        self.assertEqual(a["ai.altasystem.galaxy-status"]["period_s"], 900)
        self.assertNotIn("PRIVATE-", json.dumps(m))

    def test_automations_from_the_gateway_on_fresh_install(self):
        # a fresh install has no automations export in the OS repo: the Gateway's list (every page) is the source.
        # Its copy wins over the repo's on id, its run record gives the state, the MANIFEST names the module by name,
        # and nothing but id, name, enabled, agentId, schedule and state is kept.
        import time
        bindir = os.path.join(self.tmp, "bin")
        os.makedirs(bindir)
        now = int(time.time() * 1000)
        p1 = {"jobs": [{"id": "g1", "name": "Daemon \u00b7 rhythm", "agentId": "main", "enabled": True,
                        "schedule": {"kind": "every", "everyMs": 1800000}, "payload": {"message": "PRIVATE-PAYLOAD"},
                        "state": {"consecutiveErrors": 0, "lastRunStatus": "ok", "nextRunAtMs": now + 60000}}],
              "offset": 0, "limit": 1, "hasMore": True, "nextOffset": 1, "total": 2}
        p2 = {"jobs": [{"id": "g2", "name": "Memory Dreaming", "agentId": "main", "enabled": True,
                        "description": "PRIVATE-DESC", "schedule": {"kind": "cron", "expr": "0 3 * * *"},
                        "state": {"consecutiveErrors": 2, "lastRunStatus": "error"}}],
              "offset": 1, "limit": 1, "hasMore": False, "total": 2}
        open(os.path.join(bindir, "p1.json"), "w").write(json.dumps(p1))
        open(os.path.join(bindir, "p2.json"), "w").write(json.dumps(p2))
        oc = os.path.join(bindir, "openclaw")
        open(oc, "w").write('#!/bin/sh\ncase "$1" in automations) cat "%s/p1.json";; gateway) cat "%s/p2.json";; '
                            '*) exit 3;; esac\n' % (bindir, bindir))
        os.chmod(oc, 0o755)
        open(os.path.join(self.os_repo, "MANIFEST.yaml"), "w").write(MANIFEST.replace(
            'ok-mod:      {layer: catalogue, phase: run, check: ["true"], requires: {bins: [sh]}}',
            'ok-mod:      {layer: catalogue, phase: run, check: ["true"], requires: {bins: [sh]}, '
            'automations: [{name: "Memory Dreaming"}]}'))
        self.env.pop("ALTA_AUTOMATIONS_LIST")
        self.env.update(ALTA_OPENCLAW_BIN=oc, ALTA_LAUNCHAGENTS_DIR=os.path.join(self.tmp, "none"))
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        a = {x["id"]: x for x in m["automations"]}
        self.assertEqual(sorted(a), ["g1", "g2"])
        self.assertEqual((a["g1"]["period_s"], a["g1"]["state"], a["g1"]["prov"]), (1800, "ok", "measured"))
        self.assertEqual((a["g2"]["module"], a["g2"]["state"], a["g2"]["times"]), ("ok-mod", "error", ["03:00"]))
        cache = os.path.join(self.env["ALTA_MAP_HOME"], "automations-live.json")
        self.assertTrue(os.path.exists(cache))
        for text in (json.dumps(m), open(cache).read()):
            self.assertNotIn("PRIVATE-", text)

    def test_cheng_signals(self):
        # cheng = the controller holds a lot AND the controlled side stalls, both measured over 7 days; one signal
        # alone is a strict-but-useful control (ok); a missing journal is `unmeasured`; only counts leave the journals.
        sys.path.insert(0, os.path.join(REPO, "views", "galaxy"))
        import lens_data
        from datetime import datetime
        now = 1796300000
        life, rev = os.path.join(self.tmp, "life"), os.path.join(self.tmp, "rev")
        os.makedirs(os.path.join(life, "guardian"))
        with open(os.path.join(life, "pulse.jsonl"), "w") as f:
            for i in range(20):
                f.write(json.dumps({"ts_s": now - i * 900, "anomalies": ["ram-low(8%)"] if i < 10 else [],
                                    "vitals": {"heavy": ["build"] if i < 4 else []},
                                    "escalation": {"budget": {"over": i < 8}}}) + "\n")
            f.write(json.dumps({"ts_s": now - 9 * 86400, "anomalies": ["old"], "escalation": {"budget": {"over": True}}}) + "\n")
        with open(os.path.join(life, "guardian", "actions.jsonl"), "w") as f:
            f.write(json.dumps({"ts": "2026-12-01T10:00:00+0700", "verb": "defer", "marker": "PROPOSED",
                                "reason": "PRIVATE-REASON"}) + "\n")
        autos = [{"enabled": True, "agent": "operator", "state": "error", "name": "Ops"},
                 {"enabled": True, "agent": "main", "state": "ok", "name": "Dreaming"}]
        act = {"branches": [{"name": "build/a", "at": "2026-11-20T10:00:00+00:00"},
                            {"name": "build/b", "at": "2026-11-21T10:00:00+00:00"}], "merges_7d": 0}
        c = lens_data.control_signals(life, rev, act, autos, now_s=now)
        P = {(p["controller"], p["controlled"]): p for p in c["pairs"]}
        self.assertEqual(c["pulses"], 20)
        self.assertEqual(P[("Water", "Fire")]["state"], "cheng")          # 8/20 over budget, Operator job failing
        self.assertEqual(P[("Water", "Fire")]["pressure"]["value"], 0.4)
        self.assertEqual(P[("Metal", "Wood")]["state"], "cheng")          # 2 branches > 3 days, no merge in 7 days
        self.assertEqual(P[("Wood", "Earth")]["state"], "ok")             # heavy + low RAM 4 times, memory jobs fine
        self.assertEqual(P[("Fire", "Metal")]["state"], "unmeasured")     # no reviewer state dir
        self.assertEqual(P[("Earth", "Water")]["state"], "unmeasured")
        self.assertNotIn("PRIVATE-", json.dumps(c))
        os.makedirs(rev)
        for i in (1, 2, 3, 4, 5):
            os.makedirs(os.path.join(rev, datetime.fromtimestamp(now - i * 86400).strftime("%Y-%m-%d")))
        c = lens_data.control_signals(life, rev, act, autos, now_s=now, cfg={"busy_share": 0.9})
        P = {(p["controller"], p["controlled"]): p for p in c["pairs"]}
        self.assertEqual((P[("Fire", "Metal")]["state"], P[("Fire", "Metal")]["stagnation"]["value"]), ("ok", 2))
        # a detached engine checkout: no build branch, no merge -> nothing held, not a stall
        c = lens_data.control_signals(life, rev, {"branches": [], "merges_7d": 0}, autos, now_s=now)
        mw = [p for p in c["pairs"] if p["controller"] == "Metal"][0]
        self.assertEqual((mw["state"], mw["stagnation"]["value"], mw["stagnation"]["over"]), ("ok", 0, False))
        c = lens_data.control_signals(os.path.join(self.tmp, "none"), rev, {}, [], now_s=now)
        self.assertEqual({p["state"] for p in c["pairs"]}, {"unmeasured"})

    def test_cheng_on_the_map(self):
        # the map carries the cheng signals
        import time
        life = self.env["ALTA_LIFE_DIR"]
        os.makedirs(life)
        with open(os.path.join(life, "pulse.jsonl"), "w") as f:
            for i in range(8):
                f.write(json.dumps({"ts_s": int(time.time()) - i * 900, "anomalies": [],
                                    "escalation": {"budget": {"over": True}}}) + "\n")
        lst = os.path.join(self.tmp, "list.json")
        open(lst, "w").write(json.dumps({"jobs": [{"id": "o1", "name": "Ops", "agentId": "operator", "enabled": True,
                                                   "schedule": {"kind": "every", "everyMs": 600000},
                                                   "state": {"consecutiveErrors": 3}}]}))
        self.env["ALTA_AUTOMATIONS_LIST"] = lst
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        self.assertEqual([p["state"] for p in m["control"]["pairs"] if p["controller"] == "Water"], ["cheng"])

    def test_orphans(self):
        # an automation of an archived module and one whose agent does not exist are orphans, a held one is not
        open(os.path.join(self.os_repo, "MANIFEST.yaml"), "a").write(
            "  old-mod:     {layer: catalogue, phase: archived, automations: [{id: a1}]}\n"
            "  held-mod:    {layer: catalogue, phase: run, automations: [{id: a3}]}\n")
        auto = os.path.join(self.os_repo, "automations")
        os.makedirs(auto)
        for j in ({"id": "a1", "name": "Old digest", "agentId": "operator"},
                  {"id": "a2", "name": "Ghost sync", "agentId": "ghost-agent"},
                  {"id": "a3", "name": "Held job", "agentId": "operator"},
                  {"id": "a4", "name": "Default agent job"}):
            open(os.path.join(auto, j["id"] + ".json"), "w").write(json.dumps(
                dict(j, enabled=True, schedule={"kind": "cron", "expr": "0 4 * * *"})))
        m = self.collect("--os-repo", self.os_repo, "--no-checks")
        orph = {a["id"]: a.get("orphan") for a in m["automations"]}
        self.assertIn("archived", orph["a1"])
        self.assertIn("ghost-agent", orph["a2"])
        self.assertIsNone(orph["a3"])
        self.assertIsNone(orph["a4"])          # no agent id: the default agent holds it

    def test_cron_periods(self):
        import importlib.machinery, importlib.util
        ld = importlib.machinery.SourceFileLoader("alta_map_tool", TOOL)
        mod = importlib.util.module_from_spec(importlib.util.spec_from_loader("alta_map_tool", ld))
        ld.exec_module(mod)
        self.assertEqual(mod.cron_period("30 6 * * *"), (86400, ["06:30"]))
        self.assertEqual(mod.cron_period("0 20 * * 0"), (604800, None))
        self.assertEqual(mod.cron_period("*/10 6-9 * * *")[0], 3600)
        self.assertEqual(mod.cron_period("0 18 1 * *")[0], 2630016)
        self.assertEqual(mod.cron_period("not cron"), (None, None))
        self.assertEqual(mod.launchagent_schedule({"StartCalendarInterval": {"Hour": 1, "Minute": 0}}), (86400, ["01:00"]))
        self.assertEqual(mod.launchagent_schedule({"KeepAlive": True}), (None, None))

    def test_clean_mac_no_overlays(self):
        # card 6c896b76: a clean Mac installed from the Engine has no overlays/galaxy/ at all (no layout.toml or
        # pending.toml). alta-map build still writes the map and the Modules list at the default path under the (fake)
        # HOME, with no error for the missing files.
        shutil.rmtree(os.path.join(self.os_repo, "overlays"))
        self.write_system_toml('owner = "tester"\nos_repo = "%s"\n' % self.os_repo)
        env = dict(self.env, ALTA_MAP_HOME="")                         # the job's default output folder
        rc, out, err = run("build", "--no-checks", env=env)
        self.assertEqual(rc, 0, out + err)
        share = os.path.join(self.tmp, ".local", "share", "galaxy")
        page = open(os.path.join(share, "site", "modules.html"), encoding="utf-8").read()
        self.assertNotIn("__DATA__", page)
        m = json.load(open(os.path.join(share, "system-map.json")))
        self.assertEqual(m["notes"]["fail"], [])
        for msg in m["notes"]["warn"] + (out + err).splitlines():
            self.assertNotRegex(msg.lower(), r"layout\.toml|pending\.toml|traceback|error")
        self.assertNotIn("WARN", out + err)
        self.assertNotIn("/users/", page.lower())

    def test_secret_values_never_read(self):
        src = open(TOOL).read()
        self.assertNotIn('"-w"', src)
        self.assertNotIn('"-g"', src)


if __name__ == "__main__":
    unittest.main(verbosity=1)
