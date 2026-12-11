# voice-tasks: a chart and the flow it ships

[English](#english) · [Français](#français)

## English

Voice notes become a recap of what could be launched. The chart installs the agent **Scribe** (a mind with tools, a
channel that can write first); the flow `flows/voice-tasks` does the work, one run per batch of notes:

| Step | By | What it does |
|---|---|---|
| `transcribe` | script | whisper.cpp on the machine, with the model of the chart `local-transcription`; nothing leaves the machine |
| `context` | agent | searches the memory and the board for what is known or in progress about each topic |
| `find` | agent | groups the notes by topic and says what could be launched (`groups.md`, `items.json`) |
| `tell` | agent | sends one recap on the channel and asks which ones to launch |

The owner answers Scribe on the channel, and Scribe launches what was accepted with the tools its chart allows (a card
on the board, a message to another agent).

### Starting a run

The chart lists its flow (`flows`); its part `flow` adds it to the machine, and the owner's agreement to the install
approves its script. A run starts by hand, or from a program that receives the notes:

```sh
alta-flow start voice-tasks notes=~/Voice/a.m4a,~/Voice/b.opus --title "Voice notes"
```

A program that watches a folder can start the same run with `POST /api/flows/voice-tasks/runs` (alta-flow-0.1 §12),
or emit `audio.received` for each note once it has gathered them, for a flow that starts on it (alta-event-0.1).
The script reads `FLOW_WHISPER_MODEL`, `FLOW_WHISPER_BIN`, `FLOW_FFMPEG_BIN` and `FLOW_WHISPER_LANGUAGE` (default
`auto`) when the engine has them.

## Français

Les vocaux deviennent un récap de ce qui pourrait être lancé. Le chart installe l'agent **Scribe** (un esprit avec des
outils, un canal qui peut écrire en premier) ; le flow `flows/voice-tasks` fait le travail, une run par lot de vocaux :

| Étape | Par | Ce qu'elle fait |
|---|---|---|
| `transcribe` | script | whisper.cpp sur la machine, avec le modèle du chart `local-transcription` ; rien ne sort de la machine |
| `context` | agent | cherche dans la mémoire et le board ce qui est connu ou en cours sur chaque sujet |
| `find` | agent | groupe les vocaux par sujet et dit ce qui pourrait être lancé (`groups.md`, `items.json`) |
| `tell` | agent | envoie un récap sur le canal et demande lesquels lancer |

Le propriétaire répond à Scribe sur le canal, et Scribe lance ce qui a été accepté avec les outils que son chart lui
permet (une carte sur le board, un message à un autre agent).

### Démarrer une run

Le chart liste son flow (`flows`) ; sa part `flow` l'ajoute à la machine, et l'accord du propriétaire à l'installation
approuve son script. Une run démarre à la main, ou depuis un programme qui reçoit les vocaux :

```sh
alta-flow start voice-tasks notes=~/Voice/a.m4a,~/Voice/b.opus --title "Vocaux"
```

Un programme qui surveille un dossier peut démarrer la même run avec `POST /api/flows/voice-tasks/runs`
(alta-flow-0.1 §12), ou émettre `audio.received` pour chaque vocal une fois qu'il les a rassemblés, pour un flow qui
démarre dessus (alta-event-0.1). Le script lit `FLOW_WHISPER_MODEL`, `FLOW_WHISPER_BIN`, `FLOW_FFMPEG_BIN` et
`FLOW_WHISPER_LANGUAGE` (par défaut `auto`) quand le moteur les a.
