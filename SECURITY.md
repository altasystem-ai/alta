# Security policy

Alta OS runs on people's own machines and installs agents that can act for them. We take reports seriously and we
would rather hear about a problem twice than not at all.

## Report a vulnerability privately

**Do not open a public issue, pull request or discussion for a security problem.**

- Preferred: a private report through the repository host's security advisories ("Report a vulnerability" on the
  Security tab of this repository).
- Or by e-mail: [security@altasystem.ai](mailto:security@altasystem.ai).

Write in English or French. Please include:

- what an attacker can do, and what they need first (a malicious chart, a local web page, a pull request, access to
  the machine, ...);
- the version or commit, the operating system, and whether the server ran in local or hosted mode;
- the steps to reproduce, ideally against the fake programs of `tests/fakes` rather than a real account;
- what you expected the code to refuse.

Please never send a real secret (a token, a password, a key) in a report, yours or anyone's. If the problem is a
secret that leaks, describe where it appears, not its value.

## What happens next

These are targets, not promises; the project is small.

| Step | Target |
|---|---|
| We acknowledge the report | 3 working days |
| First assessment (we confirm it or explain why not) | 10 working days |
| Fix or mitigation for a confirmed high or critical issue | 30 days |
| Public advisory | when a fix is available, or after 90 days, agreed with you |

We credit reporters in the advisory unless you prefer not to be named. We do not run a paid bounty.

## Scope

In scope:

- the local server (`server/`): the token, Host and Origin checks, the routes, the files it keeps (an app's save
  among them), secrets handling;
- the executors and the run engine (`core/runs/`, `server/exec/`, `server/runs/`): anything that runs a program, or
  runs one without the person's agreement;
- chart admission: the validator (`core/charts/`, `packages/sdk`), the consent step, widenings, repairs and
  standing grants, the permissions floor of community charts;
- the `alta` CLI (`tools/cli`) and the author MCP server (`tools/mcp`);
- the Alta engine installer and hooks (`engine/`);
- the desktop app (`desktop/`);
- the CI workflows of this repository (`.github/workflows/`).

Out of scope here (report to their own maintainers):

- OpenClaw itself, its gateway, sandbox and tool policy;
- third-party charts on the store or in another charts repository (use the chart's "report" link; a chart that is
  malicious is still worth telling us about, because the validator may need a new rule);
- the model providers and other services a chart talks to.

What a chart's `locality` field says is a declaration checked against what the chart names, not a firewall: a chart
that reaches a host it did not declare is a finding for the charts repository that lists it, and a gap in the checks
is a finding for us.
See [docs/oss/SECURITY-MODEL.md](docs/oss/SECURITY-MODEL.md) and [docs/oss/THREAT-MODEL.md](docs/oss/THREAT-MODEL.md).

## Supported versions

The project has no stable release yet. Fixes go to the default branch and to the latest published version of each
package; older versions are not patched. This table will change at the first stable release.

| Version | Supported |
|---|---|
| default branch | yes |
| latest published package versions | yes |
| anything older | no |
