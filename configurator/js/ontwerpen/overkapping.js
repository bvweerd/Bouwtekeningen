// Overkapping (carport / terrasoverkapping) van douglas, naar de plattegrond Plattegrond.step:
// staanders 150 × 150 op betonpoeren met paalvoet, ringbalk 70 × 200 óp de staanders, balklaag 50 × …
// óp de ringbalk, korbelen 50 × 150 tegen scheefstand, plat dak met afschot (afschotlatten),
// dakbeschot 18 × 150 (messing en groef), PIR 30, EPDM, aluminium daktrim, boeideel 25 × 250 met
// sierlijst 25 × 82 en vogelschroten. Configureerbaar: met of zonder berging (links/rechts) met
// rabatdeur(en), elke wand (ook van de vleugel) open of dicht, enkel of dubbel beklede wanden (Zweeds rabat
// 25/11 × 195), en een L-vorm (vleugel naar voren).
// Assen: x = lengte (0 … L), y = diepte (voorkant 0, achterkant D; L-vleugel bij y < 0), z = hoogte.
import { norm } from '../kern/geo.js';
import { assen, schoor } from '../bouwstenen/basis.js';
import { verdeelPlanken } from '../bouwstenen/verdeel.js';

const GROEPEN = ['douglas'];
const P = 150;                         // staander 150 × 150
const RB = '70x200', RBT = 70, RBH = 200;
const REGEL = '45x75';
const RABAT = '25x195', RAB_W = 175, RAB_DIK = 25, RAB_WIG = 14;   // 25/11: 14 mm wig over de werkende breedte
const BESCHOT = '18x150';
const KORBEEL = '50x150';
const SIER = '25x82';
const BALKEN = ['50x150', '50x175', '50x200', '50x225'];
const MAXL = 5390;   // langste koopbare lengte 5400 min afkortverlies
const E = 9000, FMD = 12;
const SNEEUW = [
  { waarde: '0.7', label: 'Nederland / België (0,7 kN/m²)' },
  { waarde: '1.5', label: 'Zweden zuid/kust (1,5 kN/m²)' },
  { waarde: '2.0', label: 'Zweden midden (2,0 kN/m²)' },
  { waarde: '2.5', label: 'Zweden binnenland (2,5 kN/m²)' },
  { waarde: '3.5', label: 'Noord-Zweden (3,5 kN/m²)' },
];
const kskr = (L) => (L <= 120 ? 'konstruktionsskruv5' : L <= 200 ? 'konstruktionsskruv6' : 'konstruktionsskruv8');

/** Puntlast-equivalent van een gelijkmatige last zoals b.buiging hem rekent: past de doorsnede? */
function past(t, w, L, q) {
  const Pq = 0.625 * q * L, M = (Pq * L) / 4, sig = (1.5 * M) / ((w * t * t) / 6);
  const d = (Pq * L ** 3) / (48 * E * ((w * t ** 3) / 12));
  return sig <= FMD && d <= Math.max(2, L / 200);
}
/** Grootste veld voor een balk (t hoog, w breed) bij lijnlast q (N/mm). */
function maxVeld(t, w, q) {
  let L = 600;
  while (L < 8000 && past(t, w, L + 50, q)) L += 50;
  return L;
}

export const overkapping = {
  id: 'overkapping', naam: 'Overkapping douglas (carport / berging)', sv: 'Carport / skärmtak av douglas med förråd', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Overkapping van douglas op staanders 150 × 150 met ringbalk, balklaag, korbelen en een plat EPDM-dak met afschot, boeideel en sierlijst. Met of zonder berging (Zweeds rabat, rabatdeur), elke wand open of dicht, enkel of dubbel bekleed, en optioneel in L-vorm.',
  parameters: [
    { id: 'lengte', label: 'Lengte (buitenkant staanders)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2500, max: 8000, stap: 50, standaard: 5000 },
    { id: 'diepte', label: 'Diepte (buitenkant staanders)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2000, max: 4950, stap: 50, standaard: 3500 },
    { id: 'hoogte', label: 'Vrije hoogte (onderkant ringbalk)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2100, max: 2700, stap: 10, standaard: 2300, hint: 'auto ± 2100–2300, bus/camper hoger' },
    { id: 'overstek', label: 'Dakoverstek rondom', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 200, stap: 5, standaard: 130 },
    { id: 'lvorm', label: 'L-vorm', groep: 'Vorm', type: 'keuze', standaard: 'geen', opties: [{ waarde: 'geen', label: 'nee (rechthoek)' }, { waarde: 'links', label: 'vleugel links naar voren' }, { waarde: 'rechts', label: 'vleugel rechts naar voren' }] },
    { id: 'lBreedte', label: 'Breedte vleugel', groep: 'Vorm', type: 'getal', eenheid: 'mm', min: 2000, max: 5000, stap: 50, standaard: 3000, hint: 'buitenkant staanders, langs de lengte gemeten' },
    { id: 'lLengte', label: 'Vleugel steekt naar voren', groep: 'Vorm', type: 'getal', eenheid: 'mm', min: 1500, max: 5000, stap: 50, standaard: 3000 },
    { id: 'schuur', label: 'Berging (schuur)', groep: 'Berging en wanden', type: 'keuze', standaard: 'links', opties: [{ waarde: 'geen', label: 'geen berging' }, { waarde: 'links', label: 'links' }, { waarde: 'rechts', label: 'rechts' }] },
    { id: 'schuurBreedte', label: 'Breedte berging', groep: 'Berging en wanden', type: 'getal', eenheid: 'mm', min: 1200, max: 4000, stap: 50, standaard: 1500, hint: 'buitenkant staanders' },
    { id: 'deur', label: 'Deur berging', groep: 'Berging en wanden', type: 'keuze', standaard: 'enkel', opties: [{ waarde: 'enkel', label: 'enkele deur' }, { waarde: 'dubbel', label: 'dubbele deur' }] },
    { id: 'deurBreedte', label: 'Breedte per deurblad', groep: 'Berging en wanden', type: 'getal', eenheid: 'mm', min: 600, max: 1000, stap: 10, standaard: 850 },
    ...[['wandVoor', 'Voorkant', 'open', ''], ['wandAchter', 'Achterkant', 'dicht', ''], ['wandLinks', 'Linkerkant', 'open', ''], ['wandRechts', 'Rechterkant', 'open', ''],
      ['wandVleugelVoor', 'Vleugel voorkant', 'open', 'alleen bij L-vorm'], ['wandVleugelLinks', 'Vleugel linkerkant', 'open', 'alleen bij L-vorm'], ['wandVleugelRechts', 'Vleugel rechterkant', 'open', 'alleen bij L-vorm']]
      .map(([id, label, standaard, hint], k) => ({ id, label: `Wand ${label.toLowerCase()}`, groep: 'Wanden', type: 'keuze', standaard, opties: [{ waarde: 'open', label: 'open' }, { waarde: 'dicht', label: 'dicht (rabat)' }], hint: hint || (k < 4 ? 'het deel naast de berging; de berging zelf is altijd dicht' : undefined) })),
    { id: 'bekleding', label: 'Wanden', groep: 'Berging en wanden', type: 'keuze', standaard: 'enkel', opties: [{ waarde: 'enkel', label: 'enkel: rabat buiten, regelwerk zichtbaar' }, { waarde: 'dubbel', label: 'dubbel: rabat buiten én binnen' }] },
    { id: 'balkAfstand', label: 'Balklaag h.o.h. (max.)', groep: 'Dak', type: 'getal', eenheid: 'mm', min: 300, max: 600, stap: 10, standaard: 500 },
    { id: 'afschot', label: 'Afschot dak', groep: 'Dak', type: 'getal', eenheid: 'mm/m', min: 0, max: 25, stap: 1, standaard: 16, hint: 'EPDM: minstens 16 mm/m (1,6 %); 0 = vlak zoals in de STEP' },
    { id: 'isolatie', label: 'PIR 30 op het dakbeschot', groep: 'Dak', type: 'vink', standaard: true, hint: 'tegen condens die op de auto drupt' },
    { id: 'sneeuw', label: 'Sneeuwlast', groep: 'Dak', type: 'keuze', standaard: '0.7', opties: SNEEUW },
    { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2 (geen zwarte vlekken in douglas)' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'geen' },
  ],
  groepen: () => GROEPEN,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, hP = p.hoogte, ov = p.overstek;
    const zR = hP + RBH;                                   // bovenkant ringbalk = onderkant balklaag
    const gk = 0.35e-3, sk = +p.sneeuw * 1e-3, qA = gk + sk; // N/mm²
    const i = p.afschot / 1000, hMin = i > 0 ? 10 : 0;

    // ================= vorm: berging en L-vleugel =================
    let schuur = null;
    if (p.schuur !== 'geen') {
      let Bs = p.schuurBreedte;
      if (L - Bs < 1800) { Bs = L - 1800; b.aangepast(`Berging ${p.schuurBreedte} mm laat te weinig open overkapping over: berging ${Bs} mm breed gemaakt (open deel ≥ 1800 mm).`); }
      if (Bs < 1200) b.aangepast('Geen berging: de overkapping is te kort voor een berging van minstens 1200 mm plus een open deel.');
      else schuur = { kant: p.schuur, Bs, x0: p.schuur === 'links' ? 0 : L - Bs, x1: p.schuur === 'links' ? Bs : L, xp: p.schuur === 'links' ? Bs - P : L - Bs };
    }
    let wing = null;
    if (p.lvorm !== 'geen') {
      let B2 = Math.min(p.lBreedte, L);
      if (B2 < p.lBreedte) b.aangepast(`Vleugel ${p.lBreedte} mm is breder dan de overkapping: ${B2} mm gebruikt.`);
      const L2 = p.lLengte;
      // aansluitpaal van de vleugel op de voorlijn; ligt hij vlak naast een andere paal, schuif de vleugel erop
      const xa0 = p.lvorm === 'rechts' ? L - B2 : 0;
      const xj0 = p.lvorm === 'rechts' ? xa0 : B2 - P;
      const vast = [0, L - P, ...(schuur ? [schuur.xp] : [])];
      const dicht = vast.find((x) => Math.abs(x - xj0) > 0.5 && Math.abs(x - xj0) < 300);
      if (dicht !== undefined) {
        B2 = p.lvorm === 'rechts' ? L - dicht : dicht + P;
        b.aangepast(`Vleugel ${Math.round(Math.min(p.lBreedte, L))} mm zou een paal vlak naast een andere paal geven: vleugel ${B2} mm breed gemaakt (aansluiting op dezelfde paal).`);
      }
      const xa = p.lvorm === 'rechts' ? L - B2 : 0, xb = xa + B2;
      wing = { xa, xb, L2, xj: p.lvorm === 'rechts' ? xa : xb - P, kant: p.lvorm };
    }
    const inWingX = (x0, x1) => wing && x0 >= wing.xa - ov - 1 && x1 <= wing.xb + ov + 1;

    // ================= sterkte: balklaag en velden =================
    const spanMain = D - RBT, spanWing = wing ? wing.L2 : 0;
    let hoh = p.balkAfstand, balk = null;
    for (; hoh >= 300 && !balk; hoh -= 25) balk = BALKEN.find((m) => { const [w, t] = m.split('x').map(Number); return past(t, w, Math.max(spanMain, spanWing), qA * hoh); });
    hoh += 25;
    if (!balk) { balk = BALKEN[BALKEN.length - 1]; hoh = 300; b.melding('fout', 'Sterkte: de balklaag haalt de overspanning niet, ook niet met 50 × 225 om de 300 mm. Maak de overkapping minder diep of zet een middenbalk.'); }
    else if (hoh < p.balkAfstand) b.aangepast(`Balklaag om de ${hoh} mm (i.p.v. ${p.balkAfstand}) – met ${balk.replace('x', ' × ')} haalt de balklaag anders de overspanning niet bij deze sneeuwlast.`);
    const [bw, hR] = balk.split('x').map(Number);
    const zt = zR + hR;                                    // bovenkant balklaag
    // ringbalk: lijnlast = halve overspanning + overstek
    const tribMain = spanMain / 2 + ov, tribFront = tribMain + (wing ? spanWing / 2 : 0), tribWing = spanWing / 2 + ov;
    const veldMax = (trib) => maxVeld(RBH, RBT, qA * trib);
    const vFront = veldMax(tribFront), vBack = veldMax(tribMain), vWing = veldMax(tribWing);
    // palen: vaste posities + tussenpalen zodat het veld (hart op hart) de ringbalk niet overbelast
    const vulPalen = (vast, vmax, x0, x1) => {
      const s = [...new Set(vast.map((x) => Math.round(x)))].filter((x) => x >= x0 - 0.5 && x <= x1 + 0.5).sort((a, c) => a - c);
      const uit = [s[0]];
      for (let k = 1; k < s.length; k++) {
        const a = s[k - 1], c = s[k], n = Math.ceil((c - a) / vmax - 1e-9);
        for (let j = 1; j < n; j++) uit.push(Math.round(a + (j * (c - a)) / n));
        uit.push(c);
      }
      return uit;
    };
    const frontX = vulPalen([0, L - P, ...(schuur ? [schuur.xp] : []), ...(wing ? [wing.xj, wing.xa, wing.xb - P] : [])], vFront, 0, L - P);
    const backX = vulPalen([0, L - P, ...(schuur ? [schuur.xp] : [])], vBack, 0, L - P);
    const wingX = wing ? vulPalen([wing.xa, wing.xb - P], vWing, wing.xa, wing.xb - P) : [];
    // aansluitpaal in de binnenhoek van de L: 80 mm naar voren, zodat ringbalk voor (y 0…70) én zijbalk van de vleugel
    // (y −80…0) er allebei op rusten. Valt de aansluiting op een hoekpaal (vleugel over de volle breedte), dan niet.
    const jSchuif = wing && wing.xj > 1 && wing.xj < L - P - 1 && !(schuur && Math.abs(wing.xj - schuur.xp) < 1) ? -80 : 0;
    const wingY = wing ? vulPalen([-wing.L2, 0], 3600, -wing.L2, 0) : [];   // zijlijnen vleugel (alleen koppeling + korbelen)
    const wingYzijde = (xLijn) => wingY.map((y) => (Math.abs(y) < 1 && Math.abs(xLijn - wing.xj) < 1 ? jSchuif : y));
    const palen = new Map();
    const paal = (x0, y0) => palen.set(`${Math.round(x0)}|${Math.round(y0)}`, [x0, y0]);
    for (const x of frontX) paal(x, wing && Math.abs(x - wing.xj) < 1 ? jSchuif : 0);
    for (const x of backX) paal(x, D - P);
    if (wing) {
      for (const x of wingX) paal(x, -wing.L2);
      for (const y of wingY) if (y > -wing.L2 + 1 && y < -1) { paal(wing.xa, y); paal(wing.xb - P, y); }
    }

    // ================= fundering + staanders =================
    for (const [x0, y0] of palen.values()) {
      b.blok({ naam: 'Staander', doorsnede: '150x150', min: [x0, y0, 0], max: [x0 + P, y0 + P, hP], afschuin: { richting: [0, 0, -1], maat: 5 }, opmerking: 'voet vrij van de grond op een paalvoet; kopse kant onder verzegelen' });
      b.beslag({ id: 'stolpsko', pos: [x0 + 75, y0 + 75, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [150, 150, 5], label: 'paalvoet', toelichting: 'staander op de betonpoer' });
    }
    b.artikel('betongplint', palen.size, `${palen.size} poeren ø200, 600 diep (onder de vorstgrens), paalvoet met ankerstaaf ingieten`);

    // ================= ringbalken =================
    const naarCentrum = (lijst) => lijst.map((x) => x + P / 2);
    const segmenten = (s0, s1, centra) => {
      const uit = []; let s = s0;
      while (s1 - s > MAXL) {
        const c = centra.filter((c2) => c2 > s + 500 && c2 - s <= MAXL).pop();
        if (c === undefined) break;
        uit.push([s, c]); s = c;
      }
      uit.push([s, s1]);
      return uit;
    };
    // ringbalk langs x: band y0..y0+70; palen (linkerkant) xs; op elke paal vastschroeven
    const ringX = (naam, y0, x0, x1, xs) => {
      const cs = naarCentrum(xs);
      const seg = segmenten(x0, x1, cs);
      for (const [a, c] of seg) {
        b.blok({ naam, doorsnede: RB, min: [a, y0, hP], max: [c, y0 + RBT, zR], afschuin: seg.length === 1 ? { richting: [0, 0, -1], maat: 40 } : undefined, opmerking: seg.length > 1 ? 'stuik op het hart van een staander; uiteinden aan de dakrand onder 45° afschuinen' : undefined });
        for (const cx of cs) {
          if (cx < a - 1 || cx > c + 1) continue;
          const x = Math.abs(cx - a) < 1 ? cx + 35 : Math.abs(cx - c) < 1 ? cx - 35 : cx;
          b.schroef({ paar: true, pos: [x, y0 + RBT / 2, zR], dir: [0, 0, -1], door: RBH, ontvang: hP, inslag: 80, type: 'konstruktionsskruv8', label: 'ringbalk–staander' });
        }
      }
    };
    const ringY = (naam, x0, y0, y1, ys, schroefOp = true) => {
      b.blok({ naam, doorsnede: RB, min: [x0, y0, hP], max: [x0 + RBT, y1, zR] });
      if (schroefOp) for (const cy of ys) if (cy > y0 + 10 && cy < y1 - 10) b.schroef({ paar: true, pos: [x0 + RBT / 2, cy, zR], dir: [0, 0, -1], door: RBH, ontvang: hP, inslag: 80, type: 'konstruktionsskruv8', label: 'kopbalk–staander' });
    };
    ringX('Ringbalk voor', 0, -ov, L + ov, frontX);
    ringX('Ringbalk achter', D - RBT, -ov, L + ov, backX);
    ringY('Kopbalk links', 0, RBT, D - RBT, [110, D - 110]);
    ringY('Kopbalk rechts', L - RBT, RBT, D - RBT, [110, D - 110]);
    let xKop = null;
    if (schuur) {
      xKop = schuur.kant === 'links' ? schuur.xp + P - RBT : schuur.xp;   // gelijk met de kant van het open deel
      if (!(wing && Math.abs(wing.xj - schuur.xp) < 1 && false)) ringY('Kopbalk tussenwand', xKop, RBT, D - RBT, [110, D - 110]);
    }
    // hoekijzers aan de binnenkant van de ringbalk op de tussenpalen
    for (const [x0, y0] of palen.values()) {
      const hoek = x0 < 1 || x0 > L - P - 1;
      if (hoek) continue;
      if (y0 === 0) b.hoekijzer({ c: [x0 + 75, RBT, hP], nA: [0, 0, 1], nB: [0, 1, 0], toelichting: 'ringbalk op tussenpaal' });
      else if (Math.abs(y0 - (D - P)) < 1) b.hoekijzer({ c: [x0 + 75, D - RBT, hP], nA: [0, 0, 1], nB: [0, -1, 0], toelichting: 'ringbalk op tussenpaal' });
    }
    if (wing) {
      const { xa, xb, L2 } = wing;
      ringX('Ringbalk vleugel', -L2, xa - ov, xb + ov, wingX);
      const ysW = naarCentrum(wingY.filter((y) => y < -1)).map((y) => y);
      for (const [naam, x0] of [['Zijbalk vleugel links', xa], ['Zijbalk vleugel rechts', xb - RBT]]) {
        ringY(naam, x0, -L2 + RBT, 0, ysW.map((y) => (y < -L2 + P ? -L2 + 110 : y)));
        const opPaal = jSchuif < 0 && Math.abs((x0 === xa ? xa : xb - P) - wing.xj) < 1;
        if (opPaal) {
          // rust op de aansluitpaal: van bovenaf in de paal schroeven, en tegen de ringbalk voor
          b.schroef({ paar: true, pos: [x0 + RBT / 2, -40, zR], dir: [0, 0, -1], door: RBH, ontvang: hP, inslag: 80, type: 'konstruktionsskruv8', label: 'zijbalk vleugel–aansluitpaal' });
          b.schroef({ pos: [x0 + RBT / 2, RBT, hP + 100], dir: [0, -1, 0], door: RBT, ontvang: L2, inslag: 120, type: 'konstruktionsskruv8', label: 'ringbalk–zijbalk vleugel' });
          continue;
        }
        b.beslag({ id: 'balksko', pos: [x0 + RBT / 2, 0, hP + RBH / 2], n: [0, -1, 0], as: [0, 0, 1], maat: [RBH, RBT + 40, 2], label: 'balkdrager', toelichting: 'zijbalk vleugel tegen de ringbalk voor' });
        b.schroef({ pos: [x0 + RBT / 2, RBT, hP + 60], dir: [0, -1, 0], door: RBT, ontvang: L2, inslag: 120, type: 'konstruktionsskruv8', label: 'ringbalk–zijbalk vleugel (naast de balkdrager)' });
        b.schroef({ pos: [x0 + RBT / 2, RBT, hP + 140], dir: [0, -1, 0], door: RBT, ontvang: L2, inslag: 120, type: 'konstruktionsskruv8', label: 'ringbalk–zijbalk vleugel (naast de balkdrager)' });
      }
    }

    // ================= balklaag =================
    const vastB = [-ov, L + ov - bw, RBT / 2 - bw / 2, L - RBT / 2 - bw / 2];
    if (xKop !== null) vastB.push(xKop + RBT / 2 - bw / 2);
    if (wing) vastB.push(wing.xa + RBT / 2 - bw / 2, wing.xb - RBT / 2 - bw / 2, wing.xa - ov, wing.xb + ov - bw);
    const vs = [...new Set(vastB.map((x) => Math.round(x * 10) / 10))].sort((a, c) => a - c);
    for (let k = 1; k < vs.length; k++) if (vs[k] - vs[k - 1] < bw + 10) b.melding('let op', `Twee balken liggen dicht naast elkaar (x = ${Math.round(vs[k - 1])} en ${Math.round(vs[k])}): verschuif de vleugel of de berging iets.`);
    const balkX = [vs[0]];
    for (let k = 1; k < vs.length; k++) {
      const a = vs[k - 1], c = vs[k], n = Math.ceil((c - a) / hoh - 1e-9);
      for (let j = 1; j < n; j++) balkX.push(a + (j * (c - a)) / n);
      balkX.push(c);
    }
    // afschot: hoog bij de voorlijn (y = 0 … 35), laag aan de buitenranden
    const yK = wing ? RBT / 2 : -ov;
    const fTop = hMin + (wing ? Math.max(D + ov - yK, wing.L2 + ov + yK) : D + ov - yK) * i;
    const fMain = (y) => fTop - Math.max(0, y - yK) * i;
    const fWing = (y) => fTop - Math.max(0, yK - y) * i;
    if (fTop > 140) b.aangepast(`Afschotlatten worden ${Math.round(fTop)} mm hoog – kies minder afschot of een kleinere diepte.`);
    const stukken = [];   // {x, y0, y1, f}
    for (const x of balkX) {
      const vl = inWingX(x, x + bw);
      stukken.push({ x, y0: vl ? yK : -ov, y1: D + ov, f: fMain, naam: 'Balklaag' });
      if (vl) stukken.push({ x, y0: -wing.L2 - ov, y1: yK, f: fWing, naam: 'Balklaag vleugel' });
    }
    const steunY = [RBT / 2, D - RBT / 2, ...(wing ? [-wing.L2 + RBT / 2] : [])];
    for (const s of stukken) {
      const d = b.blok({ naam: s.naam, doorsnede: balk, min: [s.x, s.y0, zR], max: [s.x + bw, s.y1, zt], afschuin: { richting: [0, 0, -1], maat: 0.01 } });
      d.opmerking = 'uiteinden haaks; voor- en achterkant worden door het boeideel afgedekt';
      for (const yc of steunY) {
        if (yc < s.y0 - 1 || yc > s.y1 + 1) continue;
        const y = Math.abs(yc - s.y0) < 1 ? yc + 17 : Math.abs(yc - s.y1) < 1 ? yc - 17 : yc;
        b.schroef({ pos: [s.x + bw / 2, y, zt], dir: [0, 0, -1], door: hR, ontvang: RBH, inslag: 70, type: kskr(hR + 70), label: 'balk–ringbalk' });
        const kant = s.x + bw / 2 < L / 2 ? 1 : -1;
        b.hoekijzer({ c: [kant > 0 ? s.x + bw : s.x, y, zR], nA: [0, 0, 1], nB: [kant, 0, 0], toelichting: 'stormanker: balk op ringbalk' });
      }
      // balken op een kopbalk (zelfde lijn): om de ± 600 vastzetten
      const opKop = [[RBT / 2, 0], [L - RBT / 2, L - RBT], ...(xKop !== null ? [[xKop + RBT / 2, xKop]] : []), ...(wing ? [[wing.xa + RBT / 2, wing.xa], [wing.xb - RBT / 2, wing.xb - RBT]] : [])];
      for (const [cx, kx] of opKop) {
        if (Math.abs(s.x + bw / 2 - cx) > 1) continue;
        const ky0 = Math.max(s.y0, kx === wing?.xa || kx === wing?.xb - RBT ? (s.naam === 'Balklaag vleugel' ? -wing.L2 + RBT : 1e9) : RBT), ky1 = Math.min(s.y1, s.naam === 'Balklaag vleugel' ? 0 : D - RBT);
        if (ky1 - ky0 < 400) continue;
        const n = Math.ceil((ky1 - ky0) / 700);
        for (let j = 1; j < n; j++) b.schroef({ pos: [cx, ky0 + (j * (ky1 - ky0)) / n, zt], dir: [0, 0, -1], door: hR, ontvang: RBH, inslag: 70, type: kskr(hR + 70), label: 'balk–kopbalk' });
      }
      // afschotlat
      if (i > 0) {
        const ys = [s.y0, ...(yK > s.y0 + 1 && yK < s.y1 - 1 ? [yK] : []), s.y1];
        const top = ys.map((y) => [s.x, y, zt + s.f(y)]).reverse();
        const poly = [[s.x, s.y0, zt], [s.x, s.y1, zt], ...top];
        const fmax = Math.max(...ys.map(s.f)), fmin = Math.min(...ys.map(s.f));
        b.deel({ naam: 'Afschotlat', doorsnede: '50x150', poly, n: [1, 0, 0], as: [0, 1, 0], lengte: s.y1 - s.y0, rip: Math.ceil(fmax), ripSneden: 1, opmerking: `wig ${Math.round(fmax)} → ${Math.round(fmin)} mm (uit één plank 50 × 150 gaan er twee)` });
        const n = Math.max(2, Math.ceil((s.y1 - s.y0) / 800));
        for (let j = 0; j < n; j++) {
          const y = s.y0 + 150 + (j * (s.y1 - s.y0 - 300)) / (n - 1), f = s.f(y);
          b.schroef({ pos: [s.x + bw / 2, y, zt + f], dir: [0, 0, -1], door: f, ontvang: hR, inslag: 50, type: kskr(f + 50), label: 'afschotlat–balk' });
        }
      }
    }
    const zTopF = (f) => zt + f;                        // bovenkant afschotlat / balk

    // ================= dakvlakken: dakbeschot, PIR, EPDM =================
    const tPir = p.isolatie ? 30 : 0, tEpdm = 2;
    const vlakken = [];   // {x0, x1, y0, y1, f}
    vlakken.push({ x0: -ov, x1: L + ov, y0: wing ? yK : -ov, y1: D + ov, f: fMain, naam: 'hoofddak' });
    if (wing) {
      if (wing.xa - ov > -ov + 1) vlakken.push({ x0: -ov, x1: wing.xa - ov, y0: -ov, y1: yK, f: fMain, naam: 'hoek' });
      if (wing.xb + ov < L + ov - 1) vlakken.push({ x0: wing.xb + ov, x1: L + ov, y0: -ov, y1: yK, f: fMain, naam: 'hoek' });
      vlakken.push({ x0: wing.xa - ov, x1: wing.xb + ov, y0: -wing.L2 - ov, y1: yK, f: fWing, naam: 'vleugel' });
    }
    const normaal = (f, y) => { const g = (f(y + 1) - f(y - 1)) / 2; return norm([0, -g, 1]); };
    let dakM2 = 0, rij = 0;
    for (const v of vlakken) {
      const cs = balkX.filter((x) => x >= v.x0 - 1 && x + bw <= v.x1 + 1 && (v.naam !== 'vleugel' || inWingX(x, x + bw))).map((x) => x + bw / 2);
      for (const q of verdeelPlanken(v.y0, v.y1, 150, 0, 60)) {
        const ya = q.a0, yb = q.a1, n = normaal(v.f, (ya + yb) / 2);
        // lengte in stukken tot 5,4 m, naad op het hart van een balk, om en om verspringend
        const lim = rij++ % 2 ? MAXL - 1100 : MAXL;
        const delen = [];
        let s = v.x0;
        while (v.x1 - s > lim) { const c = cs.filter((c2) => c2 > s + 600 && c2 - s <= lim).pop(); if (c === undefined) break; delen.push([s, c]); s = c; }
        delen.push([s, v.x1]);
        for (const [xa, xb] of delen) {
          const Z = (y) => zTopF(v.f(y));
          b.deel({ naam: 'Dakbeschot', doorsnede: BESCHOT, poly: [[xa, ya, Z(ya)], [xb, ya, Z(ya)], [xb, yb, Z(yb)], [xa, yb, Z(yb)]], n, as: [1, 0, 0], lengte: xb - xa, rip: q.rip, ripSneden: q.rip ? 1 : 0, opmerking: 'messing en groef, messing naar de hoge kant' });
          const ym = (ya + yb) / 2;
          for (const c of cs) {
            if (c < xa - 1 || c > xb + 1) continue;
            const x = Math.abs(c - xa) < 1 ? c + 12 : Math.abs(c - xb) < 1 ? c - 12 : c;
            const dy = Math.min(35, (yb - ya) / 2 - 15);
            for (const y of [ym - dy, ym + dy]) { const ins = v.f(y) + 30; b.schroef({ pos: [x, y, Z(y) + 18 / n[2]], dir: n.map((u) => -u), door: 18, ontvang: hR + v.f(y), inslag: ins, type: 18 + ins <= 75 ? 'trallskruv' : kskr(18 + ins), label: 'dakbeschot–balk' }); }
          }
        }
      }
      // PIR en EPDM als bekleding
      const Zt = (y, h) => zTopF(v.f(y)) + h;
      const n = normaal(v.f, (v.y0 + v.y1) / 2);
      const vlak = (h) => [[v.x0, v.y0, Zt(v.y0, h)], [v.x1, v.y0, Zt(v.y0, h)], [v.x1, v.y1, Zt(v.y1, h)], [v.x0, v.y1, Zt(v.y1, h)]];
      if (tPir) b.bekleding({ naam: 'PIR 30 mm', poly: vlak(18), n, as: [1, 0, 0], t: tPir, kleur: '#e9e3c9', kg: ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6 * 1.1 });
      b.bekleding({ naam: 'EPDM-dakbedekking', poly: vlak(18 + tPir), n, as: [1, 0, 0], t: tEpdm, kleur: '#26272a', kg: ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6 * 1.3 });
      dakM2 += ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6;
    }
    const zS = (f, y) => zTopF(f(y)) + 18 + tPir + tEpdm;   // bovenkant dak

    // ================= dakranden: boeideel, sierlijst, daktrim =================
    const W = wing;
    const omtrek = !W ? [[-ov, -ov], [L + ov, -ov], [L + ov, D + ov], [-ov, D + ov]]
      : W.kant === 'rechts' ? [[-ov, -ov], [W.xa - ov, -ov], [W.xa - ov, -W.L2 - ov], [L + ov, -W.L2 - ov], [L + ov, D + ov], [-ov, D + ov]]
        : [[-ov, -W.L2 - ov], [W.xb + ov, -W.L2 - ov], [W.xb + ov, -ov], [L + ov, -ov], [L + ov, D + ov], [-ov, D + ov]];
    for (let k = omtrek.length - 1; k >= 0 && omtrek.length > 4; k--) {
      const a = omtrek[(k - 1 + omtrek.length) % omtrek.length], c = omtrek[k], d = omtrek[(k + 1) % omtrek.length];
      const cr = (c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0]);
      if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 1 || Math.abs(cr) < 1e-6) omtrek.splice(k, 1);
    }
    const nV = omtrek.length;
    const randen = [];
    for (let k = 0; k < nV; k++) {
      const A0 = omtrek[(k - 1 + nV) % nV], a = omtrek[k], c = omtrek[(k + 1) % nV], C2 = omtrek[(k + 2) % nV];
      const dir = norm([c[0] - a[0], c[1] - a[1], 0]), out = [dir[1], -dir[0], 0];
      const cr = (p1, p2, p3) => (p2[0] - p1[0]) * (p3[1] - p2[1]) - (p2[1] - p1[1]) * (p3[0] - p2[0]);
      const vexA = cr(A0, a, c) > 0, vexB = cr(a, c, C2) > 0;
      // y-randen die door de vleugel én het hoofddak lopen: splitsen bij de voorlijn (knik in het afschot)
      if (W && Math.abs(dir[0]) < 0.5 && Math.min(a[1], c[1]) < yK - 1 && Math.max(a[1], c[1]) > yK + 1) {
        const m = [a[0], yK];
        randen.push({ a, c: m, dir, out, vexA, vexB: null }, { a: m, c, dir, out, vexA: null, vexB });
      } else randen.push({ a, c, dir, out, vexA, vexB });
    }
    const fOp = (x, y) => (W && y < yK - 0.5 && x > W.xa - ov - 0.5 && x < W.xb + ov + 0.5 ? fWing : fMain);
    let omtrekL = 0;
    const boeiStock = (h) => (h <= 250 ? '25x250' : '25x300');
    const laagRand = (r, o0, o1, maak) => {
      const langsX = Math.abs(r.dir[0]) > 0.5;
      const ext = (vex) => (vex === null ? 0 : langsX ? (vex ? o1 : -o0) : (vex ? o0 : -o1));
      const eA = ext(r.vexA), eB = ext(r.vexB);
      const mid = [(r.a[0] + r.c[0]) / 2, (r.a[1] + r.c[1]) / 2], f = fOp(mid[0], mid[1]);
      const pt = (q, e, o) => [q[0] + r.dir[0] * e + r.out[0] * o, q[1] + r.dir[1] * e + r.out[1] * o];
      const pA = pt(r.a, -eA, o0), pB = pt(r.c, eB, o0);
      const zA = zS(f, pA[1]), zB = zS(f, pB[1]);
      maak({ pA, pB, zA, zB, langsX, f });
    };
    const zOnder = zR + 20;
    let boeiMax = 0;
    for (const r of randen) laagRand(r, 0, 0, ({ zA, zB }) => { boeiMax = Math.max(boeiMax, zA - zOnder, zB - zOnder); });
    const boei = boeiStock(boeiMax), boeiH = +boei.split('x')[1];
    const zBoeiOnder = Math.max(zOnder, Math.max(...randen.map(() => 0)) + zOnder, (zS(fMain, -ov) + (W ? 0 : 0)) - boeiH);
    const splitsLangs = (pA, pB, dir, centra, verschuif) => {
      const Ltot = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
      const s0 = 0, uit = []; let s = s0;
      // naad op het hart van een balk (rand langs x) of vrij te kiezen (rand langs y, op de randbalk); nooit een stompje < 600
      const sc = Math.abs(dir[0]) > 0.5
        ? centra.map((c) => (c - pA[0]) * dir[0]).filter((x) => x > 0 && x < Ltot).sort((a2, c2) => a2 - c2)
        : Array.from({ length: Math.floor(Ltot / 50) }, (_, q) => q * 50).filter((x) => x > 0);
      const lim = MAXL - verschuif - 60;                 // 60: ruimte voor verstek en afkorten
      while (Ltot - s > lim) {
        const c = sc.filter((x) => x > s + 600 && x - s <= lim && Ltot - x >= 600).pop() ?? sc.filter((x) => x > s + 600 && x - s <= lim).pop();
        if (c === undefined) break; uit.push([s, c]); s = c;
      }
      uit.push([s, Ltot]);
      return uit.map(([a2, c2]) => [[pA[0] + dir[0] * a2, pA[1] + dir[1] * a2], [pA[0] + dir[0] * c2, pA[1] + dir[1] * c2]]);
    };
    const balkC = balkX.map((x) => x + bw / 2);
    if (zBoeiOnder > zR + 30) b.melding('let op', `Het boeideel (max. ${boei.replace('x', ' × ')}) dekt de balkkoppen niet helemaal: de onderste ${Math.round(zBoeiOnder - zR)} mm van de balk blijft zichtbaar. Minder afschot of een lagere balk helpt; of zet er een tweede plank onder.`);
    for (const r of randen) {
      // boeideel (25 dik) tegen de balkkoppen / de randbalk
      laagRand(r, 0, 25, ({ pA, pB, langsX, f }) => {
        for (const [qa, qb] of splitsLangs(pA, pB, r.dir, balkC, 0)) {
          const za = zS(f, qa[1]), zb = zS(f, qb[1]);
          const Ls = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]);
          const h = Math.max(za, zb) - zBoeiOnder;
          b.deel({ naam: 'Boeideel', doorsnede: boei, poly: [[qa[0], qa[1], zBoeiOnder], [qb[0], qb[1], zBoeiOnder], [qb[0], qb[1], zb], [qa[0], qa[1], za]], n: r.out, as: r.dir, lengte: Ls, rip: h < boeiH - 0.5 ? Math.ceil(h) : undefined, ripSneden: h < boeiH - 0.5 ? 1 : 0, opmerking: Math.abs(za - zb) > 1 ? `bovenkant onder het afschot: ${Math.round(za - zBoeiOnder)} → ${Math.round(zb - zBoeiOnder)} mm` : undefined });
          omtrekL += Ls;
          // schroeven: in de balkkoppen (rand langs x) of in de randbalk (rand langs y)
          // schroeven boven elkaar op het hart van de balk(kop), verdeeld over de hoogte die boeideel en balk delen
          const zLo = Math.max(zR, zBoeiOnder), zHo = zt, zMid = (zLo + zHo) / 2, zOff = Math.min(45, (zHo - zLo) / 4);
          const posOp = (s2, dz = 0) => [qa[0] + r.dir[0] * s2 + r.out[0] * 25, qa[1] + r.dir[1] * s2 + r.out[1] * 25, zMid + dz];
          if (langsX) {
            for (const c of balkC) {
              const s2 = (c - qa[0]) * r.dir[0];
              if (s2 > 20 && s2 < Ls - 20) for (const dz of [-zOff, zOff]) b.schroef({ pos: posOp(s2, dz), dir: r.out.map((u) => -u), door: 25, ontvang: 200, inslag: 50, type: 'konstruktionsskruv5', label: 'boeideel–balkkop' });
              else if (s2 > 5 && s2 <= 20) b.schroef({ pos: posOp(s2 + 6), dir: r.out.map((u) => -u), door: 25, ontvang: 200, inslag: 50, type: 'konstruktionsskruv5', label: 'boeideel–balkkop' });
              else if (s2 >= Ls - 20 && s2 < Ls - 5) b.schroef({ pos: posOp(s2 - 6), dir: r.out.map((u) => -u), door: 25, ontvang: 200, inslag: 50, type: 'konstruktionsskruv5', label: 'boeideel–balkkop' });
            }
          } else {
            const n = Math.max(2, Math.ceil(Ls / 600));
            for (let j = 0; j < n; j++) b.schroef({ pos: posOp(100 + (j * (Ls - 200)) / (n - 1), j % 2 ? zOff : -zOff), dir: r.out.map((u) => -u), door: 25, ontvang: bw, inslag: 40, type: 'konstruktionsskruv5', label: 'boeideel–randbalk (om en om hoog/laag)' });
          }
        }
      });
      // sierlijst over de bovenkant van het boeideel
      {
        // binnenkant (tegen het boeideel, 25 uit de rand) en buitenkant (50) met een verstek van 45° op de hoeken
        const f = fOp((r.a[0] + r.c[0]) / 2, (r.a[1] + r.c[1]) / 2);
        const eI = (vex) => (vex === null ? 0 : vex ? 25 : -25);        // binnenkant: uitwendige hoek +25, inwendige −25
        const eV = (vex) => (vex === null ? 0 : vex ? 25 : -25);        // buitenkant steekt daar nog 25 verder (of minder)
        const pt = (q, e) => [q[0] + r.dir[0] * e + r.out[0] * 25, q[1] + r.dir[1] * e + r.out[1] * 25];
        const pA = pt(r.a, -eI(r.vexA)), pB = pt(r.c, eI(r.vexB));
        const stukken = splitsLangs(pA, pB, r.dir, balkC, 900);
        for (const [qa, qb] of stukken) {
          const za = zS(f, qa[1]), zb = zS(f, qb[1]);
          const Ls = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]);
          const o = [r.out[0] * 25, r.out[1] * 25];
          const begin = Math.hypot(qa[0] - pA[0], qa[1] - pA[1]) < 1, eind = Math.hypot(qb[0] - pB[0], qb[1] - pB[1]) < 1;
          const vA = begin ? eV(r.vexA) : 0, vB = eind ? eV(r.vexB) : 0;
          const sch = (e, sgn) => [r.dir[0] * e * sgn, r.dir[1] * e * sgn, 0];
          b.deel({ naam: 'Sierlijst', doorsnede: SIER, poly: [[qa[0], qa[1], za - 82], [qb[0], qb[1], zb - 82], [qb[0], qb[1], zb], [qa[0], qa[1], za]], n: r.out, as: norm([qb[0] - qa[0], qb[1] - qa[1], zb - za]), lengte: Ls + Math.max(0, vA) + Math.max(0, vB), hoekA: vA ? 45 : 0, hoekB: vB ? 45 : 0, verschuif: [sch(vA, -1), sch(vB, 1), sch(vB, 1), sch(vA, -1)], opmerking: vA || vB ? 'hoeken in verstek (45°)' : 'stuik op het hart van een balk' });
          const n = Math.max(2, Math.ceil(Ls / 600));
          for (let j = 0; j < n; j++) {
            const s2 = 60 + (j * (Ls - 120)) / (n - 1), z = za + ((zb - za) * s2) / Ls - 41 + (j % 2 ? 18 : -18);
            b.schroef({ pos: [qa[0] + r.dir[0] * s2 + o[0], qa[1] + r.dir[1] * s2 + o[1], z], dir: r.out.map((u) => -u), door: 25, ontvang: 25, inslag: 18, type: 'trallskruv', label: 'sierlijst–boeideel (om en om hoog/laag)' });
          }
        }
      }
    }
    // ---- daktrim (aluminium): hoekstuk op elke hoek (benen 400), rechte stukken van 2,5 m, het restant
    // als tussenstuk op maat; koppelplaatje op elke naad. Tussenstukken worden uit hele lengtes gezaagd.
    const TRIM = 2500, BEEN = 400, VOEG = 2;
    const tussen = [];
    let nVol = 0, nKoppel = 0, nHoekUit = 0, nHoekIn = 0;
    const zOp = (x, y) => zS(fOp(x, y), y);
    const vexOp = omtrek.map((v, k) => {
      const a0 = omtrek[(k - 1 + nV) % nV], c0 = omtrek[(k + 1) % nV];
      return (v[0] - a0[0]) * (c0[1] - v[1]) - (v[1] - a0[1]) * (c0[0] - v[0]) > 0;
    });
    // één stuk daktrim tussen s0 en s1 langs de rand; aan een hoek (mA/mB = 'uit' | 'in') in verstek op de hoeklijn
    const TI = -60, TU = 55;                               // binnen- en buitenrand van de daktrim t.o.v. de dakrand
    const trimStuk = (a, dir, out, f, s0, s1, hoek, mA = null, mB = null) => {
      const knik = Math.abs(dir[1]) > 0.5 ? (yK - a[1]) / dir[1] : null;
      const grenzen = [s0, ...(knik !== null && knik > s0 + 1 && knik < s1 - 1 ? [knik] : []), s1];
      const Z = (s2) => zS(f, a[1] + dir[1] * s2);
      const Q = (s2, o, z) => [a[0] + dir[0] * s2 + out[0] * o, a[1] + dir[1] * s2 + out[1] * o, z];
      for (let q = 0; q + 1 < grenzen.length; q++) {
        const sa = grenzen[q], sb = grenzen[q + 1], za = Z(sa), zb = Z(sb);
        // verstek: uitwendige hoek → buitenrand langer, binnenrand korter; inwendige hoek andersom
        const iA = q === 0 && mA ? (mA === 'uit' ? -TI : TI) : 0, uA = q === 0 && mA ? (mA === 'uit' ? -TU : TU) : 0;
        const last = q + 2 === grenzen.length;
        const iB = last && mB ? (mB === 'uit' ? TI : -TI) : 0, uB = last && mB ? (mB === 'uit' ? TU : -TU) : 0;
        b.bekleding({ naam: hoek ? 'Daktrim hoekstuk' : 'Daktrim', poly: [Q(sa + iA, TI, za), Q(sb + iB, TI, zb), Q(sb + uB, TU, zb), Q(sa + uA, TU, za)], n: [0, 0, 1], as: dir, t: 20, kleur: hoek ? '#a7abb0' : '#b9bdc1', kg: 0.4 });
      }
    };
    for (let k = 0; k < nV; k++) {
      const a = omtrek[k], c = omtrek[(k + 1) % nV];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]), dir = [(c[0] - a[0]) / len, (c[1] - a[1]) / len], out = [dir[1], -dir[0]];
      if (vexOp[k]) nHoekUit++; else nHoekIn++;
      const f = fOp((a[0] + c[0]) / 2 - out[0] * 5, (a[1] + c[1]) / 2 - out[1] * 5);
      const bA = Math.min(BEEN, len / 2), bC = Math.min(BEEN, len / 2);
      // hoekbenen: langs x tot de buitenhoek doortrekken (over de rand van het boeideel)
      trimStuk(a, dir, out, f, 0, bA - VOEG / 2, true, vexOp[k] ? 'uit' : 'in', null);
      trimStuk(a, dir, out, f, len - bC + VOEG / 2, len, true, null, vexOp[(k + 1) % nV] ? 'uit' : 'in');
      const mid = len - bA - bC;
      let lengtes = [];
      if (mid > 1) {
        const n = Math.floor(mid / TRIM), rest = mid - n * TRIM;
        lengtes = Array(n).fill(TRIM);
        if (rest > 1) {
          if (rest < 400 && n >= 1) { lengtes.pop(); const h = (TRIM + rest) / 2; lengtes.unshift(h, h); }
          else lengtes.unshift(rest);
        }
      }
      let s2 = bA;
      for (const l of lengtes) {
        trimStuk(a, dir, out, f, s2 + VOEG / 2, s2 + l - VOEG / 2, false);
        s2 += l;
        if (Math.abs(l - TRIM) < 0.5) nVol++; else tussen.push(l);
      }
      nKoppel += lengtes.length + 1;
    }
    const staven = [];
    for (const t of [...tussen].sort((x, y) => y - x)) { const st = staven.find((r2) => r2 >= t + 5); if (st !== undefined) staven[staven.indexOf(st)] -= t + 5; else staven.push(TRIM - t - 5); }
    b.artikel('daktrim', nVol + staven.length, `${nVol} hele lengtes${tussen.length ? ` + ${tussen.length} tussenstuk${tussen.length > 1 ? 'ken' : ''} op maat (${tussen.map((t) => Math.round(t)).join(', ')} mm) uit ${staven.length} lengte${staven.length > 1 ? 's' : ''}` : ''}`);
    b.artikel('daktrimhoek', nHoekUit + nHoekIn, `kant-en-klaar L-stuk, niet zagen: ${nHoekUit} uitwendig${nHoekIn ? `, ${nHoekIn} inwendig` : ''} (benen ± ${BEEN} mm)`);
    b.artikel('daktrimkoppel', nKoppel, 'één per naad tussen hoekstukken, hele lengtes en tussenstukken');
    const laag = W ? 2 : 1;
    b.artikel('stadsuitloop', laag, `${laag === 1 ? 'aan de lage (achter)kant' : 'aan de lage kant van hoofddak én vleugel'}, naar een regenpijp`);
    b.artikel('epdm', Math.ceil(dakM2 + (omtrekL / 1000) * 0.3), `${dakM2.toFixed(1).replace('.', ',')} m² dak + 15 cm rondom over de daktrim`);
    b.artikel('epdmlijm', Math.ceil(dakM2 / 5), 'vlak verlijmen, randen met contactlijm');
    if (tPir) { b.artikel('pir30', Math.ceil(dakM2 * 1.05), `${dakM2.toFixed(1).replace('.', ',')} m² + 5 % snijverlies`); b.artikel('pirtape', 1, 'naden van de PIR-platen afplakken'); }

    // ================= vogelschroten op de ringbalken (tussen de balken) =================
    const vogel = (yBuiten, sgn, x0, x1, f, naamV) => {
      // ringbalk langs x; buitenkant op y = yBuiten, plank 25 dik naar binnen (sgn = +1: naar +y)
      const cs = balkX.filter((x) => x + bw > x0 - 1 && x < x1 + 1).sort((a2, c2) => a2 - c2);
      for (let k = 0; k + 1 < cs.length; k++) {
        const a = cs[k] + bw, c = cs[k + 1];
        const xm = (a + c) / 2;
        if (c - a < 30) continue;
        if (W && naamV === 'Vogelschroot voor' && xm > W.xa - ov && xm < W.xb + ov) continue;
        const yi = yBuiten + sgn * 25, ym = (yBuiten + yi) / 2;
        const h = zTopF(f(ym)) - zR, st = h <= 250 ? '25x250' : '25x300';
        const ya = Math.min(yBuiten, yi), yb = Math.max(yBuiten, yi);
        b.deel({ naam: 'Vogelschroot', doorsnede: st, poly: [[a, ya, zR], [c, ya, zR], [c, ya, zR + h], [a, ya, zR + h]], n: [0, 1, 0], as: [1, 0, 0], lengte: c - a, rip: Math.ceil(h), ripSneden: 1, opmerking: i > 0 ? 'bovenkant mee onder het afschot zagen' : undefined });
        void yb;
        for (const dx of [-(c - a) / 4, (c - a) / 4]) b.schroef({ pos: [xm + dx, yBuiten, zR + 22], dir: norm([0, sgn, -1]), door: 36, ontvang: 70, inslag: 40, type: 'konstruktionsskruv5', label: 'vogelschroot–ringbalk (schuin)' });
      }
    };
    vogel(0, 1, -ov, L + ov, fMain, 'Vogelschroot voor');
    vogel(D, -1, -ov, L + ov, fMain, 'Vogelschroot achter');
    if (W) vogel(-W.L2, 1, W.xa - ov, W.xb + ov, fWing, 'Vogelschroot vleugel');

    // ================= wanden =================
    const dubbel = p.bekleding === 'dubbel';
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
    // rijen rabat van onder naar boven (werkende breedte 175); de bovenste plank mag tot 195 zichtbaar zijn,
    // een te smalle reststrook wordt over de bovenste twee rijen verdeeld
    const rijZ = (() => {
      const z = [];
      let a = 0;
      while (hP - a > RAB_W + 0.5) { z.push([a, a + RAB_W]); a += RAB_W; }
      const rest = hP - a;
      if (rest < 60 && z.length && RAB_W + rest <= 195) z[z.length - 1][1] = hP;
      else if (rest < 60 && z.length) { const m = (z[z.length - 1][0] + hP) / 2; z[z.length - 1][1] = m; z.push([m, hP]); }
      else z.push([a, hP]);
      return z;
    })();
    const rabatT = (z) => { const r = rijZ.find(([a, c]) => z >= a - 0.1 && z <= c + 0.1) ?? rijZ[0]; return 37 - RAB_DIK + (RAB_WIG * (z - r[0])) / Math.max(RAB_W, r[1] - r[0]); };
    const rabatPlank = (A, naam, u0, u1, z0, z1, binnen) => {
      // wigvormig Zweeds rabat: dik (25) aan de onderkant, dun aan de bovenkant
      const h = z1 - z0, tB = binnen ? 112 : 37, kant = binnen ? 1 : -1;
      const wig = (RAB_WIG * h) / Math.max(RAB_W, h);
      const sch = A.d(0, -kant * wig, 0);
      const d = b.deel({
        naam, doorsnede: RABAT, poly: [A.p(u0, tB, z0), A.p(u1, tB, z0), A.p(u1, tB, z1), A.p(u0, tB, z1)], n: A.d(0, kant, 0), as: norm(A.d(u1 > u0 ? 1 : -1, 0, 0)), lengte: Math.abs(u1 - u0),
        rip: h < RAB_W - 1 ? Math.ceil(h + 20) : undefined, ripSneden: h < RAB_W - 1 ? 1 : 0, verschuif: [[0, 0, 0], [0, 0, 0], sch, sch], werkt: true,
        opmerking: 'Zweeds rabat 25/11 × 195, werkende breedte 175; sponning over de plank eronder',
      });
      return d;
    };
    const rabatSchroeven = (A, u0, u1, z0, binnen, stijlen) => {
      // Zweeds rabat: één schroef per stijl in de dikke onderkant, ± 25 mm boven de zichtbare onderrand (boven de
      // sponning, dus alleen door deze plank) – de plank moet kunnen werken; twee schroeven naast elkaar scheuren hem
      const dz = 25, zc = z0 + dz, dik = RAB_DIK - (RAB_WIG * dz) / RAB_W, tS = binnen ? 112 + dik : 37 - dik;
      for (const s of stijlen) {
        const lo = Math.max(u0, s), hi = Math.min(u1, s + 45);
        if (hi - lo < 30) continue;
        b.schroef({ pos: A.p((lo + hi) / 2, tS, zc), dir: A.d(0, binnen ? -1 : 1, 0), door: dik, ontvang: 75, inslag: 30, type: 'trallskruv', label: 'rabat–stijl (1 per stijl, dikke kant)' });
      }
    };
    const hoekSchoor = (A, naam, uc, zc, du, dz, r) => {
      const h45 = 75 * Math.SQRT2;
      const pts = [[uc, zc + dz * r], [uc, zc + dz * (r - h45)], [uc + du * (r - h45), zc], [uc + du * r, zc]];
      b.deel({ naam, doorsnede: REGEL, poly: pts.map(([u, z]) => A.p(u, 37, z)), n: A.d(0, 1, 0), as: norm(A.d(du, 0, -dz)), lengte: r * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking: 'beide uiteinden 45°: vlak tegen stijl en regel' });
      b.schroef({ paar: true, pos: A.p(uc - du * 45, 59.5, zc + dz * (r - h45 + 30)), dir: A.d(du, 0, 0), door: 45, ontvang: 75, inslag: 40, type: 'konstruktionsskruv5', label: 'stijl–schoor' });
      b.schroef({ paar: true, pos: A.p(uc + du * (r - h45 + 30), 59.5, zc - dz * 45), dir: A.d(0, 0, dz), door: 45, ontvang: 75, inslag: 40, type: 'konstruktionsskruv5', label: 'regel–schoor' });
    };
    let deurInfo = null;
    const wandNamen = [];
    for (const w of wanden) {
      const { A, u0, u1 } = w;
      const Wc = u1 - u0;
      // deur(en)
      let opening = null;
      if (w.deur) {
        let nBlad = p.deur === 'dubbel' ? 2 : 1, db = p.deurBreedte;
        const vrij = Wc - 2 * 45 - 2 * 100;
        if (nBlad === 2 && 2 * 600 + 9 > vrij) { nBlad = 1; b.aangepast(`Dubbele deur past niet in de voorwand (${Math.round(Wc)} mm tussen de staanders): enkele deur.`); }
        if (nBlad * db + (nBlad + 1) * 3 > vrij) { const nieuw = Math.floor((vrij - (nBlad + 1) * 3) / nBlad / 10) * 10; b.aangepast(`Deurblad ${db} mm past niet: ${nieuw} mm breed gemaakt.`); db = nieuw; }
        if (db >= 600) {
          const Wo = nBlad * db + (nBlad === 2 ? 5 : 4), mid = (u0 + u1) / 2;
          const nRijen = Math.min(12, Math.floor((hP - 90) / RAB_W));
          opening = { dl: Math.round(mid - Wo / 2), dr: Math.round(mid + Wo / 2), zO: nRijen * RAB_W, nBlad, db };
          if (opening.zO < 1900) b.melding('let op', `Deuropening is maar ${opening.zO} mm hoog: kies een grotere vrije hoogte.`);
        } else b.aangepast('Geen deur: de voorwand van de berging is te smal.');
      }
      b.begin(w.naam, `regelwerk ${REGEL.replace('x', ' × ')} tussen de staanders, schoren in de hoeken${opening ? ', deuropening met latei' : ''}`);
      wandNamen.push(w.naam);
      // stijlen
      const vastS = opening ? [u0, opening.dl - 45, opening.dr, u1 - 45] : [u0, u1 - 45];
      const stijlen = [];
      for (let k = 0; k + 1 < vastS.length; k++) {
        const a = vastS[k], c = vastS[k + 1];
        stijlen.push(a);
        if (opening && a === opening.dl - 45) continue;      // geen stijlen in de deuropening
        const n = Math.ceil((c - a) / 600 - 1e-9);
        for (let j = 1; j < n; j++) stijlen.push(a + (j * (c - a)) / n);
      }
      stijlen.push(u1 - 45);
      // onderregel (onderbroken bij de deur) en bovenregel
      const onder = opening ? [[u0, opening.dl - 45], [opening.dr + 45, u1]] : [[u0, u1]];
      for (const [a, c] of onder) if (c - a > 50) A.blok('Onderregel', REGEL, [a, 37, 0], [c, 112, 45], { opmerking: 'op een betonband / opsluitband, niet op de grond' });
      A.blok('Bovenregel', REGEL, [u0, 37, hP - 45], [u1, 112, hP]);
      for (const s of stijlen) {
        const deurStijl = opening && (Math.abs(s - (opening.dl - 45)) < 0.5 || Math.abs(s - opening.dr) < 0.5);
        const z0 = deurStijl ? 0 : 45;
        A.blok(deurStijl ? 'Deurstijl (karm)' : 'Stijl', REGEL, [s, 37, z0], [s + 45, 112, hP - 45]);
        if (!deurStijl) b.schroef({ paar: true, pos: A.p(s + 22.5, 74.5, 0), dir: A.d(0, 0, 1), door: 45, ontvang: 2000, inslag: 60, type: 'konstruktionsskruv6', label: 'onderregel–stijl' });
        b.schroef({ paar: true, pos: A.p(s + 22.5, 74.5, hP), dir: A.d(0, 0, -1), door: 45, ontvang: 2000, inslag: 60, type: 'konstruktionsskruv6', label: 'bovenregel–stijl' });
        // stijlen tegen een staander: in de staander schroeven
        for (const [rand, d] of [[u0, -1], [u1 - 45, 1]]) if (Math.abs(s - rand) < 0.5) for (const z of [300, hP / 2, hP - 300]) for (const dz of [0, 40]) b.schroef({ pos: A.p(d < 0 ? s + 45 : s, 52, z + dz), dir: A.d(d, 0, 0), door: 45, ontvang: P, inslag: 70, type: 'konstruktionsskruv6', label: 'stijl–staander' });
        if (deurStijl) for (const [a, c] of onder) { const e = Math.abs(c - s) < 0.5 ? c : Math.abs(a - (s + 45)) < 0.5 ? a : null; if (e !== null) b.schroef({ paar: true, pos: A.p(e === c ? s + 45 : s, 74.5, 22.5), dir: A.d(e === c ? -1 : 1, 0, 0), door: 45, ontvang: 300, inslag: 60, type: 'konstruktionsskruv6', label: 'deurstijl–onderregel' }); }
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
      if (r1 >= 250 && !deurVak(ss[0])) for (const [zc, dz] of [[45, 1], [hP - 45, -1]]) hoekSchoor(A, 'Wandschoor', ss[0] + 45, zc, 1, dz, r1);
      if (rN >= 250 && !(opening && Math.abs(ss[ss.length - 2] - (opening.dl - 45)) < 0.5)) for (const [zc, dz] of [[45, 1], [hP - 45, -1]]) hoekSchoor(A, 'Wandschoor', ss[ss.length - 1], zc, -1, dz, rN);
      b.eind();
      // rabat buiten (en binnen bij dubbel)
      for (const binnen of dubbel ? [false, true] : [false]) {
        for (const [z0, z1] of rijZ) {
          const delen = opening && z0 < opening.zO - 1 ? [[u0, opening.dl], [opening.dr, u1]] : [[u0, u1]];
          for (const [a, c] of delen) {
            rabatPlank(A, binnen ? 'Rabat binnen' : 'Rabat', a, c, z0, z1, binnen);
            rabatSchroeven(A, a, c, z0, binnen, ss.filter((s) => !(opening && s > opening.dl - 1 && s < opening.dr - 1 && z0 < opening.zO)));
          }
        }
      }
      // deurbladen
      if (opening) {
        const { dl, zO, nBlad, db } = opening;
        const z0 = 15, z1 = zO - 3;
        for (let k = 0; k < nBlad; k++) {
          // kier: 1 mm aan de scharnierkant (T-scharnier buiten), 3 mm aan de slotkant en tussen de bladen
          const ua = k === 0 ? dl + 1 : dl + 1 + db + 3, ub = ua + db;
          const scharnierLinks = k === 0, slot = !(nBlad === 2 && k === 0);
          b.begin(`Deur ${db} × ${Math.round(z1 - z0)}`, 'rabatdeur: raamwerk 45 × 75 met Z-schoren, Zweeds rabat buiten in lijn met de wand');
          for (const [a, c] of [[ua, ua + 75], [ub - 75, ub]]) A.blok('Deurstijl', REGEL, [a, 37, z0], [c, 82, z1]);
          const zm = Math.round((z0 + z1) / 2 - 37.5);
          const regels = [[z0, z0 + 75], [zm, zm + 75], [z1 - 75, z1]];
          for (const [a, c] of regels) {
            A.blok('Deurregel', REGEL, [ua + 75, 37, a], [ub - 75, 82, c], { opmerking: 'over de volle breedte tussen de deurstijlen' });
            for (const [s, d] of [[ua, 1], [ub, -1]]) b.schroef({ paar: true, pos: A.p(s, 59.5, (a + c) / 2), dir: A.d(d, 0, 0), door: 75, ontvang: db - 150, inslag: 60, type: 'konstruktionsskruv6', label: 'deurstijl–deurregel (+ lijm)' });
            b.lijmen(2);
          }
          const xl = scharnierLinks ? ua + 75 : ub - 75, xr = scharnierLinks ? ub - 75 : ua + 75;
          for (let j = 0; j + 1 < regels.length; j++) {
            schoor(A, { naam: 'Deurschoor', maat: REGEL, u0: xl, v0: regels[j][1], u1: xr, v1: regels[j + 1][0], vlak: 37 });
            const zc1 = regels[j][1] + 60, zc2 = regels[j + 1][0] - 60;
            b.schroef({ paar: true, pos: A.p(scharnierLinks ? ua : ub, 59.5, zc1), dir: A.d(scharnierLinks ? 1 : -1, 0, 0), door: 75, ontvang: 60, inslag: 50, type: 'konstruktionsskruv6', label: 'deurstijl–schoor' });
            b.schroef({ paar: true, pos: A.p(scharnierLinks ? ub : ua, 59.5, zc2), dir: A.d(scharnierLinks ? -1 : 1, 0, 0), door: 75, ontvang: 60, inslag: 50, type: 'konstruktionsskruv6', label: 'deurstijl–schoor' });
          }
          for (const [r0, r1] of rijZ) {
            const ra = Math.max(r0, z0), rb = Math.min(r1, z1);
            if (rb - ra < 20) continue;
            rabatPlank(A, 'Deurrabat', ua, ub, ra, rb, false);
            rabatSchroeven(A, ua, ub, ra, false, [ua, ua + 15, ub - 75, ub - 60].filter((_, j2) => j2 % 2 === 0));
          }
          // scharnieren op elke deurregel, greep en sluiting aan de slotkant
          const xe = scharnierLinks ? ua : ub, sg = scharnierLinks ? 1 : -1;
          // paumelles (lift-off scharnieren) op de kant: blad op de kopse kant van deurstijl + rabat, tegenblad op de
          // deurstijl van de wand – beide vlak hout; draaias op de buitenkant, zodat de deur naar buiten vrij opendraait
          for (const [a, c] of regels) b.beslag({ id: 'dorrgangjarn', pos: A.p(xe, 37, (a + c) / 2), n: A.d(-sg, 0, 0), as: A.d(0, 0, 1), draaias: [0, 0, 1], pen: A.p(xe, 12, (a + c) / 2), maat: [100, 50, 3], label: 'paumelle (deurscharnier)', toelichting: 'op de kant van de deur, ter hoogte van de deurregels; tegenblad op de deurstijl van de wand' });
          b.beslag({ id: 'dorrgrepp', pos: A.p(scharnierLinks ? ub - 70 : ua + 70, rabatT(1000), 1000), n: A.d(0, -1, 0), as: A.d(0, 0, 1), maat: [150, 25, 4], label: 'deurgreep' });
          if (slot) b.beslag({ id: 'overfallshake', pos: A.p(scharnierLinks ? ub : ua, rabatT(1150), 1150), n: A.d(0, -1, 0), as: A.d(1, 0, 0), maat: [180, 40, 4], label: 'overvalsluiting', toelichting: 'met hangslot' });
          else for (const z of [z0 + 120, z1 - 120]) b.beslag({ id: 'skjutregel', pos: A.p(ub - 40, 82, z), n: A.d(0, 1, 0), as: A.d(0, 0, 1), maat: [100, 30, 3], label: 'schuifgrendel', toelichting: 'vaste deur boven en onder vastzetten' });
          b.eind();
        }
        deurInfo = `${nBlad} × ${db} × ${Math.round(z1 - z0)} mm (opening ${opening.dr - opening.dl} × ${zO} mm)`;
      }
      w.opening = opening;
    }

    // ================= korbelen =================
    const reach = 600;
    // lijnen met ringbalk: as 'x' of 'y', band (vlak van de korbeel), palen langs de lijn, open vakken
    const dicht = (lijnA, a, c) => wanden.some((w) => w.A === lijnA && w.u0 <= a + 1 && w.u1 >= c - 1);
    const korbeelLijn = ({ langs, vlak, posities, lijnA }) => {
      const s = [...posities].sort((a, c) => a - c);
      for (let k = 0; k + 1 < s.length; k++) {
        const a = s[k] + P, c = s[k + 1];                  // vrije ruimte tussen twee palen
        if (lijnA && dicht(lijnA, a, c)) continue;
        const r = Math.min(reach, (c - a) / 2 - 50);
        if (r < 350) continue;
        for (const [face, kant] of [[a, 1], [c, -1]]) {
          const h45 = 150 * Math.SQRT2, zt2 = hP;
          const Q = (dd, z) => (langs === 'x' ? [face + kant * dd, vlak, z] : [vlak, face + kant * dd, z]);
          const poly = [Q(0, zt2 - r), Q(0, zt2 - r + h45), Q(r - h45, zt2), Q(r, zt2)];
          const nrm = langs === 'x' ? [0, 1, 0] : [1, 0, 0];
          b.deel({ naam: 'Korbeel', doorsnede: KORBEEL, poly, n: nrm, as: norm(langs === 'x' ? [kant, 0, 1] : [0, kant, 1]), lengte: r * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking: 'haaks op staander en ringbalk afgezaagd (45°), onderkant afgeschuind' });
          const mid = vlak + 25;
          // door de korbeel heen (haaks op paal en balk), niet in de kopse kant: twee schroeven per eind
          const Pk = (dd, z, dy) => (langs === 'x' ? [face + kant * dd, mid + dy, z] : [mid + dy, face + kant * dd, z]);
          for (const dy of [-12, 12]) {
            b.schroef({ pos: Pk(45, zt2 - r + 45, dy), dir: langs === 'x' ? [-kant, 0, 0] : [0, -kant, 0], door: 45, ontvang: P, inslag: 70, type: 'konstruktionsskruv5', label: 'korbeel–staander (door de korbeel)' });
            b.schroef({ pos: Pk(r - 45, zt2 - 45, dy), dir: [0, 0, 1], door: 45, ontvang: RBH, inslag: 80, type: 'konstruktionsskruv6', label: 'korbeel–ringbalk (door de korbeel)' });
          }
        }
      }
    };
    korbeelLijn({ langs: 'x', vlak: 10, posities: frontX, lijnA: Avoor });
    korbeelLijn({ langs: 'x', vlak: D - 60, posities: backX, lijnA: Aachter });
    korbeelLijn({ langs: 'y', vlak: 10, posities: [0, D - P], lijnA: Alinks });
    korbeelLijn({ langs: 'y', vlak: L - 60, posities: [0, D - P], lijnA: Arechts });
    if (W) {
      korbeelLijn({ langs: 'x', vlak: -W.L2 + 10, posities: wingX, lijnA: Avv });
      korbeelLijn({ langs: 'y', vlak: W.xa + 10, posities: wingYzijde(W.xa), lijnA: Avl });
      korbeelLijn({ langs: 'y', vlak: W.xb - 60, posities: wingYzijde(W.xb - P), lijnA: Avr });
    }

    // ================= sterkte =================
    const veld = (xs) => { const s = [...xs].sort((a, c) => a - c); let m = 0; for (let k = 1; k < s.length; k++) m = Math.max(m, s[k] - s[k - 1]); return m; };
    b.buiging({ naam: `Balklaag ${balk.replace('x', ' × ')} om de ${Math.round(hoh)} mm (sneeuw ${String(p.sneeuw).replace('.', ',')} kN/m² + dak)`, L: Math.max(spanMain, spanWing), t: hR, w: bw, n: 1, P: 0.625 * qA * hoh * Math.max(spanMain, spanWing) });
    b.buiging({ naam: 'Ringbalk voor 70 × 200', L: veld(frontX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribFront * veld(frontX) });
    b.buiging({ naam: 'Ringbalk achter 70 × 200', L: veld(backX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribMain * veld(backX) });
    if (W) b.buiging({ naam: 'Ringbalk vleugel 70 × 200', L: veld(wingX), t: RBH, w: RBT, n: 1, P: 0.625 * qA * tribWing * veld(wingX) });
    b.buiging({ naam: 'Dakbeschot 18 mm (persoon 100 kg, messing en groef verdeelt over 3 planken)', L: hoh, t: 18, w: 150, n: 3, P: 1000 });

    // ================= afwerking =================
    const zicht = { Staander: 1, 'Ringbalk voor': 1, 'Ringbalk achter': 1, 'Ringbalk vleugel': 1, 'Kopbalk links': 1, 'Kopbalk rechts': 1, Korbeel: 1, Boeideel: 1, Sierlijst: 1, Rabat: 0.6, Deurrabat: 0.6, 'Rabat binnen': 0.6, Vogelschroot: 0.5 };
    for (const d of b.delen) { if (d.naam in zicht) d.afwerkFactor = zicht[d.naam]; else if (/^(Afschotlat|Dakbeschot|Onderregel|Bovenregel|Stijl|Latei|Kreupele|Wandschoor|Deurstijl|Deurregel|Deurschoor|Balklaag|Zijbalk|Kopbalk tussenwand)/.test(d.naam)) d.afwerken = false; }

    // ================= maten en info =================
    const zTop = zS(fMain, -ov);
    b.maat('voor', [0, 0, 0], [L, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-ov - 50, 0, 0], [L + ov + 50, 0, 0], 'h', 'onder', 1);
    b.maat('voor', [-ov - 50, 0, 0], [-ov - 50, 0, zTop], 'v', 'links', 1);
    b.maat('voor', [0, 0, 0], [0, 0, hP], 'v', 'links', 0);
    b.maat('zij', [0, 0, 0], [0, D, 0], 'h', 'onder', 0);
    if (W) b.maat('zij', [0, -W.L2, 0], [0, D, 0], 'h', 'onder', 1);
    b.maat('zij', [0, D + ov + 50, 0], [0, D + ov + 50, zS(fMain, D + ov)], 'v', 'rechts', 0);
    const fx = [...frontX].sort((a, c) => a - c);
    for (let k = 1; k < fx.length; k++) b.maat('boven', [fx[k - 1] + 75, -ov - 60, 0], [fx[k] + 75, -ov - 60, 0], 'h', 'onder', 0);
    if (schuur) b.maat('boven', [schuur.x0, D + ov + 60, 0], [schuur.x1, D + ov + 60, 0], 'h', 'boven', 0);
    if (i > 0) b.tekst('zij', [0, D / 2, zTop + 150], `afschot ${p.afschot} mm/m →`);

    b.infoRegel('Buitenmaat dak', `${Math.round(L + 2 * ov + 100)} × ${Math.round(D + 2 * ov + 100 + (W ? W.L2 : 0))} mm (incl. boeideel en sierlijst)${W ? `, vleugel ${W.xb - W.xa} × ${W.L2} mm naar voren` : ''}`);
    b.infoRegel('Hoogte', `vrij ${hP} mm onder de ringbalk; dak ${Math.round(zTop)} mm aan de hoge kant, ${Math.round(zS(fMain, D + ov))} mm aan de lage kant`);
    b.infoRegel('Staanders', `${palen.size} × 150 × 150 × ${hP} op betonpoeren (velden max. ${Math.round(Math.max(veld(frontX), veld(backX), W ? veld(wingX) : 0))} mm h.o.h.)`);
    b.infoRegel('Balklaag', `${balk.replace('x', ' × ')} om de ± ${Math.round(hoh)} mm, ${stukken.length} stuks${i > 0 ? `, afschotlatten ${Math.round(fTop)} → ${hMin} mm` : ', vlak (geen afschot)'}`);
    b.infoRegel('Dak', `${dakM2.toFixed(1).replace('.', ',')} m²: dakbeschot 18 mm${tPir ? ' + PIR 30' : ''} + EPDM, daktrim rondom, boeideel ${boei.replace('x', ' × ')}`);
    if (schuur) b.infoRegel('Berging', `${schuur.Bs} × ${D} mm (binnen ± ${schuur.Bs - 2 * P} × ${D - 2 * P}), wanden ${dubbel ? 'dubbel' : 'enkel'} bekleed`);
    if (deurInfo) b.infoRegel('Deur', deurInfo);
    b.infoRegel('Wanden', wandNamen.length ? wandNamen.join(', ') : 'geen (volledig open)');

    b.melding('info', 'Fundering: per staander een betonpoer tot onder de vorstgrens (NL ± 0,6 m, Zweden 0,8–1,5 m) met een verstelbare paalvoet; het hout blijft zo ≥ 3 cm vrij van de grond. Wanden op een betonband of opsluitband, onderkant rabat ± 5 cm boven de bestrating.');
    b.melding('info', 'Vergunning: een overkapping/carport is vaak vergunningsvrij binnen bepaalde maten (NL: Omgevingsloket; Zweden: attefallsåtgärd/bygglov bij de kommun). Controleer dit vóór je begint.');
    if (i === 0) b.melding('let op', 'Zonder afschot blijft er water op het EPDM staan. Kies ≥ 16 mm/m (afschotlatten op de balklaag).');
    if (+p.sneeuw < 1 && b.cat) b.melding('info', 'Sneeuwlast 0,7 kN/m² geldt voor Nederland/België. In Zweden is de sneeuwlast hoger: kies de zone van je kommun, dan worden balklaag en palen zwaarder.');

    b.stap(`Zet de palen uit (diagonalen gelijk), graaf ${palen.size} gaten tot onder de vorstgrens, giet de poeren met de paalvoeten erin, waterpas en in lijn.`);
    b.stap('Zet de staanders 150 × 150 op de paalvoeten en zet ze tijdelijk schoor. Zaag ze op één hoogte (laser).');
    b.stap('Leg de ringbalken 70 × 200 op de staanders (voor en achter doorlopend tot de dakrand, kopbalken ertussen) en schroef ze met constructieschroeven 8 mm van bovenaf in de staanders; hoekijzers op de tussenpalen.' + (W ? ' Hang de zijbalken van de vleugel met balkdragers aan de ringbalk voor.' : ''));
    b.stap('Monteer de korbelen 50 × 150 (45°) tussen staander en ringbalk in de open vakken, in beide richtingen.');
    b.stap(`Leg de balklaag ${balk.replace('x', ' × ')} op de ringbalken (± ${Math.round(hoh)} h.o.h., randbalken op de dakrand) en zet elke balk vast met een schroef en een stormanker.` + (i > 0 ? ` Schroef de afschotlatten erop (${Math.round(fTop)} → ${hMin} mm, laag aan de buitenrand${W ? 'en' : ''}).` : ''));
    b.stap('Zaag de vogelschroten op maat (bovenkant mee onder het afschot) en zet ze tussen de balken op de ringbalken.');
    b.stap('Schroef het dakbeschot 18 × 150 (messing en groef) dwars op de balklaag, naden verspringend op het hart van een balk.');
    b.stap('Monteer het boeideel tegen de balkkoppen en de randbalken, daarna de sierlijst (hoeken in verstek).');
    b.stap(`Dak: ${tPir ? 'PIR 30 mm verlijmd op het beschot, naden afgeplakt; ' : ''}daktrim rondom op de rand, EPDM uit één stuk verlijmen (primer + contactlijm aan de randen), over de daktrim omzetten en afwerken; stadsuitloop${laag > 1 ? 'en' : ''} aan de lage kant.`);
    if (wanden.length) b.stap(`Wanden: regelwerk 45 × 75 tussen de staanders (onder- en bovenregel, stijlen ≤ 600 h.o.h., schoren in de hoeken), daarna Zweeds rabat van onder naar boven, dikke kant onder, ${dubbel ? 'buiten en binnen' : 'buiten'}.`);
    if (deurInfo) b.stap('Maak de deur: raamwerk 45 × 75 (stijlen, drie regels, Z-schoren van onder aan de scharnierkant naar boven), rabat erop in lijn met de wand. Hang hem met drie T-scharnieren op de deurregels en zet greep en overvalsluiting (hangslot) erop.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [overkapping];
