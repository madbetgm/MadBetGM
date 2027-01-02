// Demande d'accord avant de prélever une mise.
window.mbAsk = (host, title, total, balance, color) => new Promise(done => {
  const f = n => Number(n).toLocaleString('fr-FR'), ok = balance == null || total <= balance, box = document.createElement('div');
  box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Confirmer la mise');
  box.style.cssText = 'position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:18px;background:#000c';
  const row = (a, b) => '<p style="display:flex;justify-content:space-between;gap:10px;margin:10px 0"><span>' + a + '</span><b>' + b + '</b></p>';
  box.innerHTML = '<div style="width:100%;max-width:340px;padding:20px;border-radius:24px;border:2px solid ' + color + ';background:linear-gradient(160deg,#1d2140,#080a14);box-shadow:0 0 40px ' + color + '66;color:#fff"><h3 style="margin:0;text-align:center;color:' + color + '">' + title + '</h3>' + row('Mise', f(total) + ' MGA') + (balance == null ? '' : row('Solde actuel', f(balance) + ' MGA') + row('Solde après la mise', ok ? f(balance - total) + ' MGA' : 'insuffisant')) + '<div style="display:flex;gap:8px;margin-top:16px"><button data-v="0" style="flex:1">Refuser</button><button data-v="1" style="flex:1;background:#f2c45a;color:#14100a;font-weight:800"' + (ok ? '' : ' disabled') + '>Accepter</button></div></div>';
  const end = v => { box.remove(); host.removeEventListener('close', no); done(v); }, no = () => end(false);
  box.onclick = e => { const b = e.target.closest('button'); if (b) end(b.dataset.v === '1'); };
  host.addEventListener('close', no); host.append(box); box.querySelector('button').focus();
});
(() => {
const P = {"1":[0.0,3.68],"2":[0.0,0.0,15.3],"3":[0.0,0.0,2.21,44.2],"4":[0.0,0.0,1.5,7.5,90.09],"5":[0.0,0.0,0.0,3.39,25.42,508.53],"6":[0.0,0.0,0.0,1.74,6.97,87.16,1743.28],"7":[0.0,0.0,0.0,0.0,4.41,33.09,330.95,6619.04],"8":[0.0,0.0,0.0,0.0,0.0,16.89,126.74,1478.73,16899.82],"9":[0.0,0.0,0.0,0.0,0.0,7.65,47.87,382.97,4787.13,19148.53],"10":[0.0,0.0,0.0,0.0,0.0,3.91,23.47,156.51,1173.88,5869.4,19564.67]};
const LOGO = '<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true"><circle cx="24" cy="26" r="18" fill="#e0324f"/><circle cx="42" cy="40" r="18" fill="#f2c45a"/><circle cx="42" cy="40" r="10" fill="#fff"/><text x="42" y="45" font-size="13" font-weight="900" text-anchor="middle" fill="#14100a">80</text></svg>';
const css = '#keno{position:fixed;inset:0;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;border:0;padding:12px max(12px,calc(50% - 270px));overflow:auto;color:#fdf6e3;background:radial-gradient(circle at 50% 0,#252c4d,#080a14 60%)}#keno button,#keno input{font:inherit;border:1px solid #ffffff22;border-radius:10px;padding:9px;background:#ffffff10;color:inherit}#keno .r{display:flex;gap:6px;margin:8px 0;align-items:center}#keno .r>*{flex:1}#keno .on{background:#f2c45a;color:#14100a;font-weight:800}#kt{font-size:24px;font-weight:900;text-align:right}#kv{position:relative;height:160px;border:2px solid #f2c45a;border-radius:20px;background:#04030c;overflow:hidden}#km{position:relative;height:100%;display:grid;place-items:center;text-align:center;font-weight:900;text-shadow:0 2px 8px #000}#keno .ball{display:inline-grid;place-items:center;width:25px;height:25px;border-radius:50%;font-size:11px;font-weight:800;color:#14100a;background:radial-gradient(circle at 35% 30%,#fff,#f2c45a 55%,#a8721a)}#km .ball{width:82px;height:82px;font-size:34px}#km .now{display:flex;flex-direction:column;align-items:center;gap:8px;animation:kin .45s ease-out}#km .now.hit .ball{box-shadow:0 0 0 5px #5dffa8}@keyframes kin{from{opacity:0;transform:translateY(-14px)}}#ktr{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;min-height:54px;margin:8px 0;justify-items:center}#kg{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px}#keno #kg button{padding:8px 0;font-size:12px}#keno #kg .s{background:#7c4dff}#keno #kg .d{border:2px solid #f2c45a}#keno #kg .s.d{background:#18a55a}#keno h4{margin:16px 0 6px}.line{padding:6px 0;border-bottom:1px solid #ffffff18;font-size:12px}#keno,#keno *{box-sizing:border-box}#keno{overflow-x:hidden;overscroll-behavior:contain;touch-action:pan-y}#keno .r{flex-wrap:wrap}#keno .r>*{min-width:0}#keno #kg button{min-width:0;padding:9px 0}#keno #kq button{padding:8px 0;flex:1 0 17%}#keno #ktr{padding:6px;border-radius:14px;background:#0005}#keno #ktr .ball{width:100%;max-width:28px;height:auto;aspect-ratio:1}#keno .line{background:#ffffff0a;border:1px solid #ffffff14;border-radius:12px;padding:8px;margin:5px 0}#keno h4{color:#f2c45a}#keno .balls{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;margin-top:6px;justify-items:center}#keno .ball.off{background:#ffffff18;color:#c9c3e0}#keno .line small{display:block;margin-top:6px;color:#c9c3e0}#keno .msg{padding:6px 14px;border-radius:14px;background:#04030ccc;font-size:18px;width:max-content;max-width:94%;animation:in .6s}#keno .msg .balls{width:280px!important}.slot{display:grid;place-items:center;width:100%;max-width:28px;aspect-ratio:1;border-radius:50%;border:1px dashed #ffffff30;color:#ffffff45;font-size:9px}#keno .ball.in{animation:kin .35s ease-out}#keno #ktr .ball.hit{background:#5dffa8;box-shadow:0 0 10px #5dffa8}@media(prefers-reduced-motion:reduce){#km .now,#keno .ball.in{animation:none}}@keyframes in{from{transform:scale(.4) rotate(-6deg);opacity:0}}#krb{position:absolute;inset:0;z-index:2;display:flex;gap:18px;align-items:center;justify-content:center;background:radial-gradient(circle,#2b1a5c,#04030c)}#krb[hidden]{display:none}#krb svg{animation:bob .5s infinite alternate}#krb .eye{animation:blink 1s infinite}#krb div{text-align:center}#krb b{display:block;font-size:72px;line-height:1;color:#f2c45a;text-shadow:0 0 24px #f2c45a}@keyframes bob{to{transform:translateY(-8px) rotate(4deg)}}@keyframes blink{50%{opacity:.2}}@media(prefers-reduced-motion:reduce){#keno .msg,#krb svg,#krb .eye{animation:none}}#keno .brand{font:900 20px system-ui;border-bottom:1px solid #f2c45a55;padding-bottom:8px}#keno .brand i{color:#f2c45a;font-style:italic}';
const d = document.createElement('dialog'); d.id = 'keno';
d.innerHTML = '<style>' + css + '</style><div class="brand"><img src="/brand/logo.svg" alt="MadBetMG" style="height:44px;max-width:100%;vertical-align:middle"></div><div class="r">' + LOGO.replace(/72/g, '44') + '<b style="font-size:24px">Keno</b><div id="kt" role="timer"></div><button id="kx" style="flex:0 0 auto">Fermer</button></div><div class="r"><button id="kd">Démo</button><button id="kre">Réel</button></div><p id="kb"></p><h4>Les 3 prochains tirages</h4><div class="r" id="kn"></div><div id="kv"><div id="km">En attente du tirage</div><div id="krb" hidden><svg viewBox="0 0 80 90" width="76" aria-hidden="true"><path d="M40 4v12" stroke="#f2c45a" stroke-width="4"/><circle cx="40" cy="6" r="5" fill="#ff4d7d"/><rect x="8" y="16" width="64" height="46" rx="16" fill="#c9d3ff"/><rect x="16" y="26" width="48" height="24" rx="10" fill="#10152e"/><circle class="eye" cx="30" cy="38" r="6" fill="#38d6ff"/><circle class="eye" cx="50" cy="38" r="6" fill="#38d6ff"/><rect x="20" y="66" width="40" height="22" rx="8" fill="#f2c45a"/></svg><div><small>Prochain tirage dans</small><b></b></div></div></div><div id="ktr"></div><div class="r" id="kq"></div><div id="kg"></div><p id="kp"></p><div class="r"><input id="ks" type="number" value="1000" min="1000" max="100000" aria-label="Mise (MGA)"><button id="ka">Au hasard</button><button id="kc">Effacer</button></div><button id="kj" class="on" style="width:100%">Valider mon ticket</button><div class="r"><button id="k3">Jouer les 3 tirages</button><button id="kl">Reprendre mon dernier ticket</button><button id="ksk">Passer l’animation</button></div><p id="kr" role="status"></p><h4>Numéros les plus sortis</h4><div id="khot"></div><h4>Mes tickets</h4><div id="kmine"></div><h4>Tirages passés</h4><div id="kh"></div><h4>Règles et gains</h4><p class="line">Choisissez 1 à 10 numéros sur 80. À chaque minute, 20 numéros sont tirés. Taux de retour théorique : environ 92 %.</p>';
document.body.append(d);
const q = s => d.querySelector(s), sel = new Set(), fmt = n => Number(n).toLocaleString('fr-FR');
const ball = n => '<span class="ball">' + n + '</span>';
const shuffle = () => { const a = Array.from({ length: 80 }, (_, i) => i + 1); return Array.from({ length: 20 }, () => a.splice(Math.floor(Math.random() * a.length), 1)[0]); };
let demo = !!window.KENO_DEMO, target = 0, skew = 0, shown = 0, busy = false, run = 0;
const fake = { balance: 100000, rounds: {}, bets: [] };
function fakeState() {
  const now = Date.now() / 1000, c = Math.floor(now / 60), history = [];
  for (let no = c; no > c - 8; no--) history.push({ no, draw: fake.rounds[no] ||= shuffle() });
  for (const b of fake.bets) if (b.payout == null && b.no <= c) { const dr = fake.rounds[b.no] ||= shuffle(); b.hits = b.picks.filter(n => dr.includes(n)).length; b.payout = Math.floor(b.stake * P[b.picks.length][b.hits]); fake.balance += b.payout; }
  return { now, history, bets: fake.bets.slice(-10).reverse(), balance: fake.balance };
}
async function rpc(fn, body) {
  if (!token) throw new Error('Connectez-vous pour jouer en Réel.');
  const r = await fetch('https://oxjmimvtnqzwzzgxfgbu.supabase.co/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: 'sb_publishable_MYXR0wBHSJvp9a9vLXZ6LA_izdFuMIP', Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const t = await r.text(), j = t ? JSON.parse(t) : null; if (!r.ok) throw new Error(j?.message || 'Erreur'); return j;
}
function paint(draw = []) {
  [...q('#kg').children].forEach((b, i) => { b.className = (sel.has(i + 1) ? 's ' : '') + (draw.includes(i + 1) ? 'd' : ''); b.setAttribute('aria-pressed', sel.has(i + 1)); });
  q('#kp').textContent = sel.size ? 'Gains : ' + P[sel.size].map((m, k) => m ? k + ' trouvés = x' + m : '').filter(Boolean).join(', ') : 'Choisissez vos numéros.';
}
for (let n = 1; n <= 80; n++) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { sel.has(n) ? sel.delete(n) : sel.size < 10 && sel.add(n); paint(); }; q('#kg').append(b); }
// Plateau du tirage : 20 places, remplies une par une.
const tray = () => { q('#ktr').innerHTML = Array.from({ length: 20 }, (_, i) => '<span class="slot">' + (i + 1) + '</span>').join(''); };
const found = out => prev ? out.filter(n => prev.includes(n)).length : 0;
// Robot : compte à rebours des 10 dernières secondes.
function robot(left) {
  const el = q('#krb'), on = left <= 10;
  if (on) show.hide();
  el.hidden = !on; if (!on || el.dataset.n === String(left)) return;
  el.dataset.n = left; el.querySelector('b').textContent = left;
}
async function animate(round) {
  busy = true; skip = false; const id = ++run, out = [];
  show.hide();
  const ticket = mine.find(b => b.no === round.no)?.picks; prev = ticket || prev;
  tray(); paint(); q('#km').innerHTML = '<div class="msg">Tirage ' + round.no % 10000 + '</div>';
  const pause = ms => skip ? null : new Promise(f => setTimeout(f, ms));
  await pause(900);
  for (const n of round.draw) {
    if (id !== run || !d.open) break;
    const hit = ticket?.includes(n);
    q('#km').innerHTML = '<div class="now' + (hit ? ' hit' : '') + '">' + ball(n) + '<small>Boule ' + (out.length + 1) + ' sur 20' + (ticket ? ' · ' + found([...out, n]) + ' trouvé(s)' : '') + '</small></div>';
    await pause(800);
    if (id !== run) return;
    const slot = q('#ktr').children[out.length]; out.push(n);
    slot.className = 'ball in' + (hit ? ' hit' : ''); slot.textContent = n; paint(out);
    await pause(250);
  }
  if (id !== run) return;
  busy = false; if (!d.open) return;
  q('#km').innerHTML = '<div class="msg">Tirage ' + round.no % 10000 + ' terminé' + (ticket ? '<br>' + found(out) + ' numéro(s) trouvé(s)' : '') + '</div>';
  // Après le tirage : les 20 numéros restent affichés, rangés dans l'ordre croissant.
  await pause(1500); if (id !== run) return;
  [...out].sort((a, b) => a - b).forEach((n, i) => { const e = q('#ktr').children[i]; e.className = 'ball' + (ticket?.includes(n) ? ' hit' : ''); e.textContent = n; });
  if (ticket && [...sel].join() === ticket.join()) { sel.clear(); paint(out); }
  await new Promise(f => setTimeout(f, 900)); if (id !== run || !d.open) return;
  if (60 - (Date.now() / 1000 + skew) % 60 > 10) show.open(round, id);
}
// Après le tirage : séquence animée sur le plateau et Top 5. Tout disparaît avant le tirage suivant.
const show = (() => {
  const screen = document.createElement('canvas'); screen.id = 'kfilm'; screen.width = 600; screen.height = 260; screen.hidden = true; screen.setAttribute('aria-hidden', 'true');
  const board = document.createElement('section'); board.id = 'ktop'; board.hidden = true;
  q('#kv').append(screen); q('#ktr').after(board);
  const st = document.createElement('style');
  st.textContent = '#keno #kv.film{height:auto;aspect-ratio:600/260}#kfilm{position:absolute;inset:0;width:100%;height:100%}#kfilm[hidden],#ktop[hidden]{display:none}#ktop{margin:8px 0;padding:10px;border-radius:18px;border:1px solid #f2b63d88;background:linear-gradient(170deg,#1c2142,#090b17 75%);animation:kin .45s ease-out}#ktop h5{margin:0 0 8px;font-size:13px;color:#f2c45a;text-align:center}#ktop p{margin:6px 0;text-align:center;color:#c9c3e0;font-size:12px}#ktop ol{list-style:none;margin:0;padding:0}#ktop li{display:grid;grid-template-columns:24px 42px minmax(0,1fr) auto;gap:4px 8px;align-items:center;padding:8px;margin-top:6px;border-radius:14px;background:#ffffff0a;border:1px solid #ffffff14}#ktop li:first-child{border-color:#f2c45a;background:linear-gradient(120deg,#4a380c99,#ffffff08)}#ktop li>em{font-style:normal;font-size:18px;text-align:center;font-weight:900}#ktop li>div b{display:block;font-size:12px}#ktop li>div small{color:#c9c3e0;font-size:11px}#ktop li>strong{font-size:13px;color:#5dffa8;text-align:right}#ktop li>span.nums{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:4px}#ktop .nums i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;font-style:normal;font-size:10px;font-weight:800;background:#ffffff18;color:#c9c3e0}#ktop .nums i.hit{background:#5dffa8;color:#06140d}@media(prefers-reduced-motion:reduce){#ktop{animation:none}}';
  d.append(st);
  const g = screen.getContext('2d'), TITLES = ['Pluie de confettis', 'Feux d’artifice', 'La sphère des boules', 'Projecteurs sur le podium', 'Voyage dans les étoiles', 'Pièces d’or'];
  let frameId = 0, token_ = 0;
  const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const ballAt = (x, y, n, r = 18) => { dot(x, y, r, '#f2c45a'); dot(x - r / 3, y - r / 3, r / 4, '#fff8'); g.fillStyle = '#14100a'; g.font = '900 ' + r * .9 + 'px system-ui'; g.fillText(n, x, y + 1); };
  const SCENES = [
    (t, draw) => { for (let i = 0; i < 90; i++) { g.save(); g.translate(hash(i) * 600 + Math.sin(t + i) * 14, (hash(i + 9) * 300 + t * (40 + 60 * hash(i + 3))) % 300 - 20); g.rotate(t * 3 + i); g.fillStyle = `hsl(${i * 37} 90% 60%)`; g.fillRect(-4, -2, 8, 5); g.restore(); } draw.slice(0, 10).forEach((n, i) => ballAt(48 + i * 56, 150 + Math.sin(t * 3 + i) * 16, n)); },
    (t, draw) => { for (let k = 0; k < 5; k++) { const a = (t * .7 + k / 5) % 1, x = 70 + hash(k + Math.floor(t * .7 + k / 5)) * 460, y = 60 + hash(k + 40) * 130; g.globalAlpha = 1 - a; for (let j = 0; j < 28; j++) dot(x + Math.cos(j * .224) * a * 95, y + Math.sin(j * .224) * a * 95 + a * a * 40, 3, `hsl(${k * 75 + j * 3} 95% 65%)`); } g.globalAlpha = 1; ballAt(300, 150, draw[Math.floor(t * 2) % 20], 34); },
    (t, draw) => { g.strokeStyle = '#f2c45a88'; g.lineWidth = 3; g.beginPath(); g.arc(300, 148, 96, 0, 7); g.stroke(); draw.map((n, i) => { const a = t * 1.4 + i * .314 * 3, b = t * .9 + i; return [Math.cos(a) * 78 * Math.cos(b * .3), Math.sin(b) * 74, Math.sin(a), n]; }).sort((p, q_) => p[2] - q_[2]).forEach(([x, y, z, n]) => ballAt(300 + x, 148 + y, n, 13 + z * 4)); },
    (t, draw) => { [-1, 1].forEach(s => { const x = 300 + s * Math.sin(t * 1.5) * 220; g.fillStyle = '#ffe9a022'; g.beginPath(); g.moveTo(300 + s * 290, 0); g.lineTo(x - 70, 260); g.lineTo(x + 70, 260); g.fill(); }); [[210, 185, 2], [300, 155, 1], [390, 205, 3]].forEach(([x, y, r]) => { g.fillStyle = '#c98a1d'; g.fillRect(x - 40, y, 80, 260 - y); g.fillStyle = '#14100a'; g.font = '900 30px system-ui'; g.fillText(r, x, y + 30); }); g.font = '52px system-ui'; g.fillText('🏆', 300, 118 + Math.sin(t * 4) * 6); draw.slice(0, 4).forEach((n, i) => ballAt([60, 120, 480, 540][i], 160 + Math.sin(t * 3 + i * 2) * 20, n)); },
    (t, draw) => { for (let i = 0; i < 110; i++) { const a = hash(i) * 6.28, r = ((hash(i + 5) + t * .35) % 1); dot(300 + Math.cos(a) * r * 360, 140 + Math.sin(a) * r * 200, r * 2.6, '#bcd4ff'); } for (let k = 0; k < 4; k++) { const r = (t * .3 + k / 4) % 1, i = (Math.floor(t * .3 + k / 4) * 4 + k) % 20; ballAt(300 + Math.cos(k * 1.7) * r * 250, 145 + Math.sin(k * 1.7) * r * 90, draw[i], 6 + r * 30); } },
    (t, draw) => { for (let i = 0; i < 46; i++) { const x = hash(i) * 600, y = (hash(i + 2) * 320 + t * (60 + 80 * hash(i + 7))) % 320 - 30, w = Math.abs(Math.cos(t * 4 + i)) * 11 + 2; g.fillStyle = '#ffd166'; g.beginPath(); g.ellipse(x, y, w, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#a8721a'; g.lineWidth = 2; g.stroke(); } draw.slice(-5).forEach((n, i) => ballAt(180 + i * 60, 150 + Math.sin(t * 2.5 + i) * 12, n, 24)); }
  ];
  function film(round) {
    const scene = round.no % SCENES.length, start = performance.now(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('noanim');
    const frame = now => {
      const t = calm ? 2 : (now - start) / 1000, bg = g.createRadialGradient(300, 130, 20, 300, 130, 340);
      bg.addColorStop(0, `hsl(${230 + scene * 35} 55% 24%)`); bg.addColorStop(1, '#04030c'); g.fillStyle = bg; g.fillRect(0, 0, 600, 260);
      g.textAlign = 'center'; g.textBaseline = 'middle'; SCENES[scene](t, round.draw);
      g.fillStyle = '#000a'; g.fillRect(0, 0, 600, 38); g.fillStyle = '#ffd166'; g.font = '900 19px system-ui'; g.fillText(`Tirage ${round.no % 10000} · ${TITLES[scene]}`, 300, 20);
      if (!calm && !screen.hidden && d.open) frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);
  }
  // Démo uniquement : adversaires fictifs, annoncés comme simulation.
  function simulated(round) {
    const all = Array.from({ length: 60 }, (_, k) => {
      const seed = round.no % 100000 + k * 31, pool = Array.from({ length: 80 }, (_, i) => i + 1), size = 5 + Math.floor(hash(seed) * 6);
      const picks = Array.from({ length: size }, (_, i) => pool.splice(Math.floor(hash(seed * 13 + i) * pool.length), 1)[0]);
      const hits = picks.filter(n => round.draw.includes(n)).length, stake = 1000 * (1 + Math.floor(hash(seed + 3) * 20));
      return { player: '1' + Math.floor(hash(seed + 1) * 10) + '***' + String(Math.floor(hash(seed + 2) * 100)).padStart(2, '0'), avatar: Math.floor(hash(seed + 4) * 20), picks, hits, payout: Math.floor(stake * P[size][hits]) };
    });
    return all.sort((a, b) => b.hits - a.hits || b.payout - a.payout).slice(0, 5);
  }
  function list(round, rows, note) {
    const h = document.createElement('h5'); h.textContent = '🏆 Top 5 du tirage ' + round.no % 10000 + (demo ? ' (simulation)' : '');
    const ol = document.createElement('ol');
    rows.forEach((r, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<em>' + (['🥇', '🥈', '🥉'][i] || i + 1) + '</em><span></span><div><b></b><small></small></div><strong></strong><span class="nums"></span>';
      li.children[1].replaceWith(avatarNode(r.avatar));
      li.querySelector('b').textContent = 'ID ' + r.player;
      li.querySelector('small').textContent = r.hits + ' trouvé(s) sur ' + r.picks.length;
      li.querySelector('strong').textContent = r.payout ? '+' + fmt(r.payout) + ' MGA' : '—';
      li.querySelector('.nums').innerHTML = [...r.picks].sort((a, b) => a - b).map(n => '<i' + (round.draw.includes(n) ? ' class="hit"' : '') + '>' + Number(n) + '</i>').join('');
      ol.append(li);
    });
    const p = document.createElement('p'); p.textContent = note || ''; p.hidden = !note;
    board.replaceChildren(h, ol, p); board.hidden = false;
  }
  function hide() { token_++; cancelAnimationFrame(frameId); screen.hidden = board.hidden = true; q('#kv').classList.remove('film'); q('#km').style.visibility = ''; board.replaceChildren(); }
  async function open(round) {
    hide(); const mine_ = token_;
    screen.hidden = false; q('#kv').classList.add('film'); q('#km').style.visibility = 'hidden'; film(round);
    if (demo) return list(round, simulated(round));
    try {
      const rows = await rpc('mb_keno_top', { p_no: round.no });
      if (mine_ === token_) list(round, rows, rows.length ? '' : 'Aucun ticket joué sur ce tirage.');
    } catch { if (mine_ === token_) list(round, [], 'Classement indisponible pour le moment.'); }
  }
  return { open, hide };
})();
const closedText = 'Mises fermées 10 s avant le tirage.'; let sending = false;
let last = null, loading = false, skip = false, prev = null;
let draws = {}, mine = [], money = null;
function tickets(list) {
  mine = list;
  q('#kmine').innerHTML = list.map(b => {
    const wait = b.payout == null, net = wait ? 0 : b.payout - b.stake, k = wait ? '#f2c45a' : net > 0 ? '#5dffa8' : net < 0 ? '#ff7b86' : '#9ad', dr = wait ? [] : draws[b.no] || [];
    return '<div class="line" style="border-left:4px solid ' + k + '"><div class="r" style="margin:0"><b>Tirage ' + b.no % 10000 + '</b><b style="text-align:right;color:' + k + '">' + (wait ? '⏳ En attente' : net > 0 ? '🏆 Gagné +' + fmt(net) : net < 0 ? '✖ Perdu ' + fmt(net) : '↺ Remboursé') + '</b></div><div class="balls">' + b.picks.map(n => dr.includes(n) ? ball(n) : '<span class="ball off">' + n + '</span>').join('') + '</div><small>Mise ' + fmt(b.stake) + ' MGA' + (wait ? '' : ' · ' + b.hits + ' trouvés · reçu ' + fmt(b.payout)) + '</small></div>';
  }).join('') || '<p class="line">Aucun ticket.</p>';
}
async function load() {
  if (loading) return; loading = true; const wasDemo = demo;
  try {
    const s = wasDemo ? fakeState() : await rpc('mb_keno_state');
    if (wasDemo !== demo) return;
    skew = s.now - Date.now() / 1000; last = s.history[0].no;
    if (last !== shown) { shown = last; await animate(s.history[0]); }
    if (wasDemo !== demo || busy) return;
    q('#kb').textContent = (demo ? 'Démo, solde fictif : ' : 'Solde : ') + fmt(s.balance) + ' MGA';
    money = s.balance; draws = Object.fromEntries(s.history.map(h => [h.no, h.draw])); tickets(s.bets);
    const count = {}; s.history.forEach(h => h.draw.forEach(n => { count[n] = (count[n] || 0) + 1; }));
    q('#khot').innerHTML = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 8).map(e => ball(e[0])).join(' ') + '<p class="line">Sur les 8 derniers tirages. Le hasard n’a pas de mémoire.</p>';
    q('#kh').innerHTML = s.history.map(h => '<div class="line">Tirage ' + h.no % 10000 + '<div class="balls">' + [...h.draw].sort((a, b) => a - b).map(ball).join('') + '</div></div>').join('');
  } catch (e) { q('#kr').textContent = e.message; }
  finally { loading = false; }
}
function tick() {
  if (!d.open) return;
  const now = Date.now() / 1000 + skew, c = Math.floor(now / 60), left = Math.ceil((c + 1) * 60 - now);
  q('#kt').textContent = '0:' + String(left % 60).padStart(2, '0');
  if (target <= c || target > c + 3) target = c + 1;
  if (q('#kn').dataset.k !== c + ':' + target) { q('#kn').dataset.k = c + ':' + target; q('#kn').innerHTML = [1, 2, 3].map(i => '<button class="' + (target === c + i ? 'on' : '') + '" data-n="' + (c + i) + '">Tirage ' + (c + i) % 10000 + '<br><small>' + new Date((c + i) * 60000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '</small><br><small data-in="' + (c + i) + '"></small></button>').join(''); }
  q('#kn').querySelectorAll('[data-in]').forEach(e => { const t = Math.max(0, Math.ceil(e.dataset.in * 60 - now)); e.textContent = 'dans ' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); });
  robot(left);
  const shut = target === c + 1 && (c + 1) * 60 - now <= 10;
  q('#kj').disabled = sending || shut; q('#k3').disabled = sending || (c + 1) * 60 - now <= 10;
  q('#kj').style.opacity = q('#kj').disabled ? .4 : ''; q('#k3').style.opacity = q('#k3').disabled ? .4 : '';
  if (shut) q('#kr').textContent = closedText; else if (q('#kr').textContent === closedText) q('#kr').textContent = '';
  if (c !== last && !busy) load();
}
function setMode(v) { show.hide(); demo = v; shown = 0; last = null; run++; busy = false; q('#kd').className = v ? 'on' : ''; q('#kre').className = v ? '' : 'on'; q('#kb').textContent = q('#kr').textContent = q('#kmine').innerHTML = q('#kh').innerHTML = ''; setTimeout(load, 100); }
q('#kn').onclick = e => { const b = e.target.closest('[data-n]'); if (b) { target = +b.dataset.n; tick(); } };
q('#kd').onclick = () => setMode(true);
q('#kre').onclick = () => window.KENO_DEMO ? (q('#kr').textContent = 'Le mode Réel fonctionne dans l’application connectée.') : setMode(false);
q('#ka').onclick = () => { const n = sel.size || 5; sel.clear(); shuffle().slice(0, n).forEach(x => sel.add(x)); paint(); };
q('#kc').onclick = () => { sel.clear(); paint(); };
q('#kx').onclick = () => { show.hide(); run++; busy = false; shown = 0; d.close(); };
async function submit(targets) {
  const stake = Number(q('#ks').value), picks = [...sel], buttons = [q('#kj'), q('#k3')];
  if (!picks.length) return void (q('#kr').textContent = 'Choisissez au moins un numéro.');
  const open = no => no * 60 - (Date.now() / 1000 + skew) > 10;
  if (!targets.every(open)) return void (q('#kr').textContent = closedText);
  sending = true; buttons.forEach(b => b.disabled = true); let done = 0;
  if (!await mbAsk(d, 'Keno : ' + targets.length + ' ticket(s)', stake * targets.length, money, '#f2c45a')) { sending = false; buttons.forEach(b => b.disabled = false); return; }
  try {
    for (const no of targets) {
      if (!open(no)) throw new Error(closedText);
      if (demo) {
        if (!(stake >= 1000 && stake <= 100000 && stake <= fake.balance) || no <= Math.floor(Date.now() / 60000)) throw new Error('Mise invalide, solde insuffisant ou tirage fermé.');
        fake.balance -= stake; fake.bets.push({ no, picks, stake });
      } else await rpc('mb_keno_bet', { p_no: no, p_picks: picks, p_stake: stake });
      done++; prev = picks;
    }
    q('#kr').textContent = done + ' ticket(s) validé(s).';
  } catch (e) { q('#kr').textContent = (done ? done + ' ticket(s) validé(s). ' : '') + e.message; }
  try { const s = demo ? fakeState() : await rpc('mb_keno_state'); money = s.balance; tickets(s.bets); q('#kb').textContent = (demo ? 'Démo, solde fictif : ' : 'Solde : ') + fmt(s.balance) + ' MGA'; } catch (e) { q('#kr').textContent = e.message; }
  sending = false; buttons.forEach(b => b.disabled = false);
}
q('#kj').onclick = () => submit([target]);
q('#k3').onclick = () => { const c = Math.floor((Date.now() / 1000 + skew) / 60); submit([c + 1, c + 2, c + 3]); };
q('#kl').onclick = () => { if (!prev) return void (q('#kr').textContent = 'Aucun ticket précédent.'); sel.clear(); prev.forEach(n => sel.add(n)); paint(); };
q('#ksk').onclick = () => { skip = true; };
for (let n = 1; n <= 10; n++) { const b = document.createElement('button'); b.textContent = n; b.setAttribute('aria-label', n + ' numéros au hasard'); b.onclick = () => { sel.clear(); shuffle().slice(0, n).forEach(x => sel.add(x)); paint(); }; q('#kq').append(b); }
setInterval(tick, 500);
window.mbRT?.(['mb_keno_bets', 'mb_keno_rounds', 'cash_wallets'], () => { if (d.open && !demo) load(); });
window.openKeno = () => { d.showModal(); tray(); paint(); setMode(demo || (typeof mode !== 'undefined' && mode === 'demo')); tick(); };
const grid = [...document.querySelectorAll('#lobby .cards')].pop();
if (grid) { const b = document.createElement('button'); b.className = 'card'; b.innerHTML = LOGO + '<b>Keno</b><small>Un tirage chaque minute</small>'; b.onclick = openKeno; grid.append(b); }
})();
