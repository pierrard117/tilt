// Étoiles visibles à l'œil nu : nom, constellation, distance arrondie en années-lumière, température (K)
const ETOILES = [
  ['Alpha du Centaure', 'le Centaure', 4.4, 5800, 'sud'], ['Sirius', 'le Grand Chien', 8.6, 9900], ['Epsilon de l’Éridan', 'l’Éridan', 10.5, 5100], ['Procyon', 'le Petit Chien', 11.5, 6500], ['Tau de la Baleine', 'la Baleine', 11.9, 5300],
  ['Altaïr', 'l’Aigle', 16.7, 7700], ['Achird', 'Cassiopée', 19.4, 5900], ['Véga', 'la Lyre', 25, 9600], ['Fomalhaut', 'le Poisson austral', 25.1, 8600], ['Chara', 'les Chiens de chasse', 27.5, 5900], ['Gamma du Lièvre', 'le Lièvre', 29.1, 6300], ['Pollux', 'les Gémeaux', 33.8, 4800], ['Denebola', 'le Lion', 35.9, 8500], ['Arcturus', 'le Bouvier', 36.7, 4300],
  ['Capella', 'le Cocher', 42.9, 5000], ['Rasalhague', 'Ophiuchus', 48.6, 7900], ['Castor', 'les Gémeaux', 51, 10000], ['Caph', 'Cassiopée', 54.7, 6900], ['Zosma', 'le Lion', 58.4, 8300], ['Aldébaran', 'le Taureau', 65.3, 3900], ['Alphecca', 'la Couronne boréale', 75, 9700], ['Régulus', 'le Lion', 79.3, 11700], ['Alioth', 'la Grande Ourse', 82.6, 9000], ['Algol', 'Persée', 90, 12500], ['Alpheratz', 'Andromède', 97, 13000], ['Alkaïd', 'la Grande Ourse', 104, 15500],
];
// Position du Soleil (formules courtes de l'Almanach astronomique), puis direction opposée : c'est là que se trouve Webb
const Direction = (() => { const r = Math.PI / 180;
  const soleil = (t, lat, lon) => { const n = t / 864e5 + 2440587.5 - 2451545, g = (357.528 + 0.9856003 * n) * r, l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, e = 23.439 * r, ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), de = Math.asin(Math.sin(e) * Math.sin(l)), h = (280.46062 + 360.98564737 * n + lon) * r - ra, p = lat * r;
    return { alt: Math.asin(Math.sin(p) * Math.sin(de) + Math.cos(p) * Math.cos(de) * Math.cos(h)) / r, az: (Math.atan2(-Math.sin(h), Math.tan(de) * Math.cos(p) - Math.sin(p) * Math.cos(h)) / r + 360) % 360 }; };
  const webb = (t, lat, lon) => { const s = soleil(t, lat, lon); return { alt: -s.alt, az: (s.az + 180) % 360 }; };
  const lever = (t, lat, lon) => { for (let m = 0; m < 1440; m++) if (webb(t + m * 6e4, lat, lon).alt > 0) return t + m * 6e4; return null; };
  const cap = a => ['le nord', 'le nord-est', 'l’est', 'le sud-est', 'le sud', 'le sud-ouest', 'l’ouest', 'le nord-ouest'][Math.round(a / 45) % 8];
  return { soleil, webb, lever, cap }; })();
if (typeof module !== 'undefined') module.exports = { ETOILES, Direction };
