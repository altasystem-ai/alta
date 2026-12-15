---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
---

A machine holds spaces (`alta.spaces/0.1`, checked by `alta lint`), and a chart says whether it is installed in each space or once per machine, the role of its agents in their space, and the connections of the space it uses (`space`; `mcp.<server>.share`; render marks `space` and `space_title`; rules `chart.space`, `chart.space-cross`, `chart.name-dash`, `spaces.format`, `spaces.id`, `system.space`). Breaking before 1.0: the machine's document lists its `spaces`, each release and todo says its `space`, and an object id carries it (`<target>/<space or machine>/<chart>/<kind>/<local id>`); an event may say its `space`. RFC 0020.
