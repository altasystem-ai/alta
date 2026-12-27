Prepare the ad, to be created paused in the Meta ad account.

Read, with `knowledge.read`, the confirmed blocks `offer`, `audience`, `voice`, `material` and
`marketing-machine/budget`, and the prepared-ad document named by the choice `draft` when given (else the choice
`brief`).

Refuse, writing nothing, when:

- the block budget does not say a spending limit is set on the ad account itself:
  `{"refused":{"en":"Set a spending limit on the Meta ad account, and say so in the block budget.","fr":"Fixer une limite de dépenses sur le compte publicitaire Meta, et le dire dans le bloc budget."}}`;
- the block budget names no ad account or no Facebook page: say which in the refusal;
- the ad would spend more this month than the monthly budget of the block allows, after what the last ads review
  says was spent (the next step also counts the ads this flow put online and that have not ended).

Write `spec/ad.json`:

```json
{ "adAccount": "act_1234567890", "pageId": "1234567890", "name": "Business gift boxes · before the 23rd",
  "objective": "OUTCOME_TRAFFIC", "currency": "EUR", "dailyBudget": 1500, "endTime": "2026-12-23T23:00:00+0100",
  "monthlyBudget": 60000,
  "targeting": { "geo_locations": { "countries": ["FR"] }, "age_min": 25, "age_max": 65 },
  "link": "https://shop.example/gift-boxes", "message": "…", "headline": "…", "imageUrl": "https://shop.example/img/boxes.jpg" }
```

Amounts are whole numbers in the smallest unit Meta counts in: cents for most currencies, whole units for CLP, COP, CRC,
HUF, IDR, ISK, JPY, KRW, PYG, TWD and VND. `currency` is the ad account's. `monthlyBudget` is the block's. The most the
ad may spend is `dailyBudget` times the days until `endTime`: the next step counts it and shows it to the owner.
`imageUrl` is an image already online on the company's site, named in `material`, never one `material` says not to
reuse. The text follows `voice`, claims nothing `offer` does not support, and fits Meta's ad policies.

Write the ad as a document with `knowledge.write`, kind `ad-draft` (`supersedes` the draft read, when there is one):
who it is for, the text, the budget, the dates, and that it is created paused. End with `{"note":"<name>"}`.
