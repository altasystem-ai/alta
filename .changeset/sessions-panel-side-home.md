---
"@altasystem/ui-core": minor
---

Sessions: `parsePatch` reads the unified diff of a file into hunks and numbered lines, `writtenPaths` lists the files a session wrote, `tilesWith`, `tilesWithout`, `tilesOf` and `openTiles` hold the sessions shown side by side (four at most), `sessionTail` gives the end of a session for a tile, and `homeSessions` gathers the sessions that wait, those that run and the newest others. `sessionsDemo` (testing) answers the changes of its sessions on a branch, with the patch of each file.
