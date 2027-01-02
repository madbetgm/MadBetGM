// Interface premium : avions, chargement, choix Démo/Réel, paramètres, gains personnels.
(() => {
Object.assign(ART, {
  aviad:['M-34 3C-24-8 4-11 24-8C34-6 37 0 32 4C20 11-6 11-22 8L-34-15L-25-15L-16 1Z','M-4 3L-22 28L-9 28L13 4ZM2-8L-8-22H1L13-8ZM17-5h9l4 5H17ZM35-18h3v40h-3Z'],
  jetav:['M-32-6H2Q26-8 38 1Q24 9 2 8H-32Z','M-6-5L-28-30H-17L14-5ZM-6 6L-28 30H-17L14 6ZM-30-6L-37-19H-29L-19-6ZM8-5q10-4 16 2H8ZM-38-3h6v7h-6Z'] });
const draw = sprite;
sprite = (c, id, x, y, size = 1, a = 0) => {
  if (c === cx && size === 1.35) { size = 2.3; x = Math.max(80, Math.min(495, x)); y = Math.max(62, Math.min(205, y)); }
  c.save(); c.shadowColor = GAMES[id][2]; c.shadowBlur = 16; draw(c, id, x, y, size, a); c.restore();
};
// Chargement commun à tous les jeux.
function loader(name, color, paint, tag) {
  const el = $('intro'), art = document.createElement('canvas'); art.width = art.height = 240; paint(art.getContext('2d'));
  clearTimeout(introTimer); el.hidden = true; el.className = ''; el.style.setProperty('--c', color);
  $('icon').replaceChildren(art); $('name').textContent = name; $('tag').textContent = tag; void el.offsetWidth; el.hidden = false;
  introTimer = setTimeout(() => { el.hidden = true; }, 15000);
}
// Logos originaux MadBetMG : un écusson par jeu.
const OTHERLOGO = { Grattage:['#f2b63d','✦'], Roulette:['#e0455f','◉'], 'Dés':['#3fc486','⚄'] };
window.logo = (c, key, size = 192, label = true) => {
  const game_ = GAMES[key], name = game_ ? game_[0] : key, color = game_ ? game_[2] : OTHERLOGO[key][0];
  c.canvas.width = c.canvas.height = size; c.scale(size / 96, size / 96);
  const bg = c.createLinearGradient(0, 0, 96, 96); bg.addColorStop(0, color); bg.addColorStop(.62, '#171b36'); bg.addColorStop(1, '#05060d');
  const gold = c.createLinearGradient(0, 0, 96, 96); gold.addColorStop(0, '#fff0b8'); gold.addColorStop(.5, '#c98a1d'); gold.addColorStop(1, '#ffdf8a');
  c.beginPath(); c.moveTo(48, 2); c.lineTo(90, 16); c.lineTo(90, 66); c.quadraticCurveTo(80, 86, 48, 94); c.quadraticCurveTo(16, 86, 6, 66); c.lineTo(6, 16); c.closePath();
  c.fillStyle = bg; c.fill(); c.strokeStyle = gold; c.lineWidth = 3; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (game_) { c.shadowColor = '#000'; c.shadowBlur = 6; draw(c, key, 48, 39, .95, ['aviad','jetav','rocketa'].includes(key) ? -.22 : 0); c.shadowBlur = 0; }
  else { c.fillStyle = '#fff'; c.font = '44px system-ui'; c.fillText(OTHERLOGO[key][1], 48, 40); }
  if (!label) return;
  c.font = 'italic 900 15px system-ui'; c.lineWidth = 3; c.strokeStyle = '#05060d'; c.strokeText(name, 48, 72, 76); c.fillStyle = gold; c.fillText(name, 48, 72, 76);
};
const badge = document.createElement('canvas'); badge.id = 'hlogo'; $('title').before(badge);
intro = id => { logo(badge.getContext('2d'), id, 96); loader(GAMES[id][0], GAMES[id][2], c => logo(c, id, 240, false), GAMES[id][4]); };
const OTHER = { Grattage:['#f2b63d','🎟️'], Roulette:['#e0455f','🎡'], 'Dés':['#3fc486','🎲'] };
const choose = window.chooseMode;
$('chooser').innerHTML = '<span class="brand"><img src="/brand/logo.svg" alt="MadBetMG" style="height:52px;max-width:100%;vertical-align:middle"></span><h3 id="gname"></h3><p>Choisissez votre mode de jeu</p><button data-m="real" class="pick real"><i>♛</i><b>Réel</b><small>Votre portefeuille en MGA</small></button><button data-m="demo" class="pick demo"><i>▶</i><b>Démo</b><small>Argent fictif, sans risque</small></button><button data-m="" class="ghost">Annuler</button>';
window.chooseMode = (name, open) => choose(name, () => {
  const o = OTHER[name];
  open();
});
// Paramètres et guide de chaque jeu.
const HOW = { aviad:'Deux mises indépendantes : sécurisez l’une, visez haut avec l’autre.', jetav:'Turbo règle le retrait automatique en un appui.',
  skyme:'Encaissez à tout moment pendant le vol.', oriz:'Encaissez avant la disparition.', protex:'Une seule mise, avec retrait automatique prudent.',
  splix:'Split partage un budget entre 1,50x et 3x.', rocketa:'Propulsion divise ou double la mise.', balona:'Encaissez avant que le ballon éclate.',
  helika:'La limite de pertes arrête la mise automatique.', kintana:'Encaissez avant la chute.',
  Grattage:'Achetez un ticket puis grattez. 3 symboles identiques gagnent. Retour théorique : 92 %.',
  Roulette:'Choisissez une couleur, pair, impair ou un numéro. Retour théorique : 97,3 %.', 'Dés':'Choisissez un seuil : un tirage en dessous gagne. Retour théorique : 96 %.' };
const dlg = $('rules');
const CODE = { Grattage:'scratch', Roulette:'roulette', 'Dés':'dice' };
const el = (tag, text, cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
const button = (text, run) => { const b = el('button', text); b.type = 'button'; b.onclick = run; return b; };
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const t = document.createElement('textarea'); t.value = text; dlg.append(t); t.select();
  const ok = document.execCommand('copy'); t.remove(); return ok;
}
function ticket(x, id, name, code) {
  const card = el('article', '', 'ticket ' + x.status), crash = !!GAMES[code];
  const mult = x.status === 'won' ? Number(x.multiplier).toFixed(2) + 'x' : '—';
  const end = x.point ? Number(x.point).toFixed(2) + 'x' : 'en attente';
  const gain = x.status === 'won' ? `+${fmt(x.payout)} MGA` : x.status === 'lost' ? 'Perdu' : 'En jeu';
  const when = new Date(x.at).toLocaleDateString('fr-FR');
  const info = [['Mise', fmt(x.stake)], [crash ? 'Retrait' : 'Gain ×', mult]];
  if (crash) info.push(['Fin du tour', end]);
  const grid = el('div', '', 'cells');
  info.forEach(([k, v]) => { const c = el('div', ''); c.append(el('small', k), el('b', v)); grid.append(c); });
  const out = el('small', ''), acts = el('div', '', 'acts');
  if (x.bet_id && x.status !== 'pending') acts.append(button('Envoyer au chat', async () => {
    try { await api(code + '/ticket', { bet: x.bet_id }); out.textContent = 'Envoyé au chat'; } catch (e) { out.textContent = e.message; }
  }));
  acts.append(button('Copier', async () => { out.textContent = await copy(`MadBetMG · ${name}\nID ${id}\n${when}\nMise ${fmt(x.stake)} MGA · ${gain}\n${info.slice(1).map(i => i.join(' ')).join(' · ')}${x.bet_id ? `\nRéf MB-${x.bet_id}` : ''}`) ? 'Copié' : 'Copie refusée par le navigateur'; }));
  card.append(el('small', `ID ${id} · ${when}`), el('strong', gain), grid, acts, out);
  return card;
}
async function myData(key, code) {
  const me = await api('aviad/me');
  if (GAMES[key]) return { id: me.id, history: (await api(key + '/lists')).mine.map(x => ({ ...x, id: 'tour ' + x.round_no, at: x.at || Date.now() })) };
  const rows = await table(code === 'scratch' ? 'mb_scratch_plays?' : 'mb_casino_plays?game=eq.' + code + '&');
  return { id: me.id, history: rows.map(x => ({ ...x, at: x.created_at, status: x.payout > 0 ? 'won' : 'lost' })) };
}
function settings(key) {
  const crash = !!GAMES[key], name = crash ? GAMES[key][0] : key, code = crash ? key : CODE[key];
  const part = (t, x) => { const [i, h] = t.startsWith('Mes mises') ? ['🎟️', 'Historique de vos tickets'] : META[t]; return `<details><summary><i>${i}</i><span><b>${t}</b><small>${h}</small></span><em>›</em></summary>${x}</details>`; };
  const META = { Avatar: ['🦁', 'Votre image de profil'], 'Règles et pourcentages': ['📘', 'Comment jouer et probabilités'], 'Mises et limites': ['💰', 'Minimum et maximum'], 'Jeu responsable': ['🛡️', 'Gardez le contrôle'], 'Déconnexion et sortie': ['🔌', 'Vos mises en cas de coupure'], 'Provably Fair': ['🔐', 'Vérifier l’équité'], 'Animations et son': ['🎵', 'Affichage, bruitages, musique'], 'Aide et contact': ['💬', 'Service client'] };
  const odds = crash ? `<p>Coefficient maximal de ${name} : ${fmt(CAPS[key])}x. Chance théorique d’atteindre :</p><div class="cells">` +
    [1.5, 2, 5, 10, 25, 100, 1000].filter(v => v <= CAPS[key]).map(v => `<div><small>${v}x</small><b>${(92 / v).toFixed(v > 100 ? 2 : 1)} %</b></div>`).join('') + '</div>' : '';
  const fair = crash ? '<p>L’empreinte est publiée avant le départ, sans révéler le résultat. La vérification se fait après le tour.</p><code id="fhash"></code><div id="flast"></div>'
    : '<p>Tirage aléatoire au moment de la mise. Ce jeu n’a pas encore de vérification Provably Fair.</p>';
  dlg.innerHTML = `<header class="phead"><span id="ava"></span><div><small>Paramètres · ${name}</small><b id="myid">…</b><small>ID non modifiable</small></div></header>` +
    part('Avatar', '<div id="avas"></div>') + part(`Mes mises sur ${name}`, '<div id="myhist">Chargement…</div>', true) +
    part('Règles et pourcentages', `<p>${crash ? 'Créer une interface premium, moderne et transparente dédiée aux règles des jeux et aux pourcentages sur MadBet.

1. Règles des jeux

- Présenter clairement les règles de chaque jeu.
- Expliquer le fonctionnement, les conditions de participation et les objectifs.
- Indiquer les mises minimales et maximales.
- Expliquer les conditions de gains et de pertes.
- Ajouter des exemples simples pour faciliter la compréhension.
- Chaque jeu doit avoir ses propres règles détaillées.

2. Pourcentages

- Afficher les pourcentages de redistribution, les taux de commission et les éventuels frais applicables.
- Présenter clairement le RTP (Return To Player) lorsqu'il est applicable.
- Indiquer les probabilités réelles lorsqu'elles sont connues et vérifiables.
- Ne jamais afficher de pourcentages inventés ou trompeurs.
- Préciser que les pourcentages ne garantissent jamais un gain individuel.

3. Design et organisation

- Interface sombre, élégante et premium.
- Présentation claire avec des sections bien séparées.
- Ajouter des icônes, des animations discrètes et des tableaux explicatifs.
- Interface responsive adaptée aux téléphones et ordinateurs.
- Informations accessibles à tous les utilisateurs.

Objectif : garantir une expérience de jeu transparente, professionnelle et compréhensible, afin que chaque joueur puisse connaître les règles et les pourcentages avant de participer. ' : ''}${HOW[key]}</p>${odds}`) +
    part('Mises et limites', '<div class="cells"><div><small>Mise minimale</small><b>100 MGA</b></div><div><small>Mise maximale</small><b>500 000 MGA</b></div></div>') +
    part('Jeu responsable', '<p>Réservé aux 18 ans et plus. Fixez un budget avant de jouer.</p><p>Ne jouez jamais pour récupérer une perte, et faites des pauses.</p>') +
    part('Aide et contact', '<p>Pour toute question sur un ticket, un dépôt ou un retrait :</p><p><a href="mailto:adminmadbetmg@gmail.com">adminmadbetmg@gmail.com</a></p>') +
    part('Déconnexion et sortie', `<p>${crash ? 'Une mise acceptée reste en jeu si vous quittez. Sans retrait automatique atteint, elle est perdue à la chute.' : 'Le résultat est fixé à l’achat, même si l’affichage est coupé.'}</p>`) +
    part('Provably Fair', fair) + part('Animations et son', '<div class="acts"><button type="button" id="o-anim"></button><button type="button" id="o-snd"></button><button type="button" id="o-mus"></button></div>') +
    '<form method="dialog"><button class="gold">Fermer</button></form>';
  const q = s => dlg.querySelector(s);
  const paint = () => {
    q('#ava').replaceChildren(avatarNode(AVATARS.indexOf(PREF.avatar)));
    [...q('#avas').children].forEach((b, i) => b.setAttribute('aria-pressed', AVATARS[i] === PREF.avatar));
    q('#o-anim').textContent = `Animations ${PREF.anim ? '● Activé' : '○ Coupé'}`;
    q('#o-snd').textContent = `Son ${sound ? '● Activé' : '○ Coupé'}`;
    q('#o-mus').textContent = `Musique ${PREF.music ? '● Activé' : '○ Coupé'}`;
  };
  AVATARS.forEach((a, i) => { const b = button('', () => { PREF.avatar = a; savePref(); syncAvatar(); paint(); }); b.append(avatarNode(i)); b.setAttribute('aria-label', 'Avatar ' + a); q('#avas').append(b); });
  q('#o-anim').onclick = () => { PREF.anim = !PREF.anim; savePref(); paint(); };
  q('#o-snd').onclick = () => { $('sound').click(); paint(); };
  q('#o-mus').onclick = () => { PREF.music = !PREF.music; savePref(); paint(); };
  const h = crash && state?.history?.[0];
  if (crash) q('#fhash').textContent = state?.seed_hash || '—';
  if (h) q('#flast').append(button(`Vérifier le tour n° ${h.round_no}`, async () => {
    const ok = await pointFrom(h.seed, key, h.round_no, h.rtp, h.cap) === Number(h.point) && hex(await crypto.subtle.digest('SHA-512', bytes(h.seed))) === h.seed_hash;
    q('#flast').replaceChildren(el('p', `${Number(h.point).toFixed(2)}x · ${ok ? 'conforme ✔' : 'non conforme ✘'}`), el('code', h.seed));
  }));
  // Chaque rubrique s’ouvre dans sa propre page.
  const back = button('‹ Retour', () => { dlg.classList.remove('sub'); dlg.querySelectorAll('details').forEach(d => { d.open = false; d.classList.remove('cur'); }); back.hidden = true; });
  back.className = 'back'; back.hidden = true; dlg.prepend(back); dlg.classList.remove('sub');
  dlg.querySelectorAll('details').forEach(d => {
    d.open = false;
    d.querySelector('summary').onclick = e => { e.preventDefault(); if (d.open) return; d.open = true; d.classList.add('cur'); dlg.classList.add('sub'); back.hidden = false; dlg.scrollTop = 0; };
  });
  paint(); dlg.showModal();
  myData(key, code).then(r => {
    usePref(r.id); paint(); q('#myid').textContent = r.id;
    q('#myhist').replaceChildren(...(r.history.length ? r.history.map(x => ticket(x, r.id, name, code)) : [el('p', 'Aucune mise sur ce jeu.')]));
  }).catch(e => { q('#myid').textContent = '—'; q('#myhist').textContent = e.message; });
}
// Préférences propres à chaque compte.
const refresh = () => api('aviad/me').then(r => { usePref(r.id); syncAvatar(); }).catch(() => usePref('invite'));
addEventListener('message', e => { if (e.data?.type === 'crash-token') refresh(); });
$('mode').addEventListener('click', refresh);
setTimeout(refresh);
$('help').textContent = '⚙️'; $('help').setAttribute('aria-label', 'Paramètres'); $('help').onclick = () => settings(game);
addEventListener('DOMContentLoaded', () => {
  for (const [id, key] of [['scratch', () => 'Grattage'], ['casino', () => $('ctitle').textContent]]) {
    const b = document.createElement('button'); b.textContent = '⚙️ Paramètres'; b.onclick = () => settings(key()); $(id).append(b);
  }
});
// Notification : uniquement les gains du compte connecté, dans l'écran du jeu.
toast = () => {}; $('toasts').remove();
const note1 = document.createElement('div'); note1.id = 'mywin'; note1.hidden = true; note1.setAttribute('role', 'status'); document.body.append(note1);
// Le gain reste à l’écran jusqu’à « Fermer » ; une fois fermé, il ne revient plus (mémorisé par compte).
const readWins = () => { try { return JSON.parse(localStorage.getItem('mb-gains:' + account)) || {}; } catch { return {}; } };
const memo = {}; let shownKey = '';
const wins = () => { const m = memo[account] ||= readWins(); m.todo ||= []; m.done ||= []; return m; };
const keep = () => { try { localStorage.setItem('mb-gains:' + account, JSON.stringify(wins())); } catch {} };
setInterval(() => {
  if (account === 'invite') { note1.hidden = true; shownKey = ''; return; }
  const m = wins();
  (state?.my_bets || []).forEach(b => {
    const key = mode + game + b.id;
    if (b.status !== 'won' || m.done.includes(key) || m.todo.some(w => w.key === key)) return;
    m.todo.push({ key, name: GAMES[game][0], x: b.multiplier, pay: b.payout }); keep();
  });
  const w = m.todo[0];
  if (!w) { note1.hidden = true; shownKey = ''; return; }
  if (shownKey === account + w.key) return;
  shownKey = account + w.key;
  const close = button('Fermer', () => { m.todo = m.todo.filter(t => t.key !== w.key); m.done = [...m.done, w.key].slice(-300); keep(); note1.hidden = true; shownKey = ''; });
  note1.replaceChildren(el('small', `🏆 ${w.name} · ${Number(w.x).toFixed(2)}x`), el('b', `+${fmt(w.pay)} MGA`), close); note1.hidden = false;
}, 300);
const winCss = document.createElement('style');
winCss.textContent = '#mywin{position:fixed!important;top:calc(64px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:25;display:flex;flex-direction:column;align-items:center;gap:4px;width:min(80vw,260px);padding:10px 14px;border-radius:18px;pointer-events:auto;border:2px solid #f2b63d;background:radial-gradient(circle at 50% 0,#4a380c,#0d1022 80%);color:#fff;box-shadow:0 12px 30px #000c}#mywin[hidden]{display:none!important}#mywin b{font-size:20px;color:#54f0a8}#mywin button{width:100%;background:linear-gradient(135deg,#fbe29b,#d9a23c);color:#14100a;font-weight:800}';
document.head.append(winCss);
addEventListener('offline', () => { if (mode !== 'real') return; boxes.forEach(b => { b.querySelector('[type=checkbox]').checked = false; }); say('Connexion perdue. Une mise acceptée reste sur le serveur (voir Paramètres).'); });
addEventListener('online', () => { say(''); if (mode === 'real' && !inLobby()) poll(); });
})();
