# Contributing

This repository lists charts for the store at https://registry.altasystem.ai. A pull request here does one thing: it
lists a chart, or publishes a new version of one. Everything else has its own place.

| You want to | Go to |
|---|---|
| List a chart, or publish a new version of yours | [PUBLISHING.md](PUBLISHING.md): every step, what each check answers, what to do when one fails |
| Have a chart listed without opening a pull request | the "Submit a chart" issue form: a moderator opens the pull request for you |
| Report a chart that does harm, lies about what it does or breaks a rule | the [Report a chart](https://github.com/altasystem-ai/registry/issues/new?template=report-chart.yml) issue form, or [privately](https://github.com/altasystem-ai/registry/security/advisories/new) when you would rather not describe it in public |
| Report a problem or propose a change that is not about one chart: Alta OS, the `alta` command, the standards, the store, the checks, these documents | Alta's repository: https://github.com/altasystem-ai/alta/issues |

## Before you open a pull request

- [ ] It changes only `charts/<id>/…` or `sources/<id>.json`, and your own `publishers/<id>.json`. The checks refuse a
      pull request that touches any other file, unless a moderator opened it.
- [ ] `alta lint --strict <chart folder>` ends with `0 errors, 0 warnings`.
- [ ] A new version has a higher `version`, and `changes` says what changed, in English and in French.
- [ ] No file holds a secret, a token, personal data or a home path.

The rules a moderator applies, what is not allowed and how to appeal: [MODERATION.md](MODERATION.md).
