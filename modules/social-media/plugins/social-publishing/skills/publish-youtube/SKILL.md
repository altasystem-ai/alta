---
name: publish-youtube
description: Publishing a video as a YouTube Short from the phone that holds the channel, and what stops the step.
---

# Publishing a YouTube Short from the phone

The video is already in the phone's gallery (`Movies/Alta`). The app: `com.google.android.youtube`.

1. **Home screen**: open YouTube by its icon.
2. **Home**: the avatar (top right) shows the item's channel; when another channel is shown, stop.
3. **The + button** (bottom centre) › **Create a Short** (or **Upload a video**: a vertical video under 3 minutes is a
   Short). Allow nothing YouTube asks (camera, microphone): a permission prompt stops the step.
4. **The gallery**: the video whose name ends with the file of the step. Select it, **Next**, no sound, no text,
   **Next**.
5. **Add details**: the caption field ("Caption" or "Title"): type the caption, exactly the text of `covers.json` the
   item names. **Visibility**: Public. **Select audience**: "No, it's not made for kids" when asked. When `aiMade` is
   true: **Altered or synthetic content** › Yes.
6. **Upload Short**. Wait until YouTube says it is uploaded.

## An unexpected screen

Any screen this skill does not describe stops the step with nothing posted: a sign-in or a password, a code, "update
the app", a survey or a promotion that has no "not now", a permission the app asks, another account than the item's,
a system window, another app. Do not act on it: end with `{"refused":{"en":"<the screen, in a few words>","fr":"<the same in French>"}}`. The engine
also stops the step itself when the phone shows an app outside the step's, and every act after is refused.

## Never

Like, follow, comment, reply, send a message, duet, stitch, buy, boost, promote, change a setting of the account,
create or switch an account, type anything but the caption the owner kept.
