# CtrlClickSave Plus

Extension Firefox : **Ctrl + clic gauche sur une image** ouvre la boîte « Enregistrer sous », comme dans l'ancien navigateur Opera (Presto).

| Raccourci | Effet |
|---|---|
| **Ctrl + clic** sur une image | Ouvre « Enregistrer sous » (comme Opera) |
| **Alt + clic** sur une image | Enregistre directement dans `Téléchargements/Images/<site>/` |

Version améliorée de [CtrlClickSave](https://addons.mozilla.org/firefox/addon/ctrlclicksave/) de Quaraxkad (MPL 2.0).

## Améliorations par rapport à l'original

- **Image qui est aussi un lien** : seule la boîte d'enregistrement s'ouvre, le lien ne s'ouvre plus dans un nouvel onglet.
- **Meilleure qualité** : enregistre l'image réellement affichée (`currentSrc`) et, si le site propose plusieurs tailles (`srcset`), la plus grande.
- **Chargement différé** : si l'image n'est qu'une image provisoire, la vraie adresse est cherchée dans les attributs `data-src`, `data-srcset`, etc.
- **Images sous un calque transparent** (Instagram, Facebook…) : retrouvées sous le pointeur, seulement si l'élément cliqué ne contient pas de texte.
- **Images de fond CSS** et **images intégrées** (`data:`, `blob:`) prises en charge.
- **Cadres intégrés** (`iframe`) pris en charge.
- **Navigation privée** : le téléchargement n'apparaît pas dans l'historique.
- **Sécurité** : le script d'arrière-plan n'accepte que les adresses `http`, `https` et `ftp`.
- Un Ctrl + clic hors image garde son comportement normal.

## Mode direct (Alt + clic)

- Chaque site a son sous-dossier, d'après la page visitée et non le serveur d'images : une photo Instagram va dans `Images/instagram.com/`, même si elle vient de `cdninstagram.com`.
- **Pas de doublons** : si un fichier du même nom existe déjà, il est remplacé au lieu de créer `image(1).jpg`. Sur la plupart des sites, le nom identifie l'image, donc même nom = même image. Les images `data:`/`blob:` reçoivent un nom calculé sur leur contenu (`image-<empreinte>.png`), pour la même raison.
- Limite connue : deux images *différentes* portant le même nom générique sur un même site (`photo.jpg`) se remplaceraient l'une l'autre.
- Le dossier se change dans la constante `DOSSIER` en tête de `background.js`. Firefox interdit d'enregistrer hors du dossier de téléchargement.
- Si Alt + clic ne fait rien, vérifiez que votre gestionnaire de fenêtres n'utilise pas Alt + clic pour déplacer les fenêtres.

## Vie privée

- Une seule permission : `downloads`.
- Aucune donnée collectée ni transmise (`data_collection_permissions: none`).
- L'avertissement « Accéder à vos données pour tous les sites web » vient du script injecté dans les pages : il est nécessaire pour détecter le Ctrl + clic sur n'importe quelle image.

## Installation

### Pour tester
1. `about:debugging#/runtime/this-firefox`
2. « Charger un module complémentaire temporaire… »
3. Choisir `manifest.json` (ou le `.xpi`).

L'extension disparaît à la fermeture de Firefox.

### Installation durable
Firefox stable n'accepte que les extensions signées par Mozilla. Signature gratuite en distribution non listée :

```fish
npx web-ext sign --channel=unlisted --api-key=$AMO_JWT_ISSUER --api-secret=$AMO_JWT_SECRET
```

Les clés s'obtiennent sur <https://addons.mozilla.org/developers/addon/api/key/>.

## Construire le paquet

```fish
npx web-ext lint
npx web-ext build
```

Firefox 140 ou plus récent est requis.

## Licence

[Mozilla Public License 2.0](LICENSE), comme l'extension d'origine.
