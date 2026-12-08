---
"@altasystem/sdk": patch
"@altasystem/cli": minor
---

Repairs at install: `repairPlan` and `repairLines` say, under the machine's policy, what a chart repairs by itself and reports (`safe` under `auto`) and what is always asked, with why. The consent step shows that block in English and French; `alta template` prints it, and `--json` gives `repairPolicy` and `repairs` (`class`, `alone`, `asked`).

The risk reason `risk.repair-grant` now says what runs without asking, then is reported, and what stays asked, in words (no longer "if you allow it").
