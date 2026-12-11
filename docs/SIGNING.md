# Signer et notariser l'app Mac

L'app Mac (`npm run dist`) se signe avec ce que ce Mac a. Rien de secret n'est dans le dépôt, dans une ligne de
commande, dans un journal ou dans un fichier versionné.

| Ce que le Mac a | Ce que `npm run dist` fabrique |
| --- | --- |
| rien | comme avant : signature **ad hoc**, pas de notarisation (Gatekeeper bloque une fois un DMG téléchargé) |
| une identité « Developer ID Application » dans le Trousseau | signature **Developer ID**, runtime renforcé, **pas** notarisée |
| l'identité + une clé API App Store Connect | Developer ID, runtime renforcé, app **et** DMG **notarisés et agrafés** : aucun avertissement à l'ouverture |

La première ligne de `npm run dist` dit lequel des trois (« Signing: … »). Une installation à moitié faite (clé sans
certificat, fichier `env` lisible par d'autres, deux certificats sans dire lequel…) arrête la construction avec la
raison, au lieu de deviner. `ALTA_SIGNING=off npm run dist` force la signature ad hoc.

## 1. Ce que Maxime (Account Holder) doit créer

Il faut deux choses du compte Apple Developer (developer.apple.com) : un **certificat Developer ID Application** et une
**clé API App Store Connect**.

### 1a. Le certificat Developer ID Application

Seul le **titulaire du compte (Account Holder)** peut créer un certificat Developer ID Application dans le portail
(page « Developer ID » de l'aide Apple : « Required role: Account Holder » ; 5 certificats au plus). Un Admin ne peut
créer que la version « gérée dans le cloud », qui ne s'exporte pas et ne signe que depuis Xcode : inutilisable par
electron-builder.

Par l'API App Store Connect : le type `DEVELOPER_ID_APPLICATION` existe, mais une clé d'équipe n'a jamais le rôle
Account Holder, et les forums Apple signalent qu'une clé Admin ne peut ni utiliser un Developer ID géré (2025, bogue
reconnu par Apple) ni créer de certificat (début 2026). Ce n'est donc **pas** une voie fiable : on ne s'en sert pas.

**Voie A, recommandée : la demande (CSR) est faite sur ce Mac, la clé privée n'en sort jamais.**

1. Sur ce Mac : Trousseau d'accès > menu Trousseau d'accès > Assistant de certification > « Demander un certificat à
   une autorité de certificat… ». Adresse e-mail : celle du compte ; nom commun : « Alta System Developer ID » ;
   « Enregistrée sur disque ». La clé privée (RSA 2048) est créée dans le trousseau « session » de ce Mac.
2. Envoyer le fichier `CertificateSigningRequest.certSigningRequest` à Maxime (il n'est pas secret).
3. Maxime : Certificates, Identifiers & Profiles > Certificates > « + » > **Developer ID Application** > profil
   « G2 Sub-CA » > charger le CSR > Download. Il renvoie le `developerID_application.cer` (pas secret non plus).
4. Sur ce Mac : double-clic sur le `.cer` (ou
   `security import developerID_application.cer -k ~/Library/Keychains/login.keychain-db`). Il rejoint sa clé privée.

**Voie B : Maxime fait tout sur son Mac et envoie un `.p12`.**

1. Maxime crée le CSR sur son Mac (comme en A.1), puis le certificat (A.3), double-clique le `.cer`, et dans le
   Trousseau exporte « Developer ID Application: … » avec sa clé privée en `.p12`, protégé par un mot de passe fort.
2. Il envoie le `.p12` par un canal sûr (1Password, AirDrop ; jamais par e-mail ou Slack) et le mot de passe par un
   autre canal.
3. Sur ce Mac, sans mettre le mot de passe dans la ligne de commande (macOS le demande dans sa fenêtre) :

   ```sh
   security import ~/Downloads/DeveloperID.p12 -k ~/Library/Keychains/login.keychain-db -T /usr/bin/codesign
   ```

   (`-T /usr/bin/codesign` : codesign peut utiliser la clé sans redemander ; un double-clic sur le `.p12` marche
   aussi.) Puis ranger le `.p12` dans 1Password et
   le retirer du disque. Il n'entre jamais dans le dépôt (`.gitignore` refuse `*.p12`, `*.p8`, `*.cer`…).

Dans les deux cas, l'autorité intermédiaire « Developer ID Certification Authority » (G2) doit être dans le Trousseau.
Xcode l'installe ; sinon elle est sur apple.com/certificateauthority. `npm run signing:check` doit alors afficher
`Developer ID Application: <nom> (<team id>)`.

### 1b. La clé API App Store Connect (pour la notarisation)

1. Une seule fois, Maxime demande l'accès à l'API : App Store Connect > Utilisateurs et accès > Intégrations > App
   Store Connect API.
2. **Clés d'équipe** (pas une clé individuelle : elles ne peuvent pas notariser) > « + » > nom « Alta notarisation »,
   accès **Developer** (suffit pour `notarytool` ; App Manager marche aussi).
3. Télécharger `AuthKey_<KEY ID>.p8` (**un seul téléchargement possible**) et noter le **Key ID** et l'**Issuer ID**
   affiché au-dessus de la liste. Le **Team ID** est dans Membership details du compte développeur.
4. Envoyer le `.p8` comme un `.p12` (canal sûr). Key ID, Issuer ID et Team ID ne sont pas secrets.

## 2. Sur ce Mac

```sh
mkdir -m 700 ~/.alta-signing
mv ~/Downloads/AuthKey_XXXXXXXXXX.p8 ~/.alta-signing/
chmod 600 ~/.alta-signing/AuthKey_XXXXXXXXXX.p8
install -m 600 /dev/null ~/.alta-signing/env
open -e ~/.alta-signing/env
```

Contenu de `~/.alta-signing/env` (écrit dans l'éditeur, pas avec `echo`, pour rester hors de l'historique du shell) :

```sh
APPLE_API_KEY=~/.alta-signing/AuthKey_XXXXXXXXXX.p8
APPLE_API_KEY_ID=XXXXXXXXXX
APPLE_API_ISSUER=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
APPLE_TEAM_ID=XXXXXXXXXX
```

Seuls ces noms sont lus (et `CSC_NAME`, pour choisir un certificat s'il y en a plusieurs). Le fichier est refusé s'il
est lisible par quelqu'un d'autre que toi. La clé `.p8` est refusée si elle n'est pas en 600, si elle est dans le
dépôt, ou si son nom ne correspond pas à `APPLE_API_KEY_ID`. Les mêmes variables dans l'environnement passent avant le
fichier (utile pour une CI plus tard).

### Trousseau de signature à part

L'identité peut vivre dans un trousseau à elle, `~/.alta-signing/signing-2.keychain-db`, dont le mot de passe
(aléatoire, jamais tapé par une personne) est dans `~/.alta-signing/keychain-2-pass` (600). `npm run dist` le
déverrouille avant de signer, et `security set-key-partition-list -S apple-tool:,apple:,codesign:` a été passé sur la
clé : codesign n'ouvre donc aucune fenêtre de mot de passe. Si le fichier ne déverrouille plus le trousseau, la
construction s'arrête au lieu de demander. Pour le recréer : nouveau trousseau (`security create-keychain`), import de
la clé et du certificat en `.p12` avec `-T /usr/bin/codesign`, `set-key-partition-list`, puis
`security list-keychains -d user -s ~/Library/Keychains/login.keychain-db <trousseau>`.

## 3. Construire

```sh
npm run signing:check   # ce qui est prêt, sans afficher de secret ni d'identifiant ; dit ce que fera dist
npm run dist            # construit, signe, notarise, agrafe, puis vérifie
npm run signing:verify  # refait seulement la vérification de dist-app/
```

Avec tout en place, `npm run dist` :

1. construit le jeu (`npm run build`), puis l'app avec `electron-builder.yml` plus, par-dessus : l'identité choisie
   par son empreinte, `hardenedRuntime: true`, `build/entitlements.mac.plist`, `notarize: true`, `dmg.sign: true` ;
2. electron-builder signe chaque binaire du paquet (Electron, ses frameworks et ses assistants), notarise l'app avec
   la clé API et y agrafe le ticket ;
3. le DMG est signé, envoyé à `xcrun notarytool submit --wait`, puis agrafé (`xcrun stapler staple`) ; si Apple
   refuse, son journal est affiché ;
4. `scripts/signing-verify.mjs` : `codesign --verify --deep --strict`, signature Developer ID et runtime renforcé,
   chaque fichier Mach-O du paquet signé, `spctl -a -vv -t exec` (« accepted, source=Notarized Developer ID »),
   `xcrun stapler validate` sur l'app et sur le DMG. Un échec fait échouer `npm run dist`.

La première fois, macOS demande « codesign veut utiliser la clé… » : taper le mot de passe de session et « Toujours
autoriser ». Construire depuis une session SSH échoue avec `errSecInternalComponent` (Trousseau verrouillé) : lancer
depuis le Terminal du Mac.

Les identifiants passent à electron-builder et à `notarytool` par l'environnement de ces seuls programmes ; le contenu
du `.p8` n'est lu que par `notarytool` (son chemin, le Key ID et l'Issuer ID sont dans ses arguments, comme le fait
`@electron/notarize` : ce sont des identifiants, pas des secrets). `DEBUG` est retiré de leur environnement.

## 4. Ce que le runtime renforcé autorise (`build/entitlements.mac.plist`)

- `cs.allow-jit`, `cs.allow-unsigned-executable-memory` : V8, pour les fenêtres et pour le serveur du jeu, qui est le
  même binaire Electron lancé comme Node (`ELECTRON_RUN_AS_NODE`, `desktop/shell/main.cjs`).
- `device.audio-input` : une carte de quête enregistre la voix (sinon le micro est refusé quoi que le joueur réponde).
- `automation.apple-events` : des scripts d'Alta OS lancés par le serveur envoient des Apple Events avec `osascript` ;
  macOS demande une fois (texte `NSAppleEventsUsageDescription` dans `electron-builder.yml`).
- Pas de `disable-library-validation` : l'app ne charge aucun code natif d'une autre équipe.

Ce qui est dans le paquet et ce qui ne l'est pas : `Contents/Resources/app` ne contient que du JavaScript, du Python,
des scripts shell et des données (aucun binaire Mach-O à part ceux d'Electron, vérifié par `signing:verify`). Ils sont
scellés par la signature de l'app. Le serveur n'écrit rien dans le paquet : Alta OS est copié dans
`~/alta_system/alta-os` au premier lancement et lancé de là. Python, bash, osascript, Homebrew et les outils installés
par le jeu sont des programmes séparés, signés par leurs auteurs.

## 5. Pas encore vérifié

Aucune vraie notarisation n'a été faite (pas d'identifiants sur ce Mac le 5 décembre 2026). Le chemin sans
identifiants est vérifié (`npm run dist` identique à avant), et la configuration Developer ID l'a été avec une
signature ad hoc à la place du certificat (runtime renforcé, entitlements de l'app et des assistants, texte Apple
Events). À faire au premier vrai passage : `npm run signing:check`, `npm run dist`, puis ouvrir le DMG téléchargé sur
la VM vierge (aucune fenêtre de Gatekeeper), et tester le micro et une quête qui lance `osascript` dans l'app signée.
