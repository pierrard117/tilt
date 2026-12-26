// La montre en 3D. Expose Montre.creer(canvas, options) ; tout le reste de l'appli passe par l'objet renvoyé.
const Montre = (() => {
const T = THREE, PI = Math.PI, TAU = PI * 2;
// Axes de rotation, en millimètres, identiques à source/mouvement.py
const ES = [7.2 * Math.cos(-PI / 6), 7.2 * Math.sin(-PI / 6)], TB = [0, -32.1], E = [TB[0] + ES[0], TB[1] + ES[1]], AN = [E[0] - Math.cos(-PI / 6) * 4.55, E[1] - Math.sin(-PI / 6) * 4.55];
const PIVOT = { barillet_1: [-17.82, 10.29], barillet_2: [17.82, 10.29], moyenne: [8.94, -16.65], roue_fixe: TB, cage: TB, balancier: TB, spiral: TB, echappement: E, ancre: AN };
// Pièces de l'atelier : maillages, et hauteur quand la montre est ouverte
const PIECES = {
  boitier: { m: { boitier: -26, fond: -52, annee: -26 } }, platine: { m: { platine: -20 } }, barillets: { m: { barillet_1: 2, barillet_2: 2 } }, centre: { m: { centre: 15 } }, moyenne: { m: { moyenne: 26 } },
  tourbillon: { m: { roue_fixe: 10, cage: 33, echappement: 33, ancre: 33 } }, balancier: { m: { balancier: 46, spiral: 54 } }, pont: { m: { pont: 54 } }, aiguilles: { m: { heures: 68, minutes: 77 } },
};
const MAT = {
  titane_brosse: ['#8f9399', 1, 0.34, 'cercle'], titane_poli: ['#cfd2d6', 1, 0.12], titane_soleil: ['#8d9198', 1, 0.24, 'soleil'], noir: ['#08090b', 0.3, 0.32], platine: ['#23262c', 1, 0.5, 'perlage'], pont: ['#4a4f58', 1, 0.25, 'cotes'],
  or: ['#e8b088', 1, 0.17, 'cercle'], acier: ['#d9dce0', 1, 0.14], acier_bleu: ['#2b43d0', 1, 0.17], rubis: ['#d0093f', 0.1, 0.04], lume: ['#d4ff3a', 0, 0.5], annee: ['#6f747b', 1, 0.33, 'cercle'],
};
const FINITION = { cotes: 1, perlage: 2, soleil: 3, cercle: 4 };

function creer(canvas, { calme, surPiece, surTour, surEchec, surPret }) {
  const rendu = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  rendu.toneMapping = T.NeutralToneMapping; rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(22, 1, 50, 2000), pm = new T.PMREMGenerator(rendu);
  const grand = () => innerWidth >= 900;

  // Deux studios photo : boîtes à lumière sur fond noir la nuit, sur fond clair le jour
  const studio = jour => {
    const s = new T.Scene(), b = (x, y, z, l, h, p, c, f) => { const m = new T.Mesh(new T.BoxGeometry(l, h, p), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f * 0.46) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    const mur = new T.Mesh(new T.BoxGeometry(60, 60, 60), new T.MeshBasicMaterial({ side: T.BackSide, color: new T.Color(jour ? '#aeb6bd' : '#0c0f15') })); s.add(mur);
    b(-9, 9, 12, 7, 13, 0.2, '#ffffff', jour ? 5 : 7); b(13, 3, 6, 1.6, 15, 0.2, '#dfe9ff', jour ? 7 : 13); b(0, -13, 7, 15, 1.4, 0.2, '#ffffff', jour ? 5 : 9); b(3, 5, 17, 10, 0.8, 0.2, '#ffffff', jour ? 5 : 10); b(-14, -5, 2, 0.8, 12, 0.2, '#ffd9c2', 8);
    b(6, 14, -3, 12, 2, 0.2, '#cfdcff', 6); if (jour) b(4, -4, -16, 14, 14, 0.2, '#0b0d11', 1);
    return pm.fromScene(s, 0.01).texture;
  };
  const env = { nuit: studio(false), jour: studio(true) };
  const cle = new T.DirectionalLight('#fff', 2.2); cle.position.set(-70, 95, 170); cle.castShadow = true; cle.shadow.mapSize.set(1536, 1536); cle.shadow.bias = -0.0006; cle.shadow.normalBias = 0.12; cle.shadow.radius = 3;
  Object.assign(cle.shadow.camera, { left: -76, right: 76, top: 90, bottom: -76, near: 40, far: 360 }); scene.add(cle);

  const U = { jour: { value: 0 }, centre: { value: new T.Vector2(0.5, 0.6) }, aspect: { value: 1 }, eclat: { value: 0 }, ouv: { value: 0 } };
  const fond = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `varying vec2 v;uniform float jour,aspect,eclat;uniform vec2 centre;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 d=v-centre;d.x*=aspect;float r=length(d);vec3 n=mix(vec3(.030,.036,.050),vec3(.0032,.0036,.0050),smoothstep(0.,.62,r));vec3 j=mix(vec3(.74,.77,.80),vec3(.50,.54,.58),smoothstep(0.,.85,r));
    vec3 c=mix(n,j,jour);c+=vec3(.66,1.,.04)*eclat*exp(-r*5.);c+=(h(gl_FragCoord.xy)-.5)*mix(.0016,.008,jour);gl_FragColor=vec4(max(c,0.),1.);}` }));
  fond.frustumCulled = false; fond.renderOrder = -10; scene.add(fond);

  const montre = new T.Group(), objets = {}, matieres = {}, viser = []; scene.add(montre);
  const texAO = new T.TextureLoader().load('modele/ombres.webp'), texLune = new T.TextureLoader().load('modele/lune.webp');
  const matiere = (nom, piece) => {
    const k = nom + '|' + piece; if (matieres[k]) return matieres[k];
    const [c, metalness, roughness, fin] = MAT[nom] || MAT.acier, m = new T.MeshStandardMaterial({ color: c, metalness, roughness });
    if (nom === 'lume') { m.emissive.set(c); m.emissiveIntensity = 0.9; } if (nom === 'rubis') { m.emissive.set(c); m.emissiveIntensity = 0.35; }
    m.userData = { sel: { value: 0 }, base: m.emissiveIntensity * (nom === 'lume' || nom === 'rubis' ? 1 : 0), lume: nom === 'lume' };
    const f = FINITION[fin] || 0;
    m.customProgramCacheKey = () => 'f' + f;
    m.onBeforeCompile = s => {
      s.uniforms.sel = m.userData.sel; s.uniforms.ao = { value: texAO }; s.uniforms.ouv = U.ouv;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vN=normal;');
      // Finitions horlogères : on incline très légèrement la normale, comme le fait l'outil sur le métal
      const pert = ['', 'float b=dot(vO.xy,vec2(.82,.57))/3.1;float fr=fract(b)-.5;g=vec2(.82,.57)*fr*.34;', 'vec2 q=vO.xy/2.5;q.x+=.5*mod(floor(q.y),2.);vec2 e=fract(q)-.5;float l=length(e);g=l<.56?normalize(e+1e-4)*(.11*sin(l*27.)+.06):vec2(0.);',
        'float a=atan(vO.y,vO.x);g=vec2(-sin(a),cos(a))*(sin(a*90.)+.6*sin(a*233.+1.)+.5*sin(a*41.))*.045;', 'float r=length(vO.xy);g=normalize(vO.xy+1e-4)*(sin(r*9.)+.7*sin(r*21.+2.))*.03;'][f];
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vN;uniform float sel,ouv;uniform sampler2D ao;uniform mat3 normalMatrix;')
        .replace('#include <normal_fragment_maps>', f ? `{vec2 g=vec2(0.);${pert}float k=smoothstep(.9,.99,abs(vN.z))*(1.-smoothstep(.12,.42,length(fwidth(vO.xy))));normal=normalize(normal+normalMatrix*vec3(g*k,0.));}` : '')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (f === 2 ? 'float o=mix(mix(.12,1.,texture2D(ao,vO.xy/100.+.5).r),1.,ouv);reflectedLight.indirectSpecular*=o;reflectedLight.indirectDiffuse*=o;reflectedLight.directSpecular*=mix(.5,1.,o);' : ''))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.63,1.,.04)*sel*(.10+.5*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.));');
    };
    return matieres[k] = m;
  };

  // LED : 60 pavés sur le rehaut
  const leds = new T.InstancedMesh(new T.BoxGeometry(1.5, 0.75, 0.5), new T.MeshBasicMaterial(), 60), o3 = new T.Object3D(), niv = new Float32Array(60), vise = new Float32Array(60), LED = new T.Color('#d4ff3a'), ETEINT = new T.Color('#1b1e18'), c3 = new T.Color();
  o3.rotation.order = 'ZYX';
  for (let i = 0; i < 60; i++) { const a = PI / 2 - i * PI / 30; o3.position.set(47.1 * Math.cos(a), 47.1 * Math.sin(a), 12.75); o3.rotation.set(0, -0.68, a); o3.updateMatrix(); leds.setMatrixAt(i, o3.matrix); leds.setColorAt(i, ETEINT); }
  // Lune : carte réelle de la surface, éclairée selon la vraie phase
  const lumLune = { value: new T.Vector3(0, 0, 1) };
  const lune = new T.Mesh(new T.SphereGeometry(7.7, 48, 32), new T.ShaderMaterial({ uniforms: { t: { value: texLune }, l: lumLune }, vertexShader: 'varying vec2 v;varying vec3 n;void main(){v=uv;n=vec3(normal.z*-1.,normal.y,normal.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform vec3 l;varying vec2 v;varying vec3 n;void main(){float d=smoothstep(-.03,.22,dot(normalize(n),l));vec3 c=pow(texture2D(t,v).rgb,vec3(1.7));gl_FragColor=vec4(c*vec3(1.,.96,.9)*(d*1.5+.012),1.);}' }));
  lune.rotation.y = -PI / 2; lune.position.set(0, 35, 0.6);
  // Anneau de l'année : mois et jours gravés
  const graver = () => {
    const c = document.createElement('canvas'), n = 2048; c.width = c.height = n; const g = c.getContext('2d'), e = n / 144; g.translate(n / 2, n / 2); g.fillStyle = g.strokeStyle = '#0a0b0d';
    for (let j = 0; j < 365; j++) { g.save(); g.rotate(j / 365 * TAU); g.fillRect(-0.05 * e, -70.3 * e, 0.12 * e, (j % 5 ? 0.8 : 1.4) * e); g.restore(); }
    g.font = `700 ${2.7 * e}px Mona,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; let j = 0;
    Temps.MOIS.forEach((m, i) => { const l = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i], t = m.toUpperCase(); g.save(); g.rotate(j / 365 * TAU); g.fillRect(-0.12 * e, -70.4 * e, 0.24 * e, 5.2 * e); g.restore(); [...t].forEach((k, q) => { g.save(); g.rotate((j + l / 2) / 365 * TAU + (q - (t.length - 1) / 2) * 0.043); g.fillText(k, 0, -67.1 * e); g.restore(); }); j += l; });
    const tx = new T.CanvasTexture(c); tx.anisotropy = 8; return tx;
  };
  const verre = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.07, depthWrite: false, envMapIntensity: 1.6 });

  const charger = async (tampon, polices) => {
    const l = new T.GLTFLoader(); l.setMeshoptDecoder(T.MeshoptDecoder); const g = await l.parseAsync(tampon, ''); g.scene.updateMatrixWorld(true);
    for (const [piece, def] of Object.entries(PIECES)) for (const nom of Object.keys(def.m)) def.m[nom] = { piece, z: def.m[nom] };
    const de = {}; for (const [piece, def] of Object.entries(PIECES)) for (const nom of Object.keys(def.m)) de[nom] = def.m[nom];
    const liste = []; g.scene.traverse(o => o.isMesh && liste.push(o));
    for (const o of liste) {
      let n = o; while (n && !de[n.name] && n.name !== 'verre') n = n.parent; const nom = n?.name; if (!nom) continue;
      const pv = PIVOT[nom] || [0, 0], src = o.geometry.attributes.position, pos = new Float32Array(src.count * 3), v = new T.Vector3();
      for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i).applyMatrix4(o.matrixWorld); v.x -= pv[0]; v.y -= pv[1]; v.toArray(pos, i * 3); }
      const geo = o.geometry.clone(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.computeBoundingSphere(); geo.computeBoundingBox();
      let grp = objets[nom]; if (!grp) { grp = objets[nom] = new T.Group(); grp.position.set(pv[0], pv[1], 0); grp.userData = { ...(de[nom] || { piece: null, z: 40 }) }; montre.add(grp); }
      const m = new T.Mesh(geo, nom === 'verre' ? verre : matiere(o.material.name, grp.userData.piece)); m.castShadow = nom !== 'verre' && nom !== 'annee' && nom !== 'fond' && nom !== 'boitier'; m.receiveShadow = nom !== 'verre'; if (nom === 'verre') m.renderOrder = 5; else { m.userData.piece = grp.userData.piece; viser.push(m); }
      grp.add(m);
    }
    objets.boitier.add(leds); objets.platine.add(lune);
    await polices; const grav = new T.Mesh(new T.PlaneGeometry(144, 144), new T.MeshStandardMaterial({ map: graver(), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); grav.position.z = 2.14; objets.annee.add(grav);
    // L'anneau tourne sur deux axes comme un gyroscope : on le sort du boîtier
    const gyro = new T.Group(); objets.boitier.remove(objets.annee); montre.add(gyro); gyro.add(objets.annee); objets.gyro = gyro;
    const repere = new T.Mesh(new T.BoxGeometry(1.1, 3.6, 1.2), new T.MeshBasicMaterial({ color: LED.clone().multiplyScalar(1.6) })); repere.position.set(0, 61.4, 1.4); objets.boitier.add(repere);
  };

  const cible = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), compo = new T.EffectComposer(rendu, cible);
  compo.addPass(new T.RenderPass(scene, cam)); const halo = new T.UnrealBloomPass(new T.Vector2(4, 4), 0.16, 0.45, 1.25); compo.addPass(halo); compo.addPass(new T.OutputPass());

  // Pose de la caméra et état animé (GSAP modifie ces valeurs)
  const pose = { yaw: -0.2, pitch: -0.3, zoom: 1, x: 0, y: 0, fx: 0, fy: 0, fz: 0 }, main = { yaw: 0, pitch: 0 }, ouv = {}; for (const p in PIECES) ouv[p] = 0;
  const etat = { instant: 0, folie: 0, gx: 0, gy: 0, jourAnnee: 0, moteur: 1, intro: 1, eclat: 0, jour: 0, selection: null, retour: true, ledForce: 1 };
  const engrene = (phi, NA, A, NB) => phi + PI - PI / NB + NA / NB * (phi - A); // angle de la roue menée
  const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), O = [0, 0], M = PIVOT.moyenne;
  let ratio = Math.min(devicePixelRatio, 2), dist = 500, L = 0, H = 0, direct = false, verifie = false, essais = 0, debut = 0, actif = true;
  const taille = () => {
    const l = canvas.clientWidth, h = canvas.clientHeight; if (l === L && h === H) return; L = l; H = h; if (!l || !h) return;
    cam.aspect = l / h; cam.updateProjectionMatrix(); rendu.setPixelRatio(ratio); rendu.setSize(l, h, false); compo.setPixelRatio(ratio); compo.setSize(l, h);
    const t = Math.tan(cam.fov * PI / 360); dist = grand() ? 92 / t : Math.max(75 / (t * cam.aspect), 146 / t); U.aspect.value = l / h;
  };
  function mecanique(t) {
    // Le mouvement bat 5 fois par seconde : tout le rouage avance par petits pas, comme une vraie montre
    const b = etat.instant * 5, n = Math.floor(b), f = b - n, pas = calme ? b : n + 1 - (1 - Math.min(1, f / 0.35)) ** 3, s = pas / 5, h = s / 3600;
    const c = -TAU * h + etat.folie, m = engrene(angle(O, M), 80, c, 10), cg = engrene(angle(M, TB), 75, m, 10), cage = cg - engrene(angle(M, TB), 75, engrene(angle(O, M), 80, 0, 10), 10);
    const r = (k, v) => { if (objets[k]) objets[k].rotation.z = v; };
    r('centre', c); r('moyenne', m); r('barillet_1', engrene(angle(O, PIVOT.barillet_1), 14, c, 84)); r('barillet_2', engrene(angle(O, PIVOT.barillet_2), 14, c, 84));
    r('minutes', c); r('heures', c / 12); r('cage', cage);
    // Dans la cage : échappement, ancre et balancier tournent avec elle, et sur eux-mêmes
    const tourne = (p, a) => { const x = p[0] - TB[0], y = p[1] - TB[1]; return [TB[0] + x * Math.cos(a) - y * Math.sin(a), TB[1] + x * Math.sin(a) + y * Math.cos(a)]; };
    const e = tourne(E, cage), a = tourne(AN, cage), osc = calme ? 0 : Math.sin(b * PI) * etat.moteur;
    if (objets.echappement) { objets.echappement.position.set(e[0], e[1], objets.echappement.position.z); objets.ancre.position.set(a[0], a[1], objets.ancre.position.z); }
    r('echappement', cage + 10 * cage); r('ancre', cage + 0.13 * Math.max(-1, Math.min(1, osc * 4))); r('balancier', cage + osc * 3.6); r('spiral', cage + osc * 0.5);
    if (objets.spiral) objets.spiral.scale.setScalar(1 + 0.05 * osc), objets.spiral.scale.z = 1;
    if (objets.annee) { objets.annee.rotation.z = etat.jourAnnee * TAU; objets.gyro.rotation.set(etat.gx, etat.gy, 0); }
  }
  // Certains téléphones affichent du noir sans signaler d'erreur : on regarde vraiment les pixels
  const verifier = t => {
    if (!debut) debut = t; if (++essais % 4) return; const g = rendu.getContext(), w = Math.floor(g.drawingBufferWidth * 0.4), h = Math.floor(g.drawingBufferHeight * 0.25), px = new Uint8Array(w * h * 4);
    g.readPixels(Math.floor(g.drawingBufferWidth * (grand() ? 0.5 : 0.3)), Math.floor(g.drawingBufferHeight * (grand() ? 0.38 : 0.5)), w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let mi = 255, ma = 0; for (let i = 0; i < px.length; i += 64) { mi = Math.min(mi, px[i]); ma = Math.max(ma, px[i]); }
    if (ma - mi > 70) { verifie = true; surPret(); } else if (essais > 40 && t - debut > 3) { if (!direct) { direct = true; essais = 0; debut = 0; } else { verifie = true; surEchec('image noire'); } }
  };
  canvas.addEventListener('webglcontextlost', () => { actif = false; surEchec('mémoire'); });
  let lents = 0, vus = 0, avant = 0;
  const image = t => {
    if (!actif || document.hidden) { avant = t; return; } const dt = Math.min(0.1, t - avant), brut = t - avant; avant = t; taille(); if (!L) return;
    if (brut < 0.4 && ++vus > 40) { lents = Math.max(0, lents + (brut > 0.045 ? 1 : -0.5)); if (lents > 25) { lents = 0; if (ratio > 1.5) { ratio = 1.5; L = 0; } else if (cle.castShadow) cle.castShadow = false; else if (halo.enabled) halo.enabled = false; else if (ratio > 1) { ratio = 1; L = 0; } } }
    mecanique(t);
    for (const k in objets) { const g = objets[k], p = g.userData?.piece; if (k === 'gyro') g.position.z = -26 * ouv.boitier; else if (k === 'verre') { g.position.z = 40 * etat.intro + 110 * Math.max(ouv.aiguilles, ouv.pont); verre.opacity = 0.07 * (1 - Math.min(1, 3 * Math.max(ouv.aiguilles, ouv.pont))); g.visible = verre.opacity > 0.002; } else if (k !== 'annee' && p) g.position.z = g.userData.z * ouv[p]; }
    U.ouv.value = Math.min(1, Math.max(ouv.barillets, ouv.centre) * 1.5); U.jour.value = etat.jour; U.eclat.value = etat.eclat;
    for (const k in matieres) { const m = matieres[k], p = k.split('|')[1], v = etat.selection === p ? 0.8 + (calme ? 0 : 0.35 * Math.sin(t * 4)) : 0; m.userData.sel.value += (v - m.userData.sel.value) * Math.min(1, dt * 9); if (m.userData.lume) m.emissiveIntensity = 0.9 - 0.35 * etat.jour; }
    for (let i = 0; i < 60; i++) { niv[i] += (vise[i] - niv[i]) * Math.min(1, dt * 16); leds.setColorAt(i, c3.copy(ETEINT).lerp(LED, Math.min(1, niv[i])).multiplyScalar(1 + Math.max(0, niv[i] - 0.6) * 2.2)); } leds.instanceColor.needsUpdate = true;
    if (etat.retour) { const k = Math.min(1, dt * 2.2); main.yaw -= main.yaw * k; main.pitch -= main.pitch * k; }
    const va = calme ? 0 : 1, F = 2 * dist * Math.tan(cam.fov * PI / 360), z = pose.zoom;
    montre.rotation.set(pose.pitch + main.pitch + va * 0.025 * Math.sin(t * 0.61), pose.yaw + main.yaw + va * 0.05 * Math.sin(t * 0.43), 0, 'XYZ'); montre.scale.setScalar(z);
    const bx = grand() ? 0.17 * F * cam.aspect : 0, by = grand() ? 0 : 0.125 * F, foyer = new T.Vector3(pose.fx, pose.fy, pose.fz).applyEuler(montre.rotation).multiplyScalar(z);
    montre.position.set(bx + pose.x * F * cam.aspect - foyer.x, by + pose.y * F - foyer.y, 0); U.centre.value.set(0.5 + (bx + pose.x * F * cam.aspect) / (F * cam.aspect), 0.5 + (by + pose.y * F) / F);
    cam.position.z = dist; if (direct) rendu.render(scene, cam); else compo.render(); if (!verifie) verifier(t);
  };

  // Gestes : tourner la montre, toucher une pièce, ou tourner autour du cadran (minuteur)
  let geste = null; const rayon = new T.Raycaster(), ecran = new T.Vector3();
  const centreEcran = () => { ecran.setFromMatrixPosition(montre.matrixWorld).project(cam); return [(ecran.x + 1) / 2 * L, (1 - ecran.y) / 2 * H]; };
  const tourDe = e => { const [x, y] = centreEcran(); return (Math.atan2(e.clientX - x, y - e.clientY) / TAU + 1) % 1; };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; canvas.setPointerCapture(e.pointerId); geste = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, cadran: api.cadran }; if (geste.cadran) surTour(tourDe(e), 'debut'); });
  canvas.addEventListener('pointermove', e => { if (geste?.id !== e.pointerId) return; const dx = e.clientX - geste.x, dy = e.clientY - geste.y; geste.x = e.clientX; geste.y = e.clientY; geste.d += Math.hypot(dx, dy);
    if (geste.cadran) return surTour(tourDe(e), 'suite'); if (geste.d > 6) { etat.retour = false; main.yaw = api.etat.libre ? main.yaw + dx * 0.008 : Math.max(-1, Math.min(1, main.yaw + dx * 0.008)); main.pitch = Math.max(-0.9, Math.min(0.9, main.pitch + dy * 0.008)); } });
  const fin = e => { if (geste?.id !== e.pointerId) return; const g = geste; geste = null; etat.retour = !etat.libre; if (g.cadran) return surTour(tourDe(e), 'fin');
    if (e.type === 'pointerup' && g.d <= 6) { rayon.setFromCamera(new T.Vector2(e.clientX / L * 2 - 1, 1 - e.clientY / H * 2), cam); const t = rayon.intersectObjects(viser.filter(m => m.visible), false)[0]; surPiece(t ? t.object.userData.piece : null); } };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);

  const api = {
    charger, image, pose, main, ouv, etat, vise, cadran: false, pieces: Object.keys(PIECES),
    lune(a) { a *= PI / 180; lumLune.value.set(Math.sin(a), 0, -Math.cos(a)); },
    lumiere(jour) { scene.environment = jour ? env.jour : env.nuit; cle.intensity = jour ? 1.1 : 0.7; halo.strength = jour ? 0.05 : 0.16; }, arreter() { actif = false; },
  };
  return api;
}
return { creer, PIECES };
})();
