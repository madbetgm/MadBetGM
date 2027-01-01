// Tours partagés : un tirage toutes les 30 s, identique pour tous, révélé après la fermeture.
const { createHmac } = require('node:crypto'), { play, G } = require('./public/casino/jeux.js');
const SHARED = [...Object.keys(G), 'roulette', 'dice', 'scratch'];
const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
const need = ok => { if (!ok) throw new Error('Mise ou choix invalide.'); };
function draw(game, no, choice, stake) {
  let i = 0;
  const rng = n => createHmac('sha256', process.env.ROUND_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY).update(`${game}|${no}|${i++}`).digest().readUIntBE(0, 6) % n;
  if (!['roulette', 'dice', 'scratch'].includes(game)) return play(game, choice, stake, rng);
  need(Number.isInteger(stake) && stake >= 100 && stake <= 500000);
  if (game === 'scratch') {
    const n = rng(1000), multiplier = n < 2 ? 50 : n < 7 ? 20 : n < 47 ? 5 : n < 177 ? 2 : n < 477 ? 1 : 0;
    return { multiplier, result: multiplier, payout: stake * multiplier };
  }
  const c = String(choice);
  if (game === 'dice') {
    need(['48', '32', '12'].includes(c));
    const result = rng(100);
    return { result, payout: result < +c ? stake * Math.floor(96 / +c) : 0 };
  }
  need(/^(red|black|even|odd|[0-9]|[12][0-9]|3[0-6])$/.test(c));
  const n = rng(37), m = c === 'red' ? (RED.includes(n) ? 2 : 0) : c === 'black' ? (n > 0 && !RED.includes(n) ? 2 : 0)
    : c === 'even' ? (n > 0 && n % 2 === 0 ? 2 : 0) : c === 'odd' ? (n % 2 === 1 ? 2 : 0) : n === +c ? 36 : 0;
  return { result: n, payout: stake * m };
}
module.exports = { SHARED, draw };
