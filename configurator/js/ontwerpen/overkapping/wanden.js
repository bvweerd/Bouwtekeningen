// Overkapping: wanden (berging en dichte kanten), regelwerk met schoren, Zweeds rabat en de rabatdeur(en).
import { norm } from '../../kern/geo.js';
import { assen } from '../../bouwstenen/basis.js';
import { korbeel } from '../../bouwstenen/schoor.js';
import { raamwerkdeur } from '../../bouwstenen/deur.js';
import { P, REGEL, RABAT, RAB_W, RAB_DIK, RAB_WIG } from './maten.js';

/** Welke wanden er zijn (berging + dichte kanten), met hun assenstelsels; meldingen over open/dicht. */
export function wandIndeling(c) {
  const { p, b, L, D, schuur, wing: W, frontX, backX, wingX, wingYzijde } = c;
  const wanden = [];   // {naam, A, u0, u1, deur?}
  const lijnPanelen = (xs) => { const s = [...xs].sort((a2, c2) => a2 - c2); return s.slice(0, -1).map((x, k) => [x + P, s[k + 1]]); };
  const Avoor = assen(b, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0] });
  const Aachter = assen(b, { o: [0, D, 0], u: [1, 0, 0], v: [0, -1, 0] });
  const Alinks = assen(b, { o: [0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
  const Arechts = assen(b, { o: [L, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] });
  if (schuur) {
    const inS = ([u0, u1]) => u0 >= schuur.x0 - 1 && u1 <= schuur.x1 + 1;
    const voor = lijnPanelen(frontX).filter(inS);
    const breedste = voor.reduce((a2, c2) => (c2[1] - c2[0] > a2[1] - a2[0] ? c2 : a2), voor[0]);
    voor.forEach((pn, k) => wanden.push({ naam: `Voorwand berging${voor.length > 1 ? ` ${k + 1}` : ''}`, A: Avoor, u0: pn[0], u1: pn[1], deur: pn === breedste }));
    lijnPanelen(backX).filter(inS).forEach((pn, k, arr) => wanden.push({ naam: `Achterwand berging${arr.length > 1 ? ` ${k + 1}` : ''}`, A: Aachter, u0: pn[0], u1: pn[1] }));
    wanden.push({ naam: 'Zijwand berging', A: schuur.kant === 'links' ? Alinks : Arechts, u0: P, u1: D - P });
    const Atus = schuur.kant === 'links' ? assen(b, { o: [schuur.xp + P, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }) : assen(b, { o: [schuur.xp, 0, 0], u: [0, 1, 0], v: [1, 0, 0] });
    wanden.push({ naam: 'Tussenwand', A: Atus, u0: P, u1: D - P });
  }
  // open of dicht per kant (buiten de berging); panelen tussen twee staanders
  const buitenS = ([u0, u1]) => !schuur || u1 <= schuur.x0 + 1 || u0 >= schuur.x1 - 1;
  const nietVleugel = ([u0, u1]) => !W || u1 <= W.xa + 1 || u0 >= W.xb - 1;   // voorlijn binnen de vleugel = binnenkant L
  const zetWand = (naam, A, panelen) => panelen.forEach((pn, k, arr) => wanden.push({ naam: `${naam}${arr.length > 1 ? ` ${k + 1}` : ''}`, A, u0: pn[0], u1: pn[1] }));
  if (p.wandVoor === 'dicht') zetWand('Voorwand', Avoor, lijnPanelen(frontX).filter(buitenS).filter(nietVleugel));
  if (p.wandAchter === 'dicht') zetWand('Achterwand', Aachter, lijnPanelen(backX).filter(buitenS));
  if (p.wandLinks === 'dicht' && schuur?.kant !== 'links') zetWand('Zijwand links', Alinks, [[P, D - P]]);
  if (p.wandRechts === 'dicht' && schuur?.kant !== 'rechts') zetWand('Zijwand rechts', Arechts, [[P, D - P]]);
  const Avv = W ? assen(b, { o: [0, -W.L2, 0], u: [1, 0, 0], v: [0, 1, 0] }) : null;
  const Avl = W ? assen(b, { o: [W.xa, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }) : null;
  const Avr = W ? assen(b, { o: [W.xb, 0, 0], u: [0, 1, 0], v: [-1, 0, 0] }) : null;
  if (W) {
    if (p.wandVleugelVoor === 'dicht') zetWand('Voorwand L-deel', Avv, lijnPanelen(wingX));
    if (p.wandVleugelLinks === 'dicht') zetWand('Zijwand L-deel links', Avl, lijnPanelen(wingYzijde(W.xa)));
    if (p.wandVleugelRechts === 'dicht') zetWand('Zijwand L-deel rechts', Avr, lijnPanelen(wingYzijde(W.xb - P)));
  }
  {
    const kanten = W ? [p.wandAchter, p.wandLinks, p.wandRechts, p.wandVleugelVoor, p.wandVleugelLinks, p.wandVleugelRechts, ...(W.xa > 1 && W.xb < L - 1 ? [p.wandVoor] : [])] : [p.wandVoor, p.wandAchter, p.wandLinks, p.wandRechts];
    if (kanten.every((k) => k === 'dicht')) b.melding('let op', 'Alle wanden van het open deel zijn dicht: er is geen opening om in te rijden of te lopen (alleen de bergingsdeur). Zet minstens één kant open.');
  }
  if (!W && [p.wandVleugelVoor, p.wandVleugelLinks, p.wandVleugelRechts].includes('dicht')) b.melding('info', 'Wanden van de vleugel gelden alleen bij een L-vorm.');
  Object.assign(c, { dubbel: p.bekleding === 'dubbel', wanden, Avoor, Aachter, Alinks, Arechts, Avv, Avl, Avr });
}

/** Rijen rabat van onder naar boven (werkende breedte 175); de bovenste plank mag tot 195 zichtbaar zijn, een te
 * smalle reststrook wordt over de bovenste twee rijen verdeeld. */
function rabatRijen(hP) {
  const z = [];
  let a = 0;
  while (hP - a > RAB_W + 0.5) { z.push([a, a + RAB_W]); a += RAB_W; }
  const rest = hP - a;
  if (rest < 60 && z.length && RAB_W + rest <= 195) z[z.length - 1][1] = hP;
  else if (rest < 60 && z.length) { const m = (z[z.length - 1][0] + hP) / 2; z[z.length - 1][1] = m; z.push([m, hP]); }
  else z.push([a, hP]);
  return z;
}
/** Dikte van het rabat (vanaf de stijl) op hoogte z. */
const rabatT = (rijZ, z) => { const r = rijZ.find(([a, c]) => z >= a - 0.1 && z <= c + 0.1) ?? rijZ[0]; return 37 - RAB_DIK + (RAB_WIG * (z - r[0])) / Math.max(RAB_W, r[1] - r[0]); };

/** Wigvormig Zweeds rabat: dik (25) aan de onderkant, dun aan de bovenkant. */
function rabatPlank(b, A, naam, u0, u1, z0, z1, binnen) {
  const h = z1 - z0, tB = binnen ? 112 : 37, kant = binnen ? 1 : -1;
  const wig = (RAB_WIG * h) / Math.max(RAB_W, h);
  const sch = A.d(0, -kant * wig, 0);
  const d = b.deel({
    naam, doorsnede: RABAT, poly: [A.p(u0, tB, z0), A.p(u1, tB, z0), A.p(u1, tB, z1), A.p(u0, tB, z1)], n: A.d(0, kant, 0), as: norm(A.d(u1 > u0 ? 1 : -1, 0, 0)), lengte: Math.abs(u1 - u0),
    rip: h < RAB_W - 1 ? Math.ceil(h + 20) : undefined, ripSneden: h < RAB_W - 1 ? 1 : 0, verschuif: [[0, 0, 0], [0, 0, 0], sch, sch], werkt: true,
    opmerking: 'Zweeds rabat 25/11 × 195, werkende breedte 175; sponning over de plank eronder',
  });
  return d;
}
/** Zweeds rabat: één schroef per stijl in de dikke onderkant, ± 25 mm boven de zichtbare onderrand (boven de
 * sponning, dus alleen door deze plank) – de plank moet kunnen werken; twee schroeven naast elkaar scheuren hem. */
function rabatSchroeven(b, A, u0, u1, z0, binnen, stijlen) {
  const dz = 25, zc = z0 + dz, dik = RAB_DIK - (RAB_WIG * dz) / RAB_W, tS = binnen ? 112 + dik : 37 - dik;
  for (const s of stijlen) {
    const lo = Math.max(u0, s), hi = Math.min(u1, s + 45);
    if (hi - lo < 30) continue;
    b.schroef({ pos: A.p((lo + hi) / 2, tS, zc), dir: A.d(0, binnen ? -1 : 1, 0), door: dik, ontvang: 75, inslag: 30, type: 'trallskruv', label: 'rabat–stijl (1 per stijl, dikke kant)' });
  }
}
function hoekSchoor(b, A, naam, uc, zc, du, dz, r) {
  const h45 = 75 * Math.SQRT2;
  korbeel(b, { naam, maat: REGEL, hoek: A.p(uc, 37, zc), paal: A.d(0, 0, dz), balk: A.d(du, 0, 0), r, n: A.d(0, 1, 0), opmerking: 'beide uiteinden 45°: vlak tegen stijl en regel' });
  b.schroef({ paar: true, pos: A.p(uc - du * 45, 59.5, zc + dz * (r - h45 + 30)), dir: A.d(du, 0, 0), door: 45, ontvang: 75, inslag: 40, type: 'konstruktionsskruv5', label: 'stijl–schoor' });
  b.schroef({ paar: true, pos: A.p(uc + du * (r - h45 + 30), 59.5, zc - dz * 45), dir: A.d(0, 0, dz), door: 45, ontvang: 75, inslag: 40, type: 'konstruktionsskruv5', label: 'regel–schoor' });
}

/** Deuropening in de breedste voorwand van de berging: aantal bladen en breedte begrensd. */
function deurOpening(c, w) {
  const { p, b, hP } = c;
  const { u0, u1 } = w;
  const Wc = u1 - u0;
  let nBlad = p.deur === 'dubbel' ? 2 : 1, db = p.deurBreedte;
  const vrij = Wc - 2 * 45 - 2 * 100;
  if (nBlad === 2 && 2 * 600 + 9 > vrij) { nBlad = 1; b.aangepast(`Dubbele deur past niet in de voorwand (${Math.round(Wc)} mm tussen de staanders): enkele deur.`); }
  if (nBlad * db + (nBlad + 1) * 3 > vrij) { const nieuw = Math.floor((vrij - (nBlad + 1) * 3) / nBlad / 10) * 10; b.aangepast(`Deurblad ${db} mm past niet: ${nieuw} mm breed gemaakt.`); db = nieuw; }
  if (db < 600) { b.aangepast('Geen deur: de voorwand van de berging is te smal.'); return null; }
  const Wo = nBlad * db + (nBlad === 2 ? 5 : 4), mid = (u0 + u1) / 2;
  const nRijen = Math.min(12, Math.floor((hP - 90) / RAB_W));
  const opening = { dl: Math.round(mid - Wo / 2), dr: Math.round(mid + Wo / 2), zO: nRijen * RAB_W, nBlad, db };
  if (opening.zO < 1900) b.melding('let op', `Deuropening is maar ${opening.zO} mm hoog: kies een grotere vrije hoogte.`);
  return opening;
}

/** Regelwerk van één wand (samenstelling): onder-/bovenregel, stijlen, latei met kreupele stijlen, hoekschoren.
 * Geeft de stijlposities terug (afgerond, gesorteerd) voor de rabatschroeven. */
function regelwerk(c, w, opening) {
  const { b, hP } = c;
  const { A, u0, u1 } = w;
  b.begin(w.naam, `regelwerk ${REGEL.replace('x', ' × ')} tussen de staanders, schoren in de hoeken${opening ? ', deuropening met latei' : ''}`);
  c.wandNamen.push(w.naam);
  // stijlen
  const vastS = opening ? [u0, opening.dl - 45, opening.dr, u1 - 45] : [u0, u1 - 45];
  const stijlen = [];
  for (let k = 0; k + 1 < vastS.length; k++) {
    const a = vastS[k], c2 = vastS[k + 1];
    stijlen.push(a);
    if (opening && a === opening.dl - 45) continue;      // geen stijlen in de deuropening
    const n = Math.ceil((c2 - a) / 600 - 1e-9);
    for (let j = 1; j < n; j++) stijlen.push(a + (j * (c2 - a)) / n);
  }
  stijlen.push(u1 - 45);
  // onderregel (onderbroken bij de deur) en bovenregel
  const onder = opening ? [[u0, opening.dl - 45], [opening.dr + 45, u1]] : [[u0, u1]];
  for (const [a, c2] of onder) if (c2 - a > 50) A.blok('Onderregel', REGEL, [a, 37, 0], [c2, 112, 45], { opmerking: 'op een betonband / opsluitband, niet op de grond' });
  A.blok('Bovenregel', REGEL, [u0, 37, hP - 45], [u1, 112, hP]);
  for (const s of stijlen) {
    const deurStijl = opening && (Math.abs(s - (opening.dl - 45)) < 0.5 || Math.abs(s - opening.dr) < 0.5);
    const z0 = deurStijl ? 0 : 45;
    A.blok(deurStijl ? 'Deurstijl (karm)' : 'Stijl', REGEL, [s, 37, z0], [s + 45, 112, hP - 45]);
    if (!deurStijl) b.schroef({ paar: true, pos: A.p(s + 22.5, 74.5, 0), dir: A.d(0, 0, 1), door: 45, ontvang: 2000, inslag: 60, type: 'konstruktionsskruv6', label: 'onderregel–stijl' });
    b.schroef({ paar: true, pos: A.p(s + 22.5, 74.5, hP), dir: A.d(0, 0, -1), door: 45, ontvang: 2000, inslag: 60, type: 'konstruktionsskruv6', label: 'bovenregel–stijl' });
    // stijlen tegen een staander: in de staander schroeven
    for (const [rand, d] of [[u0, -1], [u1 - 45, 1]]) if (Math.abs(s - rand) < 0.5) for (const z of [300, hP / 2, hP - 300]) for (const dz of [0, 40]) b.schroef({ pos: A.p(d < 0 ? s + 45 : s, 52, z + dz), dir: A.d(d, 0, 0), door: 45, ontvang: P, inslag: 70, type: 'konstruktionsskruv6', label: 'stijl–staander' });
    if (deurStijl) for (const [a, c2] of onder) { const e = Math.abs(c2 - s) < 0.5 ? c2 : Math.abs(a - (s + 45)) < 0.5 ? a : null; if (e !== null) b.schroef({ paar: true, pos: A.p(e === c2 ? s + 45 : s, 74.5, 22.5), dir: A.d(e === c2 ? -1 : 1, 0, 0), door: 45, ontvang: 300, inslag: 60, type: 'konstruktionsskruv6', label: 'deurstijl–onderregel' }); }
  }
  if (opening) {
    const { dl, dr, zO } = opening;
    A.blok('Latei', REGEL, [dl, 37, zO], [dr, 112, zO + 45]);
    for (const [s, d] of [[dl - 45, 1], [dr + 45, -1]]) b.schroef({ paar: true, pos: A.p(s, 74.5, zO + 22.5), dir: A.d(d, 0, 0), door: 45, ontvang: dr - dl, inslag: 60, type: 'konstruktionsskruv6', label: 'deurstijl–latei' });
    const hk = hP - 45 - (zO + 45), nk = hk >= 100 ? Math.ceil((dr - dl) / 600) - 1 : 0;
    for (let j = 1; j <= nk; j++) {
      const s = dl + (j * (dr - dl)) / (nk + 1) - 22.5;
      A.blok('Kreupele stijl', REGEL, [s, 37, zO + 45], [s + 45, 112, hP - 45]);
      b.schroef({ paar: true, pos: A.p(s + 22.5, 74.5, zO), dir: A.d(0, 0, 1), door: 45, ontvang: hk, inslag: 60, type: 'konstruktionsskruv6', label: 'latei–kreupele stijl' });
      b.schroef({ paar: true, pos: A.p(s + 22.5, 74.5, hP), dir: A.d(0, 0, -1), door: 45, ontvang: hk, inslag: 60, type: 'konstruktionsskruv6', label: 'bovenregel–kreupele stijl' });
      stijlen.push(s);
    }
  }
  // schoren in het eerste en laatste vak (onder en boven)
  const ss = [...new Set(stijlen.map((s) => Math.round(s * 10) / 10))].sort((a2, c2) => a2 - c2);
  const vak1 = ss[1] - (ss[0] + 45), vakN = ss[ss.length - 1] - (ss[ss.length - 2] + 45);
  const zelfde = ss.length === 2;
  const r1 = Math.min(450, (zelfde ? vak1 / 2 : vak1) - 10), rN = Math.min(450, (zelfde ? vakN / 2 : vakN) - 10);
  const deurVak = (a) => opening && Math.abs(a - (opening.dl - 45)) < 0.5;
  if (r1 >= 250 && !deurVak(ss[0])) for (const [zc, dz] of [[45, 1], [hP - 45, -1]]) hoekSchoor(b, A, 'Wandschoor', ss[0] + 45, zc, 1, dz, r1);
  if (rN >= 250 && !(opening && Math.abs(ss[ss.length - 2] - (opening.dl - 45)) < 0.5)) for (const [zc, dz] of [[45, 1], [hP - 45, -1]]) hoekSchoor(b, A, 'Wandschoor', ss[ss.length - 1], zc, -1, dz, rN);
  b.eind();
  return ss;
}

/** Rabatdeur(en) in de opening: raamwerkdeur met rabat in lijn met de wand, paumelles, greep, sluiting. */
function deurBladen(c, A, opening, rijZ) {
  const { b } = c;
  const { dl, zO, nBlad, db } = opening;
  const z0 = 15, z1 = zO - 3;
  for (let k = 0; k < nBlad; k++) {
    // kier: 1 mm aan de scharnierkant (T-scharnier buiten), 3 mm aan de slotkant en tussen de bladen
    const ua = k === 0 ? dl + 1 : dl + 1 + db + 3, ub = ua + db;
    const scharnierLinks = k === 0, slot = !(nBlad === 2 && k === 0);
    b.begin(`Deur ${db} × ${Math.round(z1 - z0)}`, 'rabatdeur: raamwerk 45 × 75 met Z-schoren, Zweeds rabat buiten in lijn met de wand');
    const { regels } = raamwerkdeur(A, { u0: ua, u1: ub, z0, z1, v: 37, maat: REGEL, scharnierLinks });
    for (const [r0, r1] of rijZ) {
      const ra = Math.max(r0, z0), rb = Math.min(r1, z1);
      if (rb - ra < 20) continue;
      rabatPlank(b, A, 'Deurrabat', ua, ub, ra, rb, false);
      rabatSchroeven(b, A, ua, ub, ra, false, [ua, ua + 15, ub - 75, ub - 60].filter((_, j2) => j2 % 2 === 0));
    }
    // scharnieren op elke deurregel, greep en sluiting aan de slotkant
    const xe = scharnierLinks ? ua : ub, sg = scharnierLinks ? 1 : -1;
    // paumelles (lift-off scharnieren) op de kant: blad op de kopse kant van deurstijl + rabat, tegenblad op de
    // deurstijl van de wand – beide vlak hout; draaias op de buitenkant, zodat de deur naar buiten vrij opendraait
    for (const [a, c2] of regels) b.beslag({ id: 'dorrgangjarn', pos: A.p(xe, 37, (a + c2) / 2), n: A.d(-sg, 0, 0), as: A.d(0, 0, 1), draaias: [0, 0, 1], pen: A.p(xe, 12, (a + c2) / 2), maat: [100, 50, 3], label: 'paumelle (deurscharnier)', toelichting: 'op de kant van de deur, ter hoogte van de deurregels; tegenblad op de deurstijl van de wand' });
    b.beslag({ id: 'dorrgrepp', pos: A.p(scharnierLinks ? ub - 70 : ua + 70, rabatT(rijZ, 1000), 1000), n: A.d(0, -1, 0), as: A.d(0, 0, 1), maat: [150, 25, 4], label: 'deurgreep' });
    if (slot) b.beslag({ id: 'overfallshake', pos: A.p(scharnierLinks ? ub : ua, rabatT(rijZ, 1150), 1150), n: A.d(0, -1, 0), as: A.d(1, 0, 0), maat: [180, 40, 4], label: 'overvalsluiting', toelichting: 'met hangslot' });
    else for (const z of [z0 + 120, z1 - 120]) b.beslag({ id: 'skjutregel', pos: A.p(ub - 40, 82, z), n: A.d(0, 1, 0), as: A.d(0, 0, 1), maat: [100, 30, 3], label: 'schuifgrendel', toelichting: 'vaste deur boven en onder vastzetten' });
    b.eind();
  }
  return `${nBlad} × ${db} × ${Math.round(z1 - z0)} mm (opening ${opening.dr - opening.dl} × ${zO} mm)`;
}

/** Elke wand: regelwerk, rabat buiten (en binnen bij dubbel), en in de bergingsvoorwand de deur(en). */
export function bouwWanden(c) {
  const { hP, dubbel, wanden } = c;
  const rijZ = rabatRijen(hP);
  c.deurInfo = null;
  c.wandNamen = [];
  for (const w of wanden) {
    const { A, u0, u1 } = w;
    const opening = w.deur ? deurOpening(c, w) : null;
    const ss = regelwerk(c, w, opening);
    // rabat buiten (en binnen bij dubbel)
    for (const binnen of dubbel ? [false, true] : [false]) {
      for (const [z0, z1] of rijZ) {
        const delen = opening && z0 < opening.zO - 1 ? [[u0, opening.dl], [opening.dr, u1]] : [[u0, u1]];
        for (const [a, c2] of delen) {
          rabatPlank(c.b, A, binnen ? 'Rabat binnen' : 'Rabat', a, c2, z0, z1, binnen);
          rabatSchroeven(c.b, A, a, c2, z0, binnen, ss.filter((s) => !(opening && s > opening.dl - 1 && s < opening.dr - 1 && z0 < opening.zO)));
        }
      }
    }
    if (opening) c.deurInfo = deurBladen(c, A, opening, rijZ);
    w.opening = opening;
  }
}
