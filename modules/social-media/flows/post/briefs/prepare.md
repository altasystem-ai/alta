Prepare the publication of the video the run was given: for each account it should go to, the caption, the hashtags
and the hour.

Read the blocks `social-media/accounts` (each account: its network, its handle, the phone that holds it, the app's
Android package, the Facebook page an Instagram account shares to), `social-media/cadence` (the best hours) and
`voice` with `knowledge.read`, and the last documents of kind `social-media.performance` and `social-media.watch`
with `knowledge.search` (what hooks and hours worked). When the choice `brief` names a thread, read it with
`thread.read`: it says the hook, the subject and the networks the video was asked for.

Write `draft/draft.json`:

```json
{ "at": "18:00",
  "posts": [
    { "network": "tiktok", "handle": "@altacross", "phone": "phone-01", "package": "com.zhiliaoapp.musically",
      "caption": "Day one: these 3 mistakes cost weeks. Which one did you make?", "hashtags": ["#crosstraining", "#beginner"] },
    { "network": "instagram", "handle": "@altacross", "phone": "phone-01", "package": "com.instagram.android",
      "facebook": "AltaCross", "caption": "…", "hashtags": ["…"] } ] }
```

- `network`: `tiktok`, `instagram`, `youtube`, `linkedin-profile` or `linkedin-page`. Facebook is never a post of its
  own: write the page in `facebook` on the Instagram account the block links it to.
- `handle`, `phone`, `package`: copied from the block, exactly. An account the block does not name is never added.
- `caption`: in the voice of the block `voice`, the language of the account's audience, each network's own way
  (short on TikTok, a first line that holds on Instagram, a title-like line on YouTube, a professional tone on
  LinkedIn). Never a promise the video does not keep, never a person's name. With the hashtags, 2200 characters at most.
- `at`: one hour for every account, `HH:MM` today, the best of the block `cadence` and of the last figures; an hour
  already past means now.
- Only the accounts the video fits: a thread that names networks limits them to those.

On a round sent back, read the owner's comment and change what it asks. When the block names no account, write
nothing and end with `{"refused":{"en":"The block social-media/accounts names no account.","fr":"Le bloc social-media/accounts ne nomme aucun compte."}}`. Otherwise end with
`{"note":{"en":"<n> accounts at <hour>","fr":"<n> comptes à <hour>"}}`.
