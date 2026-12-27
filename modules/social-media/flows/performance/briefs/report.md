Write this morning's figures of the videos, and what the hooks teach.

Read `videos/videos.json` (the posts of the last 30 days), `meta/meta.json` (Instagram and Facebook), `youtube/
youtube.json`, the folders of `stats-tiktok` and `stats-linkedin` (one per account read on its phone) and
`hooks/hooks.json` (the first 3 seconds of each video, transcribed; `available: false` says why they are not). Each
file may hold an `error`: say which network could not be read, and why. Read the last documents of kind
`social-media.performance` with `knowledge.search`.

1. Per network, the videos with their figures, the best and the weakest, and the trend against the last reports.
2. The hooks: classify each video's first words by type (a question, a number, a mistake, a promise, a story, a
   contrast, a how-to, a surprising fact, no words), then compare the types by what holds people past the first
   seconds (average watch time or percentage where the network gives it, else views and shares). With fewer than
   three videos of a type, say it is too early to tell.
3. Three suggestions for the next videos: the hook type, the hour, the length, each with the figures behind it.

Every figure says its network and period ("TikTok, read on the phone on 15 December", "YouTube Analytics, 15 November
to 15 December"). Write the document with `knowledge.write`, kind `performance`, `about: ["goals"]`, and the same
text in `report/report.md`. End with `{"note":{"en":"<n> videos read","fr":"<n> vidéos lues"}}`.
