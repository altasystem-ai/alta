# reading-digest

A chart that is personalised after its install ([alta-chart §9a](../../../docs/standards/alta-chart-0.1.md)): the install
asks for a time, then the machine's main agent opens a conversation and asks what the owner wants to read
(`personalize/about.md`). The answers are kept in `~/.local/share/alta/preferences/reading-digest.md`, which the
automation reads every evening.

```sh
npm run alta -- lint examples/chart-module/reading-digest
```
