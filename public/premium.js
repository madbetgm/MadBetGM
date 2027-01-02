// Interface premium : replay des gagnants, Live vidéo, état des scores, coupon, combiné prêt, joueurs, pied de page.
const motion = !matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Replay des gagnants ---------- */
const tv = { i: 0, at: Date.now(), left: 6000, paused: false };
const TV_LOOK = [['#f4c768', '#3b2a08'], ['#54f0a8', '#06301f'], ['#7cc4ff', '#081f45'], ['#ff7aa8', '#380c26'], ['#b99bff', '#1f1048']];
const OPER = { 32: 'Orange', 37: 'Orange', 33: 'Airtel', 34: 'Yas', 38: 'Yas' };
function winnersTV(list) {
  return `<section class="tv" id="tv" data-w="${E(JSON.stringify(list || []))}" aria-label="Replay des meilleurs gains"></section>`;
}
function mountTV(box) {
  box.dataset.on = 1;
  const list = JSON.parse(box.dataset.w).sort((a, b) => b.payout - a.payout).filter((w, i, all) => all.findIndex(o => o.num === w.num) === i).slice(0, 5);
  box.innerHTML = `<div class="tv-screen"><canvas aria-hidden="true"></canvas><div class="tv-top"><span class="rec">Replay</span><span>Gagnants des 7 derniers jours</span></div><div class="tv-body"></div><div class="tv-bar"><i></i></div></div><div class="tv-ctl"><button type="button" class="tv-play"></button><div class="tv-list">${list.map((w, i) => `<button type="button" data-i="${i}">Top ${i + 1}</button>`).join('')}</div></div>`;
  const cv = box.querySelector('canvas'), x = cv.getContext('2d'), body = box.querySelector('.tv-body'), bar = box.querySelector('.tv-bar i'), play = box.querySelector('.tv-play');
  let scene = 0;
  const dots = Array.from({ length: 60 }, (_, i) => ({ a: (i * 137.5) % 360, r: (i * 53) % 100 / 100, s: .4 + (i % 7) / 7 }));
  const show = () => {
    const n = list.length, w = list[tv.i % (n || 1)], look = TV_LOOK[scene % 5];
    box.style.setProperty('--tv', look[0]); box.style.setProperty('--tv2', look[1]);
    if (!w) { body.innerHTML = '<div class="tv-card"><b>En attente du prochain gagnant</b><small>Le replay démarre dès qu’un ticket gagnant est enregistré.</small></div>'; return; }
    body.innerHTML = `<div class="tv-card"><span class="tv-rank">Top ${tv.i % n + 1} sur ${n}, ${E(w.game)}</span><b>${E(w.num)}</b><small>${OPER[w.num.slice(4, 6)] || ''}</small><strong>${ar(w.payout)}</strong><span>Mise ${ar(w.stake)}, cote ${Number(w.odd).toFixed(2)}</span>${w.detail ? `<small class="tv-det">${E(w.detail)}</small>` : ''}</div>`;
    box.querySelectorAll('.tv-list button').forEach((b, i) => b.classList.toggle('on', i === tv.i % n));
    const card = body.firstChild;
    if (motion && card.animate) {
      const from = [{ transform: 'translateX(70%)' }, { transform: 'scale(1.6)', filter: 'blur(12px)' }, { transform: 'perspective(600px) rotateY(90deg)' }, { transform: 'translateY(60%) scale(.8)' }, { clipPath: 'inset(0 100% 0 0)' }][scene % 5];
      card.animate([{ opacity: 0, ...from }, { opacity: 1, transform: 'none', filter: 'none', clipPath: 'inset(0 0 0 0)' }], { duration: 750, easing: 'cubic-bezier(.2,.8,.2,1)' });
      const out = card.querySelector('strong'), t0 = performance.now();
      const count = t => { const k = Math.min(1, (t - t0) / 900); out.textContent = ar(Math.round(w.payout * (1 - (1 - k) ** 3))); if (k < 1 && out.isConnected) requestAnimationFrame(count); };
      requestAnimationFrame(count);
    }
  };
  const draw = t => {
    const W = cv.width = cv.clientWidth, H = cv.height = cv.clientHeight, c = TV_LOOK[scene % 5][0], s = t / 1000;
    x.fillStyle = c; x.strokeStyle = c;
    dots.forEach((d, i) => {
      x.globalAlpha = .18 + .5 * d.s * (i % 3) / 3;
      const m = scene % 5, k = (d.r + s * .16 * d.s) % 1, an = d.a * Math.PI / 180;
      if (m === 0) { x.save(); x.translate((d.a / 360) * W, k * H); x.rotate(s * 3 * d.s); x.fillRect(-3, -6, 6, 12); x.restore(); }
      else if (m === 1) { if (i < 9) { x.globalAlpha = .1; x.beginPath(); x.moveTo(W / 2, H * 1.15); const q = an + s * .4; x.arc(W / 2, H * 1.15, H * 1.6, q, q + .16); x.fill(); } }
      else if (m === 2) { if (i < 7) { const p = (i / 7 + s * .25) % 1; x.globalAlpha = .45 * (1 - p); x.lineWidth = 2; x.beginPath(); x.arc(W / 2, H / 2, p * W * .75, 0, 7); x.stroke(); } }
      else if (m === 3) { x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 + Math.cos(an) * k * W * .7, H / 2 + Math.sin(an) * k * W * .7); x.lineTo(W / 2 + Math.cos(an) * (k + .05) * W * .7, H / 2 + Math.sin(an) * (k + .05) * W * .7); x.stroke(); }
      else { x.beginPath(); x.ellipse((d.a / 360) * W, H - k * H, 7 * d.s * Math.abs(Math.cos(s * 3 + i)) + 1, 7 * d.s, 0, 0, 7); x.fill(); }
    });
    x.globalAlpha = 1;
  };
  let last = performance.now();
  let seenBox = true, frameAt = 0;
  new IntersectionObserver(e => seenBox = e[0].isIntersecting).observe(box);
  const loop = t => {
    if (!box.isConnected) return;
    const dt = Math.min(100, t - last); last = t;
    if (!document.hidden && seenBox) {
      if (!tv.paused && list.length) { tv.left -= dt; if (tv.left <= 0) { tv.i = (tv.i + 1) % list.length; tv.left = 6000; scene++; show(); } }
      bar.style.transform = `scaleX(${1 - tv.left / 6000})`;
      if (motion && !tv.paused && seenBox && t - frameAt > 40) { frameAt = t; draw(t); }
    }
    requestAnimationFrame(loop);
  };
  const label = () => { play.textContent = tv.paused ? '▶' : '❚❚'; play.setAttribute('aria-label', tv.paused ? 'Lire' : 'Mettre en pause'); };
  play.onclick = () => { tv.paused = !tv.paused; label(); };
  box.querySelector('.tv-list').onclick = e => { const b = e.target.closest('button'); if (b) { tv.i = +b.dataset.i; tv.left = 6000; scene++; show(); } };
  label(); show(); draw(performance.now()); requestAnimationFrame(loop);
}
new MutationObserver(() => { const b = document.querySelector('#tv:not([data-on])'); if (b) mountTV(b); }).observe($('#app'), { childList: true, subtree: true });

/* ---------- État des scores ---------- */
let dataState = 'ok', version = null;
const NOTICE = {
  attente: ['Scores en attente', 'Les données officielles des matchs n’arrivent pas pour le moment.'],
  quota: ['Volume de données atteint', 'Le fournisseur de scores reprendra au renouvellement de son quota.']
};
const notice = () => NOTICE[dataState] ? `<div class="notice" role="status"><i></i><div><b>${NOTICE[dataState][0]}</b><p>${NOTICE[dataState][1]} Aucun score ni aucune cote n’est inventé. Votre compte, vos tickets, le casino et le virtuel restent accessibles.</p></div></div>` : '';
const loadState = async () => { try { dataState = (await get('/api/etat')).state; } catch { dataState = 'attente'; } };

/* ---------- Live vidéo : lecteur gardé hors de la page pour ne pas être relancé à chaque actualisation ---------- */
const player = document.createElement('section');
player.id = 'player'; player.hidden = true; $('#app').before(player);
let streamSig = '', hls = null, channel = 0;
const stopVideo = () => { hls?.destroy(); hls = null; streamSig = ''; player.innerHTML = ''; };
const loadHls = () => window.Hls ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
async function playChannel(list) {
  const s = list[channel] || list[0], screen = player.querySelector('.screen'), msg = player.querySelector('.pmsg');
  hls?.destroy(); hls = null; screen.innerHTML = ''; msg.textContent = '';
  const fail = () => msg.textContent = 'Cette diffusion ne répond pas. Choisissez une autre chaîne ou réessayez plus tard.';
  if (s.type === 'iframe') { const f = document.createElement('iframe'); f.src = s.url; f.title = s.title; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; screen.append(f); }
  else {
    const v = document.createElement('video'); v.controls = true; v.playsInline = true; if (s.poster) v.poster = s.poster; v.onerror = fail; screen.append(v);
    if (s.type === 'video' || v.canPlayType('application/vnd.apple.mpegurl')) v.src = s.url;
    else try { await loadHls(); if (!window.Hls.isSupported()) return fail(); hls = new window.Hls(); hls.on(window.Hls.Events.ERROR, (_, d) => d.fatal && fail()); hls.loadSource(s.url); hls.attachMedia(v); } catch { fail(); }
  }
  player.querySelectorAll('.channels button').forEach((b, i) => b.classList.toggle('on', i === channel));
}
async function drawPlayer() {
  const d = await get('/api/streams').catch(() => ({ state: 'attente', streams: [] }));
  if (tab !== 'live') return;
  const sig = JSON.stringify(d);
  if (sig === streamSig) return;
  streamSig = sig;
  const list = d.streams || [];
  player.innerHTML = `<header class="ph"><h1>Live</h1><small>Vidéo, scores et paris</small></header>` + (list.length
    ? `<div class="screen"></div><p class="pmsg" role="alert"></p><div class="channels">${list.map((s, i) => `<button type="button" data-c="${i}">${E(s.title)}</button>`).join('')}</div>`
    : `<div class="screen standby"><div class="radar"></div><b>${d.state === 'quota' ? 'Quota vidéo atteint' : 'Diffusion vidéo en attente'}</b><p>${d.state === 'quota' ? 'La vidéo reprendra au renouvellement du quota du fournisseur.' : 'La vidéo s’affichera ici dès que la source officielle sera reliée.'} Les scores et les autres jeux continuent.</p></div>`);
  if (!list.length) return;
  channel = Math.min(channel, list.length - 1);
  player.querySelector('.channels').onclick = e => { const b = e.target.closest('button'); if (b) { channel = +b.dataset.c; playChannel(list); } };
  playChannel(list);
}

/* ---------- Coupon ---------- */
function showCode(code) {
  popup(`<div class="ticket"><small>Votre code coupon</small><output class="code">${E(code)}</output><p>Code fixe : les mêmes choix redonnent le même code.</p><div class="grid"><button type="button" class="gold" id="cpc">Copier</button><button type="button" id="shc">Partager</button></div><p class="done" role="status"></p></div>`);
  const done = dlg.querySelector('.done');
  const copy = async () => { try { await navigator.clipboard.writeText(code); done.textContent = 'Code copié.'; } catch { done.textContent = 'Copie impossible : notez le code affiché.'; } };
  $('#cpc').onclick = copy;
  $('#shc').onclick = async () => { if (!navigator.share) return copy(); try { await navigator.share({ title: 'Coupon MadBetMG', text: `Mon code coupon MadBetMG : ${code}`, url: location.origin }); } catch { } };
}

/* ---------- Combiné prêt : matchs et cotes réels, nouvelle sélection toutes les 5 minutes ---------- */
const SLOT = 300000;
function mix(list, seed) {
  let s = seed % 2147483647 || 1;
  const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
let comboTimer = 0;
async function combine() {
  const now = Date.now(), slot = Math.floor(now / SLOT), next = (slot + 1) * SLOT;
  const open = uniq((await rpc('mb_sport_list', { p_kind: 'foot' })).open).filter(m => Date.parse(m.starts) > now);
  // On part d'un échantillon tiré au sort pour que les matchs proposés tournent.
  ready = buildCombos(mix(open, slot).slice(0, Math.max(10, Math.ceil(open.length * .6))));
  const hm = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Indian/Antananarivo' });
  popup(`<div class="chead"><h2>Combiné prêt</h2><p>Composé automatiquement par MadBetMG à ${hm(now)} avec les cotes réelles du moment.</p><div class="next">Nouvelle sélection dans <b id="cd"></b></div></div>` +
    (ready.map((r, i) => `<article class="cc"><header><b>${r.name.replace(/^\S+\s/, '')}</b><strong>${r.t.toFixed(2)}</strong></header>${r.legs.map(l => `<div class="cl"><span><b>${E(l.m.home)} – ${E(l.m.away)}</b><small>${E(l.m.league)}, ${when(l.m.starts)}, choix ${E(l.k)}</small></span><em>${l.o.toFixed(2)}</em></div>`).join('')}<footer><small>1 000 Ar peuvent rapporter ${ar(Math.min(1e7, Math.floor(1000 * r.t)))}</small>${P('use:' + i, 'Choisir', 1)}</footer></article>`).join('') || empty('Pas assez de matchs réels ouverts pour le moment. Le combiné apparaîtra dès qu’il y en aura.')) +
    '<small>Aucun gain n’est garanti. Plus la cote est haute, moins le combiné a de chances de passer.</small>');
  clearInterval(comboTimer);
  const tick = () => {
    const el = $('#cd');
    if (!el || !dlg.open) return clearInterval(comboTimer);
    const s = Math.max(0, Math.ceil((next - Date.now()) / 1000));
    el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (!s) { clearInterval(comboTimer); combine().catch(() => { }); }
  };
  comboTimer = setInterval(tick, 1000); tick();
}

/* ---------- Admin : comptes inscrits en liste compacte ---------- */
const pl = { filter: '', page: 0 }, PER = 15;
function playersPanel(players, act) {
  const q = find.toLowerCase(), state = p => p.role === 'admin' ? 'admin' : p.is_suspended ? 'off' : 'on';
  const all = players.filter(p => ((p.full_name || '') + ' 0' + (p.phone || '')).toLowerCase().includes(q));
  const list = all.filter(p => !pl.filter || state(p) === pl.filter);
  const pages = Math.max(1, Math.ceil(list.length / PER)); pl.page = Math.min(Math.max(0, pl.page), pages - 1);
  return `<div class="pl-sum"><span><b>${players.length}</b>comptes</span><span><b>${players.filter(p => state(p) === 'off').length}</b>suspendus</span><span><b>${ar(players.reduce((a, p) => a + Number(p.balance || 0), 0))}</b>soldes</span></div>
<input id="afind" value="${E(find)}" placeholder="Nom ou numéro, puis Entrée" aria-label="Rechercher un compte"><div class="seg">${[['', 'Tous'], ['on', 'Actifs'], ['off', 'Suspendus'], ['admin', 'Admins']].map(([k, t]) => `<button data-pf="${k}" class="${pl.filter === k ? 'gold' : ''}">${t}</button>`).join('')}</div>
<div class="pl-list">${list.slice(pl.page * PER, (pl.page + 1) * PER).map(p => `<details class="pl"><summary><i class="${state(p)}">${E((p.full_name || '?').slice(0, 1).toUpperCase())}</i><span><b>${E(p.full_name || '—')}</b><small>${p.phone ? '0' + E(p.phone) : '—'}</small></span><em>${ar(p.balance)}</em></summary><div><small>${{ admin: 'Administrateur', off: 'Suspendu', on: 'Actif' }[state(p)]}, inscrit le ${when(p.created_at)}</small><input id="bt-${p.id}" placeholder="Motif du bonus" aria-label="Motif"><input id="ba-${p.id}" type="number" placeholder="Montant (Ar)" aria-label="Montant"><div class="grid">${act('Offrir le bonus', { bonus: p.id, arm: 1 })}${p.role === 'admin' ? '' : act(p.is_suspended ? 'Réactiver' : 'Suspendre', { user: p.id, on: p.is_suspended ? '' : 1, arm: 1 })}</div></div></details>`).join('') || empty('Aucun compte trouvé.')}</div>
<div class="pager"><button data-pp="${pl.page - 1}" ${pl.page ? '' : 'disabled'}>Précédent</button><span>Page ${pl.page + 1} sur ${pages}</span><button data-pp="${pl.page + 1}" ${pl.page + 1 < pages ? '' : 'disabled'}>Suivant</button></div>`;
}

/* ---------- Pied de page et pages plein écran ---------- */
const longDate = d => new Date(d).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'medium', timeZone: 'Indian/Antananarivo' });
const updateLine = () => version ? `<details data-k="ver" ${opened.has('ver') ? 'open' : ''}><summary>Version : <b>${E(version.number)}</b> ›</summary><p>Dernière mise à jour : <b>${longDate(version.builtAt)}</b> (heure de Madagascar)</p></details>` : '<p>Version indisponible pour le moment.</p>';
const GROUPS = [['Découvrir', ['apropos', 'demarrer', 'jeux', 'live']], ['Jouer', ['sport', 'coupon', 'paiements']], ['Vos droits et votre sécurité', ['responsable', 'conditions', 'confidentialite', 'mentions', 'contact']]];
const SOCIAL = [['facebook', 'Facebook', 'https://www.facebook.com/madbet.mg'], ['instagram', 'Instagram', 'https://www.instagram.com/madbetmg'],
  ['tiktok', 'TikTok', 'https://www.tiktok.com/@madbetmg'], ['whatsapp', 'WhatsApp', 'https://wa.me/message/AMFB2CONDNXYA1']];
const socialLinks = () => `<h4>Réseaux Sociaux Officiels</h4><div class="social">${SOCIAL.map(([k, n, url]) => `<a class="so-${k}" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${n}"><img src="https://cdn.jsdelivr.net/npm/simple-icons@13.21.0/icons/${k}.svg" alt=""></a>`).join('')}</div>`;
const siteFooter = () => `<footer class="site">
<details class="about" data-k="about" ${opened.has('about') ? 'open' : ''}><summary><h3>Le football, le virtuel et le casino dans un seul compte</h3><i aria-hidden="true">›</i></summary>
<p>MadBetMG est une plateforme de jeu pensée pour les joueurs de Madagascar. Vos montants sont en ariary. Vous déposez et retirez avec MVola, Orange Money ou Airtel Money, et chaque demande est vérifiée avant d’être validée.</p>
<h4>Comment se déroule une partie</h4>
<p>Vous choisissez un jeu ou des cotes, vous indiquez votre mise, puis vous confirmez. La mise et le résultat sont enregistrés par le serveur : vous les retrouvez à tout moment dans votre compte. Un ticket gagnant est crédité sur votre portefeuille après son règlement.</p>
<h4>Nos engagements d’affichage</h4>
<p>Les matchs réels, les cotes et les scores viennent d’un fournisseur de données. S’ils manquent ou si le quota est atteint, l’application le dit et attend, sans inventer de résultat. Les gagnants présentés sont issus de tickets réels, avec le numéro masqué.</p>
<h4>Protéger votre compte</h4>
<p>Gardez votre mot de passe pour vous. Personne chez MadBetMG n’a besoin du code secret de votre paiement mobile. Avant d’envoyer de l’argent, vérifiez le numéro et le nom du titulaire affichés dans l’application.</p>
<h4>Déposer et retirer pas à pas</h4>
<p>Pour un dépôt, choisissez l’opérateur de votre numéro, indiquez le montant (de 1 000 à 1 000 000 Ar), envoyez la somme au numéro affiché, puis joignez la référence et la photo du transfert. Pour un retrait (de 5 000 à 500 000 Ar, deux au maximum par 24 heures), la somme part vers le numéro de votre compte après examen de la demande.</p>
<h4>Coupons et combinés</h4>
<p>Un coupon réunit de 1 à 15 sélections, avec une mise de 500 à 500 000 Ar et un gain plafonné à 10 000 000 Ar. Le code coupon sert à partager une sélection. Le combiné prêt est composé automatiquement à partir des cotes réelles et se renouvelle toutes les cinq minutes, sans aucune promesse de gain.</p>
<h4>Nous joindre</h4>
<p>Une question sur un ticket, un dépôt ou un retrait ? Écrivez au service client depuis l’application, par WhatsApp ou par e-mail, avec votre ID de compte, la date, le montant et la référence.</p>
<h4>Jouer avec mesure</h4>
<p>Le jeu est un divertissement payant, pas un revenu. Fixez une somme et une durée avant de commencer, ne cherchez pas à vous refaire et arrêtez-vous quand le plaisir s’en va. L’accès est strictement réservé aux personnes de 18 ans et plus.</p>
${GROUPS.map(([t, ids]) => `<h4>${t}</h4><div class="links">${ids.map(id => `<button type="button" data-info="${id}"><span><b>${INFOS[id][0]}</b><small>${INFOS[id][1]}</small></span><i>›</i></button>`).join('')}</div>`).join('')}</details>
<h4>Paiements mobiles</h4><div id="paybox"></div>
${socialLinks()}
<div class="ver">${updateLine()}</div>
<div class="legal"><img src="/brand/logo.svg" alt="MadBetMG">
<div class="lg"><button type="button" data-info="conditions">Conditions générales d’utilisation</button><button type="button" data-info="confidentialite">Politique de confidentialité</button><button type="button" data-info="mentions">Mentions légales</button></div>
<p>Contact : <a href="mailto:adminmadbetmg@gmail.com">adminmadbetmg@gmail.com</a></p></div>
<div class="copy">© ${new Date().getFullYear()} MadBetMG — Madagascar · Réservé aux personnes de 18 ans et plus</div></footer>`;
const sheet = document.createElement('dialog');
sheet.id = 'sheet'; document.body.append(sheet);
function openInfo(id, push = true) {
  const [title, lead, sections] = INFOS[id];
  sheet.innerHTML = `<div class="sh-top"><button type="button" data-shut>‹ Retour</button><b>MadBetMG</b></div><article><h1>${title}</h1><p class="lead">${lead}</p>${sections.map(([h, ps]) => `<section><h2>${h}</h2>${ps.map(p => `<p>${p}</p>`).join('')}</section>`).join('')}<h3>Lire aussi</h3><div class="more">${Object.keys(INFOS).filter(k => k !== id).map(k => `<button type="button" data-info="${k}">${INFOS[k][0]}</button>`).join('')}</div><p class="ver">${updateLine()}</p></article>`;
  if (push) history[sheet.open ? 'replaceState' : 'pushState'](history.state, '', location.pathname + '#' + id);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const closeInfo = () => { if (location.hash) history.back(); else sheet.close(); };
sheet.addEventListener('cancel', e => { e.preventDefault(); closeInfo(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-info]'); if (b) openInfo(b.dataset.info); else if (e.target.closest('[data-shut]')) closeInfo(); });
addEventListener('popstate', () => { const id = location.hash.slice(1); if (INFOS[id]) openInfo(id, false); else if (sheet.open) sheet.close(); });

/* ---------- Branchement sur l'application ---------- */
const homePage = pages.home, accountPage = pages.account, livePageAll = pages.live;
pages.home = async () => notice() + await homePage() + siteFooter();
pages.account = async () => await accountPage() + (sub ? '' : siteFooter());
pages.live = async () => notice() + await livePageAll();
const baseRender = render;
render = async () => {
  const onLive = tab === 'live' && !!session;
  player.hidden = !onLive;
  if (onLive) drawPlayer(); else if (streamSig) stopVideo();
  await baseRender();
};
const refresh = async () => { const before = dataState; await loadState(); if (before !== dataState && ['home', 'live'].includes(tab) && !dlg.open) render(); if (tab === 'live' && session) drawPlayer(); };
setInterval(refresh, 60000);
window.mbRT?.(['mb_matches'], refresh);
Promise.all([loadState(), get('/api/version').then(v => version = v).catch(() => { })]).then(() => { if (['home', 'account', 'live'].includes(tab) && !dlg.open) render(); });

const look = document.createElement('style');
look.textContent = `
.tv{margin:14px 0;border-radius:24px;border:1px solid #f4c76866;background:#0b0e1d;overflow:hidden;box-shadow:0 18px 40px #000a}
.tv-screen{position:relative;height:272px;background:radial-gradient(circle at 50% 110%,var(--tv2),#05060d 75%);overflow:hidden;transition:background .6s}
.tv canvas{position:absolute;inset:0;width:100%;height:100%}
.tv-top{position:relative;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 14px;font-size:12px;color:#c9d0ea}
.rec{display:flex;align-items:center;gap:6px;padding:3px 10px;border-radius:99px;background:#000a;font-weight:700;color:#fff}.rec::before{content:'';width:8px;height:8px;border-radius:50%;background:#ff3b56;animation:rec 1.2s infinite}@keyframes rec{50%{opacity:.25}}
.tv-body{position:relative;padding:0 14px}.tv-card{display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px}.tv-card b{font-size:18px}.tv-card strong{font-size:clamp(32px,10vw,44px);color:var(--tv);font-variant-numeric:tabular-nums;line-height:1.15;text-shadow:0 0 24px #000}.tv-rank{color:var(--tv);font-weight:700}.tv-det{display:block;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tv-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:#ffffff1a}.tv-bar i{display:block;height:100%;background:var(--tv);transform-origin:left}
.tv-ctl{display:flex;gap:8px;align-items:center;padding:8px 10px}.tv-ctl button{width:auto;margin:0;padding:7px 12px;font-size:12px;border-radius:99px;white-space:nowrap}.tv-play{flex:none;min-width:44px}.tv-list{display:flex;gap:6px;overflow-x:auto}.tv-list .on{background:var(--tv);color:#0b0e1d;font-weight:700}
.notice{display:flex;gap:12px;margin:12px 0;padding:14px;border-radius:18px;border:1px solid #f4c76899;background:linear-gradient(140deg,#33270c,#12162a)}.notice i{flex:none;width:12px;height:12px;margin-top:5px;border-radius:50%;background:#f4c768;animation:rec 1.4s infinite}.notice b{color:#f4c768}.notice p{font-size:13px;color:#d7dcf0}
.screen{position:relative;aspect-ratio:16/9;border-radius:20px;overflow:hidden;background:#000;border:1px solid #f4c76866;box-shadow:0 18px 40px #000a}.screen video,.screen iframe{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;border-radius:0}
.standby{aspect-ratio:auto;min-height:230px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:22px;background:radial-gradient(circle at 50% 30%,#242f5c,#05060d 75%)}.standby b{font-size:18px}.standby p{font-size:13px;color:#aab3d6;max-width:300px}
.radar{width:54px;height:54px;border-radius:50%;border:2px solid #f4c76855;background:conic-gradient(#f4c768aa,transparent 30%);animation:spin 2s linear infinite}
.channels{display:flex;gap:8px;overflow-x:auto;padding:8px 0}.channels button{flex:none;width:auto}.channels .on{background:#f4c768;color:#14100a;font-weight:700}.pmsg{color:#ff9aa6;font-size:13px}
.ticket{text-align:center;padding:8px 0}.code{display:block;margin:12px 0;padding:18px 8px;border:2px dashed #f4c768;border-radius:18px;font:900 36px ui-monospace,monospace;letter-spacing:5px;color:#ffe29a;background:#0b0e1d}.ticket p{color:#aab3d6;font-size:13px;margin:8px 0}.ticket .done{color:#54f0a8}
.chead p{color:#aab3d6;font-size:13px}.chead .next{margin:10px 0;padding:10px 12px;border-radius:12px;background:#f4c76814;font-size:13px}.chead .next b{color:#f4c768;font-variant-numeric:tabular-nums}
.cc{margin:14px 0;border:1px solid #f4c76855;border-radius:20px;overflow:hidden;background:#10152b}.cc header,.cc footer,.cl{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px}.cc header{background:linear-gradient(100deg,#4a3608,#171d39)}.cc header strong{font-size:24px;color:#ffe29a}.cl{border-top:1px solid #ffffff10}.cl span{min-width:0}.cl b,.cl small{display:block}.cl em{flex:none;white-space:nowrap;font-style:normal;font-weight:800;color:#f4c768}.cc footer{border-top:1px solid #ffffff10}.cc footer button{flex:none;white-space:nowrap;width:auto;margin:0;padding:10px 22px}
.pl-sum{display:grid;grid-template-columns:1fr 1fr 1.6fr;gap:8px;margin:8px 0}.pl-sum span{padding:10px;border-radius:14px;background:#151a33;font-size:11px;color:#9aa4c4;text-align:center}.pl-sum b{display:block;font-size:16px;color:#f4c768}
.pl-list{margin:10px 0;border:1px solid #2a3354;border-radius:18px;overflow:hidden;background:#10152b}.pl+.pl{border-top:1px solid #ffffff10}.pl summary{display:flex;gap:10px;align-items:center;padding:9px 12px;cursor:pointer;list-style:none}.pl summary::-webkit-details-marker{display:none}.pl summary i{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;font-style:normal;font-weight:800;background:#1e4d38;color:#8ff5c4}.pl summary i.off{background:#5a1e2a;color:#ff9aa6}.pl summary i.admin{background:#f4c768;color:#14100a}.pl summary span{flex:1;min-width:0}.pl summary b,.pl summary small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.pl summary em{font-style:normal;font-size:13px;color:#f4c768;white-space:nowrap}.pl>div{padding:4px 12px 12px;background:#0b0f20}.pl[open] summary{background:#1a2142}
.pager{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px}.pager button{width:auto;padding:9px 16px}.pager button:disabled{opacity:.35}
.site{margin:34px -14px 0;padding:32px 20px 24px;border-top:2px solid #f4c768;background:linear-gradient(180deg,#131934,#070913)}.site h3{font-size:22px;line-height:1.3;margin:16px 0 10px;text-wrap:balance}.site h4{margin:26px 0 8px;font-size:15px;color:#f4c768}.site p{color:#b8c0de;font-size:14px;line-height:1.7;max-width:65ch}
.links button{display:flex;align-items:center;gap:12px;text-align:left;margin:0;padding:14px 2px;border:0;border-bottom:1px solid #ffffff14;border-radius:0;background:none}.links span{flex:1}.links b,.links small{display:block}.links i{font-style:normal;color:#f4c768;font-size:22px}
.legal{margin:28px -20px 0;padding:34px 20px;background:#140f08;border-top:1px solid #ffffff1f}.legal img{width:190px;height:auto;max-width:65%;display:block}
.legal .lg{display:flex;flex-wrap:wrap;gap:4px 28px;margin:28px 0}.legal .lg button{width:auto;margin:0;padding:8px 0;border:0;border-radius:0;background:none;text-align:left;text-transform:uppercase;letter-spacing:.5px;font-weight:800;font-size:14px;color:#a8a199}
.site .legal p{margin:0}.legal a{color:#e8e2d8;font-weight:700;text-decoration:none}.copy{margin:0 -20px -24px;padding:26px 20px 30px;background:#140f08;border-top:1px solid #ffffff1f;text-align:center;font-size:13px;color:#8b847b}
.ver{margin-top:26px;text-align:center}.site .ver p{margin:10px auto;font-size:13px}.ver b{color:#fff}#sheet{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;margin:0;padding:0;border:0;border-radius:0;background:#080b15}.sh-top{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px;background:#0f1430;border-bottom:1px solid #f4c76855}.sh-top button{width:auto;margin:0;padding:9px 16px}.sh-top b{color:#f4c768}
#sheet article{max-width:680px;margin:0 auto;padding:24px 20px 60px}#sheet h1{font-size:30px;line-height:1.2;margin:0}#sheet .lead{font-size:17px;color:#f4c768;margin:10px 0}#sheet section{padding:8px 0;border-bottom:1px solid #ffffff14}#sheet h2{display:block;font-size:19px}#sheet h2::after{display:none}#sheet section p{color:#c8cfe8;font-size:15.5px;line-height:1.75;margin:10px 0}#sheet h3{margin:26px 0 8px}.more{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.more button{margin:0;font-size:13px}#sheet .ver{color:#9aa4c4;font-size:13px}
#app .adm .seg button{padding:9px 2px;font-size:12px;white-space:nowrap;min-width:0}
.quick button{padding:13px 2px;min-width:0}.quick b{font-size:11px;white-space:nowrap}
@media(prefers-reduced-motion:reduce){.rec::before,.notice i,.radar{animation:none}}`;
document.head.append(look);
