Find the Meta ad account to read.

Read the block `marketing-machine/budget` with `knowledge.read`. Write `account/account.json`:

```json
{ "adAccount": "act_1234567890", "monthlyBudget": 600, "currency": "EUR", "spendingLimitSet": true }
```

Copy what the block says; never guess an id. `spendingLimitSet` is true only when the block says a spending limit
is set on the ad account itself. When the block names no ad account, write nothing and end with
`{"refused":{"en":"The block budget names no Meta ad account.","fr":"Le bloc budget ne nomme aucun compte publicitaire Meta."}}`. Otherwise end with `{"note":"<the account>"}`.
