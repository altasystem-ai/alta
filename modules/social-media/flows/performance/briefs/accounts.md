Find the accounts whose figures are read through their networks' APIs.

Read the block `social-media/accounts` with `knowledge.read`. Write `accounts/accounts.json`:

```json
{ "instagram": [ { "handle": "@altacross", "userId": "17841400000000000" } ],
  "facebook": [ { "name": "AltaCross", "pageId": "100000000000000" } ] }
```

`userId`: the id of an Instagram professional account; `pageId`: the id of a Facebook page; both as the block gives
them. Copy only what the block says; an account whose id the block does not give is left out (say so in the note).
YouTube is read for the channel of its own token: nothing to write for it. End with `{"note":{"en":"<n> accounts","fr":"<n> comptes"}}`.
