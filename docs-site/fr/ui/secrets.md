---
title: "Secrets"
type: concept
description: "Ce que le champ secret garantit, comment un secret arrive au serveur de la personne, et ce qu'il ne peut pas faire."
---

# Secrets

Une étape peut demander une clé, un jeton ou un code de connexion. Il se tape dans `<alta-secret-field>`, et seulement
là : aucun autre élément de la bibliothèque ne crée de champ mot de passe, et un test du dépôt le vérifie.

## Ce que le champ garantit

| Garantie | Comment |
|---|---|
| Un champ mot de passe, non mémorisé | l'élément crée lui-même le champ : `type="password"`, `autocomplete="off"`, pas de `name`, ignoré par le remplissage des gestionnaires de mots de passe ; jamais dans un `<form>` avec une action |
| La page ne peut pas le lire | une racine shadow fermée ; l'élément n'a pas de `value` ; ses événements ne disent que `{ filled, lengthOk }` |
| Il ne va qu'au serveur de la personne | le client prend le champ, pas une chaîne : `agree(planId, { secretsFrom: { key: field } })`. La valeur est lue et le champ vidé dans le même instant, puis mise dans le corps JSON de cette seule requête |
| Même origine, transport sûr | le client refuse de l'envoyer à une autre origine, ou en HTTP simple hors de `localhost` : erreur `secret-origin`, rien n'est envoyé |
| Jamais dans une URL, un journal, une sauvegarde | ni dans un en-tête, ni dans la demande de plan ; les états et les erreurs des flux n'ont aucune place qui puisse le contenir |
| Effacé | après l'envoi, à l'annulation, quand l'élément quitte la page, et après 10 minutes sans y toucher |

Sur le serveur, la valeur va au programme par son entrée standard, ou dans le coffre de secrets du programme, jamais
dans ses arguments. Elle n'est jamais écrite dans le journal du run, jamais renvoyée à la page.

## S'en servir

Les formulaires de la bibliothèque composent le champ : `<alta-values-form>` pour l'argument secret d'un exécuteur,
`<alta-signin>` pour la connexion `secret` et le code d'une connexion par lien. Leur accord envoie le champ. Sur ton
propre balisage :

```html
<alta-secret-field label="Le jeton de ton bot"></alta-secret-field>
```

```js
const field = document.querySelector("alta-secret-field");
await client.agree(plan.planId, { executor: plan.executor, secretsFrom: { telegram_token: field } });
```

## Ce qu'il ne peut pas faire

- Il ne protège pas d'un script hostile qui tournerait dans la même page. La page est celle de la personne, servie par
  son serveur sous une politique de contenu `script-src 'self'`.
- Un `fetch` donné à `createAltaClient` (la jointure des tests) voit le corps. C'est pour ça que c'est un argument,
  jamais une globale.
- La connexion propre d'un outil (sa fenêtre Terminal, sa page dans le navigateur) reste proposée à côté du champ.
