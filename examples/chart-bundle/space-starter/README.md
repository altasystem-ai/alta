# Space starter (a bundle chart)

A bundle (`"kind": "bundle"`, RFC 0037) installs a whole service in one go. Its only content is `requires.charts`: 2 to
12 published charts, each installed as its own instance of the space after one consent. It copies nothing: each member
keeps its own release, role, values and needs, and follows its own updates.

- `space-lead` gives the role `lead`; `social-posts` requires it, so it comes after.
- `morning-brief` is optional: ticked by default, the owner may leave it out at the consent.
- The ready proofs are generated: one `chart { id, version }` check per member that is not optional.

`alta install space-starter --space atelier-nord` records the bundle and its members, then each member goes on with its
own install.

---

# Espace prêt à l'emploi (un chart bundle)

Un bundle (`"kind": "bundle"`, RFC 0037) installe un service entier en une fois. Son seul contenu est `requires.charts` :
2 à 12 charts publiés, chacun installé comme sa propre instance de l'espace après un seul accord. Il ne copie rien :
chaque membre garde sa release, son rôle, ses valeurs et ses besoins, et suit ses propres mises à jour.

- `space-lead` donne le rôle `lead` ; `social-posts` l'exige, il vient donc après.
- `morning-brief` est optionnel : coché par défaut, il peut être laissé de côté à l'accord.
- Les preuves « prêt » sont générées : un check `chart { id, version }` par membre non optionnel.

`alta install space-starter --space atelier-nord` enregistre le bundle et ses membres, puis chaque membre poursuit sa
propre installation.
