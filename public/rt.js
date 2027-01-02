// Un seul canal temps réel ; les signaux rapprochés sont regroupés.
(() => {
  const subs = [];
  window.mbRT = (tables, fn) => { let t; subs.push({ tables, run: () => { t ||= setTimeout(() => { t = 0; if (!document.hidden) fn(); }, 100); } }); };
  if (!window.supabase) return;
  const c = supabase.createClient('https://oxjmimvtnqzwzzgxfgbu.supabase.co', 'sb_publishable_MYXR0wBHSJvp9a9vLXZ6LA_izdFuMIP', { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'mb-rt' } });
  c.channel('mb').on('broadcast', { event: '*' }, m => { if (m.event === 'mb_crash_rounds') window.mbTick = Date.now(); subs.forEach(s => s.tables.includes(m.event) && s.run()); }).subscribe(st => { if (st === 'SUBSCRIBED') subs.forEach(s => s.run()); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) subs.forEach(s => s.run()); });
})();
