// Inventaris van controle 11 (analyse/controle.js, code 'controle.langeSchroef'): lange schroeven die dwars door
// een hoge regel een plank vastzetten (hoekbalkje-les in CLAUDE.md). Bij de standaardinstelling per ontwerp.
// Gebruik: node tools/langeschroeven.mjs [id …]
import { ontwerpen, draai } from './lib.mjs';
import { langeSchroeven } from '../configurator/js/analyse/controle.js';

const ids = process.argv.slice(2);
let totaal = 0;
for (const o of ontwerpen.filter((x) => !ids.length || ids.includes(x.id))) {
  const r = draai(o);
  if (r.exceptie) continue;
  const l = langeSchroeven(r.model);
  if (!l.length) continue;
  totaal += l.length;
  const per = new Map();
  for (const x of l) { const k = `${x.kop.naam} → ${x.punt.naam} (${x.schroef.L} mm, ${Math.round(x.door)} mm door de regel)`; per.set(k, (per.get(k) ?? 0) + 1); }
  console.log(`${o.id}: ${[...per].map(([k, n]) => `${n}× ${k}`).join('; ')}`);
}
console.log(`\n${totaal} lange schroeven door een regel in een plank.`);
