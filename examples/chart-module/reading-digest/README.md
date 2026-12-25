# reading-digest

A chart that is personalised after its install ([alta-chart §9a](../../../docs/standards/alta-chart-extensions-0.2.md)): the install
asks for a time, then the machine's main agent opens a conversation and asks what the owner wants to read
(`personalize/about.md`). Alta checks the answers and keeps them in `~/.local/share/alta/preferences/reading-digest.md`,
which the automation follows every evening.

What it makes is declared in blocks (§9b, `output`): two sections, a message by default, a page for who asks for one.

```sh
npm run alta -- lint examples/chart-module/reading-digest
```
