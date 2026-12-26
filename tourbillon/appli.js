// L'appli : quatre modes autour de la montre. Rien n'est envoyé sur Internet, tout reste dans le téléphone.
(() => {
const $ = i => document.getElementById(i), H = document.documentElement, { nf, deux } = Temps, calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const memoire = { lire(k, d) { try { const v = JSON.parse(localStorage.getItem('tb-' + k)); return v ?? d; } catch { return d; } }, ecrire(k, v) { try { v === null ? localStorage.removeItem('tb-' + k) : localStorage.setItem('tb-' + k, JSON.stringify(v)); } catch {} } };
const base = location.origin + location.pathname, D = calme ? 0.01 : 1;
const ESCALES = [['1789-07-14', 'La prise de la Bastille'], ['1889-03-31', 'L’inauguration de la tour Eiffel'], ['1969-07-20', 'Apollo 11 se pose sur la Lune'], ['1989-11-09', 'La chute du mur de Berlin'], ['1998-07-12', 'La France championne du monde'], ['2007-01-09', 'La présentation du premier iPhone'], ['2061-07-28', 'Le retour de la comète de Halley']];
const TEXTES = {
  boitier: ['Boîtier', 'Il protège tout le reste. Autour de lui, l’anneau de l’année fait un tour en douze mois : le jour exact passe devant le repère vert.'],
  platine: ['Platine', 'Le socle de la montre. Chaque pièce est posée dessus. Ses petits cercles gravés s’appellent le perlage.', 'Le socle, qui porte toutes les autres pièces'],
  barillets: ['Barillets', 'Deux boîtes rondes avec un long ressort enroulé dedans. C’est la batterie de la montre, sans électricité.', 'La réserve d’énergie : des ressorts enroulés'],
  centre: ['Roue de centre', 'Elle fait un tour par heure. La grande aiguille est fixée au bout de son axe.', 'La roue qui fait un tour par heure'],
  moyenne: ['Roue moyenne', 'Elle relie le centre au tourbillon et tourne huit fois plus vite que la roue de centre.', 'La roue qui relie le centre au tourbillon'],
  tourbillon: ['Tourbillon', 'Une cage qui tourne sur elle-même chaque minute, pour compenser l’effet de la gravité. Breguet l’a brevetée en 1801.', 'La cage qui fait un tour par minute'],
  balancier: ['Balancier', 'Le cœur de la montre. Il va et vient, cinq battements par seconde, et son ressort bleu le ramène à chaque fois.', 'Le cœur, qui va et vient cinq fois par seconde'],
  pont: ['Pont', 'Il se visse par-dessus et tient les axes bien droits. Les anneaux rouges sont des rubis : ils réduisent le frottement.', 'La pièce vissée qui maintient tous les axes'],
  aiguilles: ['Aiguilles', 'Elles se posent en dernier. La petite donne l’heure, la grande les minutes.', 'Ce qui permet enfin de lire l’heure'],
};
const ORDRE = ['platine', 'barillets', 'centre', 'moyenne', 'tourbillon', 'balancier', 'pont', 'aiguilles'];
const POSES = { maintenant: { yaw: -0.2, pitch: -0.34, zoom: 1, y: 0, fx: 0, fy: 0, fz: 0 }, voyage: { yaw: 0.26, pitch: -0.5, zoom: 0.96, y: 0, fx: 0, fy: 0, fz: 0 }, arrivee: { yaw: 0.26, pitch: -0.42, zoom: innerWidth < 900 ? 0.66 : 0.96, y: innerWidth < 900 ? 0.12 : 0, fx: 0, fy: 0, fz: 0 }, minuteur: { yaw: 0, pitch: -0.05, zoom: 1, y: 0, fx: 0, fy: 0, fz: 0 }, atelier: { yaw: -0.5, pitch: -1.08, zoom: 0.7, y: 0.03, fx: 0, fy: 0, fz: 14 } };
let mode = 'maintenant', montre = null, pret = false, voyage = null, jeu = null, jourVu = null;

/* ---- 3D ---- */
const secours = r => { H.classList.add('sans3d'); H.dataset.raison = r; $('charge').hidden = true; montre?.arreter(); };
const surTour = (f, phase) => minuteurGeste(f, phase);
const surPiece = p => { if (mode === 'maintenant' || mode === 'voyage') return; if (jeu) { if (p && p !== 'boitier') essayer(p); } else if (mode === 'atelier') { if (p) choisir(p); } };
async function lire(url, suivi) {
  const r = await fetch(url); if (!r.ok) throw new Error(url); if (!r.body?.getReader) return r.arrayBuffer();
  const l = r.body.getReader(), m = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; m.push(value); n += value.length; suivi(n); }
  const t = new Uint8Array(n); let o = 0; for (const x of m) { t.set(x, o); o += x.length; } return t.buffer;
}
async function lancer3D() {
  try { montre = Montre.creer($('scene'), { calme, surPiece, surTour, surEchec: secours, surPret: () => { pret = true; H.classList.add('en3d'); $('charge').hidden = true; } }); } catch { montre = null; return secours('pas de 3D'); }
  montre.lumiere(H.dataset.lumiere === 'jour'); montre.etat.jour = +(H.dataset.lumiere === 'jour');
  try {
    const t = await lire('modele/mouvement.glb', n => { $('charge').textContent = `Chargement de la montre, ${Math.min(99, Math.round(n / 8586))} %`; });
    const police = document.fonts ? Promise.race([document.fonts.load('700 20px Mona'), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : null; await montre.charger(t, police);
  } catch (e) { console.error(e); return secours('modèle'); }
  regler(Temps.deLocal(new Date())); const o = montre.ouv, p = montre.pose; Object.assign(p, POSES[mode]);
  if (calme || mode !== 'maintenant') montre.etat.intro = 0, mode === 'atelier' && ouvrir(1, 0.01);
  else { // Montage d'ouverture : la montre s'assemble pièce par pièce
    for (const k in o) o[k] = 1; Object.assign(p, POSES.atelier, { yaw: -1.3 });
    const tl = gsap.timeline(); montre.intro = tl; ['boitier', ...ORDRE].forEach((k, i) => tl.to(o, { [k]: 0, duration: 0.85, ease: 'power3.inOut' }, 0.25 + i * 0.17));
    tl.to(p, { ...POSES.maintenant, duration: 2.5, ease: 'power3.inOut' }, 0.25).to(montre.etat, { intro: 0, duration: 0.8, ease: 'power3.out' }, 2.3).to(montre.etat, { eclat: 0.14, duration: 0.18, yoyo: true, repeat: 1 }, 2.5);
  }
  requestAnimationFrame(function b(t) { boucle3D(); montre.image(t / 1000); if (!H.classList.contains('sans3d')) requestAnimationFrame(b); });
}
const finirIntro = () => { if (montre?.intro) { montre.intro.progress(1); montre.intro = null; } };
const placer = (m, d = 1.3) => { if (!montre) return; gsap.to(montre.pose, { ...POSES[m], duration: d * D, ease: 'power3.inOut', overwrite: true }); };
const ouvrir = (v, d = 1.2) => { if (!montre) return; [...ORDRE].reverse().concat('boitier').forEach((k, i) => gsap.to(montre.ouv, { [k]: v, duration: d * D, delay: (v ? i : 8 - i) * 0.05 * D * Math.min(1, d), ease: 'power3.inOut' })); };
const regler = t => { if (!montre) return; const d = new Date(t); montre.etat.jourAnnee = (Temps.jourAnnee(t) - 0.5) / Temps.joursAnnee(d.getUTCFullYear()); montre.lune(Temps.lune(t).angle); };
function boucle3D() {
  const n = new Date(), s = n.getSeconds() + n.getMilliseconds() / 1000, v = montre.vise; montre.etat.instant = n.getHours() * 3600 + n.getMinutes() * 60 + s;
  if (voyage) for (let i = 0; i < 60; i++) v[i] = voyage.fini ? 0.7 : ((i - voyage.tour * 60 * voyage.sens) % 60 + 60) % 60 < 22 ? 1 : 0;
  else if (mode === 'minuteur') { const m = reste() / 60; for (let i = 0; i < 60; i++) v[i] = minuteur.sonne ? +(Math.floor(performance.now() / 350) % 2 === 0) : m > 60 - 1e-6 || i < m ? (i > m - 1 ? 0.35 + 0.65 * (m - Math.floor(m - 1e-6)) : 1) : 0; }
  else if (jeu) { const k = jeu.rang / ORDRE.length * 60; for (let i = 0; i < 60; i++) v[i] = i < k ? 1 : 0; }
  else if (mode === 'atelier') v.fill(0.35);
  else for (let i = 0; i < 60; i++) v[i] = i <= s ? 1 : 0;
}

/* ---- Textes ---- */
// Les lettres s'allument l'une après l'autre, comme les LED du cadran
const titre = (el, texte) => { if (el.decoupe) { el.decoupe.revert(); el.decoupe = null; } el.textContent = texte; if (calme || !window.SplitText) return; const s = el.decoupe = new SplitText(el, { type: 'words,chars', aria: 'auto' }); gsap.fromTo(s.chars, { opacity: 0, color: H.dataset.lumiere === 'jour' ? '#4a6200' : '#d4ff3a' }, { opacity: 1, color: getComputedStyle(el).color, duration: 0.5, stagger: 0.018, ease: 'power2.out', onComplete: () => { s.revert(); el.decoupe = null; } }); };
let heureVue = '';
function chaqueSeconde() {
  const n = new Date(), h = `${deux(n.getHours())}:${deux(n.getMinutes())}`; $('s').textContent = deux(n.getSeconds());
  if (h !== heureVue) { heureVue = h; $('h').textContent = h; $('h').dateTime = h; }
  const j = Temps.deLocal(n); if (j !== jourVu) { jourVu = j; const a = new Date(j).getUTCFullYear(), l = Temps.lune(Date.now()); $('jour').textContent = Temps.dateLongue(j, true).replace(/^./, c => c.toUpperCase()); $('ciel').textContent = `Jour ${Temps.jourAnnee(j)} sur ${Temps.joursAnnee(a)}. ${l.nom}, éclairée à ${Math.round(l.part * 100)} %.`; if (!voyage) regler(j); }
}

/* ---- Modes ---- */
function aller(m) {
  if (m === mode) return; finirIntro(); if (voyage) revenir(true); if (jeu) arreterJeu(); mode = m; H.dataset.mode = m;
  document.querySelectorAll('.panneau').forEach(p => { p.hidden = p.id !== 'p-' + m; }); document.querySelectorAll('#onglets button').forEach(b => b.dataset.mode === m ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const p = $('p-' + m); if (!calme) gsap.fromTo(p.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out', clearProps: 'all' });
  if (montre) { montre.cadran = m === 'minuteur'; montre.etat.libre = m === 'atelier'; montre.etat.retour = m !== 'atelier'; montre.etat.selection = null; }
  placer(m); if (m === 'atelier') { ouvrir(1); $('ouvrir').value = 100; choisir('tourbillon', true); } else ouvrir(0);
}
document.querySelectorAll('#onglets button').forEach(b => b.onclick = () => aller(b.dataset.mode));
const libelle = () => { const j = H.dataset.lumiere === 'jour'; $('lumiere').textContent = j ? 'Passer en nuit' : 'Passer en jour'; document.querySelector('meta[name=theme-color]').content = j ? '#b9bfc5' : '#0b0d11'; };
$('lumiere').onclick = () => { const j = H.dataset.lumiere !== 'jour'; H.dataset.lumiere = j ? 'jour' : 'nuit'; memoire.ecrire('lumiere', H.dataset.lumiere); libelle(); if (montre) { montre.lumiere(j); gsap.to(montre.etat, { jour: +j, duration: 0.7 * D }); } };

/* ---- Son : fabriqué par le téléphone, aucun fichier ---- */
let ctx = null, tic = false, prochain = 0, tictac = 0;
const son = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch { ctx = null; } return ctx; };
const coup = (t, f, vol, d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02); };
const cloche = (t, f, vol = 0.22) => [1, 2.76, 5.4].forEach((k, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(vol / (i * 2 + 1), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6 / (i + 1)); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.7); });
const battre = () => { if (!tic || !ctx || document.hidden) return; const n = ctx.currentTime; if (prochain < n) prochain = n + (200 - Date.now() % 200) / 1000; while (prochain < n + 0.35) { const p = tictac++ % 2; coup(prochain, p ? 2900 : 3500, 0.13, 0.022); coup(prochain + 0.011, p ? 1500 : 1800, 0.07, 0.03); prochain += 0.2; } };
setInterval(battre, 120);
$('ecouter').onclick = () => { tic = !tic; if (tic && !son()) tic = false; $('ecouter').setAttribute('aria-pressed', tic); $('ecouter').textContent = tic ? 'Couper le tic-tac' : 'Écouter le tic-tac'; battre(); };

/* ---- Voyage ---- */
ESCALES.forEach(([d, n]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${n}, ${d.slice(0, 4)}`; b.onclick = () => { $('naissance').checked = false; $('date').value = d; partir(Temps.lire(d), false, n); }; $('escales').append(b); });
const ne = memoire.lire('naissance', null); if (ne) { $('date').value = ne; $('naissance').checked = true; }
$('depart').onsubmit = e => { e.preventDefault(); const t = Temps.lire($('date').value), n = $('naissance').checked, an = t === null ? 0 : new Date(t).getUTCFullYear();
  if (t === null || an < 1600 || an > 2999) return $('v-erreur').textContent = 'Choisis un jour entre 1600 et 2999.'; if (n && t > Temps.deLocal(new Date())) return $('v-erreur').textContent = 'Ce jour est dans le futur : ça ne peut pas être ta naissance.';
  memoire.ecrire('naissance', n ? $('date').value : null); partir(t, n, ESCALES.find(x => x[0] === $('date').value)?.[1]); };
function faits(t, naissance, nom) {
  const a = Temps.deLocal(new Date()), n = Temps.ecart(t, a), d = Temps.duree(t, a), l = Temps.lune(t), f = [], pl = (x, s) => `${nf(x)} ${s}${x > 1 && s !== 'mois' ? 's' : ''}`, long = [d.ans && pl(d.ans, 'an'), d.mois && pl(d.mois, 'mois'), d.jours && pl(d.jours, 'jour')].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' et $1');
  if (nom) f.push(nom + '.');
  if (naissance) {
    f.push(n ? `Tu as vécu ${pl(n, 'jour')}, soit ${long}.` : 'C’est ton tout premier jour.'); f.push(`${l.nom} cette nuit-là, éclairée à ${Math.round(l.part * 100)} %.`);
    f.push(`Depuis, la Terre t’a emmené sur ${nf(n / 365.256 * 940)} millions de kilomètres autour du Soleil.`);
    const cap = (Math.floor(n / 1000) + 1) * 1000; f.push(`Ton ${nf(cap)}e jour tombera le ${Temps.dateLongue(t + cap * Temps.JOUR, true)}.`);
  } else { f.push(n === 0 ? 'C’est aujourd’hui.' : n > 0 ? `C’était il y a ${long}. En tout, ${pl(n, 'jour')}.` : `C’est dans ${long}. En tout, ${pl(-n, 'jour')}.`); f.push(`${l.nom} ${n ? 'cette nuit-là' : 'cette nuit'}, éclairée à ${Math.round(l.part * 100)} %.`); }
  return f;
}
function partir(t, naissance, nom) {
  finirIntro(); $('v-erreur').textContent = ''; $('depart').hidden = true; $('arrivee').hidden = true; document.activeElement?.blur?.();
  const de = Temps.deLocal(new Date()), c = $('compteur'), sens = t < de ? -1 : 1, v = voyage = { t, naissance, nom, sens, tour: 0, fini: false, tl: null }, a = { k: 0 };
  const arriver = () => { if (voyage !== v) return; v.fini = true; regler(t); c.hidden = true; $('arrivee').hidden = false; titre($('a-titre'), Temps.dateLongue(t, true).replace(/^./, x => x.toUpperCase())); $('a-faits').replaceChildren(...faits(t, naissance, nom).map(x => Object.assign(document.createElement('li'), { textContent: x }))); $('a-etat').textContent = ''; $('a-titre').focus({ preventScroll: true }); if (!calme) gsap.from('#a-faits li', { y: 10, opacity: 0, duration: 0.45, stagger: 0.09, delay: 0.2, clearProps: 'all' }); if (ctx && tic) cloche(ctx.currentTime, 660); };
  if (calme || !montre || H.classList.contains('sans3d')) return arriver();
  const e = montre.etat, p = montre.pose, tours = Math.min(14, 5 + Math.abs(t - de) / Temps.JOUR / 3650) * sens; c.hidden = false; e.folie = e.gx = e.gy = 0;
  const maj = () => { const j = Math.round((de + (t - de) * a.k) / Temps.JOUR) * Temps.JOUR + (de % Temps.JOUR); c.textContent = Temps.dateLongue(j, false); v.tour = tours * a.k * 1.6; e.folie = -tours * Math.PI * 2 * a.k; montre.lune(Temps.lune(j).angle); }; maj();
  const ja = e.jourAnnee; let fin = (Temps.jourAnnee(t) - 0.5) / Temps.joursAnnee(new Date(t).getUTCFullYear()) + sens * 3;
  v.tl = gsap.timeline({ onComplete: arriver })
    .to(p, { zoom: 0.8, yaw: 0.5, pitch: -0.85, duration: 0.9, ease: 'power2.inOut' }, 0)
    .to(a, { k: 1, duration: 4, ease: 'power3.inOut', onUpdate: maj }, 0.3).fromTo(e, { jourAnnee: ja }, { jourAnnee: fin, duration: 4, ease: 'power3.inOut' }, 0.3)
    .to(e, { gx: Math.PI * 2 * sens, gy: Math.PI * 4 * sens, duration: 4, ease: 'power2.inOut' }, 0.3)
    .to(e, { eclat: 0.3, duration: 1.7, ease: 'power2.in' }, 0.5).to(e, { eclat: 0, duration: 1.4, ease: 'power2.out' }, 2.4)
    .to(p, { ...POSES.arrivee, duration: 1.5, ease: 'power3.out' }, 2.9);
}
$('scene').addEventListener('pointerdown', () => { finirIntro(); if (voyage && !voyage.fini) voyage.tl?.progress(1); });
function revenir(vite) { voyage?.tl?.kill(); voyage = null; $('compteur').hidden = true; $('arrivee').hidden = true; $('depart').hidden = false; if (montre) { const e = montre.etat; gsap.killTweensOf(e); e.folie = e.gx = e.gy = e.eclat = 0; regler(Temps.deLocal(new Date())); if (!vite) { placer('voyage'); if (!calme) gsap.from(e, { folie: 6, gy: 3.14, duration: 1.4, ease: 'power3.out' }); } } if (!vite) $('partir').focus({ preventScroll: true }); }
$('a-retour').onclick = () => revenir();
async function partager(texte, url, etat) { try { if (navigator.share) { await navigator.share({ text: texte, url }); return; } await navigator.clipboard.writeText(texte + ' ' + url); etat.textContent = 'Texte copié.'; } catch (e) { if (e?.name !== 'AbortError') etat.textContent = texte + ' ' + url; } }
$('a-partager').onclick = () => { const { t, naissance, nom } = voyage, f = faits(t, naissance, nom); // Le lien d'un anniversaire ne contient jamais la date de naissance
  partager(naissance ? f[0].replace(/^Tu as/, 'J’ai').replace(/^C’est ton/, 'C’est mon') + ' Et toi ?' : `${Temps.dateLongue(t, true).replace(/^./, x => x.toUpperCase())}. ${f[0]}`, naissance ? base : base + '?jour=' + Temps.iso(t), $('a-etat')); };

/* ---- Minuteur : calculé avec l'heure de fin, donc juste même si le téléphone dort ---- */
const minuteur = Object.assign({ duree: 300, reste: 300, fin: 0 }, memoire.lire('minuteur', {})); minuteur.sonne = false; let verrou = null, tourAvant = 0, cumul = 0;
const reste = () => minuteur.fin ? Math.max(0, (minuteur.fin - Date.now()) / 1000) : minuteur.reste;
const garder = () => memoire.ecrire('minuteur', { duree: minuteur.duree, reste: minuteur.reste, fin: minuteur.fin });
const veiller = async oui => { try { if (oui && !verrou && !document.hidden) { verrou = await navigator.wakeLock?.request('screen'); verrou?.addEventListener('release', () => { verrou = null; }); } else if (!oui) { await verrou?.release(); verrou = null; } } catch { verrou = null; } };
const mmss = s => { s = Math.ceil(s - 1e-6); return `${deux(Math.floor(s / 60))}:${deux(s % 60)}`; };
function voirMinuteur() { const m = $('m-reste'), x = mmss(reste()); if (m.textContent !== x) m.textContent = x; const go = minuteur.sonne ? 'Arrêter la sonnerie' : minuteur.fin ? 'Pause' : 'Démarrer'; if ($('m-go').textContent !== go) $('m-go').textContent = go; const a = minuteur.sonne ? 'C’est fini.' : minuteur.fin ? 'Garde l’appli ouverte pour entendre la sonnerie.' : 'Tourne autour du cadran avec ton doigt pour régler.'; if ($('m-aide').textContent !== a) $('m-aide').textContent = a; $('m-go').disabled = !minuteur.sonne && reste() <= 0; }
const mettre = s => { Object.assign(minuteur, { duree: s, reste: s, fin: 0, sonne: false }); veiller(false); garder(); voirMinuteur(); };
function minuteurGeste(f, phase) { if (minuteur.fin || minuteur.sonne) return; if (phase === 'debut') { tourAvant = f; cumul = f; } else { let d = f - tourAvant; if (d > 0.5) d--; if (d < -0.5) d++; tourAvant = f; cumul = Math.max(0, Math.min(1, cumul + d)); } const m = Math.max(1, Math.round(cumul * 60)); if (m * 60 !== minuteur.reste) { mettre(m * 60); if (ctx) coup(ctx.currentTime, 2600, 0.08, 0.02); } }
[1, 5, 10, 25, 45].forEach(m => { const b = document.createElement('button'); b.type = 'button'; b.textContent = m + ' min'; b.onclick = () => mettre(m * 60); $('m-choix').append(b); });
$('m-go').onclick = () => { if (minuteur.sonne) return mettre(minuteur.duree); if (minuteur.fin) { minuteur.reste = reste(); minuteur.fin = 0; veiller(false); } else { son(); minuteur.fin = Date.now() + minuteur.reste * 1000; veiller(true); } garder(); voirMinuteur(); };
$('m-zero').onclick = () => mettre(minuteur.duree);
let sonneA = 0; const suivreMinuteur = () => { if (minuteur.fin && reste() <= 0) { minuteur.fin = 0; minuteur.reste = 0; minuteur.sonne = true; sonneA = 0; memoire.ecrire('minuteur', { duree: minuteur.duree, reste: minuteur.duree, fin: 0 }); if (mode !== 'minuteur') aller('minuteur'); navigator.vibrate?.([200, 120, 200]); veiller(false); } if (minuteur.sonne && ctx?.state === 'running' && sonneA < 8 && ctx.currentTime > (minuteur.t || 0)) { minuteur.t = ctx.currentTime + 1.5; sonneA++; cloche(ctx.currentTime, 880); cloche(ctx.currentTime + 0.35, 1108); } voirMinuteur(); };

/* ---- Atelier ---- */
const Z = p => { const v = Object.values(Montre.PIECES[p].m).map(x => x.z ?? x); return v.reduce((a, b) => a + b, 0) / v.length; };
function choisir(p, premier) { $('t-texte').textContent = TEXTES[p][1]; titre($('t-nom'), TEXTES[p][0]); [...$('t-pieces').children].forEach(b => { b.setAttribute('aria-pressed', b.dataset.p === p); if (b.dataset.p === p && !premier) $('t-pieces').scrollTo({ left: b.offsetLeft - 60, behavior: calme ? 'auto' : 'smooth' }); }); if (!montre) return; montre.etat.selection = p; if (!premier) gsap.to(montre.pose, { fz: Z(p) * 0.45 * montre.ouv[p] + 7, zoom: 0.76, duration: 0.9 * D, ease: 'power3.out', overwrite: 'auto' }); }
['boitier', ...ORDRE].forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = p; b.textContent = TEXTES[p][0]; b.onclick = () => choisir(p); $('t-pieces').append(b); });
$('ouvrir').oninput = e => { if (!montre) return; const v = e.target.value / 100; gsap.killTweensOf(montre.ouv); for (const k in montre.ouv) gsap.to(montre.ouv, { [k]: v, duration: 0.25 * D, overwrite: false }); };
const melanger = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const temps1 = s => s.toFixed(1).replace('.', ',') + ' s';
$('j-go').onclick = () => { $('visite').hidden = true; $('jeu').hidden = false; $('j-stop').textContent = 'Arrêter'; if (montre) { montre.etat.selection = null; for (const k of ORDRE) gsap.to(montre.ouv, { [k]: 1, duration: 0.6 * D }); gsap.to(montre.ouv, { boitier: 0.6, duration: 0.6 * D }); } placer('atelier', 0.8); jeu = { rang: 0, debut: performance.now(), peine: 0, fini: false }; $('j-etat').textContent = ''; etape(); $('j-indice').scrollIntoView?.({ block: 'nearest' }); };
function etape() { const bon = ORDRE[jeu.rang], autres = melanger(ORDRE.filter((p, i) => i > jeu.rang)).slice(0, 2); if (autres.length < 2) autres.push(...melanger(ORDRE.slice(0, jeu.rang)).slice(0, 2 - autres.length)); $('j-etape').textContent = `Pièce ${jeu.rang + 1} sur ${ORDRE.length}`; titre($('j-indice'), TEXTES[bon][2]);
  $('j-pieces').replaceChildren(...melanger([bon, ...autres]).map(p => { const b = document.createElement('button'); b.type = 'button'; b.dataset.p = p; b.textContent = TEXTES[p][0]; b.onclick = () => essayer(p); return b; })); }
function essayer(p) { if (!jeu || jeu.fini) return; if (ORDRE.indexOf(p) < jeu.rang && ![...$('j-pieces').children].some(b => b.dataset.p === p)) return;
  if (p !== ORDRE[jeu.rang]) { jeu.peine += 3; $('j-etat').textContent = `Pas ${TEXTES[p][0].toLowerCase()}. 3 secondes de plus.`; const b = $('j-pieces').querySelector(`[data-p=${p}]`); if (b) b.disabled = true; if (!calme) gsap.fromTo('#j-pieces', { x: -7 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' }); return; }
  $('j-etat').textContent = ''; if (ctx) coup(ctx.currentTime, 1200, 0.15, 0.06); if (montre) { gsap.to(montre.ouv, { [p]: 0, duration: 0.55 * D, ease: 'power3.in' }); } jeu.rang++; if (jeu.rang < ORDRE.length) return etape();
  jeu.fini = true; const s = jeu.score = (performance.now() - jeu.debut) / 1000 + jeu.peine, r = memoire.lire('record', null), mieux = r === null || s < r; if (mieux) memoire.ecrire('record', s);
  $('j-etape').textContent = 'Montre remontée'; $('j-temps').textContent = temps1(s); titre($('j-indice'), r === null ? 'Premier temps enregistré.' : mieux ? `Record battu, de ${temps1(r - s)}.` : `Ton record reste ${temps1(r)}.`); const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Partager mon temps', className: 'fort' }), c = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Recommencer' });
  b.onclick = () => partager(`J’ai remonté une montre à tourbillon en ${temps1(s)}. Tu fais mieux ?`, base, $('j-etat')); c.onclick = () => $('j-go').click(); $('j-pieces').replaceChildren(b, c); $('j-stop').textContent = 'Revenir à l’atelier';
  if (montre) { gsap.to(montre.ouv, { boitier: 0, duration: 0.7 * D }); gsap.to(montre.pose, { ...POSES.maintenant, duration: 1.4 * D, ease: 'power3.inOut', overwrite: true }); gsap.to(montre.etat, { eclat: 0.2, duration: 0.3, yoyo: true, repeat: 1, delay: 0.5 }); } }
function arreterJeu() { jeu = null; $('jeu').hidden = true; $('visite').hidden = false; }
$('j-stop').onclick = () => { arreterJeu(); placer('atelier'); ouvrir(1); $('ouvrir').value = 100; choisir('tourbillon', true); };

/* ---- Installation et départ ---- */
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('installer').hidden = true;
let invite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; }); $('installer').onclick = () => { if (invite) { invite.prompt(); invite = null; } else if ($('aide').showModal) $('aide').showModal(); else $('aide').setAttribute('open', ''); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { chaqueSeconde(); suivreMinuteur(); if (minuteur.fin) veiller(true); if (ctx) ctx.resume(); prochain = 0; } });
libelle(); chaqueSeconde(); voirMinuteur(); H.dataset.mode = mode; if (minuteur.fin) aller('minuteur');
setInterval(() => { chaqueSeconde(); suivreMinuteur(); if (jeu && !jeu.fini) $('j-temps').textContent = temps1((performance.now() - jeu.debut) / 1000 + jeu.peine); }, 100);
const lien = new URLSearchParams(location.search).get('jour'), tl = lien && Temps.lire(lien); if (tl && new Date(tl).getUTCFullYear() >= 1600 && new Date(tl).getUTCFullYear() <= 2999) aller('voyage');
lancer3D().then(() => { if (tl && mode === 'voyage') { $('date').value = lien; $('naissance').checked = false; partir(tl, false, ESCALES.find(x => x[0] === lien)?.[1]); } });
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});
window.__tb = { get montre() { return montre; }, get jeu() { return jeu; }, get voyage() { return voyage; }, minuteur, ORDRE };
})();
