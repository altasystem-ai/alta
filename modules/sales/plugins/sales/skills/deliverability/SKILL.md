---
name: deliverability
description: Keeping the sending address healthy, so that the emails reach the inbox.
---

# Keeping the mailbox healthy

- **A daily number**: the block `sales/sender` says how many first emails a day, 40 at most, held by the flow;
  follow-ups count apart, 40 at most. A new address starts at 10 a day for two weeks, then grows by 5 a week.
- **Checked addresses only**: the flow writes only to addresses published by the company and whose domain receives
  mail; a bounce ends every email to that address. More than 3 bounces in a week: say it in the week's part and
  propose fewer role addresses (contact@, info@).
- **The domain**: the sending domain needs SPF, DKIM and DMARC records set by its provider; a sending address on a
  domain apart from the main one keeps the main one safe. Say it to the owner once, in the first week's part.
- **Plain text**: no image, no attachment, no tracking link, no shortened link; one link at most, to the company's own
  site.
- **Stops**: a reply with "stop" (or "unsubscribe", "désinscrire", "ne plus me contacter") ends every email to that
  address; the List-Unsubscribe header points to the same mailbox.
- **Follow-ups wait for the replies**: none leaves while the replies of the last day are not read (the flow `replies`
  off, Google not connected, or connected to another address than the sender's). Say it in the week's part.
- **The law**: in the EU, writing to a company's published address about an offer that fits its activity is the
  usual ground (legitimate interest), with the sender named, a postal address and a way to stop in every email. The
  owner decides where to write; the flow keeps who was written to and who asked to stop.
