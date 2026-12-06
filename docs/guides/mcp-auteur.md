# Créer du contenu avec le MCP auteur

Le serveur `alta-author` donne à un agent (Claude Code, Codex…) tous les outils d'un auteur, enfermés dans un dossier racine. Rien ne sort de la racine, aucune commande ne s'exécute, aucun réseau.

## Lancer le serveur

```text
alta mcp --author --root <dossier>
```

Depuis le dépôt : `npm run alta -- mcp --author --root <dossier>`, ou `node tools/mcp/author/bin/alta-mcp-author.mjs --root <dossier>`. L'exemple de `.mcp.json` pour Claude Code est dans `tools/mcp/author/README.md`.

## Les outils

`genres`, `docs`, `schema`, `scaffold`, `list`, `read`, `write`, `check`, `pack` (à blanc).

## La boucle

1. `genres` : voir ce qu'on peut créer.
2. `docs` : lire le guide et l'exemple du genre.
3. `scaffold` : créer le squelette.
4. `read`, puis `write` : remplir les fichiers.
5. `check` jusqu'à `ok`. Chaque problème donne le fichier, le champ, la règle et la page du standard.
6. `pack` : empreinte de l'archive, sans rien écrire.

Une variante d'onboarding : `scaffold { genre: "onboarding", axis: "agent" }` donne `onboarding.agent.json`.

Vérifiez le dossier entier : un guide ne connaît que les quêtes et les scènes de son dossier et celles du jeu.

Fiche pour les agents : `skills/alta-author/SKILL.md`. Détails : `tools/mcp/author/README.md`.
