# RFC 0042: The context of a project: what its sessions share

| | |
|---|---|
| State | accepted |
| Format | `alta.spaces/0.1` (`context` on a project, new); `alta.runtime/0.1` (`context` on the verb `session.prompt`, §3.4, new); the table of routes (`/api/spaces/<space>/projects/<project>/context`, `…/files`, new) |
| Issue | none (asked by the owner: a project is the place where sessions share a context) |
| Authors | the maintainers |

## Problem

RFC 0029 gives a space its projects: folders under git the space works on. RFC 0041 lets the owner start a session
with an agent in a project (`POST /api/sessions { project }`): the session's folder is the project's.

Nothing else is shared. The owner writes the same three sentences at the top of every session ("the site is in
French, prices come from the price list, every change goes through a pull request"), names the same files to read,
and picks the same agent each time. What the owner wanted to write once:

```json
{ "id": "site", "title": "Site", "path": "/Users/me/code/atelier-site", "createdAt": "2026-12-14T11:00:00Z",
  "context": {
    "instructions": "The site is in French. Prices come from docs/prices-2027.md, never from the code.",
    "files": ["docs/prices-2027.md", "docs/brand-guide.md"],
    "agents": ["team-lead/director"]
  } }
```

The format cannot say it: a project has an id, a title, a path and a date.

## Proposal

### 1. `context` on a project (`alta.spaces/0.1` §9)

```
Project { …, context?: ProjectContext }
ProjectContext {                at least one of the three
  instructions?: string         the owner's own text: 1 to 8000 characters
  files?: string[]              1 to 24 files of the project's folder: relative paths, `/` between segments, no empty,
                                `.` or `..` segment, no segment that starts with a dot, 200 characters at most, each once
  agents?: string[]             1 to 16 agents of the space, each `<chart>/<agent>`, each once
}
```

- **Written by the server only**, like the rest of the spaces file, from the owner's page. Rule `spaces.projects`.
- **Files are named, not copied.** The context holds paths. The server reads a file's size for the owner's page and
  for the agent; it never reads, keeps or sends a file's text. The agent reads the files itself, with its own tools,
  in the session's folder, which is the project's.
- **The agents are a choice of the owner's, not an install.** They are agents of the space's instances; a project
  chart still declares none (RFC 0029 §3). A page offers them first when a session starts in the project.
- **The sessions of a project** need no field: a session's row already names its project (RFC 0041, `project`),
  from its folder.
- **The context never leaves the owner's page and the agent's first turn.** It is not in the machine's document, an
  event, a decision, the run journal or a log.

### 2. Routes

Behind the token and the exact Host and Origin checks, like every route of a space's projects.

```
GET  /api/spaces/<space>/projects/<project>/context
     200 { context: { instructions: string, files: [{ path, size? , missing? }], agents: string[] } }
POST /api/spaces/<space>/projects/<project>/context  { instructions?, files?, agents? }      capability install
     200 { context }      what is left out stays; an empty text or list takes that part out
     400 ContextRefused (the format), ContextFileRefused (not a regular file of the folder, reached through a link,
         or a name that looks like a secret), NoAgent (not an agent of the space)
GET  /api/spaces/<space>/projects/<project>/files[?dir=<path>]
     200 { dir, entries: [{ name, kind: "dir" | "file", size? }], more? }     404 NoFolder
```

`GET …/files` lists one folder of the project so that the owner marks files without typing paths. It is read only,
gives names and sizes, never a file's text; hidden entries, links and names that look like a secret (the test of
`chart.value-secret`) are left out; 500 entries at most. `GET /api/spaces/<space>/projects` returns each project
with its `context`, for the owner's page.

### 3. How the context reaches the agent (`alta.runtime/0.1` §3.4)

The verb `session.prompt` gains one optional input:

```
session.prompt { session, text, context? }      context: 1 to 16000 characters
```

`context` is words the server gives the agent with a turn, before the owner's text and apart from it: not the
owner's words, and not shown as such. An adapter hands it to the runtime the way the runtime takes it. A runtime
that takes one text per turn (ACP's `session/prompt` through a bridge that keeps one text) gets it framed, in the
same text, before the owner's words:

```
<session-context>
…
</session-context>

<the owner's text>
```

The frame is fixed (`core/sessions/session.ts`, `framedContext`), so the server takes it out of an owner's text the
runtime replays (`session.load`): a page shows the owner's words only.

When a session starts in a project (`POST /api/sessions` with `project`), the server sends the first turn with a
context made from the project (`core/projects/project.ts`, `contextText`): its title, the instructions, and each
context file with its path in the session's folder and its size ("not found" when the folder has none). Later
turns carry none. A project with no instructions and no file sends none. The agents named in the context change
nothing of what is sent.

## Examples

Valid: the project above. Refused (`spaces.projects`): `"files": ["../notes.md"]`, `"files": [".env"]`,
`"files": ["/etc/hosts"]`, `"agents": ["director"]`, `"context": {}`, instructions of 8001 characters.
A verb call: `session.prompt { session, text: "Fix the VAT", context: "Project: Site\n\nInstructions…" }`; refused
with `context: ""` or a context of 16001 characters (`BadInput`).

## Compatibility

Additive. A spaces file without `context` is valid and means what it meant. An adapter written before this RFC
ignores an input it does not know: its sessions start without the context, and nothing else changes; the conformance
of §3.4 asks an adapter that answers the session verbs to take `context`. No schema string changes.

## Security and privacy

- **Reading**: the server lists folder entries and reads sizes inside a registered project's folder only, never
  through a link, never a hidden entry or a secret-looking name, and never a file's text.
- **Writing**: nothing is written in the project's folder. The context is written in the spaces file, with the
  capability `install`.
- **What the agent gets** is what the owner wrote and the paths the owner marked. A file's text reaches the agent
  only if the agent reads it, under the runtime's own rules for its tools.
- **Never logged**: the instructions and the context sent with a turn are in no log, no event and no run journal.

## Alternatives considered

- **A file of instructions in the project's folder** (as coding tools keep one). The folder stays the owner's and
  the team's (RFC 0029 §5): Alta writes nothing in it outside a plan card. And a runtime would read it or not,
  each its own way.
- **The files' text in the context.** A turn would carry up to megabytes, twice the cost on every session, and a
  secret in a marked file would travel in a prompt. The agent already has the folder.
- **Sending the context with every turn.** The runtime keeps the session's history; once is enough.
- **A new verb `session.context`.** One more verb for every adapter to answer, for what is one optional input of a
  verb they have.
- **The server joins the context and the text itself.** The text of a turn is capped at 16000 characters and is the
  owner's; a runtime with a real place for context (a system text, a first block) could not use it.

## Unresolved questions

- A project whose context changes while a session runs: the session keeps what its first turn was given.
- A runtime that titles a session from its first text may title it from the context: the adapter's business; the
  server keeps the title it made from the owner's words for the sessions it started.
- A project that is not a folder (a context alone) is not proposed: RFC 0029's project is a folder.

## Implementation

- **Core**: `core/projects/project.ts` (`ProjectContext`, `contextProblems`, `contextFileProblem`, `contextText`),
  `core/sessions/session.ts` (`framedContext`, `withoutContext`, `MAX_SESSION_CONTEXT`).
- **SDK, JSON schema**: `alta.spaces` (`projects[].context`), the rule `spaces.projects` widened, the descriptions.
- **Adapter**: `runtimes/openclaw/lib/sessions.mjs` (`prompt` takes `context`).
- **Server**: `server/spaces/store.mjs` (`projectContext`, `setProjectContext`, `projectFolder`),
  `server/routes/spaces.mjs`, `server/sessions/store.mjs` (`projectContextText`, the first turn).
- **Docs**: `docs/standards/alta-spaces-0.1.md` §9, `alta-runtime-0.1.md` §3.4, `runs-routes-checks.md`.
- **Tests**: `tests/projects-context.test.ts`; the demo's `content/demo/projects.demo.json`.

## Changes

- First draft.
