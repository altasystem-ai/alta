---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

An install that stops on something only a person can settle says what it is (`stopReason`), and no longer tries again by itself. Claude signed in with its account refused (a payment past due, a usage limit, an access closed) is named as such, with the page where it is settled, instead of asking for a terminal, and another account can be connected from there. An account already signed in to on the machine (Claude, ChatGPT) is no longer used silently: the setup shows it, checks that Claude answers, then asks to keep it or to connect another (`trySignin`, `POST /api/system/signins/try`).
