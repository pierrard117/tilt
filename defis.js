// Les 5 défis. Chacun remplit `boite` et appelle fin({ note, texte, detail }) ; note : plus c'est grand, mieux c'est.
// Il renvoie une fonction qui arrête tout si on quitte en cours de route.
const DEFIS = (() => {
  const el = (tag, props = {}, ...enfants) => { const e = Object.assign(document.createElement(tag), props); e.append(...enfants); return e; };
  const hasard = n => Math.floor(Math.random() * n);
  const melanger = t => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = hasard(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pastilles = n => { const p = el('div', { className: 'pastilles' }); for (let i = 0; i < n; i++) p.append(el('i')); return p; };
  // Écran de départ commun : consigne + bouton
  const depart = (boite, consigne, go) => {
    const b = el('button', { type: 'button', className: 'bouton', textContent: 'C’est parti' });
    boite.replaceChildren(el('p', { textContent: consigne }), b); b.onclick = go; b.focus();
  };

  function mouvement(boite, fin) {
    let minuteur, t0 = 0, etat = 'pause'; const temps = [];
    const pad = el('button', { type: 'button', className: 'pad' }), p = pastilles(3);
    const attendre = () => { etat = 'attente'; pad.className = 'pad'; pad.textContent = 'Attends le blanc'; minuteur = setTimeout(() => { pad.className = 'pad go'; pad.textContent = 'Touche !'; etat = 'go'; requestAnimationFrame(() => t0 = performance.now()); }, 1300 + Math.random() * 2400); };
    const appui = e => {
      const t = performance.now();
      if (e.type === 'keydown' && (e.repeat || (e.key !== ' ' && e.key !== 'Enter'))) return;
      e.preventDefault();
      if (etat === 'attente') { clearTimeout(minuteur); etat = 'pause'; pad.className = 'pad tot'; pad.textContent = 'Trop tôt'; minuteur = setTimeout(attendre, 1100); }
      else if (etat === 'go' && t0) {
        temps.push(Math.round(t - t0)); t0 = 0; etat = 'pause'; p.children[temps.length - 1].className = 'ok'; pad.className = 'pad'; pad.textContent = `${temps[temps.length - 1]} ms`;
        minuteur = setTimeout(() => {
          if (temps.length < 3) return attendre();
          const m = [...temps].sort((a, b) => a - b)[1];
          fin({ note: -m, texte: `${m} ms`, detail: 'Ton temps du milieu sur trois essais' });
        }, 900);
      }
    };
    pad.addEventListener('pointerdown', appui); pad.addEventListener('keydown', appui);
    depart(boite, 'Dès que le carré devient blanc, touche-le. Trois essais.', () => { boite.replaceChildren(p, pad); pad.focus(); attendre(); });
    return () => clearTimeout(minuteur);
  }

  function vue(boite, fin) {
    const N = 12, p = pastilles(N), consigne = el('p', { textContent: 'Une case est plus claire. Touche-la.' }), g = el('div', { className: 'grille' });
    let n = 0, minuteur;
    const tour = () => {
      const c = n < 3 ? 3 : n < 7 ? 4 : 5, bon = hasard(c * c), base = 38, ecart = 16 * 0.79 ** n;
      g.style.gridTemplateColumns = `repeat(${c},minmax(0,1fr))`;
      g.replaceChildren(...Array.from({ length: c * c }, (_, i) => {
        const b = el('button', { type: 'button' }); b.setAttribute('aria-label', `Case ${i + 1}`);
        b.style.background = `hsl(6 85% ${i === bon ? base + ecart : base}%)`;
        b.onclick = () => {
          const ok = i === bon; p.children[n].className = ok ? 'ok' : 'non';
          if (ok && ++n < N) return tour();
          g.querySelectorAll('button').forEach(x => x.disabled = true); g.children[bon].style.outline = '4px solid #fff';
          minuteur = setTimeout(() => fin({ note: n, texte: `${n} sur ${N}`, detail: 'Niveaux passés avant l’erreur' }), ok ? 300 : 1100);
        };
        return b;
      }));
    };
    depart(boite, 'Une case est plus claire que les autres. L’écart rétrécit à chaque niveau, et la première erreur arrête tout.', () => { boite.replaceChildren(p, consigne, g); tour(); });
    return () => clearTimeout(minuteur);
  }

  function ouie(boite, fin) {
    const ECARTS = [200, 100, 50, 30, 18, 10, 6], p = pastilles(ECARTS.length); // en centièmes de demi-ton
    let n = 0, minuteur, ctx, haut;
    const note = (f, t) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.25, t + 0.03); v.gain.setValueAtTime(0.25, t + 0.42); v.gain.linearRampToValueAtTime(0, t + 0.5); o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + 0.55); };
    let f1, f2;
    const q = el('p', { textContent: 'La deuxième note est…' }), bas = el('button', { type: 'button', textContent: 'Plus grave' }), sup = el('button', { type: 'button', textContent: 'Plus aiguë' }), encore = el('button', { type: 'button', className: 'lien', textContent: 'Réécouter' });
    const jouer = () => { const t = ctx.currentTime + 0.15; note(f1, t); note(f2, t + 0.75); bas.disabled = sup.disabled = encore.disabled = true; clearTimeout(minuteur); minuteur = setTimeout(() => bas.disabled = sup.disabled = encore.disabled = false, 1300); };
    const tour = () => { haut = Math.random() < 0.5; f1 = 380 + Math.random() * 140; f2 = f1 * 2 ** ((haut ? 1 : -1) * ECARTS[n] / 1200); jouer(); };
    const repondre = choix => {
      const ok = choix === haut; p.children[n].className = ok ? 'ok' : 'non'; if (ok) n++;
      if (ok && n < ECARTS.length) { bas.disabled = sup.disabled = encore.disabled = true; minuteur = setTimeout(tour, 500); return; }
      bas.disabled = sup.disabled = encore.disabled = true;
      minuteur = setTimeout(() => fin({ note: n, texte: `${n} sur ${ECARTS.length}`, detail: n ? `Plus petit écart entendu : ${ECARTS[n - 1]} % d’un demi-ton` : 'Réessaie avec des écouteurs' }), 700);
    };
    bas.onclick = () => repondre(false); sup.onclick = () => repondre(true); encore.onclick = jouer;
    depart(boite, 'Tu entends deux notes. La deuxième est-elle plus grave ou plus aiguë ? Monte le son et coupe le mode silencieux.', () => {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
      boite.replaceChildren(p, q, el('div', { className: 'deux' }, bas, sup), encore); tour();
    });
    return () => { clearTimeout(minuteur); ctx?.close(); };
  }

  function langage(boite, fin) {
    const VRAIS = ['esperluette', 'palimpseste', 'billevesée', 'escarcelle', 'galimatias', 'turlupiner', 'margoulin', 'calembredaine'], FAUX = ['ploutarde', 'navistole', 'fourpillon', 'grelimace', 'bascouler', 'tramousse', 'esclaribon', 'vermiculon'];
    const liste = melanger([...melanger(VRAIS).slice(0, 5).map(m => [m, true]), ...melanger(FAUX).slice(0, 5).map(m => [m, false])]);
    const p = pastilles(10), mot = el('p', { className: 'gros' }), oui = el('button', { type: 'button', textContent: 'Il existe' }), non = el('button', { type: 'button', textContent: 'Inventé' }), info = el('p');
    mot.style.fontSize = 'clamp(48px,13vw,96px)'; info.setAttribute('role', 'status');
    let i = 0, bons = 0, minuteur;
    const tour = () => { mot.textContent = liste[i][0]; info.textContent = '\u00a0'; oui.disabled = non.disabled = false; minuteur = setTimeout(() => repondre(null), 4000); };
    const repondre = r => {
      clearTimeout(minuteur); const ok = r === liste[i][1]; if (ok) bons++; p.children[i].className = ok ? 'ok' : 'non'; oui.disabled = non.disabled = true;
      info.textContent = (r === null ? 'Trop tard. ' : ok ? 'Oui. ' : 'Raté. ') + (liste[i][1] ? 'Ce mot est dans le dictionnaire.' : 'Ce mot n’existe pas.');
      minuteur = setTimeout(() => ++i < 10 ? tour() : fin({ note: bons, texte: `${bons} sur 10`, detail: 'Mots bien classés' }), 1000);
    };
    oui.onclick = () => repondre(true); non.onclick = () => repondre(false);
    depart(boite, 'Dix mots, quatre secondes chacun. Dis s’il existe ou s’il est inventé.', () => { boite.replaceChildren(p, mot, el('div', { className: 'deux' }, oui, non), info); tour(); });
    return () => clearTimeout(minuteur);
  }

  function decision(boite, fin) {
    const C = [['Rouge', '#ff4030'], ['Bleu', '#5c8dff'], ['Jaune', '#ffd500'], ['Vert', '#1fd06a']];
    const p = pastilles(12), mot = el('p', { className: 'gros' }), rep = el('div', { className: 'deux' }), temps = []; let i = 0, bons = 0, t0, bon = -1, minuteur;
    const tour = () => { let e; do e = hasard(4); while (e === bon); bon = e; const autre = (bon + 1 + hasard(3)) % 4; mot.textContent = C[Math.random() < 0.75 ? autre : bon][0]; mot.style.color = C[bon][1]; t0 = performance.now(); };
    C.forEach(([nom], k) => rep.append(el('button', { type: 'button', textContent: nom, onclick: () => {
      if (i >= 12) return; const ok = k === bon; p.children[i].className = ok ? 'ok' : 'non'; if (ok) { bons++; temps.push(performance.now() - t0); }
      if (++i < 12) return tour();
      const m = temps.length ? Math.round(temps.reduce((a, b) => a + b) / temps.length) : 0;
      minuteur = setTimeout(() => fin({ note: bons * 1e5 - m, texte: `${bons} sur 12`, detail: m ? `${m} ms en moyenne par bonne réponse` : '' }), 400);
    } })));
    depart(boite, 'Touche la couleur de l’encre, pas le mot que tu lis. Le plus vite possible, douze fois.', () => { boite.replaceChildren(p, mot, rep); tour(); });
    return () => clearTimeout(minuteur);
  }
  return { vue, ouie, mouvement, langage, decision };
})();
