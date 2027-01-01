// Couleurs propres à chaque crash ; mise en page de l'historique commune à tous.
(() => {
  // [<2x, 2–10x, >=10x] puis la couleur du texte sur chacune ; forme du coefficient en jeu.
  const T = {
    jetav: ['#ffd9a0 #ff9f1a #ff3b30', '#0b1020 #0b1020 #fff', 'clip-path:polygon(14% 0,100% 0,86% 100%,0 100%)'],
    skyme: ['#e0f2fe #38bdf8 #1d4ed8', '#0b1020 #0b1020 #fff', 'border-radius:50px 50px 12px 12px'],
    oriz: ['#99f6e4 #10b981 #a3e635', '#0b1020 #0b1020 #0b1020', 'clip-path:polygon(15% 0,85% 0,100% 50%,85% 100%,15% 100%,0 50%)'],
    protex: ['#cbd5e1 #6366f1 #06b6d4', '#0b1020 #fff #0b1020', 'clip-path:polygon(0 0,100% 0,100% 70%,50% 100%,0 70%);padding-bottom:9px'],
    splix: ['#e9d5ff #a855f7 #d946ef', '#0b1020 #fff #fff', 'border-radius:50% 10px 50% 10px'],
    rocketa: ['#fed7aa #c2410c #be123c', '#0b1020 #fff #fff', 'border-radius:4px 50px 50px 4px'],
    balona: ['#fbcfe8 #f472b6 #f43f5e', '#0b1020 #0b1020 #fff', 'border-radius:50% 50% 45% 45%;padding-top:8px;padding-bottom:8px'],
    helika: ['#d4d4aa #84cc16 #0f766e', '#0b1020 #0b1020 #fff', 'border-radius:2px;font-family:monospace'],
    kintana: ['#fef9c3 #facc15 #b45309', '#0b1020 #0b1020 #fff', 'clip-path:polygon(0 0,40% 8%,50% 0,60% 8%,100% 0,93% 50%,100% 100%,60% 92%,50% 100%,40% 92%,0 100%,7% 50%)']
  };
  let css = '';
  for (const [g, [bg, ink, shape]] of Object.entries(T)) {
    const p = `html body[data-game=${g}] `, b = bg.split(' '), i = ink.split(' ');
    ['low', 'mid', 'hi'].forEach((t, n) => {
      const sel = t === 'low' ? ':not(.mid):not(.hi)' : '.' + t;
      css += `${p}#hist span${sel}{background:${b[n]}!important;color:${i[n]}!important}${p}#tiles .round.${t}{--c1:${b[n]};background:${b[n]};color:${i[n]};border:0}${p}#tiles .round.${t} *{color:inherit}${p}#chart i.${t}{background:${b[n]}!important}`;
    });
    css += `${p}#hist span{border:0!important;box-shadow:none!important;${shape}}${p}#hist small{color:inherit!important}${p}#tiles .round{cursor:pointer;text-align:center}` ;
  }
  // Même format compact pour tous les crashs : petites cases, liste défilante dans son cadre.
  css += `html body[data-game] #stats{grid-template-columns:1fr 1fr;gap:6px}
html body[data-game] #chart{height:52px;margin:6px 0;padding:6px;gap:2px}
html body[data-game] #tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:max-content;gap:6px;margin:6px 0;padding:6px;max-height:44vh;overflow-y:auto;border-radius:12px;background:#0f1224;border:1px solid #ffffff14}
html body[data-game] #tiles .round{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:auto;min-width:0;height:auto;min-height:0;margin:0;padding:5px 2px;border-radius:9px;letter-spacing:0;line-height:1.25}
html body[data-game] #tiles .round b{font-size:13px}
html body[data-game] #tiles .round span{font-size:9px;white-space:nowrap}
html body[data-game] #tiles>p{grid-column:1/-1;margin:8px 0}`;
  const s = document.createElement('style'); s.textContent = css; document.head.append(s);
})();
