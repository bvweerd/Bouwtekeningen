// Kas (tuinkas) met zadeldak, naar Kas_Final.step: houten frame 45 × 145 (voet- en bovenregels,
// stijlen en dakspanten om de ± 1000 mm, nokbalk, hanenbalken, dwarsverbindingen om het andere spant,
// windschoren in de langswanden), bekleed met polycarbonaat kanaalplaat 16 mm. Deur in één of beide
// kopgevels (raamwerk 45 × 70 met Z-schoor, T-scharnieren) en uitzetramen in het dak: een raam tussen
// twee spanten op raveelregels, opgehangen aan een vaste kopregel, met automatische opener of stormhaak.
// Assen: x = lengte (0 … L), y = breedte (0 … B), z = hoogte; nok in het midden langs x.
import { norm, rad } from '../model.js';
import { assen, schoor } from '../bouwstenen/basis.js';

const MAT = {
  douglas: { label: 'Douglas (onbehandeld)', groepen: ['douglas'] },
  tryck: { label: 'Geïmpregneerd vuren (tryckimpregnerat)', groepen: ['tryckimpregnerat'] },
};
const S = '45x145', SD = 145;          // spanthout
const MAXL = 5390;
const PLAAT = 16;                      // kanaalplaat
const kskr = (L) => (L <= 120 ? 'konstruktionsskruv5' : L <= 200 ? 'konstruktionsskruv6' : 'konstruktionsskruv8');

export const kas = {
  id: 'kas', naam: 'Kas (tuinkas) met uitzetramen', sv: 'Växthus med takluckor', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Zadeldakkas met een houten frame 45 × 145 en polycarbonaat kanaalplaat 16 mm: spanten met hanenbalk, nokbalk, dwarsverbindingen en windschoren. Deur in één of beide kopgevels, uitzetramen in het dak met automatische opener of stormhaak.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2000, max: 10000, stap: 5, standaard: 9645 },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2000, max: 4400, stap: 10, standaard: 3600 },
    { id: 'wandhoogte', label: 'Wandhoogte (bovenkant bovenregel)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1800, max: 2600, stap: 10, standaard: 2500 },
    { id: 'dakhelling', label: 'Dakhelling', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 25, max: 45, stap: 1, standaard: 40 },
    { id: 'spantAfstand', label: 'Spanten h.o.h. (max.)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1200, stap: 10, standaard: 1000, hint: 'kanaalplaat 16 mm: max. ± 1000 mm vrij' },
    { id: 'deuren', label: 'Deuren', groep: 'Deur en ramen', type: 'keuze', standaard: 'beide', opties: [{ waarde: 'een', label: 'één kopgevel' }, { waarde: 'beide', label: 'beide kopgevels' }] },
    { id: 'deurBreedte', label: 'Breedte deurblad', groep: 'Deur en ramen', type: 'getal', eenheid: 'mm', min: 600, max: 1000, stap: 10, standaard: 800 },
    { id: 'ramen', label: 'Uitzetramen per dakvlak', groep: 'Deur en ramen', type: 'getal', min: 0, max: 6, stap: 1, standaard: 2, hint: 'vuistregel: ramen samen ± 1/6 van het vloeroppervlak' },
    { id: 'ramenDak', label: 'Ramen in', groep: 'Deur en ramen', type: 'keuze', standaard: 'beide', opties: [{ waarde: 'een', label: 'één dakvlak' }, { waarde: 'beide', label: 'beide dakvlakken (verspringend)' }] },
    { id: 'raamLengte', label: 'Lengte uitzetraam (langs het dak)', groep: 'Deur en ramen', type: 'getal', eenheid: 'mm', min: 500, max: 1200, stap: 10, standaard: 800 },
    { id: 'opener', label: 'Raamuitzetter', groep: 'Deur en ramen', type: 'keuze', standaard: 'automatisch', opties: [{ waarde: 'automatisch', label: 'automatische opener (wascilinder)' }, { waarde: 'stormhaak', label: 'stormhaak (met de hand)' }] },
    { id: 'sneeuw', label: 'Sneeuwlast', groep: 'Materiaal', type: 'keuze', standaard: '0.7', opties: [{ waarde: '0.7', label: 'Nederland / België (0,7 kN/m²)' }, { waarde: '1.5', label: 'Zweden zuid/kust (1,5 kN/m²)' }, { waarde: '2.5', label: 'Zweden binnenland (2,5 kN/m²)' }] },
    { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'douglas', opties: Object.entries(MAT).map(([waarde, m]) => ({ waarde, label: m.label })) },
    { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'geen' },
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, B = p.breedte, H = p.wandhoogte;
    const a = rad(p.dakhelling), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
    const bS = 50;                                         // vogelbek: zitvlak van de spant op de bovenregel
    const yr = B / 2 - 22.5;                               // zijvlak nokbalk
    const dV = SD / ca;                                    // verticale hoogte van de spant
    const Ztop = H + dV + (yr - bS) * ta;                  // bovenkant nok
    const ztL = (y) => Ztop - (yr - y) * ta;               // bovenkant spant (links, y ≤ yr)
    const zt = (y) => (y <= B / 2 ? ztL(Math.min(y, yr)) : ztL(Math.min(B - y, yr)));
    const zu = (y) => zt(y) - dV;
    const ovR = 100;                                       // dakplaat steekt 100 mm over de wand (goot)

    // ================= spanten (x-posities) =================
    const nV = Math.max(2, Math.ceil((L - 45) / p.spantAfstand - 1e-9));
    const hoh = (L - 45) / nV;
    const xs = Array.from({ length: nV + 1 }, (_, i) => i * hoh);   // linkerkant van elk spant
    const cs = xs.map((x) => x + 22.5);

    // stukken tot 5,4 m met de naad op het hart van een stijl, verspringend
    const delen = (x0, x1, verschuif = 0) => {
      const uit = []; let s = x0;
      while (x1 - s > MAXL - verschuif) { const c = cs.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - verschuif).pop(); if (c === undefined) break; uit.push([s, c]); s = c; }
      uit.push([s, x1]);
      return uit;
    };

    // ================= langswanden =================
    for (const [y0, kant] of [[0, -1], [B - SD, 1]]) {
      const zijde = kant < 0 ? 'voor' : 'achter';
      b.begin(`Langswand ${zijde}`, 'voetregel en bovenregel plat, stijlen 45 × 145 op elk spant, windschoren in de eindvakken');
      const voet = delen(0, L), boven = delen(0, L, 1000);
      for (const [a2, c] of voet) b.blok({ naam: 'Voetregel', doorsnede: S, min: [a2, y0, 0], max: [c, y0 + SD, 45], opmerking: voet.length > 1 ? 'stuik op het hart van een stijl' : undefined });
      for (const [a2, c] of boven) b.blok({ naam: 'Bovenregel', doorsnede: S, min: [a2, y0, H - 45], max: [c, y0 + SD, H], opmerking: boven.length > 1 ? 'stuik op het hart van een stijl' : undefined });
      for (const x of xs) {
        b.blok({ naam: 'Stijl', doorsnede: S, min: [x, y0, 45], max: [x + 45, y0 + SD, H - 45] });
        const naad = (lst) => lst.some(([a2, c]) => Math.abs(a2 - (x + 22.5)) < 1 || Math.abs(c - (x + 22.5)) < 1);
        for (const [z, d, lst] of [[0, 1, voet], [H, -1, boven]]) {
          const xx = naad(lst) ? [x + 11, x + 34] : [x + 22.5];
          for (const xp of xx) b.schroef({ paar: xx.length === 1, pos: [xp, y0 + SD / 2, z], dir: [0, 0, d], door: 45, ontvang: 1000, inslag: 70, type: 'konstruktionsskruv6', label: d > 0 ? 'voetregel–stijl' : 'bovenregel–stijl' });
        }
      }
      // windschoren 45 × 95 in de eindvakken, onder en boven, tegen de binnenkant
      const yb = kant < 0 ? SD - 45 : B - SD;
      for (const [xF, du] of [[xs[0] + 45, 1], [xs[xs.length - 1], -1]]) {
        const vrij = hoh - 45, r = Math.min(750, vrij - 60), h45 = 95 * Math.SQRT2;
        if (r < 300) continue;
        for (const [zc, dz] of [[45, 1], [H - 45, -1]]) {
          const P2 = (dd, z) => [xF + du * dd, yb, z];
          const poly = [P2(0, zc + dz * r), P2(0, zc + dz * (r - h45)), P2(r - h45, zc), P2(r, zc)];
          b.deel({ naam: 'Windschoor', doorsnede: '45x95', poly, n: [0, 1, 0], as: norm([du, 0, -dz]), lengte: r * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking: 'beide uiteinden 45°: vlak tegen stijl en regel' });
          b.schroef({ paar: true, pos: [xF - du * 45, yb + 22.5, zc + dz * (r - h45 + 30)], dir: [du, 0, 0], door: 45, ontvang: 95, inslag: 40, type: 'konstruktionsskruv5', label: 'stijl–windschoor' });
          b.schroef({ paar: true, pos: [xF + du * (r - h45 + 30), yb + 22.5, zc - dz * 45], dir: [0, 0, dz], door: 45, ontvang: 95, inslag: 40, type: 'konstruktionsskruv5', label: 'regel–windschoor' });
        }
      }
      b.eind();
      // grondankers aan de binnenkant van de voetregel
      const nA = Math.max(2, Math.ceil(L / 2000) + 1);
      for (let k = 0; k < nA; k++) {
        const x = 300 + (k * (L - 600)) / (nA - 1);
        const yi = kant < 0 ? SD : B - SD;
        b.beslag({ id: 'fotplatta', pos: [x, yi, 22.5], n: [0, -kant, 0], as: [1, 0, 0], maat: [90, 40, 3], label: 'grondanker', toelichting: 'voetregel op de fundering / betonband verankeren' });
      }
    }

    // ================= kopgevels =================
    const deurBlad = p.deurBreedte, deurOpening = deurBlad + 4;
    const deurIn = (k) => p.deuren === 'beide' || k === 0;
    const gevels = [{ x0: 0, nx: -1, naam: 'Kopgevel voor' }, { x0: L - SD, nx: 1, naam: 'Kopgevel achter' }];
    const dl = Math.round(B / 2 - deurOpening / 2), dr = dl + deurOpening;
    if (dl - SD - 45 < 150) b.aangepast(`Deur ${deurBlad} mm is breed voor deze kas; houd minstens 150 mm naast de deurstijlen over.`);
    for (const [k, g] of gevels.entries()) {
      const metDeur = deurIn(k);
      const xg = g.x0, xBuiten = g.nx < 0 ? 0 : L;
      b.begin(g.naam, `voet- en bovenregel, stijlen 45 × 145 om de ≤ 500 mm${metDeur ? ', deurstijlen' : ''}, korte stijlen tot onder de spant`);
      b.blok({ naam: 'Voetregel kopgevel', doorsnede: S, min: [xg, SD, 0], max: [xg + SD, B - SD, 45] });
      b.blok({ naam: 'Bovenregel kopgevel', doorsnede: S, min: [xg, SD, H - 45], max: [xg + SD, B - SD, H] });
      // stijlen (y = linkerkant)
      const vast = [SD, B - SD - 45, ...(metDeur ? [dl - 45, dr] : [])].sort((a2, c) => a2 - c);
      const ys = [];
      for (let j = 0; j + 1 < vast.length; j++) {
        const a2 = vast[j], c = vast[j + 1];
        ys.push(a2);
        if (metDeur && Math.abs(a2 - (dl - 45)) < 0.5) continue;     // geen stijl in de deuropening
        const n = Math.ceil((c - a2) / 500 - 1e-9);
        for (let q = 1; q < n; q++) ys.push(a2 + (q * (c - a2)) / n);
      }
      ys.push(B - SD - 45);
      for (const y of ys) {
        const deurStijl = metDeur && (Math.abs(y - (dl - 45)) < 0.5 || Math.abs(y - dr) < 0.5);
        b.blok({ naam: deurStijl ? 'Deurstijl' : 'Gevelstijl', doorsnede: S, min: [xg, y, 45], max: [xg + SD, y + 45, H - 45] });
        for (const [z, d] of [[0, 1], [H, -1]]) b.schroef({ paar: true, pos: [xg + SD / 2, y + 22.5, z], dir: [0, 0, d], door: 45, ontvang: 1000, inslag: 70, type: 'konstruktionsskruv6', label: 'gevelregel–stijl' });
      }
      // hoekstijlen aan de eindstijl van de langswand
      const xe = g.nx < 0 ? xs[0] : xs[xs.length - 1];
      for (const [y, d] of [[0, 1], [B, -1]]) for (const z of [400, H / 2, H - 400]) b.schroef({ pos: [xe + 22.5, y, z], dir: [0, d, 0], door: SD, ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'eindstijl–hoekstijl gevel' });
      // korte stijlen boven de bovenregel tot onder de eindspant, en een middenstijl onder de nok
      const yMid = B / 2 - 22.5;
      const boven = ys.filter((y) => Math.abs(y - yMid) >= 60 && Math.min(zu(y), zu(y + 45)) - H >= 120);
      for (const y of [...boven, yMid]) {
        const mid = Math.abs(y - yMid) < 0.5;
        const z0 = mid ? Ztop - SD : zu(y), z1 = mid ? Ztop - SD : zu(y + 45);
        const verschuif = [[0, 0, 0], [0, 0, 0], [0, 0, z1 - z0], [0, 0, z1 - z0]];
        b.deel({ naam: mid ? 'Gevelstijl onder de nok' : 'Gevelstijl boven', doorsnede: S, poly: [[xg, y, H], [xg + SD, y, H], [xg + SD, y, z0], [xg, y, z0]], n: [0, 1, 0], as: [0, 0, 1], lengte: Math.max(z0, z1) - H, hoekB: mid ? 0 : p.dakhelling, verschuif, opmerking: mid ? undefined : `bovenkant ${p.dakhelling}° schuin onder de spant` });
        b.schroef({ pos: [xg + SD / 2, y + 22.5, H - 45], dir: [0, 0, 1], door: 45, ontvang: 200, inslag: 70, type: 'konstruktionsskruv6', label: 'bovenregel–gevelstijl' });
        if (mid) b.schroef({ pos: [xg + SD / 2 + (g.nx < 0 ? 30 : -30), B / 2, Ztop], dir: [0, 0, -1], door: SD, ontvang: 300, inslag: 50, type: 'konstruktionsskruv6', label: 'nok–gevelstijl' });
      }
      b.eind();

      // ---- deur ----
      if (metDeur) {
        const A = assen(b, { o: [xBuiten, 0, 0], u: [0, 1, 0], v: [-g.nx, 0, 0] });   // v = naar binnen
        const z0 = 55, z1 = H - 48;
        const ua = dl + 1, ub = ua + deurBlad;                                      // kier 1 mm scharnierkant, 3 mm slotkant
        b.begin(`Kasdeur ${deurBlad} × ${Math.round(z1 - z0)}`, 'raamwerk 45 × 70 met Z-schoren, kanaalplaat 16 mm buiten op het raamwerk');
        const D = '45x70';
        for (const [u0, u1] of [[ua, ua + 70], [ub - 70, ub]]) A.blok('Deurstijl', D, [u0, 0, z0], [u1, 45, z1]);
        const zm = Math.round((z0 + z1) / 2 - 35);
        const regels = [[z0, z0 + 70], [zm, zm + 70], [z1 - 70, z1]];
        for (const [r0, r1] of regels) {
          A.blok('Deurregel', D, [ua + 70, 0, r0], [ub - 70, 45, r1], { opmerking: 'tussen de deurstijlen' });
          for (const [u, d] of [[ua, 1], [ub, -1]]) b.schroef({ paar: true, pos: A.p(u, 22.5, (r0 + r1) / 2), dir: A.d(d, 0, 0), door: 70, ontvang: deurBlad - 140, inslag: 60, type: 'konstruktionsskruv6', label: 'deurstijl–deurregel (+ lijm)' });
          b.lijm += 2;
        }
        for (let j = 0; j + 1 < regels.length; j++) {
          schoor(A, { naam: 'Deurschoor', maat: D, u0: ua + 70, v0: regels[j][1], u1: ub - 70, v1: regels[j + 1][0], vlak: 0 });
          const phi = Math.atan2(regels[j + 1][0] - regels[j][1], ub - ua - 140), dzS = (0.5 * 35) / Math.cos(phi);
          b.schroef({ pos: A.p(ua, 22.5, regels[j][1] + dzS), dir: A.d(1, 0, 0), door: 70, ontvang: 60, inslag: 50, type: 'konstruktionsskruv6', label: 'deurstijl–schoor' });
          b.schroef({ pos: A.p(ub, 22.5, regels[j + 1][0] - dzS), dir: A.d(-1, 0, 0), door: 70, ontvang: 60, inslag: 50, type: 'konstruktionsskruv6', label: 'deurstijl–schoor' });
        }
        const xp = xBuiten + g.nx * PLAAT;
        b.bekleding({ naam: 'Kanaalplaat deur', poly: [[xBuiten, ua, z0], [xBuiten, ub, z0], [xBuiten, ub, z1], [xBuiten, ua, z1]], n: [g.nx, 0, 0], as: [0, 1, 0], t: PLAAT, kleur: '#d9ecf2', doorzicht: 0.35, kg: ((ub - ua) * (z1 - z0) * 2.7) / 1e6 });
        for (const [r0, r1] of regels) b.beslag({ id: 'tgangjarn', pos: [xp, ua + 100, (r0 + r1) / 2], n: [g.nx, 0, 0], as: [0, 1, 0], draaias: [0, 0, 1], pen: [xp, ua, (r0 + r1) / 2], maat: [250, 35, 3], label: 'T-scharnier', toelichting: 'lang blad op de deurregel, kort blad op de deurstijl van de gevel' });
        b.beslag({ id: 'dorrgrepp', pos: [xBuiten + g.nx * 5, ub - 60, 1000], n: [g.nx, 0, 0], as: [0, 0, 1], maat: [150, 25, 4], label: 'deurgreep' });
        b.beslag({ id: 'overfallshake', pos: [xp, ub, 1150], n: [g.nx, 0, 0], as: [0, 1, 0], maat: [160, 40, 4], label: 'overvalsluiting', toelichting: 'met haak of hangslot' });
        b.eind();
      }
      // ---- beplating kopgevel ----
      const vlak = (pts) => b.bekleding({ naam: 'Kanaalplaat kopgevel', poly: pts.map(([y, z]) => [xBuiten, y, z]), n: [g.nx, 0, 0], as: [0, 1, 0], t: PLAAT, kleur: '#d9ecf2', doorzicht: 0.35, kg: 0 });
      if (metDeur) {
        vlak([[0, 0], [dl, 0], [dl, zt(dl)], [0, zt(0)]]);
        vlak([[dr, 0], [B, 0], [B, zt(B)], [dr, zt(dr)]]);
        vlak([[dl, H - 45], [dr, H - 45], [dr, zt(dr)], [B - yr, Ztop], [yr, Ztop], [dl, zt(dl)]]);
      } else {
        vlak([[0, 0], [B / 2, 0], [B / 2, Ztop], [yr, Ztop], [0, zt(0)]]);
        vlak([[B / 2, 0], [B, 0], [B, zt(B)], [B - yr, Ztop], [B / 2, Ztop]]);
      }
    }

    // ================= uitzetramen =================
    // punt in een dakvlak: s = afstand langs de helling vanaf de nok omlaag, h = loodrecht naar buiten
    const P = (rechts, x, s, h) => { const y = yr - s * ca - h * sa, z = Ztop - s * sa + h * ca; return [x, rechts ? B - y : y, z]; };
    const dS = (rechts) => [0, rechts ? ca : -ca, -sa], nD = (rechts) => [0, rechts ? sa : -sa, ca];
    const sEave = (yr + ovR) / ca;                         // nok → onderrand dakplaat
    const Lv = p.raamLengte, sT = 160, sB = sT + Lv;
    const ramen = { false: new Set(), true: new Set() };   // per dakvlak: indices van vakken met raam
    if (p.ramen > 0) {
      if (sB + 200 > yr / ca) b.aangepast(`Uitzetraam ${Lv} mm is te lang voor dit dakvlak: maak het korter.`);
      const binnen = Array.from({ length: nV - 2 }, (_, k) => k + 1);   // geen ramen in de eindvakken
      const kies = (n, offset) => { const uit = []; if (!binnen.length) return uit; for (let k = 0; k < n; k++) uit.push(binnen[Math.min(binnen.length - 1, Math.floor(((k + 0.5 + offset) * binnen.length) / n))]); return [...new Set(uit)]; };
      let n = p.ramen;
      if (n > binnen.length) { b.aangepast(`${n} uitzetramen per dakvlak passen niet (${binnen.length} vakken zonder eindvak): ${binnen.length} gebruikt.`); n = binnen.length; }
      for (const k of kies(n, 0)) ramen.false.add(k);
      if (p.ramenDak === 'beide') for (const k of kies(n, n < binnen.length ? 0.5 : 0)) ramen.true.add(k);
    }
    // ================= dak: spanten, nok, hanenbalken, dwarsverbindingen =================
    const spant = (x, rechts) => {
      const Y = (y) => (rechts ? B - y : y);
      const pts = [[0, H], [bS, H], [yr, zu(yr)], [yr, Ztop], [0, zt(0)]].map(([y, z]) => [x, Y(y), z]);
      b.deel({ naam: 'Dakspant', doorsnede: S, poly: rechts ? pts.reverse() : pts, n: [1, 0, 0], as: norm([0, rechts ? -ca : ca, sa]), lengte: yr / ca + 10, hoekA: p.dakhelling, hoekB: p.dakhelling, opmerking: `vogelbek ${bS} mm op de bovenregel, nokkant loodrecht (${p.dakhelling}°)` });
      // vogelbek: van bovenaf door de spant in bovenregel en stijl
      const yv = Y(bS / 2), dv = zt(bS / 2) - H;
      b.schroef({ pos: [x + 22.5, yv, zt(bS / 2)], dir: [0, 0, -1], door: dv, ontvang: 45 + 200, inslag: 60, type: kskr(dv + 60), label: 'spant–bovenregel' });
      b.hoekijzer({ c: [x === xs[0] ? x + 45 : x, Y(bS + 10), H], nA: [0, 0, 1], nB: [x === xs[0] ? 1 : -1, 0, 0], toelichting: 'stormanker spant op bovenregel' });
      // schuin in de nokbalk
      const yn = Y(yr - 40), dn = norm([0, rechts ? -1 : 1, -1]);
      b.schroef({ paar: true, pos: [x + 22.5, yn, zt(yr - 40)], dir: dn, door: 57, ontvang: 45, inslag: 40, type: 'konstruktionsskruv5', label: 'spant–nokbalk (schuin)' });
    };
    const nok = delen(0, L, 500);
    for (const [a2, c] of nok) b.blok({ naam: 'Nokbalk', doorsnede: S, min: [a2, yr, Ztop - SD], max: [c, yr + 45, Ztop], opmerking: nok.length > 1 ? 'stuik op het hart van een spant' : undefined });
    // hanenbalk: naast de spant, uiteinden mee onder de dakhelling
    const zc1 = Ztop - dV - 60, zc0 = zc1 - SD;
    const yt = (z) => yr - (Ztop - z) / ta;                 // bovenkant spant op hoogte z (links)
    const yuL = (z) => (z <= H ? bS : yr - (Ztop - dV - z) / ta);   // onderkant spant op hoogte z
    const tieEvery = 2;
    for (const [i, x] of xs.entries()) {
      const eind = i === 0 || i === xs.length - 1;
      b.begin(eind ? 'Eindspant' : 'Spant', 'twee dakspanten tegen de nokbalk' + (eind ? '' : ', hanenbalk ertussen'));
      spant(x, false); spant(x, true);
      // hanenbalk aan de kant zonder uitzetraam; zitten er aan beide kanten ramen, dan zakt hij tot onder de raveelregels
      const raamIn = (k) => ramen.false.has(k) || ramen.true.has(k);
      const kantH = !raamIn(i - 1) ? -1 : !raamIn(i) ? 1 : -1;
      const zLaag = Ztop - sB * sa - 95 * ca - 20;
      const hz1 = raamIn(i - 1) && raamIn(i) ? Math.min(zc1, zLaag) : zc1, hz0 = hz1 - SD;
      if (!eind && hz0 > H + 300) {
        const xh = kantH < 0 ? x - 45 : x + 45;
        const zc0 = hz0, zc1 = hz1;
        const poly = [[xh, yt(zc0), zc0], [xh, B - yt(zc0), zc0], [xh, B - yt(zc1), zc1], [xh, yt(zc1), zc1]];
        b.deel({ naam: 'Hanenbalk', doorsnede: S, poly, n: [1, 0, 0], as: [0, 1, 0], lengte: B - 2 * yt(zc0), hoekA: 90 - p.dakhelling, hoekB: 90 - p.dakhelling, opmerking: 'uiteinden evenwijdig aan de dakhelling' });
        for (const rechts of [false, true]) for (const dz of [-35, 35]) {
          const z = (zc0 + zc1) / 2 + dz, ym = (yt(z) + yuL(z)) / 2;
          b.bout({ pos: [kantH < 0 ? xh : xh + 45, rechts ? B - ym : ym, z], dir: [-kantH, 0, 0], klem: 90, d: 10, label: 'hanenbalk–spant' });
        }
      }
      b.eind();
      // dwarsverbinding (trekbalk) op de bovenregels, om het andere spant
      if (!eind && i % tieEvery === 0) {
        const xd = x + 45, top = H + SD;
        let pts;
        if (zt(0) >= top) pts = [[0, H], [B, H], [B, top], [0, top]];
        else { const y1 = yt(top); pts = [[0, H], [B, H], [B, zt(0)], [B - y1, top], [y1, top], [0, zt(0)]]; }
        b.deel({ naam: 'Dwarsverbinding', doorsnede: S, poly: pts.map(([y, z]) => [xd, y, z]), n: [1, 0, 0], as: [0, 1, 0], lengte: B, opmerking: 'op de bovenregels, naast de spant; uiteinden gelijk met de buitenkant' });
        for (const rechts of [false, true]) {
          for (const [y, z] of [[60, H + 60], [110, H + 110]]) b.bout({ pos: [xd + 45, rechts ? B - y : y, z], dir: [-1, 0, 0], klem: 90, d: 10, label: 'dwarsverbinding–spant' });
          const yy = rechts ? B - 72.5 : 72.5, ztop = Math.min(top, zt(72.5));
          b.schroef({ pos: [xd + 22.5, yy, ztop], dir: [0, 0, -1], door: ztop - H, ontvang: 45, inslag: 40, type: kskr(ztop - H + 40), label: 'dwarsverbinding–bovenregel' });
        }
      }
    }

    let nRamen = 0;
    for (const rechts of [false, true]) for (const k of ramen[rechts]) {
      if (sB + 200 > yr / ca) continue;
      nRamen++;
      const x0 = xs[k], x1 = xs[k + 1], xa = x0 + 22.5 + 2, xb = x1 + 22.5 - 2;
      // raveelregels tussen de spanten (bovenkant gelijk met de spanten)
      for (const [naam, s0] of [['Raveelregel boven', sT - 24], ['Raveelregel onder', sB - 45]]) {
        b.deel({ naam, doorsnede: '45x95', poly: [P(rechts, x0 + 45, s0, 0), P(rechts, x1, s0, 0), P(rechts, x1, s0, -95), P(rechts, x0 + 45, s0, -95)], n: dS(rechts), as: [1, 0, 0], lengte: x1 - x0 - 45 });
        for (const [xf, d] of [[x0, 1], [x1 + 45, -1]]) b.schroef({ paar: true, pos: P(rechts, xf, s0 + 22.5, -47.5), dir: [d, 0, 0], door: 45, ontvang: 95, inslag: 60, type: 'konstruktionsskruv5', label: 'spant–raveelregel' });
      }
      // vaste kopregel boven het raam (scharnierkant)
      b.deel({ naam: 'Kopregel uitzetraam', doorsnede: '45x45', poly: [P(rechts, xa, sT - 48, 0), P(rechts, xb, sT - 48, 0), P(rechts, xb, sT - 3, 0), P(rechts, xa, sT - 3, 0)], n: nD(rechts), as: [1, 0, 0], lengte: xb - xa });
      for (const xc of [x0 + 22.5, x1 + 22.5]) b.schroef({ pos: P(rechts, xc + (xc < (xa + xb) / 2 ? 8 : -8), sT - 25.5, 45), dir: nD(rechts).map((v) => -v), door: 45, ontvang: SD, inslag: 60, type: 'konstruktionsskruv5', label: 'kopregel–spant' });
      b.schroef({ pos: P(rechts, (xa + xb) / 2, sT - 14, 45), dir: nD(rechts).map((v) => -v), door: 45, ontvang: 95, inslag: 40, type: 'konstruktionsskruv5', label: 'kopregel–raveelregel' });
      // raam: kader 45 × 45, kanaalplaat erop
      b.begin(`Uitzetraam ${Math.round(xb - xa)} × ${Lv}`, 'kader 45 × 45 met kanaalplaat 16 mm, scharnieren aan de kopregel, opener aan de onderregel');
      b.deel({ naam: 'Raamstijl', doorsnede: '45x45', poly: [P(rechts, xa, sT, 0), P(rechts, xa + 45, sT, 0), P(rechts, xa + 45, sB, 0), P(rechts, xa, sB, 0)], n: nD(rechts), as: dS(rechts), lengte: Lv });
      b.deel({ naam: 'Raamstijl', doorsnede: '45x45', poly: [P(rechts, xb - 45, sT, 0), P(rechts, xb, sT, 0), P(rechts, xb, sB, 0), P(rechts, xb - 45, sB, 0)], n: nD(rechts), as: dS(rechts), lengte: Lv });
      for (const [naam, s0] of [['Raamregel boven', sT], ['Raamregel onder', sB - 45]]) {
        b.deel({ naam, doorsnede: '45x45', poly: [P(rechts, xa + 45, s0, 0), P(rechts, xb - 45, s0, 0), P(rechts, xb - 45, s0 + 45, 0), P(rechts, xa + 45, s0 + 45, 0)], n: nD(rechts), as: [1, 0, 0], lengte: xb - xa - 90 });
        for (const [xf, d] of [[xa, 1], [xb, -1]]) b.schroef({ pos: P(rechts, xf, s0 + 22.5, 22.5), dir: [d, 0, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'raamstijl–raamregel (+ lijm)' });
        b.lijm += 2;
      }
      b.bekleding({ naam: 'Kanaalplaat uitzetraam', poly: [P(rechts, xa, sT, 45), P(rechts, xb, sT, 45), P(rechts, xb, sB + 10, 45), P(rechts, xa, sB + 10, 45)], n: nD(rechts), as: [1, 0, 0], t: PLAAT, kleur: '#d9ecf2', doorzicht: 0.35, kg: 0 });
      for (const xh of [xa + 120, xb - 120]) b.beslag({ id: 'fonstergangjarn', pos: P(rechts, xh, sT + 25, 45), n: nD(rechts), as: dS(rechts), draaias: [1, 0, 0], pen: P(rechts, xh, sT - 1.5, 45), maat: [90, 30, 2], label: 'raamscharnier', toelichting: 'kort blad op de vaste kopregel' });
      if (p.opener === 'automatisch') b.beslag({ id: 'raamopener', pos: P(rechts, (xa + xb) / 2, sB - 45, 22.5), n: dS(rechts).map((v) => -v), as: [1, 0, 0], maat: [120, 40, 30], label: 'automatische raamuitzetter', toelichting: 'cilinder op de onderste raveelregel, arm aan de raamregel' });
      else b.beslag({ id: 'stormhake', pos: P(rechts, (xa + xb) / 2, sB - 45, 22.5), n: dS(rechts).map((v) => -v), as: [1, 0, 0], maat: [250, 20, 4], label: 'raamuitzetter (stormhaak)', toelichting: 'op de raamregel, oog op de onderste raveelregel' });
      b.eind();
    }

    // ================= dakplaten en wandplaten (kanaalplaat) =================
    let m2 = 0, profiel = 0;
    const plaat = (naam, poly, n, as) => {
      b.bekleding({ naam, poly, n, as, t: PLAAT, kleur: '#d9ecf2', doorzicht: 0.35, kg: 0 });
      // oppervlak van een vlakke veelhoek
      let A2 = [0, 0, 0];
      for (let q = 0; q < poly.length; q++) { const u = poly[q], v = poly[(q + 1) % poly.length]; A2 = [A2[0] + u[1] * v[2] - u[2] * v[1], A2[1] + u[2] * v[0] - u[0] * v[2], A2[2] + u[0] * v[1] - u[1] * v[0]]; }
      m2 += Math.hypot(...A2) / 2 / 1e6;
    };
    for (const rechts of [false, true]) {
      for (let k = 0; k < nV; k++) {
        const xa = k === 0 ? -PLAAT : cs[k], xb = k === nV - 1 ? L + PLAAT : cs[k + 1];
        const stukken = ramen[rechts].has(k) && sB + 200 <= yr / ca ? [[0, sT - 48], [sB + 2, sEave]] : [[0, sEave]];
        for (const [s0, s1] of stukken) plaat('Kanaalplaat dak', [P(rechts, xa, s0, 0), P(rechts, xb, s0, 0), P(rechts, xb, s1, 0), P(rechts, xa, s1, 0)], nD(rechts), [1, 0, 0]);
        profiel += sEave / 1000;
      }
      // langswand
      const yW = rechts ? B : 0;
      for (let k = 0; k < nV; k++) {
        const xa = k === 0 ? -PLAAT : cs[k], xb = k === nV - 1 ? L + PLAAT : cs[k + 1];
        plaat('Kanaalplaat wand', [[xa, yW, 0], [xb, yW, 0], [xb, yW, zt(0)], [xa, yW, zt(0)]], [0, rechts ? 1 : -1, 0], [1, 0, 0]);
        profiel += zt(0) / 1000;
      }
    }
    // kopgevels (oppervlak, de vlakken zelf staan hierboven)
    const gevelM2 = 2 * (B * H + (B / 2) * (Ztop - H)) / 1e6;
    m2 += gevelM2;
    profiel += 2 * (B + 2 * (yr / ca)) / 1000 + 2 * 2 * L / 1000;
    b.bekleding({ naam: 'Nokprofiel', poly: [[-PLAAT, yr - 60, Ztop + PLAAT], [L + PLAAT, yr - 60, Ztop + PLAAT], [L + PLAAT, B - yr + 60, Ztop + PLAAT], [-PLAAT, B - yr + 60, Ztop + PLAAT]], n: [0, 0, 1], as: [1, 0, 0], t: 6, kleur: '#b9bdc1', kg: 0 });
    b.artikel('kanaalplaat16', Math.ceil(m2 * 1.1), `${m2.toFixed(1).replace('.', ',')} m² dak, wanden en gevels + 10 % snijverlies (platen 1000/1050 breed)`);
    b.artikel('kanaalprofiel', Math.ceil(profiel), 'H-profielen op elke naad, U-profielen + anti-stoftape aan de randen');
    b.artikel('nokprofiel', Math.ceil(L / 1000 + 0.2), 'over de hele nok');
    b.artikel('plaatschroef', Math.ceil((m2 * 6) / 100), '± 6 schroeven per m², gat 2 mm groter voorboren (uitzetten)');

    // ================= sterkte =================
    const sk = +p.sneeuw * 1e-3, q = (sk * ca + 0.15e-3) * hoh;
    b.buiging({ naam: `Dakspant 45 × 145 om de ${Math.round(hoh)} mm (sneeuw ${String(p.sneeuw).replace('.', ',')} kN/m²)`, L: yr / ca, t: SD, w: 45, n: 1, P: 0.625 * q * (yr / ca) });
    if (hoh > 1050) b.melding('let op', `Spanten om de ${Math.round(hoh)} mm: kanaalplaat 16 mm overspant dat bij sneeuw nauwelijks. Kies ≤ 1000 mm.`);

    // ================= afwerking, maten, info =================
    for (const d of b.delen) if (d.soort !== 'bekleding') d.afwerkFactor = 1;
    b.maat('voor', [0, 0, 0], [0, B, 0], 'h', 'onder', 0);
    b.maat('voor', [0, 0, 0], [0, 0, H], 'v', 'links', 0);
    b.maat('voor', [0, B, 0], [0, B, Ztop], 'v', 'rechts', 0);
    b.maat('zij', [0, 0, 0], [L, 0, 0], 'h', 'onder', 0);
    for (let k = 1; k < xs.length; k++) b.maat('boven', [cs[k - 1], -150, 0], [cs[k], -150, 0], 'h', 'onder', 0);
    b.tekst('voor', [0, B * 0.25, (H + Ztop) / 2 + 150], `${p.dakhelling}°`);
    const vloer = (L * B) / 1e6, raamM2 = (nRamen * (Lv * (hoh - 4))) / 1e6;
    b.infoRegel('Buitenmaat', `${Math.round(L)} × ${Math.round(B)} mm, nok ${Math.round(Ztop + PLAAT)} mm, wand ${H} mm`);
    b.infoRegel('Spanten', `${xs.length} × om de ${Math.round(hoh)} mm, 45 × 145, hanenbalken en ${xs.filter((_, i) => i > 0 && i < xs.length - 1 && i % tieEvery === 0).length} dwarsverbindingen`);
    b.infoRegel('Beplating', `kanaalplaat 16 mm, ± ${m2.toFixed(1).replace('.', ',')} m²`);
    b.infoRegel('Uitzetramen', nRamen ? `${nRamen} × ${Math.round(hoh - 4)} × ${Lv} mm (${raamM2.toFixed(1).replace('.', ',')} m² = ${Math.round((raamM2 / vloer) * 100)} % van de vloer), ${p.opener === 'automatisch' ? 'automatische openers' : 'stormhaken'}` : 'geen');
    if (nRamen && raamM2 / vloer < 0.1) b.melding('info', `Ventilatie: de uitzetramen zijn samen ${Math.round((raamM2 / vloer) * 100)} % van het vloeroppervlak. Voor een koele kas in de zomer is ± 15–20 % gangbaar (ramen + deuren open).`);
    b.melding('info', 'Fundering: zet de voetregels op een betonband, stoeptegels op zandbed of een houten fundering van geïmpregneerde balken, waterpas en haaks (diagonalen gelijk), en veranker ze met grondankers. Kas op een open plek, nok bij voorkeur oost-west.');
    b.melding('info', 'Kanaalplaat: UV-zijde naar buiten, kanalen in de afloop (verticaal); bovenkant dichtplakken met anti-stoftape, onderkant met geperforeerde tape. Gaten 2 mm groter voorboren.');

    b.stap('Leg de fundering waterpas en haaks. Maak de langswanden plat op de grond: voet- en bovenregel, stijlen op elk spant, windschoren in de eindvakken. Zet ze overeind en veranker de voetregels.');
    b.stap('Maak de kopgevels: voet- en bovenregel, gevelstijlen, deurstijlen. Zet ze tussen de langswanden en schroef de hoekstijlen aan de eindstijlen.');
    b.stap('Zet de nokbalk tijdelijk op twee stempels. Plaats per spant de twee dakspanten (vogelbek op de bovenregel, schuin in de nok geschroefd) met stormankers, en bout de hanenbalken eraan.');
    b.stap('Bout de dwarsverbindingen op de bovenregels naast de spanten. Zet de korte gevelstijlen en de middenstijl onder de nok.');
    if (nRamen) b.stap('Uitzetramen: zet de raveelregels tussen de spanten, de vaste kopregel erboven, en maak het raamkader 45 × 45 met kanaalplaat. Hang het raam met twee raamscharnieren aan de kopregel en monteer de ' + (p.opener === 'automatisch' ? 'automatische opener.' : 'stormhaak.'));
    b.stap('Beplaat wanden, gevels en dak met kanaalplaat 16 mm: H-profielen op de naden boven de stijlen en spanten, U-profielen aan de randen, nokprofiel erover.');
    b.stap(`Maak de deur${p.deuren === 'beide' ? 'en' : ''}: raamwerk 45 × 70 met Z-schoren, kanaalplaat erop; hang met drie T-scharnieren en zet greep en overvalsluiting erop.`);
  },
};
