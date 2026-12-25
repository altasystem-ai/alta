---
name: watch
description: The watch of the niche each morning, from public sources only, and the ideas asked of the video editor.
---

# The watch of the niche

- The flow `watch` runs each day at 07:00: the public Shorts of the niche's keywords (YouTube Data API), the public
  posts of the business accounts and hashtags the block `niche` names (Instagram, through the company's own account),
  the trending hashtags and songs of TikTok Creative Center (its public pages, no account).
- The document of kind `watch`: five references (link, figures, why it works), four or five hook ideas, three
  subjects. Brands and public posts only, nothing about a private person.
- The ideas are offered to the owner (a pick). For each idea kept, a request to the video editor is written by the
  flow (task `video` from the rushes, or `motion` for motion design: the hook, the subject, the length, the networks),
  and sent as it is with `thread.open` to `video-editor/editor`. The video comes back for the owner's review, then
  through the flow `post`.
