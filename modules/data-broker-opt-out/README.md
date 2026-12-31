# data-broker-opt-out (agent Vera)

Gets one person's details off the data brokers' sites. It installs, sets up and runs the skill
[data-broker-opt-out](https://github.com/ghostayame/data-broker-opt-out-skill) (MIT, kept unchanged in `plugins/`), on the public list
[data-brokers-list](https://github.com/cvs0/data-brokers-list), read online each morning.

## `removal`, each weekday at 9:00

| Step | Who | What |
|---|---|---|
| `load` | `scripts/load.py` | today's list into the tracker; leaves out dead pages, other countries and states; one request per shared opt-out page |
| `search` | the agent, every 90 days | the open web: which sites show the person |
| `plan` | `scripts/plan.py` | the batch: 10 sites to open and 10 companies to write to at most, the sites that show the person first |
| `prepare` | the agent, one site at a time | the record, and what the opt-out page asks |
| `gather`, `lay` | scripts | check what the agent found, and lay each request out as it will leave |
| `agree` | the owner | a yes; a no with the names of the sites to leave out. A standing agreement may answer |
| `send` | `scripts/send.py` | the emails, one per company, from the person's own address |
| `fill` | the agent, one form at a time | the forms |
| `record` | `scripts/record.py` | the results |

## `removal-replies`, two minutes after a form, and at 8:00, 13:00 and 18:00

`read.py` finds the messages that answer a request (IMAP, read only), the agent opens the confirmation link when there is one, `note.py`
writes the result. A request received is never counted as a removal.

## The tracker

In `~/Data removal`: `report.md` (the totals, what is left to do by hand with a box to tick, where a record was seen) and `tracker.csv`.
A site that gives no answer to an email gets one reminder after 45 days; one that refuses gets one more email. A site that can be
searched is looked at again 90 days after its answer.

## What holds outside the agent's words

- A request carries the name, the email address, the city, the state, the country and the address of the record. A page that asks for
  anything else goes to the owner's list.
- A form is on the site itself, on its opt-out page's site, or on a service companies hand such requests to. An email goes to the
  company's own domain. Nothing leaves before the yes, and what was read is what leaves.
- A site whose terms forbid programs is never opened by the agent: its company is written to, or it is left to the owner.
- The app password goes to `send.py` and `read.py` only.

The agent's instructions forbid it to pass a captcha, accept terms, open an account or type anything else in the browser. That is a rule given to
a model, not a lock.

## Not there

Outlook and Microsoft 365 (no app password), requests by phone or by post, ID documents, codes received by text message, several people in one
installation.
