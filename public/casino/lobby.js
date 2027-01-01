// Accueil rangé par famille de jeux : un titre, une explication, puis les jeux.
(() => {
const lobby = document.getElementById('lobby'), cards = [...lobby.querySelectorAll('.card')];
const name = c => c.querySelector('b').textContent;
const crash = Object.values(GAMES).map(g => g[0]);
const FAMILIES = [
  ['crash', '🚀', 'Crash', 'Encaissez avant la chute', crash],
  ['roulette', '🎡', 'Roulette et roue', 'La bille et la roue décident', ['Roulette', 'Roulette Américaine', 'Roue de la Fortune']],
  ['tirage', '🎱', 'Tirages', 'Choisissez vos numéros', ['Keno', 'Loto', 'Bingo']],
  ['cartes', '🃏', 'Cartes', 'Les tables du salon', ['Baccarat', 'Poker 3 cartes', 'Dragon Tiger', 'Andar Bahar', 'HiLo']],
  ['des', '🎲', 'Dés', 'Lancez et suivez le total', ['Dés', 'Sic Bo', 'Craps']],
  ['slots', '🎰', 'Machines à sous', 'Alignez les symboles', ['Slots 3 rouleaux', 'Slots 5 rouleaux']],
  ['instant', '✨', 'Jeux instantanés', 'Résultat immédiat', ['Grattage', 'Pile ou Face', 'Mines', 'Plinko']]
];
lobby.querySelectorAll('h3,.cards').forEach(e => e.remove());
const nav = document.createElement('div'); nav.id = 'families';
const search = document.getElementById('search'), none = search.nextElementSibling;
none.after(nav);
const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const groups = []; let chosen = '';
const filter = () => {
  const q = plain(search.value.trim()); let total = 0;
  for (const { id, title, h, g } of groups) {
    let n = 0;
    for (const c of g.children) {
      c.hidden = q ? !plain(name(c) + ' ' + title).includes(q) : !!chosen && chosen !== id;
      if (!c.hidden) n++;
    }
    h.hidden = g.hidden = !n; total += n;
  }
  none.hidden = total > 0;
  for (const b of nav.children) { const on = b.dataset.f === chosen; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
};
const chip = (id, label) => {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.f = id; b.textContent = label;
  b.onclick = () => { chosen = id; search.value = ''; filter(); scrollTo(0, 0); }; nav.append(b);
};
chip('', 'Tout');
search.oninput = () => { chosen = ''; filter(); };
search.onkeydown = e => { if (e.key === 'Enter') lobby.querySelector('.cards:not([hidden]) .card:not([hidden])')?.click(); };
for (const [id, icon, title, sub, list] of FAMILIES) {
  const found = list.map(n => cards.find(c => name(c) === n)).filter(Boolean); if (!found.length) continue;
  const h = document.createElement('h3'), g = document.createElement('div');
  h.id = 'f-' + id; h.innerHTML = `<i>${icon}</i><span>${title}<small>${sub}</small></span><em>${found.length}</em>`;
  g.className = 'cards'; g.dataset.f = id; g.append(...found); lobby.append(h, g);
  groups.push({ id, title, h, g }); chip(id, `${icon} ${title}`);
}
filter();
const css = document.createElement('style');
css.textContent = `
#families{display:flex;gap:6px;overflow-x:auto;padding:8px 0}#families button{flex:none;white-space:nowrap;border:1px solid #f2b63d55;border-radius:99px}#families button.on{background:#f2b63d;color:#22110c;font-weight:700}
#lobby h3{display:flex;align-items:center;gap:10px;margin:18px 0 0;padding:10px 12px;border-radius:14px 14px 0 0;scroll-margin-top:64px;border:1px solid var(--f);border-bottom:0;background:linear-gradient(90deg,color-mix(in srgb,var(--f) 35%,#12162a),#12162a)}
#lobby h3 i{font-style:normal;font-size:24px}#lobby h3 span{flex:1;font-size:17px}#lobby h3 small{display:block;font-size:11px;font-weight:400;color:#c3c9e6}#lobby h3 em{font-style:normal;font-size:12px;color:#c3c9e6}
#lobby h3+.cards{padding:10px;margin:0;border:1px solid var(--f);border-top:0;border-radius:0 0 14px 14px;background:#0e1122;grid-template-columns:repeat(auto-fill,minmax(82px,1fr))}
#lobby h3[hidden],#lobby .cards[hidden]{display:none}
#lobby .card>span{width:48px!important;height:48px!important;font-size:28px!important;border-radius:14px!important}#lobby .card svg{width:48px;height:48px}
#f-crash,[data-f=crash]{--f:#7c4dff}#f-roulette,[data-f=roulette]{--f:#d0354d}#f-tirage,[data-f=tirage]{--f:#d9a23c}#f-cartes,[data-f=cartes]{--f:#1f9d61}#f-des,[data-f=des]{--f:#2f86d6}#f-slots,[data-f=slots]{--f:#c93f98}#f-instant,[data-f=instant]{--f:#18a6a0}`;
document.head.append(css);
})();
