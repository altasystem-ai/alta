# The extensions of Alta

What the core page leaves out, one page for each. None is needed to write a chart, and an author who never opens this
folder misses nothing: the core page stands alone.

| Extension | What it adds | A chart that uses it elsewhere |
|---|---|---|
| [`ai.altasystem.engine`](ai.altasystem.engine.md) | what the engine Alta OS does beyond the core: steps, flows, services, sign-ins, other needs, chart dependencies | usually refused: it names it in `requires` |
| [`ai.altasystem.output`](ai.altasystem.output.md) | a document the agent makes, laid out by the host, and the conversation that adapts it | installed without it, or refused, as the chart says |
| [`ai.altasystem.store`](ai.altasystem.store.md) | the page of the chart in the library: categories, pictures, price | installed, its page is plainer |
| [`ai.altasystem.runtimes`](ai.altasystem.runtimes.md) | what one agent program alone can do | installed without it |
| [`ai.altasystem.app`](ai.altasystem.app.md) | what the Alta app shows of the chart | installed, nothing shown |

**When a field of these pages enters the core.** When three charts need it, and it has run on two agent programs of
different makers. Until then it stays here, where it can change without a new version of the core.

An app built on the engine has a page of its own, in its own documentation, under its own name.
