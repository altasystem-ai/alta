Find the post this run just made, on the profile of the account of this step's item, and write its link.

Read the list this step runs for (`items.json`): your item gives the account (`handle`) and its network. With
`phone.see` and one act per look, open the app from the home screen, go to the account's profile, open the latest
post and read its link (a share sheet's "copy link" is not readable: read the link the screen shows, or the post's
address in its details). This step types nothing and changes nothing.

Write the folder of this step: `post.json`, `{ "link": "https://…", "account": "<handle>" }`; when no link can be
read, `{ "link": null, "seen": "<what the profile shows of the post>" }`. End with `{"note":{"en":"<the link, or not found>","fr":"<the link, or non trouvé>"}}`.
