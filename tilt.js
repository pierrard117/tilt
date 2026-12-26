{
const $ = id => document.getElementById(id);
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const large = () => innerWidth >= 900;

// yaw / pitch : angle du cerveau pour bien voir la zone. n : numéro de la zone dans le modèle.
const ZONES = [
  { id: 'vue', n: 1, nom: 'Vue', titre: 'Cortex visuel', yaw: 0.45, pitch: 0.1, texte: 'Tes yeux captent la lumière. L’image, elle, se construit ici, tout à l’arrière du crâne.', defi: 'Tester ma vue' },
  { id: 'ouie', n: 2, nom: 'Ouïe', titre: 'Cortex auditif', yaw: 1.5, pitch: 0.05, texte: 'Il est juste au-dessus de ton oreille. Il reconnaît une voix, un klaxon, une fausse note.', defi: 'Tester mon oreille' },
  { id: 'mouvement', n: 3, nom: 'Mouvement', titre: 'Cortex moteur', yaw: 1.65, pitch: 0.5, texte: 'Il envoie l’ordre à ton doigt de toucher l’écran.', defi: 'Tester mes réflexes' },
  { id: 'langage', n: 4, nom: 'Langage', titre: 'Aire de Broca', yaw: 2.05, pitch: 0.08, texte: 'Elle t’aide à construire tes phrases. Chez la plupart des gens, elle n’est que du côté gauche.', defi: 'Tester mes mots' },
  { id: 'decision', n: 5, nom: 'Décision', titre: 'Cortex préfrontal', yaw: 2.45, pitch: 0.3, texte: 'Il garde ton but en tête et retient tes réflexes quand ils se trompent.', defi: 'Tester mon sang-froid' },
];
const COULEURS = [['Rouge', '#ff2a14'], ['Bleu', '#5c86ff'], ['Vert', '#1be07a'], ['Rose', '#ff4fa0'], ['Blanc', '#f4f4f4']];

const memoire = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let scores = memoire.get('tilt-scores', {}), couleur = memoire.get('tilt-led', COULEURS[0][1]);
if (!COULEURS.some(c => c[1] === couleur)) couleur = COULEURS[0][1];
const fait = z => !!scores[z.id], tousFaits = () => ZONES.every(fait);

/* ---------- 3D ---------- */
const T = THREE;
const R = { yaw: 1.87, pitch: 0.16 };                                   // tourné par le doigt
const V = { yaw: 0, pitch: 0, zoom: 1, split: 0, x: 0, y: 0, gauche: 0 };          // ajouté par le défilement
const F = { x: 0, y: 0, zoom: 1 };                                      // cadrage quand une fiche est ouverte
const niveaux = [0, 0, 0, 0, 0, 0, 0, 0], U = { uL: { value: niveaux }, uC: { value: new T.Color(couleur) }, uT: { value: 0 }, uB: { value: calme ? 1 : 0 }, uG: { value: 0 } };
let trois = null, visible = true;

function monter3D() {
  const rendu = new T.WebGLRenderer({ canvas: $('scene'), antialias: false, powerPreference: 'high-performance' });
  rendu.toneMapping = T.NeutralToneMapping; rendu.setClearColor(0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 10, 4000);
  // Studio invisible : des tubes de lumière qui se reflètent sur le cerveau noir
  const studio = new T.Scene(), tube = (x, y, z, l, h, p, c, f) => { const m = new T.Mesh(new T.BoxGeometry(l, h, p), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f) })); m.position.set(x, y, z); studio.add(m); };
  tube(0, 9, 1, 14, 0.2, 0.7, '#fff4ee', 26); tube(-9, 1, 4, 0.2, 10, 0.6, '#fff', 20); tube(9, 2, -1, 0.2, 9, 0.7, couleur, 26); tube(4, 5, 9, 0.5, 5, 0.2, '#fff', 9); tube(-3, -8, 3, 9, 0.2, 0.5, couleur, 12);
  const pm = new T.PMREMGenerator(rendu); scene.environment = pm.fromScene(studio, 0.012).texture;

  const cerveau = new T.Group(), moities = [new T.Group(), new T.Group()], centre = new T.Group();
  centre.position.set(0, -2, -18); centre.add(...moities); cerveau.add(centre); scene.add(cerveau); // centre du modèle ramené à l'origine
  const matiere = new T.MeshStandardMaterial({ color: '#08080a', roughness: 0.24, metalness: 0.1, envMapIntensity: 1 });
  matiere.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 _data;uniform float uL[8],uG;varying vec3 vD;varying vec3 vP;varying float vL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=_data;vP=position;int zi=int(_data.z*8.+.5);vL=uL[zi];if(zi==3&&position.x<0.)vL=max(vL,uG);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uC;uniform float uT,uB;varying vec3 vD;varying vec3 vP;varying float vL;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nfloat ao=mix(.3,1.,smoothstep(0.,.6,vD.x));reflectedLight.indirectSpecular*=ao;reflectedLight.directSpecular*=ao;')
      .replace('#include <emissivemap_fragment>', `
        float zz=vD.z*8.,g=pow(smoothstep(.47,.8,vD.y),1.4);
        float onde=pow(.5+.5*sin(dot(vP,vec3(.012,.02,.05))-uT*1.7),10.);
        if(zz>5.5){g=zz<6.5?pow(1.-abs(sin(vP.y*.62+.9*sin(vP.x*.1))),9.)*.5:0.;}
        vec3 lum=uC*g*(1.5+2.2*onde)*uB;
        lum=mix(lum,vec3(1.,.93,.88)*(g*3.2+.035),clamp(vL,0.,1.));
        totalEmissiveRadiance+=lum;`);
  };
  // Contours LED de chaque zone, dessinés comme un trait
  const traits = {};
  const contours = data => { for (const z of ZONES) { const u = traits[z.id] = { p: { value: 0 }, f: { value: 0 } };
    for (const pts of data[z.id]) {
      const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), true), m = new T.Mesh(new T.TubeGeometry(c, pts.length * 2, 0.5, 5, true), new T.ShaderMaterial({ uniforms: { p: u.p, f: u.f }, vertexShader: 'varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float p,f;varying float u;void main(){if(u>p)discard;gl_FragColor=vec4(vec3(1.,.9,.84)*f,1.);}' }));
      moities[pts.reduce((s, p) => s + p[0], 0) < 0 ? 0 : 1].add(m);
    } } };
  // Anneau de progression : un segment par zone
  const anneau = new T.Group(), segs = ZONES.map((z, i) => { const m = new T.Mesh(new T.TorusGeometry(74, 0.9, 6, 40, Math.PI * 2 / 5 - 0.12), new T.MeshBasicMaterial()); m.rotation.z = i * Math.PI * 2 / 5; anneau.add(m); return m; });
  anneau.rotation.x = Math.PI / 2; anneau.position.set(0, -98, 6); cerveau.add(anneau);

  const cible = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), compo = new T.EffectComposer(rendu, cible);
  compo.addPass(new T.RenderPass(scene, cam)); const halo = new T.UnrealBloomPass(new T.Vector2(4, 4), 0.42, 0.55, 0.8); compo.addPass(halo); compo.addPass(new T.OutputPass());
  let ratio = Math.min(devicePixelRatio, 2), dist = 600, l = 0, h = 0;
  const taille = () => {
    const c = $('scene'); if (l === c.clientWidth && h === c.clientHeight) return; l = c.clientWidth; h = c.clientHeight; if (!l || !h) return;
    cam.aspect = l / h; cam.updateProjectionMatrix(); rendu.setPixelRatio(ratio); rendu.setSize(l, h, false); compo.setPixelRatio(ratio); compo.setSize(l, h);
    const t = Math.tan(cam.fov * Math.PI / 360); dist = Math.max(large() ? 128 / t : 120 / t, (large() ? 112 : 101) / (t * cam.aspect));
  };
  const maillages = [], rayon = new T.Raycaster();
  const charger = gltf => {
    gltf.scene.updateMatrixWorld(true); const l = []; gltf.scene.traverse(o => o.isMesh && l.push(o));
    for (const o of l) {
      const src = o.geometry.attributes.position, pos = new Float32Array(src.count * 3), v = new T.Vector3();
      for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i).applyMatrix4(o.matrixWorld); v.toArray(pos, i * 3); }
      o.geometry.setAttribute('position', new T.BufferAttribute(pos, 3)); o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox();
      const m = new T.Mesh(o.geometry, matiere); m.name = o.name;
      ({ left: moities[0], cervelet_g: moities[0], right: moities[1], cervelet_d: moities[1] }[o.name] || centre).add(m); maillages.push(m);
    }
  };
  const toucher = (x, y) => {
    rayon.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / $('scene').clientHeight * 2), cam);
    const t = rayon.intersectObjects(maillages, false)[0]; if (!t) return null;
    const d = t.object.geometry.attributes._data, n = Math.round(d.getZ(t.face.a) * 8); return { zone: ZONES.find(z => z.n === n) || null };
  };
  // Vérifie que quelque chose s'affiche vraiment : certains téléphones rendent un écran noir sans erreur
  let direct = false, verifie = false, essais = 0, debut = 0;
  const verifier = t => {
    if (!debut) debut = t; if (++essais % 4) return;
    const g = rendu.getContext(), L = g.drawingBufferWidth, H = g.drawingBufferHeight, w = Math.floor(L * 0.5), h = Math.floor(H * 0.4), px = new Uint8Array(w * h * 4);
    g.readPixels(large() ? Math.floor(L * 0.45) : Math.floor(L * 0.25), Math.floor(H * 0.3), w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let clairs = 0; for (let i = 0; i < px.length; i += 16) if (px[i] > 60) clairs++;
    if (clairs > px.length / 16 * 0.01) { verifie = true; document.documentElement.classList.add('en3d'); }
    else if (essais > 40 && t - debut > 3) { if (!direct) { direct = true; essais = 0; debut = 0; } else { verifie = true; secours('image noire'); } }
  };
  $('scene').addEventListener('webglcontextlost', () => secours('mémoire'));
  let lents = 0, avant = 0, vus = 0;
  const image = t => {
    const dt = t - avant; avant = t; if (!visible || document.hidden) return; taille(); if (!l) return;
    // Téléphone qui peine : moins de pixels, puis plus de halo
    if (dt < 0.4 && ++vus > 30) { lents += dt > 0.045 ? 1 : -0.5; lents = Math.max(0, lents); if (lents > 25) { lents = 0; if (ratio > 1) { ratio = Math.max(1, ratio - 0.5); l = 0; } else halo.enabled = false; } }
    U.uT.value = calme ? 0 : t; U.uG.value = V.gauche;
    const va = calme ? 0 : 1, H = 2 * dist * Math.tan(cam.fov * Math.PI / 360);
    cerveau.rotation.set(R.pitch + V.pitch + va * 0.02 * Math.sin(t * 0.7), R.yaw + V.yaw + va * 0.07 * Math.sin(t * 0.45), 0);
    const bx = large() ? 0.2 : 0, by = large() ? 0.05 : -0.045;
    cerveau.position.set((bx + V.x + F.x) * H * cam.aspect, (by + V.y + F.y) * H + va * 1.2 * Math.sin(t * 0.9), 0);
    cerveau.scale.setScalar(V.zoom * F.zoom);
    moities[0].position.x = -V.split; moities[1].position.x = V.split;
    ZONES.forEach((z, i) => segs[i].material.color.copy(U.uC.value).multiplyScalar(0.55).lerp(new T.Color(2.2, 2, 1.9), niveaux[z.n] > 0.3 && fait(z) ? 1 : 0).multiplyScalar(U.uB.value));
    cam.position.z = dist; if (direct) rendu.render(scene, cam); else compo.render(); if (!verifie) verifier(t);
  };
  return { image, charger, contours, toucher, traits, studio, moities };
}

function secours(raison) {
  if (trois) gsap.ticker.remove(trois.image); trois = null; document.documentElement.classList.remove('en3d'); document.documentElement.classList.add('sans3d');
  $('charge').hidden = true; $('aide').textContent = `Choisis une zone en bas de l’écran. (3D arrêtée : ${raison})`;
}
async function lire(url, suivi) {
  const r = await fetch(url); if (!r.ok) throw new Error(url); if (!r.body) return r.arrayBuffer();
  const lect = r.body.getReader(), bouts = []; let n = 0;
  for (;;) { const { done, value } = await lect.read(); if (done) break; bouts.push(value); n += value.length; suivi(n); }
  const tout = new Uint8Array(n); let o = 0; for (const b of bouts) { tout.set(b, o); o += b.length; } return tout.buffer;
}
async function demarrer3D() {
  try {
    trois = monter3D();
    const [glb, traits] = window.TILT_EMBARQUE ? [Uint8Array.from(atob(TILT_EMBARQUE.glb), c => c.charCodeAt(0)).buffer, TILT_EMBARQUE.contours]
      : await Promise.all([lire('modele/cerveau.glb', n => $('charge').textContent = `Chargement du cerveau : ${(n / 1e6).toFixed(1).replace('.', ',')} sur 1,5 Mo`), fetch('modele/contours.json').then(r => r.json())]);
    trois.charger(await new T.GLTFLoader().parseAsync(glb, '')); trois.contours(traits);
    ZONES.filter(fait).forEach(z => { niveaux[z.n] = 0.55; });
    $('charge').hidden = true; gsap.ticker.add(trois.image);
    if (!calme) gsap.timeline({ delay: 0.2 }).to(U.uB, { value: 0.8, duration: 0.05 }).to(U.uB, { value: 0.05, duration: 0.08 }).to(U.uB, { value: 0.6, duration: 0.05, delay: 0.12 }).to(U.uB, { value: 0.15, duration: 0.06 }).to(U.uB, { value: 1, duration: 0.9, ease: 'power2.out' }).from(R, { yaw: 1.2, duration: 2, ease: 'power3.out' }, 0);
  } catch (e) { console.warn('3D indisponible', e); secours(trois ? 'chargement' : 'WebGL absent'); }
}

/* ---------- Zones et fiche ---------- */
let active = null, survol = null;
const niveauDe = z => z === active ? 1 : z === survol ? 0.45 : fait(z) ? 0.55 : 0;
function allumer() {
  for (const z of ZONES) {
    const t = trois?.traits[z.id], on = z === active;
    gsap.to(niveaux, { [z.n]: niveauDe(z), duration: calme ? 0 : 0.45, overwrite: 'auto' });
    if (t) { if (on && t.f.value === 0) t.p.value = 0; gsap.to(t.p, { value: on ? 1 : t.p.value, duration: calme ? 0 : 1.1, ease: 'power2.inOut', overwrite: true }); gsap.to(t.f, { value: on ? 2.6 : 0, duration: calme ? 0 : 0.3, overwrite: true }); }
  }
}
function boutonsZones() {
  $('zones').replaceChildren(...ZONES.map(z => { const b = document.createElement('button'); b.type = 'button'; b.textContent = z.nom; b.id = 'z-' + z.id; b.onclick = () => ouvrir(z, true); return b; }));
}
function majZones() { for (const z of ZONES) { const b = $('z-' + z.id); b.classList.toggle('fait', fait(z)); b.setAttribute('aria-pressed', z === active); b.setAttribute('aria-label', z.nom + (fait(z) ? ', allumée' : '')); } }
const tour = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)); // chemin le plus court
function ouvrir(z, focus) {
  active = z; vitesse = 0; $('f-nom').textContent = z.titre; $('f-texte').textContent = z.texte;
  $('f-score').textContent = fait(z) ? `Ton record : ${scores[z.id].texte}` : ''; $('f-defi').textContent = fait(z) ? 'Refaire le défi' : z.defi;
  $('fiche').hidden = false; allumer(); majZones();
  gsap.to(R, { yaw: tour(R.yaw, z.yaw), pitch: z.pitch, duration: calme ? 0 : 1.1, ease: 'power3.inOut', overwrite: true });
  gsap.to(F, { y: large() ? 0 : 0.15, zoom: large() ? 1.08 : 1, duration: calme ? 0 : 0.9, ease: 'power3.inOut', overwrite: true });
  gsap.to('#intro', { autoAlpha: 0, duration: 0.2, overwrite: true });
  if (!calme) gsap.fromTo('#fiche > *', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out', overwrite: true });
  if (focus) $('f-nom').focus({ preventScroll: true });
}
function fermer() {
  if (!active) return; const z = active; active = null; $('fiche').hidden = true; allumer(); majZones();
  gsap.to(F, { y: 0, zoom: 1, duration: calme ? 0 : 0.7, ease: 'power3.inOut', overwrite: true }); gsap.to('#intro', { autoAlpha: 1, duration: 0.4, overwrite: true });
  $('z-' + z.id).focus({ preventScroll: true });
}

/* ---------- Tourner et toucher ---------- */
let prise = null, vitesse = 0; const zoneTactile = $('cerveau');
zoneTactile.addEventListener('pointerdown', e => { if (e.target.closest('button,#fiche') || e.button) return; prise = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, bouge: false }; vitesse = 0; gsap.killTweensOf(R); });
addEventListener('pointermove', e => {
  if (prise?.id === e.pointerId) {
    const dx = e.clientX - prise.x, dy = e.clientY - prise.y; prise.x = e.clientX; prise.y = e.clientY;
    if (Math.hypot(e.clientX - prise.x0, e.clientY - prise.y0) > 7) { prise.bouge = true; zoneTactile.classList.add('prise'); }
    if (prise.bouge) { R.yaw += dx * 0.009; vitesse = Math.max(-0.05, Math.min(0.05, dx * 0.009)); if (e.pointerType === 'mouse') R.pitch = Math.max(-0.6, Math.min(1.2, R.pitch + dy * 0.006)); }
  } else if (e.pointerType === 'mouse' && !prise) souris = e;
});
const lacher = e => { if (prise?.id !== e.pointerId) return; const p = prise; prise = null; zoneTactile.classList.remove('prise');
  if (e.type === 'pointerup' && !p.bouge && trois) { const t = trois.toucher(e.clientX, e.clientY); if (t?.zone) ouvrir(t.zone); else if (active) fermer(); else if (t) gsap.fromTo('#aide', { opacity: 0.2 }, { opacity: 1, duration: 0.5 }), $('aide').textContent = 'Rien à tester ici. Essaie un peu plus loin.'; } };
addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
let souris = null, dernier = 0;
gsap.ticker.add(t => {
  if (!prise && Math.abs(vitesse) > 0.0002) { R.yaw += vitesse; vitesse *= 0.94; }
  if (souris && trois && t - dernier > 0.09) { dernier = t; const e = souris; souris = null; const z = e.target.closest?.('#cerveau') && !e.target.closest('button,#fiche') ? trois.toucher(e.clientX, e.clientY)?.zone || null : null; if (z !== survol) { survol = z; allumer(); zoneTactile.style.cursor = z ? 'pointer' : ''; } }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && active && !$('defi').open) fermer(); });
$('f-fermer').onclick = fermer;

/* ---------- Défis ---------- */
let arreter = null;
$('f-defi').onclick = () => {
  const z = active; $('d-nom').textContent = z.titre; $('defi').showModal(); document.documentElement.style.overflow = 'hidden';
  arreter = DEFIS[z.id]($('d-corps'), r => {
    const record = !scores[z.id] || r.note > scores[z.id].note, premier = !fait(z), complet = !tousFaits();
    if (record) { scores[z.id] = r; memoire.set('tilt-scores', scores); }
    $('defi').close(); ouvrir(z, true); dessinerReleve();
    $('f-score').textContent = premier ? `${r.texte}. Zone allumée.` : record ? `${r.texte}. Nouveau record.` : `${r.texte}. Ton record reste ${scores[z.id].texte}.`;
    if (complet && tousFaits()) { $('f-texte').textContent = 'Les 5 zones sont allumées. Descends jusqu’à ton relevé, une surprise s’est ouverte.'; tilter(); }
    else if (premier) flash();
  });
};
$('d-fermer').onclick = () => $('defi').close();
$('defi').addEventListener('close', () => { arreter?.(); arreter = null; $('d-corps').replaceChildren(); document.documentElement.style.overflow = ''; $('f-defi').focus({ preventScroll: true }); });
const flash = () => { if (!calme) gsap.fromTo(U.uB, { value: 3 }, { value: 1, duration: 1.2, ease: 'power2.out' }); };
function tilter() {
  if (calme) return; flash();
  gsap.fromTo(F, { x: -0.03 }, { x: 0, duration: 0.9, ease: 'elastic.out(1.4,0.12)' });
  ZONES.forEach((z, i) => gsap.fromTo(niveaux, { [z.n]: 0 }, { [z.n]: 1, duration: 0.12, repeat: 7, yoyo: true, delay: i * 0.09, onComplete: allumer }));
}

/* ---------- Relevé et surprise ---------- */
const noeud = (tag, texte, props = {}) => Object.assign(document.createElement(tag), { textContent: texte }, props);
function versZone(z) { $('cerveau').scrollIntoView({ behavior: calme ? 'auto' : 'smooth' }); ouvrir(z); }
function dessinerReleve() {
  $('scores').replaceChildren(...ZONES.map(z => {
    const li = document.createElement('li'), s = scores[z.id]; li.append(noeud('b', z.nom));
    if (s) li.append(noeud('strong', s.texte), noeud('small', s.detail)); else li.append(noeud('button', 'L’allumer', { type: 'button', className: 'bouton', onclick: () => versZone(z) }));
    return li;
  }));
  const n = ZONES.filter(z => !fait(z)).length, s = $('surprise');
  $('partager').hidden = $('effacer').hidden = n === ZONES.length;
  if (n) return s.replaceChildren(noeud('h3', 'Surprise verrouillée'), noeud('p', n === 1 ? 'Encore une zone à allumer pour l’ouvrir.' : `Encore ${n} zones à allumer pour l’ouvrir.`));
  const choix = document.createElement('fieldset'); choix.id = 'couleurs'; choix.setAttribute('aria-label', 'Couleur des LED');
  choix.append(...COULEURS.map(([nom, c]) => { const l = document.createElement('label'), i = noeud('input', '', { type: 'radio', name: 'led', id: 'led-' + nom.toLowerCase(), value: c, checked: c === couleur, onchange: () => peindre(c) }); i.setAttribute('aria-label', nom); l.style.setProperty('--c', c); l.append(i); return l; }));
  s.replaceChildren(noeud('h3', 'Change la couleur de ton cerveau'), noeud('p', 'Toutes les LED du site suivent.'), choix, noeud('button', 'Le faire tilter', { type: 'button', className: 'bouton', onclick: () => { $('cerveau').scrollIntoView({ behavior: calme ? 'auto' : 'smooth' }); fermer(); setTimeout(tilter, calme ? 0 : 700); } }));
}
function peindre(c) { couleur = c; memoire.set('tilt-led', c); document.documentElement.style.setProperty('--led', c); const k = new T.Color(c); gsap.to(U.uC.value, { r: k.r, g: k.g, b: k.b, duration: calme ? 0 : 0.6 }); }
$('partager').onclick = async () => {
  const texte = 'Mon cerveau sur Tilt. ' + ZONES.filter(fait).map(z => `${z.nom} : ${scores[z.id].texte}`).join(', ') + '. Et le tien ?', url = location.origin + location.pathname;
  if (navigator.share) { try { await navigator.share({ title: 'Tilt', text: texte, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${texte} ${url}`); $('etat').textContent = 'Copié. Colle-le où tu veux.'; } catch { $('etat').textContent = `${texte} ${url}`; }
};
let sur = 0;
$('effacer').onclick = () => {
  if (!sur) { $('effacer').textContent = 'Vraiment tout effacer ?'; sur = setTimeout(() => { sur = 0; $('effacer').textContent = 'Tout effacer'; }, 4000); return; }
  clearTimeout(sur); sur = 0; $('effacer').textContent = 'Tout effacer'; scores = {}; memoire.set('tilt-scores', scores); peindre(COULEURS[0][1]); fermer(); allumer(); majZones(); dessinerReleve(); $('etat').textContent = 'C’est effacé.';
};

/* ---------- Textes et défilement ---------- */
function textes() {
  if (calme) return;
  // Le titre s'allume comme un vieux néon, lettre par lettre
  const h = SplitText.create('#intro h1', { type: 'words,chars', tag: 'span' });
  h.chars.forEach(c => gsap.timeline({ delay: 0.15 + Math.random() * 0.7 }).set(c, { opacity: 0.08 }, 0).set(c, { opacity: 1 }, 0.08).set(c, { opacity: 0.15 }, 0.15).set(c, { opacity: 1 }, 0.15 + Math.random() * 0.3));
  // Les autres titres s'allument au rythme du défilement
  document.querySelectorAll('.allume').forEach(t => {
    const s = SplitText.create(t, { type: 'words,chars', tag: 'span' }), recit = t.closest('.recit');
    gsap.fromTo(s.chars, { opacity: 0.12 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: recit || t, start: recit ? 'top 45%' : 'top 90%', end: recit ? 'top -25%' : 'top 45%', scrub: true } });
  });
}
function defilement() {
  const l = large(), base = { trigger: '#r1', start: 'top bottom', endTrigger: '#releve', end: 'top top', scrub: calme ? true : 0.6, invalidateOnRefresh: true };
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: base })
    .to(V, { yaw: 1.3, pitch: 0.1, zoom: l ? 1.5 : 1.45, y: l ? 0 : 0.12, x: l ? 0.03 : 0, duration: 1 })
    .to(V, { yaw: 1.27, pitch: 0.55, zoom: l ? 1 : 0.86, split: 20, y: l ? 0 : 0.17, x: 0, gauche: 1, duration: 1 })
    .to(V, { split: 30, pitch: 0.75, duration: 0.5 });
  // On revient à la pose de départ avant de descendre, pour que le récit montre toujours le bon angle
  ScrollTrigger.create({ trigger: '#r1', start: 'top 50%', onEnter: () => { fermer2(); gsap.to(R, { yaw: tour(R.yaw, 1.87), pitch: 0.16, duration: calme ? 0 : 0.8, overwrite: true }); } });
  ScrollTrigger.create({ trigger: '#releve', start: 'top top', end: 'max', onToggle: s => visible = !s.isActive });
}
function fermer2() { if (!active) return; const f = document.activeElement; fermer(); if (f && !$('fiche').contains(f)) f.focus?.({ preventScroll: true }); }

document.documentElement.style.setProperty('--led', couleur);
boutonsZones(); majZones(); dessinerReleve();
(document.fonts?.ready || Promise.resolve()).then(() => { textes(); defilement(); });
demarrer3D();
}
