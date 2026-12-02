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

/**
 * Dakbeschot (råspont, dakplanken): rijen dwars op de helling, elk een deel langs x van x0 tot x1 in het vlak Q.
 * `rijen` komen uit `verdeling` of zijn per ontwerp opgebouwd ({a0, a1, rip}); `bevestig(sm, q)` wordt per rij
 * direct na het deel aangeroepen (sm = midden van de rij langs de helling), zodat de volgorde gelijk blijft.
 * @param {any} b
 * @param {(s: number, x: number, h?: number) => number[]} Q
 * @param {{ rijen: {a0: number, a1: number, rip?: number}[], x0: number, x1: number, n: number[], deel: any,
 *           bevestig?: (sm: number, q: {a0: number, a1: number, rip?: number}) => void }} o
 * @returns {any[]} de gemaakte delen
 */
export function dakbeschot(b, Q, { rijen, x0, x1, n, deel, bevestig }) {
  const delen = [];
  for (const q of rijen) {
    delen.push(b.deel({ ...deel, poly: [Q(q.a0, x0), Q(q.a0, x1), Q(q.a1, x1), Q(q.a1, x0)], n, as: [1, 0, 0], lengte: x1 - x0, rip: q.rip, ripSneden: q.rip ? 1 : 0 }));
    if (bevestig) bevestig((q.a0 + q.a1) / 2, q);
  }
  return delen;
}

/** Soorten dakbedekking: naam, dikte en gewicht per m² (als het ontwerp geen kg opgeeft). */
const BEDEKKING = {
  shingles: { naam: 'Shingles op onderlaag', t: 5, kgM2: 11 },
  ytpapp: { naam: 'Dakleer (ytpapp)', t: 3, kgM2: 4 },
  dakleer: { naam: 'Dakleer', t: 2, kgM2: 0 },
};

/**
 * Dakbedekking als bekleding op hoogte h boven het vlak Q, van s0 tot s1 langs de helling en x0 tot x1 dwars.
 * Met `artikelen` komen de bestelartikelen mee (`dakArtikelen`), op basis van `m2` (standaard het oppervlak van het
 * vlak). Een dak met twee vlakken roept `dakArtikelen` één keer aan met het totaal.
 * @param {any} b
 * @param {(s: number, x: number, h?: number) => number[]} Q
 * @param {{ soort: 'shingles'|'ytpapp'|'dakleer', s0: number, s1: number, x0: number, x1: number, h: number,
 *           n: number[], kg?: number, m2?: number, artikelen?: boolean }} o
 * @returns {number} het oppervlak in m² (zoals voor de artikelen gebruikt)
 */
export function dakbedekking(b, Q, { soort, s0, s1, x0, x1, h, n, kg, m2, artikelen = false }) {
  const s = BEDEKKING[soort];
  const opp = m2 ?? ((x1 - x0) * (s1 - s0)) / 1e6;
  b.bekleding({ naam: s.naam, poly: [Q(s0, x0, h), Q(s0, x1, h), Q(s1, x1, h), Q(s1, x0, h)], n, as: [1, 0, 0], t: s.t, kleur: '#2f3033', kg: kg ?? opp * s.kgM2 });
  if (artikelen) dakArtikelen(b, soort, opp);
  return opp;
}

/**
 * Bestelartikelen voor de dakbedekking over `m2` m² dak: shingles → onderlaag, shingles, nagels; ytpapp → rollen
 * dakleer en nagels. Dakleer op kleine daken (stroken) zit in het ontwerp zelf.
 * @param {any} b @param {'shingles'|'ytpapp'|'dakleer'} soort @param {number} m2
 */
export function dakArtikelen(b, soort, m2) {
  const tekst = m2.toFixed(1).replace('.', ',');
  if (soort === 'shingles') {
    b.artikel('underlagspapp', Math.ceil((m2 * 1.15) / 10), `${tekst} m² dak + overlap; banen evenwijdig aan de dakrand, 10 cm overlap`);
    b.artikel('shingel', Math.ceil((m2 * 1.1) / 2), `${tekst} m² + 10 % snijverlies, startrij en nokstroken`);
    b.artikel('takpappspik', Math.max(1, Math.ceil(m2 / 15)), '± 4 nagels per shingle-strook + onderlaag');
  } else if (soort === 'ytpapp') {
    b.artikel('ytpapp', Math.ceil((m2 * 1.15) / 8), `${tekst} m² + overlap, banen evenwijdig aan de lage rand`);
    b.artikel('takpappspik', 1, 'dakleer en druiprand vastnagelen');
  }
}

/**
 * Windveer langs de schuine dakrand van een gevel: een plank in het vlak x (dikte langs n), van y0 tot y1, met de
 * bovenkant op zTop(y) (onder het beschot) en h verticaal hoog. De richting volgt de helling.
 *   windveer(b, { x, y0, y1, zTop, h: 145 / cos, doorsnede: '22x145', lengte, hoekA, hoekB, opmerking })
 */
export function windveer(b, { naam = 'Windveer', x, y0, y1, zTop, h, n = [1, 0, 0], doorsnede, extra = {}, lengte, hoekA, hoekB, opmerking }) {
  const P = (y, z) => [x, y, z];
  const as = norm([0, y1 - y0, zTop(y1) - zTop(y0)]);
  return b.deel({ naam, doorsnede, ...extra, poly: [P(y0, zTop(y0) - h), P(y1, zTop(y1) - h), P(y1, zTop(y1)), P(y0, zTop(y0))], n, as, lengte, hoekA, hoekB, opmerking });
}
