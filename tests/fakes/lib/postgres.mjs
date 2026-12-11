// The fake Postgres of the tests (psql, pg_dump, pg_isready in tests/fakes/bin): a JSON file stands for the cluster,
// $ALTA_USER_HOME/.fake-postgres.json { "up": true, "databases": { "<name>": { "size": <bytes> } } }. No file: up, no
// database. "busy": <n> on a database: its next n renames fail as Postgres does while a session holds it (a program
// that is stopping reconnects after pg_terminate_backend). Only the statements the code under test sends are
// understood; anything else is an error (exit 1), so a new query is noticed. Never a real database, never a network port.
//   FAKE_PSQL_FAIL=all, FAKE_PG_DUMP_FAIL=all     the program fails (exit 1)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fails, logCall } from "./fake.mjs";

const file = () => join(process.env.ALTA_USER_HOME ?? "/nonexistent", ".fake-postgres.json");
export const readPg = () => { try { return { up: true, databases: {}, ...JSON.parse(readFileSync(file(), "utf8")) }; } catch { return { up: true, databases: {} }; } };
const writePg = s => writeFileSync(file(), JSON.stringify(s));
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
// what a call was given in its environment, never the value of the password
const given = () => ({ ...(process.env.PGUSER ? { user: process.env.PGUSER } : {}), ...(process.env.PGPASSWORD ? { password: "given" } : {}) });
const down = () => { process.stderr.write('psql: error: connection to server at "127.0.0.1", port 5432 failed: Connection refused\n'); process.exit(2); };

export function pgIsready(argv) {
  logCall("pg_isready", argv, given());
  process.exit(readPg().up === false ? 2 : 0);
}

export function psql(argv) {
  logCall("psql", argv, given());
  const s = readPg();
  if (s.up === false) down();
  if (fails("psql", "all")) { process.stderr.write("psql: fake failure (FAKE_PSQL_FAIL)\n"); process.exit(1); }
  const sql = opt(argv, "-c") ?? "";
  let m;
  if ((m = /^SELECT datname \|\| '\|' \|\| pg_database_size\(datname\) FROM pg_database WHERE datname = '([a-z0-9_]+)'$/.exec(sql))) {
    const d = s.databases[m[1]];
    process.stdout.write(d ? `${m[1]}|${d.size ?? 0}\n` : "");
  } else if ((m = /^SELECT 1 FROM pg_database WHERE datname = '([a-z0-9_]+)'$/.exec(sql))) {
    process.stdout.write(s.databases[m[1]] ? "1\n" : "");
  } else if (/^SELECT pg_terminate_backend\(pid\) FROM pg_stat_activity WHERE datname = '[a-z0-9_]+' AND pid <> pg_backend_pid\(\)$/.test(sql)) {
    // no session to end
  } else if ((m = /^ALTER DATABASE "([a-z0-9_]+)" RENAME TO "([a-z0-9_]+)"$/.exec(sql))) {
    if (!s.databases[m[1]]) { process.stderr.write(`ERROR:  database "${m[1]}" does not exist\n`); process.exit(1); }
    if (s.databases[m[1]].busy > 0) {
      s.databases[m[1]].busy -= 1;
      writePg(s);
      process.stderr.write(`ERROR:  database "${m[1]}" is being accessed by other users\nDETAIL:  There is 1 other session using the database.\n`);
      process.exit(1);
    }
    if (s.databases[m[2]]) { process.stderr.write(`ERROR:  database "${m[2]}" already exists\n`); process.exit(1); }
    s.databases[m[2]] = s.databases[m[1]];
    delete s.databases[m[1]];
    writePg(s);
  } else {
    process.stderr.write(`fake psql: statement not understood: ${sql.slice(0, 120)}\n`);
    process.exit(1);
  }
  process.exit(0);
}

export function pgDump(argv) {
  logCall("pg_dump", argv, given());
  const s = readPg();
  if (s.up === false) down();
  const out = opt(argv, "-f"), db = argv.at(-1);
  if (fails("pg_dump", "all")) { process.stderr.write("pg_dump: error: fake failure (FAKE_PG_DUMP_FAIL)\n"); process.exit(1); }
  if (!s.databases[db]) { process.stderr.write(`pg_dump: error: database "${db}" does not exist\n`); process.exit(1); }
  if (!out || opt(argv, "-F") === undefined && !argv.includes("-Fc")) { process.stderr.write("fake pg_dump: needs -Fc -f <file>\n"); process.exit(1); }
  writeFileSync(out, `PGDMP fake dump of ${db}\n`);
  process.exit(0);
}
