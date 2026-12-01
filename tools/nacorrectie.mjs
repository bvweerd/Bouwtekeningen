// Welke ontwerpen leunen nog op de nacorrectie (verdubbelSchroeven / verbergSchroeven)?
// Doel na de migratie naar bouwstenen: overal 0 (de nacorrectie blijft alleen als vangnet).
//   node tools/nacorrectie.mjs
import { ontwerpen, draai } from './lib.mjs';
const rijen = [];
for (const o of ontwerpen) {
  const x = draai(o, {});
  if (x.exceptie) continue;
  const v = x.model.verborgen ?? {}, d = x.model.verdubbeld ?? 0;
  const tot = (v.omgedraaid ?? 0) + (v.klossen ?? 0) + (v.pockets ?? 0) + d;
  if (tot) rijen.push([o.id, d, v.omgedraaid ?? 0, v.klossen ?? 0, v.pockets ?? 0, tot]);
}
rijen.sort((a, c) => c[5] - a[5]);
console.log('ontwerp'.padEnd(22), 'verdubbeld omgedraaid klossen pockets');
for (const r of rijen) console.log(r[0].padEnd(22), String(r[1]).padStart(10), String(r[2]).padStart(10), String(r[3]).padStart(7), String(r[4]).padStart(7));
console.log(`\n${rijen.length} van ${ontwerpen.length} ontwerpen gebruiken nog nacorrectie.`);
if (process.argv[2] === '--labels') for (const o of ontwerpen) {
  const x = draai(o, {}); if (x.exceptie) continue;
  const tel = {};
  for (const f of x.model.bevestiging) { const k = f.verdubbeld ? `verdubbeld: ${f.label}` : f.verborgen ? `verborgen: ${f.label}` : null; if (k) tel[k] = (tel[k] ?? 0) + 1; }
  if (Object.keys(tel).length) console.log(o.id, JSON.stringify(tel));
}
