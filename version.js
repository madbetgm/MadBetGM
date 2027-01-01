// Version réelle : date et heure (Madagascar) de la mise en ligne. Elle augmente à chaque déploiement.
// Render exécute « npm install » à chaque déploiement : « postinstall » note l'heure dans build-info.json.
const fs = require('node:fs'), path = require('node:path');
const file = path.join(__dirname, 'build-info.json');
const number = d => new Date(new Date(d).getTime() + 3 * 36e5).toISOString().slice(0, 16).replace('T', '.').replace(/-/g, '.').replace(':', '');
if (require.main === module) fs.writeFileSync(file, JSON.stringify({ builtAt: new Date().toISOString() }));
else {
  let info = null;
  try { info = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { }
  const builtAt = info?.builtAt || fs.statSync(path.join(__dirname, 'server.js')).mtime.toISOString();
  module.exports = { builtAt, number: number(builtAt) };
}
