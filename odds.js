// The Odds API (v4) : matchs, cotes et scores. La clé reste sur le serveur.
const NAMES = { soccer_epl: 'Premier League', soccer_spain_la_liga: 'La Liga', soccer_italy_serie_a: 'Serie A',
  soccer_france_ligue_one: 'Ligue 1', soccer_germany_bundesliga: 'Bundesliga', soccer_uefa_champs_league: 'Champions League',
  soccer_uefa_europa_league: 'Europa League', soccer_netherlands_eredivisie: 'Eredivisie', soccer_portugal_primeira_liga: 'Liga Portugal' };
const HOUR = 36e5, num = v => v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null;
// Identifiant texte de l'API -> entier stable (52 bits) pour la colonne « ext » de la base.
const toId = id => parseInt(String(id).slice(0, 13), 16);
// pending() : [{ league, starts }] matchs déjà enregistrés et pas encore terminés.
module.exports = ({ env = process.env, status = {}, fetcher = fetch, now = () => Date.now(), pending = async () => [] } = {}) => {
  const fs = require('node:fs'), file = env.ODDS_CACHE, key = env.ODDS_API_KEY, cache = new Map(), matches = new Map(), spent = { day: '', used: 0, pause: 0 };
  const leagues = (env.ODDS_LEAGUES || Object.keys(NAMES).join(',')).split(',').map(s => s.trim()).filter(s => /^soccer_[a-z0-9_]+$/.test(s));
  const limit = () => Number(env.ODDS_DAILY_LIMIT) || 16, ttl = (name, d) => (Number(env[name]) || d) * 1000;
  // Réponse en cache ; en cas d'erreur ou de quota épuisé, on garde les dernières données reçues.
  // Le cache survit aux redémarrages : un redémarrage ne repaie pas les mêmes cotes.
  if (file) try {
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    Object.assign(spent, d.spent);
    for (const [id, e] of d.cache) cache.set(id, { until: e.until, value: e.value, data: e.value });
  } catch {}
  const save = () => { if (file) try { fs.writeFileSync(file, JSON.stringify({ spent, cache: [...cache].map(([id, e]) => [id, { until: e.until, value: e.value }]) })); } catch {} };
  async function call(path, params, cost, life) {
    const id = path + JSON.stringify(params), hit = cache.get(id);
    if (hit && now() < hit.until) return hit.data;
    const day = new Date(now()).toISOString().slice(0, 10);
    if (spent.day !== day) Object.assign(spent, { day, used: 0 });
    if (cost && (now() < spent.pause || spent.used + cost > limit() || status.remaining < cost)) return hit?.value || null;
    spent.used += cost;
    const entry = { until: now() + life, value: hit?.value || null };
    cache.set(id, entry);
    entry.data = (async () => {
      try {
        const r = await fetcher(`https://api.the-odds-api.com/v4/sports/${path}?` + new URLSearchParams({ apiKey: key, ...params }), { signal: AbortSignal.timeout(9000) });
        const left = num(r.headers.get('x-requests-remaining'));
        if (left !== null) status.remaining = left;
        if (!r.ok) {
          if (r.status === 401 || r.status === 429) spent.pause = now() + HOUR;
          throw new Error('The Odds API : erreur ' + r.status);
        }
        entry.value = await r.json();
        status.error = null;
      } catch (e) { status.error = e.message; entry.until = now() + 60000; }
      entry.data = entry.value;
      save();
      return entry.value;
    })();
    return entry.data;
  }
  function keep(league, e) {
    const m = matches.get(e.id) || { id: e.id, league, odds: null, oddsAt: 0, sh: null, sa: null, done: false };
    Object.assign(m, { home: e.home_team, away: e.away_team, starts: e.commence_time });
    matches.set(e.id, m);
    return m;
  }
  function readOdds(m, books) {
    const out = {}; let at = 0;
    for (const b of books || []) for (const k of b.markets || []) {
      const price = name => num(k.outcomes.find(o => o.name === name)?.price);
      if (k.key === 'h2h' && !out['1']) {
        const a = price(m.home), x = price('Draw'), z = price(m.away);
        if (a && x && z) { Object.assign(out, { 1: a, X: x, 2: z }); at = Date.parse(k.last_update || b.last_update) || 0; }
      }
      if (k.key === 'totals' && !out['+2.5']) {
        const line = name => num(k.outcomes.find(o => o.name === name && o.point === 2.5)?.price);
        const over = line('Over'), under = line('Under');
        if (over && under) Object.assign(out, { '+2.5': over, '-2.5': under });
      }
    }
    if (out['1']) { m.odds = out; m.oddsAt = at; }
  }
  async function refresh() {
    if (!key) throw new Error('Service des scores non configuré.');
    const waiting = await pending().catch(() => []);
    const wanted = [];
    for (const league of leagues) {
      // La liste des événements est gratuite : elle évite de payer pour un championnat sans match.
      for (const e of await call(league + '/events', { dateFormat: 'iso' }, 0, 900000) || []) keep(league, e);
      const mine = () => [...matches.values()].filter(m => m.league === league), t = now();
      // Scores payés seulement quand un match doit être terminé (110 minutes après le début).
      const live = mine().some(m => !m.done && t - Date.parse(m.starts) > 110 * 60000 && t - Date.parse(m.starts) < 4 * HOUR);
      const unsettled = waiting.some(w => w.league === (NAMES[league] || league) && t - Date.parse(w.starts) < 72 * HOUR);
      if (live || unsettled) for (const s of await call(league + '/scores', { daysFrom: '3', dateFormat: 'iso' }, 2, ttl('SCORES_TTL', 3600)) || []) {
        const m = keep(league, s), goals = team => num(s.scores?.find(x => x.name === team)?.score);
        m.sh = goals(m.home); m.sa = goals(m.away);
        m.done = !!s.completed && m.sh !== null && m.sa !== null;
      }
      const next = Math.min(...mine().map(m => Date.parse(m.starts) - t).filter(d => d > 0));
      if (next < 48 * HOUR) wanted.push([next, league]);
    }
    // Les championnats dont le match est le plus proche sont servis en premier.
    for (const [, league] of wanted.sort((a, b) => a[0] - b[0])) {
      for (const o of await call(league + '/odds', { regions: env.ODDS_REGIONS || 'eu', markets: 'h2h,totals', oddsFormat: 'decimal', dateFormat: 'iso' }, 2,
        ttl('ODDS_TTL', 86400)) || []) {
        const known = matches.get(o.id), m = keep(league, o);
        // L'heure de la liste des événements, plus fraîche que des cotes en cache, reste prioritaire.
        if (known) m.starts = known.starts;
        readOdds(m, o.bookmakers);
      }
    }
    for (const [id, m] of matches) if (now() - Date.parse(m.starts) > 96 * HOUR) matches.delete(id);
    Object.assign(status, { fixtures: matches.size, odds: [...matches.values()].filter(m => m.odds).length });
  }
  // Même forme que API-Football, pour que l'interface existante l'affiche.
  function fixture(m) {
    const since = now() - Date.parse(m.starts), live = !m.done && since >= 0 && since < 3 * HOUR;
    const short = m.done ? 'FT' : live ? 'LIVE' : since < 0 ? 'NS' : 'TBD';
    // Une cote en direct de plus de 5 minutes n'est pas affichée.
    const odds = m.done || !m.odds || (since >= 0 && !(live && now() - m.oddsAt < 300000)) ? null : m.odds;
    const team = name => ({ name, logo: '' });
    return { fixture: { id: toId(m.id), date: m.starts, status: { short, elapsed: null } }, league: { id: 0, name: NAMES[m.league] || m.league, country: '', season: 0 },
      teams: { home: team(m.home), away: team(m.away) }, goals: { home: m.sh, away: m.sa }, score: { fulltime: { home: m.sh, away: m.sa } }, odds };
  }
  let running = null;
  async function board() {
    running ||= refresh().finally(() => { running = null; });
    await running;
    return [...matches.values()].map(fixture).sort((a, b) => a.fixture.date.localeCompare(b.fixture.date));
  }
  // Lignes attendues par mb_foot_sync.
  async function rows() {
    await board();
    status.last = new Date(now()).toISOString();
    return [...matches.values()].map(m => ({ ext: toId(m.id), league: NAMES[m.league] || m.league, home: m.home, away: m.away, starts: m.starts,
      odds: m.odds && Date.parse(m.starts) > now() ? m.odds : null, sh: m.sh, sa: m.sa, done: m.done, void: false }));
  }
  return { board, rows, enabled: !!key };
};
