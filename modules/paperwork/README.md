# paperwork (agent Nora)

Finds the invoices missing in the accounts and files them. One agent and one flow, `missing-invoices`, each Monday at 9:00 or
when it is started from its page.

| Step | Who | What |
|---|---|---|
| `read` | the agent, in its browser | the expenses without an invoice in Xolo, read only; or those given as a text at the start |
| `mail` | `scripts/mail.py` | the mailboxes, over IMAP: the PDF that names the supplier, holds the exact amount and came within 12 days of the payment |
| `search` | the agent, one expense at a time | what is close in the mail, the billing links of the messages, the supplier's own site |
| `file` | `scripts/file.py` | checks each PDF, copies it to `<folder>/<year-month>/<date> <supplier> <amount>.pdf`, writes `missing.md` |

An invoice already filed is not looked for again. One without the exact amount, or without the company's name, is filed and
listed `to check`.

## What it cannot do to the accounts it reads

- The mailboxes are opened read only: nothing is sent, moved, deleted or marked as read. The app passwords go to `mail.py` only,
  never to the agent.
- `file.py` takes a file from the mail step or from the browser's own download folder, written during this run, and nothing else.
- The agent's instructions forbid it to pay, send, upload or change a setting in the browser. That is a rule given to a model,
  not a lock: its browser holds the owner's session on the sites signed in.

## Set-up

- `mailboxes`: the addresses, separated by commas. A company's own domain is recognised by its MX records; otherwise write
  `name@example.com=imap.gmail.com`, with a server of the list in `flow.json`.
- The app passwords, in the same order, separated by commas. Google makes them at myaccount.google.com/apppasswords, with
  2-Step Verification on; the administrator of a company's account can forbid them.
- `suppliers.txt`, in the folder of the invoices, made at the first run: one line per supplier, with its name, the page of its
  invoices, and the Google account of a site that signs in with Google: `Acme https://acme.com/billing name@example.com`. An
  expense meets its supplier by its name or by the name of its site. A line not understood is listed in `missing.md`.
- Sign-ins in the agent's browser: Xolo, Cloudflare and Google. With Google signed in, the agent opens the sites of
  `suppliers.txt` that name an account. Any other site that asks to sign in is listed in `missing.md` with its page.

## Not there

Outlook and Microsoft 365 (no app password), scanned invoices (no text to read), putting the invoices back in Xolo.
