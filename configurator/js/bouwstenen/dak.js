// Dakafwerking: druiprand / dakrandprofiel (droppkantsplåt) langs de randen van een dakvlak.
// Q(s, x, h) geeft een punt in het dakvlak: s langs de helling (0 = hoge kant), x dwars, h loodrecht op het vlak.
// Het profiel is een L: een lip over de dakrand en een flap die over de kopse kant van het dakbeschot valt,
// zodat het water vrij van de boeiboord/windveer afdruppelt.
import { norm } from '../kern/geo.js';

/**
 * @param {any} b      Bouwer
 * @param {any} Q      (s, x, h) → punt
 * @param {any} opt    { s0, s1, x0, x1, hTop, flap, randen: ['begin','eind','links','rechts'], dir, artikel }
 *                begin = rand bij s0, eind = rand bij s1 (welke de lage kant is hangt van het ontwerp af)
 *                dir: richting langs de helling (eenheidsvector, van s0 naar s1), voor de normaal van de lage rand
 */
export function druiprand(b, Q, { s0, s1, x0, x1, hTop, flap = 45, randen = ['eind', 'links', 'rechts'], dir, artikel = true, label = 'Druiprand (droppkantsplåt)' }) {
  const kleur = '#1f2022', t = 1.5;
  const strook = (pts, n) => b.bekleding({ naam: label, poly: pts, n, as: norm(pts[1].map((v, i) => v - pts[0][i])), t, kleur, kg: 0.5 });
  let lengte = 0;
  for (const r of randen) {
    if (r === 'begin' || r === 'eind') {
      const s = r === 'eind' ? s1 : s0, sgn = r === 'eind' ? 1 : -1;
      strook([Q(s, x0, hTop), Q(s, x1, hTop), Q(s, x1, hTop - flap), Q(s, x0, hTop - flap)], dir.map((v) => sgn * v));
      lengte += Math.abs(x1 - x0);
    } else {
      const x = r === 'links' ? x0 : x1, sgn = r === 'links' ? -1 : 1;
      strook([Q(s0, x, hTop), Q(s1, x, hTop), Q(s1, x, hTop - flap), Q(s0, x, hTop - flap)], [sgn, 0, 0]);
      lengte += Math.abs(s1 - s0);
    }
  }
  if (artikel) b.artikel('droppkant', Math.ceil(lengte / 1900), `${randen.map((r) => ({ begin: 'voorkant', eind: 'achterkant', links: 'linkerkant', rechts: 'rechterkant' })[r]).join(', ')} van het dak (${(lengte / 1000).toFixed(1).replace('.', ',')} m, 2 m-stukken met 100 mm overlap)`);
  return lengte;
}
