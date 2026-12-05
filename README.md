# Inspecteur Karim

Portfolio de Karim Ben Yaagoub, créateur de sites pour les commerces du 93.

Tout le site est un bassin d'ebru (marbrure sur eau). Le fond est l'eau, les projets sont des gouttes d'encre, le doigt ou la souris est le peigne.

- **Moteur** (`js/marbling.js`) : marbrure mathématique exacte (méthode Jaffer / Lu) sur des contours vectoriels, en Canvas 2D. Aucune simulation de fluide.
- **Ouverture** (`js/opening.js`) : une goutte de lapis s'ouvre en anneaux, puis de petites gouttes écrivent le nom.
- **Projets** (`js/projets.js`) : une palette de gouttes. Un appui long pose une feuille qui soulève le motif et devient la fiche.
- **Marbre ta marque** (`js/marbre.js`, `js/metiers.js`) : le visiteur peigne son papier avec les encres de son métier et le télécharge en PNG. Le geste tient dans le lien.
- **Le Chantier** (`js/chantier.js`, `js/modeles.js`) : son site se construit dans un téléphone, avec 8 modèles faits à la main.

HTML, CSS et JS vanilla, sans dépendance. Polices Gambetta et General Sans (Fontshare, ITF Free Font License), auto-hébergées.

## Mettre en ligne

Settings → Pages → Deploy from a branch → `main` / `(root)`.

## À régler

- `js/chantier.js` : mettre le numéro WhatsApp dans `WHATSAPP` (format `33612345678`).
- `js/projets.js` : lien et capture du Garage de l'Yser.
