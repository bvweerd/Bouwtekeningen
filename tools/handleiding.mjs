// Montagehandleiding van een ontwerp als PNG's (tools/out/<id>/handleiding-N.png) om te bekijken.
//   node tools/handleiding.mjs stapelbed ["param=waarde&…"]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { zoek, draai, ROOT } from './lib.mjs';
const { maakHandleiding, maakStappen } = await import(pathToFileURL(path.join(ROOT, 'configurator/js/handleiding.js')).href);
const { chromium } = createRequire(import.meta.url)('playwright');
const [id, q = ''] = process.argv.slice(2);
const o = zoek(id), p = Object.fromEntries(new URLSearchParams(q));
for (const pr of o.parameters) if (p[pr.id] !== undefined) p[pr.id] = pr.type === 'getal' ? Number(p[pr.id]) : pr.type === 'vink' ? p[pr.id] === '1' : p[pr.id];
const x = draai(o, p);
if (x.exceptie) throw x.exceptie;
const stappen = maakStappen(x.r);
console.log(stappen.map((s, i) => `${i + 1}. ${s.soort === 'groep' && s.aantal > 1 ? s.aantal + '× ' : ''}${s.naam} (${s.delen.length} delen; ${[...s.bev.values()].map((e) => `${e.n}× ${e.k}`).join(', ')}${s.lijm ? ', lijm' : ''})`).join('\n'));
const svgs = maakHandleiding(x.r), map = path.join(ROOT, 'tools/out', id);
fs.mkdirSync(map, { recursive: true });
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 794, height: 1123 } });
for (let i = 0; i < svgs.length; i++) {
  await pg.setContent(`<body style="margin:0">${svgs[i].replace("width='210mm' height='297mm'", "width='794' height='1123'")}</body>`);
  await pg.screenshot({ path: path.join(map, `handleiding-${i + 1}.png`) });
}
await b.close();
console.log(`${svgs.length} bladen: tools/out/${id}/handleiding-*.png`);
