// Calculs du temps : jours, phases de la Lune, formats. Aucun réseau.
const Temps = (() => {
  const JOUR = 864e5, MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], SEMAINE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const nf = n => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
  const deux = n => String(n).padStart(2, '0');
  // Un « jour civil » est compté à midi UTC : pas d'erreur de changement d'heure
  const civil = (a, m, j) => { const d = new Date(Date.UTC(2000, m, j, 12)); d.setUTCFullYear(a, m, j); return d.getTime(); };
  const deLocal = d => civil(d.getFullYear(), d.getMonth(), d.getDate());
  const lire = s => { const r = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (!r) return null; const t = civil(+r[1], r[2] - 1, +r[3]), d = new Date(t); return d.getUTCMonth() === r[2] - 1 ? t : null; };
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const dateLongue = (t, semaine) => { const d = new Date(t), j = d.getUTCDate(); return `${semaine ? SEMAINE[d.getUTCDay()] + ' ' : ''}${j === 1 ? '1er' : j} ${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const jourAnnee = t => { const d = new Date(t); return Math.round((t - civil(d.getUTCFullYear(), 0, 1)) / JOUR) + 1; };
  const joursAnnee = a => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0 ? 366 : 365;
  const ecart = (a, b) => Math.round((b - a) / JOUR);
  // Années, mois et jours pleins entre deux dates
  const duree = (a, b) => {
    if (a > b) [a, b] = [b, a]; const x = new Date(a), y = new Date(b);
    let m = (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + y.getUTCMonth() - x.getUTCMonth(); const j0 = x.getUTCDate();
    const plus = n => { const an = x.getUTCFullYear() + Math.floor((x.getUTCMonth() + n) / 12), mo = (x.getUTCMonth() + n) % 12, fin = new Date(civil(an, mo + 1, 1) - JOUR).getUTCDate(); return civil(an, mo, Math.min(j0, fin)); };
    if (plus(m) > b) m--; return { ans: Math.floor(m / 12), mois: m % 12, jours: ecart(plus(m), b) };
  };
  // Lune (Meeus, Astronomical Algorithms, ch. 47-48, termes principaux) : élongation 0-360 et part éclairée
  const lune = t => {
    const T = (t / JOUR + 2440587.5 - 2451545) / 36525, r = Math.PI / 180, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, L = 134.9633964 + 477198.8675055 * T, s = x => Math.sin(x * r);
    const i = 180 - D - 6.289 * s(L) + 2.1 * s(M) - 1.274 * s(2 * D - L) - 0.658 * s(2 * D) - 0.214 * s(2 * L) - 0.11 * s(D);
    const e = ((180 - i) % 360 + 360) % 360, part = (1 + Math.cos(i * r)) / 2;
    const nom = e < 8 || e > 352 ? 'Nouvelle lune' : e < 82 ? 'Premier croissant' : e <= 98 ? 'Premier quartier' : e < 172 ? 'Lune gibbeuse croissante' : e <= 188 ? 'Pleine lune' : e < 262 ? 'Lune gibbeuse décroissante' : e <= 278 ? 'Dernier quartier' : 'Dernier croissant';
    return { angle: e, part, nom };
  };
  return { JOUR, MOIS, SEMAINE, nf, deux, civil, deLocal, lire, iso, dateLongue, jourAnnee, joursAnnee, ecart, duree, lune };
})();
if (typeof module !== 'undefined') module.exports = Temps;
