# The tracker

The tracker is how a later conversation picks up the work, so it has to make sense without the chat.

Create it in the user's own account, using the first option available:

1. A spreadsheet or sheet that you can update directly.
2. A spreadsheet file the user downloads, and attaches again next time.
3. A table in the chat that the user saves.

Tell the user where it is and that it's private to them unless they share it.

## Columns

| Column | What goes in it |
| --- | --- |
| Site | Name from the list, or the site's own name if it isn't on the list |
| Category | The list category |
| Status | One of the statuses below |
| Priority | High, Medium or Low. High means the user's information was found there |
| Found | Listed, Possible match, No record found, Couldn't check, or Not searchable |
| What it shows | The kinds of information only, such as "address, phone, relatives" |
| Listing link | The user's page on the site, if there is one |
| Format | Form, Email, Visit and confirm, or Mail/phone |
| Next up | You (the user), Claude, or blank |
| Blocker | CAPTCHA, site blocked, broken form, needs ID, needs account, bounced email, or blank |
| Next step | One plain action |
| Confirm by | When an emailed link or code expires, if the site says |
| Result so far | What the site or company said, with any reference number |
| Covered by | The site whose opt-out covers this one |
| Opt-out link | The link that worked, and where it came from: the list file or the site itself |
| Last updated | Date |

Keep personal details out of it. "Shows home address" is enough; the address isn't needed.

## Statuses

| Status | Meaning |
| --- | --- |
| To do | Nothing sent yet |
| Needs you | Waiting for the user |
| Check email | Submitted, but it isn't active until an emailed link or code is used |
| Submitted | Sent, but the company hasn't confirmed the result |
| Confirmed | The company or site says it's done |
| No record found | Searched, or the company replied that it holds nothing |
| Covered | Handled by another site's opt-out |
| Declined | The company refused |
| Not applicable | Set aside, with the reason in "Result so far" |

If a site is covered by another, its result depends on that one. Don't count it as confirmed until the main opt-out is.

## Using a tracker the user already has

It may have different columns, statuses or formulas. Work with its layout instead of changing it to match this guide.

1. **Read it first.** Read the header row, the statuses in use, any notes on what they mean, and several filled-in rows. Check which cells hold formulas.
2. **Match columns by name.** Don't assume that they're in the order shown above, and don't add, rename, move or delete columns without a yes.
3. **Never write over a formula.** Write only to the cells you need to change. If a formula column sits between them, write on each side of it separately, not across the whole row.
4. **Use its statuses, but don't overstate the result.** Never choose one that means finished, such as "Done", for a request that's only sent, verified or being processed. Use the tracker's own status for waiting. If it has none, ask once whether you can add "Submitted". Until the user answers, leave the status as it is and put the real state in the result or next-step column.
5. **If the tracker already uses "Done" for sent requests,** tell the user, and offer to separate sent from confirmed. Don't change their old rows without a yes. In your reports, count only confirmed requests as finished.

## Updating

Update after every batch, and before stopping for any reason. Then read the changed rows back. Check that the values are right, that formulas are still there, and that no other row changed. If you overwrote something, restore it and tell the user.

Sort it by priority, High first. Add a short summary at the top: totals by status, and the date the list was last loaded.
