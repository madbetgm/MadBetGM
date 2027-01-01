// Couleurs et historique propres à chaque crash. AviaD garde le style d'origine.
(() => {
  // [<2x, 2–10x, >=10x] puis la couleur du texte sur chacune ; forme du coefficient.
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
  // Mise en page de l'historique : @ = préfixe du jeu.
  const L = {
    jetav: `@#tiles{display:block;background:#0a0c10;border:2px solid #3a3f4b;border-radius:8px;padding:6px}@#tiles .round{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:100%;margin:3px 0;padding:10px 14px;font-family:monospace;letter-spacing:1px}`,
    skyme: `@#tiles{display:grid;grid-template-columns:1fr 1fr;gap:14px 10px}@#tiles .round{padding:16px 8px;border-radius:40px 40px 18px 18px}@#tiles .round:nth-child(even){transform:translateY(8px)}`,
    oriz: `@#tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding-bottom:30px}@#tiles .round{min-height:92px;padding:8px 4px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}@#tiles .round:nth-child(3n+2){transform:translateY(22px)}`,
    protex: `@#tiles{display:block}@#tiles .round{display:grid;grid-template-columns:1fr auto 1fr;width:100%;margin:6px 0;padding:12px 12px 16px;clip-path:polygon(0 0,100% 0,100% 72%,96% 100%,4% 100%,0 72%);background:linear-gradient(var(--c1),var(--c1)) left bottom/var(--w) 6px no-repeat,#141a2e!important;color:#f1f3ff!important}@#tiles .round b{color:var(--c1)!important}`,
    splix: `@#tiles{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px}@#tiles .round{width:84px;height:84px;border-radius:50%;padding:4px;box-shadow:0 0 0 3px #0b0f1f,0 0 0 5px var(--c1)}@#tiles .round.mid{width:98px;height:98px}@#tiles .round.hi{width:118px;height:118px}`,
    rocketa: `@#tiles{display:block;border-left:3px dashed #c2410c;margin-left:10px;padding-left:16px}@#tiles .round{position:relative;display:grid;grid-template-columns:auto 1fr auto;gap:10px;width:var(--w);min-width:230px;margin:8px 0;padding:10px 18px;border-radius:4px 50px 50px 4px}@#tiles .round::before{content:"☄";position:absolute;left:-27px;top:50%;translate:0 -50%;color:#fed7aa;font-size:18px}`,
    balona: `@#tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:26px 8px;align-items:end;padding-bottom:24px}@#tiles .round{position:relative;min-height:96px;border-radius:50% 50% 48% 48%;margin-bottom:var(--up);padding:6px 2px}@#tiles .round::after{content:"";position:absolute;top:100%;left:50%;width:1px;height:18px;background:#fbcfe8}`,
    helika: `@#tiles{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:10px;font-family:monospace;border:1px solid #84cc16;border-radius:14px;background:repeating-radial-gradient(circle,#06140c 0 38px,#1d4d2b 39px 40px)}@#tiles .round{border-radius:2px;padding:8px;border:1px solid #ffffff55}@#tiles .round b{font-size:20px}`,
    kintana: `@#tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:12px;border-radius:18px;background:radial-gradient(#fff9 1px,#0000 1.5px) 0 0/37px 41px,#070a1c}@#tiles .round{padding:16px 4px;clip-path:polygon(50% 0,62% 10%,100% 12%,92% 50%,100% 88%,62% 90%,50% 100%,38% 90%,0 88%,8% 50%,0 12%,38% 10%)}@#tiles .round.hi{filter:drop-shadow(0 0 8px #facc15)}`
  };
  let css = '';
  for (const [g, [bg, ink, shape]] of Object.entries(T)) {
    const p = `html body[data-game=${g}] `, b = bg.split(' '), i = ink.split(' ');
    ['low', 'mid', 'hi'].forEach((t, n) => {
      const sel = t === 'low' ? ':not(.mid):not(.hi)' : '.' + t;
      css += `${p}#hist span${sel}{background:${b[n]}!important;color:${i[n]}!important}${p}#tiles .round.${t}{--c1:${b[n]};background:${b[n]};color:${i[n]};border:0}${p}#tiles .round.${t} *{color:inherit}${p}#chart i.${t}{background:${b[n]}!important}`;
    });
    css += `${p}#hist span{border:0!important;box-shadow:none!important;${shape}}${p}#hist small{color:inherit!important}${p}#tiles .round{cursor:pointer;text-align:center}` + L[g].replaceAll('@', p);
  }
  const s = document.createElement('style'); s.textContent = css; document.head.append(s);
})();
