// Avatars premium et discussion : avatar, ID, date d'envoi et tickets vérifiés par le serveur.
const AVATARS = ['🦁','🐯','🦊','🐼','🐸','🦅','🐬','👑','🐺','🦄','🐲','🦈','🦉','🐘','🦍','🐆','🚀','💎','🔥','⚡'];
function avatarNode(i) {
  const e = document.createElement('span'); e.className = 'avx'; e.textContent = AVATARS[i] || AVATARS[0];
  e.style.setProperty('--h', (Math.max(0, i) * 47) % 360); return e;
}
(() => {
  const node = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const when = at => at ? new Date(at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const money = v => typeof fmt === 'function' ? fmt(v) : Number(v || 0).toLocaleString('fr-FR');
  // Vue admin : même bulle, même avatar et même ticket que dans la discussion des jeux.
  window.adminChatLine = (c, remove) => {
    const a = node('article', 'cm'), body = node('section', ''), head = node('header', '');
    head.append(node('b', '', `${c.full_name || 'Joueur'} · ID ${c.player || '—'}`), node('time', '', when(c.created_at)));
    body.append(head, node('em', 'cm-game', c.game), c.card ? ticketCard({ game: c.game, ...c.card }) : node('p', '', c.body), remove);
    a.append(avatarNode(c.avatar || 0), body); return a;
  };
  function ticketCard(k) {
    const won = k.status === 'won', c = node('span', 'tk ' + (won ? 'won' : 'lost')), top = node('span', 'tk-top'), grid = node('span', 'tk-grid');
    top.append(node('b', '', `${(typeof GAMES !== 'undefined' && GAMES[k.game]?.[0]) || k.game} · tour n° ${k.round_no}`), node('i', '', '✔ Vérifié'));
    for (const [label, value] of [['Mise', money(k.stake)], ['Retrait', won ? Number(k.multiplier).toFixed(2) + 'x' : '—'], ['Fin du tour', k.point ? Number(k.point).toFixed(2) + 'x' : 'en cours']]) {
      const cell = node('span', ''); cell.append(node('small', '', label), node('b', '', value)); grid.append(cell);
    }
    c.append(top, node('strong', '', won ? `+${money(k.payout)} MGA` : 'Perdu'), grid, node('small', 'tk-date', 'Mise du ' + when(k.at)));
    return c;
  }
  function chatLine(c) {
    const a = node('article', 'cm' + (c.mine ? ' mine' : '')), body = node('section', ''), head = node('header', '');
    head.append(node('b', '', 'ID ' + mask(c.player) + (c.mine ? ' · Vous' : '')), node('time', '', when(c.at)));
    body.append(head, c.card ? ticketCard(c.card) : node('p', '', c.body));
    if (c.reactions && mode === 'real') {
      const bar = node('div', 'rx');
      const chip = (emoji, text, cls) => { const b = node('button', cls, text); b.type = 'button'; b.onclick = async () => { picking = 0; try { await api(game + '/react', { id: c.id, emoji }); painted = ''; } catch (e) { say(e.message); } }; return b; };
      for (const [emoji, n] of Object.entries(c.reactions)) bar.append(chip(emoji, emoji + ' ' + n, c.myr?.includes(emoji) ? 'on' : ''));
      const add = node('button', 'add', '☺'); add.type = 'button'; add.setAttribute('aria-label', 'Réagir');
      const pick = node('span', 'pick-rx'); pick.hidden = picking !== c.id; for (const e of ['👍', '❤️', '😂', '🔥', '👏', '🎉']) pick.append(chip(e, e, ''));
      add.onclick = () => { pick.hidden = !pick.hidden; picking = pick.hidden ? 0 : c.id; };
      bar.append(add, pick); body.append(bar);
    }
    a.append(avatarNode(c.avatar || 0), body); return a;
  }
  let painted = '', missing = 0, picking = 0;
  const absent = e => /could not find|does not exist|schema cache|404/i.test(e.message);
  // Tant que le script SQL 24 n'est pas exécuté, l'ancien chat reste utilisable.
  window.renderChat = async (g, md, old) => {
    let list = old;
    if (Date.now() > missing) try { list = await api(g + '/chatList'); } catch (e) { if (absent(e)) missing = Date.now() + 60000; else return; }
    if (g !== game || md !== mode) return;
    const box = $('chat'), sign = g + md + JSON.stringify(list);
    if (sign === painted && box.childElementCount === list.length) return;
    const bottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40 || !box.childElementCount;
    painted = sign; const top = box.scrollTop; box.replaceChildren(...list.map(chatLine));
    box.scrollTop = bottom ? box.scrollHeight : top;
  };
  const REF = /MB-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
  // Un historique copié puis collé contient sa référence : il part comme ticket vérifié.
  window.sendChat = async text => {
    const ref = text.match(REF)?.[1];
    if (ref) return api(game + '/ticket', { bet: ref });
    if (text.length > 120) throw new Error('Message trop long (120 caractères maximum).');
    return api(game + '/chat', { text });
  };
  window.syncAvatar = () => { if (mode === 'real' && token) api('aviad/avatar', { avatar: Math.max(0, AVATARS.indexOf(PREF.avatar)) }).catch(() => {}); };
  const css = document.createElement('style');
  css.textContent = `
.avx{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;font-size:22px;line-height:1;border:2px solid transparent;background:radial-gradient(circle at 35% 28%,hsl(var(--h) 70% 55%),hsl(var(--h) 60% 14%) 75%) padding-box,conic-gradient(from 20deg,#fff0b8,#c98a1d,#ffdf8a,#8a6a2a,#fff0b8) border-box;box-shadow:0 4px 10px #0009,inset 0 2px 4px #ffffff40}
#chat .cm{display:flex;gap:8px;align-items:flex-end;margin:10px 0;max-width:94%}#chat .cm.mine{margin-left:auto;flex-direction:row-reverse}
#chat .cm>section{display:block;min-width:0;margin:0;padding:8px 11px;border-radius:16px 16px 16px 4px;border:1px solid #33406a;background:linear-gradient(140deg,#222b4d,#151b31)}
#chat .cm.mine>section{border-radius:16px 16px 4px 16px;border-color:#d9a23c;background:linear-gradient(140deg,#3b2e12,#1d1a24)}
#chat .cm header{position:static;display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;margin:0;padding:0;border:0;background:none;box-shadow:none}
#chat .cm header b{font-size:11px;color:#f2b63d}#chat .cm time{font-size:10px;color:#9aa3c7}#chat .cm p{margin:4px 0 0;font-size:13px;overflow-wrap:anywhere}
.rx{position:relative;display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}#chat .rx button{width:auto;min-width:0;margin:0;padding:1px 8px;font-size:12px;line-height:1.6;border-radius:99px;border:1px solid #33406a;background:#0b0f1f}#chat .rx button.on{border-color:#f2b63d;background:#3b2e12}#chat .rx button.add{opacity:.7}
.pick-rx{position:absolute;bottom:100%;left:0;z-index:5;display:flex;gap:3px;padding:5px;border-radius:99px;background:#121735;border:1px solid #f2b63d;box-shadow:0 6px 18px #000c}#chat .cm.mine .pick-rx{left:auto;right:0}.pick-rx[hidden]{display:none}
.tk{display:block;margin-top:6px;min-width:210px;padding:10px;border-radius:14px;text-align:center;border:1px solid transparent;background:linear-gradient(160deg,#1a2040,#090b17) padding-box,linear-gradient(135deg,#8a90ad,#2a3354,#8a90ad) border-box}
.tk.won{background:radial-gradient(circle at 50% 0,#4a380c,#0d1022 75%) padding-box,linear-gradient(135deg,#fff0b8,#8a6a2a 45%,#ffdf8a) border-box;box-shadow:0 0 16px #f2b63d44}
.tk-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px}.tk-top i{font-style:normal;font-weight:800;font-size:10px;color:#54f0a8;border:1px solid #2f9e6b;border-radius:99px;padding:1px 7px;white-space:nowrap}
.tk>strong{display:block;margin:6px 0;font-size:22px;color:#aab2d5}.tk.won>strong{color:#ffd166}
.tk-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.tk-grid>span{display:block;padding:5px 2px;border-radius:9px;background:#ffffff0d}.tk-grid small{display:block;font-size:9px;color:#9aa3c7}.tk-grid b{font-size:12px}.tk-date{display:block;margin-top:6px;font-size:9px;color:#9aa3c7}
#rules #avas{grid-template-columns:repeat(5,1fr);gap:10px;justify-items:center}#rules #avas button{display:grid;place-items:center;width:100%;aspect-ratio:1;max-width:72px;padding:0;margin:0;border-radius:18px;border:1px solid #2a3354;background:linear-gradient(160deg,#1d2340,#0b0f1f)}
#rules #avas button .avx{width:76%;height:auto;aspect-ratio:1;font-size:clamp(20px,6.5vw,30px)}#rules #avas button[aria-pressed=true]{border:2px solid #f2b63d;box-shadow:0 0 14px #f2b63d88;background:linear-gradient(160deg,#4a380c,#171430)}
#rules #ava .avx{width:60px;height:60px;font-size:32px}
#rules.sub>form{display:block!important}`;
  document.head.append(css);
})();
