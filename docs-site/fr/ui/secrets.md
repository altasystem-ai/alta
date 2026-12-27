---
title: "Secrets"
type: concept
description: "Ce que le champ secret garantit, comment un secret arrive au serveur du propriétaire, et ce qu'il ne peut pas faire."
---

# Secrets

À la fin de cette page, ce que `<alta-secret-field>` garantit pour un secret tapé dans une page est clair, ainsi que
le chemin du secret jusqu'au serveur du propriétaire, et ce contre quoi le champ ne protège pas.

Une étape peut demander une clé, un jeton ou un code de connexion. Il se tape dans `<alta-secret-field>`, et seulement
là : aucun autre élément de la bibliothèque ne crée de champ mot de passe, et un test du dépôt le vérifie.

## Ce que le champ garantit

| Garantie | Comment |
|---|---|
| Un champ mot de passe, non mémorisé | L'élément crée lui-même le champ : `type="password"`, `autocomplete="off"`, pas de `name`, ignoré par le remplissage des gestionnaires de mots de passe ; jamais dans un `<form>` avec une action |
| La page ne peut pas le lire | Une racine shadow fermée ; l'élément n'a pas de `value` ; ses événements ne disent que `{ filled, lengthOk }` |
| Il ne va qu'au serveur du propriétaire | Le client prend le champ, pas une chaîne : `agree(planId, { secretsFrom: { key: field } })`. La valeur est lue et le champ vidé dans le même instant, puis mise dans le corps JSON de cette seule requête. `checkSecrets(target, { key: field })` demande au serveur, avant l'accord, si la valeur est bonne : elle part de la même façon, et le champ reste rempli pour `agree` |
| Même origine, transport sûr | Le client refuse de l'envoyer à une autre origine, ou en HTTP simple hors de `localhost` : erreur `secret-origin`, rien n'est envoyé |
| Jamais dans une URL, un journal, une sauvegarde | Ni dans un en-tête, ni dans la demande de plan ; les états et les erreurs des flux n'ont aucune place qui puisse le contenir |
| Effacé | Une fois l'accord donné, quand l'élément quitte la page ou qu'elle se ferme, et après 10 minutes sans y toucher |

Sur le serveur, la valeur va au programme par son entrée standard, ou dans le coffre de secrets du programme, jamais
dans ses arguments. Elle n'est jamais écrite dans le journal du run, jamais renvoyée à la page.

## S'en servir

Les formulaires de la bibliothèque composent le champ : `<alta-values-form>` pour l'argument secret d'un exécuteur,
`<alta-signin>` pour la connexion `secret` et le code d'une connexion par lien. Leur accord envoie le champ. Sur un
autre balisage :

```html
<alta-secret-field label="Jeton du bot"></alta-secret-field>
```

```js
const field = document.querySelector("alta-secret-field");
await client.agree(plan.planId, { executor: plan.executor, secretsFrom: { telegram_token: field } });
```

## Ce qu'il ne peut pas faire

- Il ne protège pas d'un script hostile qui tournerait dans la même page. La page est celle du propriétaire, servie
  par son serveur sous une politique de contenu `script-src 'self'`.
- Un `fetch` donné à `createAltaClient` (la jointure des tests) voit le corps. C'est pour ça que c'est un argument,
  jamais une globale.
- La connexion propre d'un outil (sa fenêtre Terminal, sa page dans le navigateur) reste proposée à côté du champ.

<NextSteps :items="[
  { title: 'alta-secret-field', text: 'Ses attributs, ses états, ses parties et ses événements.', link: '/fr/ui/components/secret-field', kind: 'reference' },
  { title: 'Connexions', text: 'Comment un chart demande un compte, et ce que la page ne voit jamais.', link: '/fr/charts/concepts/sign-ins', kind: 'concept' },
  { title: 'Signaler une faille', text: 'Quand un secret apparaît là où il ne devrait pas.', link: '/fr/contribute/security', kind: 'guide' },
]" />
