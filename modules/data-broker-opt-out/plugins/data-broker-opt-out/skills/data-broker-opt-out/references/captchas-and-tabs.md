# CAPTCHAs and tabs that need the user

The user's time is the scarcest thing here. Do everything around the human check, gather the checks so they can be done in one pass, and make it obvious which tabs are waiting.

## The routine

1. **Wait and look again.** Some checks pass by themselves after a few seconds. If a page says it's checking the browser, wait, then look once more.
2. **Fill in everything else first.** Complete and check every other field. A check can expire, so it should be the last thing left.
3. **Offer to try it, if the app allows that.** Claude may be able to show the user a request to try a CAPTCHA. If so, send it when the form is ready, and go by their answer. A yes covers that one check only. A general "solve them all" in the chat doesn't replace it, so tell the user why you're still asking.
4. **Otherwise, hand it over.** Label the tab, then move on to the next site while it waits.
5. **Never work around a check.** Don't switch browsers to avoid it, and don't use a disguise or a solving service.

Treat these the same way: "I'm not a robot" boxes, picture puzzles, typed codes, sliders, and press-and-hold buttons.

## Do them in one pass

Don't stop the user for each one. Get up to five forms ready in separate tabs, then ask for all of them at once. Keep working on sites with no check in the meantime.

Do High priority sites first, so the user's effort goes where it matters most.

## Label every tab that needs the user

Rename the tab as soon as it's ready, so the user can find it without reading the chat. Use this format:

> 👉 YOU: Site name (what to do)

Examples:

- 👉 YOU: Example People Finder (tick box, Submit)
- 👉 YOU: Example Data Co (type code, Submit)
- 👉 YOU: Example Lookup (choose record)

Keep the marker at the front and the text short, because browsers cut off long tab names.

**How:** if your browser tools can run a script in the page, set the page title:

```
document.title = "👉 YOU: Example People Finder (tick box, Submit)"
```

Then list the open tabs to confirm that the name changed. Some pages change it back, so check once more before you hand over, and set it again if needed.

If you can't rename tabs, tell the user each tab's current title and its position.

**Use the label only for tabs that are ready for the user.** Don't put it on tabs you're still working in. Once the user has finished one, close the tab or remove the label.

**Close everything else.** Close finished, blocked and unused tabs right away, and keep no more than two working tabs open. Labels only help when there isn't a crowd of other tabs.

## Tell the user what to do

Send one short list, in the same order as the tabs:

> Three tabs start with 👉 YOU:
>
> 1. **Example People Finder:** tick "I'm not a robot", then select Submit.
> 2. **Example Data Co:** type the picture code, then select Submit.
> 3. **Example Lookup:** choose your record, then select Continue.
>
> Don't reload these tabs, or what I filled in may be lost. Tell me when you're done, or what any error says.

Give the exact button names. Include every step left, not only the CAPTCHA.

## When the user says they're done

1. Look at each tab yourself. Don't take "done" to mean the request went through.
2. If another check or page has appeared, finish what you can and hand it over again. Some sites have two.
3. If the page confirms the request, record it, look for a confirmation email, and close the tab.
4. If the form was cleared, fill it in again and tell the user.

## When the user is away

Don't wait. Record "CAPTCHA" as the blocker in the tracker, with the exact steps left, close the tab, and carry on with sites that have no check. When the user is back, open those sites again in batches of about five, fill them in, and label them.

## When a check keeps failing

If it fails twice for the user, stop asking them to repeat it. Send the "their form doesn't work" email from `removal-requests.md`, and record it.

If a site refuses to load instead of showing a check, that's a block, not a CAPTCHA. Try it once more later in the session, because some sites let you in the second time. If it's still blocked, ask the user to open it themselves.
