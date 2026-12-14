Check the site's folder again before the kept fixes are written.

Read the block `marketing-machine/site` with `knowledge.read`: its confirmed text only. Read `target/target.json`.
Write `confirmed/target.json` with the same shape as `target.json`, from the confirmed text, `state` set to
`confirmed`.

When the confirmed text names another folder than `target.json`, still write the confirmed one: the next step
writes only to a folder both files name. End with `{"note":"<the folder>"}`.
