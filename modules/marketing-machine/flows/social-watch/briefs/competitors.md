List the competitors' Instagram accounts to read.

Read the block `marketing-machine/budget` with `knowledge.read`. Write `list/list.json`:

```json
{ "instagramUserId": "17841400000000000", "competitors": [ { "name": "Other Brand", "instagram": "otherbrand" } ] }
```

`instagramUserId`: the company's own Instagram professional account, through which the public accounts are read.
`competitors`: at most 10, each with its Instagram user name as the block gives it. Copy only what the block says.
When it names no competitor or no own account, write nothing and end with
`{"refused":"The block budget names no competitor on Instagram, or no account of the company."}`. Otherwise end with
`{"note":"<n> competitors"}`.
