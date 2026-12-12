# Naming

**Decided on 2026-12-06** ([DECISIONS.md](DECISIONS.md#d5-public-name)): **Agent Charts** for the format and the
standard, **Alta World** for the game (called "World of Claw" until then), **Alta OS** for the engine. The
"Helm for agents" tag lines were replaced by comparison sentences. The analysis below is the one that preceded the
decision.

"Agent Charts" stays the name of the format (`alta.chart`). What may change is the tag line, and, if the owner
wants one, a product name for the CLI plus the catalogue.

**Availability was not checked for any name below**: no lookup was made. Before using one, check the npm scope, the
organisation name on the code host, the domain, and run a trademark search.

| Name | Rationale | Watch out |
|---|---|---|
| **Agent Charts** (no new name) | already in the docs, descriptive, searchable; tag line "Package an agent once. It runs anywhere, and keeps running." | "charts" evokes Helm: fine as a comparison, not as a name |
| Portolan | a portolan is a sailors' chart of harbours: charts, the ocean universe, where it is safe to dock | unusual word, spelling |
| Chartroom | where charts are kept and read: fits the catalogue | long |
| Bosun | the crew member who keeps the ship's equipment working: fits repairs and grants | a few developer tools use it |
| Capstan | the machine that hauls with many hands: packaging and install | |
| Lodestar | the star you steer by: a standard others follow | common company name |
| Pilotbook | the book that tells a pilot how to enter each harbour: install instructions with consent | invented compound |
| Alta Charts | brand first, no ambiguity, `alta` is already the command | ties the standard to one company, against "an open format" |

## Recommendation

- Keep "Agent Charts" for the format and describe it as "the open package format for personal agents".
- Choose "Chartroom" or "Portolan" only if the catalogue needs its own name.
- In public copy, prefer the comparison sentence "If you know Helm, you know the words: chart, values, release,
  repo" (the guide `docs-site/charts/guides/from-helm.md` exists) over a tag line that uses another project's name.
  Occurrences of "Helm" in the docs are to be listed for the owner and changed only after this decision.

## Other names to check before going public

- "World of Claw" next to a famous game title: legal check.
- "Claw" next to OpenClaw: ask OpenClaw's maintainers how they want Alta to refer to their project.
- See [TRADEMARKS.md](../../TRADEMARKS.md).
