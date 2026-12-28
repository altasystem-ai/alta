List the expenses that have no invoice yet.

- When the input `list` is given, take the expenses from it and open no site.
- Otherwise open `https://app.xolo.io` in the browser and read the list of the expenses whose invoice or receipt is
  missing: every page of it, and only those. Look and read only: never upload, confirm, delete, pay, send or change
  anything there.
- When Xolo asks to sign in, stop there: end with `{"refused":{"en":"Xolo asks to sign in again: Settings, Sources, app.xolo.io.","fr":"Xolo demande de se reconnecter : Réglages, Sources, app.xolo.io."}}`.

Write `expenses/expenses.json`:

```json
{ "expenses": [ { "date": "2026-12-03", "supplier": "CLOUDFLARE", "amount": "25.00", "currency": "USD" } ] }
```

- `date`: the day of the payment, year-month-day. `supplier`: as written in the list.
- `amount`: digits with a point before the cents, no sign. When two amounts are shown, the one charged by the supplier,
  with its own `currency` (three letters), not the one converted by the bank.
- 100 expenses at most, the most recent first. None missing: an empty list.
- Copy what is shown. An expense that cannot be read whole is opened to read it, never guessed.

End with `{"note":{"en":"<n> expense(s) without an invoice","fr":"<n> dépense(s) sans facture"}}`.
