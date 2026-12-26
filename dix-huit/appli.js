// L'appli autour du télescope. Rien n'est envoyé sur Internet : date et position restent dans le téléphone.
(() => {
const $ = i => document.getElementById(i), H = document.documentElement, { nf } = Temps, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, D = calme ? 0.01 : 1, PI = Math.PI, base = location.origin + location.pathname;
const memoire = { lire(k, d) { try { return JSON.parse(localStorage.getItem('dh-' + k)) ?? d; } catch { return d; } }, ecrire(k, v) { try { localStorage.setItem('dh-' + k, JSON.stringify(v)); } catch {} } };
const maj1 = x => x.replace(/^./, c => c.toUpperCase());
let W = null, mode = 'telescope', lieu = 'webb', film = null, vol = null, jeu = null, etoile = null, pos = { lat: 48.8566, lon: 2.3522, nom: 'Paris' };
const POSE = {
  repos: { yaw: 0.62, pitch: 0.2, r: 8.3, x: 0, y: 0.2, z: 2.2, haut: 0.19 }, aligner: { yaw: 0, pitch: 0, r: 4.1, x: 0, y: 0, z: 4.3, haut: 0.15 }, ou: { yaw: 2.6, pitch: 1.12, r: 15.5, x: -2, y: 1, z: -2, haut: 0.23 },
  galaxie: { yaw: 0.5, pitch: 0.72, r: 8.4, x: 0, y: 0, z: 0, haut: 0.13 }, etoile: { yaw: 0, pitch: 0, r: 4.7, x: 0, y: 0, z: 0, haut: 0.15 }, terre: { yaw: 0.35, pitch: 0.3, r: 5, x: 0, y: 0, z: 0, haut: 0.15 },
};
/* Chapitres du montage : début sur la bande, titre, texte. Dates du vrai dépliage, décembre 2021 à janvier 2022. */
const CHAPITRES = [
  [0, 'Le socle', 'Ordinateur, moteurs, antenne, panneau solaire : tout ce qui fait vivre le télescope est en bas, côté Soleil.'],
  [0.12, 'Le bouclier, plié', 'Cinq toiles fines, rangées debout. Déplié, il est grand comme un terrain de tennis.'],
  [0.25, 'L’ossature', 'Un cadre en carbone porte les miroirs. Ses deux côtés se replient pour entrer dans la fusée.'],
  [0.33, 'Les 18 miroirs', 'En béryllium, avec une couche d’or très fine. Ensemble, ils forment un miroir de 6,5 mètres.'],
  [0.55, '25 décembre 2021', 'Décollage de Kourou, en Guyane. Le panneau solaire s’ouvre une demi-heure plus tard.'],
  [0.63, '28 décembre', 'Les deux supports du bouclier se couchent, à l’avant et à l’arrière.'],
  [0.7, '29 décembre', 'La tour monte d’un peu plus d’un mètre pour éloigner les miroirs de la chaleur.'],
  [0.74, '31 décembre', 'Deux mâts tirent le bouclier sur les côtés.'],
  [0.83, '4 janvier 2022', 'Les cinq toiles sont tendues une par une. Le côté miroirs descend à environ -230 °C.'],
  [0.87, '5 janvier', 'Le petit miroir se place en face du grand, au bout de trois bras.'],
  [0.92, '8 janvier', 'Les deux côtés se rabattent. Les 18 miroirs sont enfin réunis.'],
  [0.995, 'Touche l’or', 'Chaque partie regarde quelque chose. Touche les miroirs, le bouclier ou le socle pour y aller.'],
];

/* ---- Son : tout est fabriqué par le téléphone ---- */
const Son = (() => { let c = null, sortie, nappe, actif = false; const bruit = () => { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s; };
  const lancer = () => { c = new (window.AudioContext || window.webkitAudioContext)(); sortie = c.createGain(); sortie.gain.value = 0.9; const eco = c.createDelay(1), re = c.createGain(), fi = c.createBiquadFilter(); eco.delayTime.value = 0.37; re.gain.value = 0.42; fi.type = 'lowpass'; fi.frequency.value = 2200; sortie.connect(c.destination); sortie.connect(eco); eco.connect(fi).connect(re).connect(eco); re.connect(c.destination);
    nappe = c.createGain(); nappe.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; [55, 82.41, 110.3, 164.6, 220.7].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; g.gain.value = 0.16 / (1 + i * 0.4); l.frequency.value = 0.05 + i * 0.023; lg.gain.value = 0.06; l.connect(lg).connect(g.gain); o.connect(g).connect(lp); o.start(); l.start(); }); lp.connect(nappe).connect(c.destination); };
  const pret = () => actif && c && c.state === 'running';
  return { basculer() { actif = !actif; try { if (!c) lancer(); c.resume(); nappe.gain.linearRampToValueAtTime(nappe.gain.value, c.currentTime); nappe.gain.linearRampToValueAtTime(actif ? 0.32 : 0, c.currentTime + 1.2); } catch { actif = false; } return actif; },
    note(n, v = 0.16) { if (!pret()) return; const f = 220 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + Math.floor(n / 5)), t = c.currentTime; [1, 2.01, 3.98].forEach((k, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v / (1 + i * 2.5), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5 / (1 + i)); o.connect(g).connect(sortie); o.start(t); o.stop(t + 1.6); }); },
    choc() { if (!pret()) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.16); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g).connect(sortie); o.start(t); o.stop(t + 0.3); },
    souffle(d) { if (!pret()) return; const t = c.currentTime, s = bruit(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(120, t); f.frequency.exponentialRampToValueAtTime(2600, t + d * 0.6); f.frequency.exponentialRampToValueAtTime(160, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(sortie); s.start(t); s.stop(t + d + 0.1); }, pause(p) { if (c) p ? c.suspend() : actif && c.resume(); } }; })();
$('son').onclick = () => { const a = Son.basculer(); $('son').setAttribute('aria-pressed', a); $('son').textContent = a ? 'Couper le son' : 'Activer le son'; };
document.addEventListener('visibilitychange', () => Son.pause(document.hidden));

/* ---- 3D ---- */
const secours = r => { H.classList.add('sans3d'); H.dataset.raison = r; $('charge').hidden = true; W?.arreter(); W = null; };
async function lire(url, suivi) { const r = await fetch(url); if (!r.ok) throw new Error(url); if (!r.body?.getReader) return r.arrayBuffer(); const l = r.body.getReader(), m = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; m.push(value); n += value.length; suivi(n); } const t = new Uint8Array(n); let o = 0; for (const x of m) { t.set(x, o); o += x.length; } return t.buffer; }
async function lancer() {
  try { W = Webb.creer($('scene'), { calme, surToucher: toucher, surEchec: secours, surPret: () => { H.classList.add('en3d'); $('charge').hidden = true; } }); } catch (e) { return secours('pas de 3D'); }
  try { await W.charger(await lire('modele/telescope.glb', n => { $('charge').textContent = `Chargement du télescope, ${Math.min(99, Math.round(n / 4000))} %`; })); } catch (e) { console.error(e); return secours('modèle'); }
  Object.assign(W.pose, POSE.repos); if (calme) bande(1); else if (mode === 'telescope') jouer(); else { bande(1); aller(mode, true); }
  requestAnimationFrame(function b(t) { if (!W) return; W.image(t / 1000); if (jeu) dessiner(t / 1000); requestAnimationFrame(b); });
}

/* ---- Textes : le titre arrive lettre par lettre, de l'or au blanc ---- */
const titre = (el, x) => { if (el.dec) { el.dec.revert(); el.dec = null; } if (el.textContent === x && el.id === 't-titre') return; el.textContent = x; if (calme || !window.SplitText) return; const s = el.dec = new SplitText(el, { type: 'words,chars', aria: 'auto' }); gsap.fromTo(s.chars, { yPercent: 40, opacity: 0, color: '#f2b544' }, { yPercent: 0, opacity: 1, color: '#f6f1e7', duration: 0.5, stagger: 0.016, ease: 'power3.out', onComplete: () => { s.revert(); if (el.dec === s) el.dec = null; } }); };

/* ---- Montage ---- */
let chap = -1, sonA = 0;
function bande(v) { if (W) W.V.m = v; $('montage').value = Math.round(v * 1000); $('montage').style.setProperty('--p', v * 100 + '%'); let i = CHAPITRES.length - 1; while (i && v < CHAPITRES[i][0]) i--; if (i !== chap) { chap = i; titre($('t-titre'), CHAPITRES[i][1]); $('t-texte').textContent = CHAPITRES[i][2]; $('montage').setAttribute('aria-valuetext', CHAPITRES[i][1]); }
  const m = Math.floor((v - 0.355) / 0.0095); if (v > 0.355 && m !== sonA && m < 18) { sonA = m; Son.note(m % 15, 0.07); } else if (i > 3 && i < 11 && sonA !== 100 + i) { sonA = 100 + i; Son.choc(); } }
// Où se place la caméra pendant le film : au plus près de ce qui arrive
const CAMERA = [[0, { yaw: 2.5, pitch: -0.12, r: 4.4, x: 0, y: -1.5, z: -1.2 }], [0.2, { yaw: 1.5, pitch: 0.1, r: 7.4, x: 0, y: 0, z: 3 }], [0.33, { yaw: 0.75, pitch: 0.12, r: 4.3, x: 0, y: 0.5, z: 3.6 }], [0.52, { yaw: 0.2, pitch: 0.02, r: 4.6, x: 0, y: 0.5, z: 3.6 }], [0.6, { yaw: 2.5, pitch: -0.25, r: 6.4, x: 0, y: -3, z: 0 }], [0.71, { yaw: 1.5, pitch: 0.16, r: 8, x: 0, y: 0, z: 2 }], [0.8, { yaw: 0.95, pitch: 0.62, r: 8.4, x: 0, y: 0, z: 0.6 }], [0.88, { yaw: 0.95, pitch: 0.12, r: 6.4, x: 0, y: 3, z: 3 }], [0.95, { yaw: 0.3, pitch: 0.06, r: 4.6, x: 0, y: 1, z: 3.9 }], [1, POSE.repos]];
function arreterFilm(fini) { if (!film) return; const f = film; film = null; f.kill(); H.classList.remove('film'); $('rejouer').textContent = 'Revoir'; if (fini) { bande(1); aller3D(POSE.repos, 1); } }
function jouer() {
  if (!W) return bande(1); arreterFilm(); gsap.killTweensOf(W.pose); const s = { v: 0 }, T = 24; W.main.yaw = W.main.pitch = 0; sonA = 0; bande(0); Object.assign(W.pose, CAMERA[0][1]); $('rejouer').textContent = 'Passer'; H.classList.add('film');
  film = gsap.timeline({ onComplete: () => { film = null; H.classList.remove('film'); $('rejouer').textContent = 'Revoir'; bande(1); } }); film.to(s, { v: 1, duration: T, ease: 'none', onUpdate: () => bande(s.v) }, 0);
  CAMERA.slice(1).forEach(([t, p], i) => { const d = CAMERA[i][0]; film.to(W.pose, { ...p, haut: 0.15, duration: (t - d) * T, ease: 'sine.inOut' }, d * T); });
}
$('rejouer').onclick = () => film ? arreterFilm(true) : jouer();
$('montage').oninput = e => { const v = e.target.value / 1000; if (film) { arreterFilm(); aller3D(POSE.repos, 0.8); } bande(v); };
const aller3D = (p, d = 1.6) => { if (W) gsap.to(W.pose, { ...p, duration: d * D, ease: 'power3.inOut', overwrite: true }); };

/* ---- Plongées : miroirs vers la galaxie, bouclier vers le Soleil, socle vers la Terre ---- */
const LIEUX = {
  galaxie: { de: { yaw: 0, pitch: 0, r: 0.35, x: -1.15, y: 0.1, z: 4.96 }, teinte: '#ffcf85', titre: 'Une galaxie', texte: 'Chaque point est une étoile. Celle-ci est inventée, sur le modèle des galaxies en spirale que Webb photographie. Fais-la tourner avec ton doigt.' },
  soleil: { de: { yaw: 0.5, pitch: -0.9, r: 0.5, x: 1.5, y: 3.4, z: -0.3 }, teinte: '#ffb45a', titre: 'Le Soleil', texte: 'Le bouclier est toujours tourné vers lui. Sa face chaude dépasse 80 °C, alors que les miroirs sont à -230 °C.' },
  terre: { de: { yaw: 2.6, pitch: -0.5, r: 0.4, x: 0, y: -0.3, z: -3 }, teinte: '#8fc4ff', titre: 'La Terre', texte: 'L’antenne est pointée vers nous. Les images traversent 1,5 million de kilomètres en 5 secondes.' },
};
const couleurK = k => k < 4200 ? '#ff8a3c' : k < 5200 ? '#ffab57' : k < 6100 ? '#ffc978' : k < 7300 ? '#ffe6bd' : k < 8800 ? '#e3e8ff' : k < 11000 ? '#bccfff' : '#9db8ff';
function plonger(nom, de, teinte, pendant, apres) {
  arreterFilm(); if (!W) { pendant?.(); return apres(); } if (vol) return; bande(1); W.main.yaw = W.main.pitch = 0; W.etat.retour = true; gsap.killTweensOf(W.pose); const e = W.etat, vers = nom === 'soleil' ? 'etoile' : nom, but = POSE[vers]; W.TR.teinte.value.set(teinte); W.uG.f.value = W.uG.ne.value = W.uE.f.value = 0; $('p-' + mode).hidden = true; Son.souffle(3.4);
  if (calme) { e.lieu = vers; Object.assign(W.pose, but); W.uG.f.value = W.uG.ne.value = W.uE.f.value = 1; pendant?.(); return apres(); }
  vol = gsap.timeline({ onComplete: () => { vol = null; } }).to(W.pose, { ...de, duration: 1.7, ease: 'power3.in' }, 0).to(e, { trait: 1, duration: 0.8, ease: 'power2.in' }, 1).to(e, { exp: 5, duration: 0.45, ease: 'power2.in' }, 1.3)
    .add(() => { e.lieu = vers; lieu = nom; Object.assign(W.pose, but, { r: but.r * (nom === 'galaxie' ? 0.12 : 5), yaw: but.yaw - 1.4, pitch: but.pitch * 0.3 }); pendant?.(); }, 1.75).to(e, { exp: 1, duration: 0.7, ease: 'power2.out' }, 1.76)
    .to(W.pose, { ...but, duration: 2.6, ease: 'power3.out' }, 1.76).to([W.uG.f, W.uE.f], { value: 1, duration: 0.9 }, 1.76).to(W.uG.ne, { value: 1, duration: 3, ease: 'power3.out' }, 1.76).to(e, { trait: 0, duration: 1.1, ease: 'power2.out' }, 1.8).add(apres, 2.6);
}
function visiter(nom) { if (vol || film && nom === null) return; const l = LIEUX[nom]; plonger(nom, l.de, l.teinte, () => { if (nom === 'soleil' && W) W.uE.c.value.set('#ffb35c'); lieu = nom; }, () => { lieu = nom; $('p-telescope').hidden = true; $('p-lieu').hidden = false; titre($('l-titre'), l.titre); $('l-texte').textContent = l.texte; $('l-titre').focus({ preventScroll: true }); }); }
function toucher(zone) { if (mode !== 'telescope' || lieu !== 'webb' || vol) return; if (film) return arreterFilm(true); if (zone) visiter({ miroir: 'galaxie', bouclier: 'soleil', antenne: 'terre' }[zone]); }
function rentrer(p = POSE.repos) { if (vol) { vol.kill(); vol = null; } lieu = 'webb'; if (!W) return; const e = W.etat; gsap.killTweensOf([W.pose, e, W.uG.f, W.uG.ne, W.uE.f]); W.main.yaw = W.main.pitch = 0; const ailleurs = e.lieu !== 'webb'; e.lieu = 'webb'; e.trait = 0; e.exp = 1; e.terreLoin = 0; e.rondes = 1; e.retour = true; e.fige = false; if (ailleurs && !calme) { Object.assign(W.pose, p, { r: p.r * 3.2, yaw: p.yaw - 0.9 }); gsap.fromTo(e, { exp: 4, trait: 0.7 }, { exp: 1, trait: 0, duration: 0.9, ease: 'power2.out' }); Son.souffle(1.4); } aller3D(p, 1.7); }
$('plonger').onclick = () => visiter('galaxie'); $('v-soleil').onclick = () => visiter('soleil'); $('v-terre').onclick = () => visiter('terre');
$('l-retour').onclick = () => { rentrer(); $('p-lieu').hidden = true; $('p-telescope').hidden = false; $('plonger').focus({ preventScroll: true }); };

/* ---- Onglets ---- */
function aller(m, force) {
  if (m === mode && lieu === 'webb' && !vol && !force) return; arreterFilm(); finJeu(); etoile = null; mode = m; bande(1); rentrer(POSE[{ aligner: 'aligner', ou: 'ou' }[m] || 'repos']);
  document.querySelectorAll('.panneau').forEach(p => { p.hidden = p.id !== 'p-' + m; }); document.querySelectorAll('#onglets button').forEach(b => b.dataset.mode === m ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); $('l-form').hidden = false; $('l-res').hidden = true;
  if (!calme) gsap.fromTo($('p-' + m).children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power2.out', clearProps: 'all' });
  if (m === 'aligner') preparer(); if (m === 'ou') { ou(); if (W) gsap.to(W.etat, { terreLoin: 1, duration: 1.4 * D }); }
}
document.querySelectorAll('#onglets button').forEach(b => b.onclick = () => aller(b.dataset.mode));
async function partager(texte, etat) { try { if (navigator.share) return await navigator.share({ text: texte, url: base }); await navigator.clipboard.writeText(texte + ' ' + base); etat.textContent = 'Texte copié.'; } catch (e) { if (e?.name !== 'AbortError') etat.textContent = texte + ' ' + base; } }

/* ---- Aligner : 18 miroirs, 18 images de la même étoile, à réunir en une seule ---- */
const champ = $('champ'), g = champ.getContext('2d'), sec = s => s.toFixed(1).replace('.', ',') + ' s'; let dx = 0, tenu = null;
// Image d'une étoile vue par Webb : six grandes branches et deux petites
const motif = (n, net) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.translate(n / 2, n / 2); x.globalCompositeOperation = 'lighter'; const h = x.createRadialGradient(0, 0, 0, 0, 0, n * 0.2); h.addColorStop(0, '#fff'); h.addColorStop(0.16, '#ffe9bfdd'); h.addColorStop(0.45, '#ffb8483a'); h.addColorStop(1, '#ffb84800'); x.fillStyle = h; x.fillRect(-n / 2, -n / 2, n, n);
  for (let i = 0; i < 8; i++) { const a = i < 6 ? PI / 2 + i * PI / 3 : (i - 6) * PI, l = n * (i < 6 ? 0.49 : 0.24) * net; x.save(); x.rotate(a); const d = x.createLinearGradient(0, 0, l, 0); d.addColorStop(0, '#fff'); d.addColorStop(0.3, '#ffdca0aa'); d.addColorStop(1, '#ff9c4a00'); x.fillStyle = d; x.beginPath(); x.moveTo(0, -n * 0.012); x.lineTo(l, 0); x.lineTo(0, n * 0.012); x.fill(); x.restore(); } return c; };
let petit = null, gros = null;
const repere = () => { const c = W ? W.projeter(0, 0, 4.3) : [innerWidth / (innerWidth < 900 ? 2 : 1.47), innerHeight * (innerWidth < 900 ? 0.35 : 0.5)], b = innerWidth < 900 ? Math.min(innerWidth * 0.43, innerHeight * 0.27) : Math.min(innerWidth * 0.28, innerHeight * 0.4); return { x: c[0], y: c[1], r: b }; };
function preparer() { const r = memoire.lire('record', null); finJeu(); if (W) { W.etat.fige = false; } $('j-n').textContent = 'Le vrai problème des ingénieurs'; $('j-temps').textContent = ''; titre($('j-titre'), 'Fais-en une seule étoile'); $('j-texte').textContent = 'Au début, chaque miroir voyait la même étoile à un endroit différent. Glisse les 18 images vers le centre.' + (r ? ` Ton record : ${sec(r)}.` : ''); $('j-go').textContent = 'Commencer'; $('j-go').hidden = false; $('j-aide').hidden = $('j-part').hidden = true; }
function commencer() {
  if (jeu) finJeu(); petit ||= motif(160, 0.8); gros ||= motif(900, 1); champ.hidden = false; const p = []; for (let i = 0; i < 18; i++) { let a, d, essais = 0; do { a = Math.random() * PI * 2; d = 0.34 + 0.66 * Math.sqrt(Math.random()); } while (++essais < 200 && p.some(q => Math.hypot(q.x - d * Math.cos(a), q.y - d * Math.sin(a)) < 0.27)); p.push({ x: d * Math.cos(a), y: d * Math.sin(a), i, ok: false, r: Math.random() * 0.5 - 0.25 }); }
  jeu = { p, n: 0, debut: performance.now(), peine: 0, fini: false, eclat: 0, vu: 0 }; if (W) { W.etat.fige = true; W.main.yaw = W.main.pitch = 0; gsap.to(W.etat, { exp: 0.2, rondes: 0.25, duration: 0.8 * D }); aller3D(POSE.aligner, 0.8); }
  $('j-n').textContent = '0 miroir sur 18'; titre($('j-titre'), 'Glisse vers le centre'); $('j-texte').textContent = ''; $('j-go').hidden = $('j-part').hidden = true; $('j-aide').hidden = false; pencher();
}
const pencher = () => { if (W && jeu) jeu.p.forEach(q => { const k = W.penche[q.i]; k[0] = q.ok ? 0 : q.y * 0.16; k[1] = q.ok ? 0 : q.x * 0.16; k[2] = q.ok ? 0.55 : q === tenu ? 0.9 : 0; }); };
function regler(q) { q.ok = true; q.x = q.y = 0; jeu.n++; jeu.eclat = 1; tenu = null; Son.note(jeu.n - 1); navigator.vibrate?.(12); $('j-n').textContent = `${jeu.n} miroir${jeu.n > 1 ? 's' : ''} sur 18`; pencher(); if (jeu.n < 18) return;
  jeu.fini = true; const s = jeu.score = (performance.now() - jeu.debut) / 1000 + jeu.peine, r = memoire.lire('record', null), mieux = r === null || s < r; if (mieux) memoire.ecrire('record', s); $('j-temps').textContent = sec(s); titre($('j-titre'), 'Une seule étoile'); $('j-texte').textContent = r === null ? 'Premier temps enregistré. En vrai, le réglage complet a duré environ trois mois.' : mieux ? `Record battu de ${sec(r - s)}.` : `Ton record reste ${sec(r)}.`; $('j-go').textContent = 'Recommencer'; $('j-go').hidden = $('j-part').hidden = false; $('j-aide').hidden = true; [0, 2, 4, 5, 7].forEach((n, i) => setTimeout(() => Son.note(n + 5, 0.13), 150 + i * 110)); if (W) gsap.to(W.etat, { exp: 1, rondes: 1, duration: 1.6 * D, delay: 0.5 * D }); }
function finJeu() { if (!jeu) return; jeu = null; tenu = null; champ.hidden = true; if (W) { W.penche.forEach(k => k.fill(0)); W.etat.fige = false; W.etat.exp = W.etat.rondes = 1; } }
function dessiner(t) {
  const l = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 2); if (champ.width !== Math.round(l * d) || champ.height !== Math.round(h * d)) { champ.width = Math.round(l * d); champ.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, l, h); const c = repere(); g.globalCompositeOperation = 'lighter'; jeu.eclat *= 0.93;
  if (!jeu.fini) { g.strokeStyle = 'rgba(242,181,68,.75)'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(c.x + 26 * Math.cos(k * PI / 3), c.y + 26 * Math.sin(k * PI / 3)); g.stroke(); }
  if (jeu.n) { const f = jeu.n / 18; jeu.vu += ((jeu.fini ? 1.9 : 0.24 + 0.62 * f) - jeu.vu) * 0.09; const n = c.r * (jeu.vu + jeu.eclat * 0.16) * (jeu.fini && !calme ? 1 + 0.02 * Math.sin(t * 2.4) : 1); g.globalAlpha = Math.min(1, 0.4 + f * 0.6); g.drawImage(gros, c.x - n / 2, c.y - n / 2, n, n); g.globalAlpha = 1; }
  for (const q of jeu.p) if (!q.ok) { const n = q === tenu ? 92 : 66, x = c.x + q.x * c.r, y = c.y + q.y * c.r; if (q === tenu) { g.strokeStyle = 'rgba(255,214,140,.5)'; g.beginPath(); g.moveTo(x, y); g.lineTo(c.x, c.y); g.stroke(); } g.save(); g.translate(x, y); g.rotate(q.r); g.drawImage(petit, -n / 2, -n / 2, n, n); g.restore(); }
}
champ.addEventListener('pointerdown', e => { if (!jeu || jeu.fini) return; const c = repere(); let m = 70; tenu = null; for (const q of jeu.p) if (!q.ok) { const d = Math.hypot(c.x + q.x * c.r - e.clientX, c.y + q.y * c.r - e.clientY); if (d < m) { m = d; tenu = q; } } if (!tenu) return; try { champ.setPointerCapture(e.pointerId); } catch {} dx = [e.clientX - tenu.x * c.r, e.clientY - tenu.y * c.r]; pencher(); });
champ.addEventListener('pointermove', e => { if (!tenu || !jeu) return; const c = repere(); tenu.x = Math.max(-1.1, Math.min(1.1, (e.clientX - dx[0]) / c.r)); tenu.y = Math.max(-1.1, Math.min(1.1, (e.clientY - dx[1]) / c.r)); if (Math.hypot(tenu.x, tenu.y) * c.r < 20) regler(tenu); else pencher(); });
const lacher = () => { tenu = null; pencher(); }; champ.addEventListener('pointerup', lacher); champ.addEventListener('pointercancel', lacher);
$('j-go').onclick = commencer; $('j-aide').onclick = () => { const q = jeu?.p.find(q => !q.ok); if (q) { jeu.peine += 3; regler(q); } }; $('j-part').onclick = () => partager(`J’ai aligné les 18 miroirs du télescope Webb en ${sec(jeu.score)}. Tu fais mieux ?`, $('j-texte'));
setInterval(() => { if (jeu && !jeu.fini) $('j-temps').textContent = sec((performance.now() - jeu.debut) / 1000 + jeu.peine); }, 100);

/* ---- Ton étoile ---- */
const auj = () => Temps.deLocal(new Date()); $('date').max = Temps.iso(auj()); const ne = memoire.lire('naissance', null); if (ne) $('date').value = ne;
$('l-form').onsubmit = e => { e.preventDefault(); if (vol) return; const t = Temps.lire($('date').value), a = t === null ? -1 : (auj() - t) / Temps.JOUR / 365.25; if (a < 0 || a > 107) return $('l-err').textContent = 'Choisis une date entre 1920 et aujourd’hui.'; $('l-err').textContent = ''; memoire.ecrire('naissance', $('date').value);
  const tri = [...ETOILES].sort((x, y) => Math.abs(x[2] - a) - Math.abs(y[2] - a)), s = tri[0], suiv = ETOILES.find(x => x[2] > Math.max(a, s[2]) + 0.8), an = Math.round(new Date(auj()).getUTCFullYear() + new Date(auj()).getUTCMonth() / 12 - s[2]); etoile = { s, an, a }; document.activeElement?.blur?.();
  plonger('etoile', LIEUX.galaxie.de, couleurK(s[3]), () => W && W.uE.c.value.set(couleurK(s[3])), () => { $('p-lumiere').hidden = false; $('l-form').hidden = true; $('l-res').hidden = false; $('e-etat').textContent = ''; $('e-dist').textContent = `À environ ${String(s[2]).replace('.', ',')} années-lumière`; titre($('e-nom'), s[0]); const pres = Math.abs(s[2] - a) <= 2.5;
    $('e-texte').textContent = `${pres ? `La lumière que tu vois ce soir est partie vers ${an}, autour de ta naissance.` : `C’est l’étoile visible la plus proche de ton âge : sa lumière est partie vers ${an}.`} ${s[4] ? 'On la voit surtout depuis l’hémisphère sud.' : `Cherche-la dans ${s[1]}, à l’œil nu.`}${suiv ? ` Vers tes ${Math.round(suiv[2])} ans, ce sera ${suiv[0]}.` : ''}`; $('e-nom').focus({ preventScroll: true }); }); };
$('e-part').onclick = () => partager(`Mon étoile est ${etoile.s[0]} : la lumière qu’on voit ce soir est partie à peu près quand je suis né·e. Et la tienne ?`, $('e-etat')); $('e-retour').onclick = () => { rentrer(); $('l-form').hidden = false; $('l-res').hidden = true; };

/* ---- Où est-il ? Toujours à l'opposé du Soleil, vu de la Terre ---- */
function ou() {
  const t = Date.now(), w = Direction.webb(t, pos.lat, pos.lon), h = Math.round(w.alt), d = Temps.duree(Temps.civil(2021, 11, 25), auj()), chez = pos.nom ? `depuis ${pos.nom}` : 'depuis chez toi', haut = h < 20 ? 'bas sur l’horizon' : h < 50 ? 'à mi-hauteur' : h < 75 ? 'haut dans le ciel' : 'presque au-dessus de ta tête'; let x;
  if (h > 0) { titre($('o-titre'), 'Regarde vers ' + Direction.cap(w.az)); x = `Vu ${chez}, il est à peu près par là, ${haut}. Il est trop loin pour le voir à l’œil nu.`; } else { const l = Direction.lever(t, pos.lat, pos.lon); titre($('o-titre'), 'Sous tes pieds'); x = `Vu ${chez}, il est de l’autre côté de la Terre.${l ? ` Il se lèvera vers ${new Date(l).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}, au coucher du Soleil.` : ''}`; }
  $('o-texte').textContent = x; $('o-vol').textContent = `En vol depuis ${[d.ans && `${d.ans} ans`, d.mois && `${d.mois} mois`, d.jours && `${d.jours} jour${d.jours > 1 ? 's' : ''}`].filter(Boolean).join(' et ')}, à environ 1,5 million de kilomètres.`;
  const a = Math.max(-12, w.alt) * PI / 180, est = w.az < 180, px = 160 + (est ? -1 : 1) * 130 * Math.cos(a), py = 76 - 64 * Math.sin(a); $('o-point').setAttribute('transform', `translate(${px} ${py})`);
}
$('o-geo').onclick = () => { const b = $('o-geo'); if (!navigator.geolocation) return b.textContent = 'Position indisponible'; b.textContent = 'Recherche…'; navigator.geolocation.getCurrentPosition(p => { pos = { lat: p.coords.latitude, lon: p.coords.longitude, nom: '' }; b.hidden = true; ou(); }, () => { b.textContent = 'Position refusée, je garde Paris'; }, { maximumAge: 6e5, timeout: 12000 }); };
setInterval(() => { if (mode === 'ou' && !document.hidden) { const a = $('o-titre').dec; if (!a) { const w = Direction.webb(Date.now(), pos.lat, pos.lon), v = w.alt > 0 ? 'Regarde vers ' + Direction.cap(w.az) : 'Sous tes pieds'; if ($('o-titre').textContent !== v) ou(); } } }, 60000);

bande(1); lancer(); if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
window.__dh = { get W() { return W; }, get jeu() { return jeu; }, get lieu() { return lieu; }, get vol() { return vol; }, get film() { return film; }, bande, arreterFilm, repere, POSE };
})();
