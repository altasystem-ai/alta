"""The channel against a fake rmapi and a fake openclaw, in a temporary home: no network, no tablet.
Run with the Python of the pages: ~/.local/share/rmc-venv/bin/python -m unittest (tests/selftest.sh does)."""
import importlib.machinery, importlib.util, io, json, os, stat, sys, tempfile, unittest, uuid, zipfile

HERE = os.path.dirname(os.path.realpath(__file__))
T = tempfile.mkdtemp(prefix="rmchannel-test-")
os.environ.update(HOME=T, RM_CHANNEL_STATE=T + "/state", RM_CHANNEL_MEDIA=T + "/media", RM_TREE_CACHE=T + "/tree.cache", XDG_BIN_HOME=T + "/bin")
os.makedirs(T + "/.local/bin"); os.symlink(os.path.join(HERE, "..", "..", "remarkable-tools", "rm-append-lines.py"), T + "/.local/bin/rm-append-lines.py")
loader = importlib.machinery.SourceFileLoader("channel", os.path.join(HERE, "..", "remarkable-channel"))
ch = importlib.util.module_from_spec(importlib.util.spec_from_loader("channel", loader)); sys.dont_write_bytecode = True; loader.exec_module(ch)

from rmscene import scene_items as si
from rmscene.crdt_sequence import CrdtSequenceItem
from rmscene.scene_stream import AuthorIdsBlock, MigrationInfoBlock, PageInfoBlock, SceneGroupItemBlock, SceneLineItemBlock, SceneTreeBlock, TreeNodeBlock, write_blocks
from rmscene.tagged_block_common import CrdtId, LwwValue


def ink(*heights):
    """A page of the tablet with one stroke per height (none: a page only opened)."""
    b = [AuthorIdsBlock(author_uuids={1: uuid.UUID(int=1)}), MigrationInfoBlock(migration_id=CrdtId(1, 1), is_device=True),
         PageInfoBlock(loads_count=1, merges_count=0, text_chars_count=0, text_lines_count=0),
         SceneTreeBlock(tree_id=CrdtId(0, 11), node_id=CrdtId(0, 0), is_update=True, parent_id=CrdtId(0, 1)),
         TreeNodeBlock(si.Group(node_id=CrdtId(0, 1))), TreeNodeBlock(si.Group(node_id=CrdtId(0, 11), label=LwwValue(timestamp=CrdtId(0, 12), value="Layer 1"))),
         SceneGroupItemBlock(parent_id=CrdtId(0, 1), item=CrdtSequenceItem(item_id=CrdtId(0, 13), left_id=CrdtId(0, 0), right_id=CrdtId(0, 0), deleted_length=0, value=CrdtId(0, 11)))]
    left = CrdtId(0, 0)
    for n, y in enumerate(heights):
        pts = [si.Point(x=x, y=y, speed=3, direction=0, width=12, pressure=130) for x in range(-300, 300, 20)]
        b.append(SceneLineItemBlock(parent_id=CrdtId(0, 11), item=CrdtSequenceItem(item_id=CrdtId(1, 16 + n), left_id=left, right_id=CrdtId(0, 0), deleted_length=0,
                 value=si.Line(color=si.PenColor.BLACK, tool=si.Pen.FINELINER_2, points=pts, thickness_scale=2.0, starting_length=0.0)))); left = CrdtId(1, 16 + n)
    out = io.BytesIO(); write_blocks(out, b, options={"version": "3.6"}); return out.getvalue()


class FakeCloud(ch.Cloud):
    """The tablet's cloud in memory, seen through the same calls and the same tree file as rmapi's."""
    def __init__(self): self.docs = {}; self.calls = []; self.down = False; self.cut_put = False; self.blobs = {}; self.gen = 1; self.was = None; self.forced = 0
    def add(self, name, parent="", pages=None, folder=False, pdf=None):
        i = str(uuid.uuid4()); self.docs[i] = dict(name=name, parent=parent, folder=folder, pages=pages or {}, pdf=pdf); return i
    def path(self, i): d = self.docs[i]; return (self.path(d["parent"]) if d["parent"] else "") + "/" + d["name"]
    def at(self, path): return next((i for i in self.docs if self.path(i) == path), None)
    def run(self, *a, cwd=None, timeout=0):
        self.calls.append(a)
        if self.down: raise ch.Retry("no network")
        if a[0] == "ls":
            h = lambda b: ch.hashlib.sha256(b).hexdigest()
            with open(ch.CACHE, "w") as f: json.dump({"Docs": [{"DocumentID": i, "Metadata": {"visibleName": d["name"], "type": "CollectionType" if d["folder"] else "DocumentType", "parent": d["parent"]},
                                 "Files": [{"DocumentID": f"{i}/{p}.rm", "Hash": h(b)} for p, b in d["pages"].items()] + [{"DocumentID": i + ".content", "Hash": "x"}]} for i, d in self.docs.items()]}, f)
        elif a[0] == "mkdir": up, name = a[1].rsplit("/", 1); self.add(name, self.at(up) or "", folder=True)
        elif a[0] == "get":
            i = self.at(a[1]); d = self.docs[i]
            with zipfile.ZipFile(os.path.join(cwd, d["name"] + ".rmdoc"), "w") as z:
                z.writestr(i + ".content", d["zip"] if "zip" in d and {p for p, _ in ch.page_ids(json.loads(d["zip"]))} >= set(d["pages"]) else json.dumps({"cPages": {"pages": [{"id": p, "idx": {"timestamp": "1:2", "value": "b" + chr(97 + k)}} for k, p in enumerate(d["pages"])]}}))
                for p, b in d["pages"].items(): z.writestr(f"{i}/{p}.rm", b)
                if d["pdf"]: z.writestr(i + ".pdf", d["pdf"])
        elif a[0] == "put":
            self.add(os.path.basename(a[1])[:-4], self.at(a[2]), pdf=__import__("pathlib").Path(a[1]).read_bytes())
            if self.cut_put: self.cut_put = False; raise ch.Retry("cut after the upload")
        return ""
    def files(self, i):
        d = self.docs[i]; d.setdefault("zip", json.dumps({"cPages": {"pages": [{"id": p, "idx": {"timestamp": "1:2", "value": "b" + chr(97 + k)}} for k, p in enumerate(d["pages"])]}}).encode())
        return {f"{i}/{p}.rm": b for p, b in d["pages"].items()} | {i + ".content": d["zip"], i + ".metadata": d.get("meta") or json.dumps({"visibleName": d["name"], "parent": d["parent"], "kept": 1}).encode()}
    def root(self):
        sha = lambda b: ch.hashlib.sha256(b).hexdigest(); rows = []; total = 0
        for i in sorted(self.docs):
            f = sorted((n, sha(b), b) for n, b in self.files(i).items()); self.blobs.update({h: b for _, h, b in f})
            size = sum(len(x[2]) for x in f); index = (f"4\n0:{i}:{len(f)}:{size}\n" + "".join(f"{x[1]}:0:{x[0]}:0:{len(x[2])}\n" for x in f)).encode(); h = sha(index)
            if self.docs[i].get("v3"): index = b"3\n" + index.split(b"\n", 2)[2]; h = sha(b"".join(bytes.fromhex(x[1]) for x in f))      # as rmapi sends a document
            self.blobs[h] = index
            rows.append(f"{h}:0:{i}:{len(f)}:{size}\n"); total += size
        top = (f"4\n0:.:{len(rows)}:{total}\n" + "".join(rows)).encode(); self.blobs[sha(top)] = top; return sha(top)
    def http(self, method, path, body=None, name=None):
        """The cloud itself: files known by their hash, and one list of documents that changes only from the version it was read at."""
        if self.down: raise ch.Retry("no network")
        now = self.root(); self.gen += now != self.was; self.was = now; h = path.rsplit("/", 1)[1]
        if method == "GET": return json.dumps({"hash": now, "generation": self.gen}).encode() if h == "root" else self.blobs[h]
        if h != "root": self.blobs[h] = body; self.meanwhile(name); return b""
        r = json.loads(body)
        if r["generation"] != self.gen: raise ch.Retry("changed meanwhile")
        self.forced += 1; docs = [l.split(":") for l in self.blobs[r["hash"]].decode().split("\n")[2:] if l]; assert {d[2] for d in docs} == set(self.docs)
        for d in docs:
            f = {l.split(":")[2]: self.blobs[l.split(":")[0]] for l in (lambda t: t[2 if t[0] == "4" else 1:])(self.blobs[d[0]].decode().split("\n")) if l}; i = d[2]; self.docs[i]["v3"] = self.blobs[d[0]].startswith(b"3"); assert json.loads(f[i + ".metadata"])["kept"] == 1
            self.docs[i]["zip"] = f[i + ".content"]; self.docs[i]["meta"] = f[i + ".metadata"]; self.docs[i]["pages"] = {n.split("/")[1][:-3]: b for n, b in f.items() if n.endswith(".rm")}
        assert self.root() == r["hash"], "the lists sent are not the ones the cloud makes of the same files"
        if self.cut_put: self.cut_put = False; raise ch.Retry("cut after the upload")
        return b"{}"
    def meanwhile(self, name): pass


class FakeAgents:
    def __init__(self): self.said = []; self.page = "Bonjour"; self.lang = ""; self.fail = 0; self.rows = [dict(id="main", name="Echo"), dict(id="operator", name="Operator"), dict(id="ideation", name="Idéation"), dict(id="spirit-guide-3", name="Spirit Guide")]
    def list(self): return self.rows
    def ask(self, agent, session, text):
        if self.fail: self.fail -= 1; raise ch.Retry("the model is away")
        if session.startswith("remarkable-read-"):
            for p in [l for l in text.splitlines() if l.endswith(".png")]: assert os.path.getsize(p) > 500
            self.read = text; return f"Voici :\n<page{self.lang}>{self.page}</page>"
        self.said.append((agent, session, text)); return "## Oui\n\nUne **idée** forte 🎉.\n\n- un\n- deux\n\nEt après ?"
    @property
    def answered(self): return [s[0] for s in self.said]


class Rounds(unittest.TestCase):
    def setUp(self):
        ch.shutil.rmtree(ch.STATE_DIR, ignore_errors=True)
        self.t = 1_800_000_000; self.cloud = FakeCloud(); self.oc = FakeAgents()
        self.diary = self.cloud.add("Journal", pages={"p": ink(10)}); self.round()
        self.alta = self.cloud.at("/Alta"); self.idea = self.cloud.at("/Alta/Idéation")
    def round(self, seconds=60):
        self.t += seconds
        c = ch.Channel({"folder": "/Alta", "quiet": 90, "agents": None, "rmapi": None}, self.cloud, self.oc, lambda: self.t); c.tick(); self.c = c; return c
    def rounds(self, n=4):
        for _ in range(n): self.round()
    def answers(self): return [i for i, d in self.cloud.docs.items() if d["name"].startswith(("Answer", "Réponse"))]

    def test_a_folder_per_agent_the_main_one_has_the_top(self):
        self.assertTrue(self.idea and self.cloud.at("/Alta/Spirit Guide")); self.assertIsNone(self.cloud.at("/Alta/Operator")); self.assertIsNone(self.cloud.at("/Alta/Echo"))
        self.cloud.docs[self.idea]["name"] = "Mes idées"; self.rounds(2); self.assertIsNone(self.cloud.at("/Alta/Idéation"))      # renamed: not made again

    def test_the_folder_gives_the_agent_and_the_answer_comes_next_to_the_page(self):
        n = self.cloud.add("Retraite", self.idea, {"p": ink(10)}); self.oc.page = "#pdf Bonjour"; self.rounds()
        self.assertEqual(self.oc.answered, ["ideation"]); a, = self.answers(); self.assertEqual(self.cloud.docs[a]["parent"], self.idea)
        self.assertEqual(self.cloud.docs[n]["pages"], {"p": ink(10)}); self.rounds(5); self.assertEqual(len(self.oc.said), 1)

    def test_the_top_folder_goes_to_the_main_agent(self):
        self.cloud.add("Note", self.alta, {"p": ink(10)}); self.rounds(); self.assertEqual(self.oc.answered, ["main"])

    def test_nothing_outside_the_folder_is_ever_downloaded(self):
        self.cloud.docs[self.diary]["pages"]["p"] = ink(10, 20); self.rounds()
        self.assertFalse([c for c in self.cloud.calls if c[0] == "get"]); self.assertEqual(self.oc.said, [])

    def test_a_page_still_being_written_waits(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(10)}); self.round()
        for k in range(5): self.cloud.docs[n]["pages"]["p"] = ink(*range(10, 30 + 10 * k, 10)); self.round()
        self.assertEqual(self.oc.said, []); self.rounds(3); self.assertEqual(len(self.oc.said), 1)

    def test_more_ink_is_a_new_message_with_only_what_is_new(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(10)}); self.rounds(); self.cloud.docs[n]["pages"]["p"] = ink(10, 90); self.oc.page = "Suite"; self.rounds()
        self.assertIn("<earlier>\nBonjour\n[Echo: ", self.oc.read); self.assertEqual([s[1] for s in self.oc.said], [f"remarkable-{n}"] * 2)

    def test_writing_on_the_answer_goes_on_with_the_same_agent_and_conversation(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(10)}); self.oc.page = "#pdf @ideation une idée"; self.rounds(); a, = self.answers()
        self.cloud.docs[a]["pages"] = {"q": ink(40)}; self.oc.page = "#pdf D'accord"; self.rounds()
        self.assertEqual([s[:2] for s in self.oc.said], [("ideation", f"remarkable-{n}")] * 2); self.assertEqual(len(self.answers()), 2)

    def test_the_first_line_sets_the_agent_of_the_notebook_and_a_mention_only_the_message(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(10)}); self.oc.page = "Agent : idéation\nUne idée"; self.rounds()
        self.cloud.docs[n]["pages"]["q"] = ink(20); self.oc.page = "Et @spirit guide, qu'en penser ?"; self.rounds()
        self.cloud.docs[n]["pages"]["r"] = ink(30); self.oc.page = "Suite"; self.rounds()
        self.assertEqual(self.oc.answered, ["ideation", "spirit-guide-3", "ideation"])

    def test_a_page_only_opened_is_not_a_message(self):
        self.cloud.add("Note", self.alta, {"p": ink()}); self.rounds(6); self.assertEqual(self.oc.said, []); self.assertEqual(self.c.s["docs"] and len([c for c in self.cloud.calls if c[0] == "get"]), 1)

    def test_a_failure_is_tried_again_and_said_once_on_the_tablet(self):
        self.cloud.add("Note", self.alta, {"p": ink(10)}); self.oc.fail = 6; self.rounds(130)
        self.assertEqual(self.oc.answered, ["main"]); self.assertEqual(len([d for d in self.cloud.docs.values() if d["name"].startswith("Not answered yet")]), 1); self.assertEqual(self.answers(), []); self.assertEqual(self.cloud.forced, 1)

    def test_a_cut_upload_never_asks_nor_sends_twice(self):
        self.cloud.add("Note", self.alta, {"p": ink(10)}); self.oc.page = "#pdf x"; self.cloud.cut_put = True; self.rounds(8); self.assertEqual(len(self.oc.said), 1); self.assertEqual(len(self.answers()), 1)

    def test_two_answers_of_the_same_minute_have_two_names(self):
        self.oc.page = "#pdf x"
        for _ in range(2): self.cloud.add("Note", self.alta if _ else self.idea, {"p": ink(10)})
        for d in self.cloud.docs.values():
            if d["name"] == "Note": d["parent"] = self.alta
        two = [i for i, d in self.cloud.docs.items() if d["name"] == "Note"]; self.cloud.docs[two[1]]["name"] = "Note."; self.rounds()
        self.assertEqual(len(self.answers()), 2)

    def test_the_words_around_the_answer_follow_the_language_of_the_page(self):
        self.oc.lang = ' lang="fr"'; self.oc.page = "#pdf x"; self.cloud.add("Note", self.alta, {"p": ink(10)}); self.rounds(); a, = self.answers()
        self.assertTrue(self.cloud.docs[a]["name"].startswith("Réponse"))

    def talk(self, *heights):
        n = self.cloud.add("Note", self.alta, {"p": ink(*heights)}); self.oc.page = "Une idée"; self.rounds(); return n, self.cloud.docs[n]

    def test_the_answer_is_written_under_the_last_line_and_the_talk_goes_on(self):
        n, d = self.talk(300); page = d["pages"]["p"]; self.assertTrue(page.startswith(ink(300)) and len(page) > len(ink(300)) + 1000); self.assertEqual(self.answers(), [])
        self.assertNotIn("#", self.oc.said[0][2].split("[How")[0]); self.rounds(6); self.assertEqual(len(self.oc.said), 1)     # its own writing is not a message
        d["pages"]["q"] = ink(200); self.oc.page = "Et encore"; self.rounds(); self.assertEqual(len(self.oc.said), 2); self.assertEqual(self.answers(), [])
        d["pages"]["r"] = ink(200); self.oc.page = "#pdf La suite"; self.rounds(); self.assertEqual(len(self.answers()), 1); self.assertEqual(self.cloud.forced, 2)
        d["pages"]["s"] = ink(200); self.oc.page = "#ici Enfin"; self.rounds(); self.assertEqual((len(self.answers()), self.cloud.forced), (1, 3))

    def test_what_the_agent_wrote_is_told_apart_from_what_is_added_under_it(self):
        n, d = self.talk(300); self.cloud.docs[n]["pages"]["p"] += b""; from rmscene import read_blocks
        rm, _, _ = ch.write_rows(d["pages"]["p"], ["x"], 1700); d["pages"]["p"] = rm; self.oc.page = "Suite"; self.rounds(); self.assertIn("[Echo: ", self.oc.read); self.assertEqual(len(self.oc.said), 2)

    def test_no_room_left_takes_a_new_page_right_after(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(1700), "z": ink()}); self.oc.page = "#ici x"; self.rounds(); d = self.cloud.docs[n]
        self.assertEqual(d["pages"]["p"], ink(1700)); order = [p["id"] for p in json.loads(d["zip"])["cPages"]["pages"]]; self.assertEqual((order[0], order[-1], len(order)), ("p", "z", 3))
        idx = [p["idx"]["value"] for p in json.loads(d["zip"])["cPages"]["pages"]]; self.assertEqual(idx, sorted(idx))

    def test_the_answers_of_one_page_stay_in_their_order(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(1700), "z": ink()}); self.oc.page = "Un"; self.rounds(); d = self.cloud.docs[n]
        first = next(p for p in d["pages"] if p not in ("p", "z")); size = len(d["pages"][first]); d["pages"] = {p: d["pages"][p] for p in ("p", first, "z")}
        d["pages"]["p"] = ink(1700, 1760); self.oc.page = "Deux"; self.rounds()      # under the first answer, on its page
        self.assertEqual(set(d["pages"]), {"p", first, "z"}); self.assertGreater(len(d["pages"][first]), size); self.assertEqual(len(self.oc.said), 2)
        full, _, _ = ch.write_rows(d["pages"][first], ["x"], 1700); self.c.s["docs"][n]["seen"][first] = ch.hashlib.sha256(full).hexdigest(); self.c.keep()
        d["pages"][first] = full; d["pages"]["p"] = ink(1700, 1760, 1770); self.oc.page = "Trois"; self.rounds()
        order = [p["id"] for p in json.loads(d["zip"])["cPages"]["pages"]]; self.assertEqual((order[:2], order[-1], len(order)), (["p", first], "z", 4))

    def test_a_pdf_gets_its_answer_on_a_page_right_after_the_one_written_on(self):
        import pymupdf
        b = pymupdf.open(); [b.new_page() for _ in range(2)]; at = lambda k: {"timestamp": "1:2", "value": k}
        n = self.cloud.add("Brief", self.alta, {"p": ink(300)}, pdf=b.tobytes()); d = self.cloud.docs[n]
        content = {"fileType": "pdf", "pageCount": 2, "cPages": {"pages": [{"id": "p", "idx": at("ba"), "redir": at(0)}, {"id": "q", "idx": at("bb"), "redir": at(1)}]}}
        d["zip"] = json.dumps(content).encode(); self.oc.page = "Pourquoi ?"; self.rounds(6); got = json.loads(d["zip"]); rows = got["cPages"]["pages"]
        self.assertEqual((self.answers(), len(self.oc.said), got["pageCount"], len(rows)), ([], 1, 3, 3)); self.assertEqual(d["pages"]["p"], ink(300))
        self.assertEqual((rows[0]["id"], rows[2]["id"]), ("p", "q")); self.assertNotIn("redir", rows[1]); self.assertEqual(ch.page_ids(got), [("p", 0), (rows[1]["id"], None), ("q", 1)])

    def test_a_pdf_with_the_older_list_of_pages_gets_its_answer_the_same_way(self):
        import pymupdf
        b = pymupdf.open(); [b.new_page() for _ in range(2)]; n = self.cloud.add("Annoté", self.alta, {"p": ink(300)}, pdf=b.tobytes()); d = self.cloud.docs[n]
        d["zip"] = json.dumps({"fileType": "pdf", "formatVersion": 1, "pageCount": 2, "pages": ["p", "q"], "redirectionPageMap": [0, 1]}).encode(); self.oc.page = "Pourquoi ?"; self.rounds(6); got = json.loads(d["zip"])
        self.assertEqual((self.answers(), len(self.oc.said), got["pageCount"], got["redirectionPageMap"], got["pages"][0], got["pages"][2]), ([], 1, 3, [0, -1, 1], "p", "q"))
        self.assertEqual(ch.page_ids(got)[1], (got["pages"][1], None)); self.assertIn(got["pages"][1], d["pages"]); self.assertEqual(d["pages"]["p"], ink(300)); self.assertNotIn("cPages", got)

    def test_a_pdf_never_opened_on_the_tablet_gets_a_document(self):
        self.cloud.add("Brief", self.alta, {"p": ink(300)}, pdf=b"%PDF-1.4"); real = ch.draw; ch.draw = lambda rm, base, number, png: real(rm, None, None, png)
        import pymupdf; b = pymupdf.open(); b.new_page(); next(d for d in self.cloud.docs.values() if d["name"] == "Brief")["pdf"] = b.tobytes()
        try: self.rounds(6)
        finally: ch.draw = real
        self.assertEqual((len(self.answers()), self.cloud.forced), (1, 0))

    def test_the_way_of_answering_is_picked_or_set_and_shows_on_the_page(self):
        say = self.oc.ask; self.oc.ask = lambda a, s, t: ("" if s.startswith("remarkable-read-") else "<mode>vision</mode>\n") + say(a, s, t)
        n = self.cloud.add("Idées", self.idea, {"p": ink(300)}); self.oc.page = "Alta partout"; self.rounds(); text = lambda: self.c.s["docs"][n]["text"]
        self.assertIn("[Ways of answering.", self.oc.said[0][2]); self.assertIn("[Idéation (vision): ", text()["p"]); self.assertNotIn("<mode>", text()["p"])
        self.cloud.docs[n]["pages"]["q"] = ink(300); self.oc.page = "@alta cto\nComment ?"; self.rounds(); self.assertEqual(self.oc.answered, ["ideation"] * 2)
        self.assertIn('chose the way of answering, "cto"', self.oc.said[1][2]); self.assertNotIn("@alta", self.oc.said[1][2]); self.assertIn("[Idéation (CTO): ", text()["q"])
        self.cloud.docs[n]["pages"]["r"] = ink(300); self.oc.page = "Et après ?"; self.rounds(); self.assertIn('"cto"', self.oc.said[2][2]); self.assertEqual(self.answers(), [])

    def test_the_recall_of_the_ways_of_answering_is_made_from_the_real_ones(self):
        self.round(); title = ch.guide(self.c, "fr"); i = self.cloud.at("/" + title); import pymupdf
        d = pymupdf.open("pdf", self.cloud.docs[i]["pdf"]); text = " ".join("".join(p.get_text() for p in d).split()); d[0].get_pixmap(dpi=150).save(os.environ.get("GUIDE_PNG", T + "/guide.png"))
        for x in ("@alta vision", "@alta cto", "@alta projet", "@alta critique", "@alta journal", "@alta auto"): self.assertEqual(len(d), 1); self.assertIn(x, text); self.assertNotEqual(ch.asked_mode(x, ch.modes(), "?")[1], "?")
        self.rounds(4); self.assertEqual(self.oc.said, [])

    def test_a_cut_while_writing_in_the_notebook_never_writes_twice(self):
        self.cloud.cut_put = True; self.talk(300); self.rounds(6); self.assertEqual((self.cloud.forced, len(self.oc.said), self.answers()), (1, 1, []))

    def test_ink_added_while_the_agent_thinks_is_kept_and_answered(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(300)}); self.oc.page = "#ici x"; ask = self.oc.ask
        def slow(agent, session, text):
            if not session.startswith("remarkable-read-") and not self.oc.said: self.cloud.docs[n]["pages"]["p"] = ink(300, 400)
            return ask(agent, session, text)
        self.oc.ask = slow; self.rounds(8); d = self.cloud.docs[n]; self.assertTrue(d["pages"]["p"].startswith(ink(300, 400))); self.assertEqual(len(self.oc.said), 2)

    def test_ink_that_arrives_during_the_send_is_never_written_over(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(300)}); self.oc.page = "#ici x"
        def meanwhile(name):
            if name == "root.docSchema": self.cloud.docs[n]["pages"]["p"] = ink(300, 400); self.cloud.meanwhile = lambda _: None
        self.cloud.meanwhile = meanwhile; self.rounds(8); self.assertTrue(self.cloud.docs[n]["pages"]["p"].startswith(ink(300, 400))); self.assertEqual(self.answers(), [])
        self.assertFalse([c for c in self.cloud.calls if "--force" in c]); self.assertEqual(ch.crc32c(b"123456789"), 0xE3069283)

    def test_a_notebook_rmapi_has_just_sent_is_written_to_and_a_list_that_does_not_read_back_is_not(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(300)}); other = self.cloud.add("Autre", self.alta, {"p": ink(10)}); self.oc.page = "#ici x"
        for i in (n, other): self.cloud.docs[i]["v3"] = True
        self.rounds(); self.assertGreater(len(self.cloud.docs[n]["pages"]["p"]), len(ink(300))); self.assertFalse(self.cloud.docs[n]["v3"]); self.assertEqual(self.answers(), [])
        m = self.cloud.add("Abîmée", self.alta, {"p": ink(300)}); real = self.cloud.http; before = self.cloud.forced
        self.cloud.http = lambda method, path, body=None, name=None: real(method, path, body, name).replace(b":0:" + m.encode() + b".content", b":1:" + m.encode() + b".content") if name == m + ".docSchema" else real(method, path, body, name)
        self.rounds(12); self.assertEqual(self.cloud.docs[m]["pages"]["p"], ink(300)); self.assertEqual((len(self.answers()), self.cloud.forced), (1, before))

    def test_a_document_the_cloud_refuses_again_and_again_gets_one_answer_apart(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(300)}); real = self.cloud.http
        def refuses(method, path, body=None, name=None):
            if name == "roothash": raise ch.Retry("changed meanwhile")
            return real(method, path, body, name)
        self.cloud.http = refuses; self.rounds(150); self.assertEqual((len(self.answers()), len(self.oc.said)), (1, 1)); self.assertEqual(self.cloud.docs[n]["pages"]["p"], ink(300))

    def test_a_notebook_that_cannot_be_written_to_gets_a_document(self):
        n = self.cloud.add("Note", self.alta, {"p": ink(300)}); self.oc.page = "#ici x"; real = ch.write_in
        def no(*a): raise ValueError("odd notebook")
        ch.write_in = no
        try: self.rounds(12)
        finally: ch.write_in = real
        self.assertEqual((len(self.answers()), len(self.oc.said)), (1, 1)); self.assertEqual(self.cloud.docs[n]["pages"]["p"], ink(300))

    def test_no_network_then_back(self):
        self.cloud.add("Note", self.alta, {"p": ink(10)}); self.cloud.down = True
        for _ in range(5):
            with self.assertRaises(ch.Retry): self.round()
        self.cloud.down = False; self.rounds(); self.assertEqual(len(self.oc.said), 1)

    def test_what_was_in_the_folder_before_is_not_a_message(self):
        ch.shutil.rmtree(ch.STATE_DIR); self.cloud.add("Vieux", self.alta, {"p": ink(10)}); self.rounds(6); self.assertEqual(self.oc.said, [])


class Pieces(unittest.TestCase):
    A = [dict(id="main", name="Altaïs"), dict(id="ideation", name="Idéation"), dict(id="spirit-guide-3", name="Spirit Guide"), dict(id="eden--doctor", name="Doctor")]
    def test_names_written_by_hand(self):
        for w, a in (("idéation", "ideation"), ("Ideatlon", "ideation"), ("ALTAIS", "main"), ("spirit guide", "spirit-guide-3"), ("doctor", "eden--doctor"), ("bob", None), ("", None)): self.assertEqual(ch.find_agent(w, self.A), a, w)
    def test_route(self):
        r = lambda t, n=None, f="main": ch.route(t, self.A, n, f)[0]
        self.assertEqual(r("écrire à moi@doctor.com"), "main"); self.assertEqual(r("Salut @ Idéation !"), "ideation"); self.assertEqual(r("@inconnu bonjour", f="ideation"), "ideation")
        self.assertEqual(r("x", "ideation"), "ideation"); self.assertEqual(r("@altaïs x", "ideation"), "main"); self.assertEqual(r("l'agent : une idée de roman"), "main")
    def test_modes(self):
        k = ch.modes({"poème": {"when": "a plan to test", "how": "Look for what breaks."}, "project": False}); a = lambda t, b=None: ch.asked_mode(t, k, b)
        self.assertEqual(sorted(k), ["critique", "cto", "journal", "poème", "vision"]); k = ch.modes()
        self.assertEqual(a("@alta vision\nAlta partout"), ("Alta partout", "vision")); self.assertEqual([a(f"@alta {x}")[1] for x in ("critique", "journal", "projet", "Critque")], ["critique", "journal", "project", "critique"]); self.assertEqual(a("Une idée @Alta CTO"), ("Une idée", "cto")); self.assertEqual(a("@alta mode chef de projet : découper"), ("découper", "project"))
        self.assertEqual(a("@alta visoin Alta"), ("Alta", "vision")); self.assertEqual(a("Suite", "cto"), ("Suite", "cto")); self.assertEqual(a("@alta auto Suite", "cto"), ("Suite", None))
        self.assertEqual(a("@alta peux-tu regarder ?", "cto"), ("@alta peux-tu regarder ?", "cto")); self.assertEqual(a("la vision de alta cto"), ("la vision de alta cto", None))
        self.assertIn("- vision: for", ch.way(k, None)[0]); self.assertNotIn("numbered", ch.way(k, "vision")[0])
    def test_tags(self):
        self.assertEqual(ch.tags("#ici Bonjour", False), ("Bonjour", True)); self.assertEqual(ch.tags("Bonjour\n# lci", False), ("Bonjour", True)); self.assertEqual(ch.tags("Le #pdf", True), ("Le", False)); self.assertEqual(ch.tags("ici, le n#icicle", True), ("ici, le n#icicle", True))
    def test_between(self):
        for a, b in (("ba", None), ("ba", "bb"), ("ba", "bab"), ("ba", "baz"), ("ba", "baa" + "c"), ("bam", None)):
            m = ch.between(a, b); self.assertTrue(a < m and (b is None or m < b), (a, m, b))
    def test_a_long_answer_by_hand_loses_no_word(self):
        t = ch.by_hand("**Œuvre** « ça » — l’été…\n\n- un 🎉 mot"); self.assertEqual(t, 'Œuvre "ça" - l\'été...\n\nun  mot'); long = " ".join(f"mot{n}" for n in range(500))
        rows = ch.rows_of(long); self.assertEqual(" ".join(rows), long); rm, left, first = ch.write_rows(ch.blank_page(), rows, ch.TOP); self.assertTrue(left and first)
    def test_a_sign_never_begins_a_line_by_hand(self):
        for n in range(40, 60): self.assertFalse([l for l in ch.rows_of("m" * n + " bonjour : " * 8 + "ça va ?") if l[0] in ":?"])
    def test_words_of_openclaw(self):
        self.assertEqual(ch.spoken('log\n{"status":"ok","result":{"payloads":[{"text":"a"},{"text":"b"}]}}'), ("a\n\nb", False)); self.assertTrue(ch.spoken('{"status":"error"}')[1]); self.assertTrue(ch.spoken("")[1])
    def test_own_name(self):
        w = tempfile.mkdtemp()
        for text, name in (("- **Name:** Altaïs\n- **Emoji:** x", "Altaïs"), ("- **Name:**\n  _(pick something you like)_\n", None), ("- **Name:**\n  Echo\n", "Echo"), ("- **Name:**\n- **Creature:** x\n", None)):
            open(w + "/IDENTITY.md", "w").write(text); self.assertEqual(ch.own_name(w), name, text)
    def test_a_long_answer_makes_pages_with_room_to_write(self):
        import pymupdf
        p = T + "/a.pdf"; ch.answer_pdf(p, ch.WORDS["fr"], "Note", "Idéation", "x", "lu", "## Titre\n\n" + "Une phrase <assez> longue. " * 400 + "\n\n1. un\n2. deux"); d = pymupdf.open(p)
        self.assertGreater(len(d), 4); self.assertIn("<assez>", d[0].get_text())


if __name__ == "__main__": unittest.main()
