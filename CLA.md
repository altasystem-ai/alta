# Contributor Licence Agreement

Version 1.0, 2026-12-06. TODO(owner): to be read by a lawyer before the first outside pull request is merged; until
then this is a plain-words draft modelled on the Apache Software Foundation's individual and corporate CLAs.

Cervantes Technology, which publishes Alta System (the brand) and will transfer it to a future Alta company,
("Alta") asks everyone who contributes to this repository to agree to this text once. It does not take
your copyright away: you keep it. It gives Alta the rights it needs to ship your contribution under the licences of
this repository ([LICENSE](LICENSE)), including the Functional Source License parts that become Apache-2.0 after two
years, and to keep offering the hosted service as its own product.

Any successor that takes over Alta System from Cervantes Technology (such as a future Alta company) takes over
this agreement in its place.

## Individual agreement

By signing, you ("You") agree with Alta, for every contribution You submit to a repository of Alta System (code,
documentation, a format change, a chart, an issue text with a patch: a "Contribution"):

1. **Copyright licence.** You grant Alta and the people who receive software distributed by Alta a perpetual,
   worldwide, non-exclusive, no-charge, royalty-free, irrevocable licence to reproduce, prepare derivative works of,
   publicly display, publicly perform, sublicense and distribute Your Contributions and such derivative works,
   under any licence, including licences other than the one in force when You contributed.
2. **Patent licence.** You grant Alta and those recipients a perpetual, worldwide, non-exclusive, no-charge,
   royalty-free, irrevocable patent licence to make, use, sell, offer for sale, import and otherwise transfer Your
   Contribution, for the patent claims You can license that Your Contribution, alone or combined with the work it
   was submitted to, would infringe. If anyone sues claiming that the work or a Contribution infringes a patent,
   the patent licences granted to them for that work end on the date the suit is filed.
3. **You have the right.** Each Contribution is Your original creation, or You say where it comes from and under
   which licence (in the pull request), and You have the right to grant these licences. If Your employer has rights
   to what You create, You have their permission, or they signed the corporate agreement below.
4. **No other promise.** Unless You say otherwise in writing, You provide Your Contributions "as is", without
   warranties or conditions of any kind. You are not expected to support them.
5. **Tell us.** You will tell Alta if any of the above stops being true.

## Corporate agreement

A company ("the Corporation") that lets its employees contribute signs once for all of them:

1. The Corporation grants the licences of points 1 and 2 above for every Contribution its designated employees
   submit, and confirms point 3 for them.
2. The Corporation keeps a list of designated employees (their handles on the repository host) and sends Alta
   changes to it; Alta may record that list in `.github/cla/signatures.json`.
3. Points 4 and 5 above apply to the Corporation.

## How to sign

In your first pull request (or a pull request of its own), add one entry to
[`.github/cla/signatures.json`](.github/cla/signatures.json):

```json
{ "login": "your-handle", "email_sha256": "<sha256 of the lower-case e-mail of your commits>", "kind": "individual", "version": "1.0", "date": "2026-12-06" }
```

`node scripts/ci/check-cla.mjs --hash you@example.com` prints the `email_sha256` value: only the digest is stored, never
the address. A maintainer checks the entry before merging. A corporation sends the signed corporate agreement to
TODO(owner) (an address of Cervantes Technology) and a maintainer adds its employees' entries with `"kind": "corporate"`.

The `cla` check of a pull request refuses a commit whose author's e-mail has no entry. It is written and committed,
and switched off until the owner turns it on (see [CONTRIBUTING.md](CONTRIBUTING.md#sign-the-cla)).
