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
const ABOUT = {
  AviaD:'L’avion monte', JetAv:'Le jet accélère', SkyMe:'Saut en parachute', OriZ:'La soucoupe s’élève', ProteX:'Sous le bouclier', SpliX:'La spirale', Rocketa:'La fusée décolle', Balona:'Le ballon gonfle', Helika:'L’hélicoptère', Kintana:'L’étoile filante',
  Roulette:'Un seul zéro', 'Roulette Américaine':'Zéro et double zéro', 'Roue de la Fortune':'Faites tourner', Keno:'80 numéros', Loto:'Vos numéros', Bingo:'Remplissez la grille',
  Baccarat:'Joueur ou banque', 'Poker 3 cartes':'Trois cartes', 'Dragon Tiger':'La carte la plus haute', 'Andar Bahar':'Quel côté ?', HiLo:'Plus haut ou plus bas',
  'Dés':'Sous le seuil', 'Sic Bo':'Trois dés', Craps:'Le lancer décide', 'Slots 3 rouleaux':'Classique', 'Slots 5 rouleaux':'Cinq rouleaux',
  Grattage:'Grattez et découvrez', 'Pile ou Face':'Une pièce, deux côtés', Mines:'Évitez les bombes', Plinko:'La bille descend' };
for (const c of cards) if (ABOUT[name(c)]) { const d = document.createElement('em'); d.textContent = ABOUT[name(c)]; c.append(d); }
// Un jeu absent des familles reste visible.
const known = new Set(FAMILIES.flatMap(f => f[4])), rest = cards.map(name).filter(n => !known.has(n));
if (rest.length) FAMILIES.push(['autres', '➕', 'Autres jeux', 'Aussi disponibles', rest]);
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
#families{position:sticky;top:66px;z-index:4;display:flex;gap:8px;overflow-x:auto;padding:10px 0;margin-bottom:4px;background:#0b0e1df5;scrollbar-width:none}#families button{flex:none;white-space:nowrap;padding:9px 16px;border:1px solid #f2b63d40;border-radius:99px;background:#12162a}#families button.on{background:linear-gradient(135deg,#ffe29a,#f2b63d);color:#1b1204;font-weight:800}
#lobby h3{display:flex;align-items:center;gap:12px;margin:34px 2px 14px;padding:0 0 12px;border-bottom:1px solid color-mix(in srgb,var(--f,#f2b63d) 55%,transparent)}
#lobby h3 i{font-style:normal;font-size:22px;width:44px;height:44px;display:grid;place-items:center;border-radius:14px;background:color-mix(in srgb,var(--f,#f2b63d) 28%,#0e1122)}#lobby h3 span{flex:1;font-size:19px}#lobby h3 small{display:block;font-size:12px;font-weight:400;color:#9aa3c7}#lobby h3 em{font-style:normal;font-size:12px;color:#c3c9e6;padding:3px 11px;border-radius:99px;background:#ffffff0d}
#lobby h3+.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;margin:0;padding:0}
#lobby h3[hidden],#lobby .cards[hidden],#lobby .card[hidden]{display:none}
#lobby .cards .card{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0;width:auto;padding:20px 10px 16px;border-radius:22px;border:1px solid #ffffff14;background:radial-gradient(circle at 50% 0,color-mix(in srgb,var(--f,#f2b63d) 30%,#171c36),#0e1123 72%);box-shadow:0 12px 24px #0007}
#lobby .cards .card>span{width:68px!important;height:68px!important;font-size:36px!important;border-radius:20px!important}#lobby .cards .card canvas,#lobby .cards .card svg{width:68px;height:68px}
#lobby .cards .card b{font-size:14px;color:#fff;line-height:1.25}#lobby .cards .card small{display:none}#lobby .card>em{font-style:normal;font-size:11.5px;color:#9aa3c7;line-height:1.35}
#f-crash,[data-f=crash]{--f:#7c4dff}#f-roulette,[data-f=roulette]{--f:#d0354d}#f-tirage,[data-f=tirage]{--f:#d9a23c}#f-cartes,[data-f=cartes]{--f:#1f9d61}#f-des,[data-f=des]{--f:#2f86d6}#f-slots,[data-f=slots]{--f:#c93f98}#f-instant,[data-f=instant]{--f:#18a6a0}`;
document.head.append(css);
})();
