#!/usr/bin/env python3
"""engine/scripts/run/alta-output and lib/alta_output.py (the extension ai.altasystem.output, RFC 0057), in a temporary HOME with a
fake browser: what may be chosen, what is saved, what is made, and what a broken program or a new version of the chart
costs."""
import datetime
import json
import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.realpath(__file__))
ENGINE = os.path.dirname(HERE)
COMMAND = os.path.join(ENGINE, "scripts", "run", "alta-output")
sys.path.insert(0, os.path.join(ENGINE, "lib"))
import alta_output as O  # noqa: E402

T = lambda en: {"en": en, "fr": en + " (fr)"}  # noqa: E731
OUTPUT = {
    "renderings": ["page", "message", "speech"],
    "page": {"size": "A5", "maxPages": 2, "theme": "look.css", "density": ["comfortable", "dense"]},
    "sections": {
        "agenda": {"type": "timeline", "title": T("Today"), "max": 4},
        "news": {"type": "list", "title": T("News"), "ask": "What is new."},
        "todo": {"type": "checklist", "title": T("To do"), "max": 9},
        "day": {"type": "text", "title": T("The day"), "maxChars": 60},
    },
    "editions": {"morning": {"title": T("Morning"), "sections": ["agenda", "news", "todo"], "required": ["todo"]},
                 "evening": {"title": T("Evening"), "sections": ["day"], "renderings": ["message"]}},
    "cut": ["news", "agenda"],
    "custom": {"max": 1, "types": ["facts", "text"], "maxItems": 3},
}
# One page for each 6 items of the document it prints.
BROWSER = """#!/usr/bin/env python3
import sys, urllib.parse
if "--use-mock-keychain" not in sys.argv:
    sys.exit(3)   # on a Mac the browser would open a window about the keychain
src = open([a for a in sys.argv if a.startswith("file://")][0][7:], encoding="utf-8").read()
out = [a for a in sys.argv if a.startswith("--print-to-pdf=")][0].split("=", 1)[1]
n = max(1, -(-src.count("<li>") // 6))
open(out, "wb").write(b"%PDF-1.4\\n" + b"<< /Type /Pages >>\\n" + b"<< /Type /Page >>\\n" * n)
"""
GOOD = 'print(\'{"items": [{"label": "Price", "value": "61"}]}\')\n'


def head(**e):
    return {"editions": {"morning": e}}


class Rules(unittest.TestCase):
    def bad(self, h):
        return [O.told(p) for p in O.resolve(OUTPUT, h)[1]]

    def test_defaults(self):
        editions, problems = O.resolve(OUTPUT, {}, "fr")
        self.assertEqual(problems, [])
        self.assertEqual([s["title"] for s in editions["morning"]["sections"]], ["Today (fr)", "News (fr)", "To do (fr)"])
        self.assertEqual(editions["evening"]["renderings"], ["message"])

    def test_shown(self):
        out = {**OUTPUT, "sections": {**OUTPUT["sections"], "news": {**OUTPUT["sections"]["news"], "renderings": ["page"]}}}
        e = O.resolve(out, {}, "fr")[0]["morning"]
        kept = [(s, {"items": [{"text": s["id"], "time": "09:00"}], "say": f"say {s['id']}"}) for s in e["sections"]]
        self.assertEqual([s["id"] for s, _ in O.shown(kept, "page")], ["agenda", "news", "todo"])
        for made in (O.message_text(e, kept, "today"), O.speech_text(e, kept)):
            self.assertIn("todo", made); self.assertNotIn("news", made)

    def test_french_of_canada(self):
        e = O.resolve(OUTPUT, {}, "fr")[0]["morning"]
        s = {**e["sections"][0], "type": "facts"}
        made = [O.message_text({**e, "language": code}, [(s, {"items": [{"label": "a", "value": "1"}]})], "today") for code in ("fr", "fr-CA", "en-CA")]
        self.assertEqual(made[0], made[1]); self.assertNotEqual(made[0], made[2])

    def test_french_signs(self):
        self.assertEqual(O.esc("Quoi ? « Oui » : 5 % à 09:00 :)"), "Quoi\u00a0? «\u00a0Oui\u00a0»\u00a0: 5\u00a0% à 09:00\u00a0:)")
        self.assertEqual(O.esc("run :help"), "run :help")

    def test_pages(self):
        out = {**OUTPUT, "editions": {"morning": {"title": T("Morning"), "sections": ["agenda", {"id": "news", "page": T("Papers")}, {"id": "todo", "page": True}]}}}
        opened = lambda h: [s["page"] for s in O.resolve(out, h, "fr")[0]["morning"]["sections"]]  # noqa: E731
        self.assertEqual(opened({}), [False, "Papers (fr)", True])
        # The owner's list keeps the pages of the chart, until it opens one itself.
        self.assertEqual(opened(head(sections=["todo", {"id": "news", "max": 2}])), [True, "Papers (fr)"])
        self.assertEqual(opened(head(sections=["news", {"id": "todo", "page": "To do"}])), [False, "To do"])
        self.assertIn("title of that page", self.bad(head(sections=[{"id": "todo", "page": ""}]))[0])
        # A section with nothing in it leaves its page to the next one; a page with nothing in it is not there.
        e = {"title": "M", "sections": [{"id": "a", "page": False}, {"id": "b", "page": "B"}, {"id": "c", "page": False}, {"id": "d", "page": True}]}
        say = lambda *ids: O.sheets_html(e, [({"id": i, "type": "text", "title": i}, {"text": "x"}) for i in ids], "today")  # noqa: E731
        self.assertEqual([len(x) - 1 for x in say("a", "b", "c", "d")], [1, 2, 1])
        self.assertIn('<h1>B</h1>', say("a", "c")[1][0])
        self.assertIn("<h1>M</h1>", say("c")[0][0]); self.assertEqual(len(say("a", "d")), 2); self.assertEqual(say("a", "d")[1][0], "")

    def test_bold(self):
        kept = [({"id": "a", "type": "list", "title": "A", "renderings": O.RENDERINGS}, {"items": [{"text": "**Ann** : 2 ** 3 <i>", "note": "to **do**"}]})]
        page = O.block_html(*kept[0])
        self.assertIn("<b>Ann</b>\u00a0: 2 ** 3 &lt;i&gt;", page); self.assertIn("to <b>do</b>", page)
        e = {"title": "M", "language": "en"}
        self.assertIn("- *Ann* : 2 ** 3 <i> (to *do*)", O.message_text(e, kept, "today")); self.assertIn("Ann : 2 ** 3", O.speech_text(e, kept)); self.assertNotIn("**Ann", O.speech_text(e, kept))

    def test_choices(self):
        editions, problems = O.resolve(OUTPUT, head(title=" Mine ", language="de", maxPages=1, density="dense", renderings=["page"], sections=[
            {"id": "coin", "title": "Coin", "max": 2, "custom": {"type": "facts", "script": "coin"}}, {"id": "todo", "title": "Heute", "max": 3}]))
        self.assertEqual(problems, [])
        e = editions["morning"]
        self.assertEqual([(s["id"], s["title"], s["max"]) for s in e["sections"]], [("coin", "Coin", 2), ("todo", "Heute", 3)])
        self.assertEqual((e["title"], e["language"], e["maxPages"], e["density"]), ("Mine", "de", 1, "dense"))

    def test_refused(self):
        for h, words in [
            ({"other": 1}, "`other` is not known"),
            ({"editions": {"noon": {}}}, "there is no edition `noon`"),
            (head(html="<b>"), "`html` is not known"),
            (head(maxPages=3), "maxPages: 3 is not between 1 and 2"),
            (head(title="x" * 61), "title: 1 to 60 characters"), (head(title="a\nb"), "title: 1 to 60 characters"),
            (head(maxPages=True), "maxPages: True"),
            (head(density="tiny"), "density"),
            (head(renderings=["fax"]), "renderings: fax"),
            (head(language="French"), "language"),
            (head(sections=["agenda"]), "todo cannot be left out"),
            (head(sections=["todo", "todo"]), "todo is listed twice"),
            (head(sections=["todo", "weather"]), "weather is not a section of this chart"),
            (head(sections=[{"id": "todo", "max": 10}]), "todo: max: between 1 and 9"),
            (head(sections=["todo", {"id": "day", "max": 1}]), "has no items"),
            (head(sections=["todo", {"id": "news", "title": "News", "custom": {"type": "text", "ask": "Something new."}}]), "news is a section of the chart"),
            (head(sections=["todo", {"id": "q", "title": "Q", "custom": {"type": "list", "ask": "Something new."}}]), "cannot be added here"),
            (head(sections=["todo", {"id": "q", "title": "Q", "custom": {"type": "text"}}]), "either `ask`"),
            (head(sections=["todo", {"id": "q", "custom": {"type": "text", "ask": "Something new."}}]), "has a title"),
            (head(sections=["todo", {"id": "q", "title": "Q", "custom": {"type": "facts", "script": "../x"}}]), "script: the name"),
            (head(sections=["todo"] + [{"id": f"q{i}", "title": "Q", "custom": {"type": "text", "ask": "Something new."}} for i in range(2)]), "1 sections of the owner's own at most"),
        ]:
            self.assertTrue(any(words in b for b in self.bad(h)), f"{words}: {self.bad(h)}")

    def test_a_new_version_of_the_chart(self):
        chosen = head(maxPages=2, sections=[{"id": "todo", "max": 9}, "news", {"id": "coin", "title": "Coin", "custom": {"type": "facts", "script": "coin"}}])
        new = json.loads(json.dumps(OUTPUT))
        new["sections"]["tasks"] = new["sections"].pop("todo"); del new["sections"]["news"]
        new["editions"]["morning"] = {"title": T("Morning"), "sections": ["agenda", "tasks"], "required": ["tasks"]}
        new["renamed"] = {"todo": "tasks"}; new["page"]["maxPages"] = 1
        editions, notes = O.settle(new, chosen)
        self.assertEqual([s["id"] for s in editions["morning"]["sections"]], ["tasks", "coin"])
        self.assertEqual(editions["morning"]["maxPages"], 1)
        self.assertEqual(len(notes), 2, notes)

    def test_settle_always_ends_with_something_that_holds(self):
        for h in ([], {"editions": 3}, {"editions": {"morning": 4, "noon": {}}}, head(sections="x", html=1), head(sections=[7, {"id": "x"}, None]), head(sections=["agenda"])):
            editions, notes = O.settle(OUTPUT, h)
            self.assertIn("todo", [s["id"] for s in editions["morning"]["sections"]], h)

    def test_blocks(self):
        good = {"text": {"text": "a"}, "callout": {"text": "a", "say": "b"}, "list": {"items": [{"text": "a", "flag": True}]}, "checklist": {"items": []},
                "timeline": {"items": [{"time": "09:30", "text": "a"}]}, "facts": {"items": [{"label": "a", "value": "1"}]}, "lines": {"items": [{"text": "a"}]}}
        self.assertEqual(set(good), set(O.BLOCKS))
        for k, d in good.items():
            self.assertIsNone(O.block_problem(k, d))
        for k, d in [("text", {}), ("text", {"text": " "}), ("text", "a"), ("list", {"items": ["a"]}), ("list", {"items": [{"note": "a"}]}), ("list", {"items": [{"text": "a", "flag": "yes"}]}),
                     ("timeline", {"items": [{"time": "9h", "text": "a"}]}), ("facts", {"items": [{"label": "a", "value": 1}]}), ("lines", {"items": [{"text": "a", "note": "b"}]})]:
            self.assertIsNotNone(O.block_problem(k, d), (k, d))


class Command(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.home = os.path.realpath(self.tmp.name)
        self.chart = os.path.join(self.home, "chart")
        self.put("chart/chart.json", json.dumps({"schema": "alta.chart/0.2", "name": "brief", "version": "1.0.0", "displayName": T("Briefs"), "description": "Briefs",
                                                  "extensions": {"ai.altasystem.output": {"output": OUTPUT}}}))
        self.put("chart/look.css", "h1 { color: red }")
        self.put("browser", BROWSER); os.chmod(os.path.join(self.home, "browser"), 0o755)
        self.put(".local/state/alta/charts/brief/release.json", json.dumps({"chart": "brief", "folder": self.chart, "render": {"language": "French", "timezone": "Europe/Paris"}}))
        self.kept = ".local/share/alta/preferences/brief.md"
        self.draft = ".local/share/alta/preferences/.drafts/brief.md"

    def tearDown(self):
        self.tmp.cleanup()

    def put(self, rel, text):
        p = os.path.join(self.home, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write(text)
        return p

    def get(self, rel):
        try:
            with open(os.path.join(self.home, rel), encoding="utf-8") as f:
                return f.read()
        except OSError:
            return None

    def run_(self, *a, browser="browser", stdin=""):
        env = {"HOME": self.home, "PATH": "/usr/bin:/bin", "LANG": "C.UTF-8", "ALTA_CHROME": os.path.join(self.home, browser)}
        r = subprocess.run([sys.executable, "-I", COMMAND, *a], capture_output=True, text=True, env=env, timeout=60, input=stdin)
        return r.returncode, r.stdout + r.stderr

    def coin(self, program, where="todo"):
        self.put(self.draft, O.join(head(sections=[{"id": "coin", "title": "Coin", "custom": {"type": "facts", "script": "coin"}}, where]), "Short."))
        self.put(self.draft[:-3] + ".blocks/coin.py", program)

    def write(self, edition, sections):
        out = self.run_("start", "brief", edition)[1]
        path = out.split(" to ")[-1].split("\n")[0]
        with open(path, "w", encoding="utf-8") as f:
            f.write(sections if isinstance(sections, str) else json.dumps({"sections": sections}))
        return out

    def test_save(self):
        code, out = self.run_("save", "brief")
        self.assertEqual(code, 1); self.assertIn("there is no draft", out)
        self.put(self.draft, "---\n{\"editions\": {\"morning\": {\"maxPages\": 5}}}\n---\nx")
        code, out = self.run_("save", "brief")
        self.assertEqual(code, 1); self.assertIn("NOT SAVED", out); self.assertIsNone(self.get(self.kept))
        self.put(self.draft, "---\n{\"editions\": {\"morning\": {\"maxPages\": 1}}}\n---\nNo sport.")
        code, out = self.run_("save", "brief")
        self.assertEqual(code, 0, out); self.assertTrue(out.startswith("SAVED")); self.assertRegex(out, r"morning \(.*\): .*; in \w+, as ")
        self.assertIn("No sport.", self.get(self.kept)); self.assertIsNone(self.get(self.draft))
        self.assertEqual(self.run_("save", "brief", "-", stdin="Only words.")[0], 0)
        self.assertEqual(self.get(self.kept), "Only words.\n")
        # Measured as it is kept: what is saved once can be saved again.
        tight = "---\n" + json.dumps(head(sections=[{"id": "todo", "max": 2}, "agenda", "news"])) + "\n---\n"
        self.put(self.draft, tight + "x" * (O.MAX_PREFERENCES - len(tight) - 1))
        code, out = self.run_("save", "brief")
        self.assertEqual(code, 1); self.assertIn("once it is kept", out)

    def test_the_next_command_names_the_folder_it_was_given(self):
        # A chart not installed, from its folder: the command said next works as it is.
        os.remove(os.path.join(self.home, ".local/state/alta/charts/brief/release.json"))
        folder = os.path.dirname(self.put("my chart/chart.json", json.dumps({"schema": "alta.chart/0.2", "name": "brief", "displayName": T("Briefs"), "extensions": {"ai.altasystem.output": {"output": OUTPUT}}})))
        self.put("my chart/look.css", "h1 { color: red }")
        code, out = self.run_("show", "brief", "--from", folder)
        self.assertEqual(code, 0, out)
        self.assertIn(f"alta-output save brief --from '{folder}'", out)
        code, out = self.run_("start", "brief", "morning", "--from", folder)
        self.assertEqual(code, 0, out)
        self.assertIn(f"Then run: alta-output make brief morning --from '{folder}'", out)
        code, out = self.run_("make", "brief", "morning", "--from", folder)
        self.assertEqual(code, 1)
        self.assertIn(f"then run again: alta-output make brief morning --from '{folder}'", out)

    def test_a_program_is_tried_before_it_is_kept(self):
        for program, why in [("raise SystemExit('down')", "down"), ("print('hello')", "did not print JSON"), ("print('{\"text\": \"a\"}')", "it holds"),
                             ("print('x' * 99999)", "printed too much"), ("print('{\"items\": []}')", "no item")]:
            self.coin(program)
            code, out = self.run_("save", "brief")
            self.assertEqual(code, 1, out); self.assertIn(why, out); self.assertIsNone(self.get(self.kept))
        self.coin(GOOD)
        code, out = self.run_("save", "brief")
        self.assertEqual(code, 0, out); self.assertIn("tried coin", out)
        self.assertEqual(self.get(self.kept[:-3] + ".blocks/coin.py"), GOOD)
        # Saved again without it: it goes.
        self.put(self.draft, "Words.")
        self.run_("save", "brief")
        self.assertIsNone(self.get(self.kept[:-3] + ".blocks/coin.py"))

    def test_the_last_change_is_undone(self):
        self.assertEqual(self.run_("back", "brief")[0], 1)
        self.coin(GOOD); self.run_("save", "brief")
        first, program = self.get(self.kept), self.kept[:-3] + ".blocks/coin.py"
        self.put(self.draft, "Words."); self.run_("save", "brief")
        code, out = self.run_("back", "brief")
        self.assertEqual(code, 0, out); self.assertEqual(self.get(self.kept), first); self.assertEqual(self.get(program), GOOD)
        self.run_("back", "brief")
        self.assertEqual(self.get(self.kept), "Words.\n"); self.assertIsNone(self.get(program))
        self.run_("back", "brief")
        # A program alone that changes is a change.
        better = GOOD + "\n# better\n"
        self.coin(better); self.run_("save", "brief"); self.assertEqual(self.get(program), better)
        self.run_("back", "brief"); self.assertEqual(self.get(program), GOOD)

    def test_back_to_nothing_kept(self):
        self.put(self.draft, "Words."); self.run_("save", "brief")
        self.assertEqual(self.run_("back", "brief")[0], 0); self.assertIsNone(self.get(self.kept))
        self.assertEqual(self.run_("back", "brief")[0], 0); self.assertEqual(self.get(self.kept), "Words.\n")

    def test_midnight(self):
        out = self.write("evening", {"day": {"text": "Late."}})
        made = os.path.join(self.home, ".local/share/alta/output/brief")
        today = os.path.basename(os.path.dirname(out.split(" to ")[-1].split("\n")[0]))   # of the owner's time zone, not of this machine's
        before = (datetime.date.fromisoformat(today) - datetime.timedelta(days=1)).isoformat()
        os.rename(os.path.join(made, today), os.path.join(made, before))
        self.put(os.path.join(made, ".evening.started"), before + "\n")
        code, out = self.run_("make", "brief", "evening")
        self.assertEqual(code, 0, out); self.assertIn(before, out)
        os.utime(os.path.join(made, ".evening.started"), (0, 0))
        self.assertEqual(self.run_("make", "brief", "evening")[0], 1)

    def test_make(self):
        out = self.write("morning", {"todo": {"items": [{"text": "Call"}]}, "agenda": {"items": [{"time": "09:00", "text": "Meet"}]}})
        self.assertIn('"news" (News (fr)): What is new. 8 items at most', out)
        code, out = self.run_("make", "brief", "morning", "--json")
        d = json.loads(out)
        self.assertEqual((code, sorted(d["made"])), (0, ["message", "page", "speech"]), out)
        self.assertIn("☐ Call", self.get(d["made"]["message"])); self.assertIn("09:00, Meet.", self.get(d["made"]["speech"]))
        page = self.get(d["made"]["page"][:-4] + ".html")
        self.assertIn("color: red", page); self.assertLess(page.index("Meet"), page.index("Call")); self.assertIn("default-src 'none'", page)

    def test_a_faulty_document_is_refused_then_made_as_it_is(self):
        for doc, why in [("{\"a", "not JSON"), ('{"sections": {"todo": {"items": [{"text": "a } b"}]}', "} is missing at the very end"), ({"todo": {"items": ["Call"]}}, "todo: item 1"), ({"news": {"items": [{"text": "a"}]}}, "todo: nothing was written")]:
            self.write("morning", doc)
            code, out = self.run_("make", "brief", "morning")
            self.assertEqual(code, 1); self.assertIn("NOT MADE", out); self.assertIn(why, out)
        code, out = self.run_("make", "brief", "morning", "--as-is")
        self.assertEqual(code, 0, out); self.assertIn("PAGE ", out)

    def test_it_is_cut_to_its_pages(self):
        items = [{"text": f"n{i}"} for i in range(12)]
        self.write("morning", {"news": {"items": items}, "todo": {"items": items[:9]}})
        code, out = self.run_("make", "brief", "morning")
        self.assertEqual(code, 0, out); self.assertIn("12 items, the first 8 kept", out); self.assertIn("cut to fit: news −5", out); self.assertIn("2 page(s), 2 allowed", out)
        self.put(self.kept, O.join(head(maxPages=1), ""))
        code, out = self.run_("make", "brief", "morning")
        self.assertEqual(code, 1); self.assertIn("write less", out)
        self.assertEqual(self.run_("make", "brief", "morning", "--as-is")[0], 0)

    def test_a_program_that_fails_costs_its_section_only(self):
        self.coin(GOOD); self.run_("save", "brief")
        self.write("morning", {"todo": {"items": [{"text": "Call"}]}, "coin": {"items": [{"label": "invented", "value": "0"}]}})
        code, out = self.run_("make", "brief", "morning", "--json")
        self.assertIn("Price : 61", self.get(json.loads(out)["made"]["message"]))
        self.put(self.kept[:-3] + ".blocks/coin.py", "raise SystemExit('source down')")
        code, out = self.run_("make", "brief", "morning")
        self.assertEqual(code, 0, out); self.assertIn("REPAIR coin: exit 1: source down", out)
        made = self.get([x for x in out.splitlines() if x.startswith("MESSAGE ")][0][8:])
        self.assertIn("Call", made); self.assertNotIn("invented", made)

    def test_a_chart_with_a_long_id(self):
        name = "a-chart-with-a-name-of-forty-one-letters-"[:40] + "x"
        self.put("long/chart.json", json.dumps({"schema": "alta.chart/0.2", "name": name, "displayName": T("Briefs"), "extensions": {"ai.altasystem.output": {"output": OUTPUT}}}))
        self.put(f".local/state/alta/charts/{name}/release.json", json.dumps({"chart": name, "folder": os.path.join(self.home, "long"), "render": {}}))
        code, out = self.run_("show", name)
        self.assertEqual(code, 0, out)

    def test_no_browser_no_chart(self):
        self.write("morning", {"todo": {"items": [{"text": "Call"}]}})
        code, out = self.run_("make", "brief", "morning", browser="none")
        self.assertEqual(code, 1); self.assertIn("did not print", out)
        self.assertEqual(self.run_("show", "other")[0], 2)
        self.assertEqual(self.run_("show", "../brief")[0], 2)
        self.assertEqual(self.run_("start", "brief", "noon")[0], 2)
        self.assertEqual(self.run_("show", "brief", "--space", "work")[0], 2)
        self.assertEqual(self.run_("show", "brief", "--from", self.chart)[0], 0)


if __name__ == "__main__":
    unittest.main()
