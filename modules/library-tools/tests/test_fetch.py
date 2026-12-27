"""python -m unittest discover -s tests: selftest, contract on the connector templates, end-to-end get/buy gates (offline)."""
import contextlib, io, os, shutil, stat, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)


def run_cli(env, *args):
    """Run the CLI in-process with a fresh module state and the given env. Returns (code, output)."""
    old = dict(os.environ)
    os.environ.update(env)
    for m in [m for m in sys.modules if m.startswith("library_fetch")]:
        del sys.modules[m]
    try:
        from library_fetch import cli
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = cli.main(list(args))
        return code, buf.getvalue()
    finally:
        os.environ.clear(); os.environ.update(old)


class T(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="alf-test-")
        for d in ("lib/inbox", "ch", "owned", "state"):
            os.makedirs(os.path.join(self.tmp, d))
        for f in ("local_folder.py", "demo_store.py"):
            dst = os.path.join(self.tmp, "ch", f)
            shutil.copy(os.path.join(ROOT, "library_fetch", "templates", "connectors", f), dst)
            os.chmod(dst, stat.S_IRUSR | stat.S_IWUSR)
        with open(os.path.join(self.tmp, "owned", "deep-work.txt"), "w") as f:
            f.write("Deep work text\n")
        cfg = os.path.join(self.tmp, "cfg.yaml")
        with open(cfg, "w") as f:
            f.write(f'enabled: [local_folder, demo_store]\nlocal_folder: {{path: "{self.tmp}/owned"}}\n'
                    'demo_store: {mock: true}\npurchase: {monthly_cap: {amount: 10, currency: EUR}}\n')
        self.env = {"ALTA_LIBRARY_ROOT": f"{self.tmp}/lib", "ALTA_LIBRARY_CONFIG": cfg,
                    "ALTA_LIBRARY_CHANNELS_DIR": f"{self.tmp}/ch", "ALTA_LIBRARY_STATE": f"{self.tmp}/state"}

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def test_selftest(self):
        self.assertEqual(run_cli(self.env, "selftest")[0], 0)

    def test_check(self):
        code, out = run_cli(self.env, "check")
        self.assertEqual(code, 0, out)

    def test_contract_examples(self):
        for f in ("local_folder.py", "demo_store.py"):
            code, out = run_cli(self.env, "contract", f"{self.tmp}/ch/{f}", "--live", "--query",
                                "deep work" if f.startswith("local") else "demo systems thinking", "--fetch")
            self.assertEqual(code, 0, out)

    def test_get_free(self):
        run_cli(self.env, "search", "deep", "work")
        code, out = run_cli(self.env, "get", "local_folder:deep-work.txt", "--topic", "test")
        self.assertEqual(code, 0, out)
        self.assertTrue(os.path.isfile(f"{self.tmp}/lib/_sources/deep-work/source.json"))

    def test_buy_gates(self):
        run_cli(self.env, "search", "demo", "systems", "thinking")
        self.assertIn("get never buys", run_cli(self.env, "get", "demo_store:demo-001", "--topic", "t")[1])
        self.assertIn("above --max", run_cli(self.env, "buy", "demo_store:demo-001", "--topic", "t", "--max", "5", "EUR")[1])
        self.assertIn("currency mismatch", run_cli(self.env, "buy", "demo_store:demo-001", "--topic", "t", "--max", "9", "USD")[1])
        self.assertIn("--max", run_cli(self.env, "buy", "demo_store:demo-001", "--topic", "t")[1])
        code, out = run_cli(self.env, "buy", "demo_store:demo-001", "--topic", "t", "--max", "10", "EUR")
        self.assertEqual(code, 0, out)
        out = run_cli(self.env, "buy", "demo_store:demo-001", "--topic", "t", "--max", "10", "EUR", "--slug", "again")[1]
        self.assertIn("monthly cap", out)
        log = open(f"{self.tmp}/state/spend.jsonl").read()
        self.assertEqual(log.count('"bought"'), 1)

    def _buy_with(self, purchase):
        """buy with a connector whose purchase() ends with that line; then the answer of a second buy."""
        p = os.path.join(self.tmp, "ch", "demo_store.py")
        with open(p) as f:
            text = f.read()
        head, _, _ = text.partition("        sku = candidate[\"id\"].split(\":\", 1)[1]\n        amount, cur = self.quote(sku)")
        self.assertNotEqual(head, text)
        with open(p, "w") as f:
            f.write(head + f"        {purchase}\n")
        run_cli(self.env, "search", "demo", "systems", "thinking")
        buy = ("buy", "demo_store:demo-001", "--topic", "t", "--max", "10", "EUR")
        return run_cli(self.env, *buy), run_cli(self.env, *buy)

    def test_unknown_purchase_counts_in_the_cap(self):
        (code, out), (_, again) = self._buy_with('raise TimeoutError("no answer from the store")')
        self.assertEqual(code, 1)
        self.assertIn("may have been paid", out)
        self.assertIn("monthly cap: 7.5 + 7.5 > 10", again)

    def test_refused_purchase_costs_nothing(self):
        (code, out), (_, again) = self._buy_with('raise NotBought("sold out")')
        self.assertEqual(code, 1)
        self.assertIn("sold out", out)
        self.assertNotIn("monthly cap", again)

    def test_purchase_in_another_currency_counts_the_quoted_price(self):
        _, (_, again) = self._buy_with('return {"file": "", "order_id": "x", "amount": 9, "currency": "USD"}')
        self.assertIn("monthly cap: 7.5 + 7.5 > 10", again)

    def test_two_purchases_at_once_count_each_other(self):
        run_cli(self.env, "search", "demo", "systems", "thinking")
        ps = [subprocess.Popen([sys.executable, "-m", "library_fetch.cli", "buy", "demo_store:demo-001", "--topic", "t",
                                "--max", "10", "EUR", "--slug", f"copy-{i}"], cwd=ROOT, env={**os.environ, **self.env},
                               stdout=subprocess.PIPE, text=True) for i in range(6)]
        outs = [p.communicate()[0] for p in ps]
        self.assertEqual(sum("monthly cap" in o for o in outs), 5, outs)
        with open(f"{self.tmp}/state/spend.jsonl") as f:
            self.assertEqual(f.read().count('"status": "attempt"'), 1)

    def test_buy_needs_cap(self):
        with open(self.env["ALTA_LIBRARY_CONFIG"], "a") as f:
            f.write("purchase: {}\n")
        run_cli(self.env, "search", "demo", "systems", "thinking")
        self.assertIn("monthly_cap", run_cli(self.env, "buy", "demo_store:demo-001", "--topic", "t", "--max", "10", "EUR")[1])

    def _finalize(self, name, data):
        """Write one fetched file into a fresh _sources/<slug>/ and run the core finalize() on it."""
        run_cli(self.env, "check")  # fresh module state under self.env
        from library_fetch import cli
        slug = os.path.splitext(name)[0]
        dest = os.path.join(self.tmp, "lib", "_sources", slug)
        os.makedirs(dest)
        path = os.path.join(dest, name)
        with open(path, "wb") as f:
            f.write(data)
        c = {"id": f"local_folder:{name}", "channel": "local_folder", "url": path, "title": slug, "author": "",
             "year": None, "licence": "user-owned"}
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = cli.finalize(c, slug, dest, path, "test")
        return code, buf.getvalue(), dest, path

    def _source(self, dest):
        import json
        with open(os.path.join(dest, "source.json")) as f:
            return json.load(f)

    def test_drm_store_format_kept(self):
        code, out, dest, path = self._finalize("store-book.azw3", b"\x00BOOKMOBI binary store file")
        self.assertEqual(code, 0, out)
        self.assertTrue(os.path.isfile(path), "DRM store file must be kept as-is")
        src = self._source(dest)
        self.assertIs(src["drm"], True)
        self.assertEqual(src["format"], "azw3")
        self.assertIn("reader device", out)
        self.assertNotIn("Kindle", out)

    def test_drm_encrypted_epub_kept(self):
        import zipfile
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as z:
            z.writestr("mimetype", "application/epub+zip")
            z.writestr("META-INF/container.xml", "<container/>")
            z.writestr("META-INF/encryption.xml", "<encryption/>")
            z.writestr("OEBPS/ch1.xhtml", "encrypted bytes")
        code, out, dest, path = self._finalize("locked.epub", buf.getvalue())
        self.assertEqual(code, 0, out)
        self.assertTrue(os.path.isfile(path), "encrypted EPUB must be kept as-is")
        src = self._source(dest)
        self.assertIs(src["drm"], True)
        self.assertEqual(src["format"], "epub")

    def test_plain_epub_not_drm(self):
        import zipfile
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as z:
            z.writestr("mimetype", "application/epub+zip")
        code, out, dest, path = self._finalize("open.epub", buf.getvalue())
        self.assertEqual(code, 0, out)
        src = self._source(dest)
        self.assertIs(src["drm"], False)
        self.assertEqual(src["format"], "epub")

    def test_html_still_deleted(self):
        code, out, dest, path = self._finalize("page.txt", b"<!DOCTYPE html><html><body>login</body></html>")
        self.assertEqual(code, 1, out)
        self.assertIn("not a book (removed)", out)
        self.assertFalse(os.path.exists(path))
        self.assertFalse(os.path.exists(os.path.join(dest, "source.json")))

    def test_new_connector_template(self):
        for name, paid in (("my_source", False), ("my_store", True)):
            code, out = run_cli(self.env, "new-connector", name, *(["--paid"] if paid else []))
            self.assertEqual(code, 0, out)
            path = os.path.join(self.env["ALTA_LIBRARY_CHANNELS_DIR"], f"{name}.py")
            self.assertEqual(os.stat(path).st_mode & 0o777, 0o600)
            code, out = run_cli(self.env, "contract", path)
            self.assertEqual(code, 0, out)
        self.assertNotEqual(run_cli(self.env, "new-connector", "my_source")[0], 0)
        self.assertNotEqual(run_cli(self.env, "new-connector", "gutenberg")[0], 0)
        self.assertNotEqual(run_cli(self.env, "new-connector", "Bad-Name")[0], 0)


if __name__ == "__main__":
    unittest.main()
