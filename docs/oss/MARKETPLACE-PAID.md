# Paid charts and author payouts (design only)

**Not built. No code calls a payment service for charts.** Charts are free for now. This page is the design to
discuss before any code; the open questions at the end must be settled by the owner first
([DECISIONS.md](DECISIONS.md#d8-marketplace-business-model)).

## Roles

- **Buyer**: a person with an Alta account.
- **Author**: a publisher with a connected payment account.
- **Platform**: Alta System.

## Flow

- **Onboarding.** One Stripe Connect **Express** account per publisher: Stripe hosts the identity check and the bank
  details; Alta stores only the account id. A publisher cannot list a paid chart before the account can take
  charges and receive payouts.
- **Charge.** A Checkout Session on the platform, as a **destination charge** to the author's account, with an
  application fee for the platform. Stripe Tax if Alta is merchant of record.
- **Delivery.** When the checkout completes, the control plane issues a licence in the existing format
  `alta.license/0.2` (`chart`, `version`, an opaque `holder`, a signature), and the machine fetches the archive with
  it. The licence is verified offline, as today. A paid archive is never in the public index: only its metadata and
  digest are.
- **Updates.** A licence covers a major version of the chart (already the rule of the licence check).
- **Refunds.** Reverse the transfer and the fee; the licence goes on a revocation list that the machine reads at
  `alta repo update`. An installed chart is never removed remotely; it stops receiving updates.
- **Subscriptions.** A subscription with a transfer to the author; the licence carries an expiry (a new optional
  field, through an RFC).
- **Abuse.** Paid charts require the "Verified" badge; chargeback and report rates are watched per publisher;
  payouts are delayed 7 days at first.

## Where it lives

In the private cloud, next to the existing billing of hosted worlds. Nothing of it is in the open repository except
the licence format and its verifier. In an index, `price: "paid"` and `pricing` are refused in a community
repository until this exists.

## Open questions for the owner

- Fee percentage.
- Merchant of record: Alta (which then owes VAT on every sale) or the author (direct charges).
- Refund window.
- Minimum payout.
- Whether paid charts must also be source-visible.
- European marketplace obligations (trader identity, platform-to-business terms).
