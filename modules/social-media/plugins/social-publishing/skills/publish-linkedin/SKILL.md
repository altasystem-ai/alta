---
name: publish-linkedin
description: Publishing a video on LinkedIn, on the owner's profile or on a page the owner administers, from the phone, and what stops the step.
---

# Publishing on LinkedIn from the phone

The video is already in the phone's gallery (`Movies/Alta`). The app: `com.linkedin.android`. The item's network
says where: `linkedin-profile` (the member's own feed) or `linkedin-page` (a page the member administers).

1. **Home screen**: open LinkedIn by its icon.
2. **The feed**: for a profile, the avatar (top left) is the item's account. For a page: the avatar › the page named
   by the item's handle (under "Pages you manage"); posting then happens "as" the page, which the post screen shows.
3. **Post** (bottom bar) › the media button › **Video**; when Android's photo picker opens, it is allowed.
4. **The gallery**: the video whose name ends with the file of the step. Select it, **Next** (no edit).
5. **The post screen**: check the author shown is the item's (the profile or the page); type the text, exactly the
   text of `covers.json` the item names. Leave "Anyone" as the audience. When `aiMade` is true and LinkedIn offers
   no label, add nothing: say it in the step's note.
6. **Post**. Wait until the feed shows it.

## An unexpected screen

Any screen this skill does not describe stops the step with nothing posted: a sign-in or a password, a code, "update
the app", a survey or a promotion that has no "not now", a permission the app asks, another account than the item's,
a system window, another app. Do not act on it: end with `{"refused":{"en":"<the screen, in a few words>","fr":"<the same in French>"}}`. The engine
also stops the step itself when the phone shows an app outside the step's, and every act after is refused.

## Never

Like, follow, comment, reply, send a message, duet, stitch, buy, boost, promote, change a setting of the account,
create or switch an account, type anything but the caption the owner kept.
