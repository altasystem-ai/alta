# Alta flows on Inngest

Runs flows (`alta.flow/0.1`, [docs/standards/alta-flow-0.1.md](../../docs/standards/alta-flow-0.1.md)) on
[Inngest](https://www.inngest.com): one durable function per flow. A run survives a restart of the worker or of the
machine (a worker away longer than Inngest's retries: it takes the run up again when it is back), waits days for a person without holding a process, and shows each step in Inngest's dashboard. The rules of
the run are the same as the local engine's (`core/flows/run.ts`).

## While building (one machine)

```sh
cd runners/inngest && npm ci
node ../../server/flows/cli.mjs approve ../../examples/flow/translate-review   # alta-flow, the engine's command (npx alta-flow at the clone's root)
DO_NOT_TRACK=1 npx --yes inngest-cli@1.53.0 dev --no-discovery -u http://127.0.0.1:3939/api/inngest &
INNGEST_DEV=1 ALTA_FLOW_AGENTS=claude node worker.mjs ../../examples/flow/translate-review &
node ../../server/flows/cli.mjs start ../../examples/flow/translate-review source=texte.md languages=en,nl --engine inngest
node ../../server/flows/cli.mjs status <run>
node ../../server/flows/cli.mjs answer <run> approve@en no "trop formel"
```

The dashboard is at http://127.0.0.1:8288. The server's flows API links to it (alta-flow §12): every run at
`/runs?showAllRuns=true`, one run at `/run?runID=<Inngest's run id>` (found through Inngest's API from the event that
started it, kept in the run's `engine.json`, alta-flow §7). A run started from the API with `engine: "inngest"` needs this worker
to serve the flow as it is on the machine (`alta-flow add`, then `node worker.mjs` with no folder: it follows the flows of the machine). `ALTA_FLOW_AGENTS` says how agent steps reach their agent: `runtime` (the
bound runtime of Alta OS: OpenClaw, Hermes) or `claude` (Claude Code on this machine, `claude -p`).

## On a server or a Mac mini

On macOS, the module `flows-inngest` (`modules/flows-inngest/`) does all of this: Inngest at a pinned version, its keys, its
store, its queue, and three services that serve the flows of the machine. By hand:

`inngest start` keeps its history in a database (the module gives it one in the machine's Postgres, `INNGEST_POSTGRES_URI`) and needs keys. It keeps its queue and its runs in progress in a
Redis: give it one (`INNGEST_REDIS_URI`, a Valkey or a Redis with `appendonly yes`), else it holds them in memory and
a restart loses the runs in progress (Inngest 1.53.0 does not write them to its store):

```sh
export INNGEST_EVENT_KEY=$(openssl rand -hex 16) INNGEST_SIGNING_KEY=$(openssl rand -hex 32)
export INNGEST_REDIS_URI=redis://127.0.0.1:6379
DO_NOT_TRACK=1 npx --yes inngest-cli@1.53.0 start --host 127.0.0.1 -u http://127.0.0.1:3939/api/inngest &
INNGEST_BASE_URL=http://127.0.0.1:8288 node worker.mjs <flow folder>... &
```

On Linux, `systemd/` holds two user services that keep both running and start them with the machine. They read the
flows home's `inngest.env`, which `alta-flow` reads too. Inngest is installed once beside them, so a start needs no
network. The Redis comes first (a Valkey or a Redis of the system, `appendonly yes`): without it Inngest stops at once,
and systemd starts it again every 5 seconds until it answers.

```sh
# the queue: Valkey (or redis-server), on 127.0.0.1, written to disk
sudo apt install valkey-server        # Debian 13 / Ubuntu 24.10 or later; else: sudo apt install redis-server
echo 'appendonly yes' | sudo tee -a /etc/valkey/valkey.conf   # /etc/redis/redis.conf for redis-server
sudo systemctl enable --now valkey-server && valkey-cli ping   # PONG
mkdir -p ~/.local/state/alta/flows && umask 077
printf 'INNGEST_BASE_URL=http://127.0.0.1:8288\nINNGEST_EVENT_KEY=%s\nINNGEST_SIGNING_KEY=%s\nINNGEST_REDIS_URI=redis://127.0.0.1:6379\n' \
  "$(openssl rand -hex 16)" "$(openssl rand -hex 32)" > ~/.local/state/alta/flows/inngest.env
npm install --prefix ~/.local/share/alta/inngest inngest-cli@1.53.0
(cd runners/inngest && npm ci)    # the worker's own packages (the Inngest SDK)
mkdir -p ~/.config/systemd/user && cp runners/inngest/systemd/*.service ~/.config/systemd/user/
# the worker's PATH must find node and claude: this writes the PATH of this shell
sed -i "s|^Environment=PATH=.*|Environment=PATH=$PATH|" ~/.config/systemd/user/alta-flows-worker.service
# and its WorkingDirectory is this clone
sed -i "s|^WorkingDirectory=.*|WorkingDirectory=$PWD|" ~/.config/systemd/user/alta-flows-worker.service
systemctl --user daemon-reload && systemctl --user enable --now alta-inngest alta-flows-worker
loginctl enable-linger "$USER"     # keep them running when nobody is logged in
npx alta-flow approve <flow folder> && npx alta-flow add <flow folder>   # the worker follows the flows of the machine
curl -s http://127.0.0.1:3939/health                                    # the flows it serves
journalctl --user -u alta-flows-worker -f                               # what the worker says
```

Run these from the clone's root. Inngest's log says `using external redis` when it found the queue.

Without root or systemd (a container, a shared host), the same three run as the user, from the clone's root, each with
only the variables it needs (`env -i`), and a log of its own:

```sh
mkdir -p ~/.local/state/alta/redis ~/.local/state/alta/logs
redis-server --bind 127.0.0.1 --port 6379 --appendonly yes --dir ~/.local/state/alta/redis --daemonize yes \
  --pidfile ~/.local/state/alta/redis/redis.pid --logfile ~/.local/state/alta/logs/redis.log
E=~/.local/state/alta/flows/inngest.env
(cd ~ && nohup env -i HOME="$HOME" PATH="$PATH" DO_NOT_TRACK=1 sh -c "set -a; . $E; set +a; exec ~/.local/share/alta/inngest/node_modules/.bin/inngest start --host 127.0.0.1 -u http://127.0.0.1:3939/api/inngest" \
  >> ~/.local/state/alta/logs/inngest.log 2>&1 &)
nohup env -i HOME="$HOME" PATH="$PATH" ALTA_FLOW_AGENTS=claude sh -c "set -a; . $E; set +a; exec node runners/inngest/worker.mjs" \
  >> ~/.local/state/alta/logs/worker.log 2>&1 &
```

Put the same lines in a `@reboot` line of `crontab -e` (with `cd` to the clone first) so they start with the machine.
To stop them: `redis-cli shutdown`, then `kill` the PIDs of `inngest start` and of the worker.

To look at a run on Inngest by hand, ask the run itself (`GET /v1/runs/<id>`): in version 1.53, the list of an event's
runs (`GET /v1/events/<id>/runs`) shows a run that goes on as `Completed`, with no `ended_at`.

A day on the server, from the clone (the command line reads `inngest.env`; on Inngest it does no step itself, so it
needs no `ALTA_FLOW_AGENTS`):

```sh
npx alta-flow start <flow id> languages=en,nl-be video=/srv/course/course.mp4 --engine inngest   # prints the run's id
npx alta-flow status <run> --watch                       # each waiting step with the command that answers it
npx alta-flow answer <run> text-review@en yes
# a script fails: correct it in its folder, then
npx alta-flow approve <flow folder> && npx alta-flow add <flow folder>   # the served flow never stops
npx alta-flow retry <run> --flow <flow id>              # the failed steps go again with the corrected copy (a folder works too)
```

`add` refuses to replace an approved flow with files not approved yet: the worker would stop serving it, and its
waiting runs with it. A run keeps its own copy of the flow until `retry --flow`. To update Alta: `git pull && npm ci && (cd runners/inngest && npm ci)`
in the clone, then `systemctl --user restart alta-flows-worker`. A flow whose `version` you raised goes the same way
(approve, then add). A run that waits for people takes a corrected script for its next steps with
`retry <run> --flow <id>` too. Start the worker from a clean shell: Claude Code gets the worker's `ANTHROPIC_*` and
Claude Code login settings (`CLAUDE_CONFIG_DIR`, `CLAUDE_CODE_OAUTH_TOKEN`, `CLAUDE_CODE_USE_BEDROCK`, …). Claude Code's key goes in the same file (`ANTHROPIC_API_KEY=…`): the worker reads it,
and Claude Code is the only one that gets it. Without `INNGEST_POSTGRES_URI`, Inngest keeps its history in a SQLite
file of its own; add `INNGEST_POSTGRES_URI=postgres://…` to the file to keep it in Postgres. The command line needs the same `INNGEST_BASE_URL` and `INNGEST_EVENT_KEY`: with this file it has them. `--host 127.0.0.1` matters: without it the
Inngest server listens on every address. Its API and dashboard and the worker then listen on 127.0.0.1 only; in
version 1.53 the Inngest server still opens three ports on every address (its connect gateway, 8289, and two internal
gRPC ports, 50052 and 50053), so keep the machine behind its firewall. Reach it from another machine through a private
network (Tailscale), never an open port. Secrets of the services go
in `~/.local/state/alta/flows/secrets.env` (0600): each script step gets only its own service's secret, and Claude
Code gets only what reaches its model (`ANTHROPIC_*`, the `CLAUDE_*` of its login, provider and limits, the proxy), never the worker's other variables. Keep the queue, Inngest and the worker under launchd
(macOS) or systemd so they start with the machine.

When the worker comes back after a stop, it takes up by itself the runs whose Inngest function gave up meanwhile: what
was done stays done, a paid step is not redone, and an answer given while Inngest was down is told again. It looks at
start, then every minute (`ALTA_FLOW_WORKER_HEAL=<seconds>`, `0` never).

What grows on disk, and what to keep. Each run keeps its folder in `~/.local/state/alta/flows/runs/<run>` (its inputs
are copied there: a full copy of a video on ext4) and its state in `~/.local/state/alta/flows/ledger/<run>`; remove both folders of runs done or cancelled once their deliveries
are copied out. Inngest keeps its history in `~/.inngest/main.db`, and the queue's append-only file grows until Redis
rewrites it (`valkey-cli BGREWRITEAOF`, or `auto-aof-rewrite-percentage` in its configuration). To back up: the whole
`~/.local/state/alta/flows/` (settings, secrets, approvals, flows, runs, their ledger), `~/.inngest/main.db` and the queue's folder,
both taken while they are stopped, and the charts in their own git repository.

## Files

- `function.mjs`: a flow as an Inngest function; the handler maps the run's rules onto `step.run`, `step.sleep` and
  `step.waitForEvent`, raced (`group.parallel`), so the first thing that ends moves the run (alta-flow §8.2).
- `score.mjs`: each verdict as a score on the Inngest run, when the SDK has scores.
- `serving.mjs`: which flows of the machine the worker serves.
- `worker.mjs`: checks each flow (its scripts approved), then serves the functions on `127.0.0.1:3939/api/inngest`.
- `update.mjs`: ends the worker between two steps when Alta was updated under it; its service starts it again.
- `engine.json`: what this engine can do, and the version of `inngest-cli` it needs.
- `systemd/`: the two user services for Linux.

Tested without Inngest by `tests/flows-inngest.test.ts` (a fake `step` with Inngest's replay) and
`tests/flows-worker-update.test.ts`, and by hand against
`inngest-cli dev` 1.53 with the SDK 4.27.
