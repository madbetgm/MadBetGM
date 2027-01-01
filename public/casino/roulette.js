// Roulette américaine : roue dans l'ordre réel, bille et tapis. Le résultat vient toujours de jeux.js / du serveur.
(() => {
const ORDER = ['0','28','9','26','30','11','7','20','32','17','5','22','34','15','3','24','36','13','1','00','27','10','25','29','12','8','19','31','18','6','21','33','16','4','23','35','14','2'];
const RED = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const TAU = Math.PI * 2, STEP = TAU / 38, mod = a => (a % TAU + TAU) % TAU;
const color = s => s === '0' || s === '00' ? '#0d8a4a' : RED.includes(+s) ? '#b9142f' : '#121218';
let angle = 0, ball = null, raf = 0, ctx, out;
const circle = (r, fill, stroke, w = 1) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } };
const grad = (a, b, r0, r1) => { const g = ctx.createRadialGradient(0, 0, r0, 0, 0, r1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
function draw(win) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 640, 640); ctx.translate(320, 320);
  circle(316, grad('#8a4b1f', '#2c1206', 270, 316), '#d9a33c', 5);       // bois
  circle(282, grad('#1d0d05', '#4a2610', 240, 282), '#d9a33c', 3);       // piste de la bille
  ctx.save(); ctx.rotate(angle);
  ORDER.forEach((s, i) => {
    const a = i * STEP - Math.PI / 2 - STEP / 2;
    ctx.beginPath(); ctx.arc(0, 0, 250, a, a + STEP); ctx.arc(0, 0, 165, a + STEP, a, true); ctx.closePath();
    ctx.fillStyle = color(s); ctx.fill(); ctx.strokeStyle = '#e8c36a'; ctx.lineWidth = 1.5; ctx.stroke();
    if (win === s) { ctx.fillStyle = '#ffe27a66'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#ffe27a'; ctx.stroke(); }
    ctx.save(); ctx.rotate(i * STEP); ctx.fillStyle = '#fff'; ctx.font = '800 22px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, -231); ctx.restore();
  });
  circle(205, null, '#e8c36a', 3); circle(165, grad('#6b3a17', '#2a1206', 20, 165), '#e8c36a', 4);
  for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillStyle = '#e8c36a'; ctx.fillRect(-5, -120, 10, 120); ctx.beginPath(); ctx.arc(0, -120, 13, 0, TAU); ctx.fill(); }
  circle(34, grad('#fff2bd', '#a87418', 2, 34));
  ctx.restore();
  if (ball) {
    const x = Math.sin(ball.a) * ball.r, y = -Math.cos(ball.a) * ball.r;
    ctx.beginPath(); ctx.arc(x + 3, y + 4, 11, 0, TAU); ctx.fillStyle = '#0007'; ctx.fill();
    const g = ctx.createRadialGradient(x - 4, y - 4, 1, x, y, 11); g.addColorStop(0, '#fff'); g.addColorStop(1, '#b9bccb');
    ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fillStyle = g; ctx.fill();
  }
}
const css = document.createElement('style');
css.textContent = `
#jeu[data-g=rus] #stage{display:block;min-height:0;padding:8px;border:0;background:none;box-shadow:none}
.rw{display:block;width:min(100%,340px,46vh);margin:0 auto;aspect-ratio:1}
.rn{height:34px;margin-top:6px;display:flex;justify-content:center;align-items:center;gap:8px;font-weight:800}
.rn b{min-width:44px;height:34px;display:grid;place-items:center;border-radius:8px;font-size:20px;border:1px solid #e8c36a}
#jeu #jg.tbl{display:grid;grid-template-columns:.8fr .8fr repeat(6,minmax(0,1fr));grid-auto-rows:36px;gap:2px;padding:8px;border-radius:16px;background:#0b5c36;border:3px solid #d9a33c}
#jeu #jg.tbl button{position:relative;min-width:0;padding:0;margin:0;border-radius:3px;border:1px solid #e9f5ee99;background:transparent;color:#fff;font-weight:800}
#jeu #jg.tbl button[data-c=r]{background:#b9142f}#jeu #jg.tbl button[data-c=n]{background:#121218}#jeu #jg.tbl button[data-c=v]{background:#0d8a4a}
#jeu #jg.tbl button[data-side]{writing-mode:vertical-rl;font-size:12px}
#jeu #jg.tbl button.s{outline:3px solid #ffe27a;outline-offset:-3px;z-index:1}
#jeu #jg.tbl button.s::after{content:'';position:absolute;right:2px;top:2px;width:14px;height:14px;border-radius:50%;background:#f2c45a;border:3px dashed #7a4d05;writing-mode:horizontal-tb}
#jeu #jg.tbl button.hit{animation:rhit .7s 4 alternate}@keyframes rhit{to{filter:brightness(2);box-shadow:0 0 16px #ffe27a}}
#jeu[data-g=rus] #jp{position:sticky;bottom:8px;z-index:3;box-shadow:0 6px 18px #000c}`;
document.head.append(css);
window.RUS = {
  // Place les boutons existants comme sur un vrai tapis (vertical, adapté au téléphone).
  layout(grid) {
    grid.className = 'tbl';
    const put = (b, col, row, side) => { b.style.gridColumn = col; b.style.gridRow = row; if (side) b.dataset.side = 1; };
    const outside = { '1-18': 0, Pair: 1, Rouge: 2, Noir: 3, Impair: 4, '19-36': 5 };
    for (const b of grid.children) {
      const v = b.dataset.v;
      if (v === '0' || v === '00') { put(b, v === '0' ? '3 / span 3' : '6 / span 3', 1); b.dataset.c = 'v'; }
      else if (/^\d+$/.test(v)) { put(b, `${3 + (v - 1) % 3 * 2} / span 2`, 2 + Math.floor((v - 1) / 3)); b.dataset.c = RED.includes(+v) ? 'r' : 'n'; }
      else if (v in outside) { put(b, '1', `${2 + outside[v] * 2} / span 2`, true); if (v === 'Rouge') b.dataset.c = 'r'; if (v === 'Noir') b.dataset.c = 'n'; }
      else if (v.includes('douzaine')) put(b, '2', `${2 + (parseInt(v) - 1) * 4} / span 4`, true);
      else { put(b, `${3 + (parseInt(v) - 1) * 2} / span 2`, 14); b.textContent = '2:1'; b.setAttribute('aria-label', v); }
    }
  },
  mount(stage) {
    cancelAnimationFrame(raf);
    const c = document.createElement('canvas'); c.className = 'rw'; c.width = c.height = 640; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Roue de roulette américaine');
    out = document.createElement('div'); out.className = 'rn'; out.textContent = 'Faites vos jeux';
    stage.replaceChildren(c, out); ctx = c.getContext('2d'); draw();
  },
  // La roue tourne dans un sens, la bille dans l'autre, ralentit, descend, rebondit puis se loge.
  spin(result, ms = 7000) {
    cancelAnimationFrame(raf);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 400;
    out.textContent = 'Rien ne va plus';
    const pocket = ORDER.indexOf(result) * STEP, a0 = angle, turn = 2.2 * TAU, land = .82;
    // Angle de la bille relatif à la roue : 10 tours en sens inverse, puis exactement la case gagnante.
    const rel0 = ball ? mod(ball.a - a0) : 0, travel = 10 * TAU + mod(rel0 - pocket);
    return new Promise(done => {
      const t0 = performance.now();
      const frame = now => {
        const p = Math.min(1, Math.max(0, (now - t0) / ms)), q = Math.min(1, p / land);
        angle = a0 + turn * (1 - (1 - p) ** 2);
        const rel = rel0 - travel * (1 - (1 - q) ** 2.6);
        const drop = Math.min(1, Math.max(0, (p - .55) / (land - .55)));
        const bounce = p > .66 && p < land + .08 ? Math.abs(Math.sin((p - .66) * 55)) * 20 * Math.max(0, land + .08 - p) / .24 : 0;
        ball = { a: angle + (p >= land ? pocket : rel), r: 266 - (266 - 190) * drop * drop + bounce };
        draw(p === 1 ? result : undefined);
        if (p < 1) return void (raf = requestAnimationFrame(frame));
        angle = mod(angle); ball.a = angle + pocket;
        const n = document.createElement('b'); n.textContent = result; n.style.background = color(result);
        out.replaceChildren(n, document.createTextNode(result === '0' || result === '00' ? 'Vert' : RED.includes(+result) ? 'Rouge' : 'Noir'));
        done();
      };
      raf = requestAnimationFrame(frame);
    });
  }
};
})();
