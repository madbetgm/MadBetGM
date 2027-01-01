// MadBetMG : fichiers statiques + API-Football (la clé reste ici, en cache).
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, 'public'), cache = new Map();
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp' };
const quota = { day: '', used: 0, pause: 0 };
const status = { last: null, error: null, fixtures: 0, odds: 0 };
async function foot(q, seconds) {
  const hit = cache.get(q);
  if (hit && Date.now() < hit.until) return hit.data;
  // Protège le quota : pause d'une heure si le compte est refusé, plafond par jour.
  const day = new Date().toISOString().slice(0, 10);
  if (quota.day !== day) Object.assign(quota, { day, used: 0 });
  if (Date.now() < quota.pause || quota.used >= (Number(process.env.API_DAILY_LIMIT) || 95)) throw new Error('Scores indisponibles pour le moment.');
  quota.used++;
  const data = (async () => {
    if (!process.env.API_FOOTBALL_KEY) throw new Error('Service des scores non configuré.');
    const r = await fetch('https://v3.football.api-sports.io/' + q, { headers: { 'x-apisports-key': process.env.API_FOOTBALL_KEY }, signal: AbortSignal.timeout(9000) });
    const j = await r.json(), errors = Object.values(j.errors || {});
    if (!r.ok || errors.length) { console.error('[foot]', errors.join(' ') || r.status); status.error = errors.join(' ') || String(r.status); if (/suspend|limit|token|subscription/i.test(status.error)) quota.pause = Date.now() + 36e5; throw new Error('Scores indisponibles pour le moment.'); }
    status.error = null;
    return j.response;
  })();
  const entry = { until: Date.now() + seconds * 1000, data };
  cache.set(q, entry);
  data.catch(e => { status.error ||= e.message; entry.until = Date.now() + 60000; });
  return data;
}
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
const live = require('./live.js')({ foot, cache, SB: () => SB });
// The Odds API remplace API-Football dès que ODDS_API_KEY est définie.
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
  if (p.startsWith('/api/standings/')) return json(200, []);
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
  if (!process.env.ODDS_API_KEY && !process.env.API_FOOTBALL_KEY) return { state: 'attente' };
  const limit = Number(process.env.API_DAILY_LIMIT) || 95;
  const empty = oddsApi.enabled ? status.remaining < 2 || /erreur (401|429)/.test(status.error || '')
    : quota.pause > Date.now() || (quota.day === new Date().toISOString().slice(0, 10) && quota.used >= limit);
  return { state: empty ? 'quota' : status.error ? 'attente' : 'ok' };
}
const every = Math.max(30, Number(process.env.LIVE_INTERVAL) || 900);
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, d) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)); };
  try {
    if (url.pathname === '/api/status') return json(200, { ...status, apiKey: !!(process.env.ODDS_API_KEY || process.env.API_FOOTBALL_KEY), source: oddsApi.enabled ? 'The Odds API' : 'API-Football', serviceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY });
    if (url.pathname === '/api/logos') return json(200, fs.existsSync(path.join(root, 'logos')) ? fs.readdirSync(path.join(root, 'logos')).filter(f => /\.(png|svg|webp)$/.test(f)) : []);
    if (url.pathname === '/api/login' && req.method === 'POST') return login(req, json);
    if (url.pathname === '/api/jeu' && req.method === 'POST') return jeu(req, json);
    if (url.pathname === '/api/jeu' && req.method === 'GET') return jeuData(req, url, json);
    if (url.pathname === '/api/livebets') return json(200, await live.list());
    if (url.pathname === '/api/livebet' && req.method === 'POST') return live.bet(req, json);
    if (url.pathname === '/api/tour') return tour(req, url, json);
    if (url.pathname === '/api/streams') return json(200, await streams());
    if (url.pathname === '/api/version') return json(200, version);
    if (url.pathname === '/api/etat') return json(200, etat());
    if (oddsApi.enabled && /^\/api\/(live|today|upcoming|match\/\d+|standings\/\d+\/\d+)$/.test(url.pathname)) return await oddsRoutes(url.pathname, json);
    if (url.pathname === '/api/live') return json(200, await foot('fixtures?live=all', every));
    if (url.pathname === '/api/today') return json(200, await foot('fixtures?date=' + new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10) + '&timezone=Indian/Antananarivo', 3600));
    if (url.pathname === '/api/upcoming') {
      const days = await Promise.allSettled([0, 1, 2].map(n => foot('fixtures?date=' + new Date(Date.now() + 3 * 36e5 + n * 864e5).toISOString().slice(0, 10) + '&timezone=Indian/Antananarivo', 3600)));
      if (days.every(d => d.status === 'rejected')) return json(503, { error: days[0].reason.message });
      const top = [1, 2, 3, 39, 140, 135, 78, 61, 6, 12], rank = f => { const i = top.indexOf(f.league.id); return i < 0 ? 99 : i; };
      const list = days.flatMap(d => d.value || []).filter(f => f.fixture.status.short === 'NS' && new Date(f.fixture.date) > Date.now());
      return json(200, list.sort((a, b) => rank(a) - rank(b) || a.fixture.date.localeCompare(b.fixture.date)).slice(0, 30).sort((a, b) => a.fixture.date.localeCompare(b.fixture.date)));
    }
    const t = url.pathname.match(/^\/api\/standings\/(\d{1,6})\/(\d{4})$/);
    if (t) return json(200, (await foot(`standings?league=${t[1]}&season=${t[2]}`, 21600))[0]?.league.standings.flat() || []);
    const m = url.pathname.match(/^\/api\/match\/(\d{1,10})$/);
    if (m) return json(200, (await foot('fixtures?id=' + m[1], every))[0] || null);
    let file = path.join(root, path.normalize(url.pathname));
    if (url.pathname === '/') file = path.join(root, 'index.html');
    const isFile = file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile();
    if (!isFile) {
      if (url.pathname.startsWith('/api/') || url.pathname.includes('.')) return json(404, { error: 'Introuvable' });
      file = path.join(root, 'index.html');
    }
    res.writeHead(200, { 'Content-Type': (types[file.split('.').pop()] || 'application/octet-stream') + (/\.(png|webp)$/.test(file) ? '' : '; charset=utf-8') });
    res.end(fs.readFileSync(file));
  } catch (e) { json(502, { error: e.message }); }
}).listen(process.env.PORT || 3000);

// Synchronise les matchs réels (cotes avant match et scores) vers Supabase.
const SB = 'https://oxjmimvtnqzwzzgxfgbu.supabase.co', SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
async function sendRows(rows) {
  const r = await fetch(SB + '/rest/v1/rpc/mb_foot_sync', { method: 'POST',
    headers: { apikey: SERVICE, Authorization: 'Bearer ' + SERVICE, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_rows: rows }) });
  if (!r.ok) throw new Error('Supabase ' + r.status);
}
async function syncFoot() {
  if (oddsApi.enabled) return sendRows(await oddsApi.rows());
  const day = n => new Date(Date.now() + n * 864e5 + 3 * 36e5).toISOString().slice(0, 10), tz = '&timezone=Indian/Antananarivo';
  const fixtures = [...await foot(`fixtures?date=${day(-1)}${tz}`, 3600), ...await foot(`fixtures?date=${day(0)}${tz}`, 3600)];
  fixtures.push(...await foot(`fixtures?date=${day(1)}${tz}`, 3600));
  const odds = new Map(), pages = Math.max(1, Number(process.env.ODDS_PAGES) || 5);
  for (const d of [0, 1]) for (let page = 1; page <= pages; page++) {
    let list;
    await new Promise(f => setTimeout(f, 6500)); // 10 requêtes par minute en offre gratuite
    try { list = await foot(`odds?date=${day(d)}${tz}&page=${page}`, 3600); } catch { break; }
    for (const o of list) {
    const bets = o.bookmakers[0]?.bets || [], v = (id, name) => Number(bets.find(b => b.id === id)?.values.find(x => x.value === name)?.odd) || null;
    const all = { 1: v(1, 'Home'), X: v(1, 'Draw'), 2: v(1, 'Away'), '+2.5': v(5, 'Over 2.5'), '-2.5': v(5, 'Under 2.5'), 'BTTS oui': v(8, 'Yes'), 'BTTS non': v(8, 'No') };
    if (all[1] && all.X && all[2]) odds.set(o.fixture.id, Object.fromEntries(Object.entries(all).filter(e => e[1])));
    }
    if (list.length < 10) break;
  }
  const rows = fixtures.map(f => ({ ext: f.fixture.id, league: f.league.name, home: f.teams.home.name, away: f.teams.away.name,
    starts: f.fixture.date, odds: odds.has(f.fixture.id) ? { ...odds.get(f.fixture.id), hl: f.teams.home.logo, al: f.teams.away.logo } : null, sh: f.score.fulltime.home, sa: f.score.fulltime.away,
    done: ['FT', 'AET', 'PEN'].includes(f.fixture.status.short), void: ['PST', 'CANC', 'ABD', 'AWD', 'WO'].includes(f.fixture.status.short) }));
  await sendRows(rows);
  Object.assign(status, { last: new Date().toISOString(), error: null, fixtures: rows.length, odds: odds.size });
}
if (SERVICE && (process.env.ODDS_API_KEY || process.env.API_FOOTBALL_KEY)) {
  const run = () => syncFoot().catch(e => { status.error ||= e.message; console.error('[sync]', e.message); });
  run(); setInterval(run, Math.max(600, Number(process.env.FOOT_SYNC) || (oddsApi.enabled ? 900 : 10800)) * 1000);
} else console.warn('[sync] désactivé : SUPABASE_SERVICE_ROLE_KEY ou ODDS_API_KEY manquante');
