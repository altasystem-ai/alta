# reading-list: a step per item of a list a step writes

`find` lists the texts given at start and writes the list (`items.json`, alta-flow-0.1 §4). `note` has
`"each": "list"`: it runs once per text found, as `note@<id>`. `digest` has no `each`: it waits for every note and
reads one folder per item.

Scripts only, no agent and no model:

```sh
npx alta-flow check examples/flow/reading-list
npx alta-flow approve examples/flow/reading-list
npx alta-flow start examples/flow/reading-list texts=a.txt,b.txt --engine local
```

The flow never knows how many texts there are: the run's `lists.list` holds the items once `find` is done.
