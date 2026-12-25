# Guides de création (passe 1 du banc d'essai DX0)

Ces guides disent comment écrire, à la main, ce que le jeu sait lire : quêtes, univers, variantes d'onboarding,
cinématiques, missions, charts du store. Chaque guide suit le même plan : **la tâche**, **les fichiers**, **la
validation**. Chaque bloc de code d'un guide est tiré d'un fichier de `examples/` (le test le vérifie) : en cas de
doute, ouvrez l'exemple complet.

| # | Guide | Standard | Exemple complet |
|---|---|---|---|
| 1 | [Créer un pack de quêtes](quetes.md) | `alta.game/0.2`, `alta.quests/0.2` | `examples/quest-pack/` |
| 2 | [Créer un univers](univers.md) | `alta.universe/0.1`, `alta.art/0.1` | `examples/universe/` |
| 3 | [Créer une variante d'onboarding pour un axe](onboarding-axe.md) | `alta.onboarding/0.2` | `examples/axes/` |
| 4 | [Créer une cinématique et une mission](cinematique-mission.md) | `alta.cinematics/0.1`, missions | `examples/cinematics/`, `examples/mission/` |
| 5 | [Créer une chart pour le store](article-store.md) | `alta.chart/0.2`, `alta.catalog/0.2` | `examples/chart-data/`, `examples/chart-agent/teaser-editor/` |
| 6 | [Publier depuis un dépôt git](publier-depuis-git.md) | `alta.chart/0.2` (`origin: community`) | `examples/chart-community/` |
| 7 | [Créer du contenu avec le MCP auteur](mcp-auteur.md) | tous les genres | `tools/mcp/author/e2e.mjs` |

**À venir (passe 2, après la fusion du lot A) :** « créer un module », « créer un agent », « piloter le moteur partie
par partie », avec les dossiers examples/module/ et examples/agent/ (manifestes TOML, sections `[platforms]`, `[world]`,
`[store]`, `[quests]` de PLAN-V3 §2.5). Ces guides attendent que le moteur soit dans le dépôt.

## Les mots

- **Neutre.** Le cœur du jeu ne dit jamais un mot d'univers : il dit `entity`, `module`, `automation`, `agent`. Chaque
  univers donne ses propres noms (`vocabulary.json`). Un fichier de quêtes ou une chart reste neutre ; seul un pack
  d'univers ou une variante d'onboarding propre à un univers peut employer ses mots.
- **Texte.** Tout texte montré au joueur est un objet `{ "en": "…", "fr": "…" }`. L'anglais sert de repli.
- **Identifiant.** Minuscules, chiffres et tirets (`quiet-hours`). Une quête a un `id` court et un `uid` unique
  préfixé par sa branche (`focus.quiet-hours`).

## Valider

Il n'y a pas encore de commande `alta lint` (lot K1). En attendant :

1. Posez vos fichiers sous `examples/<votre-dossier>/` en suivant les noms ci-dessous.
2. Lancez `npx vitest run tests/examples.test.ts` (ajoutez `-t <votre-dossier>` pour ne voir que vos fichiers : le nom
   de chaque test contient le chemin du fichier).
3. Chaque fichier est vérifié par le validateur que son nom appelle ; un échec affiche la liste des problèmes
   (`expected [ '…' ] to deeply equal []`) : chaque ligne nomme l'élément fautif.

| Nom de fichier | Validateur | Contre quoi |
|---|---|---|
| `*.game.json` | `checkGame` (`core/quests/standard.ts`) | seul |
| `*.fragment.json` | `checkFragment` | le jeu réel (`content/branches.json`) |
| `chart.json` | `alta lint <dossier>` (`checkChart`, `core/charts/chart.ts`) ; le test ne relit que ses quêtes et sa scène | le jeu réel, les exécuteurs connus |
| un dossier avec `art.json` | `checkPack` (`core/universe/pack.ts`), après assemblage | les quêtes du jeu réel, les mots neutres |
| `onboarding*.json` (hors pack) | `checkOnboarding` (`core/onboarding/onboarding.ts`) | le jeu réel plus toutes les quêtes des exemples |
| `cinematics.json` (hors pack) | `checkCinematics` (`core/cinematics/cinematics.ts`) | idem |
| `catalog.json` | `checkCatalog` | seul |
| `requests.json` | `checkMissionRequest` (`core/missions/missions.ts`) | seul |

En plus, le test refuse toute **clé inconnue** (une faute de frappe comme `wiat` au lieu de `wait`), avec la liste des clés permises : les validateurs
du cœur, eux, l'ignorent sans rien dire (lacune G08).

## Ce que les standards ne savent pas encore dire

`examples/_wanted/` garde la forme souhaitée des cas impossibles aujourd'hui ; `examples/_wanted/cases.json` dit,
pour chacun, ce que le validateur fait aujourd'hui. Un changement de contrat passe par une RFC (`rfcs/`).
