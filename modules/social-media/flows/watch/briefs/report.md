Write this morning's watch of the niche, and the ideas to offer the owner.

Read `query/query.json`, `youtube/youtube.json`, `instagram/instagram.json` and `tiktok/tiktok.json` (each may hold
an `error`: say which source could not be read, and why), the profile (`positioning`, `audience`, `voice`), the last
watches (`knowledge.search`, kind `social-media.watch`) and the last figures (kind `social-media.performance`).

The watch, one page:

1. **Five references** of the week: a public video or post, its link, its figures, and in one line why it works (its
   hook, its format, its length). Brands and public posts only, nothing about a private person.
2. **Four or five hook ideas** for the company: the first words or the first image of a video, each with the
   reference it comes from and the type of hook (a question, a number, a mistake, a promise, a story…).
3. **Three subjects** for the next videos, each in the company's voice and for its audience.

Every figure says its source and the day it was read ("YouTube, public, read on 15 December"). Write the document with
`knowledge.write`, kind `watch`, `about: ["positioning"]`, and the same text in `report/report.md`.

Then offer the ideas to the owner, one per hook idea and per subject (8 at most), in two files of `ideas`:
`ideas/items.json`, what the owner picks from (an id and one line each, nothing else), and `ideas/ideas.json`, the
same ids with what the request to the video editor says:

```json
{ "items": [ { "id": "three-mistakes", "title": "Hook: “3 mistakes everyone makes on day one”, from rushes, 30 s" } ] }
```

```json
{ "ideas": [ { "id": "three-mistakes", "kind": "video", "hook": "3 mistakes everyone makes on day one",
  "subject": "The first week of a beginner", "duration": 30, "networks": ["tiktok", "instagram", "youtube"],
  "reference": "https://…" } ] }
```

`kind`: `video` when the team's rushes can show it, `motion` when it is better made in motion design (a figure, a
list, a quote); `duration` in seconds (15 to 60); `networks` among `tiktok`, `instagram`, `youtube`,
`linkedin-profile`, `linkedin-page`. End with `{"note":{"en":"<n> ideas","fr":"<n> idées"}}`.
