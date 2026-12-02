// Kozijnen met binnendeur, buitendeur of raam (Zweedse modulmaten).
//  - maten vanuit de muuropening (modul = hålmått): karmyttermått = modul − 20 (± 10 mm drevmått rondom,
//    zoals Nordiska Fönster/Bauhaus: gat 15–20 mm groter dan de karm, voeg max. 20 mm)
//  - karm van snickerivirke 45 × muurdikte, stoplat 15 × 27, foderlijsten 12 × 70 met verstek aan beide
//    kanten (dekt karm + voeg), karmskruv achter de stoplat direct bij een kilpaar; drevremsa in de voeg
//    met diffusiedichte kit aan de binnenkant; raam op bärklossar; de muur wordt grijs getoond
//  - deur: stijl-en-regel 45 mm met vullingen van verlijmde planken 15 × 95 tussen latten 15 × 27
//    (of glas boven), blinde deuvels + lijm, 3 scharnieren, slot op 1000 mm
//  - buitendeur: tröskel met afschot en waterhol, regenlat, tochtstrip, draait naar buiten (Zweeds)
//  - raam: schuine onderdorpel met waterslag, draairaam 45 × 70, 2-glas tussen glaslatten 12 × 44
import { verdeling } from '../bouwstenen/basis.js';

const GROEPEN = () => ['snickeri', 'planhyvlat', 'konstruktionsvirke', 'panel'];
const GLAS_NAMEN = { dubbel: '2-glas 4-16-4 (24 mm)', triple: '3-glas 4-12-4-12-4 (36 mm)' };
const MUUR = '#cfcfcf';

/** Karm in de opening; front = y < 0. Geeft binnenmaten terug. */
function karm(b, { B, Hk, D, z0 = 0, onderdorpel = null, stopY, post = false, foder = true, spel = 10, bodemSpel = 0, schroefZ = null, onderFoder = false }) {
  const xi = B / 2 - 45, maat = `45x${D}`;
  b.begin('Karm', 'stijlen, dorpels en stoplat; achter de stoplat met karmskruv in de muur');
  for (const s of [1, -1]) b.blok({ naam: 'Karmstijl', doorsnede: maat, min: [s > 0 ? xi : -B / 2, -D / 2, z0], max: [s > 0 ? B / 2 : -xi, D / 2, z0 + Hk] });
  b.blok({ naam: 'Bovendorpel', doorsnede: maat, min: [-xi, -D / 2, z0 + Hk - 45], max: [xi, D / 2, z0 + Hk] });
  // stijl–dorpel: van buitenaf door de stijl (zit na montage tegen de muur)
  for (const s of [1, -1]) for (const dy of [-D / 4, D / 4]) b.schroef({ pos: [s * B / 2, dy, z0 + Hk - 22.5], dir: [-s, 0, 0], door: 45, ontvang: 400, inslag: 70, type: 'konstruktionsskruv6', label: 'karm–bovendorpel (buitenkant, tegen de muur) + lijm' });
  b.lijmen(2);
  let zBin = z0;
  if (onderdorpel) {
    const { h, afschot } = onderdorpel, ya = -D / 2 + 45;     // voorste deel loopt af naar buiten
    const P = (y, z) => [-xi, y, z0 + z];
    b.deel({ naam: onderdorpel.naam, doorsnede: maat, poly: [P(-D / 2, 0), P(D / 2, 0), P(D / 2, h), P(ya, h), P(-D / 2, h - afschot)], n: [1, 0, 0], as: [0, 1, 0], verschuif: Array(5).fill([2 * xi - 45, 0, 0]), lengte: 2 * xi, opmerking: `uit ${maat.replace('x', ' × ')} geschaafd tot ${h} mm hoog; bovenkant voor ${Math.round(afschot)} mm afschot naar buiten; waterhol (groef 6 × 6) aan de onderkant, 15 mm achter de voorkant` });
    // dorpel als langsdeel: lengte is de breedte – doorsnede en lengte via deel; schroeven door de stijlen
    for (const s of [1, -1]) for (const dy of [-D / 4, D / 4]) b.schroef({ pos: [s * B / 2, dy, z0 + h / 2], dir: [-s, 0, 0], door: 45, ontvang: 400, inslag: 70, type: 'konstruktionsskruv6', label: 'karm–onderdorpel (buitenkant, tegen de muur) + lijm' });
    b.lijmen(2);
    zBin = z0 + h;
  }
  const zTop = z0 + Hk - 45;
  // middenpost (raam met 2 vakken)
  if (post) {
    b.blok({ naam: 'Karmpost', doorsnede: maat, min: [-22.5, -D / 2, zBin], max: [22.5, D / 2, zTop] });
    for (const z of [zBin - 5, zTop + 5]) for (const dy of [-D / 4, D / 4]) b.gat({ pos: [0, dy, z < zTop ? z - 40 : z + 40], dir: [0, 0, z < zTop ? 1 : -1], d: 10, L: 80, label: 'deuvel Ø10 + lijm (karmpost)' });
    b.lijmen(2);
  }
  // stoplat 15 × 27 rondom (achter het blad / raam), met afwerknagels + lijm
  const stops = [];
  const lat = (min, max, gat) => { stops.push(b.blok({ naam: 'Stoplat', doorsnede: '15x27', groepen: ['planhyvlat'], min, max })); b.gat(gat); };
  for (const s of [1, -1]) {
    const x0 = s > 0 ? xi - 15 : -xi;
    lat([x0, stopY, zBin + (onderdorpel ? 0 : 0)], [x0 + 15, stopY + 27, zTop], { pos: [s * (xi - 15), stopY + 13.5, (zBin + zTop) / 2], dir: [s, 0, 0], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
    if (post) {
      const xp = s > 0 ? 22.5 : -37.5;
      lat([xp, stopY, zBin], [xp + 15, stopY + 27, zTop], { pos: [s > 0 ? 37.5 : -37.5, stopY + 13.5, (zBin + zTop) / 2], dir: [-s, 0, 0], d: 1.6, L: 35, label: 'afwerknagel + lijm (stoplat)' });
    }
  }
  const xl = xi - 15;
  const tussen = post ? [[-xl, -37.5], [37.5, xl]] : [[-xl, xl]];
  for (const [xa, xc] of tussen) {
    lat([xa, stopY, zTop - 15], [xc, stopY + 27, zTop], { pos: [(xa + xc) / 2, stopY + 13.5, zTop - 15], dir: [0, 0, 1], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
    if (onderdorpel) lat([xa, stopY, zBin], [xc, stopY + 27, zBin + 15], { pos: [(xa + xc) / 2, stopY + 13.5, zBin + 15], dir: [0, 0, -1], d: 1.6, L: 40, label: 'afwerknagel + lijm (stoplat)' });
  }
  b.lijmen(stops.length);
  // karmskruv achter de stoplat, telkens direct naast een kilpaar (een kil van binnen, een van buiten), zodat
  // de karm niet scheef getrokken wordt; posities per kant (schroefZ: {'-1': [z…], '1': [z…]}) of standaard
  const hoog = Hk > 1200 ? [0.12, 0.5, 0.88] : [0.2, 0.8];
  const zs = (s) => schroefZ?.[s] ?? hoog.map((f) => z0 + f * Hk);
  let nK = 0;
  // kilpaar in de voeg aan kant s op hoogte z: één wig van buiten en één van binnen
  const kilpaar = (s2, z) => { for (const yk of [-D / 2 + 8, D / 2 - 48]) { b.bekleding({ naam: 'Kilpaar (stelwiggen)', poly: [[s2 * B / 2, yk, z - 15], [s2 * B / 2, yk + 40, z - 15], [s2 * B / 2, yk + 40, z + 15], [s2 * B / 2, yk, z + 15]], n: [s2, 0, 0], as: [0, 1, 0], t: spel, kleur: '#c9a66b', kg: 0 }); nK += 2; } };
  for (const s of [1, -1]) for (const z of zs(s)) {
    b.gat({ pos: [s * (xi - 15), stopY + 13.5, z], dir: [s, 0, 0], d: 5, L: 15 + 45 + spel + 50, label: 'karmskruv 5 × 100 (achter de stoplat, direct naast een kilpaar)' });
    kilpaar(s, z + 30);
  }
  const boven = B > 1200 ? [0] : [];                    // breder dan 1,2 m: ook bovenin in het midden vastzetten
  for (const x of boven) b.gat({ pos: [x, stopY + 13.5, zTop - 15], dir: [0, 0, 1], d: 5, L: 15 + 45 + spel + 50, label: 'karmskruv 5 × 100 (bovendorpel, karm > 1200 breed)' });
  b.artikel('karmskruv', zs(1).length + zs(-1).length + boven.length, 'kozijn stellen en vastzetten');
  b.eind();
  // voeg rondom: drevremsa (mineraalwol) met diffusiedichte kit aan de binnenkant, kilparen en (raam) bärklossar
  const drev = (poly, n, as) => b.bekleding({ naam: 'Drevning (drevremsa)', poly, n, as, t: spel, kleur: '#ddd3b4', kg: 0 });
  for (const s of [1, -1]) drev([[s * B / 2, -D / 2 + 50, z0], [s * B / 2, D / 2 - 50, z0], [s * B / 2, D / 2 - 50, z0 + Hk + spel], [s * B / 2, -D / 2 + 50, z0 + Hk + spel]], [s, 0, 0], [0, 1, 0]);
  drev([[-B / 2, -D / 2 + 50, z0 + Hk], [B / 2, -D / 2 + 50, z0 + Hk], [B / 2, D / 2 - 50, z0 + Hk], [-B / 2, D / 2 - 50, z0 + Hk]], [0, 0, 1], [1, 0, 0]);
  if (bodemSpel) {
    const xsB = [-(B / 2 - 75), B / 2 - 75, ...(post ? [0] : [])];
    for (const x of xsB) b.bekleding({ naam: 'Bärkloss (stelblokje)', poly: [[x - 25, -30, z0 - bodemSpel], [x + 25, -30, z0 - bodemSpel], [x + 25, 30, z0 - bodemSpel], [x - 25, 30, z0 - bodemSpel]], n: [0, 0, 1], as: [1, 0, 0], t: bodemSpel, kleur: '#555555', kg: 0 });
    b.artikel('barkloss', 1, `${xsB.length} stelblokjes onder de karm, 75 mm van de hoeken${post ? ' en onder de middenpost' : ''}`);
  }
  const omtrek = 2 * Hk + B + (bodemSpel ? B : 0);
  b.artikel('drevremsa', Math.ceil((2 * omtrek) / 10000), 'voeg rondom, van binnen én van buiten');
  b.artikel('fogmassa', 1, 'binnenkant voeg dampdicht afkitten (buiten dampopen laten)');
  b.artikel('kilar', Math.ceil(nK / 20), `${nK / 2} kilparen`);

  // foderlijsten 12 × 70 aan beide kanten (dekken karm + voeg), verstek op de hoeken, 5 mm terug van de binnenkant karm
  if (foder) {
    for (const kant of [-1, 1]) {
      const y0 = kant < 0 ? -D / 2 - 12 : D / 2, xa = xi - 5, xb = xa + 70, zt = zTop + 5, zb = zt + 70;
      for (const s of [1, -1]) {
        const X = (x) => s * x;
        const zv = onderdorpel && kant < 0 ? z0 + onderdorpel.h : z0;   // buiten: foder staat op de dorpel
        const onder = onderFoder && kant > 0, zt2 = zBin - 5, zb2 = zt2 - 70;   // raam binnen: foder rondom (ook onder)
        b.deel({ naam: 'Foderlijst', doorsnede: '12x70', groepen: ['snickeri'], poly: onder ? [[X(xa), y0, zt2], [X(xb), y0, zb2], [X(xb), y0, zb], [X(xa), y0, zt]] : [[X(xa), y0, zv], [X(xb), y0, zv], [X(xb), y0, zb], [X(xa), y0, zt]], n: [0, 1, 0], as: [0, 0, 1], lengte: zb - (onder ? zb2 : zv), hoekA: onder ? 45 : 0, hoekB: 45, opmerking: onder ? 'boven en onder 45° verstek' : 'boven 45° verstek' });
        b.gat({ pos: [X(xa + 10), y0 + (kant < 0 ? 0 : 12), (zv + zt) / 2], dir: [0, -kant, 0], d: 1.6, L: 40, label: 'afwerknagel (dyckert) + lijm' });
      }
      b.deel({ naam: 'Foderlijst boven', doorsnede: '12x70', groepen: ['snickeri'], poly: [[-xa, y0, zt], [xa, y0, zt], [xb, y0, zb], [-xb, y0, zb]], n: [0, 1, 0], as: [1, 0, 0], lengte: 2 * xb, hoekA: 45, hoekB: 45, opmerking: 'beide uiteinden 45° verstek' });
      b.gat({ pos: [0, y0 + (kant < 0 ? 0 : 12), zt + 20], dir: [0, -kant, 0], d: 1.6, L: 40, label: 'afwerknagel (dyckert) + lijm' });
      b.lijmLijn([xa, y0, zt], [xb, y0, zb]); b.lijmLijn([-xa, y0, zt], [-xb, y0, zb]);
      if (onderFoder && kant > 0) {
        const zt2 = zBin - 5, zb2 = zt2 - 70;
        b.deel({ naam: 'Foderlijst onder', doorsnede: '12x70', groepen: ['snickeri'], poly: [[-xb, y0, zb2], [xb, y0, zb2], [xa, y0, zt2], [-xa, y0, zt2]], n: [0, 1, 0], as: [1, 0, 0], lengte: 2 * xb, hoekA: 45, hoekB: 45, opmerking: 'onder het raam (binnen), beide uiteinden 45° verstek' });
        b.gat({ pos: [0, y0 + 12, zb2 + 20], dir: [0, -1, 0], d: 1.6, L: 40, label: 'afwerknagel (dyckert) + lijm' });
        b.lijmLijn([xa, y0, zt2], [xb, y0, zb2]); b.lijmLijn([-xa, y0, zt2], [-xb, y0, zb2]);
      }
    }
    b.artikel('dyckert', 1, 'foderlijsten en stoplatten');
  }
  return { xi, zBin, zTop };
}

/** Droppbleck: afdekprofiel boven het kozijn, onder de gevelbekleding geschoven, met druiprand 30 mm voor het foder. */
function droppbleck(b, { B, D, z }) {
  const y0 = -D / 2 - 12 - 30, y1 = -D / 2 + 20, n = Math.hypot(y1 - y0, 8);
  b.bekleding({ naam: 'Droppbleck', poly: [[-B / 2 - 20, y0, z], [B / 2 + 20, y0, z], [B / 2 + 20, y1, z + 8], [-B / 2 - 20, y1, z + 8]], n: [0, -8 / n, (y1 - y0) / n], as: [1, 0, 0], t: 1, kleur: '#4d4d4d', kg: 0.5 });
  b.artikel('droppbleck', Math.ceil((B + 40) / 100) / 10, 'afdekprofiel boven het kozijn, achter de gevelbekleding');
}

/** Muur rond de opening (alleen zichtbaar, niet in de lijsten). */
function muur(b, { B, H, D, z0 = 0, opening }) {
  const [ob, oz0, oz1] = opening, w = 350, hTot = Math.max(oz1 + 350, 2400);
  const blok = (x0, x1, za, zc) => b.bekleding({ naam: 'Muur (ter oriëntatie)', poly: [[x0, -D / 2, za], [x1, -D / 2, za], [x1, -D / 2, zc], [x0, -D / 2, zc]], n: [0, 1, 0], as: [1, 0, 0], t: D, kleur: MUUR, kg: 0 });
  blok(-ob / 2 - w, -ob / 2, z0, hTot); blok(ob / 2, ob / 2 + w, z0, hTot);
  blok(-ob / 2, ob / 2, oz1, hTot);
  if (oz0 > z0 + 1) blok(-ob / 2, ob / 2, z0, oz0);
  void B; void H;
}

/** Stijl-en-regeldeur (deurblad) tussen x0..x1, z0..z1, voorkant op y0, 45 dik. */
function deurblad(b, { x0, x1, z0, z1, y0, glas, buiten }) {
  b.begin('Deurblad', 'stijl-en-regeldeur 45 mm: deuvels + lijm, vullingen tussen latten');
  const xs0 = x0 + 95, xs1 = x1 - 95;                       // binnenkant stijlen
  for (const [a, c] of [[x0, xs0], [xs1, x1]]) b.blok({ naam: 'Deurstijl', doorsnede: '45x95', groepen: ['snickeri'], min: [a, y0, z0], max: [c, y0 + 45, z1] });
  const zOnder = [z0, z0 + 145], zMid = [Math.max(z0 + 600, 1000 - (buiten ? 0 : 0) - 60), 0]; zMid[1] = zMid[0] + 120;
  const zBoven = [z1 - 95, z1];
  for (const [naam, [za, zc], m] of [['Onderregel', zOnder, '45x145'], ['Middenregel', zMid, '45x120'], ['Bovenregel', zBoven, '45x95']]) {
    b.blok({ naam, doorsnede: m, groepen: ['snickeri'], min: [xs0, y0, za], max: [xs1, y0 + 45, zc] });
    // 2 blinde deuvels Ø10 per uiteinde (50 in de regel, 40 in de stijl)
    for (const [xe, dir] of [[xs0 + 50, -1], [xs1 - 50, 1]]) for (const f of [0.3, 0.7]) b.gat({ pos: [xe, y0 + 22.5, za + f * (zc - za)], dir: [dir, 0, 0], d: 10, L: 90, label: 'deuvel Ø10 × 90 + lijm' });
    b.lijmen(2);
  }
  b.artikel('houtdeuvel', 12, 'deurblad');
  // vullingen: verlijmde planken 15 × 95 (staand) in het midden, latten 15 × 27 aan beide kanten
  for (const [za, zc, isGlas] of [[zOnder[1], zMid[0], false], [zMid[1], zBoven[0], glas]]) {
    if (isGlas) {
      b.bekleding({ naam: 'Glas 4 mm', poly: [[xs0, y0 + 20.5, za], [xs1, y0 + 20.5, za], [xs1, y0 + 20.5, zc], [xs0, y0 + 20.5, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 4, kleur: '#a9cfe0', kg: ((xs1 - xs0) * (zc - za) * 4 * 2.5) / 1e6 });
      b.artikel(buiten ? 'isolerglas' : 'enkelglas', Math.ceil(((xs1 - xs0) * (zc - za)) / 1e5) / 10, 'glas in het bovenvak');
    } else {
      for (const q of verdeling(xs0, xs1, 95, 0, 'vol')) b.blok({ naam: 'Vullingplank', doorsnede: '15x95', groepen: ['planhyvlat'], verlijmd: true, rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [q.a0, y0 + 15, za], max: [q.a1, y0 + 30, zc], opmerking: 'verlijmd paneel, zwevend tussen de latten (niet vastlijmen: hout werkt)' });
    }
    for (const yl of [y0, y0 + 30]) {
      const L = (naam, min, max, gat) => { b.blok({ naam, doorsnede: '15x27', groepen: ['planhyvlat'], min, max }); b.gat(gat); };
      L('Vullinglat', [xs0, yl, za], [xs0 + 27, yl + 15, zc], { pos: [xs0 + 27, yl + 7.5, (za + zc) / 2], dir: [-1, 0, 0], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan stijl)' });
      L('Vullinglat', [xs1 - 27, yl, za], [xs1, yl + 15, zc], { pos: [xs1 - 27, yl + 7.5, (za + zc) / 2], dir: [1, 0, 0], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan stijl)' });
      L('Vullinglat', [xs0 + 27, yl, za], [xs1 - 27, yl + 15, za + 27], { pos: [(xs0 + xs1) / 2, yl + 7.5, za + 27], dir: [0, 0, -1], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan regel)' });
      L('Vullinglat', [xs0 + 27, yl, zc - 27], [xs1 - 27, yl + 15, zc], { pos: [(xs0 + xs1) / 2, yl + 7.5, zc - 27], dir: [0, 0, 1], d: 1.6, L: 45, label: 'afwerknagel + lijm (lat aan regel)' });
    }
    b.lijmen(4);
  }
  b.eind();
  return { zMid };
}

/** Vlakke (stompe) binnendeur 40 mm: raamwerk 34 × 70, slotklos, hardboard 3 mm aan beide kanten gelijmd.
 *  Vulling: ribben 34 × 35 om de ≤ 200 mm, of EPS/PIR 30 mm (bouwmarkt) tussen ribben om de ≤ 600 mm,
 *  verlijmd met opschuimende PU-lijm (vult de 2 mm aan elke kant). Geen honingraat nodig. */
const VULLING = {
  ribben: { naam: 'ribben om de 200 mm', gat: 200 },
  eps: { naam: 'EPS-cellplast S80 30 mm', gat: 600, artikel: 'eps30', kleur: '#f4f4f0', kg: 20 },
  pir: { naam: 'PIR-isolatie 30 mm', gat: 600, artikel: 'pir30', kleur: '#e9e3b8', kg: 32 },
};
function deurVlak(b, { x0, x1, z0, z1, y0, slotKant, vulling = 'ribben' }) {
  const V = VULLING[vulling] ?? VULLING.ribben, schuim = !!V.artikel;
  b.begin('Deurblad (vlak)', schuim
    ? `raamwerk 34 × 70, ribben om de ≤ 600 mm, ${V.naam} met PU-lijm, slotklos, hardboard 3 mm aan beide kanten verlijmd`
    : 'raamwerk 34 × 70 met ribben (max. 200 mm uit elkaar) en slotklos, hardboard 3 mm aan beide kanten verlijmd');
  const yf = y0 + 3;                                       // raamwerk tussen de beplatingen
  const L = (naam, a, c, za, zc, extra = {}) => b.blok({ naam, doorsnede: '34x70', groepen: ['konstruktionsvirke'], min: [a, yf, za], max: [c, yf + 34, zc], ...extra });
  L('Deurstijl', x0, x0 + 70, z0, z1); L('Deurstijl', x1 - 70, x1, z0, z1);
  // onder- en bovenregel 34 × 70; daartussen ribben 34 × 35 (34 × 70 doormidden gezaagd) met hooguit 200 mm
  // tussenruimte, zodat het hardboard nergens indeukt – zonder honingraatvulling
  const slotZone = [930 - 150, 1050 + 150];
  L('Onderregel', x0 + 70, x1 - 70, z0, z0 + 70); L('Bovenregel', x0 + 70, x1 - 70, z1 - 70, z1);
  for (const [z, dir] of [[z0, 0], [z1 - 70, 0]]) for (const [xe, d] of [[x0 + 70 + 30, -1], [x1 - 70 - 30, 1]]) b.gat({ pos: [xe, yf + 17, z + 35 + dir], dir: [d, 0, 0], d: 8, L: 60, label: 'deuvel Ø8 + lijm' });
  const vrij0 = z0 + 70, vrij1 = z1 - 70, nR = Math.max(0, Math.ceil((vrij1 - vrij0 - V.gat) / (V.gat + 35)));
  const regelZ = [[z0, vrij0]];
  const tus = (vrij1 - vrij0 - nR * 35) / (nR + 1);
  for (let i = 0; i < nR; i++) {
    const z = vrij0 + tus + i * (tus + 35);
    // ter hoogte van het slot stopt de rib tegen de slotklos (70 breed naast de slotstijl)
    const bijSlot = z + 35 > slotZone[0] && z < slotZone[1];
    const ra = x0 + 70 + (bijSlot && slotKant < 0 ? 70 : 0), rc = x1 - 70 - (bijSlot && slotKant > 0 ? 70 : 0);
    regelZ.push([z, z + 35]);
    L('Rib', ra, rc, z, z + 35, { rip: 35, ripSneden: 1, opmerking: '34 × 70 in de lengte doormidden gezaagd' });
    for (const [xe, d] of [[ra + 25, -1], [rc - 25, 1]]) b.gat({ pos: [xe, yf + 17, z + 17.5], dir: [d, 0, 0], d: 3, L: 25 + 35, label: 'rib: 1 schroef 3,5 × 60 door de stijl + lijm' });
  }
  void slotZone;
  // slotklos naast de slotstijl (voor het inkrozen van het slot)
  const xs = slotKant > 0 ? x1 - 70 - 70 : x0 + 70, zMid = [930, 1050];
  L('Slotklos', xs, xs + 70, zMid[0] - 150, zMid[1] + 150, { opmerking: 'slot hier inkrozen' });
  b.gat({ pos: [xs + 35, yf + 17, zMid[0] - 150 + 20], dir: [0, 0, 1], d: 8, L: 1, label: 'slotklos: lijm op beide beplatingen' });
  if (schuim) {
    // schuimplaten in elk vak tussen de regels/ribben, naast de slotklos smaller
    regelZ.push([vrij1, z1]);
    let m2 = 0;
    const blok = (a, c, za, zc) => {
      if (c - a < 5 || zc - za < 5) return;
      b.bekleding({ naam: `Vulling ${V.naam}`, poly: [[a, yf + 2, za], [c, yf + 2, za], [c, yf + 2, zc], [a, yf + 2, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 30, kleur: V.kleur, kg: (c - a) * (zc - za) * 30 * V.kg * 1e-9 });
      m2 += ((c - a) * (zc - za)) / 1e6;
    };
    const k0 = zMid[0] - 150, k1 = zMid[1] + 150, xa = x0 + 70, xc = x1 - 70;
    const ka = slotKant > 0 ? xc - 70 : xa + 70, kc = slotKant > 0 ? xc : xa;   // vrije kant naast de slotklos
    for (let i = 0; i + 1 < regelZ.length; i++) {
      const za = regelZ[i][1], zc = regelZ[i + 1][0];
      const delen = [[za, Math.min(zc, k0), false], [Math.max(za, k0), Math.min(zc, k1), true], [Math.max(za, k1), zc, false]];
      for (const [p, q, naastKlos] of delen) if (q - p > 1) {
        if (!naastKlos) blok(xa, xc, p, q);
        else if (slotKant > 0) blok(xa, ka, p, q); else blok(kc + 70, xc, p, q);
      }
    }
    b.artikel(V.artikel, Math.ceil(m2 * 1.15 * 10) / 10, 'vulling vlakke deur (plaat 1200 × 600, met snijverlies)');
    b.artikel('purlim', 1, 'opschuimende PU-lijm: schuimplaten op het hardboard');
  }
  for (const yb of [y0, y0 + 37]) { const d = b.plaat({ naam: 'Deurbeplating', soort: 'hardfiber', dikte: 3, min: [x0, yb, z0], max: [x1, yb + 3, z1] }); if (d) d.verlijmd = true; }
  b.lijmLijn([x0, y0 + 3, z0], [x0, y0 + 3, z1]); b.lijmLijn([x1, y0 + 37, z0], [x1, y0 + 37, z1]);
  b.lijmen(6);
  b.artikel('houtdeuvel', 8, 'raamwerk vlakke deur');
  b.eind();
  return { zMid };
}

/** Geïsoleerde buitendeur 79 mm: raamwerk 45 × 95 met PIR 45, buiten staande planken 22 × 95 (van binnenuit
 *  door het raamwerk geschroefd), binnen multiplex 12 mm; optioneel 2- of 3-glas in het bovenvak. */
function deurGeisoleerd(b, { x0, x1, z0, z1, y0, glas }) {
  b.begin('Deurblad (geïsoleerd)', 'raamwerk 45 × 95 + PIR, buiten planken, binnen multiplex; glas tussen glaslatten');
  const yf = y0 + 22, yb = yf + 45;                        // planken | raamwerk | multiplex
  const L = (naam, a, c, za, zc) => b.blok({ naam, doorsnede: '45x95', groepen: ['snickeri'], min: [a, yf, za], max: [c, yf + 45, zc] });
  const xs0 = x0 + 95, xs1 = x1 - 95;
  L('Deurstijl', x0, xs0, z0, z1); L('Deurstijl', xs1, x1, z0, z1);
  const zMid = [Math.max(z0 + 700, 940), 0]; zMid[1] = zMid[0] + 95;
  const regels = [[z0, z0 + 95, 'Onderregel'], [zMid[0], zMid[1], 'Middenregel'], [z1 - 95, z1, 'Bovenregel']];
  for (const [za, zc, naam] of regels) {
    L(naam, xs0, xs1, za, zc);
    for (const [xe, dir] of [[xs0 + 40, -1], [xs1 - 40, 1]]) for (const f of [0.3, 0.7]) b.gat({ pos: [xe, yf + 22.5, za + f * (zc - za)], dir: [dir, 0, 0], d: 10, L: 85, label: 'deuvel Ø10 + lijm' });
    b.lijmen(2);
  }
  // opening voor glas (bovenvak) of isolatie
  const met = glas && glas !== 'geen', ox0 = xs0, ox1 = xs1, oz0 = zMid[1], oz1 = z1 - 95;
  const vak = (za, zc) => b.bekleding({ naam: 'Isolatie PIR 45', poly: [[xs0, yf, za], [xs1, yf, za], [xs1, yf, zc], [xs0, yf, zc]], n: [0, 1, 0], as: [1, 0, 0], t: 45, kleur: '#e9e3b8', kg: ((xs1 - xs0) * (zc - za) * 45 * 3e-8) });
  vak(z0 + 95, zMid[0]); if (!met) vak(oz0, oz1);
  b.artikel('pir45', Math.ceil(((xs1 - xs0) * ((zMid[0] - z0 - 95) + (met ? 0 : oz1 - oz0))) / 1e5) / 10, 'isolatie in het deurblad');
  // buitenplanken (staand, messing-groef), om de glasopening heen gezaagd
  for (const q of verdeling(x0, x1, 95, 0, 'vol')) {
    const P = (a, c, za, zc) => {
      const d = b.blok({ naam: 'Deurplank buiten', doorsnede: '22x95', groepen: ['panel'], rip: c - a < 94.99 ? c - a : undefined, ripSneden: 1, min: [a, y0, za], max: [c, y0 + 22, zc], opmerking: 'messing en groef, onderkant schuin (druiprand)' });
      const xm = (a + c) / 2;
      for (const [zr0, zr1] of regels.map(([za2, zc2]) => [za2, zc2])) if (zr0 >= za - 1 && zr1 <= zc + 1) for (const dz of [-25, 25]) b.schroef({ vanAchter: true, pos: [xm, y0, (zr0 + zr1) / 2 + dz], dir: [0, 1, 0], door: 22, ontvang: 45, inslag: 30, type: 'traskruv', label: 'deurplank–raamwerk (van binnenuit)' });
      return d;
    };
    if (!met || q.a1 <= ox0 || q.a0 >= ox1) P(q.a0, q.a1, z0, z1);
    else {
      if (q.a0 < ox0) P(q.a0, ox0, z0, z1);
      if (q.a1 > ox1) P(ox1, q.a1, z0, z1);
      const a = Math.max(q.a0, ox0), c = Math.min(q.a1, ox1);
      if (c - a > 5) { P(a, c, z0, oz0); P(a, c, oz1, z1); }
    }
  }
  // binnen: multiplex 9 mm, om de glasopening heen
  const ply = (a, c, za, zc) => { const d = b.plaat({ naam: 'Binnenbeplating', soort: 'plywood', dikte: 12, min: [a, yb, za], max: [c, yb + 12, zc] }); if (d) d.verlijmd = true; b.lijmLijn([a, yb, za], [c, yb, za]); };
  if (!met) ply(x0, x1, z0, z1);
  else { ply(x0, x1, z0, oz0); ply(x0, x1, oz1, z1); ply(x0, ox0, oz0, oz1); ply(ox1, x1, oz0, oz1); }
  b.lijmen(2);
  if (met) b.artikel(GLAS[glas].artikel, Math.ceil(((ox1 - ox0) * (oz1 - oz0)) / 1e5) / 10, 'glas in het bovenvak van de deur');
  if (met) glazing(b, { gx0: ox0, gx1: ox1, gz0: oz0, gz1: oz1, y0, diep: 79, glas });
  b.artikel('houtdeuvel', 12, 'raamwerk buitendeur');
  b.eind();
  return { zMid };
}

const modulOpties = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).map((m) => ({ waarde: String(m), label: `M${m} (${m * 100} mm)` }));
const muurOpties = (lijst) => lijst.map(([d, t]) => ({ waarde: String(d), label: `${d} mm – ${t}` }));

function deurOntwerp({ id, naam, sv, buiten }) {
  return {
    id, naam, sv, categorie: 'Deuren & ramen', buiten,
    beschrijving: buiten
      ? 'Buitendeur met kozijn voor schuur, berging of tuinhuis: stijl-en-regeldeur, tröskel met afschot, tochtstrip en regenlat. Draait naar buiten, zoals in Zweden gebruikelijk.'
      : 'Binnendeur met kozijn in Zweedse modulmaten: kozijn van kwastarm grenen, stijl-en-regeldeur met massieve vullingen (of glas), foderlijsten aan beide kanten.',
    parameters: [
      { id: 'modulB', label: 'Breedte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: buiten ? '10' : '9', opties: modulOpties(7, 10), hint: 'muuropening; M9 = 900 mm' },
      { id: 'modulH', label: 'Hoogte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '21', opties: modulOpties(20, 21) },
      { id: 'muur', label: 'Muurdikte', groep: 'Afmetingen', type: 'keuze', standaard: buiten ? '145' : '95', opties: muurOpties(buiten ? [[145, 'houtskeletwand 120 + gips/panel'], [170, 'houtskeletwand 145 + gips/panel']] : [[95, 'regelwand 70 + 2 × gips'], [120, 'regelwand 95 + 2 × gips'], [145, 'regelwand 120 + 2 × gips']]) },
      buiten
        ? { id: 'deurtype', label: 'Deurblad', groep: 'Uitvoering', type: 'keuze', standaard: 'geisoleerd', opties: [{ waarde: 'geisoleerd', label: 'geïsoleerd (79 mm: planken buiten, PIR, multiplex binnen)' }, { waarde: 'paneel', label: 'stijl-en-regel 45 mm (schuur, onverwarmd)' }] }
        : { id: 'deurtype', label: 'Deurblad', groep: 'Uitvoering', type: 'keuze', standaard: 'paneel', opties: [{ waarde: 'paneel', label: 'stijl-en-regel met vullingen (45 mm)' }, { waarde: 'vlak', label: 'vlakke stompe deur (40 mm, hardboard)' }] },
      buiten
        ? { id: 'glasDeur', label: 'Glas in het bovenvak', groep: 'Uitvoering', type: 'keuze', standaard: 'geen', zichtbaar: (p) => p.deurtype === 'geisoleerd', opties: [{ waarde: 'geen', label: 'geen' }, { waarde: 'dubbel', label: GLAS_NAMEN.dubbel }, { waarde: 'triple', label: GLAS_NAMEN.triple }] }
        : { id: 'vulling', label: 'Vulling vlakke deur', groep: 'Uitvoering', type: 'keuze', standaard: 'ribben', zichtbaar: (p) => p.deurtype === 'vlak', opties: Object.entries(VULLING).map(([waarde, v]) => ({ waarde, label: v.naam })) },
      buiten ? null
        : { id: 'glas', label: 'Glas in het bovenvak', groep: 'Uitvoering', type: 'vink', standaard: false, zichtbaar: (p) => p.deurtype !== 'vlak' },
      ...(buiten ? [{ id: 'droppbleck', label: 'Droppbleck boven het kozijn', groep: 'Uitvoering', type: 'vink', standaard: true, hint: 'afdekprofiel met druiprand; mag weg onder een ruim dakoverstek' }] : []),
      { id: 'draairichting', label: 'Scharnierkant', groep: 'Uitvoering', type: 'keuze', standaard: 'links', opties: [{ waarde: 'links', label: 'links (gezien van de draaikant)' }, { waarde: 'rechts', label: 'rechts' }] },
      { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: buiten ? 'lack' : 'lack' },
    ].filter(Boolean),
    groepen: GROEPEN,
    bevMat: () => 'forzinkad',
    bouw(p, b) { bouwDeur(p, b, { buiten }); },
  };
}

/** Deur met kozijn (karm, blad, beslag). los = true: als eigen ontwerp (muur, maten, info, stappen);
 *  los = false: ingebouwd in een groter ontwerp (tuinhuis), via verplaatst() op zijn plek gezet. */
export function bouwDeur(p, b, { buiten, los = true }) {
    // modul = gat in de muur (hålmått); karm 20 smaller (10 mm voeg links en rechts) en 10 lager (voeg boven)
    const B = +p.modulB * 100 - 20, Hk = +p.modulH * 100 - 10, D = +p.muur;
    const tr = buiten ? { naam: 'Tröskel', h: 30, afschot: 8 } : null;
    const type = p.deurtype ?? (buiten ? 'geisoleerd' : 'paneel'), dikte = type === 'geisoleerd' ? 79 : type === 'vlak' ? 40 : 45;
    const stopY = -D / 2 + dikte;                      // deurblad gelijk met de voorkant van de karm
    if (los) muur(b, { D, opening: [+p.modulB * 100, 0, +p.modulH * 100] });
    // karmskruv + kilparen: scharnierkant ter hoogte van de scharnieren, slotkant boven, bij de sluitplaat en onder
    const skK = p.draairichting === 'rechts' ? 1 : -1, zT0 = Hk - 45, zB0 = tr ? tr.h + 5 : 10;
    const schroefZ = { [skK]: [zT0 - 3 - 200, (zB0 + zT0) / 2 + 100, zB0 + 200], [-skK]: [zT0 - 150, 960, 200] };
    const { xi, zBin, zTop } = karm(b, { B, Hk, D, onderdorpel: tr, stopY, schroefZ });
    const x0 = -xi + 3, x1 = xi - 3, z0 = (buiten ? zBin + 5 : 10), z1 = zTop - 3;
    const sk0 = p.draairichting === 'rechts' ? 1 : -1;
    const { zMid } = type === 'vlak' ? deurVlak(b, { x0, x1, z0, z1, y0: -D / 2, slotKant: -sk0, vulling: p.vulling })
      : type === 'geisoleerd' ? deurGeisoleerd(b, { x0, x1, z0, z1, y0: -D / 2, glas: p.glasDeur })
        : deurblad(b, { x0, x1, z0, z1, y0: -D / 2, glas: buiten ? false : p.glas, buiten });
    // beslag: 3 scharnieren aan de scharnierkant, slot + kruk op ± 1000 mm aan de andere kant
    const sk = p.draairichting === 'rechts' ? 1 : -1;
    // scharnieren op de scharnierkant van het blad (in de kier met de karm): 200 mm van boven en onder + midden
    for (const z of [z1 - 200, (z0 + z1) / 2 + 100, z0 + 200]) b.beslag({ id: 'dorrgangjarn', pos: [sk > 0 ? x1 : x0, -D / 2 + dikte / 2, z], draaias: [0, 0, 1], groep: 'deur', n: [sk, 0, 0], as: [0, 0, 1], maat: [100, 30, 3], label: 'deurscharnier', toelichting: 'scharnieren 200 mm van boven en onder + midden' });
    // slot: insteekslot (låshus/låskista) als cassette in de slotkant van het blad, doornde 50 mm
    const zk = (zMid[0] + zMid[1]) / 2, xe = -sk * x1, xk = -sk * (x1 - 50), ym = -D / 2 + dikte / 2;
    const lot = buiten ? 'ytterlas' : 'innerlas', zc = zk - 45;   // cassette 180 hoog: 45 boven de kruk, 135 eronder
    b.gat({ pos: [xe, ym, zc], dir: [sk, 0, 0], d: 16, L: 82, label: 'slotkast 180 × 16, 82 diep: rij gaten Ø16 boren en uitsteken; voorplaat 235 × 24 × 3 inlaten' });
    b.beslag({ id: lot, aantal: 0, vorm: false, pos: [xe + sk * 3, ym, zc], n: [sk, 0, 0], as: [0, 0, 1], maat: [180, 16, 77], kleur: '#8a8a8a', label: 'slotkast 180 × 16, 82 diep (cassette)', toelichting: 'låshus in de slotkast' });
    b.beslag({ id: lot, aantal: 0, vorm: false, pos: [xe + sk * 3, ym, zc], n: [-sk, 0, 0], as: [0, 0, 1], maat: [235, 24, 3], kleur: '#b8b8b8', label: 'voorplaat slot 235 × 24, 3 mm inlaten', toelichting: 'voorplaat 3 mm ingelaten' });
    b.gat({ pos: [xk, -D / 2, zk], dir: [0, 1, 0], d: 20, L: dikte, label: 'gat Ø20 voor de krukstift (door de slotkast)' });
    if (buiten) b.gat({ pos: [xk, -D / 2, zk - 72], dir: [0, 1, 0], d: 22, L: dikte, label: 'gat voor de profielcilinder (Ø22 + sleuf), hart 72 onder de kruk' });
    b.beslag({ id: lot, pos: [xk + sk * 8, -D / 2, zk - 24], n: [0, -1, 0], as: [0, 0, 1], maat: [200, 45, 8], label: 'kruk + langschild', toelichting: buiten ? 'låskista + cilinder + kruk, kruk op ± 1000 mm' : 'låshus + kruk, kruk op ± 1000 mm' });
    b.beslag({ id: lot, pos: [xk + sk * 8, -D / 2 + dikte, zk - 24], n: [0, 1, 0], as: [0, 0, 1], maat: [200, 45, 8], aantal: 0, label: 'kruk + langschild (andere kant)', toelichting: 'kruk aan beide kanten' });
    // sluitplaat in de karm, met uitsparing voor de schoot (en het nachtslot bij de buitendeur)
    b.beslag({ id: lot, aantal: 0, vorm: false, pos: [-sk * (xi + 2), ym, zc], n: [sk, 0, 0], as: [0, 0, 1], maat: [200, 24, 2], kleur: '#b8b8b8', label: 'sluitplaat', toelichting: 'sluitplaat 2 mm ingelaten in de karm' });
    b.gat({ pos: [-sk * xi, ym, zk], dir: [-sk, 0, 0], d: 20, L: 15, label: 'karm: uitsparing voor de schoot achter de sluitplaat' });
    if (buiten) b.gat({ pos: [-sk * xi, ym, zk - 72], dir: [-sk, 0, 0], d: 20, L: 25, label: 'karm: gat voor het nachtslot' });
    if (buiten) {
      // regenlat onderaan de buitenkant van het blad, tochtstrip rondom in de stoplat
      b.blok({ naam: 'Regenlat', doorsnede: '21x43', groepen: ['planhyvlat'], min: [x0 + 20, -D / 2 - 21, z0 + 8], max: [x1 - 20, -D / 2, z0 + 51], afschuin: { richting: [0, -1, 1], maat: 12 }, opmerking: 'bovenkant schuin afgeschaafd, onderkant waterhol' });
      b.gat({ pos: [0, -D / 2 - 21, z0 + 30], dir: [0, 1, 0], d: 1.6, L: 21 + 25, label: 'RVS-schroef 3,5 × 45 + lijm (regenlat)' });
      b.artikel('tatningslist', Math.ceil((2 * Hk + B) / 6000), 'tochtstrip in de sponning van de stoplat');
      if (los) b.melding('info', 'Buitendeuren draaien in Zweden naar buiten: het blad zit aan de buitenkant van het kozijn, de stoplat erachter. Schilder alle kanten (ook boven- en onderkant blad). Zonder dakoverstek: droppbleck boven het kozijn.');
      if (p.droppbleck !== false) droppbleck(b, { B: 2 * xi + 140, D, z: zTop + 5 + 70 });
    }
    b.buiging({ naam: 'Middenregel (iemand leunt tegen de deur)', L: x1 - x0 - 190, t: 45, w: 120, n: 1, P: 500 });
    if (los) b.maat('voor', [-B / 2, 0, 0], [B / 2, 0, 0], 'h', 'onder', 0);
    if (los) b.maat('voor', [-xi, 0, Hk], [xi, 0, Hk], 'h', 'boven', 0);
    if (los) b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, Hk], 'v', 'links', 0);
    if (los) b.maat('voor', [xi, 0, z0], [xi, 0, z1], 'v', 'rechts', 0);
    if (los) b.maat('zij', [0, -D / 2, Hk], [0, D / 2, Hk], 'h', 'boven', 0);
    if (los) b.infoRegel('Muuropening (modul)', `M${p.modulB} × ${p.modulH}: ${+p.modulB * 100} × ${+p.modulH * 100} mm`);
    if (los) b.infoRegel('Kozijn buitenmaat', `${B} × ${Hk} mm (karmyttermått), ${D} mm diep`);
    if (los) b.infoRegel('Dagmaat', `${Math.round(2 * xi)} × ${Math.round(zTop - zBin)} mm`);
    if (los) b.infoRegel('Deurblad', `${Math.round(x1 - x0)} × ${Math.round(z1 - z0)} × ${dikte} mm (${type === 'vlak' ? 'vlak, stomp' : type === 'geisoleerd' ? 'geïsoleerd' : 'stijl-en-regel'})${buiten ? ', draait naar buiten' : ''}`);
    if (los) b.stap('Zaag de karmdelen en het deurblad (zaaglijst). Boor de deuvelgaten met een deuvelmal; lijm en klem het deurblad, controleer haaksheid (diagonalen).');
    if (los) b.stap('Vullingen: verlijm de planken tot een paneel, schuur, en zet ze zwevend tussen de latten (latten lijmen en nagelen aan stijlen/regels, niet aan het paneel).');
    if (los) b.stap(`Karm: lijm en schroef de dorpel${buiten ? 's' : ''} tussen de stijlen. Haal het blad eruit, zet de karm in de opening (± 10 mm voeg rondom) en controleer ${buiten ? 'of de tröskel waterpas ligt' : 'de vloer'}. Kilparen (één van binnen, één van buiten) in de hoeken, eerst onderaan; scharnierkant te lood, diagonalen gelijk. Schroef de karmskruv direct naast elk kilpaar (scharnierkant bij de scharnieren, slotkant ook bij de sluitplaat) – niet zo hard dat de karm bolt.`);
    if (los) b.stap('Hang het blad aan 3 scharnieren (2 mm speling rondom, 10 mm onder' + (buiten ? ' – boven de tröskel 5 mm' : '') + '). Slotkast: zet de cassette af op de slotkant (hart kruk op ± 1000 mm), boor een rij gaten Ø16, 82 diep, en steek de kast schoon uit; laat de voorplaat 3 mm in. Boor het krukgat Ø20' + (buiten ? ' en het cilindergat 72 mm eronder' : '') + ' dwars door het blad. Zet de sluitplaat in de karm op dezelfde hoogte, met een uitsparing voor de schoot' + (buiten ? ' en het nachtslot' : '') + '.');
    if (los) b.stap('Lijm en nagel de stoplatten tegen het gesloten blad' + (buiten ? ', leg de tochtstrip in' : '') + '. Kilen gelijk met de karm afzagen; voeg van binnen én buiten vullen met drevremsa (niet te vast, anders bolt de karm), binnenkant dampdicht afkitten. Werk af met foderlijsten 12 × 70 (verstek) aan beide kanten.');
}

export const binnendeur = deurOntwerp({ id: 'binnendeur', naam: 'Binnendeur met kozijn', sv: 'Innerdörr med karm', buiten: false });
export const buitendeur = deurOntwerp({ id: 'buitendeur', naam: 'Buitendeur met kozijn (schuur/berging)', sv: 'Ytterdörr med karm', buiten: true });

// glas: dikte, gewicht en raamhout (diepte van het raam volgt het glas: glaslat 12 + glas + glaslat 12)
export const GLAS = {
  enkel: { naam: 'enkel glas 4 mm', t: 4, kg: 10, artikel: 'enkelglas', ram: '45x70', diep: 45 },
  dubbel: { naam: '2-glas 4-16-4 (24 mm)', t: 24, kg: 20, artikel: 'isolerglas', ram: '56x70', diep: 56 },
  triple: { naam: '3-glas 4-12-4-12-4 (36 mm)', t: 36, kg: 30, artikel: 'isolerglas3', ram: '70x70', diep: 70 },
};
export const glasParameter = (standaard = 'dubbel', opties = ['enkel', 'dubbel', 'triple']) => ({
  id: 'glas', label: 'Glas', groep: 'Uitvoering', type: 'keuze', standaard, opties: opties.map((k) => ({ waarde: k, label: GLAS[k].naam })),
});

/** Glas tussen glaslatten 12 × 44 aan beide kanten, in een opening gx0..gx1 × gz0..gz1 (vlak y0..y0+diep). */
export function glazing(b, { gx0, gx1, gz0, gz1, y0, diep, glas }) {
  const g = GLAS[glas], yg = y0 + 12 + (diep - 24 - g.t) / 2;
  b.bekleding({ naam: `Glas (${g.naam})`, poly: [[gx0, yg, gz0], [gx1, yg, gz0], [gx1, yg, gz1], [gx0, yg, gz1]], n: [0, 1, 0], as: [1, 0, 0], t: g.t, kleur: '#a9cfe0', kg: ((gx1 - gx0) * (gz1 - gz0) * g.kg) / 1e6 });
  // buitenste lat vast gelijmd en genageld: vormt de sponning (glasfals); binnenste lat met RVS-schroefjes,
  // uitneembaar om het glas te vervangen. Glas op glasblokjes (klotsning), kit tussen glas en latten.
  for (const yl of [y0, y0 + diep - 12]) {
    const vast = yl === y0;
    const L = (min, max, gat) => { b.blok({ naam: vast ? 'Glaslat buiten (vast)' : 'Glaslat binnen', doorsnede: '12x44', groepen: ['snickeri'], min, max }); b.gat({ ...gat, label: vast ? 'glaslat buiten: lijm + RVS-nagel (vaste sponning)' : 'glaslat binnen: RVS-schroefje 3 × 30, uitneembaar' }); };
    L([gx0, yl, gz0], [gx0 + 44, yl + 12, gz1], { pos: [gx0 + 44, yl + 6, (gz0 + gz1) / 2], dir: [-1, 0, 0], d: 1.6, L: 60, label: 'glaslat: RVS-nagel + kit' });
    L([gx1 - 44, yl, gz0], [gx1, yl + 12, gz1], { pos: [gx1 - 44, yl + 6, (gz0 + gz1) / 2], dir: [1, 0, 0], d: 1.6, L: 60, label: 'glaslat: RVS-nagel + kit' });
    L([gx0 + 44, yl, gz0], [gx1 - 44, yl + 12, gz0 + 44], { pos: [(gx0 + gx1) / 2, yl + 6, gz0 + 44], dir: [0, 0, -1], d: 1.6, L: 60, label: 'glaslat: RVS-nagel + kit' });
    L([gx0 + 44, yl, gz1 - 44], [gx1 - 44, yl + 12, gz1], { pos: [(gx0 + gx1) / 2, yl + 6, gz1 - 44], dir: [0, 0, 1], d: 1.6, L: 60, label: 'glaslat: RVS-nagel + kit' });
  }
  return ((gx1 - gx0) * (gz1 - gz0)) / 1e6;
}

const RAAMTYPES = {
  openslaand: 'openslaand (scharnieren opzij, draait naar buiten)',
  uitzet: 'uitzetraam (scharnieren boven, onderkant naar buiten)',
  stolp: 'stolpraam (2 vleugels zonder middenpost)',
  vast: 'vast raam',
};

export const raam = {
  id: 'raam', naam: 'Raam met kozijn', sv: 'Fönster med karm', categorie: 'Deuren & ramen', buiten: true,
  beschrijving: 'Raamkozijn in Zweedse modulmaten: openslaand, uitzetraam, stolpraam of vast; enkel glas, 2-glas of 3-glas tussen glaslatten; schuine onderdorpel met waterslag. Voor tuinhuis, berging of schuur.',
  parameters: [
    { id: 'modulB', label: 'Breedte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '10', opties: modulOpties(5, 15) },
    { id: 'modulH', label: 'Hoogte (modul)', groep: 'Afmetingen', type: 'keuze', standaard: '10', opties: modulOpties(5, 15) },
    { id: 'borstwering', label: 'Onderkant opening', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 1500, stap: 10, standaard: 900, hint: 'hoogte vanaf de vloer' },
    { id: 'muur', label: 'Muurdikte', groep: 'Afmetingen', type: 'keuze', standaard: '145', opties: muurOpties([[120, 'regelwand 95 + panel'], [145, 'houtskeletwand 120 + panel'], [170, 'houtskeletwand 145 + panel']]) },
    { id: 'type', label: 'Soort raam', groep: 'Uitvoering', type: 'keuze', standaard: 'openslaand', opties: Object.entries(RAAMTYPES).map(([waarde, label]) => ({ waarde, label })) },
    { id: 'vakken', label: 'Vakken', groep: 'Uitvoering', type: 'keuze', standaard: 'auto', zichtbaar: (p) => p.type !== 'stolp', opties: [{ waarde: 'auto', label: 'automatisch (2 vanaf 1200 breed)' }, { waarde: '1', label: '1 vak' }, { waarde: '2', label: '2 vakken met middenpost' }] },
    glasParameter('dubbel'),
    { id: 'droppbleck', label: 'Droppbleck boven het kozijn', groep: 'Uitvoering', type: 'vink', standaard: true, hint: 'afdekprofiel met druiprand; mag weg onder een ruim dakoverstek' },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'lack' },
  ],
  groepen: GROEPEN,
  bevMat: () => 'forzinkad',
  bouw(p, b) { bouwRaam(p, b); },
};

/** Raam met kozijn; los = false: ingebouwd in een groter ontwerp (via verplaatst()). */
export function bouwRaam(p, b, { los = true } = {}) {
    // modul = gat in de muur; karm 20 kleiner (10 mm voeg rondom), op bärklossar 10 mm boven de onderkant van het gat
    const B = +p.modulB * 100 - 20, Hk = +p.modulH * 100 - 20, D = +p.muur, z0 = p.borstwering + 10, type = p.type ?? 'openslaand';
    const G = GLAS[p.glas ?? 'dubbel'], diep = G.diep;
    let n = type === 'stolp' ? 2 : p.vakken === 'auto' ? (B >= 1190 ? 2 : 1) : +p.vakken;
    if (n === 2 && B < 990) { b.aangepast(`Bij M${p.modulB} is een raam met twee ${type === 'stolp' ? 'vleugels' : 'vakken'} te smal (vleugels < 400 mm): 1 ${type === 'stolp' ? 'openslaand raam' : 'vak'} gebruikt.`); n = 1; }
    const stolp = type === 'stolp' && n === 2, post = n === 2 && !stolp;
    const stopY = -D / 2 + diep;
    if (los) muur(b, { D, opening: [+p.modulB * 100, p.borstwering, p.borstwering + +p.modulH * 100] });
    const { xi, zBin, zTop } = karm(b, { B, Hk, D, z0, onderdorpel: { naam: 'Onderdorpel', h: 45, afschot: 20 }, stopY, post, bodemSpel: 10, onderFoder: true });
    // waterslag: ± 17° afschot, 40 mm voorbij het foder (Hus AMA), opstaande kanten aan de zijkant
    const ns = Math.hypot(82, 25);
    b.bekleding({ naam: 'Waterslag (fönsterbleck)', poly: [[-B / 2 - 30, -D / 2 - 52, z0 - 12], [B / 2 + 30, -D / 2 - 52, z0 - 12], [B / 2 + 30, -D / 2 + 30, z0 + 13], [-B / 2 - 30, -D / 2 + 30, z0 + 13]], n: [0, -25 / ns, 82 / ns], as: [1, 0, 0], t: 1, kleur: '#4d4d4d', kg: 1 });
    b.artikel('fonsterbleck', Math.ceil((B + 60) / 100) / 10, 'waterslag op maat gezet, ± 17° afschot, 40 mm voorbij het foder, met druipkant');
    if (p.droppbleck !== false) droppbleck(b, { B: 2 * xi + 140, D, z: zTop + 5 + 70 });
    const vakken = post ? [[-xi, -22.5], [22.5, xi]] : stolp ? [[-xi, -1.5], [1.5, xi]] : [[-xi, xi]];
    let glasM2 = 0;
    for (const [k, [xa, xc]] of vakken.entries()) {
      const naamR = type === 'vast' ? 'Vast raam' : type === 'uitzet' ? 'Uitzetraam' : stolp ? `Stolpvleugel ${k === 0 ? 'links (vast)' : 'rechts (loopt)'}` : 'Openslaand raam';
      b.begin(naamR, `stijlen en regels ${G.ram.replace('x', ' × ')} met deuvels + lijm, ${G.naam} tussen glaslatten 12 × 44`);
      const x0 = xa + (stolp && k === 1 ? 0 : 3), x1 = xc - (stolp && k === 0 ? 0 : 3), za = zBin + 3, zc = zTop - 3, y0 = -D / 2;
      if (x1 - x0 < 300 || zc - za < 300) { b.melding('fout', 'Raamvak te klein.'); b.afbreken(); b.eind(); return; }
      for (const [a, c] of [[x0, x0 + 70], [x1 - 70, x1]]) b.blok({ naam: 'Raamstijl', doorsnede: G.ram, groepen: ['snickeri'], min: [a, y0, za], max: [c, y0 + diep, zc] });
      for (const [naam, zr0] of [['Raamregel onder', za], ['Raamregel boven', zc - 70]]) {
        b.blok({ naam, doorsnede: G.ram, groepen: ['snickeri'], min: [x0 + 70, y0, zr0], max: [x1 - 70, y0 + diep, zr0 + 70] });
        for (const [xe, dir] of [[x0 + 70 + 40, -1], [x1 - 70 - 40, 1]]) b.gat({ pos: [xe, y0 + diep / 2, zr0 + 35], dir: [dir, 0, 0], d: 10, L: 80, label: 'deuvel Ø10 × 80 + lijm' });
        b.lijmen(2);
      }
      glasM2 += glazing(b, { gx0: x0 + 70, gx1: x1 - 70, gz0: za + 70, gz1: zc - 70, y0, diep, glas: p.glas ?? 'dubbel' });
      const xm = (x0 + x1) / 2, grp = `raam ${k + 1}`;
      if (type === 'vast') {
        for (const [x, z, d] of [[x0, (za + zc) / 2, [-1, 0, 0]], [x1, (za + zc) / 2, [1, 0, 0]], [xm, za, [0, 0, -1]], [xm, zc, [0, 0, 1]]]) b.gat({ pos: [x - d[0] * 20, y0 + diep / 2, z - d[2] * 20], dir: d, d: 4, L: 20 + 45 + 30, label: 'schroef raam–karm (vast raam), verzonken' });
      } else if (type === 'uitzet') {
        // scharnieren boven (draaias langs x), uitzetter en sluiting onderaan in het midden
        for (const x of [x0 + 150, x1 - 150]) b.beslag({ id: 'fonstergangjarn', aantal: 0.5, pos: [x, y0 + diep / 2, zc], n: [0, 0, 1], as: [1, 0, 0], draaias: [1, 0, 0], pen: [x, y0, zc], groep: grp, maat: [80, 25, 3], label: 'raamscharnier (boven)', toelichting: '1 paar per raam' });
        b.beslag({ id: 'stormhake', pos: [x0 + 200, y0 + diep, za + 35], n: [0, 1, 0], as: [1, 0, 0], maat: [250, 15, 3], label: 'uitzetter', toelichting: 'uitzetter (stormhaak) per raam: ligt dicht langs de onderregel, haakt in een oog op de karm' });
        b.beslag({ id: 'spanjolett', pos: [xm, y0 + diep, za + 35], n: [0, 1, 0], as: [1, 0, 0], maat: [140, 30, 6], label: 'raamsluiting', toelichting: 'per raam' });
      } else {
        // openslaand: scharnieren aan de buitenkant van het vak; stolp: links vast vleugel met kantschuiven, rechts loopt met sluiting
        const sh = xa < -1 ? -1 : 1, xe = sh < 0 ? x0 : x1, xo = sh < 0 ? x1 - 35 : x0 + 35;
        for (const z of [za + 150, zc - 150]) b.beslag({ id: 'fonstergangjarn', aantal: 0.5, pos: [xe, y0 + diep / 2, z], n: [sh, 0, 0], as: [0, 0, 1], draaias: [0, 0, 1], groep: grp, maat: [80, 25, 3], label: 'raamscharnier', toelichting: '1 paar per raam' });
        if (stolp && k === 0) for (const z of [za + 40, zc - 40]) b.beslag({ id: 'kantregel', pos: [x1 - 10, y0 + diep, z], n: [0, 1, 0], as: [0, 0, 1], maat: [120, 20, 3], label: 'kantschuif', toelichting: 'vaste stolpvleugel boven en onder' });
        else b.beslag({ id: 'spanjolett', pos: [xo, y0 + diep, (za + zc) / 2], n: [0, 1, 0], as: [0, 0, 1], maat: [140, 30, 6], label: 'raamsluiting', toelichting: 'per raam' });
        b.beslag({ id: 'stormhake', pos: [xm, y0 + diep, za + 35], n: [0, 1, 0], as: [1, 0, 0], maat: [200, 15, 3], label: 'stormhaak', toelichting: 'per raam' });
        if (stolp && k === 1) {
          // stolplat: buiten op de lopende vleugel, dekt de naad af
          b.blok({ naam: 'Stolplat', doorsnede: '12x44', groepen: ['snickeri'], min: [-22, y0 - 12, za], max: [22, y0, zc], opmerking: 'alleen aan de rechter vleugel vastzetten' });
          b.gat({ pos: [10, y0 - 12, (za + zc) / 2], dir: [0, 1, 0], d: 1.6, L: 40, label: 'stolplat: RVS-schroef + lijm (rechter vleugel)' });
        }
      }
      b.eind();
      b.buiging({ naam: 'Raamregel', L: x1 - x0 - 140, t: 70, w: diep, n: 1, P: 200 });
    }
    b.artikel(G.artikel, Math.ceil(glasM2 * 10) / 10, `${n} ruit(en) op maat`);
    b.artikel('houtdeuvel', 4 * n + (post ? 4 : 0), 'ramen en middenpost');
    b.artikel('tatningslist', Math.ceil((n * 2 * ((xi * 2) / n + (zTop - zBin))) / 6000), 'tochtstrip tussen raam en stoplat');
    b.artikel('glasklossar', 1, 'glas op blokjes zetten (klotsning)');
    if (los) b.melding('info', 'Ramen draaien in Zweden naar buiten. Voeg rondom vullen met drevremsa (geen fogskum: dan kun je niet meer bijstellen), binnen dampdicht afkitten, buiten dampopen.');
    if (los) b.maat('voor', [-B / 2, 0, z0], [B / 2, 0, z0], 'h', 'onder', 0);
    if (los) b.maat('voor', [-B / 2, 0, z0], [-B / 2, 0, z0 + Hk], 'v', 'links', 0);
    if (los) b.maat('voor', [B / 2, 0, 0], [B / 2, 0, z0], 'v', 'rechts', 0);
    if (los) b.maat('zij', [0, -D / 2, z0 + Hk], [0, D / 2, z0 + Hk], 'h', 'boven', 0);
    if (los) b.infoRegel('Muuropening (modul)', `M${p.modulB} × ${p.modulH}: ${+p.modulB * 100} × ${+p.modulH * 100} mm, onderkant op ${z0} mm`);
    if (los) b.infoRegel('Kozijn buitenmaat', `${B} × ${Hk} mm, ${D} mm diep`);
    if (los) b.infoRegel('Raam', `${RAAMTYPES[type]}, ${n} ${stolp ? 'vleugels' : n > 1 ? 'vakken' : 'vak'}; raamhout ${G.ram.replace('x', ' × ')}`);
    if (los) b.infoRegel('Glas', `${G.naam}, samen ${glasM2.toFixed(2).replace('.', ',')} m² (± ${Math.round(glasM2 * G.kg)} kg)`);
    if (los) b.stap('Zaag karm en raamhout (zaaglijst). Onderdorpel: bovenkant voor afschuinen (afschot naar buiten) en een waterhol in de onderkant frezen.');
    if (los) b.stap('Lijm en deuvel de ramen; laat de lijm drogen en controleer haaksheid. Schilder alles vóór het glas (ook de sponningen).');
    if (los) b.stap('Leg de bärklossar waterpas in de opening (75 mm van de hoeken' + (post ? ', en onder de middenpost' : '') + '), zet het kozijn erop (± 10 mm voeg rondom), stel met kilparen te lood, diagonalen gelijk, en schroef de karmskruv achter de stoplatten direct naast de kilen. Voeg vullen met drevremsa, binnen dampdicht afkitten.');
    if (los) b.stap('Waterslag onder de onderdorpel schuiven en vastzetten (40 mm voorbij het foder, druipkant). Droppbleck boven het kozijn. Foderlijsten 12 × 70 binnen en buiten, binnen ook onder het raam.');
    if (los) b.stap(type === 'vast' ? 'Glas plaatsen op glasblokjes, met kit; glaslatten nagelen. Raam met 4 verzonken schroeven in de karm vastzetten.' : 'Glas plaatsen op glasblokjes, met kit tussen glas en glaslatten; latten nagelen. Ramen hangen, sluiting en ' + (type === 'uitzet' ? 'uitzetter' : 'stormhaak') + ' monteren' + (stolp ? '; stolplat op de rechter vleugel, kantschuiven op de linker.' : '.'));
}

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [binnendeur, buitendeur, raam];
