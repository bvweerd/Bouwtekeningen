// Volledige review van één of meer ontwerpen in de vaste volgorde:
//   1. controle: standaard + gerichte sweep (300 willekeurige instellingen)
//   2. beelden + UI-test in de configurator (3D 4 hoeken, werktekeningen, alle velden)
//
//   node tools/review.mjs dressoir
//   node tools/review.mjs dressoir --variant "kolommen=4" --variant "onderkant=plint"
//
// Daarna zelf kijken naar tools/out/<id>*/3d.png en tekening-*.png (vakmansblik, CLAUDE.md).
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), ids = [], varianten = [''];
for (let i = 0; i < args.length; i++) if (args[i] === '--variant') varianten.push(args[++i]); else ids.push(args[i]);
if (!ids.length) { console.error('gebruik: node tools/review.mjs <ontwerp-id> [--variant "a=1&b=2"]'); process.exit(2); }

let ok = true;
const run = (titel, cmd, a) => {
  console.log(`\n=== ${titel} ===`);
  const r = spawnSync(cmd, a, { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) ok = false;
};
run('controle + sweep', 'node', ['tools/check.mjs', ...ids, '-n', '300']);
for (const id of ids) for (const v of varianten) run(`beelden + UI: ${id}${v ? ' ' + v : ''}`, 'node', ['tools/beeld.cjs', id, ...(v ? [v] : []), ...(v ? ['--zonder-ui'] : [])]);
console.log(ok ? '\nReview: automatisch alles groen – nu de beelden bekijken.' : '\nReview: er zijn bevindingen (zie hierboven).');
process.exit(ok ? 0 : 1);
