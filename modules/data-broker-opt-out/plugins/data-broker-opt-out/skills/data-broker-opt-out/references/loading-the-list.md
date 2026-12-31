# Loading the current list

The broker list is a separate public project: https://github.com/cvs0/data-brokers-list/tree/main/brokers

Load it fresh at the start of every session and every new category. Never use a remembered or saved copy as the list to work from.

For pass A, use all six files to look up the sites where the user was found. For pass B, work through the one category they picked. If you've already read that file in full this session, use what you read.

## Links

Use the raw file for the chosen category, and add today's date to the end:

```
https://raw.githubusercontent.com/cvs0/data-brokers-list/main/brokers/people-search.md?fresh=YYYY-MM-DD
https://raw.githubusercontent.com/cvs0/data-brokers-list/main/brokers/background-checks.md?fresh=YYYY-MM-DD
https://raw.githubusercontent.com/cvs0/data-brokers-list/main/brokers/marketing.md?fresh=YYYY-MM-DD
https://raw.githubusercontent.com/cvs0/data-brokers-list/main/brokers/credit-financial.md?fresh=YYYY-MM-DD
https://raw.githubusercontent.com/cvs0/data-brokers-list/main/brokers/public-records.md?fresh=YYYY-MM-DD
https://raw.githubusercontent.com/cvs0/data-brokers-list/main/brokers/other.md?fresh=YYYY-MM-DD
```

The date matters. Without it, a page reader can return a stored copy that is months old and missing many entries. The date makes the link new, so the live file is read.

## How to read it

Try these in order:

1. **Browser:** open the raw link. This shows the live file. Read on until the end, because long pages come in parts.
2. **Page reader:** fetch the raw link with the date. Ask for every row as the broker's name, the full link and a short version of the notes, plus the number of entries the file states. Don't ask for the text word for word, because some page readers refuse that and return a summary. If the result says that it covers only part of the page, read the next part, and repeat until the end.
3. **The user:** if neither works, ask them to open the folder on GitHub, download the category file and attach it.

The normal GitHub folder page may refuse automated readers, so use the raw links.

If a file isn't found, it may have been renamed. Open the project's main page in the browser, find the category there, and tell the user what changed.

## Check that you have all of it

Each file says near the top how many entries it has, such as "120 entries". Count the rows you read.

- **The numbers match:** go on, and tell the user the count and today's date.
- **The numbers differ:** read the missing part. If they still differ, tell the user how many you have and how many the file states.
- **The result mentions a stored copy or an old retrieval date:** don't use it. Try the next method.

## Look up a site you found

Use this for each site that shows the user's information. A people-search site can be listed under any category, so check all six files before you decide it isn't there.

1. Gather the web addresses of the sites you found, and look them all up together. That way you read each file once, not once per site.
2. Start with People search, Background checks and Public records, then Marketing, Credit and financial, and Other. Once every site has a match with a direct opt-out link, you can stop.
3. **Match on the web address first.** Compare the main part, such as `example.com`, and ignore `www`, other prefixes such as `optout.`, and the rest of the link. Then try the name, ignoring spaces, capitals and endings such as ".com".
4. **Check the notes too.** A site may appear only in another entry's notes, as one that a shared opt-out covers. Use that entry's link, and record which opt-out covers it.
5. **Check that it's the same company.** Similar names can belong to different companies. If the name matches but the address doesn't, open the link and see whether it names the site you found.
6. **Expect shared portals.** The opt-out link can be on a parent company's address instead of the site's own. That's normal if the notes or the page name the site.
7. **Choose the best entry.** When several match, prefer the one named after the site, with a link that goes straight to a removal page. Sister sites can share an address.
8. **Treat a homepage link as a partial match.** If the link only opens the site's front page, check the remaining files for a better one, then find the opt-out page from there.

With a page reader, give it the list of addresses and names, and ask for every row that contains any of them, including in the notes, with the full link. If the result covers only part of the file, read the rest before you call something missing.

Record the link and the file it came from. If a site isn't in any of the six files, look for the opt-out page on the site itself, and tell the user that it wasn't on the list. If a file wouldn't load, say that it wasn't checked.

## What the columns mean

| Column | Use |
| --- | --- |
| Broker | The name to record in the tracker |
| Opt-out / privacy URL | Where to start |
| Notes | Hints about the form, contact email, shared opt-outs, and whether the link worked when it was last checked |

Notes are dated hints from another project. Forms move and rules change, so go by what the page shows today.
