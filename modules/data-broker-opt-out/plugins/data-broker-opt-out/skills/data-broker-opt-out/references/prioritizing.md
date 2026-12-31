# Setting priorities

Sites that provably have the user's information come first. After that, work through the chosen category, with the biggest and most visible sites ahead of the rest.

| Priority | Which sites | Where they come from |
| --- | --- | --- |
| **High** | The user's information is visible there. This includes any opt-out that covers a site where it is | Pass A: the open web and the major people-search sites, whatever the category |
| **Medium** | The biggest and most visible sites, where removal matters most | Pass B: the chosen category |
| **Low** | Everything else in the category | Pass B: the chosen category |
| **None** | No record found, or not applicable | Either |

**High needs proof.** You saw the listing, or the user confirmed it. A well-known site isn't High because it's well known, and a possible match isn't High until the user confirms it.

Work in the order High, Medium, Low. Don't start a level until everything in the one before it is submitted or waiting on the user.

## Order within High

1. Shows a home address or phone number to anyone, free
2. Appears near the top of a web search for the user's name
3. One opt-out covers several sites
4. Everything else

## What makes a site Medium

Any one of these is enough:

- It's a major broker (see below).
- Anyone can look up a person there, free or in a preview.
- Its opt-out covers three or more sites.
- It's a major site that couldn't be checked in pass A.

Within Medium, put major brokers with public listings first, then other major brokers, then sites with public listings, then the rest.

Some categories have few public listings. There, major brokers lead Medium.

## Order within Low

Sites that take a quick form first, then email, then anything that needs mail or phone.

## Which sites are major

The list project picks out major brokers in a table called "Start here" on its main page. Load it fresh, with today's date at the end:

```
https://raw.githubusercontent.com/cvs0/data-brokers-list/main/README.md?fresh=YYYY-MM-DD
```

If you use a page reader, ask for the name of every broker in that table. The names are enough, because the category files have the links. If the table is missing, use the sites named in `finding-listings.md`, and tell the user.

## Group and set aside

- **Shared opt-outs:** rows with the same link, or notes that name a shared form, need one request. Mark the others as covered.
- **Probably not relevant:** sites the list calls offline, obituary pages, directories for other countries, professional-license lookups, and single-state sites for states the user hasn't mentioned. Show these as groups with counts, and let the user bring any back.

## Show the order

Show High and Medium in full, with a short reason for each, and give a count for Low. Let the user move anything up.

Change a site to High as soon as a search shows the user there. Drop it to None if it turns out to have no record.
