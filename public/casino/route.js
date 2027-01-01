// Adresses /casino/<jeu>/<page> : informe l'application et suit ses demandes.
(() => {
if (parent === window) return;
const slug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cards = () => [...document.querySelectorAll('#lobby .card')], name = c => slug(c.querySelector('b').textContent);
const PAGES = { game: '', history: 'historique', chat: 'chat' };
let current = '', routed = false, sent = '', wanted = '';
const open = () => document.querySelector('#casino[open],#jeu[open],#keno[open],#scratch[open]');
addEventListener('click', e => { const c = e.target.closest?.('#lobby .card'); if (c) current = name(c); }, true);
const tabButton = v => document.querySelector(`#views [data-v=${v}]`);
function report() {
  if (!routed) return;
  const view = document.body.dataset.view;
  if (view === 'game' && wanted) { const v = wanted; wanted = ''; return tabButton(v)?.click(); }
  const parts = open() ? [current] : view && view !== 'lobby' ? [current, PAGES[view]].filter(Boolean) : [];
  const k = parts.join('/');
  if (k !== sent) { sent = k; parent.postMessage({ type: 'mb-route', parts }, location.origin); }
}
new MutationObserver(report).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open', 'data-view'] });
addEventListener('message', e => {
  if (e.source !== parent || e.origin !== location.origin || e.data?.type !== 'mb-goto') return;
  const [game, page] = e.data.parts, k = e.data.parts.join('/');
  routed = true;
  if (k === sent) return;
  sent = k;
  const view = document.body.dataset.view;
  wanted = Object.keys(PAGES).find(v => PAGES[v] === page && page) || '';
  if (game && game === current && view !== 'lobby') return tabButton(wanted || 'game')?.click();
  open()?.close();
  if (view !== 'lobby') window.showLobby();
  if (game) cards().find(c => name(c) === game)?.click();
});
parent.postMessage({ type: 'mb-nav-ready' }, location.origin);
})();
