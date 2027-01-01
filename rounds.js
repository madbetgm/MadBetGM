// Tours partagés : un tirage toutes les 30 s, identique pour tous, révélé après la fermeture.
const { createHmac } = require('node:crypto'), { play } = require('./public/casino/jeux.js');
const SHARED = ['rus', 'roue', 'bacc', 'dragon', 'andar', 'sicbo', 'loto', 'bingo'];
function draw(game, no, choice, stake) {
  let i = 0;
  return play(game, choice, stake, n => createHmac('sha256', process.env.ROUND_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY).update(`${game}|${no}|${i++}`).digest().readUIntBE(0, 6) % n);
}
module.exports = { SHARED, draw };
