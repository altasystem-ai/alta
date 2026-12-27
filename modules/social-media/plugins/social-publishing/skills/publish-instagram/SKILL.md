---
name: publish-instagram
description: Publishing a video as a Reel on Instagram from the phone that holds the account, shared to the linked Facebook page in the same step, and what stops the step.
---

# Publishing on Instagram (and Facebook) from the phone

The video is already in the phone's gallery (`Movies/Alta`). The app: `com.instagram.android`. Facebook is never
opened: a Reel goes to the Facebook page linked to the account through Instagram's own sharing.

1. **Home screen**: open Instagram by its icon.
2. **The feed**: the profile tab (bottom right) shows the item's account; when another account is shown, stop (never
   switch accounts).
3. **The + button** (bottom centre, or top right on some versions) › **Reel**.
4. **The gallery**: the video whose name ends with the file of the step (the newest). Select it, then **Next**
   (skip the editor: **Next** again, no audio, no text, no filter).
5. **The share screen**:
   - the caption field: type the caption, exactly the text of `covers.json` the item names;
   - when the item has `facebook`: **Share to Facebook** (or "Recommend on Facebook") on, and the page named
     `facebook` selected; when it has none, leave it off;
   - when `aiMade` is true: **Advanced settings** › **Add AI label** on;
   - leave the audience, the location and the other settings as they are.
6. **Share**. Instagram goes back to the feed with the upload's progress; wait until it is done.

## An unexpected screen

Any screen this skill does not describe stops the step with nothing posted: a sign-in or a password, a code, "update
the app", a survey or a promotion that has no "not now", a permission the app asks, another account than the item's,
a system window, another app. Do not act on it: end with `{"refused":{"en":"<the screen, in a few words>","fr":"<the same in French>"}}`. The engine
also stops the step itself when the phone shows an app outside the step's, and every act after is refused.

## Never

Like, follow, comment, reply, send a message, duet, stitch, buy, boost, promote, change a setting of the account,
create or switch an account, type anything but the caption the owner kept.
