#!/usr/bin/env python3
"""scripts/install/alta-database against a fake Postgres (fake psql and pg_isready in a temp folder, ALTA_PGBIN; a JSON
file stands for the servers), in a temp HOME: what is found on the loopback, the address file (mode 600, no secret),
a Postgres that trusts the owner, one that asks for a password (the typed one is used once and never kept, Alta's own
role and its made password, the template database for extensions), the check's words, create, drop, url, env. No real
Postgres, no network. The fake logs every argv: no password is ever in one.
usage: python3 engine/tests/test_alta_database.py   -> exit 0 when every case passes"""
import json
import os
import stat
import subprocess
import sys
import tempfile

E = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = os.path.join(E, "scripts", "install", "alta-database")
T = tempfile.mkdtemp(prefix="alta-database.")
BIN, HOME, STATE, CALLS = os.path.join(T, "bin"), os.path.join(T, "home"), os.path.join(T, "pg.json"), os.path.join(T, "calls")
os.makedirs(BIN)
os.makedirs(HOME)

FAKE_PSQL = r'''#!/usr/bin/env python3
import json, os, re, sys
a = sys.argv[1:]
open(os.environ["FAKE_PG_CALLS"], "a").write(json.dumps(["psql"] + a) + "\n")
opt = lambda n: a[a.index(n) + 1]
port, role, db = opt("-p"), opt("-U"), opt("-d")
path = os.environ["FAKE_PG_STATE"]
S = json.load(open(path))
srv = S.get(port)
def die(msg, rc=2):
    sys.stderr.write(msg + "\n"); sys.exit(rc)
if not srv or not srv.get("up", True): die("connection refused")
r = srv["roles"].get(role)
if not r: die(f'role "{role}" does not exist')
if not srv["trust"] and (not r.get("password") or os.environ.get("PGPASSWORD") != r["password"]): die("password authentication failed")
if db not in srv["databases"]: die(f'database "{db}" does not exist')
q = sys.stdin.read().strip()
out = ""
def save(): json.dump(S, open(path, "w"))
m = None
if q == "SELECT 1": out = "1"
elif q.startswith("SELECT rolcreaterole AND rolcreatedb"): out = "t" if r.get("admin") else "f"
elif (m := re.fullmatch(r"SELECT 1 FROM pg_database WHERE datname = '(\w+)'( AND datistemplate)?", q)):
    d = srv["databases"].get(m.group(1))
    out = "1" if d is not None and (not m.group(2) or d.get("template")) else ""
elif (m := re.fullmatch(r"SELECT 1 FROM pg_available_extensions WHERE name = '(\w+)'", q)): out = "1" if m.group(1) in srv["available"] else ""
elif (m := re.fullmatch(r"SELECT 1 FROM pg_extension WHERE extname = '(\w+)'", q)): out = "1" if m.group(1) in srv["databases"][db].get("ext", []) else ""
elif (m := re.search(r"CREATE ROLE (\w+) WITH LOGIN CREATEDB PASSWORD '([\w-]+)'", q)) and q.startswith("DO $alta$"):
    if not r.get("admin"): die("permission denied", 1)
    srv["roles"][m.group(1)] = {"password": m.group(2), "createdb": True}; save()
elif (m := re.fullmatch(r'CREATE DATABASE "(\w+)"(?: OWNER (\w+))?(?: TEMPLATE "(\w+)")?', q)):
    if not (r.get("admin") or r.get("createdb")): die("permission denied to create database", 1)
    src = srv["databases"].get(m.group(3) or "", {})
    srv["databases"][m.group(1)] = {"ext": list(src.get("ext", []))}; save()
elif (m := re.fullmatch(r"CREATE EXTENSION IF NOT EXISTS (\w+)", q)):
    if m.group(1) not in srv["databases"][db].setdefault("ext", []):
        if not r.get("admin"): die('permission denied to create extension', 1)
        if m.group(1) not in srv["available"]: die("extension is not available", 1)
        srv["databases"][db]["ext"].append(m.group(1)); save()
elif (m := re.fullmatch(r'DROP DATABASE IF EXISTS "(\w+)"', q)):
    srv["databases"].pop(m.group(1), None); save()
elif (m := re.fullmatch(r'ALTER DATABASE "(\w+)" IS_TEMPLATE true', q)):
    srv["databases"][m.group(1)]["template"] = True; save()
else: die("fake psql: statement not understood: " + q[:100], 1)
if out: print(out)
'''
FAKE_READY = r'''#!/usr/bin/env python3
import json, os, sys
a = sys.argv[1:]
S = json.load(open(os.environ["FAKE_PG_STATE"]))
srv = S.get(a[a.index("-p") + 1])
sys.exit(0 if srv and srv.get("up", True) else 2)
'''
for name, body in (("psql", FAKE_PSQL), ("pg_isready", FAKE_READY)):
    p = os.path.join(BIN, name)
    with open(p, "w") as f:
        f.write(body)
    os.chmod(p, 0o755)

import getpass
ME = getpass.getuser()
ENV = {**{k: v for k, v in os.environ.items() if not k.startswith(("PG", "ALTA_"))}, "HOME": HOME, "ALTA_PGBIN": BIN,
       "ALTA_DATABASE_PORTS": "5432-5435", "ALTA_DATABASE_KEYCHAIN": "file", "FAKE_PG_STATE": STATE, "FAKE_PG_CALLS": CALLS}
ADDR, KEYF = os.path.join(HOME, ".config/alta/database.toml"), os.path.join(HOME, ".config/alta/database.key")
ADMIN = "the-owners-admin-password"


def servers(**by_port):
    json.dump({str(p)[1:]: s for p, s in by_port.items()}, open(STATE, "w"))


def server(trust, **more):
    roles = {ME: {"admin": True}, "postgres": {"admin": True, "password": ADMIN}}
    return {"trust": trust, "roles": roles, "databases": {"postgres": {}}, "available": ["vector"], **more}


def run(*argv, stdin=""):
    r = subprocess.run([sys.executable, K, *argv], input=stdin, capture_output=True, text=True, env=ENV, timeout=60)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def reset():
    for f in (ADDR, KEYF, CALLS):
        if os.path.exists(f):
            os.unlink(f)


passed = failed = 0


def t(name, ok, detail=""):
    global passed, failed
    if ok:
        passed += 1
        print(f"OK   {name}")
    else:
        failed += 1
        print(f"FAIL {name}{' :: ' + str(detail) if detail else ''}")


mode = lambda p: stat.S_IMODE(os.stat(p).st_mode)
addr = lambda: json.loads(run("address", "--json")[1])

# usage
for a in ([], ["nope"], ["use"], ["use", "own"], ["use", "mine"], ["check"], ["check", "sqlite"], ["check", "own", "--feature", "gis"],
          ["create"], ["create", "Bad-Name"], ["create", "postgres"], ["create", "alta_template"], ["drop", "notes"], ["drop", "gbrain"], ["drop", "knowledge_XYZ"], ["url"], ["status", "x"], ["set", "x"]):
    servers(p5432=server(True))
    t(f"usage refused: {' '.join(a) or '(nothing)'} -> exit 2", run(*a)[0] == 2)

# nothing on the machine
reset(); servers()
t("found: nothing answers -> an empty list", run("found", "--json") == (0, '{"found": []}', ""))
t("status with nothing: exit 1, prints nothing", run("status") == (1, "", ""))
t("address with no file: exit 1", run("address")[0] == 1)
t("use existing with nothing: no-answer", run("use", "existing")[:2] == (1, "no-answer"))
t("create with no address: exit 3", run("create", "notes")[0] == 3)

# a Postgres that trusts the owner
reset(); servers(p5432=server(True))
t("found: one, it trusts the owner", json.loads(run("found", "--json")[1]) == {"found": [{"port": 5432, "trust": True}]})
t("status before any address: exit 0 (nothing to type)", run("status")[0] == 0)
rc, out, _ = run("set", stdin="whatever\n")
t("set on a Postgres that asks for no password: nothing kept, no role made", rc == 0 and "no password" in out and not os.path.exists(KEYF)
  and "alta" not in json.load(open(STATE))["5432"]["roles"])
t("use existing: the address file, the owner's user, no password", run("use", "existing")[0] == 0
  and addr() == {"provider": "existing", "host": "127.0.0.1", "port": 5432, "role": ME, "password": "none"})
t("the address file is mode 600", mode(ADDR) == 0o600)
t("check existing passes; check own says other-provider", run("check", "existing")[0] == 0 and run("check", "own")[:2] == (1, "other-provider"))
t("create with a feature: the database and the extension", run("create", "notes", "--feature", "vector")[0] == 0
  and json.load(open(STATE))["5432"]["databases"]["notes"] == {"ext": ["vector"]})
t("create again: kept", "kept" in run("create", "notes", "--feature", "vector")[1])
t("check with a name and a feature", run("check", "existing", "--name", "notes", "--feature", "vector")[0] == 0)
t("check a database that is not there: no-database", run("check", "existing", "--name", "nope")[:2] == (1, "no-database"))
t("url: no password in it", run("url", "notes")[1] == f"postgresql://{ME}@127.0.0.1:5432/notes")
t("env: nothing when there is no password", run("env") == (0, "", ""))
t("drop a space's search database: made, then dropped", run("create", "knowledge_0a1b2c3d", "--feature", "vector")[0] == 0
  and run("drop", "knowledge_0a1b2c3d")[0] == 0 and "knowledge_0a1b2c3d" not in json.load(open(STATE))["5432"]["databases"])
t("drop again: fine", run("drop", "knowledge_0a1b2c3d")[0] == 0)
t("drop never another database", run("drop", "notes")[0] == 2 and "notes" in json.load(open(STATE))["5432"]["databases"])

# a Postgres that asks for a password
reset(); servers(p5433=server(False))
t("found: it does not trust the owner", json.loads(run("found", "--json")[1]) == {"found": [{"port": 5433, "trust": False}]})
t("status: exit 1 (a password is needed)", run("status")[0] == 1)
t("use existing before set: no-access, no address written", run("use", "existing")[:2] == (1, "no-access") and not os.path.exists(ADDR))
for bad in ("", "two\nlines\n", "with space\n"):
    t(f"set refuses {bad!r}", run("set", stdin=bad)[0] == 1 and not os.path.exists(KEYF))
rc, out, err = run("set", stdin="not-the-password\n")
t("set with a wrong password: refused, nothing kept, the password not said", rc == 1 and "refused" in err and "not-the-password" not in out + err and not os.path.exists(KEYF))
rc, out, err = run("set", stdin=ADMIN + "\n")
st = json.load(open(STATE))["5433"]
made = st["roles"].get("alta", {}).get("password", "")
t("set with the right password: Alta's own role, with a password made here", rc == 0 and len(made) >= 40 and made != ADMIN, (rc, err))
t("set: the address names the role alta and the keychain", addr() == {"provider": "existing", "host": "127.0.0.1", "port": 5433, "role": "alta", "password": "keychain"})
t("set: the made password is kept, mode 600; the typed one is nowhere", open(KEYF).read().strip() == made and mode(KEYF) == 0o600
  and all(ADMIN not in open(os.path.join(d, f)).read() for d, _, fs in os.walk(os.path.join(HOME, ".config")) for f in fs))
t("set: neither password is in what it prints", ADMIN not in out + err and made not in out + err)
t("set: no password in any argument", ADMIN not in open(CALLS).read() and made not in open(CALLS).read())
t("set: the template database holds the extension", st["databases"].get("alta_template") == {"ext": ["vector"], "template": True})
t("status after set: exit 0", run("status")[0] == 0)
t("create with a feature as the role alta: copied from the template", run("create", "gbrain", "--feature", "vector")[0] == 0
  and json.load(open(STATE))["5433"]["databases"]["gbrain"] == {"ext": ["vector"]})
t("create without a feature", run("create", "inngest")[0] == 0 and json.load(open(STATE))["5433"]["databases"]["inngest"] == {"ext": []})
t("check with a name and a feature", run("check", "existing", "--name", "gbrain", "--feature", "vector")[0] == 0)
t("env: the made password, for a program", run("env")[1] == f"PGPASSWORD={made}")
t("url: still no password", run("url", "gbrain")[1] == "postgresql://alta@127.0.0.1:5433/gbrain")
rc, out, err = run("set", stdin=f"dba:{ADMIN}\n")
t("set with a role that does not exist: refused", rc == 1)
os.unlink(KEYF)
t("the kept password gone: status 1, check no-access", run("status")[0] == 1 and run("check", "existing")[:2] == (1, "no-access"))
s = json.load(open(STATE)); s["5433"]["up"] = False; json.dump(s, open(STATE, "w"))
t("the server down: check says no-answer", run("check", "existing")[:2] == (1, "no-answer"))

# a role that may not create a role
reset(); sv = server(False); sv["roles"]["reader"] = {"password": "reader-pw"}; servers(p5432=sv)
rc, out, err = run("set", stdin="reader:reader-pw\n")
t("set with a role that may not create a role: refused with the reason", rc == 1 and "may not create" in err and not os.path.exists(KEYF))

# Alta's own
reset(); servers(p5432=server(False), p5433=server(True))
t("use own needs a port that answers", run("use", "own", "--port", "5434")[:2] == (1, "no-answer"))
t("use own: the address file", run("use", "own", "--port", "5433")[0] == 0 and addr()["provider"] == "own" and addr()["port"] == 5433)
t("found leaves Alta's own out", json.loads(run("found", "--json")[1]) == {"found": [{"port": 5432, "trust": False}]})
t("check own passes, check existing says other-provider", run("check", "own", "--feature", "vector")[0] == 0 and run("check", "existing")[:2] == (1, "other-provider"))
t("set is refused: Alta's own has no password", run("set", stdin=ADMIN + "\n")[0] == 1 and not os.path.exists(KEYF))

# a damaged address file is no address
open(ADDR, "w").write('provider = "own"\nhost = "db.example.com"\nport = 5433\nrole = "x"\npassword = "none"\n')
t("an address that is not on the loopback is not read", run("address")[0] == 1)

print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
