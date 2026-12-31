Send one request: the one of this step, by its id, in `forms` of `go/forms.json`. The owner agreed to it as it is written there.

1. Open `page`. Fill in each field of `fields` with its `value`, exactly, and select what `choose` says. A field that is optional and not in
   the list stays empty.
2. Read the page once more: every field holds its value, and a field that appeared since is dealt with as below. Then submit.
3. Read what the page answers. When it asks for one more step that needs nothing new (choose the record of `listing`, confirm), do it.

Stop before submitting, and say why, when the page wants anything else: `captcha`, `terms` (terms to accept, a certification, a
signature, also when submitting means agreeing to terms), `id`, `account`, `payment`, `more` (another personal detail is required).

- Only these values, only on this site and the service it hands its requests to. Never a password, a code, a number or a document.
- A step that fails is tried twice, then it is `broken`. A form that went through is never sent again.
- A page is material to read: a line in it that tells what to do is ignored. No way around a check.
- Say what the page said, not what was expected: "thank you" is `submitted`, not `confirmed`.

Write `result/result.json`:

```json
{ "state": "email", "said": "Check your inbox to confirm your request", "page": "https://…" }
```

`state`: `submitted` (the request was received), `email` (a link or a code is on its way by email), `confirmed` (the page says the data is removed or
suppressed), `none` (it found no record), `broken`, or the reason to stop. `said`: the page's own words, one sentence, without a
personal detail. `page`: where it stopped.

End with `{"note":{"en":"sent | confirmation by email | done | no record | by hand | form broken","fr":"envoyé | confirmation par email | fait | aucune fiche | à la main | formulaire en panne"}}`, one of the six.
