Find the company's social media accounts.

Read the block `marketing-machine/budget` with `knowledge.read`. Write `accounts/accounts.json`:

```json
{ "instagramUserId": "17841400000000000", "tiktok": true }
```

`instagramUserId`: the id of the company's Instagram professional account, as the block gives it; `tiktok`: true when
the block names the company's TikTok account. Copy only what the block says. When it names neither, write nothing and
end with `{"refused":"The block budget names no Instagram or TikTok account."}`. Otherwise end with `{"note":"ok"}`.
