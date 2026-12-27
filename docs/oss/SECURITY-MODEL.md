# Security model

What Alta OS protects, where the trust boundaries are, and what each boundary relies on. The threats, one by one,
are in [THREAT-MODEL.md](THREAT-MODEL.md). To report a problem: [SECURITY.md](../../SECURITY.md).

## What is protected

| Asset | Why it matters |
|---|---|
| The owner's machine | files, programs, settings; agents run there with the owner's rights |
| The owner's accounts | model providers, mail, calendar, messaging, cloud storage, reached through sign-ins |
| Secrets | API keys, tokens, passwords typed during a sign-in or held by the tools' own stores |
| The agents' permissions | which tools an agent may use, which programs it may run, which channels it may write to |
| The owner's data | prompts, files, messages, contacts, calendar, audio, location: what may leave the machine |
| Trust in the catalogue | that a chart is what its publisher published, and that a badge means what it says |

## The path of a chart, and its boundaries

```
chart file ──▶ validator ──▶ consent ──▶ executor ──▶ program (OpenClaw, brew, the engine, ...)
  (untrusted)   (closed lists,  (the owner     (closed list,     (its own sandbox
                 floors, rules)  says yes)      fixed argv,       and tool policy)
                                                capability flag)
```

1. **The chart file is untrusted data.** Whoever wrote it, it is read, never run. There is no templating, no
   script, no expression language in a chart: values are chosen from declared lists, conditions use a small closed
   grammar.
2. **The validator** (`checkChart` in `core/charts/`, the same code in `alta lint`, in the server and in the
   catalogue) refuses anything outside the closed lists: executors, check types, routes, actions, capabilities,
   tools. For a community chart it also enforces floors: no exec allow-list, no tool from the floor list
   (`secrets`, `gateway`, `openclaw`, `sessions_spawn`, `terminal`, `computer`), no `verified` flag, a pinned
   `source` (an https URL, a full 40-hex commit and the 64-hex digest of the chart tree). A shareable chart is also
   checked for secrets, tokens, home paths, e-mail addresses and private keywords.
3. **Consent.** Before any step, the owner sees what the chart asks: capabilities, each agent's permissions,
   sign-ins, repairs, and (with locality) the online services and what leaves the machine. Nothing is installed
   before the owner agrees. A new version that asks for more (a **widening**: a capability, a tool, an exec entry, a
   channel, a sign-in, a repair or its target, a service, a data kind) needs the consent screen again, and is never applied
   by a repair or a background update.
4. **Executors.** Every action that changes the machine is an executor of a closed list, written in code and
   reviewed. It shows a plan card, runs only after the owner agrees to that plan, uses a constant argument list
   (never a shell string), and is gated by a capability the owner starts the server with (`--allow-install`,
   `--allow-setup`, ...). All capabilities are off by default on a person's machine. The `capabilities` a chart
   declares must equal the capabilities of the executors it names: nothing hidden, nothing extra.
5. **Programs.** Once OpenClaw runs an agent, OpenClaw's own sandbox and tool policy are the boundary. Alta writes
   the agent's permissions; it does not enforce them at run time.

## The local server

- Bound to `127.0.0.1` only. A random token, compared in constant time, on every API call; the exact `Host` header
  (against DNS rebinding) and the exact `Origin` (against other web pages) are checked; every POST has a JSON body
  of bounded size; a strict Content-Security-Policy; no CORS.
- Hosted mode (a person's own world on a VM): every request carries a header signed by the host's gateway, valid
  for a short time, and `Origin` must be the world's public https origin.
- Secrets typed in the page go from the page to this server, then straight to the target program (stdin or its own
  secret store), never in an argument list. They are held as one-time buffers, scrubbed from every log line,
  result and error, zeroed when the run ends, and never written to the save, the run journal, a URL or any file.
- Proofs (checks) are read-only and never read, log or return a secret.
- Test sandbox: with `ALTA_SANDBOX=1` the server refuses to start on the real home folder and refuses to run any
  program that is not one of the fakes of `tests/fakes/`.

## Charts repositories

- A chart in a repository is identified by its id, version, pinned commit and tree digest. The machine recomputes the
  digest; a mismatch refuses the install.
- A remote index is signed; an unsigned one is refused unless the owner added the repository with
  `--insecure-unsigned`.
- Publishers can sign what they publish (attestations: DSSE envelopes, Ed25519, `alta attest`), and `alta verify`
  checks them offline. A signature by a revoked key is refused.
- Install is blocked while an audit is pending, failed, or found the chart malicious, and when the version is withdrawn.

See [MARKETPLACE-MODERATION.md](MARKETPLACE-MODERATION.md).

## What this model does not cover

Said plainly, because a security model that overclaims is worse than none:

- **Text steers the agent.** A chart's `SOUL.md`, `AGENTS.md`, skills and automation messages are instructions to a
  language model. The validator cannot prove what they will make the agent do. Floors limit what the agent is
  *allowed* to do; the audit in a catalogue looks for known bad patterns; neither is a guarantee.
- **Locality is declared, not enforced.** `locality` and `external` are checked against what the chart names (the
  locality floor), not against what the agent actually reaches. On a Mac nothing controls an agent's egress.
- **OpenClaw's enforcement** of tools and exec approvals is OpenClaw's; a flaw there is out of this model.
- **A compromised machine** (malware with the owner's rights) is out of scope.
- **The model providers** see what the agent sends them, by design; `external.data` says what kind of data that is.
