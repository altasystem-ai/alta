# RFC 0077: The memory is read, not its marker

| | |
|---|---|
| State | accepted |
| Format | one check type of the steps standard (`memory`), used by `alta.chart/0.1` |
| Issue | none |
| Authors | the maintainers |

## Problem

An install said that everything was installed while the memory's program was not there. Its download had been cut, the
step had ended with a warning, and its proof, `part { id: "memory" }`, reads one thing: the marker the step writes when
it ends. Nothing looked at the memory itself, neither then nor later.

## Proposal

1. **`memory { provider?, upkeep? }`**, a read-only check: the memory's program is installed, it holds a brain, its
   embeddings model is set (of `provider`, when given), and each of its models that runs on this machine is there. With
   `upkeep: true`, the model of its upkeep too, for a brain indexed on this machine.
2. The part `memory` of `alta-os` and the part of `memory-upkeep` have it in their proofs, beside the marker: the marker
   says with what a part was applied, the check says what is there. A memory that goes missing later makes its part to
   do again.
3. **A download that fails is a failure.** A step of the engine tries it again after a short pause (`ALTA_RETRY_PAUSES`,
   5, 20 then 45 seconds), then ends with a `FAIL`, so the part is not applied and can be run again. A warning is kept
   for what the part does without: a desktop app, a power setting.

Whether the memory's server answers stays a service's proof (`service { id }`): it can stop and start again with
nothing to install. The engine waits for its first answer before it says that the part is done.

## Alternatives

- **Read more in `part`.** That check reads a marker for eight parts and runs no program; what each part leaves is not
  the same thing, and an author can already say it with the check of that thing.
- **Use `embeddings`.** It says that a model is there, and is the proof of a provider before any memory is installed.
