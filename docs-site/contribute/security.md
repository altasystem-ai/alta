---
title: Report a vulnerability
type: guide
description: "Report a security problem in Alta OS privately, know what happens next, and see what the security model protects and what it does not."
---

# Report a vulnerability

By the end of this page, your report is with the maintainers, written so that one of them can reproduce it without a real account, and you know what to expect after. A security problem is reported privately, never in a public issue, pull request or discussion.

Below the steps, a short tour of the security model tells you what counts as a vulnerability here.

<Steps>

<Step title="Open a private report" id="report">

On GitHub, open the repository's **Security** tab and choose **Report a vulnerability**. Only the maintainers see it. Write in English or French. The e-mail address for a report without a GitHub account is in [SECURITY.md](https://github.com/altasystem-ai/alta/blob/main/SECURITY.md).

</Step>

<Step title="Say what an attacker can do" id="content">

Include:

- what an attacker can do, and what they need first: a malicious chart, a local web page, a pull request, access to the machine;
- the version or commit, the operating system, and whether the server ran on the owner's machine or hosted;
- the steps to reproduce, ideally against the fake programs the repository's tests use rather than a real account;
- what you expected the code to refuse.

Never send a real secret (a token, a password, a key), yours or anyone's. If a secret leaks, say where it appears, not its value.

</Step>

<Step title="What happens next" id="next">

The project is small; these are targets, not promises.

| Step | Target |
|---|---|
| We acknowledge the report | 3 working days |
| First assessment: confirmed, or why not | 10 working days |
| Fix or mitigation of a confirmed high or critical issue | 30 days |
| Public advisory | when a fix is out, or after 90 days, agreed with you |

You are credited in the advisory unless you prefer not to be named. There is no paid bounty.

</Step>

</Steps>

## What is in scope

The local server (its token, Host and Origin checks, routes, the files it keeps and secrets handling), the executors and the run engine, chart admission (the validator, the consent step, widenings, repairs and grants), the `alta` CLI and the author MCP server, the engine installer and hooks, the desktop app, and the repository's CI workflows.

Out of scope here: OpenClaw itself, the model providers and other services a chart talks to, and third-party charts in the store or in another charts repository. For those, use the chart's report link: see [Report a chart](/marketplace/report). A malicious chart is still worth telling the maintainers about, because the validator may need a new rule.

## The security model, in short

A chart travels a fixed path, and each step is a boundary:

1. **The chart file is untrusted data.** It is read, never run: no templates, no scripts, no expressions.
2. **The validator** refuses anything outside the closed lists (executors, check types, routes, actions, capabilities, tools). A community chart also meets floors: no exec allow-list, no dangerous tool, no script. A chart never says it was reviewed nor where it comes from: the repository that lists it does, with a full commit and a digest. The same code runs in `alta lint`, on the machine and in a charts repository.
3. **Consent.** Before anything runs, the owner sees what the chart asks: capabilities, each agent's permissions, sign-ins, repairs, and the online services with what leaves the machine. A new version that asks for more asks again.
4. **Executors** are a closed list written in code: a plan card, the owner's agreement, a fixed argument list, and a capability the owner starts the server with. All capabilities are off by default.
5. **The runtime** that runs the agent, such as OpenClaw, enforces its own sandbox and tool policy.

The local server listens on 127.0.0.1 only, checks a random token on every call, the exact Host and Origin, and never writes a secret to a log, a URL, an app's file or the run journal.

What the model does not cover, said plainly: the text of a chart steers an agent, and no validator can prove what it will make the agent do; a chart's locality is declared and checked against what it names, not enforced on the network; OpenClaw's own enforcement, a compromised machine and what a model provider sees by design are outside it. The model in full: [SECURITY-MODEL.md](https://github.com/altasystem-ai/alta/blob/main/docs/oss/SECURITY-MODEL.md), and the threats one by one: [THREAT-MODEL.md](https://github.com/altasystem-ai/alta/blob/main/docs/oss/THREAT-MODEL.md).

<NextSteps :items="[
  { title: 'Trust', text: 'A chart is data: what it can name, and what the owner sees first.', link: '/charts/concepts/trust', kind: 'concept' },
  { title: 'Locality and online services', text: 'What a chart says it needs online, and what is checked.', link: '/charts/concepts/locality', kind: 'concept' },
  { title: 'Report a chart', text: 'A chart of the store that is wrong or harmful.', link: '/marketplace/report', kind: 'guide' },
]" />
