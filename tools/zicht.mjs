// Rapport: schroeven waarvan de kop op de buitenomtrek van het meubel zit (zijkant, voor-, achter- of
// bovenkant van de omhullende doos) – kandidaten voor hoekklossen / van binnenuit schroeven.
//   node tools/zicht.mjs [id …]
import { ontwerpen, zoek, draai } from './lib.mjs';
const { alleVormen } = await import('../configurator/js/kern/model.js');
// bewust toegestaan (met reden): muurkant, bovenkant boven ooghoogte, werkplaatsgereedschap
const TOEGESTAAN = [
  [/van achteren|achteren\)|ophanglat–achterkant|muurdeel/, 'muurkant: na ophangen onzichtbaar'],
  [/ligger–balk|afdekregel–paal|nokbalk–poot/, 'bovenkant boven ooghoogte (pergola, spalje, kanorek)'],
  [/boeiboord–spant/, 'boeiboord: gangbaar van voren genageld/geschroefd'],
  [/tegen de muur/, 'kozijn: buitenkant karm zit na montage tegen de muur'],
  [/balk–kopregel|poot–dwarsregel|poot–langsregel/, 'werkplaatsgereedschap (zaagbok, afkortzaagtafel)'],
];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ontwerpen.map((o) => o.id);
let tot = 0;
for (const id of ids) {
  const x = draai(zoek(id), {});
  if (x.exceptie) continue;
  const pts = alleVormen(x.model).flatMap((d) => [...d.onder, ...d.boven]);
  const lo = [0, 1, 2].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((q) => q[i])));
  const per = {};
  for (const f of x.model.bevestiging) {
    if (!f.pos || f.soort === 'bout' || /scharnier/i.test(f.label ?? '') || TOEGESTAAN.some(([r]) => r.test(f.label ?? ''))) continue;
    const kant = [0, 1].flatMap((i) => [[i, lo[i], -1], [i, hi[i], 1]]).concat([[2, hi[2], 1]])
      .find(([i, v, s]) => Math.abs(f.pos[i] - v) < 1.5 && f.dir[i] * s < -0.5);
    if (kant) per[f.label] = (per[f.label] ?? 0) + 1;
  }
  const n = Object.values(per).reduce((a, c) => a + c, 0);
  if (n) { tot++; console.log(`${id}: ${Object.entries(per).map(([l, c]) => `${c}× ${l}`).join(', ')}`); }
}
console.log(`\n${tot} van ${ids.length} ontwerpen hebben schroefkoppen op de buitenomtrek.`);
