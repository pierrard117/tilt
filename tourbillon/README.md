# Tourbillon

Une montre à tourbillon en 3D, qui donne la vraie heure et sert de machine à voyager dans le temps.

- **Maintenant** : l'heure, le jour de l'année et la phase de la Lune.
- **Voyage** : choisis un jour entre 1600 et 2999, ou celui de ta naissance.
- **Minuteur** : se règle en tournant autour du cadran.
- **Atelier** : la montre s'ouvre pièce par pièce, et un jeu consiste à la remonter.

L'appli s'installe sur le téléphone et fonctionne sans réseau. Aucune donnée ne quitte l'appareil.

## Comment c'est fait

Le mouvement est modélisé dans Blender par `source/mouvement.py`. Les engrenages ont de vrais rapports de dents (80/10 puis 75/10) : la cage fait exactement un tour par minute. `source/ombres.py` calcule les ombres de la platine, `source/rendu.py` les images fixes. L'affichage utilise Three.js et GSAP (`source/lib.js`, assemblé avec esbuild).

Crédits : police Mona Sans (licence OFL, dans `polices/`), carte de la Lune fournie avec les exemples de Three.js.
