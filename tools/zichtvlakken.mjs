// Zichtvlakken als data (fase 2): welke delen hebben een zichtvlak, en waar wijkt een expliciete `zicht` op het
// deel af van wat de naam zegt (overgangsvangnet zichtUitNaam in model.js)? Zolang ontwerpen `zicht` nog niet zelf
// zetten, volgt alles de naam; dit rapport laat zien welke namen dat zijn, zodat de bouwstenen ze kunnen overnemen.
//   node tools/zichtvlakken.mjs [id …]          afwijkingen + per ontwerp de namen met een zichtvlak
//   node tools/zichtvlakken.mjs --afwijkingen   alleen de afwijkingen (exitcode 0; informatief)
import { ontwerpen, zoek, draai } from './lib.mjs';
const { zichtUitNaam, houtDelen } = await import('../configurator/js/kern/model.js');

const args = process.argv.slice(2);
const alleenAfw = args.includes('--afwijkingen');
const ids = args.filter((a) => !a.startsWith('--'));
let nAfw = 0, nNaam = 0, nExpl = 0;
for (const id of ids.length ? ids : ontwerpen.map((o) => o.id)) {
  const x = draai(zoek(id), {});
  if (x.exceptie) continue;
  const afw = new Map(), perNaam = new Map();
  for (const d of houtDelen(x.model)) {
    const naam = zichtUitNaam(d.naam);
    if ((d.zicht ?? undefined) !== naam) { nAfw++; afw.set(`${d.naam}: ${naam ?? '–'} → ${d.zicht ?? '–'}`, (afw.get(`${d.naam}: ${naam ?? '–'} → ${d.zicht ?? '–'}`) ?? 0) + 1); }
    else if (d.zicht) { nNaam++; perNaam.set(`${d.naam.replace(/\s*\(.*$/, '')} (${d.zicht})`, 1); }
    if (d.zicht && d.zicht !== naam) nExpl++;
  }
  if (afw.size) console.log(`${id}: afwijkend van de naam: ${[...afw].map(([k, n]) => `${n}× ${k}`).join(', ')}`);
  if (!alleenAfw && perNaam.size) console.log(`${id}: zicht uit de naam: ${[...perNaam.keys()].join(', ')}`);
}
console.log(`\n${nAfw} delen met een zicht dat afwijkt van de naam (${nExpl} expliciet zichtvlak); ${nNaam} delen ontlenen hun zichtvlak nog aan de naam.`);
