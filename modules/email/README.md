# email (module email)

A PDF sent as an attachment, from the owner's own Google account to the one address the owner chose: `email-deliver`,
the email backend of the `deliver` contract v1 ([DELIVER.md](../ipad/DELIVER.md)).

    email-deliver put <pdf> <folder> <title>     # the folder is ignored: a mail has none
    email-deliver check
    scripts/install.sh [--dry-run]
    scripts/check.sh
    zsh tests/selftest.sh

- **The address** is the chart's value `address`, read at each mail. No argument names one: a caller cannot send
  anywhere else.
- **The permission** is asked apart from reading mail: `alta-google connect --send` adds the scope `gmail.send` to the
  Google connection of the module `google`. The agents' own mail tools still never send.
- **Never twice**: a title already sent to the address is not sent again, nor one Gmail did not confirm in time.
- Nothing comes back: `pull` always answers `NONE`.

Not tried: a real mail through a real Google account.
