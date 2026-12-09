---
title: "Les types de vérification du jeu"
type: "reference"
outline: [2,2]
---


# Les types de vérification du jeu

Ce que seul le jeu peut prouver : les types de vérification qu'Alta World ajoute à ceux du protocole (RFC 0008), pour les étapes de ses quêtes. Le jeu les enregistre dans son propre code, et `alta lint` les connaît parce que `alta` embarque les commandes World ; un script importe `@altasystem/sdk/world`. Aucun n'est la preuve d'un chart : une preuve lit la machine. Les types du protocole sont dans les [types de vérification du protocole](https://docs.altasystem.ai/fr/reference/standards/checks).

<p class="alta-lang-note">Les descriptions sont en anglais, comme les messages de la CLI.</p>

## En un coup d'œil

| Type | Passe quand | Répondu par | Depuis |
|---|---|---|---|
| [`entity`](#entity) | that entity of the map is in one of these states. | le jeu, avec ce qu'il sait | 0.1 |
| [`world`](#world) | the map has between `min` and `max` entities of that kind (in those states). | le jeu, avec ce qu'il sait | 0.1 |
| [`mission`](#mission) | the agent sent by this mission step came back with an answer. | le jeu, avec ce qu'il sait | 0.2 |
| [`seen`](#seen) | the player watched or skipped that scene in the game (or the step's own action succeeded, for a key that is not a scene). | le jeu, avec ce qu'il sait | 0.2 |
| [`item`](#item) | that store item is installed. | le jeu quand il sait, sinon le serveur | 0.2 |

## `entity` {#entity}

Passe quand : that entity of the map is in one of these states.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | an entity of the system map | oui |
| `state` | the states that pass, e.g. `["running"]` | oui |

**Répondu par** le jeu, avec ce qu'il sait · **Depuis** alta.game/0.1

```json
"check": { "type": "entity", "id": "agent:daemon", "state": ["running"] }
```

## `world` {#world}

Passe quand : the map has between `min` and `max` entities of that kind (in those states).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `kind` | a kind of entity | oui |
| `state` | the states that count | non |
| `min` | at least this many (default 1) | non |
| `max` | at most this many | non |

**Répondu par** le jeu, avec ce qu'il sait · **Depuis** alta.game/0.1

```json
"check": { "type": "world", "kind": "automation", "state": ["running"], "min": 1 }
```

## `mission` {#mission}

Passe quand : the agent sent by this mission step came back with an answer.

**Répondu par** le jeu, avec ce qu'il sait · **Depuis** alta.game/0.2

```json
"check": { "type": "mission" }
```

## `seen` {#seen}

Passe quand : the player watched or skipped that scene in the game (or the step's own action succeeded, for a key that is not a scene).

| Champ | Ce que c'est | Requis |
|---|---|---|
| `key` | `trailer`, or a scene key such as `intro:core.wake` | oui |

**Répondu par** le jeu, avec ce qu'il sait · **Depuis** alta.game/0.2

```json
"check": { "type": "seen", "key": "trailer" }
```

## `item` {#item}

Passe quand : that store item is installed.

| Champ | Ce que c'est | Requis |
|---|---|---|
| `id` | a store item id | oui |

**Répondu par** le jeu quand il sait, sinon le serveur · **Depuis** alta.game/0.2

```json
"check": { "type": "item", "id": "evening-routine" }
```

## Les sortes d'étape du jeu {#step-kinds}

`kind` d'une étape de quête, à côté de celles du protocole (RFC 0009). Le jeu les enregistre dans son propre code, comme ses types de vérification ; le plan d'installation d'un chart n'en construit jamais.

| Sorte | Sens | Champ |
|---|---|---|
| `mission` | Sends one of the player's agents away with written instructions (`mission`); done when it comes back with an answer (the check `mission`). | `mission` |

## Agents d'une mission {#mission-agents}

`daemon` · `architect` · `operator` · `reviewer` · `guardian`

## Types de quête {#quest-types}

`type` d'une quête.

`campaign` · `daily` · `repeatable` · `instant` · `repair` · `system` · `personal`

## Voir aussi

- [Types de vérification](https://docs.altasystem.ai/fr/reference/standards/checks)
- [Exécuteurs](https://docs.altasystem.ai/fr/reference/standards/executors)
- [Errors](/fr/reference/errors#standard-checks)
