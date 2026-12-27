---
name: publish-tiktok
description: Publishing a video on TikTok from the phone that holds the account, screen by screen, and what stops the step.
---

# Publishing on TikTok from the phone

The video is already in the phone's gallery (`Movies/Alta`, its name starts with the run's id). The app:
`com.zhiliaoapp.musically` (or `com.ss.android.ugc.trill`).

1. **Home screen**: open TikTok by its icon (activate its node; scroll the home screen or the app drawer to find it).
2. **The feed**: check the profile tab shows the item's account (Profile, at the bottom right: its handle at the top).
   Then the **+** button at the bottom centre.
3. **The camera**: **Upload** (bottom right, next to the record button) opens TikTok's own gallery. When Android's photo
   picker opens instead, it is allowed: choose the video there.
4. **The gallery**: the **Videos** tab; the video whose name ends with the file of the step (the newest, at the top
   left). Select it, then **Next**.
5. **The editor**: change nothing (no sound, no filter, no text). **Next**.
6. **The post screen**: the description field: type the caption, exactly the text of `covers.json` the item names.
   When `aiMade` is true: **More options** › **AI-generated content** on. **Who can watch**: Everyone (leave as is).
   Leave the location, the links and the other settings as they are.
7. **Post**. TikTok goes back to the feed and shows the upload; wait (a `wait` act) until it says it is posted.

## An unexpected screen

Any screen this skill does not describe stops the step with nothing posted: a sign-in or a password, a code, "update
the app", a survey or a promotion that has no "not now", a permission the app asks, another account than the item's,
a system window, another app. Do not act on it: end with `{"refused":{"en":"<the screen, in a few words>","fr":"<the same in French>"}}`. The engine
also stops the step itself when the phone shows an app outside the step's, and every act after is refused.

## Never

Like, follow, comment, reply, send a message, duet, stitch, buy, boost, promote, change a setting of the account,
create or switch an account, type anything but the caption the owner kept.
