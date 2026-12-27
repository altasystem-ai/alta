Publish the video on YouTube Shorts, on the account of this step's item, from the phone this step lends.

Read the list `youtube` (`items.json`): your item is the one this step runs for; it gives the account (`handle`),
its network, the hour, `aiMade`, and `cover`, the index of its text in `targets/covers.json`. That text is the
caption the owner kept, the only text you may type, exactly as written. The video is already in the phone's gallery,
named after the run: its name ends with the name of the file `video`.

This step may be an attempt again (the phone or the agent was busy, or an attempt failed): first look at the
account's profile; when its latest post already has this caption, post nothing, write `post.json` as below with
`"already": true`, and end.

Follow the skill `publish-youtube` screen by screen, with `phone.see` before every act and one act per look. Open the app
from the home screen, check the account shown is the item's, pick that video, type the caption, set what the skill
says (the AI-made label when `aiMade` is true), and post.

Stop at once, with nothing posted, on any screen the skill does not describe (a sign-in, a password, a code, an
update, a survey, another account than the item's): end with `{"refused":{"en":"<the screen, in a few words>","fr":"<the same in French>"}}`. Never
like, follow, comment, send a message, buy or change a setting of the account.

Once posted, write `posted-youtube/post.json`: `{ "posted": true, "account": "<handle>", "at": "<the time>" }`, and
end with `{"note":{"en":"posted on YouTube Shorts as <handle>","fr":"publié sur YouTube Shorts par <handle>"}}`.
