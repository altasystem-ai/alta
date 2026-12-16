## Flow: renew the Claude sign-in from Accounts

1. In Alta OS, open the Accounts page and find Claude. Note what it says about the sign-in (state, expiry).
2. Press the button that renews the sign-in (Renew, Renouveler, Sign in again) and follow the app's steps. If a
   browser opens on claude.ai for a sign-in, that is a gesture for the owner: notify ("Sign in to Claude in the browser
   for Alta OS"), wait up to 10 minutes, and continue when the app moves on.
3. Effect to see: back on Accounts, Claude says signed in / renewed with a new date or a working state, and no error.
   Then confirm it from the shell, read only: `claude auth status` (or what the app says the proof is).

"played" only when Accounts shows Claude renewed AND the read-only check agrees. An error page, a button that does
nothing, or a state that did not change is "failed".
