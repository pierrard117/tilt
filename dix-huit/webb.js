// Le télescope et l'espace, en 3D. Expose Webb.creer(canvas, options).
const Webb = (() => {
const T = THREE, PI = Math.PI, H = 4.3, PG = [-1.7239, -0.25, H], PD = [1.7239, -0.25, H];
const MAT = { or: ['#ffbe55', 1, 0.13], beryllium: ['#8f9298', 1, 0.38], carbone: ['#1b1d22', 0.5, 0.42], noir: ['#060607', 0.2, 0.6], couverture: ['#b9bcc4', 1, 0.3], couverture_or: ['#a8762f', 1, 0.3], radiateur: ['#d9dbe0', 0.3, 0.5], blanc: ['#e9e9ec', 0.1, 0.4], cellule: ['#101c4a', 0.8, 0.16], toile_dos: ['#c9b3cf', 1, 0.25] };
const BRUIT = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
// Étapes du montage : quand chaque pièce arrive (début, durée), sur une bande de 0 à 1
const ARRIVE = { satellite: 0, solaire: 0.03, antenne: 0.06, tour: 0.09, palette_av: 0.12, palette_ar: 0.135, mats: 0.15, toile: 0.18, dos: 0.25, aile_g: 0.29, aile_d: 0.305, secondaire: 0.52, volet: 0.2 };
const OUVRE = { solaire: [0.58, 0.07], palettes: [0.63, 0.09], tour: [0.7, 0.05], mats: [0.74, 0.1], tension: [0.83, 0.06], secondaire: [0.87, 0.06], aile_g: [0.92, 0.05], aile_d: [0.95, 0.05] };
const doux = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); }, pose1 = x => { x = Math.max(0, Math.min(1, x)); return 1 - (1 - x) ** 4; };

function creer(canvas, { calme, surToucher, surEchec, surPret }) {
  const rendu = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); rendu.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 900); cam.up.set(0, 0, 1);
  const grand = () => innerWidth >= 900;
  /* --- Ciel : calculé une seule fois, puis réutilisé comme fond et comme reflet dans l'or --- */
  const ciel = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(80, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;${BRUIT}void main(){vec3 n=normalize(d);float b=dot(n,normalize(vec3(.55,.28,.79)));float w=fbm(n*2.6);float bande=exp(-pow((b+.22*(w-.5))*3.4,2.));float gr=fbm(n*7.+w*2.);float pou=smoothstep(.42,.72,fbm(n*5.3+3.))*bande;
    vec3 c=vec3(.0035,.0035,.0055);c+=bande*(vec3(.034,.026,.021)*(.35+gr*1.3));c+=bande*smoothstep(.5,.8,gr)*vec3(.055,.034,.026);c*=1.-.8*pou;c+=vec3(.010,.007,.016)*smoothstep(.55,.85,w)*(1.-bande);gl_FragColor=vec4(c,1.);}` }));
  ciel.add(dome); const cube = new T.WebGLCubeRenderTarget(768, { type: T.HalfFloatType }), cc = new T.CubeCamera(1, 200, cube); cc.update(rendu, ciel); scene.background = cube.texture;
  const lampe = (x, y, z, l, h, c, f) => { const m = new T.Mesh(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); ciel.add(m); };
  // Studio invisible : le Soleil en dessous, deux grands voiles de lumière pour dessiner l'or
  lampe(-10, -8, -40, 26, 26, '#fff1dc', 9); lampe(-34, 30, 16, 16, 50, '#ffe8c9', 2.8); lampe(38, 22, 10, 6, 50, '#d9deff', 3.4); lampe(6, 30, 44, 50, 12, '#ffffff', 1.7); lampe(0, -42, 26, 50, 12, '#d9d4ff', 2.6); lampe(12, 46, -14, 50, 9, '#ff9a4d', 0.9); lampe(0, 60, 14, 90, 60, '#ffdcae', 0.62); lampe(-46, -14, 8, 6, 40, '#ffffff', 3);
  scene.environment = new T.PMREMGenerator(rendu).fromScene(ciel, 0.004, 0.5, 200).texture;
  const soleil = new T.DirectionalLight('#fff0d8', 2.4); soleil.position.set(-10, -8, -20); const cle = new T.DirectionalLight('#ffe9cc', 0.4); cle.position.set(-12, 16, 18); scene.add(soleil, cle);
  const alea = (g => () => (g = (g * 16807) % 2147483647) / 2147483647)(1811);
  const RONDS = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
  const etoiles = (() => { const n = 2600, p = new Float32Array(n * 3), c = new Float32Array(n * 3), t = new Float32Array(n), v = new T.Vector3(), k = new T.Color(), axe = new T.Vector3(0.55, 0.28, 0.79).normalize();
    for (let i = 0; i < n; i++) { v.set(alea() * 2 - 1, alea() * 2 - 1, alea() * 2 - 1).normalize(); if (i % 2) v.addScaledVector(axe, -v.dot(axe) * 0.86).normalize(); v.multiplyScalar(420).toArray(p, i * 3); k.set(['#ffffff', '#ffd9b0', '#cfdcff', '#ffb98a'][i % 7 > 3 ? 0 : i % 4]).toArray(c, i * 3); t[i] = 0.7 + 2.6 * alea() ** 7; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('t', new T.BufferAttribute(t, 1));
    const m = new T.ShaderMaterial({ ...RONDS, uniforms: { dpr: { value: 1 }, f: { value: 1 } }, vertexShader: 'attribute float t;attribute vec3 color;varying vec3 c;uniform float dpr;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=t*dpr*1.7;}', fragmentShader: 'varying vec3 c;uniform float f;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*f*exp(-r*r*3.5)*1.25,1.);}' }); const o = new T.Points(g, m); o.frustumCulled = false; scene.add(o); return o; })();
  // Traits de lumière pendant les plongées
  const TR = { k: { value: 0 }, av: { value: 0 }, teinte: { value: new T.Color('#ffd9a0') } };
  const traits = (() => { const n = 900, p = new Float32Array(n * 6), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = alea() * PI * 2, r = 0.7 + alea() * 9, z = alea() * 100; for (let j = 0; j < 2; j++) { p.set([r * Math.cos(a), r * Math.sin(a), z], i * 6 + j * 3); b[i * 2 + j] = j; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('b', new T.BufferAttribute(b, 1));
    const o = new T.LineSegments(g, new T.ShaderMaterial({ ...RONDS, depthTest: false, uniforms: TR, vertexShader: 'attribute float b;uniform float k,av;varying float a;void main(){vec3 p=position;float z=mod(p.z-av,100.);p.z=-(z+b*k*16.);a=(1.-b)*smoothstep(100.,55.,z)*k;gl_Position=projectionMatrix*vec4(p,1.);}', fragmentShader: 'varying float a;uniform vec3 teinte;void main(){gl_FragColor=vec4(teinte*a*1.1,1.);}' })); o.frustumCulled = false; o.renderOrder = 20; scene.add(o); return o; })();

  /* --- Télescope --- */
  const webb = new T.Group(), haut = new T.Group(), O = {}, M = {}, miroirs = [], viser = []; scene.add(webb); webb.add(haut);
  const V = { m: 0 }, uT = { mats: { value: 0 }, pal: { value: 0 }, tens: { value: 0 } };
  const matiere = n => { if (M[n]) return M[n]; const [c, metalness, roughness] = MAT[n] || MAT.beryllium; return M[n] = new T.MeshStandardMaterial({ color: c, metalness, roughness }); };
  const matMiroir = () => { const m = matiere('or').clone(); m.emissive = new T.Color('#ffb040'); m.emissiveIntensity = 0; return m; };
  const matToile = k => { const m = new T.MeshStandardMaterial({ color: new T.Color(['#d8a9bd', '#d6b9c9', '#cfc3d6', '#d3cddb', '#d6d3dc'][k]), metalness: 1, roughness: 0.2 + 0.02 * k, side: T.DoubleSide }), e = { value: k };
    m.customProgramCacheKey = () => 'toile'; m.onBeforeCompile = s => { Object.assign(s.uniforms, uT, { etage: e }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float mats,pal,tens,etage;
      vec3 plier(vec3 p){float bord=smoothstep(.1,1.,length(vec2(p.x/7.1,p.y/10.6)));float e=etage-2.;vec3 q=p*vec3(1.-.018*etage,1.-.014*etage,1.);
        float f=abs(fract(p.x*.8+.03*etage)-.5)*2.;q.z=p.z*mix(1.6,1.,tens)+(1.-mats)*(f-.5)*.42;q.x*=mix(.1,1.,mats);
        q.z+=(1.-tens)*(sin(p.x*1.3+etage)*.12+sin(p.y*.9+etage*2.)*.12)*bord*mats;q.z+=e*mix(.03,mix(.05,.2,bord),tens)-.12;
        float d=abs(q.y)-1.9;if(d>0.){float a=(1.-pal)*1.5708,s=sign(p.y);float z=q.z;q.y=s*(1.9+d*cos(a)-z*sin(a)*.6);q.z=z*cos(a)+d*sin(a);}return q;}`)
      .replace('#include <beginnormal_vertex>', `vec3 pp=plier(position);vec3 na=plier(position+vec3(.06,0.,normal.z==0.?0.:-.06*normal.x/normal.z)),nb=plier(position+vec3(0.,.06,normal.z==0.?0.:-.06*normal.y/normal.z));vec3 objectNormal=normalize(cross(na-pp,nb-pp));`).replace('#include <begin_vertex>', 'vec3 transformed=pp;');
      // la toile est immense : on plafonne son éclat pour qu'elle n'éblouisse jamais toute l'image
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=outgoingLight/(1.+max(0.,max(outgoingLight.r,outgoingLight.b)-.35)*.9);\n#include <opaque_fragment>'); }; return m; };
  const groupe = (nom, p, parent) => { const g = O[nom] = new T.Group(); g.position.set(...p); g.userData.p = [...p]; parent.add(g); return g; };
  const charger = async tampon => {
    const l = new T.GLTFLoader(); l.setMeshoptDecoder(T.MeshoptDecoder); const g = await l.parseAsync(tampon, ''); g.scene.updateMatrixWorld(true); const liste = []; g.scene.traverse(o => o.isMesh && liste.push(o));
    groupe('aile_g', PG, haut); groupe('aile_d', PD, haut); const inv = new T.Vector3(), v = new T.Vector3(); let par = webb;
    for (let i = 1; i <= 5; i++) { const y = -2.2 - (i - 1) * 1.18; par = groupe('solaire_' + i, i === 1 ? [0, y, -1.75] : [0, -1.18, 0], par); par.userData.abs = [0, y, -1.75]; }
    for (const o of liste) {
      let n = o; while (n && !/^(aile|antenne|dos|mat_|miroir|palette|satellite|secondaire|solaire|toile|tour|volet)/.test(n.name)) n = n.parent; const nom = n.name.replace(/_\d$/, x => n.name.startsWith('solaire') || n.name.startsWith('miroir') ? x : '');
      let gr = O[nom]; if (!gr) { const p = new T.Vector3().setFromMatrixPosition(n.matrixWorld).toArray(); let pa = /^(dos|secondaire)/.test(nom) ? haut : webb, q = p; if (nom.startsWith('miroir')) { const w = p[0] < -1.8 ? 'aile_g' : p[0] > 1.8 ? 'aile_d' : null; if (w) { pa = O[w]; const b = w === 'aile_g' ? PG : PD; q = p.map((x, i) => x - b[i]); } else pa = haut; } gr = groupe(nom, q, pa); gr.userData.abs = p; if (nom.startsWith('miroir')) { gr.userData.n = +nom.slice(7) - 1; miroirs[gr.userData.n] = gr; gr.userData.mat = matMiroir(); } }
      const piv = gr.userData.abs || gr.userData.p, src = o.geometry.attributes.position, pos = new Float32Array(src.count * 3); for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i).applyMatrix4(o.matrixWorld); pos[i * 3] = v.x - piv[0]; pos[i * 3 + 1] = v.y - piv[1]; pos[i * 3 + 2] = v.z - piv[2]; }
      const geo = o.geometry.clone(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.computeBoundingSphere(); geo.computeBoundingBox();
      const zone = nom.startsWith('toile') || /^(palette|mat_|volet)/.test(nom) ? 'bouclier' : /^(satellite|antenne|solaire)/.test(nom) ? 'antenne' : 'miroir';
      if (nom === 'toile') { for (let k = 0; k < 5; k++) { const m = new T.Mesh(geo, matToile(k)); m.userData.zone = zone; m.frustumCulled = false; m.userData.k = k; gr.add(m); if (k === 4) viser.push(m); } continue; }
      const m = new T.Mesh(geo, nom.startsWith('miroir') && o.material.name === 'or' ? gr.userData.mat : matiere(o.material.name)); m.userData.zone = zone; gr.add(m); viser.push(m);
    }
    // D'où vient chaque pièce au début du montage
    Object.entries(O).forEach(([n, g], i) => { const a = i * 2.4, r = n.startsWith('miroir') ? 9 : 15; g.userData.loin = n.startsWith('miroir') ? [Math.cos(a) * r * 0.6, 13 + (i % 5) * 2, Math.sin(a) * r * 0.6] : [Math.cos(a) * r, Math.sin(a) * r * 0.7, (i % 2 ? 1 : -1) * 9]; g.userData.rot = [(i % 3 - 1) * 2.2, (i % 4 - 1.5) * 1.6, (i % 5 - 2) * 1.3]; });
    monter(0);
  };
  const arrive = (nom, d0, dur = 0.12) => { const g = O[nom]; if (!g) return 1; const k = pose1((V.m - d0) / dur), u = 1 - k; g.visible = k > 0.001; const { p, loin, rot } = g.userData; g.position.set(p[0] + loin[0] * u, p[1] + loin[1] * u, p[2] + loin[2] * u); g.rotation.set(rot[0] * u, rot[1] * u, rot[2] * u); return k; };
  const penche = Array.from({ length: 18 }, () => [0, 0, 0]); // x, z, éclat : utilisés par le jeu
  function monter() {
    const o = {}; for (const k in OUVRE) o[k] = doux((V.m - OUVRE[k][0]) / OUVRE[k][1]);
    for (const n of ['satellite', 'antenne', 'tour', 'dos', 'aile_g', 'aile_d', 'palette_av', 'palette_ar', 'volet', 'toile', 'secondaire']) arrive(n, ARRIVE[n]); arrive('mat_g', ARRIVE.mats); arrive('mat_d', ARRIVE.mats); arrive('solaire_1', ARRIVE.solaire);
    O.solaire_1.rotation.x += (1 - o.solaire) * PI * 0.5; for (let i = 2; i <= 5; i++) O['solaire_' + i].rotation.x = (1 - o.solaire) * PI * 0.985 * (i % 2 ? 1 : -1);
    const f = (1 - o.palettes) * PI / 2; O.palette_av.rotation.x += f; O.palette_ar.rotation.x -= f; O.volet.visible = o.palettes > 0.98; uT.pal.value = o.palettes; uT.mats.value = o.mats; uT.tens.value = o.tension;
    for (const n of ['mat_g', 'mat_d']) O[n].scale.x = 0.2 + 0.8 * o.mats; O.palette_av.scale.x = O.palette_ar.scale.x = 0.45 + 0.55 * o.mats;
    haut.position.z = -1.2 * (1 - o.tour); O.secondaire.scale.y = 0.14 + 0.86 * o.secondaire; O.aile_g.rotation.z += (1 - o.aile_g) * PI * 0.53; O.aile_d.rotation.z -= (1 - o.aile_d) * PI * 0.53;
    miroirs.forEach((g, i) => { arrive('miroir_' + String(i + 1).padStart(2, '0'), 0.33 + i * 0.0095, 0.055); g.rotation.x += penche[i][0]; g.rotation.z += penche[i][1]; g.userData.mat.emissiveIntensity = penche[i][2]; });
  }

  /* --- Galaxie : 60 000 étoiles rangées en spirale, plus des nuages roses où naissent les étoiles --- */
  const uG = { t: { value: 0 }, dpr: { value: 1 }, f: { value: 0 }, ne: { value: 0 }, h: { value: 800 } };
  const galaxie = (() => { const n = grand() ? 80000 : 60000, p = new Float32Array(n * 3), c = new Float32Array(n * 3), t = new Float32Array(n), gau = () => (alea() + alea() + alea() + alea() - 2) * 0.9, k = new T.Color(), k2 = new T.Color();
    for (let i = 0; i < n; i++) { const type = alea(); let r, a, z, s = 0.05 + 0.07 * alea() ** 3;
      if (type < 0.2) { r = Math.abs(gau()) * 1.5; a = alea() * PI * 2; z = gau() * 0.55 * Math.exp(-r * 0.5); k.set('#ffd59a').lerp(k2.set('#ffb46a'), alea()); s *= 0.8; }
      else { r = 0.9 + 9.6 * alea() ** 0.75; const bras = Math.floor(alea() * 2), e = type < 0.72 ? gau() * (0.34 + 0.035 * r) + 0.22 * Math.sin(r * 5.1) * alea() : gau() * 1.7; a = bras * PI + Math.log(r / 0.8) / 0.32 + e; z = gau() * 0.11; k.set(type < 0.4 ? '#9fc0ff' : '#dfe6ff').lerp(k2.set('#ffcf9a'), Math.max(0, 0.8 - r * 0.13)); if (type > 0.705 && type < 0.72) { k.set('#ff6f86'); s = 0.12 + 0.22 * alea() ** 2; } if (type > 0.3 && type < 0.303) { k.set('#ffffff'); s = 0.3; } }
      p.set([r * Math.cos(a), r * Math.sin(a), z], i * 3); k.multiplyScalar(type > 0.705 && type < 0.72 ? 0.2 : 0.3 + 0.55 * alea() ** 3).toArray(c, i * 3); t[i] = s; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('s', new T.BufferAttribute(t, 1));
    const pts = new T.Points(g, new T.ShaderMaterial({ ...RONDS, uniforms: uG, vertexShader: `attribute float s;attribute vec3 color;varying vec3 c;uniform float t,dpr,ne,h;void main(){float r=length(position.xy);float a=t*.16/(.7+r*.25)+(1.-ne)*(7./(1.+r*.35));float co=cos(a),si=sin(a);vec3 p=vec3(mat2(co,si,-si,co)*position.xy*mix(.04,1.,ne),position.z*mix(5.,1.,ne));vec4 m=modelViewMatrix*vec4(p,1.);c=color;float px=s*h/-m.z;gl_PointSize=clamp(px,1.3*dpr,40.*dpr);c*=min(1.,px/(1.3*dpr))*smoothstep(.4,2.5,-m.z);gl_Position=projectionMatrix*m;}`, fragmentShader: 'varying vec3 c;uniform float f;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*f*max(0.,exp(-r*r*3.)-.05),1.);}' })); pts.frustumCulled = false;
    const lueur = new T.Mesh(new T.PlaneGeometry(26, 26), new T.ShaderMaterial({ ...RONDS, side: T.DoubleSide, uniforms: uG, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform float f,ne,t;${BRUIT}void main(){float r=length(v),a=atan(v.y,v.x)-t*.05;float s=.5+.5*cos(2.*(a-log(max(r,.2)/.8)/.32));float n=fbm(vec3(v*.7,2.));vec3 c=vec3(1.,.72,.42)*exp(-r*.95)*.6+vec3(.26,.34,.62)*exp(-r*.3)*s*s*n*.42;c*=1.-.6*smoothstep(.5,.75,fbm(vec3(v*1.3,8.)))*smoothstep(.5,2.,r);gl_FragColor=vec4(c*f*ne*smoothstep(12.5,8.,r),1.);}` }));
    const o = new T.Group(); o.add(pts, lueur); o.rotation.set(0.25, 0.12, 0); o.visible = false; scene.add(o); return o; })();
  /* --- Étoile (et Soleil) --- */
  const uE = { t: { value: 0 }, c: { value: new T.Color('#ffb060') }, f: { value: 0 } }, etoile = new T.Group(); etoile.visible = false; scene.add(etoile);
  etoile.add(new T.Mesh(new T.SphereGeometry(3, 96, 64), new T.ShaderMaterial({ uniforms: uE, vertexShader: 'varying vec3 p,n,w;void main(){p=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);w=-normalize(m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec3 p,n,w;uniform float t,f;uniform vec3 c;${BRUIT}void main(){vec3 q=p*1.5;float a=fbm(q+vec3(0.,0.,t*.09)+fbm(q*1.8-t*.05)*1.4),g=n3(p*13.+t*.3)*.5+n3(p*27.-t*.2)*.5;float mu=max(0.,dot(normalize(n),w));float l=.32+.68*pow(mu,.55);float ta=smoothstep(.2,.34,a);vec3 k=mix(c*c*.55,c*1.05,smoothstep(.2,.85,a)*.6+g*.5);k=mix(k*.35,k,ta);k+=c*smoothstep(.62,.8,a)*.9;k+=c*pow(1.-mu,3.)*.5;gl_FragColor=vec4(k*l*f*1.15,1.);}` })));
  const couronne = new T.Mesh(new T.PlaneGeometry(26, 26), new T.ShaderMaterial({ ...RONDS, uniforms: uE, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));}', fragmentShader: `varying vec2 v;uniform float t,f;uniform vec3 c;${BRUIT}void main(){float r=length(v);if(r<2.9)discard;vec2 d=v/r;float n=fbm(vec3(d*2.6,r*.35-t*.12));float fi=fbm(vec3(d*9.,r*.2-t*.08));float a=exp(-(r-3.)*(1.5-n*.9))*(.35+.9*fi)*.75+exp(-(r-3.)*.42)*.1;gl_FragColor=vec4(c*a*f*smoothstep(13.,8.,r),1.);}` })); couronne.frustumCulled = false; etoile.add(couronne);
  /* --- Terre : vue de Webb, le Soleil est derrière elle --- */
  const uW = { t: { value: null }, s: { value: new T.Vector3(-0.55, 0.25, -0.8).normalize() }, f: { value: 1 } }; new T.TextureLoader().load('modele/terre.webp', x => { x.colorSpace = T.SRGBColorSpace; uW.t.value = x; });
  const terre = new T.Group(); terre.visible = false; scene.add(terre);
  const globe = new T.Mesh(new T.SphereGeometry(3, 96, 64), new T.ShaderMaterial({ uniforms: uW, vertexShader: 'varying vec2 v;varying vec3 n,w;void main(){v=uv;n=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);w=normalize(cameraPosition-m.xyz);gl_Position=projectionMatrix*viewMatrix*m;}', fragmentShader: 'uniform sampler2D t;uniform vec3 s;uniform float f;varying vec2 v;varying vec3 n,w;void main(){float d=dot(n,s),j=smoothstep(-.12,.35,d);vec3 c=texture2D(t,v).rgb;float r=pow(1.-max(0.,dot(n,w)),3.);vec3 k=c*(j*2.1+.03)+vec3(.25,.5,1.)*r*(j*1.5+.05)+vec3(1.,.4,.15)*smoothstep(.14,0.,abs(d-.04))*.008;gl_FragColor=vec4(k*f,1.);}' })); globe.rotation.x = PI / 2; const axe = new T.Group(); axe.add(globe); terre.add(axe);
  const air = new T.Mesh(new T.SphereGeometry(3.16, 64, 48), new T.ShaderMaterial({ ...RONDS, side: T.BackSide, uniforms: uW, vertexShader: 'varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);w=normalize(cameraPosition-m.xyz);gl_Position=projectionMatrix*viewMatrix*m;}', fragmentShader: 'uniform vec3 s;uniform float f;varying vec3 n,w;void main(){float r=pow(max(0.,-dot(n,w))*2.6,3.);gl_FragColor=vec4(vec3(.25,.52,1.)*min(r,1.2)*smoothstep(-.35,.5,dot(n,s))*f,1.);}' })); terre.add(air);
  const lune = new T.Mesh(new T.SphereGeometry(0.42, 32, 24), new T.MeshStandardMaterial({ color: '#9a9691', roughness: 1, metalness: 0, envMapIntensity: 0 })); lune.position.set(-4.4, -2, 3.6); terre.add(lune);

  /* --- Image --- */
  const cible = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), compo = new T.EffectComposer(rendu, cible); compo.addPass(new T.RenderPass(scene, cam)); const halo = new T.UnrealBloomPass(new T.Vector2(4, 4), 0.16, 0.55, 1.1); compo.addPass(halo); compo.addPass(new T.OutputPass());
  const pose = { yaw: 0.7, pitch: 0.2, r: 9, x: 0, y: 0, z: 2, haut: 0.12 }, main = { yaw: 0, pitch: 0 }, etat = { lieu: 'webb', retour: true, exp: 1, trait: 0, terreLoin: 0, fige: false, rondes: 1, dist: 10 };
  let ratio = Math.min(devicePixelRatio, 2), L = 0, Ht = 0, direct = false, verifie = false, essais = 0, debut = 0, actif = true, avant = 0, vus = 0, lents = 0;
  const taille = () => { const l = canvas.clientWidth, h = canvas.clientHeight; if (l === L && h === Ht) return; L = l; Ht = h; if (!l || !h) return; cam.aspect = l / h; rendu.setPixelRatio(ratio); rendu.setSize(l, h, false); compo.setPixelRatio(ratio); compo.setSize(l, h); etoiles.material.uniforms.dpr.value = uG.dpr.value = ratio; uG.h.value = h * ratio / (2 * Math.tan(cam.fov * PI / 360)); };
  const verifier = t => { if (!debut) debut = t; if (++essais % 4) return; const g = rendu.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * Math.floor(h * 0.4) * 4); g.readPixels(0, Math.floor(h * (grand() ? 0.3 : 0.45)), w, Math.floor(h * 0.4), g.RGBA, g.UNSIGNED_BYTE, px); let ma = 0; for (let i = 0; i < px.length; i += 16) ma = Math.max(ma, px[i]); if (ma > 60) { verifie = true; surPret(); } else if (essais > 40 && t - debut > 3) { if (!direct) { direct = true; essais = 0; debut = 0; } else { verifie = true; surEchec('image noire'); } } };
  canvas.addEventListener('webglcontextlost', () => { actif = false; surEchec('mémoire'); });
  const vise = new T.Vector3();
  const image = t => {
    if (!actif || document.hidden) { avant = t; return; } const brut = t - avant, dt = Math.min(0.1, brut); avant = t; taille(); if (!L) return;
    if (brut < 0.4 && ++vus > 40) { lents = Math.max(0, lents + (brut > 0.045 ? 1 : -0.5)); if (lents > 25) { lents = 0; if (ratio > 1.5) { ratio = 1.5; L = 0; } else if (halo.enabled) halo.enabled = false; else if (ratio > 1) { ratio = 1; L = 0; } } }
    const w = etat.lieu === 'webb'; webb.visible = w; galaxie.visible = etat.lieu === 'galaxie'; etoile.visible = etat.lieu === 'etoile'; terre.visible = etat.lieu === 'terre' || (w && etat.terreLoin > 0); traits.visible = etat.trait > 0.01;
    if (w) monter(); const v = calme ? 0 : t; uG.t.value = v; uE.t.value = v; globe.rotation.y = v * 0.03; TR.k.value = etat.trait; TR.av.value += dt * 90 * etat.trait;
    if (etat.lieu === 'terre') { terre.position.set(0, 0, 0); terre.scale.setScalar(1); uW.f.value = etat.exp; } else { terre.position.set(-33, 24, -62); terre.scale.setScalar(2.6 * Math.max(0.001, etat.terreLoin)); uW.f.value = etat.terreLoin; }
    scene.environmentIntensity = etat.exp; soleil.intensity = 2.4 * etat.exp; cle.intensity = 0.4 * etat.exp; scene.backgroundIntensity = 0.35 + 0.65 * etat.rondes; etoiles.material.uniforms.f.value = etat.rondes;
    if (etat.retour) { const k = Math.min(1, dt * 1.6); main.yaw -= main.yaw * k; main.pitch -= main.pitch * k; }
    const tan = Math.tan(cam.fov * PI / 360), d = etat.dist = grand() ? pose.r / (tan * 0.8) : Math.max(pose.r / (tan * cam.aspect), pose.r / (tan * 0.58)), va = calme || etat.fige ? 0 : 1, y = pose.yaw + main.yaw + va * 0.06 * Math.sin(t * 0.21), p = Math.max(-1.5, Math.min(1.5, pose.pitch + main.pitch + va * 0.025 * Math.sin(t * 0.33)));
    vise.set(pose.x, pose.y, pose.z); cam.position.set(vise.x + d * Math.sin(y) * Math.cos(p), vise.y + d * Math.cos(y) * Math.cos(p), vise.z + d * Math.sin(p)); cam.lookAt(vise); cam.near = Math.max(0.05, d * 0.02);
    if (grand()) cam.setViewOffset(L, Ht, -L * 0.18, 0, L, Ht); else cam.setViewOffset(L, Ht, 0, Ht * pose.haut, L, Ht); cam.updateProjectionMatrix();
    if (direct) rendu.render(scene, cam); else compo.render(); if (!verifie) verifier(t);
  };
  /* --- Doigt : tourner, ou toucher une pièce --- */
  let geste = null; const rayon = new T.Raycaster();
  canvas.addEventListener('pointerdown', e => { if (e.button) return; canvas.setPointerCapture(e.pointerId); geste = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; });
  canvas.addEventListener('pointermove', e => { if (geste?.id !== e.pointerId || etat.fige) return; const dx = e.clientX - geste.x, dy = e.clientY - geste.y; geste.x = e.clientX; geste.y = e.clientY; geste.d += Math.hypot(dx, dy); if (geste.d > 7) { etat.retour = false; main.yaw -= dx * 0.007; main.pitch = Math.max(-1.3, Math.min(1.3, main.pitch + dy * 0.006)); } });
  const fin = e => { if (geste?.id !== e.pointerId) return; const g = geste; geste = null; if (e.type !== 'pointerup' || g.d > 7) return; if (etat.lieu !== 'webb') return surToucher(null); rayon.setFromCamera(new T.Vector2(e.clientX / L * 2 - 1, 1 - e.clientY / Ht * 2), cam); const t = rayon.intersectObjects(viser, false)[0]; surToucher(t ? t.object.userData.zone : null); };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  const ec = new T.Vector3(); return { charger, image, pose, main, etat, V, penche, uG, uE, TR, projeter(x, y, z) { ec.set(x, y, z).project(cam); return [(ec.x + 1) / 2 * L, (1 - ec.y) / 2 * Ht]; }, miroirs, arreter() { actif = false; } };
}
return { creer };
})();
