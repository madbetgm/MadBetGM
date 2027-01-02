// MadBetMG : fichiers statiques + The Odds API (la clé reste sur le serveur).
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, 'public');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp' };
const status = { last: null, error: null, fixtures: 0, odds: 0 };
const tries = new Map();
async function login(req, json) {
  try {
    let raw = ''; for await (const c of req) { raw += c; if (raw.length > 2000) throw new Error(); }
    const { phone, password } = JSON.parse(raw), key = String(phone).replace(/\D/g, '').replace(/^(261|0)/, ''), now = Date.now();
    const t = tries.get(key)?.until > now ? tries.get(key) : { n: 0, until: now + 9e5 };
    if (++t.n > 8) return json(429, { error: 'Trop de tentatives. Réessayez dans 15 minutes.' });
    tries.set(key, t);
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!service) return json(503, { error: 'Connexion indisponible pour le moment.' });
    const post = (p, k, body) => fetch(SB + p, { method: 'POST', headers: { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(9000) });
    const email = await (await post('/rest/v1/rpc/mb_phone_email', service, { p_phone: key })).json();
    const r = typeof email === 'string' && await post('/auth/v1/token?grant_type=password', 'sb_publishable_MYXR0wBHSJvp9a9vLXZ6LA_izdFuMIP', { email, password });
    if (!r || !r.ok) return json(401, { error: 'Numéro ou mot de passe incorrect.' });
    const s = await r.json(); tries.delete(key);
    json(200, { access_token: s.access_token, refresh_token: s.refresh_token });
  } catch { json(400, { error: 'Connexion impossible. Réessayez.' }); }
}
const { play } = require('./public/casino/jeux.js'), { randomInt } = require('node:crypto');
async function jeuData(req, url, json) {
  try {
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY, game = url.searchParams.get('game') || '';
    if (!service || !/^[a-z0-9]{1,12}$/.test(game)) return json(503, { error: 'Données indisponibles.' });
    const me = await fetch(SB + '/auth/v1/user', { headers: { apikey: service, Authorization: req.headers.authorization || '' } });
    if (!me.ok) return json(401, { error: 'Reconnectez-vous.' });
    const id = (await me.json()).id, get = async p => { const r = await fetch(SB + '/rest/v1/' + p, { headers: { apikey: service, Authorization: 'Bearer ' + service } }); if (!r.ok) throw new Error(); return r.json(); };
    const [wallet, history] = await Promise.all([get(`cash_wallets?select=balance&user_id=eq.${id}`), get(`mb_casino_plays?select=stake,payout,created_at&user_id=eq.${id}&game=eq.${game}&order=id.desc&limit=10`)]);
    json(200, { balance: wallet[0]?.balance ?? 0, history });
  } catch { json(502, { error: 'Données indisponibles.' }); }
}
const { SHARED, draw } = require('./rounds.js');
async function tour(req, url, json) {
  try {
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY, id = Number(url.searchParams.get('id')), h = { apikey: service, Authorization: 'Bearer ' + service };
    const me = await fetch(SB + '/auth/v1/user', { headers: { apikey: service, Authorization: req.headers.authorization || '' } });
    if (!me.ok || !Number.isInteger(id)) return json(401, { error: 'Reconnectez-vous.' });
    const uid = (await me.json()).id, [t] = await (await fetch(SB + `/rest/v1/mb_rounds?id=eq.${id}&user_id=eq.${uid}`, { headers: h })).json();
    if (!t || Date.now() < (t.no + 1) * 30000) return json(425, { error: 'Tour en cours.' });
    await fetch(SB + '/rest/v1/rpc/mb_round_settle', { method: 'POST', headers: h });
    const [w] = await (await fetch(SB + `/rest/v1/cash_wallets?select=balance&user_id=eq.${uid}`, { headers: h })).json();
    json(200, { ...draw(t.game, t.no, t.choice, t.stake), balance: w.balance });
  } catch { json(502, { error: 'Résultat indisponible : consultez l’historique.' }); }
}
async function jeu(req, json) {
  try {
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!service) return json(503, { error: 'Jeu indisponible pour le moment.' });
    const me = await fetch(SB + '/auth/v1/user', { headers: { apikey: service, Authorization: req.headers.authorization || '' } });
    if (!me.ok) return json(401, { error: 'Reconnectez-vous.' });
    let raw = ''; for await (const c of req) { raw += c; if (raw.length > 2000) throw new Error('Requête invalide.'); }
    const { game, choice, stake } = JSON.parse(raw);
    if (SHARED.includes(game)) {
      const now = Date.now() / 1000, no = Math.floor(now / 30);
      if (now % 30 > 25) return json(400, { error: 'Mises fermées : attendez le tour suivant.' });
      const out = draw(game, no, choice, stake);
      const p = await fetch(SB + '/rest/v1/rpc/mb_round_bet', { method: 'POST', headers: { apikey: service, Authorization: 'Bearer ' + service, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_user: (await me.json()).id, p_game: game, p_no: no, p_choice: String(choice), p_stake: stake, p_payout: out.payout, p_result: out.result || 0 }) });
      const id = await p.json(); if (!p.ok) return json(400, { error: id.message || 'Mise refusée.' });
      return json(200, { ticket: id, wait: Math.ceil((no + 1) * 30 - now) + 1 });
    }
    const r = play(game, choice, stake, n => randomInt(n));
    const s = await fetch(SB + '/rest/v1/rpc/mb_jeu_regler', { method: 'POST', headers: { apikey: service, Authorization: 'Bearer ' + service, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_user: (await me.json()).id, p_game: game, p_choice: String(choice), p_stake: stake, p_payout: r.payout }) });
    const j = await s.json(); if (!s.ok) return json(400, { error: j.message || 'Mise refusée.' });
    json(200, { ...r, balance: j });
  } catch (e) { json(400, { error: e.message }); }
}
// Matchs, cotes et scores : The Odds API uniquement.
async function pendingMatches() {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!k) return [];
  const r = await fetch(SB + '/rest/v1/mb_matches?select=league,starts&kind=eq.foot&done=is.false&void=is.false&starts=lt.' + new Date().toISOString() + '&order=starts.desc&limit=200',
    { headers: { apikey: k, Authorization: 'Bearer ' + k }, signal: AbortSignal.timeout(9000) });
  return r.ok ? r.json() : [];
}
const oddsApi = require('./odds.js')({ status, pending: pendingMatches });
const localDay = d => new Date(new Date(d).getTime() + 3 * 36e5).toISOString().slice(0, 10);
async function oddsRoutes(p, json) {
  const list = await oddsApi.board(), id = p.match(/^\/api\/match\/(\d+)$/);
  if (!list.length && status.error) return json(503, { error: 'Scores indisponibles pour le moment.' });
  if (p === '/api/live') return json(200, list.filter(f => f.fixture.status.short === 'LIVE'));
  if (p === '/api/today') return json(200, list.filter(f => localDay(f.fixture.date) === localDay(Date.now())));
  if (p === '/api/upcoming') return json(200, list.filter(f => f.fixture.status.short === 'NS').slice(0, 30));
  return json(200, list.find(f => f.fixture.id === Number(id?.[1])) || null);
}
const streams = require('./streams.js')(), version = require('./version.js');
// État public des scores : aucun détail technique n'est envoyé aux joueurs.
function etat() {
  if (!oddsApi.enabled) return { state: 'attente' };
  return { state: status.remaining < 2 || /erreur (401|429)/.test(status.error || '') ? 'quota' : status.error ? 'attente' : 'ok' };
}
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, d) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)); };
  try {
    if (url.pathname === '/api/status') return json(200, { ...status, apiKey: oddsApi.enabled, source: 'The Odds API', serviceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY });
    if (url.pathname === '/api/logos') return json(200, fs.existsSync(path.join(root, 'logos')) ? fs.readdirSync(path.join(root, 'logos')).filter(f => /\.(png|svg|webp)$/.test(f)) : []);
    if (url.pathname === '/api/login' && req.method === 'POST') return login(req, json);
    if (url.pathname === '/api/jeu' && req.method === 'POST') return jeu(req, json);
    if (url.pathname === '/api/jeu' && req.method === 'GET') return jeuData(req, url, json);
    if (url.pathname === '/api/tour') return tour(req, url, json);
    if (url.pathname === '/api/streams') return json(200, await streams());
    if (url.pathname === '/api/version') return json(200, version);
    if (url.pathname === '/api/etat') return json(200, etat());
    if (/^\/api\/(live|today|upcoming|match\/\d+)$/.test(url.pathname)) return await oddsRoutes(url.pathname, json);
    let file = path.join(root, path.normalize(url.pathname));
    if (url.pathname === '/') file = path.join(root, 'index.html');
    const isFile = file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile();
    if (!isFile) {
      if (url.pathname.startsWith('/api/') || url.pathname.includes('.')) return json(404, { error: 'Introuvable' });
      file = path.join(root, 'index.html');
    }
    const image = /\.(png|webp|svg)$/.test(file), info = fs.statSync(file), tag = `W/"${info.size}-${Math.round(info.mtimeMs)}"`;
    const head = { 'Content-Type': (types[file.split('.').pop()] || 'application/octet-stream') + (/\.(png|webp)$/.test(file) ? '' : '; charset=utf-8'),
      'Cache-Control': image ? 'public, max-age=3600' : 'no-cache', ETag: tag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    let body = fs.readFileSync(file);
    if (!/\.(png|webp)$/.test(file) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = require('node:zlib').gzipSync(body); head['Content-Encoding'] = 'gzip'; }
    res.writeHead(200, head);
    res.end(body);
  } catch (e) { json(502, { error: e.message }); }
}).listen(process.env.PORT || 3000);

// Synchronise les matchs réels (cotes avant match et scores) vers Supabase.
const SB = 'https://oxjmimvtnqzwzzgxfgbu.supabase.co', SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
async function sendRows(rows) {
  const r = await fetch(SB + '/rest/v1/rpc/mb_foot_sync', { method: 'POST',
    headers: { apikey: SERVICE, Authorization: 'Bearer ' + SERVICE, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_rows: rows }) });
  if (!r.ok) throw new Error('Supabase ' + r.status);
}
const syncFoot = async () => sendRows(await oddsApi.rows());
if (SERVICE && oddsApi.enabled) {
  const run = () => syncFoot().catch(e => { status.error ||= e.message; console.error('[sync]', e.message); });
  run(); setInterval(run, Math.max(600, Number(process.env.FOOT_SYNC) || 900) * 1000);
} else console.warn('[sync] désactivé : SUPABASE_SERVICE_ROLE_KEY ou ODDS_API_KEY manquante');

// Moteur des tours crash : le serveur les fait avancer, la base signale les téléphones.
if (SERVICE) {
  let down = false;
  const tick = async () => {
    let wait = 3000;
    try {
      const r = await fetch(SB + '/rest/v1/rpc/mb_crash_tick_rt', { method: 'POST', signal: AbortSignal.timeout(5000),
        headers: { apikey: SERVICE, Authorization: 'Bearer ' + SERVICE, 'Content-Type': 'application/json' }, body: '{}' });
      if (!r.ok) throw new Error(r.status + ' ' + await r.text());
      wait = Number(await r.json()) || 500; down = false;
    } catch (e) { if (!down) console.warn('[tick]', e.message); down = true; }
    setTimeout(tick, wait);
  };
  tick();
}
