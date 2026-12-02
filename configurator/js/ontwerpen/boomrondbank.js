// Boomrondbank: zeshoekige bank rond een boom.
//  - 6 hoekframes: radiale regel 45x145 onder de zitting (precies onder de verstekvoeg), met twee
//    poten 45x95 ertegen (2 slotbouten per poot)
//  - zitplanken evenwijdig aan de zijden, beide uiteinden 30° verstek; de verstekken van twee
//    segmenten vallen samen op de regel; van onderaf door de regel geschroefd
import { parseMaat } from '../kern/catalogus.js';
import { verdeling } from '../bouwstenen/basis.js';
import { rad, norm } from '../kern/geo.js';
import { HOUT_BUITEN, afwerkingParameter, bevMatParameter, houtsoortParameter } from '../bouwstenen/parameters.js';


export default {
  id: 'boomrondbank', naam: 'Boomrondbank (zeshoekig)', sv: 'Trädbänk / runt träd', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Zeshoekige bank rond een boom: zitplanken met verstek op zes hoekframes, eventueel met een rugleuning aan de binnenkant (rug naar de stam). Laat genoeg ruimte voor de groei van de stam.',
  parameters: [
    { id: 'binnen', label: 'Vrije ruimte voor de stam', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 1200, stap: 10, standaard: 700, hint: 'tussen de zijden (met leuning: tussen de leuningen); stam + ± 15 cm groeiruimte rondom' },
    { id: 'zitdiepte', label: 'Zitdiepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 550, stap: 10, standaard: 430 },
    { id: 'zithoogte', label: 'Zithoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 380, max: 480, stap: 10, standaard: 450 },
    { id: 'rugleuning', label: 'Rugleuning (binnenkant, rug naar de boom)', groep: 'Afmetingen', type: 'vink', standaard: false },
    { id: 'rughoek', label: 'Rughoek', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 5, max: 20, stap: 1, standaard: 12, zichtbaar: (p) => p.rugleuning, hint: 'helling naar achter t.o.v. verticaal' },
    { id: 'rughoogte', label: 'Hoogte rugleuning', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 500, stap: 10, standaard: 400, zichtbaar: (p) => p.rugleuning, hint: 'boven de zitting' },
    { id: 'plank', label: 'Zitplanken', groep: 'Materiaal', type: 'keuze', standaard: '45x120', opties: ['28x120', '28x145', '45x95', '45x120', '45x145'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'spleet', label: 'Spleet tussen planken', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 4, max: 12, stap: 1, standaard: 7 },
    houtsoortParameter(HOUT_BUITEN),
    bevMatParameter('rvs_a2'),
    afwerkingParameter('traolja'),
  ],
  groepen: (p) => HOUT_BUITEN[p.materiaal].groepen,
  bouw(p, b) {
    const { t: tz, w: wz } = parseMaat(p.plank);
    const Hs = p.zithoogte, t30 = Math.tan(rad(30)), c30 = Math.cos(rad(30));
    const zRt = Hs - tz, zRb = zRt - 145;
    if (zRb < 150) { b.melding('fout', 'Zithoogte te laag.'); b.afbreken(); return; }
    const V = (r, phi, z) => [r * Math.cos(phi), r * Math.sin(phi), z];
    const add = (a, c, f = 1) => a.map((v, i) => v + f * c[i]);

    // ---- rugleuning aan de BINNENKANT (je zit met je rug naar de stam, kijkt naar buiten): per hoek twee
    //      schuine halve stijlen 45x70 aan weerszijden van de naar binnen verlengde hoekregel (slotbouten);
    //      rugplanken per segment ertussen, verticale eindvlakken, deuvels + lijm. De leuning helt naar de stam.
    const rug = !!p.rugleuning, beta = rad(p.rughoek ?? 12), tbR = Math.tan(beta);
    const sp = p.spleet, nR = Math.max(2, Math.floor((p.rughoogte - 60 + sp) / (wz + sp)));
    const sR = (i) => 60 / Math.cos(beta) + i * (wz + sp);  // langs de helling, vanaf de zitting
    const zTop = Hs + (sR(nR - 1) + wz) * Math.cos(beta);
    const wrS = 70 / Math.cos(Math.atan(tbR / c30));        // horizontale breedte schuine stijl (langs de hoeklijn)
    const zSb = zRb - 20;                                     // onderkant stijl
    // vrije ruimte voor de stam: zonder leuning = binnenkant zitting; met leuning = binnenkant leuning bovenaan
    // binnenste punt van de leuning (apothema) als functie van ri: bovenkant rugplank achter, binnenkant stijl
    // bovenaan en het binnenste eind van de hoekregel; alles schuift 1-op-1 mee met ri
    const binnenste = (ri0) => {
      const a0 = ri0 - 36 - tz * tbR, aZ = (z) => a0 - (z - Hs) * tbR, rSz = (z) => (aZ(z) - 33.75) / c30 + 5;
      const plank = aZ(zTop) - tz * Math.cos(beta);
      const stijl = (rSz(zTop) - wrS) * c30 + 11.25;
      const regel = (rSz(zRt) - wrS - 25) * c30;
      return Math.min(plank, stijl, regel);
    };
    const ri = p.binnen / 2 + (rug ? p.binnen / 2 - binnenste(p.binnen / 2) : 0), ro = ri + p.zitdiepte;
    const pl = verdeling(ri, ro, wz, p.spleet, 'gelijk');
    const aF0 = ri - 36 - tz * tbR;                           // voorkant rug (apothema, kant van de zitter) op zithoogte
    const aF = (z) => aF0 - (z - Hs) * tbR;                   // helt naar binnen (naar de stam)
    const rS = (z) => (aF(z) - 33.75) / c30 + 5;             // zitterkant halve stijl langs de hoeklijn (stijl loopt naar binnen)
    const rA0 = ri / c30 + 15, rB = ro / c30 - 25;          // regel langs de hoeklijn, onder de zitting
    const rA = rug ? rS(zRt) - wrS - 25 : rA0;               // hoekregel verlengd tot achter (binnen) de stijlen
    const pootMin = rug ? Math.max(rA0 + 30, rS(zSb) + 8) : rA0 + 30;
    // hoekbalkjes 45 × 45 aan beide kanten van de hoekregel, bovenkant gelijk: de zitplanken worden van onderaf met
    // korte schroeven door het balkje vastgezet (niet met 160 mm door de hele regel – hoekbalkje-les). Aan de kant
    // van de poten (+q) loopt het balkje tussen de poten door; een plankeind boven een poot gaat schuin vanuit de poot.
    const poten = [[pootMin, pootMin + 95], [rB - 125, rB - 30]];
    const rb0 = rug ? Math.max(rA, rS(zRt - 45) + 3) : rA;
    const balkjes = {
      [-1]: [[rb0, rB]],
      [1]: [[rb0, poten[0][0]], [poten[0][1], poten[1][0]], [poten[1][1], rB]].filter(([a, c]) => c - a >= 60),
    };
    for (let k = 0; k < 6; k++) {
      const phi = rad(60 * k), c = [Math.cos(phi), Math.sin(phi), 0], q = [-Math.sin(phi), Math.cos(phi), 0];
      b.begin('Hoekframe', 'radiale regel 45 × 145 met twee poten 45 × 95, slotbouten');
      const R0 = add(V(rA, phi, zRb), q, -22.5), R1 = add(V(rB, phi, zRb), q, -22.5);
      b.deel({ naam: 'Hoekregel', doorsnede: '45x145', poly: [R0, R1, add(R1, [0, 0, 145]), add(R0, [0, 0, 145])], n: q, as: c, lengte: rB - rA, opmerking: 'onder de verstekvoeg van de zitplanken' + (rug ? '; loopt naar binnen door tot achter de rugstijlen' : '') });
      for (const [naam, r] of [['Binnenpoot', pootMin], ['Buitenpoot', rB - 30 - 95]]) {
        const P0 = add(V(r, phi, 0), q, 22.5), P1 = add(V(r + 95, phi, 0), q, 22.5);
        b.deel({ naam, doorsnede: '45x95', poly: [P0, P1, add(P1, [0, 0, zRt]), add(P0, [0, 0, zRt])], n: q, as: [0, 0, 1], lengte: zRt });
        for (const [dr, z] of [[30, zRt - 40], [65, zRb + 40]]) b.bout({ pos: add(V(r + dr, phi, z), q, 67.5), dir: q.map((v) => -v), klem: 90, d: 10, label: 'poot–hoekregel' });
      }
      for (const sg of [1, -1]) for (const [r0, r1] of balkjes[sg]) {
        const qa = sg > 0 ? 22.5 : -67.5, B = (r, z) => add(V(r, phi, z), q, qa);
        b.deel({ naam: 'Hoekbalkje', doorsnede: '45x45', poly: [B(r0, zRt - 45), B(r1, zRt - 45), B(r1, zRt), B(r0, zRt)], n: q, as: c, lengte: r1 - r0, opmerking: 'tegen de hoekregel, bovenkant gelijk; lijmen en schroeven' });
        const n = Math.max(2, Math.ceil((r1 - r0 - 60) / 250) + 1);
        for (let i = 0; i < n; i++) {
          const r = r0 + 30 + (i * (r1 - r0 - 60)) / (n - 1);
          b.schroef({ pos: add(V(r, phi, zRt - 22.5), q, sg * 67.5), dir: q.map((v) => -sg * v), door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'hoekbalkje–hoekregel (+ lijm)' });
        }
        b.lijmen(1);
      }
      if (rug) for (const kant of [1, -1]) {
        const q0 = kant > 0 ? 22.5 : -67.5;
        const S = (r, z) => add(V(r, phi, z), q, q0);
        b.deel({ naam: 'Rugstijl', doorsnede: '45x70', poly: [S(rS(zSb) - wrS, zSb), S(rS(zSb), zSb), S(rS(zTop), zTop), S(rS(zTop) - wrS, zTop)], n: q, as: [-c[0] * Math.sin(Math.atan(tbR / c30)), -c[1] * Math.sin(Math.atan(tbR / c30)), Math.cos(Math.atan(tbR / c30))], lengte: (zTop - zSb) / Math.cos(Math.atan(tbR / c30)), opmerking: 'halve stijl naast de hoekregel; onder- en bovenkant horizontaal' });
      }
      if (rug) for (const z of [zRt - 40, zRb + 40]) b.bout({ pos: add(V(rS(z) - wrS / 2, phi, z), q, 67.5), dir: q.map((v) => -v), klem: 135, d: 10, label: 'rugstijl–hoekregel–rugstijl' });
      b.eind();
    }

    // ---- zitplanken (per segment, verstek 30° aan beide uiteinden) ----
    for (let k = 0; k < 6; k++) {
      const ph = rad(60 * k + 30), nrm = [Math.cos(ph), Math.sin(ph), 0], tg = [-Math.sin(ph), Math.cos(ph), 0];
      for (const qq of pl) {
        const P = (a, t2) => add(add([0, 0, zRt], nrm, a), tg, t2);
        const poly = [P(qq.a0, -qq.a0 * t30), P(qq.a0, qq.a0 * t30), P(qq.a1, qq.a1 * t30), P(qq.a1, -qq.a1 * t30)];
        b.deel({ naam: 'Zitplank', doorsnede: p.plank, rip: qq.rip, ripSneden: qq.rip ? 1 : 0, poly, n: [0, 0, 1], as: tg, lengte: 2 * qq.a1 * t30, hoekA: 30, hoekB: 30, opmerking: 'beide uiteinden 30° verstek' });
        // elk uiteinde van onderaf door het hoekbalkje aan zijn kant van de hoekregel (2 schroeven); boven een poot
        // schuin vanuit de buitenkant van de poot omhoog in de plank
        for (const e of [-1, 1]) {
          const phiC = ph + e * rad(30), qC = [-Math.sin(phiC), Math.cos(phiC), 0], sg = -e;   // plank ligt aan kant −e·qC
          const P = (r, z, qq2) => add(V(r, phiC, z), qC, sg * qq2);
          const rVan = (f) => (qq.a0 + f * (qq.a1 - qq.a0) - 22.5) / c30;   // hart balkje onder het plankdeel op fractie f
          const fs = [0.22, 0.78, 0.36, 0.64, 0.5], nodig = qq.a1 - qq.a0 >= 70 ? 2 : 1;
          const opBalkje = fs.map(rVan).filter((r) => balkjes[sg].some(([r0, r1]) => r >= r0 + 15 && r <= r1 - 15));
          const gekozen = [];
          for (const r of opBalkje) if (gekozen.length < nodig && gekozen.every((x) => Math.abs(x - r) >= 30)) gekozen.push(r);
          for (const r of gekozen) b.schroef({ pos: P(r, zRt - 45, 45), dir: [0, 0, 1], door: 45, ontvang: tz, inslag: tz - 8, type: 'konstruktionsskruv5', label: 'zitplank–hoekbalkje (van onderaf)' });
          if (gekozen.length >= nodig || sg < 0) continue;
          const opPoot = fs.map(rVan).filter((r) => poten.some(([r0, r1]) => r >= r0 + 15 && r <= r1 - 15) && gekozen.every((x) => Math.abs(x - r) >= 30));
          const dS = norm(add(qC.map((v) => -sg * 0.5 * v), [0, 0, 0.866]));
          for (const r of opPoot.slice(0, nodig - gekozen.length)) b.schroef({ pos: P(r, zRt - 30, 67.5), dir: dS, door: 35, ontvang: tz / 0.866, inslag: 20, type: 'konstruktionsskruv5', label: 'zitplank–poot (schuin van onderaf)' });
        }
      }
    }

    // ---- rugplanken ----
    if (rug) {
      const cb = Math.cos(beta), sb = Math.sin(beta), dEnd = (tz * cb * 0.5) / c30;
      for (let k = 0; k < 6; k++) {
        const ph = rad(60 * k + 30), nrm = [Math.cos(ph), Math.sin(ph), 0], tg = [-Math.sin(ph), Math.cos(ph), 0];
        const nB = [-cb * nrm[0], -cb * nrm[1], -sb];               // dikte naar binnen (naar de stam)
        const mL = [-Math.sin(ph - rad(30)), Math.cos(ph - rad(30)), 0], mR = [-Math.sin(ph + rad(30)), Math.cos(ph + rad(30)), 0];
        for (let i = 0; i < nR; i++) {
          const P = (s2, e) => { const z = Hs + s2 * cb, a = aF(z), tE = a * t30 - 67.5 / c30; return add(add([0, 0, z], nrm, a), tg, e * tE); };
          const s0 = sR(i), s1 = s0 + wz;
          const poly = [P(s0, -1), P(s0, 1), P(s1, 1), P(s1, -1)];
          const vL = tg.map((v) => v * dEnd), vR = tg.map((v) => -v * dEnd);   // achterkant ligt dichter bij het hart: korter
          b.deel({ naam: 'Rugplank', doorsnede: p.plank, poly, n: nB, as: tg, verschuif: [vL, vR, vR, vL], lengte: 2 * (aF(Hs + s0 * cb) * t30 - 67.5 / c30), hoekA: 30, hoekB: 30, opmerking: 'uiteinden verticaal 30° schuin (gelijk met de rugstijlen)' });
          for (const f of [0.28, 0.72]) {
            const s2 = s0 + f * wz;
            for (const [e, m, v] of [[-1, mL, vL], [1, mR, vR]]) {
              const eind = add(add(P(s2, e), nB, tz / 2), v, 0.5);
              const inPlank = e < 0 ? m : m.map((x) => -x);
              b.gat({ pos: add(eind, inPlank, 25), dir: inPlank.map((x) => -x), d: 10, L: 50, label: 'deuvel Ø10 × 50 + lijm (rugplank–rugstijl)' });
            }
          }
          b.lijmen(2);
        }
      }
      b.artikel('houtdeuvel', 6 * nR * 4, 'rugplanken in de rugstijlen');
      b.buiging({ naam: 'Rugplank (leunen)', L: 2 * (aF(Hs) * t30), t: tz, w: wz, n: 1, P: 400 });
      b.infoRegel('Rugleuning', `binnenkant (rug naar de stam): ${nR} planken per zijde, ${p.rughoek}° naar achter, bovenkant op ${Math.round(zTop)} mm`);
    }

    // ---- sterkte ----
    const spanMax = 2 * pl[pl.length - 1].a1 * t30;
    b.buiging({ naam: 'Buitenste zitplank (persoon 100 kg)', L: spanMax, t: tz, w: wz, n: 1, P: 1000 });
    b.buiging({ naam: 'Hoekregel (2 personen)', L: rB - rA - 120, t: 145, w: 45, n: 1, P: 2000 });

    const Ro = ro / c30;
    b.maat('boven', [-Ro, 0, Hs], [Ro, 0, Hs], 'h', 'onder', 0);
    b.maat('boven', [0, -ro, Hs], [0, ro, Hs], 'v', 'rechts', 0);
    b.maat('boven', [0, -ri, Hs], [0, ri, Hs], 'v', 'links', 0);
    b.maat('voor', [-Ro, 0, 0], [-Ro, 0, Hs], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${Math.round(2 * Ro)} mm over de hoeken, ${Math.round(2 * ro)} mm over de zijden`);
    b.infoRegel('Opening', `${p.binnen} mm vrij ${rug ? 'tussen de leuningen' : 'tussen de zijden'}: stam max. ± ${Math.max(0, p.binnen - 300)} mm (15 cm groeiruimte rondom)`);
    b.infoRegel('Zitplaatsen', `${Math.max(6, Math.round((6 * 2 * ((ri + ro) / 2) * t30) / 550))}`);
    b.stap('Zaag per segment de zitplanken met 30° verstek aan beide uiteinden (lengte aan de lange kant, zie zaaglijst); zaag eerst een proefsegment.');
    b.stap('Maak zes hoekframes: hoekregel met twee poten, boor Ø11 en zet vast met slotbouten.');
    b.stap('Zet de frames rond de boom op tegels of stoeptegels (niet op de wortels graven), op de hoeken van een zeshoek; zet ze waterpas.');
    b.stap('Leg per segment de planken: binnenste plank eerst, verstekvoeg precies op het hart van de hoekregel, spleet met afstandhouders. Schroef van onderaf door de hoekregels.');
    if (rug) b.stap('Rugleuning (binnenkant, rug naar de boom): zet per hoek twee halve rugstijlen tegen het naar binnen verlengde deel van de hoekregel, schuin naar de stam (slotbouten erdoor). Zaag de rugplanken met verticale, 30° schuine uiteinden, boor per uiteinde 2 deuvelgaten Ø10 en lijm ze tussen de stijlen, van onder naar boven.');
    b.stap('Rond alle randen af en werk af met tuinolie.');
  },
};
