// Diffusion vidéo du Live. Deux sources, au choix ou ensemble (variables d'environnement Render) :
//  LIVE_STREAMS          liste fixe : [{"title":"Match 1","url":"https://…/flux.m3u8"}]
//  LIVE_STREAM_API_URL   API de votre fournisseur vidéo (réponse JSON : liste ou {"streams":[…]})
//  LIVE_STREAM_API_KEY   clé de cette API (jamais envoyée au navigateur)
//  LIVE_STREAM_API_HEADER  nom de l'en-tête de la clé (par défaut : Authorization: Bearer <clé>)
// N'ajoutez que des flux dont vous avez le droit de diffusion.
const https = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
const kind = (url, type) => ['hls', 'video', 'iframe'].includes(type) ? type
  : /\.m3u8(\?|$)/i.test(url) ? 'hls' : /\.(mp4|webm|ogg)(\?|$)/i.test(url) ? 'video' : 'iframe';
function clean(list) {
  return (Array.isArray(list) ? list : []).flatMap(s => {
    const url = s?.url || s?.stream_url || s?.hls || s?.embed;
    if (!url || !https(url)) return [];
    return [{ title: String(s.title || s.name || 'Diffusion').slice(0, 80), url, type: kind(url, s.type),
      poster: https(s.poster || s.thumbnail) ? s.poster || s.thumbnail : '' }];
  }).slice(0, 30);
}
module.exports = (env = process.env, fetcher = fetch) => {
  let cache = null, until = 0;
  return async () => {
    if (cache && Date.now() < until) return cache;
    let fixed = [], remote = [], state = 'attente';
    try { fixed = clean(JSON.parse(env.LIVE_STREAMS || '[]')); } catch { console.error('[live] LIVE_STREAMS : JSON invalide'); }
    if (env.LIVE_STREAM_API_URL) try {
      const key = env.LIVE_STREAM_API_KEY, name = env.LIVE_STREAM_API_HEADER;
      const r = await fetcher(env.LIVE_STREAM_API_URL, { headers: key ? (name ? { [name]: key } : { Authorization: 'Bearer ' + key }) : {}, signal: AbortSignal.timeout(9000) });
      if (r.status === 402 || r.status === 429) state = 'quota';
      if (!r.ok) throw new Error('réponse ' + r.status);
      const j = await r.json();
      remote = clean(Array.isArray(j) ? j : j.streams || j.data || j.response);
    } catch (e) { console.error('[live]', e.message); }
    const streams = [...fixed, ...remote];
    cache = { state: streams.length ? 'ok' : state, streams };
    until = Date.now() + 60000;
    return cache;
  };
};
