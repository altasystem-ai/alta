# alta-author: the MCP server for authors

The author profile of the Alta OS MCP server. An agent (Claude Code, Codex, any MCP client) creates and validates
charts with it, and, with the `world_` tools, Alta World's content (quest packs, onboarding guides, universe packs). It is a thin shell over the SDK (`packages/sdk`) and the check of the `alta`
command (`tools/cli`): no validator of its own.

- **One root.** `--root <dir>`: every path is relative to it; absolute paths, `..`, hidden names, key files and
  symbolic links are refused; only `.json`, `.md`, `.txt` are written. The repository's guides, standards, examples
  and app content are read, never written.
- **No command, no network.** No tool takes a command, an argv or a URL; the code imports no process, socket or HTTP
  module. Run it under Node's permission model (below) and Node enforces it too.
- **No secret out.** Every string that leaves the server is cleaned of the values of secret-named environment
  variables and of well-known secret shapes.

## Tools

Protocol tools, for charts and step packs:

| Tool | Reads / writes | What it does |
|---|---|---|
| `schema` | read | JSON Schema of a file (`alta.chart`, `alta.steps`, …) |
| `docs` | read | a guide, a standard or an example of the repository, by name |
| `executors`, `checks` | read | the closed lists of executors and check types |
| `step` | read | steps checked on their own, before they are in a file |
| `scaffold` | writes in the root | a chart that passes `alta lint` (id, kind), checked |
| `list`, `read` | read | the root's files |
| `write` | writes in the root | a `.json`/`.md`/`.txt` file; JSON must parse; its folder is checked right after |
| `check` | read | validation, each problem with file, field, rule and errors page |
| `pack` | read | dry run of `alta package`: archive sha256, tree digest, source block; writes nothing |

Alta World tools, for its content (quest packs, guides, universes):

| Tool | Reads / writes | What it does |
|---|---|---|
| `world_genres` | read | genres of World content, their files, guide, standard, example; reserved genres |
| `world_scaffold` | writes in the root | a valid skeleton of a genre (`axis` for an onboarding variant), checked |

How an agent should use them: `skills/alta-author/SKILL.md`.

## Run it

```sh
node tools/mcp/author/bin/alta-mcp-author.mjs --root ./my-content
```

It builds `tools/mcp/author/dist/author.js` when its sources are newer (Vite, as the CLI does), then serves MCP over
stdio. Hardened, build once and let Node deny child processes and writes outside the root and, from Node 25 on, the
network (`--permission` does not cover it in earlier versions):

```sh
node tools/mcp/author/build.mjs
node --permission --allow-fs-read="$PWD" --allow-fs-read="$PWD/my-content" --allow-fs-write="$PWD/my-content" \
  tools/mcp/author/bin/alta-mcp-author.mjs --root ./my-content
```

### In Claude Code

Example `.mcp.json` (at the root of the repository, or in your own project with absolute paths). Create the root
folder first (`mkdir content-drafts`).

```json
{
  "mcpServers": {
    "alta-author": {
      "type": "stdio",
      "command": "node",
      "args": ["tools/mcp/author/bin/alta-mcp-author.mjs", "--root", "content-drafts"]
    }
  }
}
```

The `alta` command of a checkout starts the same server: `alta mcp --author --root content-drafts`, or without the
command on the path `"command": "npm", "args": ["run", "-s", "alta", "--", "mcp", "--author", "--root", "content-drafts"]`.
The npm package of the CLI does not hold the author server.

## Protocol

MCP **2026-07-28** (stateless: `server/discover`, `_meta` on every request, `resultType`) and the earlier
`initialize` handshake (**2025-11-25**, 2025-06-18, 2025-03-26, 2024-11-05): a "dual-era" server, so current and older
clients both work. Written without the official TypeScript SDK (`@modelcontextprotocol/sdk` 1.32.2, or the split
`@modelcontextprotocol/server` 2.4.0): the repository takes no new dependency, and the stdio transport is a page of
code (`server/lib/mcp.mjs`, also reached as `tools/mcp/server.mjs`).

`tools/mcp/server.mjs` is the core, shared with the MCP server the engine gives its agents: tools with checked
arguments, resources, both eras of the protocol, redaction, one tool call at a time.

## Proof

```sh
node tools/mcp/author/e2e.mjs            # the initialize handshake, as Claude Code does
node tools/mcp/author/e2e.mjs --modern   # protocol 2026-07-28
```

The script starts the server under `node --permission` on a fresh temporary root, speaks to it over stdio like a
client, creates a quest pack and an onboarding variant (axis `agent`) with the tools alone, shows a problem explained
by `check`, checks the folder (strict), packs it (dry run), and verifies that writing outside the root is refused.
Tests: `tests/mcp-author.test.ts`.
