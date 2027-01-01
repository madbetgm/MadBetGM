// Date réelle de la dernière mise en ligne.
// Render exécute « npm install » à chaque déploiement : « postinstall » note l'heure dans build-info.json.
// Un simple redémarrage du serveur ne change donc pas la date.
const fs = require('node:fs'), path = require('node:path');
const file = path.join(__dirname, 'build-info.json');
const commit = () => String(process.env.RENDER_GIT_COMMIT || '').slice(0, 7);
if (require.main === module) {
  fs.writeFileSync(file, JSON.stringify({ builtAt: new Date().toISOString(), commit: commit() }));
} else {
  let info = null;
  try { info = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { }
  // Sans build-info.json : date à laquelle le fichier du serveur a été déposé sur la machine.
  module.exports = { builtAt: info?.builtAt || fs.statSync(path.join(__dirname, 'server.js')).mtime.toISOString(), commit: commit() || info?.commit || '' };
}
