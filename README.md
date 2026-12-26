# Tilt

Un cerveau en 3D à faire tourner, cinq zones à toucher, cinq défis. HTML, CSS et JavaScript, sans étape de build.

## Lancer sur un ordinateur

Dans ce dossier : `python3 -m http.server`, puis http://localhost:8000. (Ouvrir `index.html` d'un double-clic ne charge pas la 3D.)

## Mettre en ligne avec GitHub Pages

Settings, Pages, Source « Deploy from a branch », branche `main`, dossier `/ (root)`, Save.
Si l'adresse n'est pas `https://pierrard117.github.io/tilt/`, corrige `og:image` dans `index.html`.

## Modifier

- Textes des zones, angles, couleurs LED : en haut de `tilt.js`
- Règles des défis : `defis.js`
- Style : `style.css`
- Modèle 3D : `source/export_cerveau.py` (Blender), puis `npx @gltf-transform/cli quantize`
- Bibliothèques : `source/lib.js`, assemblé avec esbuild (three 0.188, gsap 3.15.1)

## Crédits et licences

- Cerveau : fsaverage5, FreeSurfer (`modele/LICENCE-FREESURFER.txt`), fichiers repris de nilearn. Maillage allégé et recoloré.
- Zones : atlas Desikan-Killiany (2006), via ENIGMA Toolbox (`modele/LICENCE-ENIGMA.txt`)
- Cervelet et tronc : modelés pour ce site, forme simplifiée
- three.js (MIT), GSAP (licence standard GSAP), polices Saira et Figtree (SIL OFL)
