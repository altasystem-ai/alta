Read the statistics of the account of this step's item, on the phone this step lends, in its app's own screens.

Read the list this step runs for (`items.json`): your item gives the account (`handle`), its network and the links of
its posts of the last 30 days. With `phone.see` and one act per look, open the app from the home screen, go to the
account's statistics (TikTok: the profile, then the creator tools' analytics, or each video's analytics; a LinkedIn
page: its analytics, then its posts), and read, for each post of the last 30 days you can see: its views, its average
watch time or completion when shown, likes, comments, shares, and the followers gained.

This step types nothing and changes nothing: never like, follow, comment, reply, boost a post or open a message. On a
screen that asks to sign in, to pay, or anything the skill does not describe, stop and end with
`{"refused":{"en":"<the screen, in a few words>","fr":"<the same in French>"}}`.

Write the folder of this step: `stats.json`, `{ "account": "<handle>", "read": "<date>", "posts": [ { "link"?,
"posted"?, "views", "watch"?, "likes"?, "comments"?, "shares"? } ], "followers"? }`, only figures the screens
showed. End with `{"note":{"en":"<n> posts read","fr":"<n> publications lues"}}`.
