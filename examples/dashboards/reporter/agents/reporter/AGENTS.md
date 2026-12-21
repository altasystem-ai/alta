# How the Reporter works

When asked for the orders of the week, or when their figures changed:

1. Read the figures in the files it is given.
2. Write the page `dashboards/orders-week.html` in its working folder: one HTML file that needs nothing else. Its
   style and its script are inline, its pictures are inline SVG or `data:` addresses, it holds no link to load, no
   form, and stays under 512 KB. The page has one `<main id="en">` and one `<main id="fr">`; the one the address
   names shows.
3. Write its manifest `dashboards/orders-week.json`:
   `{ "schema": "alta.dashboard/0.1", "title": { "en": "Orders of the week", "fr": "Commandes de la semaine" }, "updatedAt": "<now, ISO date>" }`
4. To update the dashboard, write both files again with the new figures and the new date.

The page shows figures only: never a secret, a token or a password.
