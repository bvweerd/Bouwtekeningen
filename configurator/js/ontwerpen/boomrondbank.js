// Boomrondbank: zeshoekige bank rond een boom.
//  - 6 hoekframes: radiale regel 45x145 onder de zitting (precies onder de verstekvoeg), met twee
//    poten 45x95 ertegen (2 slotbouten per poot)
//  - zitplanken evenwijdig aan de zijden, beide uiteinden 30° verstek; de verstekken van twee
//    segmenten vallen samen op de regel; van onderaf door de regel geschroefd
import { parseMaat } from '../catalogus.js';
import { verdeling } from '../bouwstenen/basis.js';
import { rad } from '../model.js';

const MATERIAAL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren (verven/oliën)', groepen: ['konstruktionsvirke', 'panel'] },
};

export default {
  id: 'boomrondbank', naam: 'Boomrondbank (zeshoekig)', sv: 'Trädbänk / runt träd', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Zeshoekige bank rond een boom: zitplanken met verstek op zes hoekframes. Laat genoeg ruimte voor de groei van de stam.',
  parameters: [
    { id: 'binnen', label: 'Binnenmaat (tussen de zijden)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 400, max: 1200, stap: 10, standaard: 700, hint: 'stam + ± 15 cm groeiruimte rondom' },
    { id: 'zitdiepte', label: 'Zitdiepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 550, stap: 10, standaard: 430 },
    { id: 'zithoogte', label: 'Zithoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 380, max: 480, stap: 10, standaard: 450 },
    { id: 'plank', label: 'Zitplanken', groep: 'Materiaal', type: 'keuze', standaard: '28x120', opties: ['28x95', '28x120', '28x145', '45x95'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'spleet', label: 'Spleet tussen planken', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 4, max: 12, stap: 1, standaard: 7 },
    { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MATERIAAL).map(([waarde, m]) => ({ waarde, label: m.label })) },
    { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'traolja' },
  ],
  groepen: (p) => MATERIAAL[p.materiaal].groepen,
  bouw(p, b) {
    const { t: tz, w: wz } = parseMaat(p.plank);
    const ri = p.binnen / 2, ro = ri + p.zitdiepte, Hs = p.zithoogte, t30 = Math.tan(rad(30)), c30 = Math.cos(rad(30));
    const zRt = Hs - tz, zRb = zRt - 145;
    if (zRb < 150) { b.melding('fout', 'Zithoogte te laag.'); b.afgebroken = true; return; }
    const V = (r, phi, z) => [r * Math.cos(phi), r * Math.sin(phi), z];
    const add = (a, c, f = 1) => a.map((v, i) => v + f * c[i]);
    const pl = verdeling(ri, ro, wz, p.spleet, 'gelijk');

    // ---- hoekframes ----
    const rA = ri / c30 + 15, rB = ro / c30 - 25;           // regel langs de hoeklijn, binnen de zitting
    for (let k = 0; k < 6; k++) {
      const phi = rad(60 * k), c = [Math.cos(phi), Math.sin(phi), 0], q = [-Math.sin(phi), Math.cos(phi), 0];
      b.begin('Hoekframe', 'radiale regel 45 × 145 met twee poten 45 × 95, slotbouten');
      const R0 = add(V(rA, phi, zRb), q, -22.5), R1 = add(V(rB, phi, zRb), q, -22.5);
      b.deel({ naam: 'Hoekregel', doorsnede: '45x145', poly: [R0, R1, add(R1, [0, 0, 145]), add(R0, [0, 0, 145])], n: q, as: c, lengte: rB - rA, opmerking: 'onder de verstekvoeg van de zitplanken' });
      for (const [naam, r] of [['Binnenpoot', rA + 30], ['Buitenpoot', rB - 30 - 95]]) {
        const P0 = add(V(r, phi, 0), q, 22.5), P1 = add(V(r + 95, phi, 0), q, 22.5);
        b.deel({ naam, doorsnede: '45x95', poly: [P0, P1, add(P1, [0, 0, zRt]), add(P0, [0, 0, zRt])], n: q, as: [0, 0, 1], lengte: zRt });
        for (const [dr, z] of [[30, zRt - 40], [65, zRb + 40]]) b.bout({ pos: add(V(r + dr, phi, z), q, 67.5), dir: q.map((v) => -v), klem: 90, d: 10, label: 'poot–hoekregel' });
      }
      b.eind();
    }

    // ---- zitplanken (per segment, verstek 30° aan beide uiteinden) ----
    for (let k = 0; k < 6; k++) {
      const ph = rad(60 * k + 30), nrm = [Math.cos(ph), Math.sin(ph), 0], tg = [-Math.sin(ph), Math.cos(ph), 0];
      for (const qq of pl) {
        const P = (a, t2) => add(add([0, 0, zRt], nrm, a), tg, t2);
        const poly = [P(qq.a0, -qq.a0 * t30), P(qq.a0, qq.a0 * t30), P(qq.a1, qq.a1 * t30), P(qq.a1, -qq.a1 * t30)];
        b.deel({ naam: 'Zitplank', doorsnede: p.plank, rip: qq.rip, ripSneden: qq.rip ? 1 : 0, poly, n: [0, 0, 1], as: tg, lengte: 2 * qq.a1 * t30, hoekA: 30, hoekB: 30, opmerking: 'beide uiteinden 30° verstek' });
        // van onderaf door de hoekregel, 2 schroeven per uiteinde (11 mm naast de voeg)
        for (const e of [-1, 1]) {
          const phiC = ph + e * rad(30), cC = [Math.cos(phiC), Math.sin(phiC), 0], qC = [-Math.sin(phiC), Math.cos(phiC), 0];
          for (const f of qq.a1 - qq.a0 >= 70 ? [0.28, 0.72] : [0.5]) {
            const a = qq.a0 + f * (qq.a1 - qq.a0), r = Math.min(rB - 12, Math.max(rA + 12, a / c30));
            const pt = add(add([0, 0, Hs], cC, r), qC, -e * 11);
            b.schroef({ vanAchter: true, pos: pt, dir: [0, 0, -1], door: tz, ontvang: 145, type: 'konstruktionsskruv5', label: 'hoekregel–zitplank (van onderaf)' });
          }
        }
      }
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
    b.infoRegel('Opening', `${p.binnen} mm tussen de zijden: stam max. ± ${Math.max(0, p.binnen - 300)} mm (15 cm groeiruimte rondom)`);
    b.infoRegel('Zitplaatsen', `${Math.max(6, Math.round((6 * 2 * ((ri + ro) / 2) * t30) / 550))}`);
    b.stap('Zaag per segment de zitplanken met 30° verstek aan beide uiteinden (lengte aan de lange kant, zie zaaglijst); zaag eerst een proefsegment.');
    b.stap('Maak zes hoekframes: hoekregel met twee poten, boor Ø11 en zet vast met slotbouten.');
    b.stap('Zet de frames rond de boom op tegels of stoeptegels (niet op de wortels graven), op de hoeken van een zeshoek; zet ze waterpas.');
    b.stap('Leg per segment de planken: binnenste plank eerst, verstekvoeg precies op het hart van de hoekregel, spleet met afstandhouders. Schroef van onderaf door de hoekregels.');
    b.stap('Rond alle randen af en werk af met tuinolie.');
  },
};
