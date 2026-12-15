#!/usr/bin/env python3
"""scripts/brain/alta-knowledge-meaning against fakes, in a temp HOME: a fake alta-database (ALTA_DATABASE_PROGRAM), a
fake psql that keeps the two tables in a JSON file and computes the cosine itself (ALTA_PGBIN), and a fake provider
on the loopback (ALTA_KNOWLEDGE_EMBED_URL) that makes a vector from the words of a text, with a small table of
synonyms, so that "pastry" finds "croissant". On, index, search, another provider, forget, off; a cloud provider's
key read from the memory's file and sent only in the request's header, never printed or in an argument; no text of a
document in any statement. No real Postgres, no network.
usage: python3 engine/tests/test_alta_knowledge_meaning.py   -> exit 0 when every case passes"""
import hashlib
import http.server
import json
import os
import subprocess
import sys
import tempfile
import threading

E = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = os.path.join(E, "scripts", "brain", "alta-knowledge-meaning")
T = tempfile.mkdtemp(prefix="alta-knowledge-meaning.")
BIN, HOME, STATE, CALLS, SQL = (os.path.join(T, x) for x in ("bin", "home", "pg.json", "calls", "sql"))
os.makedirs(BIN)
os.makedirs(os.path.join(HOME, ".gbrain"))
KEY = "sk-fake-meaning-key-0123456789"

FAKE_DATABASE = r'''#!/usr/bin/env python3
import json, os, sys
a = sys.argv[1:]
open(os.environ["FAKE_CALLS"], "a").write(json.dumps(["alta-database"] + a) + "\n")
path = os.environ["FAKE_PG_STATE"]
S = json.load(open(path)) if os.path.exists(path) else {}
if a[:1] == ["create"]:
    S.setdefault(a[1], {"meta": [], "rows": []}); json.dump(S, open(path, "w")); print("created"); sys.exit(0)
if a[:1] == ["drop"]:
    S.pop(a[1], None); json.dump(S, open(path, "w")); sys.exit(0)
if a[:1] == ["url"]: print("postgresql://alta@127.0.0.1:5432/" + a[1]); sys.exit(0)
if a[:1] == ["env"]: print("PGPASSWORD=db-password-xyz"); sys.exit(0)
sys.exit(2)
'''

FAKE_PSQL = r'''#!/usr/bin/env python3
import json, math, os, re, sys
a = sys.argv[1:]
open(os.environ["FAKE_CALLS"], "a").write(json.dumps(["psql"] + a) + "\n")
if os.environ.get("PGPASSWORD") != "db-password-xyz": sys.stderr.write("password authentication failed\n"); sys.exit(2)
db = a[a.index("-d") + 1].rsplit("/", 1)[1]
path = os.environ["FAKE_PG_STATE"]
S = json.load(open(path)) if os.path.exists(path) else {}
if db not in S: sys.stderr.write(f'database "{db}" does not exist\n'); sys.exit(2)
D = S[db]
q = sys.stdin.read()
open(os.environ["FAKE_SQL"], "a").write(q + "\n----\n")
vec = lambda s: [float(x) for x in s.strip("'[]").split(",")]
cos = lambda x, y: sum(i * j for i, j in zip(x, y)) / ((math.sqrt(sum(i * i for i in x)) * math.sqrt(sum(j * j for j in y))) or 1)
out = []
for st in [x.strip() for x in q.split(";\n") if x.strip()]:
    st = st.rstrip(";")
    if st.startswith("CREATE TABLE IF NOT EXISTS") or st in ("BEGIN", "COMMIT"): continue
    if st == "SELECT provider, model FROM meaning_meta LIMIT 1": out += [f"{p}|{m}" for p, m in D["meta"][:1]]
    elif st == "DELETE FROM meaning_paragraphs": D["rows"] = []
    elif st == "DELETE FROM meaning_meta": D["meta"] = []
    elif (m := re.fullmatch(r"INSERT INTO meaning_meta \(provider, model\) VALUES \('(\w+)', '([\w:.-]+)'\)", st)): D["meta"] = [[m.group(1), m.group(2)]]
    elif (m := re.fullmatch(r"DELETE FROM meaning_paragraphs WHERE doc IN \((.*)\)", st)):
        ids = re.findall(r"'(d-\d{8}-[a-z0-9]{6})'", m.group(1)); D["rows"] = [r for r in D["rows"] if r[0] not in ids]
    elif st.startswith("INSERT INTO meaning_paragraphs (doc, n, emb) VALUES "):
        for d, n, v in re.findall(r"\('(d-\d{8}-[a-z0-9]{6})', (\d+), ('\[[^\]]*\]')\)", st): D["rows"].append([d, int(n), vec(v)])
    elif (m := re.fullmatch(r"SELECT doc, max\(1 - \(emb <=> ('\[[^\]]*\]')\)\) AS score FROM meaning_paragraphs GROUP BY doc ORDER BY score DESC LIMIT (\d+)", st)):
        v, best = vec(m.group(1)), {}
        for d, n, e in D["rows"]: best[d] = max(best.get(d, -2), cos(v, e))
        out += [f"{d}|{s}" for d, s in sorted(best.items(), key=lambda x: -x[1])[: int(m.group(2))]]
    else: sys.stderr.write("fake psql: not understood: " + st[:120] + "\n"); sys.exit(3)
json.dump(S, open(path, "w"))
if out: print("\n".join(out))
'''
for name, body in (("alta-database", FAKE_DATABASE), ("psql", FAKE_PSQL)):
    p = os.path.join(BIN, name)
    with open(p, "w") as f:
        f.write(body)
    os.chmod(p, 0o755)

# The fake provider: one dimension per word of a small vocabulary; a synonym counts for its word.
WORDS = ["bread", "croissant", "price", "delivery", "sunday", "brunch", "flour", "oven"]
SYN = {"pastry": "croissant", "pastries": "croissant", "viennoiserie": "croissant", "cost": "price", "euros": "price",
       "loaf": "bread", "loaves": "bread", "sourdough": "bread", "shipping": "delivery"}
SEEN = []


def fake_vector(text):
    v = [0.0] * len(WORDS)
    for w in text.lower().replace(",", " ").replace(".", " ").split():
        w = SYN.get(w, w)
        if w in WORDS:
            v[WORDS.index(w)] += 1.0
    return v if any(v) else [0.01] * len(WORDS)


class Provider(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        SEEN.append({"path": self.path, "auth": self.headers.get("Authorization"), "model": body.get("model"), "n": len(body["input"])})
        vecs = [fake_vector(t) for t in body["input"]]
        if self.path == "/api/embed":
            out = {"embeddings": vecs}
        elif self.headers.get("Authorization") != "Bearer " + KEY:
            self.send_response(401); self.end_headers(); return
        else:
            out = {"data": [{"index": i, "embedding": v} for i, v in enumerate(vecs)]}
        data = json.dumps(out).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(data)))
        self.end_headers(); self.wfile.write(data)

    def log_message(self, *a):
        pass


srv = http.server.HTTPServer(("127.0.0.1", 0), Provider)
threading.Thread(target=srv.serve_forever, daemon=True).start()
ENV = {"HOME": HOME, "PATH": os.environ.get("PATH", "/usr/bin:/bin"), "ALTA_DATABASE_PROGRAM": os.path.join(BIN, "alta-database"),
       "ALTA_PGBIN": BIN, "ALTA_KNOWLEDGE_EMBED_URL": f"http://127.0.0.1:{srv.server_port}", "FAKE_PG_STATE": STATE,
       "FAKE_CALLS": CALLS, "FAKE_SQL": SQL, "GBRAIN_HOME": HOME}
P = F = 0


def run(*argv, stdin=""):
    r = subprocess.run([sys.executable, K, *argv], input=stdin, capture_output=True, text=True, env=ENV, timeout=60)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def t(name, ok, detail=None):
    global P, F
    print(("OK   " if ok else "FAIL ") + name + ("" if ok or detail is None else f"   ({detail})"))
    P, F = P + ok, F + (not ok)


DB = "knowledge_" + hashlib.sha256(b"bakery").hexdigest()[:8]
state = lambda: json.load(open(STATE)) if os.path.exists(STATE) else {}
A, B, C = "d-20261214-aaaaa1", "d-20261214-bbbbb2", "d-20261214-ccccc3"
DOCS = {"put": [
    {"id": A, "paragraphs": ["Croissant and pain au chocolat every morning.", "Made with butter from the farm."]},
    {"id": B, "paragraphs": ["Sourdough loaf, 6 euros.", "Rye loaf, 7 euros."]},
    {"id": C, "paragraphs": ["Delivery within 5 km, on Sunday too."]},
]}

for a in ([], ["nope"], ["on", "bakery"], ["on", "Bakery", "ollama"], ["on", "bakery", "gemini"], ["off"], ["status"],
          ["search", "bakery", "--n", "0"], ["search", "bakery", "--n", "201"], ["index"]):
    t(f"usage refused: {' '.join(a) or '(nothing)'} -> exit 2", run(*a)[0] == 2)

t("status before on: exit 1", run("status", "bakery")[0] == 1)
t("index before on: refused", run("index", "bakery", stdin=json.dumps(DOCS))[0] in (1, 3))
rc, out, err = run("on", "bakery", "ollama")
t("on: the space's database, named from its id", rc == 0 and DB in state(), (rc, err))
t("on: the provider and its model kept", state()[DB]["meta"] == [["ollama", "qwen3-embedding:0.6b"]])
t("status: ollama", run("status", "bakery") == (0, "ollama", ""))
rc, out, err = run("index", "bakery", stdin=json.dumps(DOCS))
t("index: every paragraph a vector", rc == 0 and json.loads(out) == {"documents": 3, "paragraphs": 5}, (rc, err))
t("index: the local provider's own route and model", SEEN[-1]["path"] == "/api/embed" and SEEN[-1]["model"] == "qwen3-embedding:0.6b" and SEEN[-1]["auth"] is None)
rc, out, err = run("search", "bakery", stdin="pastry")
hits = json.loads(out)["hits"] if rc == 0 else []
t("search by meaning: pastry finds the croissants first", hits and hits[0]["id"] == A, (rc, out, err))
rc, out, _ = run("search", "bakery", "--n", "1", stdin="how much does a loaf cost")
t("search --n 1: the prices", rc == 0 and [h["id"] for h in json.loads(out)["hits"]] == [B])
t("search with an empty query: refused", run("search", "bakery", stdin="  ")[0] == 2)
t("search with a query too long: refused", run("search", "bakery", stdin="x" * 201)[0] == 2)
t("the texts are never in a statement: ids, ranks and vectors only",
  all(w not in open(SQL).read() for w in ("Croissant", "Sourdough", "Delivery", "pastry", "loaf")))
t("the database's password never in an argument", "db-password-xyz" not in open(CALLS).read())

rc, out, _ = run("index", "bakery", stdin=json.dumps({"put": [{"id": A, "paragraphs": ["Bread only now."]}], "forget": [C]}))
rows = state()[DB]["rows"]
t("index again: a document's old vectors replaced, a forgotten one gone", rc == 0 and sorted({r[0] for r in rows}) == [A, B] and sum(r[0] == A for r in rows) == 1)
t("index refuses an id that is not a document's", run("index", "bakery", stdin=json.dumps({"forget": ["'; DROP TABLE x; --"]}))[0] == 2)
t("index refuses what is not JSON", run("index", "bakery", stdin="nope")[0] == 2)

# A cloud provider: its key from the memory's file, sent in the header only.
rc, out, err = run("on", "bakery", "openai")
t("on with another provider: its model, and the vectors emptied", rc == 0 and state()[DB]["meta"] == [["openai", "text-embedding-3-small"]] and state()[DB]["rows"] == [])
rc, out, err = run("index", "bakery", stdin=json.dumps(DOCS))
t("index with no key set: refused in words that name the command", rc == 3 and "alta-memory-key set openai" in err)
with open(os.path.join(HOME, ".gbrain", "config.json"), "w") as f:
    json.dump({"openai_api_key": KEY, "embedding_model": "openai:text-embedding-3-large"}, f)
run("on", "bakery", "openai")
t("on: the memory's own model of that provider", state()[DB]["meta"] == [["openai", "text-embedding-3-large"]])
rc, out, err = run("index", "bakery", stdin=json.dumps(DOCS))
t("index with the key: sent in the header to the provider", rc == 0 and SEEN[-1]["path"] == "/openai/embeddings" and SEEN[-1]["auth"] == "Bearer " + KEY, (rc, err))
rc, out, err = run("search", "bakery", stdin="viennoiserie")
t("search with the cloud provider", rc == 0 and json.loads(out)["hits"][0]["id"] == A)
t("the key is never printed, in an argument, a statement or a call", all(KEY not in x for x in (out, err, open(CALLS).read(), open(SQL).read())))
with open(os.path.join(HOME, ".gbrain", "config.json"), "w") as f:
    json.dump({"openai_api_key": "sk-wrong-key-0000000000"}, f)
rc, out, err = run("search", "bakery", stdin="bread")
t("a key the provider refuses: its answer, not the key", rc == 3 and "401" in err and "sk-wrong" not in err)

rc, out, err = run("off", "bakery")
t("off: the database dropped", rc == 0 and DB not in state())
t("status after off: exit 1", run("status", "bakery")[0] == 1)
t("off again: fine", run("off", "bakery")[0] == 0)

srv.shutdown()
print(f"\n{P} passed, {F} failed")
sys.exit(1 if F else 0)
