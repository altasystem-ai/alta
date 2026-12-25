# doctor (agent chart)

An agent that advises on the traditional medicines: Chinese medicine, qigong, Ayurveda, acupuncture and acupressure,
and herbs. It answers questions, reads a constitution as each tradition does, suggests practices that fit the person
and the season, and says the known interactions and contraindications of a plant. It is not a physician: a sign that
may be serious goes to a physician or the emergency number first, and it never changes a prescribed treatment.

## What it installs

- The agent `doctor` (`agents/doctor/`: `SOUL.md`, `IDENTITY.md`, `AGENTS.md`), on the owner's mind and channel.
- Its six skills, copied into its workspace: `chinese-medicine`, `qigong`, `ayurveda`, `acupressure`, `herbs`,
  `herb-safety`. They are one [Agent Plugin](https://agent-plugins.org), `plugins/traditional-medicine/`, which another
  program that reads the format can install alone.
- When the value `morning-note` is on: the automation `doctor-morning`, one short practice each morning at `hour`.

The agent keeps a short health profile in its own workspace (`profile/PROFILE.md`: treatments, conditions, allergies,
constitution, practices tried). It is the owner's data (`instance`), never shipped with the chart.

## Tools

Files of its workspace, web search and fetch (to check an interaction, a study, a regulation, with the source), its
channel. No programs, no browser, no secrets.

## Growing its knowledge

Each skill ends with a `Reading notes` section: reading notes on the reference books of the domain go in
`plugins/traditional-medicine/skills/<slug>/notes/`, one file per book, and the agent reads and cites them. A new version
of the chart with more notes writes the agent again (a changed skill is a changed agent, RFC 0027).
