// Version réelle, calculée au moment de la mise en ligne. Elle augmente à chaque déploiement.
// Render exécute « npm install » à chaque déploiement : « postinstall » note l'heure dans build-info.json.
const fs = require('node:fs'), path = require('node:path');
const file = path.join(__dirname, 'build-info.json');
const number = d => { const m = Math.floor((Date.parse(d) - Date.UTC(2026, 0, 1)) / 60000); return `12.${Math.floor(m / 1440)}.${m % 1440}`; };
if (require.main === module) fs.writeFileSync(file, JSON.stringify({ builtAt: new Date().toISOString() }));
else {
  let info = null;
  try { info = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { }
  const builtAt = info?.builtAt || fs.statSync(path.join(__dirname, 'server.js')).mtime.toISOString();
  module.exports = { builtAt, number: number(builtAt) };
}
