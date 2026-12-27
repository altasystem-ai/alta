# sales: the sales member of a space

An agent chart (`kind: "agent"`, installed once per space, `space.requires: ["lead"]`): one agent, `sales`, named
Milo, that works for the space's lead. It finds companies that fit the offer in OpenStreetMap's open data, reads their
public site for a reason to write, the person to write to and a published address, writes a short first email and
two follow-ups at most, sends the ones the owner keeps from the company's own mailbox within a daily number, and sorts
the replies into what waits for the owner.

```sh
alta lint --strict modules/sales
alta install modules/sales --space <space>   # the plan first; --yes runs it, once the space has a lead
```

## What the chart ships

| | |
|---|---|
| `agents/sales/` | Milo (`SOUL.md`, `IDENTITY.md`, `AGENTS.md`): knowledge, event and thread tools (opens threads to the lead, takes none), files of its workspace, `web.fetch` for the step `research` only; no command, no search engine, no browser, no `channel.send` |
| `plugins/sales/skills/prospect-research` | how a company's site is read: signals with their source, the person named by the site, a published address, the fit |
| `plugins/sales/skills/cold-email` | the first email (120 words at most) and the two follow-ups (70 words at most), plain text |
| `plugins/replies/skills/replies` | the kinds of replies and the answer prepared for those that wait for the owner |
| `plugins/sales/skills/deliverability` | the daily number, checked addresses, the domain's records, stops, the law in the EU |
| `flows/outreach/` | always, weekdays at 08:00: the search, the sites read, the addresses checked and the follow-ups due, the emails written and laid out as they will leave, the owner's pick, the sending |
| `flows/replies/` | value `replies` (on), weekdays at 07:30 (before `outreach`) and 16:30: the replies and the delivery failures read in Gmail, read only; stops and bounces marked; the rest sorted with answers prepared |
| `flows/sales-week/` | always: on `chart.team-lead.report.requested`, the part of the week for the lead's report |

## Blocks

Scope `chart`, proposed by the agent, confirmed by the owner (`outreach` waits for `targets` and `sender` confirmed):

- `sales/targets`: the kinds of companies (OpenStreetMap tags), the towns or regions, the size, the signals that
  matter, the people to look for, the companies never to write to.
- `sales/sender`: who signs, the sending address and its SMTP server, the signature, the postal address, the number of
  first emails a day (40 at most), the language.
- `sales/pitch`: the problem solved, one proof, the step proposed, the words to avoid.

It reads the lead's blocks `offer`, `audience`, `positioning`, `goals`, `voice`, `material`, and writes the kinds
`week`, `prospects` and `replies`.

## What holds outside the agent's words

The scripts of the flows keep these, whatever an agent writes:

- **Who was written to, who answered, who asked to stop** is read from the runs of the chart's flows in the space
  (`work/sent/sent.json`, `work/inbox/replies.json`, `work/companies/companies.json`), never from an agent's word.
- **check** accepts an address only when it is written in the lead (from the site or OpenStreetMap), has a valid
  form, is not a no-reply or a privacy address, was never written to, never asked to stop, never bounced, has no
  other address of its domain written to in the last 90 days, and its domain has mail servers (DNS: MX, else A).
  The follow-ups due: 4 days after the first email, 5 after the second, never after any reply; 20 a day at most, and none
  unless the replies were read in the last 24 hours (the flow `replies` on, Google connected to the sending address).
- **layout** makes what the owner reads from the text `send` will send: the address, the subject, the body and the
  footer (name, company, postal address, a line to stop). An address check did not accept is left out.
- **send** sends only the emails the owner kept, only to an address check accepted that day, from the sender's address
  through one of the mail servers the service `mailbox` lists (port 465 with TLS, or 587 with STARTTLS; AUTH PLAIN;
  the app password in `SMTP_PASSWORD`, never printed), as laid out, with a `List-Unsubscribe` header, `In-Reply-To`
  and `References` for a follow-up, and at most the sender's number of first emails a day (40 at most) and 40
  follow-ups. What came since the check is read again: an address that asked to stop, bounced, answered or was written
  to since receives nothing, nor does a follow-up when the replies are no longer read. A step cut short and run again
  sends the rest only.
- **inbox** reads Gmail through `alta-google mail` (the chart `google`, read only, a constant argv), from the last
  time it could, only when it is the mailbox the emails left from. A reply counts for the address written to when it
  comes from it, from another address of the same company (not at a public provider such as gmail.com), or under the
  email's own subject. It marks a reply `stop` by its words and a delivery failure `bounce`; both end every email to
  that address.

## Services

| Service | Hosts | What leaves the machine |
|---|---|---|
| OpenStreetMap (Overpass API), free, no account | `overpass-api.de` | the tags and the areas searched |
| The company's mailbox (SMTP) | the providers' SMTP servers listed in `flows/outreach/flow.json` | the emails kept |
| Gmail, read only, through the chart `google` | `gmail.googleapis.com` | nothing but the searches |
| The companies' public sites | the sites of the companies listed, read by the agent's `web.fetch` | the pages asked |

## Tests

`tests/sales.test.ts`: the lint, the flows, the install plan, the contract with the lead, the guard rails, and the
scripts against a fake OpenStreetMap, fake DNS answers, a fake mail server on the loopback and a fake `alta-google`.
