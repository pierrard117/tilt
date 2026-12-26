# Dix-huit

Le télescope spatial James Webb en 3D, à regarder se construire puis à explorer.

- **Télescope** : le montage pièce par pièce, puis le dépliage aux dates réelles (décembre 2021 à janvier 2022). On touche les miroirs pour entrer dans une galaxie, le bouclier pour voir le Soleil, le socle pour voir la Terre.
- **Aligner** : 18 images de la même étoile à réunir en une seule, comme lors du vrai réglage.
- **Ton étoile** : l'étoile dont la lumière est partie vers ta naissance.
- **Où est-il ?** : la direction de Webb dans le ciel, à l'opposé du Soleil.

## Limites assumées

Le modèle suit les proportions publiées, mais il est simplifié : le bras du petit miroir s'allonge au lieu de se déplier, et l'ordre d'assemblage du début est libre. La galaxie est inventée. La direction de Webb est approchée : il tourne autour d'un point situé à l'opposé du Soleil et peut s'en écarter de plusieurs dizaines de degrés. Les distances des étoiles sont arrondies.

## Comment c'est fait

`source/telescope.py` modélise le télescope dans Blender. L'affichage utilise Three.js et GSAP (`source/lib.js`, assemblé avec esbuild). Police Instrument Sans (licence OFL, dans `polices/`). Carte de la Terre fournie avec les exemples de Three.js. Projet indépendant, sans lien avec la NASA, l'ESA ou la CSA.
