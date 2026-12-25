# RFC 0069: The sign-ins of a chart are read in the machine's document

| | |
|---|---|
| State | accepted |
| Format | one local id of the kind `connection` in `alta.system/1` (`signin-<id>`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart that declares its own sign-in (`signins`: Google, WhatsApp, the reMarkable) was said to work as soon as its files were
installed. The machine's document lists a connection per need of a chart, and the proof of each of its parts, but nothing of
its own sign-ins: with no account connected, Google read "Works", with nothing left to do.

## Proposal

Each own sign-in of an installed chart, when its `when` holds and it has a `proof`, is an object of the release: the kind
`connection`, the local id `signin-<id>` (the step of the install plan). Its state is its proof as last read, the reading the
document already keeps for the sign-ins of a connection (RFC 0038):

- the proof passes: `synced`, `healthy`;
- it fails: `out-of-sync`, `missing`, reason `SigninMissing`, and a todo on the step `signin-<id>`;
- not read yet: `unknown`, reason `NotObserved`.

An optional sign-in is listed only once it is done: a choice not taken is nothing to repair.

## What does not change

The kinds of objects, the reasons, the roll-up, the steps a todo may name, and the sign-ins listed under a connection.

## Left out

The `ready` proofs of a chart: they are read at the end of its install, and several cost a call to a model or to a service.
