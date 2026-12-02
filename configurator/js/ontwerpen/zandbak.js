// Zandbak met zitrand en deksel in twee helften.
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { assen, hoekbalkje, hoeklatten } from '../bouwstenen/basis.js';
import { HOUT_BUITEN_PANEL, afwerkingParameter, bevMatParameter, getal, houtsoortParameter } from '../bouwstenen/parameters.js';
import { deksel, greepgat } from '../bouwstenen/deksel.js';

// ===================================================================== zandbak
export const zandbak = { // #32
  id: 'zandbak', naam: 'Zandbak met zitrand en deksel', sv: 'Sandlåda med lock', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Zandbak van terrasplanken met hoekpalen, een brede zitrand met verstekhoeken en een deksel in twee helften (houdt katten en bladeren buiten).',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 2400, stap: 10, standaard: 1500 },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 2000, stap: 10, standaard: 1500 },
    { id: 'rijen', label: 'Plankrijen (hoogte)', groep: 'Afmetingen', type: 'getal', min: 2, max: 4, stap: 1, standaard: 2, hint: '145 mm per rij' },
    { id: 'deksel', label: 'Deksel', groep: 'Afmetingen', type: 'vink', standaard: true },
    houtsoortParameter(HOUT_BUITEN_PANEL), bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => HOUT_BUITEN_PANEL[p.materiaal].groepen,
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
        // van binnenuit door de hoekpaal in de wand (geen schroefkoppen buiten); lang en kort op verschillende hoogte,
        // zodat ze in de paal niet kruisen
        for (const sx of [1, -1]) for (const dz of [-45, 25]) {
          b.schroef({ pos: [sx * (X - t - 22.5), s * (Y - t - 45), zc + dz], dir: [0, s, 0], door: 45, inslag: t - 8, type: 'konstruktionsskruv5', label: 'hoekpaal–wand lang (van binnenuit)' });
          b.schroef({ pos: [s * (X - t - 45), sx * (Y - t - 22.5), zc + dz + 20], dir: [s, 0, 0], door: 45, inslag: t - 8, type: 'konstruktionsskruv5', label: 'hoekpaal–wand kort (van binnenuit)' });
        }
      }
    }
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? X - t - 45 : -X + t, y0 = sy > 0 ? Y - t - 45 : -Y + t;
      b.blok({ naam: 'Hoekpaal', doorsnede: paal, min: [x0, y0, 0], max: [x0 + 45, y0 + 45, Hw] });
    }
    // hoeklatten over de kopse kanten van de lange wandplanken (kist-les)
    const tl = hoeklatten(b, { L: 2 * X, B: 2 * Y, t, pp: 45, z0: 0, z1: Hw, maat: '28x45' });
    b.lijmen(2);
    // zitrand met verstekhoeken (20 mm overstek voorbij wanden en hoeklatten)
    const ov = 20, Xo = X + tl + ov, Yo = Y + ov, Xi = Xo - w, Yi = Yo - w;
    const rand = (naam, pts, as, L) => b.deel({ naam, zicht: 'boven', doorsnede: pl, poly: pts.map(([x, y]) => [x, y, Hw]), n: [0, 0, 1], as, lengte: L, hoekA: 45, hoekB: 45, opmerking: 'verstek 45°, randen afronden' });
    rand('Zitrand lang', [[-Xo, -Yo], [Xo, -Yo], [Xi, -Yi], [-Xi, -Yi]], [1, 0, 0], 2 * Xo);
    rand('Zitrand lang', [[-Xi, Yi], [Xi, Yi], [Xo, Yo], [-Xo, Yo]], [1, 0, 0], 2 * Xo);
    rand('Zitrand kort', [[-Xo, -Yo], [-Xi, -Yi], [-Xi, Yi], [-Xo, Yo]], [0, 1, 0], 2 * Yo);
    rand('Zitrand kort', [[Xo, -Yo], [Xo, Yo], [Xi, Yi], [Xi, -Yi]], [0, 1, 0], 2 * Yo);
    // hoekbalkjes (läkt 28 × 45, bouwsteen hoekbalkje) binnen langs de bovenkant van de wanden, tussen de hoekpalen:
    // de zitrand wordt van onderaf door het balkje geschroefd – geen schroef in de zitting, geen lange schroef door de wand
    const nx = Math.max(2, Math.round(2 * X / 400)), ny = Math.max(2, Math.round(2 * Y / 400));
    for (const s of [1, -1]) {
      const lang = hoekbalkje(assen(b), { naam: 'Hoekbalkje lang', u0: -X + t + 45, u1: X - t - 45, v: s * (Y - t), kant: -s, z: Hw, ontvang: t, label: 'hoekbalkje–wand (+ lijm)' });
      const kort = hoekbalkje(assen(b, { u: [0, 1, 0], v: [1, 0, 0] }), { naam: 'Hoekbalkje kort', u0: -Y + t + 45, u1: Y - t - 45, v: s * (X - t), kant: -s, z: Hw, ontvang: t, label: 'hoekbalkje–wand (+ lijm)' });
      for (let i = 0; i <= nx; i++) lang.onder(-X + 120 + (i * (2 * X - 240)) / nx, { ontvang: t, label: 'zitrand–hoekbalkje (van onderaf, + lijm)' });
      for (let i = 0; i <= ny; i++) kort.onder(-Y + 120 + (i * (2 * Y - 240)) / ny, { ontvang: t, label: 'zitrand–hoekbalkje (van onderaf, + lijm)' });
    }
    b.lijmen(4);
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
    b.stap('Schroef de lange wandplanken van binnenuit door de hoekpalen vast, daarna de korte wanden ertussen (2 schroeven per plank per paal). Controleer de diagonalen.');
    b.stap('Lijm en schroef op elke hoek een hoeklat 28 × 45 op de korte wand, gelijk met de lange wand, van binnenuit door de hoekpaal: geen kopse kanten en geen schroefkoppen aan de buitenkant.');
    b.stap('Graaf de bak 3–5 cm in, leg worteldoek en zet de bak waterpas.');
    b.stap('Schroef de zitrand op wanden en palen (verstekken eerst passen), rond alle randen af en schuur splintervrij.');
    if (p.deksel) b.stap('Bouw de twee dekselhelften: planken op twee klampen (klampen binnen de zitrand), van onderaf door de klampen geschroefd: geen schroefkoppen bovenop. Randen afronden.');
  },
};

export default zandbak;
