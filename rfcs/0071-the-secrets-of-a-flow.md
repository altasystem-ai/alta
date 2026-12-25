# RFC 0071: The secrets of a flow are asked by the install

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (a sign-in `use`), one executor `flow.secret`, one check type `flow-secret` |
| Issue | none |
| Authors | the maintainers |

## Problem

A script step of a flow may need a password or a key (`alta.flow/0.1`, a service's `secret`). Nothing asked it: the install
said that everything was connected, and the flow's first run answered that a line was to be written by hand in a file.
Four charts of the catalog were in this case.

## Proposal

- The executor `flow.secret { name, label, space?, key }`: the owner types the password or key in the card (`key`, a secret, by the
  page only); it is written in the flows' own secrets file (`<flows home>/secrets.env`, or `<flows home>/spaces/<space>/secrets.env` for a space other than `default`, mode 600), where a script step's
  secret is already read from. The value is in no argument, log, result or answer.
- The check `flow-secret { name, space? }`: that secret is in the file of the space. A space is asked for its own: it never uses
  another's. Its value is never read out, and the service is
  not asked whether it accepts it.
- `flow.secret` is a connection executor: a chart declares it in `signins`, optional when the chart is useful without it.
- `alta lint` refuses a chart whose flow needs a secret no sign-in asks (`chart.flow-secret`).

```json
"signins": {
  "mailbox": {
    "use": "flow.secret",
    "args": { "name": "SMTP_PASSWORD", "label": "Email (SMTP)" },
    "proof": { "type": "flow-secret", "name": "SMTP_PASSWORD" },
    "optional": true,
    "why": { "en": "The app password of the sending address.", "fr": "Le mot de passe d'application de l'adresse d'envoi." }
  }
}
```

## What does not change

Where a flow's secret is kept, who receives it (one script step, one secret), and the names a flow may never take
(`ALTA_*`, `INNGEST_*`).
