// Tuin, deel 2: zandbak, spaljé (plantenscherm), insectenhotel, kano-/kajakrek.
import { rad, norm, knip } from '../kern/geo.js';
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { druiprand, dakbeschot, dakbedekking } from '../bouwstenen/dak.js';
import { binnen as binnenDeel } from '../kern/geo.js';
import { afwerkingParameter, bevMatParameter, houtsoortParameter } from '../bouwstenen/parameters.js';
import { assen, schuinVlak } from '../bouwstenen/basis.js';
import { deksel, greepgat } from '../bouwstenen/deksel.js';

const MAT = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};
const matParam = houtsoortParameter(MAT);
const bevParam = bevMatParameter('varmforzinkad');

// ===================================================================== zandbak
export const zandbak = { // #32
  id: 'zandbak', naam: 'Zandbak met zitrand en deksel', sv: 'Sandlåda med lock', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Zandbak van terrasplanken met hoekpalen, een brede zitrand met verstekhoeken en een deksel in twee helften (houdt katten en bladeren buiten).',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 2400, stap: 10, standaard: 1500 },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 2000, stap: 10, standaard: 1500 },
    { id: 'rijen', label: 'Plankrijen (hoogte)', groep: 'Afmetingen', type: 'getal', min: 2, max: 4, stap: 1, standaard: 2, hint: '145 mm per rij' },
    { id: 'deksel', label: 'Deksel', groep: 'Afmetingen', type: 'vink', standaard: true },
    matParam, bevParam,
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const X = p.lengte / 2, Y = p.breedte / 2, t = 28, w = 145, Hw = p.rijen * w;
    const pl = '28x145', paal = '45x45';
    // wanden
    for (let r = 0; r < p.rijen; r++) {
      const z0 = r * w, zc = z0 + w / 2;
      for (const s of [1, -1]) {
        const y0 = s > 0 ? Y - t : -Y;
        b.blok({ naam: 'Wandplank lang', doorsnede: pl, min: [-X, y0, z0], max: [X, y0 + t, z0 + w] });
        const x0 = s > 0 ? X - t : -X;
        b.blok({ naam: 'Wandplank kort', doorsnede: pl, min: [x0, -Y + t, z0], max: [x0 + t, Y - t, z0 + w] });
        for (const sx of [1, -1]) for (const dz of [-35, 35]) {
          b.schroef({ pos: [sx * (X - t - 22.5), s * Y, zc + dz], dir: [0, -s, 0], door: t, ontvang: 45, type: 'trallskruv', label: 'wand lang–hoekpaal' });
          b.schroef({ pos: [s * X, sx * (Y - t - 22.5), zc + dz], dir: [-s, 0, 0], door: t, ontvang: 45, type: 'trallskruv', label: 'wand kort–hoekpaal' });
        }
      }
    }
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? X - t - 45 : -X + t, y0 = sy > 0 ? Y - t - 45 : -Y + t;
      b.blok({ naam: 'Hoekpaal', doorsnede: paal, min: [x0, y0, 0], max: [x0 + 45, y0 + 45, Hw] });
    }
    // zitrand met verstekhoeken (20 mm overstek naar buiten)
    const ov = 20, Xo = X + ov, Yo = Y + ov, Xi = Xo - w, Yi = Yo - w;
    const rand = (naam, pts, as, L) => b.deel({ naam, doorsnede: pl, poly: pts.map(([x, y]) => [x, y, Hw]), n: [0, 0, 1], as, lengte: L, hoekA: 45, hoekB: 45, opmerking: 'verstek 45°, randen afronden' });
    rand('Zitrand lang', [[-Xo, -Yo], [Xo, -Yo], [Xi, -Yi], [-Xi, -Yi]], [1, 0, 0], 2 * Xo);
    rand('Zitrand lang', [[-Xi, Yi], [Xi, Yi], [Xo, Yo], [-Xo, Yo]], [1, 0, 0], 2 * Xo);
    rand('Zitrand kort', [[-Xo, -Yo], [-Xi, -Yi], [-Xi, Yi], [-Xo, Yo]], [0, 1, 0], 2 * Yo);
    rand('Zitrand kort', [[Xo, -Yo], [Xo, Yo], [Xi, Yi], [Xi, -Yi]], [0, 1, 0], 2 * Yo);
    // hoekbalkjes 45 × 45 binnen langs de bovenkant van de wanden (tussen de hoekpalen): de zitrand wordt van onderaf
    // door het balkje geschroefd – geen schroef van boven in de zitting en geen lange schroef door de wandplank
    const nx = Math.max(2, Math.round(2 * X / 400)), ny = Math.max(2, Math.round(2 * Y / 400));
    for (const s of [1, -1]) {
      const yb = s > 0 ? Y - t - 45 : -Y + t, xb = s > 0 ? X - t - 45 : -X + t;
      b.blok({ naam: 'Hoekbalkje lang', doorsnede: paal, min: [-X + t + 45, yb, Hw - 45], max: [X - t - 45, yb + 45, Hw], opmerking: 'binnen tegen de bovenste wandplank, bovenkant gelijk; lijmen en schroeven' });
      b.blok({ naam: 'Hoekbalkje kort', doorsnede: paal, min: [xb, -Y + t + 45, Hw - 45], max: [xb + 45, Y - t - 45, Hw], opmerking: 'binnen tegen de bovenste wandplank, bovenkant gelijk; lijmen en schroeven' });
      const xs = Array.from({ length: nx + 1 }, (_, i) => -X + 120 + (i * (2 * X - 240)) / nx), ys = Array.from({ length: ny + 1 }, (_, i) => -Y + 120 + (i * (2 * Y - 240)) / ny);
      for (const x of xs) {
        b.schroef({ pos: [x, s * (Y - t - 22.5), Hw - 45], dir: [0, 0, 1], door: 45, ontvang: t, inslag: 20, type: 'trallskruv', label: 'zitrand–hoekbalkje (van onderaf, + lijm)' });
        b.schroef({ pos: [x + 40, s * (Y - t - 45), Hw - 22.5], dir: [0, s, 0], door: 45, ontvang: t, inslag: 20, type: 'trallskruv', label: 'hoekbalkje–wand (+ lijm)' });
      }
      for (const y of ys) {
        b.schroef({ pos: [s * (X - t - 22.5), y, Hw - 45], dir: [0, 0, 1], door: 45, ontvang: t, inslag: 20, type: 'trallskruv', label: 'zitrand–hoekbalkje (van onderaf, + lijm)' });
        b.schroef({ pos: [s * (X - t - 45), y + 40, Hw - 22.5], dir: [s, 0, 0], door: 45, ontvang: t, inslag: 20, type: 'trallskruv', label: 'hoekbalkje–wand (+ lijm)' });
      }
    }
    b.lijmen(8);
    // deksel: twee helften, planken over de breedte op twee klampen
    if (p.deksel) {
      const lp = '34x145', g = 5, zD = Hw + t;
      const A = assen(b, { u: [0, 1, 0], v: [1, 0, 0] });   // u langs de planken (y), v over de breedte van het deksel (x)
      for (const s of [-1, 1]) {
        // deksel ligt op de zitrand maar laat aan de kopse kanten 60 mm rand vrij: zo ligt ook de buitenste
        // plank nog over de klampen (die binnen de rand vallen) en is elke plank vastgeschroefd
        const Xd = Xi + Math.max(0, w - 60);
        const xa = s < 0 ? -Xd : 3, xb = s < 0 ? -3 : Xd;
        const pls = s < 0 ? verdeelPlanken(xa, xb, 145, g, 70) : verdeelPlanken(xa, xb, 145, g, 70).map((q) => ({ a0: xa + xb - q.a1, a1: xa + xb - q.a0, rip: q.rip }));
        const cy = [-(Yi - 70), Yi - 70];
        const kx0 = s < 0 ? -Xi + 15 : 20, kx1 = s < 0 ? -20 : Xi - 15;
        // klampen plat (28 × 70) onder de planken, binnen de zitrand; planken van onderaf door de klampen geschroefd
        b.begin('Dekselhelft', 'planken op twee klampen (van onderaf geschroefd); de klampen vallen binnen de zitrand');
        const { t: tl } = deksel(A, { maat: lp, s: [-Yo, Yo], planken: pls, vlak: zD, klampen: cy.map((c) => c - 35), kv: [kx0, kx1], klampMaat: '28x70', plat: true, buiten: true });
        // greepgat midden in de binnenste plank (bij de naad tussen de helften): de helft in balans optillen
        const qi = pls.reduce((a, q) => (Math.abs(q.a0 + q.a1) < Math.abs(a.a0 + a.a1) ? q : a));
        greepgat(A, { pos: [0, (qi.a0 + qi.a1) / 2, zD + tl], L: tl });
        b.eind();
        b.buiging({ naam: 'Dekselplank (kind van 25 kg zit erop)', L: 2 * Yi + w, t: tl, w: Math.min(...pls.map((q) => q.a1 - q.a0)), n: 1, P: 250 });
      }
      b.infoRegel('Deksel', 'twee losse helften met elk een greepgat; de klampen vallen binnen de zitrand zodat het deksel niet verschuift');
      b.melding('info', 'Het deksel is een afdekking, geen speelvloer: niet op staan of springen.');
    }
    b.buiging({ naam: 'Zitrand (volwassene zit erop)', L: 2 * Xi, t: w, w: t, n: 1, P: 100 });
    b.melding('info', 'Leg worteldoek (markduk) onder het zand: onkruid blijft weg en water loopt weg. Vul met speelzand (± ' + Math.round((2 * X - 2 * t) * (2 * Y - 2 * t) * (Hw - 50) * 1e-9 * 1000) + ' liter).');
    b.maat('voor', [-Xo, 0, Hw + t], [Xo, 0, Hw + t], 'h', 'boven', 0);
    b.maat('voor', [-Xo, 0, 0], [-Xo, 0, Hw + t], 'v', 'links', 0);
    b.maat('zij', [0, -Yo, Hw + t], [0, Yo, Hw + t], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${2 * Xo} × ${2 * Yo} × ${Hw + t + (p.deksel ? t : 0)} mm`);
    b.stap('Zaag wandplanken, hoekpalen en zitrandstukken (verstek 45° op de afkortzaag – zaag een proefhoek).');
    b.stap('Schroef de lange wandplanken op de hoekpalen, daarna de korte wanden ertussen. Controleer de diagonalen.');
    b.stap('Graaf de bak 3–5 cm in, leg worteldoek en zet de bak waterpas.');
    b.stap('Schroef de zitrand op wanden en palen (verstekken eerst passen), rond alle randen af en schuur splintervrij.');
    if (p.deksel) b.stap('Bouw de twee dekselhelften: planken op twee klampen (klampen binnen de zitrand), van onderaf door de klampen geschroefd: geen schroefkoppen bovenop. Randen afronden.');
  },
};

// ===================================================================== spaljé
export const spalje = { // #36
  id: 'spalje', naam: 'Spaljé / plantenscherm', sv: 'Spaljé', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Scherm met ruitvormig latwerk tussen twee palen, met afdekregel. Voor klimplanten of als zichtscherm.',
  parameters: [
    { id: 'breedte', label: 'Breedte (palen buitenkant)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1800, stap: 10, standaard: 1200 },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 2000, stap: 10, standaard: 1800 },
    { id: 'ruit', label: 'Afstand latten', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 250, stap: 10, standaard: 150, hint: 'hart-op-hart, haaks op de latten' },
    matParam, bevParam,
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const X = p.breedte / 2, H = p.hoogte, paal = '95x95', pw = 95, regel = '45x70', lat = '28x45';
    const pf = -pw / 2;                                    // voorkant palen; regels en latwerk daar gelijk mee
    const hb = 100;                                        // onderregel vrij van de grond
    const zOnder = hb, zBoven = H - 45;                    // onderregel z [hb, hb+45], bovenregel z [H-45, H]
    for (const s of [1, -1]) {
      const x0 = s > 0 ? X - pw : -X;
      b.blok({ naam: 'Paal', doorsnede: paal, min: [x0, -pw / 2, 0], max: [x0 + pw, pw / 2, H] });
    }
    // regels (70 in de diepte, 45 hoog) tussen de palen, voorkant gelijk met de palen
    for (const [naam, z0] of [['Onderregel', zOnder], ['Bovenregel', zBoven]]) {
      b.blok({ naam, doorsnede: regel, min: [-X + pw, pf, z0], max: [X - pw, pf + 70, z0 + 45] });
      for (const s of [1, -1]) for (const dy of [15, 55]) b.schroef({ pos: [s * X, pf + dy, z0 + 22.5], dir: [-s, 0, 0], door: pw, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'paal–regel' });
    }
    // afdekregel op de palen (dekt ook het latwerk af)
    const yAf0 = pf - 84 - 10, yAf1 = yAf0 + 145;                // steekt 10 mm voor de afdeklijst uit
    b.blok({ naam: 'Afdekregel', doorsnede: '45x145', min: [-X - 30, yAf0, H], max: [X + 30, yAf1, H + 45], opmerking: 'kopse kanten schuin afzagen, bovenkant afronden' });
    for (const s of [1, -1]) for (const dy of [-35, -8]) b.schroef({ pos: [s * (X - pw / 2), dy, H + 45], dir: [0, 0, -1], door: 45, ontvang: 200, inslag: 70, type: 'konstruktionsskruv6', label: 'afdekregel–paal' });
    // latwerk: twee lagen diagonale latten vóór het frame; latten lopen 25 mm over palen en regels door
    const xa = -X + pw - 25, xb = X - pw + 25, za = zOnder + 20, zb = zBoven + 25;
    const rechthoek = [[xa, za], [xb, za], [xb, zb], [xa, zb]];
    const d = p.ruit, half = 22.5;
    const lagen = [{ y0: pf - 28, richting: [1, 1] }, { y0: pf - 56, richting: [1, -1] }];
    const middens = [], laag2 = [];
    const binnen = (x, z) => x >= xa - 0.1 && x <= xb + 0.1 && z >= za - 0.1 && z <= zb + 0.1;
    for (const [li, laag] of lagen.entries()) {
      const r = norm([laag.richting[0], 0, laag.richting[1]]);
      const dir2 = [laag.richting[0] / Math.SQRT2, laag.richting[1] / Math.SQRT2];
      const nrm = [laag.richting[1] / Math.SQRT2, -laag.richting[0] / Math.SQRT2];   // haaks op de lat (2D: x, z)
      const proj = rechthoek.map((q) => nrm[0] * q[0] + nrm[1] * q[1]);
      const cMin = Math.min(...proj), cMax = Math.max(...proj);
      const lijst = [];
      for (let c = Math.ceil(cMin / d) * d; c <= cMax; c += d) {
        let poly = knip(rechthoek, nrm, c + half);
        poly = knip(poly, [-nrm[0], -nrm[1]], -(c - half));
        if (poly.length < 3) continue;
        const langs = poly.map((q) => q[0] * dir2[0] + q[1] * dir2[1]);
        const L = Math.max(...langs) - Math.min(...langs);
        if (L < 120) continue;
        const deel = b.deel({ naam: 'Lat latwerk', doorsnede: lat, poly: poly.map(([x, z]) => [x, laag.y0, z]), n: [0, 1, 0], as: r, lengte: L, hoekA: 45, hoekB: 45, opmerking: 'uiteinden 45°' });
        if (li === 1) laag2.push({ deel, poly });
        lijst.push({ c });
        if (li === 0) {
          // middellijn binnen de rechthoek: uiteinden op palen/regels vastzetten
          // hoekstukjes: de middellijn kan buiten de rechthoek vallen; neem dan het midden van het stukje zelf
          const cm = proj.length && poly.reduce((s2, q) => s2 + q[0] * nrm[0] + q[1] * nrm[1], 0) / poly.length;
          const cc = Math.abs(cm - c) > 1 ? cm : c;
          const P = (l) => [cc * nrm[0] + l * dir2[0], cc * nrm[1] + l * dir2[1]];
          const ls = [];
          for (let l = -5000; l <= 5000; l += 2) { const [x, z] = P(l); if (binnen(x, z)) ls.push(l); }
          if (!ls.length) continue;
          for (const l of [ls[0] + 14, ls[ls.length - 1] - 14]) {
            const [x, z] = P(l);
            const opFrame = x < -X + pw - 2 || x > X - pw + 2 || z < zOnder + 43 || z > zBoven + 2;
            if (opFrame) b.schroef({ vanAchter: true, pos: [x, laag.y0, z], dir: [0, 1, 0], door: 28, ontvang: 45, inslag: 20, type: 'trallskruv', label: 'lat–frame' });
          }
        }
      }
      middens.push(lijst);
    }
    // tweede laag op de kruispunten vastzetten
    let kruis = 0;
    const [A, B2] = middens;
    const n1 = [1 / Math.SQRT2, -1 / Math.SQRT2], n2 = [-1 / Math.SQRT2, -1 / Math.SQRT2];
    const det = n1[0] * n2[1] - n1[1] * n2[0];
    for (const a of A) for (const bb of B2) {
      const x = (a.c * n2[1] - n1[1] * bb.c) / det, z = (n1[0] * bb.c - a.c * n2[0]) / det;
      if (x > xa + 10 && x < xb - 10 && z > za + 10 && z < zb - 10) { b.schroef({ vanAchter: true, pos: [x, pf - 56, z], dir: [0, 1, 0], door: 28, ontvang: 28, inslag: 18, type: 'trallskruv', label: 'lat–lat (kruispunt)' }); kruis++; }
    }
    // hoekstukjes van de tweede laag zonder kruispunt: vastzetten waar ze over een lat van de eerste laag liggen
    for (const { deel, poly } of laag2) {
      const heeft = b.bevestiging.some((f) => f.pos && binnenDeel(deel, [f.pos[0], f.pos[1] + 1, f.pos[2]]));
      if (heeft) continue;
      const cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cz = poly.reduce((a, q) => a + q[1], 0) / poly.length;
      const kand = [[cx, cz]];
      const xs2 = poly.map((q) => q[0]), zs2 = poly.map((q) => q[1]);
      for (let x = Math.min(...xs2) + 8; x < Math.max(...xs2) - 8; x += 8) for (let z = Math.min(...zs2) + 8; z < Math.max(...zs2) - 8; z += 8) kand.push([x, z]);
      const p1 = kand.find(([x, z]) => binnenDeel(deel, [x, pf - 56 + 14, z], -6) && b.delen.some((e) => e !== deel && e.naam === 'Lat latwerk' && binnenDeel(e, [x, pf - 28 + 14, z], -6)));   // ≥ 6 mm van de randen
      if (p1) b.schroef({ vanAchter: true, pos: [p1[0], pf - 56, p1[1]], dir: [0, 1, 0], door: 28, ontvang: 28, inslag: 18, type: 'trallskruv', label: 'lat–lat (hoekstukje)' });
      else b.verwijder(deel);   // ligt nergens op: weglaten (klein hoekje blijft open)
    }
    // afdeklijst rondom over de latuiteinden (verstek op de hoeken): een strakke rand zoals bij een gekocht spalier
    {
      const yl = pf - 84, o0 = [xa - 10, za - 10, xb + 10, zb + 10], i0 = [xa + 35, za + 35, xb - 35, zb - 35];
      const stuk = (naam, pts, as, L) => b.deel({ naam, doorsnede: lat, poly: pts.map(([x, z]) => [x, yl, z]), n: [0, 1, 0], as, lengte: L, hoekA: 45, hoekB: 45, opmerking: 'verstek 45°, dekt de latuiteinden af' });
      stuk('Afdeklijst onder', [[o0[0], o0[1]], [o0[2], o0[1]], [i0[2], i0[1]], [i0[0], i0[1]]], [1, 0, 0], o0[2] - o0[0]);
      stuk('Afdeklijst boven', [[i0[0], i0[3]], [i0[2], i0[3]], [o0[2], o0[3]], [o0[0], o0[3]]], [1, 0, 0], o0[2] - o0[0]);
      stuk('Afdeklijst zijkant', [[o0[0], o0[1]], [i0[0], i0[1]], [i0[0], i0[3]], [o0[0], o0[3]]], [0, 0, 1], o0[3] - o0[1]);
      stuk('Afdeklijst zijkant', [[o0[2], o0[1]], [o0[2], o0[3]], [i0[2], i0[3]], [i0[2], i0[1]]], [0, 0, 1], o0[3] - o0[1]);
      // RVS-schroeven verzonken door lijst en beide latlagen in palen en regels (om de ± 400 mm)
      // schroefplek: waar beide latlagen onder de lijst liggen (niet in een ruitopening)
      const latten = b.delen.filter((e) => e.naam === 'Lat latwerk');
      const opLat = (x, z) => [pf - 42, pf - 14].every((y) => latten.some((e) => binnenDeel(e, [x, y, z], -4)));
      // zoek in de strook onder de lijst (2D) een plek boven een kruispunt van beide lagen, dicht bij het doel
      const zoekPlek = (x, z, as) => {
        const band = as === 'x' ? (z < (za + zb) / 2 ? [za - 2, za + 27, zOnder + 4, zOnder + 41] : [zb - 27, zb + 2, zBoven + 4, zBoven + 41]) : [0, 0, 0, 0];
        for (let k = 0; k < 260; k += 3) for (const sg of [1, -1]) for (let t = -10; t <= 10; t += 2) {
          const q = as === 'x' ? [x + sg * k, z + t] : [x + t, z + sg * k];
          if (as === 'x' && (q[1] < Math.max(band[0], band[2]) || q[1] > Math.min(band[1], band[3]))) continue;
          if (opLat(...q)) return q;
        }
        return null;
      };
      for (const s2 of [1, -1]) { const n = Math.max(2, Math.round((zb - za) / 400)); for (let i = 0; i <= n; i++) { const q = zoekPlek(s2 * (X - pw + 2), za + 40 + (i * (zb - za - 80)) / n, 'z'); if (q) b.schroef({ pos: [q[0], yl, q[1]], dir: [0, 1, 0], door: 84, ontvang: pw, inslag: 25, type: 'trallskruv', label: 'afdeklijst–paal (RVS, verzonken)' }); } }
      // plus RVS-nagels + buitenlijm op het latwerk, om de ± 250 mm (houdt de lijst ook tussen de schroeven strak)
      for (const [x0, z0, x1, z1] of [[xa + 12, za + 12, xb - 12, za + 12], [xa + 12, zb - 12, xb - 12, zb - 12], [xa + 12, za + 12, xa + 12, zb - 12], [xb - 12, za + 12, xb - 12, zb - 12]]) {
        const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 250));
        for (let i = 0; i <= n; i++) b.gat({ pos: [x0 + (i * (x1 - x0)) / n, yl, z0 + (i * (z1 - z0)) / n], dir: [0, 1, 0], d: 2, L: 28 + 28, label: 'RVS-nagel + buitenlijm (afdeklijst op het latwerk)' });
        b.lijmLijn([x0, yl + 28, z0], [x1, yl + 28, z1]);
      }
      b.lijmen(1);
      for (const z of [zOnder + 22.5, zBoven + 22.5]) { const n = Math.max(2, Math.round((xb - xa) / 400)); for (let i = 0; i <= n; i++) { const q = zoekPlek(xa + 80 + (i * (xb - xa - 160)) / n, z, 'x'); if (q) b.schroef({ pos: [q[0], yl, q[1]], dir: [0, 1, 0], door: 84, ontvang: 70, inslag: 25, type: 'trallskruv', label: 'afdeklijst–regel (RVS, verzonken)' }); } }
    }
    for (const s2 of [1, -1]) b.beslag({ id: 'fotplatta', pos: [s2 * (X - pw / 2), 0, 0], n: [0, 0, -1], as: [1, 0, 0], maat: [120, 120, 6], kleur: '#555', label: 'voetplaat', toelichting: 'palen verankeren (of paalpunt/stolpsko, of 60 cm in de grond met grind)' });
    b.buiging({ naam: 'Paal (wind op het scherm)', L: H, t: pw, w: pw, n: 1, P: 0.5 * (2 * X) * H * 1e-6 * 300, soort: 'uitkraging' });
    b.maat('voor', [-X - 30, 0, H + 45], [X + 30, 0, H + 45], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, H + 45], 'v', 'links', 0);
    b.maat('zij', [0, yAf0, H + 45], [0, pw / 2, H + 45], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${2 * X + 60} × ${Math.round(pw / 2 - yAf0)} × ${H + 45} mm`);
    b.infoRegel('Latwerk', `2 lagen 28 × 45 onder 45°, hart-op-hart ${d} mm, ${kruis} kruispunten`);
    b.stap('Zaag palen, regels en afdekregel. Maak het frame plat op de grond: regels tussen de palen (2 constructieschroeven per eind).');
    b.stap('Leg de eerste laag latten onder 45° over het frame (begin met een lat door een hoek, gebruik een afstandsklos), zaag de uiteinden af gelijk met de rand en schroef ze op het frame.');
    b.stap('Leg de tweede laag haaks op de eerste en zet elk kruispunt vast (schroefje of RVS-niet + buitenlijm).');
    b.stap('Afdeklijst: zaag vier latten met verstek en schroef ze rondom over de latuiteinden (RVS, verzonken). Schroef de afdekregel op de palen, zet het scherm overeind en veranker de palen.');
  },
};

// ===================================================================== insectenhotel
export const insectenhotel = { // #34
  id: 'insectenhotel', naam: 'Insectenhotel', sv: 'Insektshotell', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Kast met vakken voor bijen en andere insecten, met schuin dak dat ver overstekt. Vullen met holle stengels, geboorde blokken en dennenappels.',
  parameters: [
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 800, stap: 10, standaard: 450 },
    { id: 'hoogte', label: 'Hoogte (voorkant)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 1000, stap: 10, standaard: 600 },
    { id: 'rijen', label: 'Rijen vakken', groep: 'Afmetingen', type: 'getal', min: 2, max: 6, stap: 1, standaard: 3 },
    matParam, bevParam,
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const W = p.breedte, Hf = p.hoogte, t = 22, D = 145, pl = '22x145', achter = '22x95';
    const helling = rad(15), tg = Math.tan(helling), cs = Math.cos(helling), sn = Math.sin(helling);
    const yv = -D / 2, ya = D / 2;
    const zTop = (y) => Hf - (y - yv) * tg;                 // bovenkant zijwand (aflopend naar achter)
    const Hb = zTop(ya);
    const zBodem = 0;
    const R = p.rijen, hr = (Hb - t - (R - 1) * t - 20) / R; // vrije hoogte per rij (onder de schuine kant 20 mm extra)
    if (hr < 90) { b.melding('fout', 'Te veel rijen voor deze hoogte (min. 90 mm per vak).'); b.afbreken(); return; }
    // zijwanden (trapezium)
    for (const s of [1, -1]) {
      const x0 = s > 0 ? W / 2 - t : -W / 2;
      b.deel({ naam: 'Zijwand', doorsnede: pl, poly: [[x0, yv, 0], [x0, ya, 0], [x0, ya, Hb], [x0, yv, Hf]], n: [1, 0, 0], as: [0, 0, 1], lengte: Hf, hoekB: 15, opmerking: 'bovenkant 15° schuin' });
    }
    const xi = W / 2 - t;
    // bodem en tussenbodems, achterwand
    const zs = Array.from({ length: R }, (_, i) => zBodem + i * (hr + t));
    for (const [i, z] of zs.entries()) {
      b.blok({ naam: i === 0 ? 'Bodem' : 'Tussenbodem', doorsnede: pl, min: [-xi, yv, z], max: [xi, ya, z + t] });
      for (const s of [1, -1]) for (const y of [yv + 35, ya - 35]) b.schroef({ pos: [s * W / 2, y, z + t / 2], dir: [-s, 0, 0], door: t, ontvang: W / 2, inslag: 30, type: 'trallskruv', label: 'zijwand–bodem' });
      // verticale scheiding in elke tweede rij
      if (i % 2 === 1 || R === 2 && i === 0) {
        b.blok({ naam: 'Scheidingsplankje', doorsnede: pl, rip: D - 10, ripSneden: 1, min: [-t / 2, yv + 10, z + t], max: [t / 2, ya, z + t + hr] });
        if (i < R - 1) for (const dy of [-30, 30]) b.schroef({ pos: [0, (yv + ya) / 2 + dy, z + t + hr + t], dir: [0, 0, -1], door: t, ontvang: hr, inslag: 30, type: 'trallskruv', label: 'tussenbodem–scheiding' });
        else b.schroef({ pos: [0, (yv + ya) / 2, z], dir: [0, 0, 1], door: t, ontvang: hr, inslag: 30, type: 'trallskruv', label: 'bodem–scheiding (van onderaf)' });
      }
    }
    // achterwand: verticale planken achter de zijwanden
    const nA = Math.ceil((W + 3) / (95 + 3) - 1e-6), bA = (W - (nA - 1) * 3) / nA;
    for (let i = 0; i < nA; i++) {
      const x0 = -W / 2 + i * (bA + 3);
      b.blok({ naam: 'Achterwandplank', doorsnede: achter, rip: bA < 94.99 ? bA : undefined, ripSneden: 1, min: [x0, ya, 0], max: [x0 + bA, ya + t, zTop(ya + t)], opmerking: 'bovenkant 15° schuin' });
      for (const z of zs) for (const xs of bA >= 50 ? [x0 + bA / 2 - 12, x0 + bA / 2 + 12] : [x0 + bA / 2]) b.schroef({ pos: [xs, ya + t, z + t / 2], dir: [0, -1, 0], door: t, ontvang: 100, inslag: 25, type: 'trallskruv', label: 'achterwand–bodem' });
    }
    // dak: planken in het schuine vlak, 60 mm overstek voor en opzij, 30 mm achter
    const ov = 60, yA = yv - ov * cs, yB = ya + t + 30;
    const d = [0, cs, -sn];                                  // langs de helling (naar achter, omlaag)
    const nrm = [0, sn, cs];                                 // normaal naar boven
    const P0 = [0, yA, zTop(yA)];
    const Ls = (yB - yA) / cs;
    const nD = Math.ceil((Ls + 3) / (145 + 3) - 1e-6), bD = (Ls - (nD - 1) * 3) / nD;
    const rijen = Array.from({ length: nD }, (_, i) => ({ a0: i * (bD + 3), a1: i * (bD + 3) + bD, rip: bD < 144.99 ? bD : undefined }));
    dakbeschot(b, schuinVlak(P0, d), { rijen, x0: -W / 2 - ov, x1: W / 2 + ov, n: nrm, deel: { naam: 'Dakplank', doorsnede: pl }, bevestig: (_, { a0: s0, a1: s1 }) => {
      // elke dakplank vast: in de zijwanden waar de plank erboven ligt, anders in de achterwandplanken
      const y0p = P0[1] + s0 * d[1], y1p = P0[1] + s1 * d[1];
      const lo = Math.max(y0p, yv) + 12, hi = Math.min(y1p, ya) - 12;
      const opPlank = (y, x, label) => { const sm = (y - P0[1]) / d[1]; b.schroef({ pos: [x, y + nrm[1] * t, P0[2] + sm * d[2] + nrm[2] * t], dir: [0, -nrm[1], -nrm[2]], door: t, ontvang: 100, inslag: 30, type: 'trallskruv', label }); };
      if (hi - lo >= 0) for (const sx of [1, -1]) for (const y of hi - lo >= 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) opPlank(y, sx * (W / 2 - t / 2), 'dakplank–zijwand');
      else if (y1p > ya + 5) for (let k = 0; k < nA; k++) opPlank(ya + t / 2, -W / 2 + k * (bA + 3) + bA / 2, 'dakplank–achterwand');
    } });
    // dakleer over de dakplanken (de spleten lekken anders), rondom omgevouwen als druiprand
    { const Qh = schuinVlak(P0, d, nrm);
      dakbedekking(b, Qh, { soort: 'dakleer', s0: -5, s1: Ls + 5, x0: -W / 2 - ov - 5, x1: W / 2 + ov + 5, h: t, n: nrm });
      druiprand(b, Qh, { s0: -5, s1: Ls + 5, x0: -W / 2 - ov - 5, x1: W / 2 + ov + 5, hTop: t + 2, flap: 17, randen: ['begin', 'eind', 'links', 'rechts'], dir: d, artikel: false, label: 'Dakleer (omgevouwen rand)' });
      b.artikel('takpappspik', 1, 'dakleer vastnieten/-nagelen aan de kopse kanten'); }
    b.melding('info', 'Vullen: holle stengels (bamboe, riet) van 10–20 cm, blokken hardhout met gaten Ø 3–9 mm (8–10 cm diep, niet doorboren), dennenappels en stro. Hang het op 1–2 m hoogte, open kant naar het zuiden/zuidoosten, uit de wind.');
    b.maat('voor', [-W / 2 - ov, 0, Hf + 40], [W / 2 + ov, 0, Hf + 40], 'h', 'boven', 0);
    b.maat('voor', [-W / 2, 0, 0], [-W / 2, 0, Hf], 'v', 'links', 0);
    b.maat('zij', [0, yv, 0], [0, ya + t, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat', `${W + 2 * ov} × ${Math.round(yB - yA)} × ${Math.round(Hf + 40)} mm`);
    b.infoRegel('Vakken', `${R} rijen, ${Math.round(hr)} mm hoog, ${D} mm diep`);
    b.stap('Zaag zijwanden (bovenkant 15° schuin), bodems, scheidingsplankjes, achterwand- en dakplanken.');
    b.stap('Schroef de bodems tussen de zijwanden (van buitenaf, voorboren), dan de scheidingsplankjes en de achterwand.');
    b.stap('Schroef het dak op de zijwanden; rond de overstekken af. Leg er een stuk dakleer over, vouw het rondom om de kopse kanten en nagel het vast.');
    b.stap('Vul de vakken en hang het hotel op aan een muur of paal (2 schroeven door de achterwand).');
  },
};

// ===================================================================== kano-/kajakrek
export const kanorek = { // #40
  id: 'kanorek', naam: 'Kano-/kajakrek', sv: 'Kajakställ', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Vrijstaand rek van twee A-frames met draagarmen aan beide kanten (2 boten per niveau) en een nokbalk. Armen bekleden met oude vloerbedekking of schuim.',
  parameters: [
    { id: 'afstand', label: 'Afstand A-frames', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 2400, stap: 50, standaard: 1600, hint: '± 1/3 van de bootlengte' },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1200, max: 2200, stap: 50, standaard: 1700 },
    { id: 'niveaus', label: 'Niveaus', groep: 'Afmetingen', type: 'getal', min: 1, max: 3, stap: 1, standaard: 2 },
    { id: 'uitsteek', label: 'Lengte arm (voorbij de poot)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 700, stap: 10, standaard: 550, hint: 'kajak ± 600 breed, kano ± 900' },
    matParam, bevParam,
    afwerkingParameter('geen'),
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const Lr = p.afstand, H = p.hoogte, poot = '45x95', arm = '45x95', nok = '45x145';
    const a = rad(15), ta = Math.tan(a), ca = Math.cos(a);
    const d = 95 / (2 * ca), yT = d, yF = yT + H * ta;
    const yc = (z) => yF + (yT - yF) * (z / H);
    const zArm = Array.from({ length: p.niveaus }, (_, i) => H - 300 - i * 450);
    if (zArm[zArm.length - 1] < 350) { b.melding('fout', 'Te veel niveaus voor deze hoogte (450 mm tussen de armen).'); b.afbreken(); return; }
    for (const s of [1, -1]) {
      const x0 = s > 0 ? Lr / 2 - 45 : -Lr / 2;            // poten
      const xa = s > 0 ? Lr / 2 : -Lr / 2 - 45;            // armen aan de buitenkant
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), H], [x0, sy * (yT + d), H]];
        b.deel({ naam: 'Poot', doorsnede: poot, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), H]), lengte: H / ca + 95 * ta, hoekA: 15, hoekB: 15, opmerking: 'beide uiteinden parallel, horizontaal in het werk' });
      }
      for (const z0 of zArm) {
        const e = yc(z0) + d + p.uitsteek;
        // arm met schuin afgezaagde onderhoeken aan de uiteinden
        b.deel({ naam: 'Draagarm', doorsnede: arm, poly: [[xa, -e, z0 + 45], [xa, -e + 50, z0], [xa, e - 50, z0], [xa, e, z0 + 45], [xa, e, z0 + 95], [xa, -e, z0 + 95]], n: [1, 0, 0], as: [0, 1, 0], lengte: 2 * e, opmerking: 'onderhoeken schuin, bovenkant afronden' });
        for (const sy of [1, -1]) for (const dz of [25, 70]) b.bout({ pos: [s * (Lr / 2 + 45), sy * yc(z0 + dz), z0 + dz], dir: [-s, 0, 0], klem: 90, d: 10, label: 'arm–poot' });
        // stopklos op het uiteinde
        for (const sy of [1, -1]) {
          b.blok({ naam: 'Stopklos', doorsnede: '45x45', afschuin: { richting: [0, 0, 1], maat: 10 },  min: [xa, sy > 0 ? e - 45 : -e, z0 + 95], max: [xa + 45, sy > 0 ? e : -e + 45, z0 + 140], opmerking: 'afronden' });
          b.schroef({ pos: [xa + 22.5, sy * (e - 22.5), z0 + 140], dir: [0, 0, -1], door: 45, ontvang: 95, inslag: 50, type: 'konstruktionsskruv6', label: 'stopklos–arm' });
        }
      }
    }
    // nokbalk op de toppen, uiteinden schuin
    const Xn = Lr / 2 + 45 + 120;
    b.deel({ naam: 'Nokbalk', doorsnede: nok, poly: [[-Xn + 80, -22.5, H], [Xn - 80, -22.5, H], [Xn, -22.5, H + 80], [Xn, -22.5, H + 145], [-Xn, -22.5, H + 145], [-Xn, -22.5, H + 80]], n: [0, 1, 0], as: [1, 0, 0], lengte: 2 * Xn, opmerking: 'onderhoeken van de uiteinden schuin afzagen' });
    for (const s of [1, -1]) for (const sy of [1, -1]) b.beslag({ id: 'vinkel70', pos: [s * (Lr / 2 - 22.5), sy * 22.5, H + 20], n: [0, sy, 0], as: [0, 0, 1], maat: [70, 40, 3], label: 'hoekijzer 70', toelichting: 'nokbalk op de poten (2 per A-frame)' });
    for (const s of [1, -1]) for (const sy of [1, -1]) b.schroef({ pos: [s * (Lr / 2 - 22.5), sy * 15, H + 145], dir: [0, 0, -1], door: 145, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'nokbalk–poot' });
    // langsregels laag tussen de A-frames (stijfheid in de lengte)
    const zl = 300;
    for (const sy of [1, -1]) {
      const y = sy * yc(zl + 47.5);
      b.blok({ naam: 'Langsregel', doorsnede: '45x95', min: [-Lr / 2 + 45, y - 22.5, zl], max: [Lr / 2 - 45, y + 22.5, zl + 95] });
      for (const s of [1, -1]) for (const dz of [25, 70]) b.schroef({ pos: [s * Lr / 2, y, zl + dz], dir: [-s, 0, 0], door: 45, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'poot–langsregel' });
    }
    b.buiging({ naam: 'Draagarm (boot 30 kg per kant)', L: p.uitsteek + d, t: 95, w: 45, n: 1, P: 1.5 * 150, soort: 'uitkraging' });
    const armLast = yc(zArm[0]) + d + p.uitsteek / 2 - (yF + d);   // boot buiten de voet?
    if (armLast > 0) b.kantel({ naam: 'boot aan één kant op het bovenste niveau', P: 300, armLast, armGewicht: yF + d, extraKg: 0, advies: 'Grotere spreiding, kortere armen of het rek verankeren.' });
    b.melding('info', 'Bekleed de armen met oude vloerbedekking, pijpisolatie of schuim zodat de boot niet beschadigt. Leg kajaks met de romp naar boven of op hun zij.');
    b.maat('voor', [-Xn, 0, H + 145], [Xn, 0, H + 145], 'h', 'boven', 0);
    b.maat('voor', [-Lr / 2, 0, 0], [Lr / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-Lr / 2, 0, 0], [-Lr / 2, 0, H + 145], 'v', 'links', 0);
    b.maat('zij', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'onder', 0);
    const e0 = yc(zArm[0]) + d + p.uitsteek;
    b.maat('zij', [0, -e0, zArm[0] + 95], [0, e0, zArm[0] + 95], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${Math.round(2 * Xn)} × ${Math.round(2 * Math.max(e0, yF + d))} × ${H + 145} mm`);
    b.infoRegel('Plaatsen', `${2 * p.niveaus} boten (2 per niveau)`);
    b.stap('Zaag de poten (beide uiteinden 15°), draagarmen (onderhoeken schuin), stopklossen, langsregels en nokbalk.');
    b.stap('Leg per A-frame twee poten op de grond, leg de draagarmen erop op de juiste hoogte en boor Ø11 voor de slotbouten (2 per kruising).');
    b.stap('Zet de A-frames overeind, schroef de langsregels ertussen en zet de nokbalk op de toppen (schroeven + hoekbeslag).');
    b.stap('Schroef de stopklossen op de armen en bekleed de armen.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [zandbak, spalje, insectenhotel, kanorek];
