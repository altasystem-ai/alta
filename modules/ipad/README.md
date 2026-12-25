# ipad (module ipad)

PDFs to the owner's iPad through iCloud Drive and Apple Pencil annotations pulled back: `ipad-deliver`, the iPad
backend of the `deliver` contract v1. The contract itself is `DELIVER.md`; `tests/test_deliver_contract.py` tests
every backend it finds: this one, `rm-deliver` of the package `remarkable-tools`, `email-deliver` of the module `email`, and the backend the
module `briefing` picks from its value `delivery-target`.
Module folder `~/alta_system/alta-os/modules/ipad`.

    scripts/install.sh [--dry-run]
    scripts/check.sh
    zsh tests/selftest.sh

Unverified: the Files Markup round trip on a real iPad, and a Gateway-scheduled run writing to iCloud Drive (TCC).
