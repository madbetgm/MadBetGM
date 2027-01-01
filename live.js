// Paris live : cotes et score lus par le serveur uniquement. Désactivé sans LIVE_BETS=1.
module.exports = ({ foot, cache, SB }) => {
  const on = () => process.env.LIVE_BETS === '1' && !process.env.ODDS_API_KEY && !!process.env.API_FOOTBALL_KEY;
  async function board() {
    const [odds, games] = await Promise.all([foot('odds/live', 10), foot('fixtures?live=all', 15)]);
    return odds.flatMap(o => {
      const f = games.find(g => g.fixture.id === o.fixture.id), s = o.status || {};
      // Fermé si bloqué, cote de plus de 60 s, hors jeu ou fin de match.
      if (!f || s.blocked || s.stopped || s.finished || !(Date.now() - Date.parse(o.update) < 60000)
        || !['1H', '2H'].includes(f.fixture.status.short) || f.fixture.status.elapsed >= 85) return [];
      const values = name => (o.odds.find(b => b.name === name)?.values || []).filter(v => !v.suspended), out = {};
      for (const v of values('Fulltime Result')) { const k = { Home: '1', Draw: 'X', Away: '2' }[v.value]; if (k) out[k] = Number(v.odd); }
      for (const v of values('Over/Under Line')) if (String(v.handicap) === '2.5') out[v.value === 'Over' ? '+2.5' : '-2.5'] = Number(v.odd);
      return Object.keys(out).length ? [{ ext: o.fixture.id, league: f.league.name, home: f.teams.home.name, away: f.teams.away.name,
        starts: f.fixture.date, elapsed: f.fixture.status.elapsed, score: f.goals.home + ' - ' + f.goals.away, odds: out }] : [];
    });
  }
  async function bet(req, json) {
    try {
      const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!on() || !service) return json(503, { error: 'Paris live fermés.' });
      const me = await fetch(SB() + '/auth/v1/user', { headers: { apikey: service, Authorization: req.headers.authorization || '' } });
      if (!me.ok) return json(401, { error: 'Reconnectez-vous.' });
      let raw = ''; for await (const c of req) { raw += c; if (raw.length > 500) throw new Error('Requête invalide.'); }
      const { ext, pick, odd, stake } = JSON.parse(raw), find = async () => (await board()).find(m => m.ext === ext);
      const before = await find();
      // Délai de sécurité, puis relecture : un but entre-temps annule la demande.
      await new Promise(r => setTimeout(r, 12000));
      cache.delete('odds/live'); cache.delete('fixtures?live=all');
      const m = await find();
      if (!before || !m || m.score !== before.score || m.odds[pick] !== odd) return json(409, { error: 'Le match ou la cote a changé. Réessayez.' });
      const r = await fetch(SB() + '/rest/v1/rpc/mb_live_bet', { method: 'POST', headers: { apikey: service, Authorization: 'Bearer ' + service, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_user: (await me.json()).id, p_ext: ext, p_league: m.league, p_home: m.home, p_away: m.away, p_starts: m.starts, p_pick: pick, p_odd: odd, p_stake: stake }) });
      if (!r.ok) return json(400, { error: (await r.json()).message || 'Mise refusée.' });
      json(200, { ok: true });
    } catch (e) { json(400, { error: e.message }); }
  }
  return { bet, list: async () => on() ? { on: true, matches: await board() } : { on: false, matches: [] } };
};
