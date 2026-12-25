---
"@altasystem/cli": patch
---

`alta repo add` takes `--key` or `--insecure-unsigned`, not both, and a repository with a key never takes an index whose signature is missing. An install that stops at a question says how to go on. `alta mcp --help` prints the help. `alta repairs log` no longer prints "undefined".
