Say what was written to the site.

Read `kept/picked.json` (the fixes the owner kept), `applied/applied.json` (the branch, `pushed` when the fixes were sent to the branch the site builder syncs with, the fixes written, those
left out and why) and `report/report.md`. Search the audit of this month (`knowledge.search`, kind
`marketing-machine.seo-audit`).

Write a new version of that audit with `knowledge.write` (kind `seo-audit`, `supersedes` it): the same text, then a
section "Written to the site" with the branch (and the synced branch it was sent to, if any), each fix written, each fix left out and why, and what to look at in
Search Console in the coming weeks (the next audit reads it again and compares, when Search Console is allowed on the
Google connection). Write the same section in `outcome/outcome.md`.

End with `{"note":{"en":"<n> fixes on <branch>","fr":"<n> corrections sur <branch>"}}`, or `{"note":{"en":"no fix kept","fr":"aucune correction gardée"}}`.
