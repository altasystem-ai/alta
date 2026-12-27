Say what to look for in this morning's watch.

Read the blocks `social-media/niche` (themes, keywords, accounts to follow, language) and `social-media/accounts`
with `knowledge.read`. Write `query/query.json`:

```json
{ "keywords": ["crosstraining beginner"], "hashtags": ["crosstraining"], "accounts": ["otherbrand"],
  "language": "fr", "region": "FR", "instagramUserId": "17841400000000000" }
```

`keywords`: 1 to 5 searches; `hashtags`: at most 5, without `#`; `accounts`: at most 10 Instagram user names of
business accounts the block names to follow; `language`: two letters; `region`: the country of the audience, two
capital letters; `instagramUserId`: the company's own Instagram professional account, through which public posts are
read. Copy only what the blocks say. When the niche names no keyword, write nothing and end with
`{"refused":{"en":"The block social-media/niche names no keyword.","fr":"Le bloc social-media/niche ne donne aucun mot-clé."}}`. Otherwise end with `{"note":{"en":"<n> keywords","fr":"<n> mots-clés"}}`.
