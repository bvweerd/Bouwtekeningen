// Groep 2: C-bijzettafel, wandklaptafel (balkon), palletbank, containerberging,
// afkortzaagtafel.
import { assen, hoekklos } from '../bouwstenen/basis.js';
import { schoor } from '../bouwstenen/schoor.js';
import { kussenParameter, kussenRij } from '../bouwstenen/kussens.js';
import { rad, norm } from '../kern/geo.js';

const plankjes = (a0, a1, w, g) => {
  const n = Math.max(1, Math.ceil((a1 - a0 + g) / (w + g) - 1e-6)), b = (a1 - a0 - (n - 1) * g) / n;
  return Array.from({ length: n }, (_, i) => [a0 + i * (b + g), a0 + i * (b + g) + b]);
};
const rip = (b, w) => (b < w - 0.01 ? b : undefined);
const getal = (id, label, min, max, std, extra = {}) => ({ id, label, groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min, max, stap: 10, standaard: std, ...extra });
const afw = (std = 'mobelolja') => ({ id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: std });
const MAT = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['konstruktionsvirke', 'panel', 'trall', 'trall_gran', 'lakt'] },
};
const matParam = { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MAT).map(([waarde, m]) => ({ waarde, label: m.label })) };
const bevParam = { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'varmforzinkad', opties: [{ waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }, { waarde: 'rvs_a2', label: 'RVS A2' }] };

// ===================================================================== C-bijzettafel
export const cBijzettafel = { // #42
  id: 'cbijzettafel', naam: 'Bijzettafel C-vorm', sv: 'Soffbord C-format', categorie: 'Woonkamer', buiten: false,
  beschrijving: 'C-vormig tafeltje van verlijmde planken: de voet schuift onder de bank, het blad hangt boven de zitting – voor laptop of koffie.',
  parameters: [getal('lengte', 'Diepte (reikwijdte)', 300, 600, 420, { hint: 'hoe ver het blad boven de bank komt' }), getal('breedte', 'Breedte', 250, 500, 330), getal('hoogte', 'Hoogte', 500, 750, 620, { hint: 'armleuning + ± 5 cm' }), afw()],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, W = p.breedte, H = p.hoogte, t = 21, pl = '21x118';
    const xs = L / 2 - t;                                  // staander aan de +x-kant
    const paneel = (naam, x0, x1, z0, z1, langsX) => {
      for (const [y0, y1] of plankjes(-W / 2, W / 2, 118, 0)) b.blok({ naam, doorsnede: pl, verlijmd: true, min: [x0, y0, z0], max: [x1, y1, z1], rip: rip(y1 - y0, 118), ripSneden: 2, opmerking: langsX ? 'verlijmd paneel' : 'verlijmd paneel, nerf verticaal' });
    };
    paneel('Blad', -L / 2, L / 2, H - t, H, true);
    paneel('Staander', xs, L / 2, t, H - t, false);
    paneel('Voet', -L / 2, L / 2, 0, t, true);
    const ys = plankjes(-W / 2, W / 2, 118, 0).map(([a, c]) => (a + c) / 2);
    // blad aan de staander: hoekklos in de binnenhoek (van binnenuit, geen schroef door het blad)
    hoekklos(assen(b), { van: [L / 2 - t - 21, -W / 2 + 20, H - t - 43], tot: [L / 2 - t, W / 2 - 20, H - t], maat: '21x43', doelen: [{ dir: [1, 0, 0], dikte: t, label: 'klos–staander' }, { dir: [0, 0, 1], dikte: t, label: 'klos–blad' }] });
    for (const y of ys) {
      b.schroef({ pos: [L / 2 - t / 2, y, 0], dir: [0, 0, 1], door: t, ontvang: H - 2 * t, inslag: 35, type: 'traskruv', label: 'voet–staander (van onderaf) + 2 deuvels' });
    }
    const n = ys.length;
    b.lijmen(Math.ceil((3 * (n - 1) * t * L * 1e-6 * 200) / 5) + 4);
    b.extraTijd.push({ label: '3 panelen verlijmen + vlak schuren', min: 3 * (15 + (n - 1) * 6) });
    b.buiging({ naam: 'Blad (uitkragend, laptop 5 kg)', L: L - t, t, w: W, n: 1, P: 50, soort: 'uitkraging' });
    b.melding('info', 'Verbind de hoeken met lijm + deuvels Ø8 (of een paar verzonken schroeven met houten stopjes). Het tafeltje is stabiel zolang de voet onder de bank staat.');
    b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
    b.maat('voor', [L / 2, 0, 0], [L / 2, 0, H], 'v', 'rechts', 0);
    b.maat('zij', [0, -W / 2, H], [0, W / 2, H], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${L} × ${W} × ${H} mm, ${n} planken per paneel`);
    b.stap('Verlijm drie panelen (blad, staander, voet) uit planken 21 × 118, rip de buitenste planken op breedte; na 24 uur vlak schuren.');
    b.stap('Zaag de panelen op lengte, boor deuvelgaten in de kopse kanten van de staander en in blad en voet.');
    b.stap('Lijm en klem blad en voet aan de staander; controleer de haaksheid. Rond de randen af en werk af.');
  },
};

// ===================================================================== wandklaptafel
export const wandklaptafel = { // #18
  id: 'wandklaptafel', naam: 'Opklapbare wandtafel (balkon)', sv: 'Fällbart väggbord', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Tafelblad aan een muurregel met scharnieren, op twee opklapbare consoles. Neergeklapt blijft er bijna niets van over – ideaal voor een klein balkon.',
  parameters: [getal('lengte', 'Lengte', 500, 1400, 800), getal('diepte', 'Diepte', 250, 500, 400), getal('hoogte', 'Hoogte blad', 700, 1100, 750, { hint: 'tafel 750, bar 1050' }), matParam, bevParam, afw('traolja')],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, H = p.hoogte, tb = 28;
    b.blok({ naam: 'Muurregel', doorsnede: '45x70', min: [-L / 2, -45, H - tb - 70], max: [L / 2, 0, H - tb], opmerking: 'bovenkant 2° afschuinen naar voren' });
    // blad: planken in de lengte, met twee klampen eronder
    const kl = [-L / 2 + 60, L / 2 - 60 - 28];
    for (const x of kl) b.blok({ naam: 'Klamp', doorsnede: '28x70', min: [x, -D + 20, H - tb - 70], max: [x + 28, -45, H - tb] });
    for (const [y0, y1] of plankjes(-D, 0, 120, 5)) {
      b.blok({ naam: 'Bladplank', doorsnede: '28x120', min: [-L / 2, y0, H - tb], max: [L / 2, y1, H], rip: rip(y1 - y0, 120), ripSneden: 1, opmerking: 'randen afronden' });
      const lo = Math.max(y0 + 8, -D + 28), hi = Math.min(y1 - 8, -53);   // deel van de plank boven de klamp
      const ys2 = hi - lo >= 16 ? [lo + (hi - lo) * 0.2, lo + (hi - lo) * 0.8].map((v, k2, a) => (k2 === 1 && a[1] - a[0] < 16 ? Math.min(hi, a[0] + 16) : v)) : hi >= lo ? [(lo + hi) / 2] : [];
      for (const x of kl) for (const y of ys2) b.schroef({ vanAchter: true, pos: [x + 14, y, H], dir: [0, 0, -1], door: tb, ontvang: 70, inslag: 30, type: 'trallskruv', label: 'bladplank–klamp' });
    }
    for (let i = 0; i < 4; i++) b.gat({ pos: [-L / 2 + 60 + (i * (L - 120)) / 3, -45, H - tb - 35], dir: [0, 1, 0], d: 10, L: 45, label: 'muurplug/keilbout Ø8' });
    for (const x of [-L / 2 + 150, L / 2 - 150]) b.beslag({ id: 'gangjarn75', pos: [x, -45 - 20, H - tb], n: [0, 0, -1], as: [0, 1, 0], draaias: [1, 0, 0], maat: [75, 35, 2], label: 'scharnier 75', toelichting: 'blad aan de muurregel (onderkant blad)' });
    const nk = L > 1000 ? 3 : 2;
    for (let i = 0; i < nk; i++) b.beslag({ id: 'klapkonsol', pos: [-L / 2 + (L * (i + 0.5)) / nk + (nk === 3 && i === 1 ? 0 : 0), -45, H - tb - 170], n: [0, -1, 0], as: [0, 0, 1], maat: [300, 30, 30], label: 'klapconsole', toelichting: 'opklapbare console onder het blad, op de muurregel' });
    for (let i = 0; i < nk; i++) {
      const x = -L / 2 + 150 + (i * (L - 300)) / (nk - 1);
      const r = Math.min(300, D - 80);
      b.bekleding({ naam: 'Klapconsole', poly: [[x, -45, H - tb], [x, -45 - r, H - tb], [x, -45, H - tb - r]], n: [1, 0, 0], as: [0, -1, 0], t: 4, kleur: '#2b2b2b' });
    }
    b.buiging({ naam: 'Bladplank (leunen, 30 kg)', L: (L - 300) / (nk - 1), t: tb, w: 120, n: 2, P: 300 });
    b.melding('let op', 'Muurregel met keilbouten of 4 pluggen 8 mm in steen (niet in gipsplaat). Klapconsoles van minstens 50 kg per stuk.');
    b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
    b.maat('zij', [0, -D, H], [0, 0, H], 'h', 'boven', 0);
    b.maat('zij', [0, -D, 0], [0, -D, H], 'v', 'links', 0);
    b.infoRegel('Blad', `${L} × ${D} mm op ${H} mm hoogte, ${nk} klapconsoles`);
    b.stap('Zaag muurregel, bladplanken en klampen; rond alle randen af.');
    b.stap('Schroef de bladplanken op de klampen (5 mm spleet) – zo wordt het blad één geheel.');
    b.stap('Bevestig de muurregel waterpas; zet het blad met twee scharnieren op de muurregel en monteer de klapconsoles eronder.');
  },
};

// ===================================================================== palletbank
export const palletbank = { // #14
  id: 'palletbank', naam: 'Palletbank (pallet-stijl)', sv: 'Pallsoffa', categorie: 'Tuin & terras', buiten: true, zitten: true,
  beschrijving: 'Loungebank in pallet-stijl, maar van nieuw geschaafd hout: gestapelde "pallets" als zitting en een staande pallet als rug. Met kussens erop.',
  parameters: [getal('lengte', 'Lengte', 1000, 2000, 1200), getal('diepte', 'Diepte zitting', 600, 900, 800), kussenParameter(), { id: 'lagen', label: 'Lagen (zithoogte)', groep: 'Afmetingen', type: 'getal', min: 1, max: 3, stap: 1, standaard: 2, hint: '± 140 mm per laag, + kussen' }, { id: 'rug', label: 'Rugleuning', groep: 'Afmetingen', type: 'vink', standaard: true }, matParam, bevParam, afw('traolja')],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, X = L / 2, ld = '22x95', reg = '45x95';
    const ns = 4, xs = Array.from({ length: ns }, (_, i) => -X + (i * (L - 45)) / (ns - 1));   // 4 liggers
    const pallet = (z0, label) => {
      for (const x0 of xs) b.blok({ naam: 'Ligger', doorsnede: reg, afschuin: { richting: [0, 0, -1], maat: 15 },  min: [x0, -D / 2, z0 + 22], max: [x0 + 45, D / 2, z0 + 117], opmerking: 'kopse kanten afronden' });
      // onderdek: 3 planken in de lengte
      for (const y of [-D / 2, -47.5, D / 2 - 95]) {
        b.blok({ naam: 'Onderdekplank', doorsnede: ld, min: [-X, y, z0], max: [X, y + 95, z0 + 22] });
        for (const x0 of xs) b.schroef({ paar: true, pos: [x0 + 22.5, y + 47.5, z0], dir: [0, 0, 1], door: 22, ontvang: 95, inslag: 30, type: 'trallskruv', label: `onderdek–ligger (${label})` });
      }
      // bovendek: planken met spleet
      for (const [y0, y1] of plankjes(-D / 2, D / 2, 95, 25)) {
        b.blok({ naam: 'Dekplank', doorsnede: ld, min: [-X, y0, z0 + 117], max: [X, y1, z0 + 139], rip: rip(y1 - y0, 95), ripSneden: 1, opmerking: 'randen afronden' });
        for (const x0 of xs) b.schroef({ vanAchter: true, pos: [x0 + 22.5, (y0 + y1) / 2, z0 + 139], dir: [0, 0, -1], door: 22, ontvang: 95, inslag: 30, type: 'trallskruv', label: `dekplank–ligger (${label})` });
      }
    };
    for (let i = 0; i < p.lagen; i++) pallet(i * 139, `laag ${i + 1}`);
    const Hs = p.lagen * 139;
    for (let i = 1; i < p.lagen; i++) for (const x of [-X + 200, X - 200]) for (const sy of [1, -1]) b.hoekijzer({ c: [x, sy * 47.5, i * 139], nA: [0, 0, 1], nB: [0, sy, 0], been: [35, 20], toelichting: 'lagen aan elkaar (binnenkant)' });
    if (p.rug) {
      // staande pallet achter de zitting: liggers verticaal, dekplanken naar voren
      const ya = D / 2, Hr = Math.max(Hs + 400, 750);
      const xr = xs;
      for (const x0 of xr) b.blok({ naam: 'Rugligger', doorsnede: reg, min: [x0, ya + 22, 0], max: [x0 + 45, ya + 117, Hr], opmerking: 'bovenkant afronden' });
      for (const [z0, z1] of plankjes(0, Hr, 95, 25)) {
        b.blok({ naam: 'Rugplank', doorsnede: ld, min: [-X, ya, z0], max: [X, ya + 22, z1], rip: rip(z1 - z0, 95), ripSneden: 1, opmerking: 'randen afronden' });
        for (const x0 of xr) b.schroef({ vanAchter: true, pos: [x0 + 22.5, ya, (z0 + z1) / 2], dir: [0, 1, 0], door: 22, ontvang: 95, inslag: 30, type: 'trallskruv', label: 'rugplank–rugligger' });
      }
      for (const x of [-X + 150, -X / 3, X / 3, X - 150]) b.hoekijzer({ c: [x, ya, Hs], nA: [0, 0, 1], nB: [0, -1, 0], toelichting: 'rug aan de zitting' });
      b.melding('info', `Rug ${Hr - Hs} mm boven de dekplanken; met een zitkussen van 10 cm en een rugkussen zit het als een loungebank.`);
      b.buiging({ naam: 'Rugplank (achterover leunen)', L: (L - 45) / (ns - 1), t: 22, w: 95, n: 2, P: 400 });
    }
    if (p.kussens && p.kussens !== 'geen') kussenRij(b, { merk: p.kussens, lengte: L, diepte: D - (p.rug ? 140 : 0), as: [1, 0, 0],
      zit: (u, v) => [-X + u, -D / 2 + v, Hs], ...(p.rug ? { nRug: [0, -1, 0], rug: (u, s2) => [-X + u, D / 2, Hs + s2] } : {}) });
    b.buiging({ naam: 'Dekplank (1 persoon)', L: (L - 45) / (ns - 1), t: 22, w: 95, n: 3, P: 1000 });
    b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, Hs], 'v', 'links', 0);
    b.maat('zij', [0, -D / 2, 0], [0, D / 2 + (p.rug ? 117 : 0), 0], 'h', 'onder', 0);
    b.infoRegel('Zithoogte', `${Hs} mm + kussen`);
    b.stap('Zaag liggers en planken; rond alle randen en kopse kanten af (dat maakt het verschil met een echte pallet).');
    b.stap(`Bouw ${p.lagen} "pallets": onderdek, 4 liggers op hun kant, bovendek met 25 mm spleet.`);
    if (p.rug) b.stap('Bouw de rug als staande pallet en zet hem met hoekijzers tegen de achterkant van de zitting.');
    b.stap('Stapel de lagen, zet ze aan elkaar met hoekijzers en werk af. Leg er kussens op.');
  },
};

// ===================================================================== containerberging
const BAKKEN = { '140': { b: 480, d: 555, h: 1070, label: '140 liter' }, '240': { b: 580, d: 740, h: 1075, label: '240 liter' }, '370': { b: 685, d: 860, h: 1100, label: '370 liter' } };
export const containerberging = { // #26
  id: 'containerberging', naam: 'Containerberging', sv: 'Soptunnegömma', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Ombouw voor 1–3 afvalcontainers: lattenwanden met luchtspleten, per container een deur en een klepdeksel dat schuin naar voren afloopt.',
  parameters: [{ id: 'bakken', label: 'Containers', groep: 'Afmetingen', type: 'getal', min: 1, max: 3, stap: 1, standaard: 2 }, { id: 'type', label: 'Containermaat', groep: 'Afmetingen', type: 'keuze', standaard: '240', opties: Object.entries(BAKKEN).map(([waarde, x]) => ({ waarde, label: x.label })) }, matParam, bevParam, afw('linoljefarg')],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const bak = BAKKEN[p.type], n = p.bakken;
    const vak = bak.b + 200, D = bak.d + 120, Hf = bak.h + 150, helling = rad(6);
    const B = n * vak + 45, X = B / 2, yv = -D / 2, ya = D / 2;
    const zT = (y) => Hf + (y - yv) * Math.tan(helling);   // bovenkant zijregels (oplopend naar achter)
    const zB = (y) => zT(y) - 70 / Math.cos(helling);
    const st = '45x70', lat = '22x95', g = 10;
    const xf = Array.from({ length: n + 1 }, (_, i) => -X + i * vak);   // linkerkant van elk frame
    for (const x0 of xf) {
      b.blok({ naam: 'Voorpaal', doorsnede: st, min: [x0, yv, 0], max: [x0 + 45, yv + 70, zB(yv)] });
      b.blok({ naam: 'Achterpaal', doorsnede: st, min: [x0, ya - 70, 0], max: [x0 + 45, ya, zB(ya - 70)] });
      b.deel({ naam: 'Zijregel boven', doorsnede: st, poly: [[x0, yv, zB(yv)], [x0, ya, zB(ya)], [x0, ya, zT(ya)], [x0, yv, zT(yv)]], n: [1, 0, 0], as: norm([0, 1, Math.tan(helling)]), lengte: D / Math.cos(helling), hoekA: 6, hoekB: 6, opmerking: 'uiteinden loodrecht' });
      for (const y of [yv + 35, ya - 35]) b.schroef({ pos: [x0 + 22.5, y, zT(y)], dir: [0, 0, -1], door: 70, ontvang: 300, inslag: 70, type: 'konstruktionsskruv6', label: 'zijregel–paal (van boven, onder het deksel)' });
      b.blok({ naam: 'Zijregel onder', doorsnede: st, min: [x0, yv + 70, 150], max: [x0 + 45, ya - 70, 220] });
      for (const [y, d] of [[yv, 1], [ya, -1]]) b.schroef({ pos: [x0 + 22.5, y, 185], dir: [0, d, 0], door: 70, ontvang: D - 140, inslag: 80, type: 'konstruktionsskruv6', label: 'paal–zijregel' });
    }
    // voordorpel per vak (deuren slaan ertegen)
    for (let k = 0; k < n; k++) {
      const a = xf[k] + 45, c = xf[k + 1];
      b.blok({ naam: 'Voordorpel', doorsnede: '45x95', min: [a, yv, zB(yv) - 95], max: [c, yv + 45, zB(yv)] });
      for (const [x, d] of [[a - 45, 1], [c + 45, -1]]) b.schroef({ paar: true, pos: [x, yv + 22.5, zB(yv) - 47.5], dir: [d, 0, 0], door: 45, ontvang: 300, inslag: 80, type: 'konstruktionsskruv6', label: 'paal–voordorpel' });
    }
    // lattenwanden: achter en de twee buitenzijden, 10 mm luchtspleet
    const zTop = zB(yv) - 5;
    for (const [z0, z1] of plankjes(60, zTop, 95, g)) {
      b.blok({ naam: 'Achterlat', doorsnede: lat, min: [-X, ya, z0], max: [X, ya + 22, z1], rip: rip(z1 - z0, 95), ripSneden: 1 });
      for (const x0 of xf) b.schroef({ vanAchter: true, pos: [x0 + 22.5, ya + 22, (z0 + z1) / 2], dir: [0, -1, 0], door: 22, ontvang: 70, inslag: 30, type: 'trallskruv', label: 'lat–paal' });
      for (const s of [1, -1]) {
        b.blok({ naam: 'Zijlat', doorsnede: lat, min: [s > 0 ? X : -X - 22, yv, z0], max: [s > 0 ? X + 22 : -X, ya + 22, z1], rip: rip(z1 - z0, 95), ripSneden: 1 });
        for (const y of [yv + 35, ya - 35]) b.schroef({ vanAchter: true, paar: true, pos: [s * (X + 22), y, (z0 + z1) / 2], dir: [-s, 0, 0], door: 22, ontvang: 45, inslag: 16, type: 'trallskruv', label: 'zijlat–paal (van binnenuit)' });
      }
    }
    // aanslagstijlen op de voorpalen (2 lagen: in het vlak van het deurkader) voor het korte blad van de
    // T-scharnieren en de overvalsluiting; achter de slotkant van elke deur een smalle deuraanslag
    const AS = xf.map((x0, i) => (i === 0 ? [-X - 22, -X + 73] : i === n ? [X - 73, X + 22] : [x0 - 25, x0 + 70]));
    const zA1 = zB(yv) - 5;
    AS.forEach(([a0, a1], i) => {
      for (const [y0, naam] of [[yv - 22, 'Aanslagstijl'], [yv - 44, 'Aanslagstijl voor']]) b.blok({ naam, doorsnede: lat, min: [a0, y0, 60], max: [a1, y0 + 22, zA1], opmerking: 'op de voorpaal: kort blad van de T-scharnieren' });
      b.lijmLijn([a0, yv - 22, 60], [a0, yv - 22, zA1]); b.lijmen(1);
      for (const z of [150, (60 + zA1) / 2, zA1 - 120]) b.schroef({ pos: [xf[i] + 22.5, yv - 44, z], dir: [0, 1, 0], door: 44, ontvang: 70, inslag: 40, type: 'trallskruv', label: 'aanslagstijl–voorpaal' });
      if (i > 0) {
        const l1 = a0 + 25;
        b.blok({ naam: 'Deuraanslag', doorsnede: lat, rip: 50, ripSneden: 1, min: [a0 - 25, yv, 120], max: [l1, yv + 22, zB(yv) - 100], opmerking: '22 × 95 op 50 gerept: de gesloten deur valt hiertegen' });
        for (const z of [200, zB(yv) - 180]) b.schroef({ pos: [a0 + 12, yv + 22, z], dir: [0, -1, 0], door: 22, ontvang: 22, inslag: 13, type: 'traskruv', label: 'deuraanslag–aanslagstijl (van binnen)' });
      }
    });
    // per vak: deur (verticale latten met kader) en klepdeksel
    for (let k = 0; k < n; k++) {
      b.begin('Deur', 'latten met een kader (stijlen, regels, schoor) aan de buitenkant');
      const xa = AS[k][1] + 3, xb = AS[k + 1][0] - 3, zd0 = 60, zd1 = zB(yv) - 5;
      for (const [x0, x1] of plankjes(xa, xb, 95, 8)) b.blok({ naam: 'Deurlat', doorsnede: lat, min: [x0, yv - 22, zd0], max: [x1, yv, zd1], rip: rip(x1 - x0, 95), ripSneden: 1 });
      // kader: stijlen over de volle hoogte, regels ertussen, schoor van hoek tot hoek (past met twee zaagsneden)
      const yk = yv - 44, ks = 95, xi0 = xa + ks, xi1 = xb - ks, zk = [zd0, zd1 - ks];
      const vast = (lo0, hi0, zs) => { for (const [x0, x1] of plankjes(xa, xb, 95, 8)) { const lo = Math.max(x0, lo0) + 12, hi = Math.min(x1, hi0) - 12; if (hi >= lo) for (const z of zs) for (const xm of hi - lo >= 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) b.schroef({ paar: true, pos: [xm, yv, z], dir: [0, -1, 0], door: 22, ontvang: 22, inslag: 13, type: 'traskruv', label: 'deurlat–kader (van binnen)' }); } };
      for (const [x0, x1] of [[xa, xi0], [xi1, xb]]) { b.blok({ naam: 'Deurstijl', doorsnede: lat, min: [x0, yk, zd0], max: [x1, yk + 22, zd1], opmerking: 'kader: over de volle hoogte' }); vast(x0, x1, [zd0 + 120, (zd0 + zd1) / 2, zd1 - 120]); }
      for (const z of zk) { b.blok({ naam: 'Deurregel', doorsnede: lat, min: [xi0, yk, z], max: [xi1, yk + 22, z + ks], opmerking: 'kader: tussen de stijlen' }); vast(xi0, xi1, [z + ks / 2]); }
      const xl = xi0, xr = xi1, z0 = zk[0] + ks, z1 = zk[1];
      const { hart } = schoor(assen(b), { naam: 'Deurschoor', maat: lat, u0: xl, v0: z0, u1: xr, v1: z1, vlak: yk, opmerking: 'elk eind twee zaagsneden: langs de regel en langs de stijl – past precies in de hoek' });
      for (const [x0, x1] of plankjes(xa, xb, 95, 8)) {
        const xm = Math.min(Math.max((x0 + x1) / 2, xl + 70), xr - 70), zc = hart(xm);
        if (xm > x0 + 10 && xm < x1 - 10) for (const dz of [-22, 22]) b.schroef({ pos: [xm, yv, zc + dz], dir: [0, -1, 0], door: 22, ontvang: 22, inslag: 16, type: 'traskruv', label: 'deurlat–schoor (van binnen)' });
      }
      b.beslag({ id: 'overfallshake', pos: [xb, yk, (zd0 + zd1) / 2], n: [0, -1, 0], as: [1, 0, 0], maat: [160, 35, 4], label: 'overvalsluiting', toelichting: 'deurtjes dicht (of een knevel)' });
      for (const z of zk) b.beslag({ id: 'tgangjarn', pos: [xa + 150, yk, z + ks / 2], n: [0, -1, 0], as: [1, 0, 0], draaias: [0, 0, 1], pen: [xa, yk, z + ks / 2], maat: [300, 40, 3], label: 'T-scharnier', toelichting: 'deur aan de voorpaal, op de regels' });
      b.eind();
      b.begin('Deksel', 'latten op twee klampen, scharnieren achter');
      // deksel: latten dwars in het hellende vlak, op twee klampen
      const ca = Math.cos(helling), sa = Math.sin(helling), d = [0, ca, sa], nn = [0, -sa, ca];
      const ys0 = yv - 40, Ls = (ya + 22 - ys0) / ca, P0 = [0, ys0, zT(ys0)];
      // deksel stopt 3 mm vóór de vaste achterlijst (95 breed); de scharnieren lopen over die naad
      const LsD = Ls - 95 - 3, yKl = P0[1] + LsD * ca - 15;
      const dx0 = xf[k] + 25, dx1 = xf[k + 1] + 20;
      const Q = (s2, x, hh = 0) => [x, P0[1] + s2 * d[1] + hh * nn[1], P0[2] + s2 * d[2] + hh * nn[2]];
      for (const [s0, s1] of plankjes(0, LsD, 95, 5)) {
        b.deel({ naam: 'Dekselplank', doorsnede: lat, poly: [Q(s0, dx0), Q(s0, dx1), Q(s1, dx1), Q(s1, dx0)], n: nn, as: [1, 0, 0], lengte: dx1 - dx0, rip: rip(s1 - s0, 95), ripSneden: 1, opmerking: 'voorkant afronden' });
      }
      for (const xk of [xf[k] + 45 + 10, xf[k + 1] - 10 - 22]) {
        const pk = [[xk, ys0 + 60, zT(ys0 + 60)], [xk, yKl, zT(yKl)], [xk, yKl, zT(yKl) - 70 / ca], [xk, ys0 + 60, zT(ys0 + 60) - 70 / ca]];
        const geschikt = xk > xf[k] + 45 && xk + 22 < xf[k + 1];
        if (geschikt) {
          b.deel({ naam: 'Dekselklamp', doorsnede: '22x95', poly: pk.map(([x, y, z], i) => [x, y, z]), n: [1, 0, 0], as: norm([0, 1, Math.tan(helling)]), lengte: (yKl - ys0 - 60) / ca, hoekA: 6, hoekB: 6, rip: 70 / ca < 94.99 ? 70 : undefined, ripSneden: 1 });
          for (const [s0, s1] of plankjes(0, LsD, 95, 5)) { const lo = Math.max(s0 + 10, (68 - (ys0 - P0[1])) / ca), hi = Math.min(s1 - 10, (yKl - 8 - P0[1]) / ca); if (hi - lo >= 0) for (const sm of hi - lo >= 16 ? [lo, hi] : [(lo + hi) / 2]) b.schroef({ vanAchter: true, pos: Q(sm, xk + 11, 22), dir: [0, sa, -ca], door: 22, ontvang: 60, inslag: 20, type: 'trallskruv', label: 'dekselplank–klamp' }); }
        }
      }
      for (const dx of [-35, 35]) b.gat({ pos: Q(47.5, (dx0 + dx1) / 2 + dx, 22), dir: nn.map((v) => -v), d: 30, L: 22, label: 'greepgat (2× Ø30, ertussen uitzagen)' });
      // T-scharnier: lang blad op het deksel, kort blad op de vaste achterlijst, pen in de naad
      for (const x of [dx0 + 80, dx1 - 80]) b.beslag({ id: 'tgangjarn', pos: Q(LsD - 100, x, 22), n: nn, as: d.map((v) => -v), draaias: [1, 0, 0], pen: Q(LsD + 1.5, x, 22), maat: [200, 40, 3], label: 'T-scharnier', toelichting: 'lang blad op het deksel, kort blad op de vaste achterlijst' });
      b.eind();
    }
    // vaste achterlijst bovenop over de volle breedte: hier scharnieren de deksels tegen
    {
      const ca = Math.cos(helling), sa = Math.sin(helling), d = [0, ca, sa], nn = [0, -sa, ca];
      const ys0 = yv - 40, Ls = (ya + 22 - ys0) / ca, P0 = [0, ys0, zT(ys0)];
      const Q = (s2, x, hh = 0) => [x, P0[1] + s2 * d[1] + hh * nn[1], P0[2] + s2 * d[2] + hh * nn[2]];
      b.deel({ naam: 'Achterlijst (vast)', doorsnede: lat, poly: [Q(Ls - 95, -X - 22), Q(Ls - 95, X + 22), Q(Ls, X + 22), Q(Ls, -X - 22)], n: nn, as: [1, 0, 0], lengte: B + 44, opmerking: 'vast op de zijregels; de deksels scharnieren hiertegen' });
      for (const x0 of xf) for (const dx of [12, 33]) b.schroef({ pos: Q(Ls - 47.5, x0 + dx, 22), dir: nn.map((v) => -v), door: 22, ontvang: 70, inslag: 40, type: 'trallskruv', label: 'achterlijst–zijregel' });
    }
    b.melding('info', `Containers ${bak.label} (${bak.b} × ${bak.d} × ${bak.h} mm) passen met ± 70 mm speling opzij. Zet de palen op tegels; verankeren tegen wind kan met grondpennen. Een dekselketting of -stop voorkomt dat het deksel doorslaat.`);
    b.buiging({ naam: 'Dekselplank (sneeuw 2,5 kN/m²)', L: vak, t: 22, w: 95, n: 1, P: 0.625 * 2.5e-3 * 95 * vak * 1.5 });
    b.maat('voor', [-X - 22, 0, 0], [X + 22, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-X - 22, 0, 0], [-X - 22, 0, zT(yv)], 'v', 'links', 0);
    b.maat('zij', [0, yv - 44, 0], [0, ya + 22, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat', `${Math.round(B + 44)} × ${Math.round(D + 66)} × ${Math.round(zT(ya + 22) + 22)} mm`);
    b.infoRegel('Vakken', `${n} × ${vak - 45} mm breed, ${D - 70} mm diep`);
    b.stap('Zaag palen, zijregels (bovenste met beide uiteinden 6° loodrecht), voordorpels en latten.');
    b.stap('Maak per scheiding een frame: voor- en achterpaal met de onderste zijregel; zet de frames rechtop op tegels en verbind ze met de voordorpels.');
    b.stap('Leg de bovenste zijregels op de palen (hoekijzers) en schroef de achter- en zijlatten met 10 mm spleet.');
    b.stap('Maak per vak een deur (latten op Z-klampen) en een deksel (latten dwars op twee klampen); hang ze op met T-scharnieren.');
  },
};

// ===================================================================== afkortzaagtafel
export const afkortzaagtafel = { // #81
  id: 'afkortzaagtafel', naam: 'Afkortzaagtafel met verlenging', sv: 'Kapsågsbänk', categorie: 'Werkplaats', buiten: false,
  beschrijving: 'Werkbank met een verlaagd middendeel voor de afkortzaag, zodat de zaagtafel gelijk ligt met de vleugels links en rechts (lange planken ondersteund). Onderplank voor opslag.',
  parameters: [getal('lengte', 'Lengte', 1800, 3000, 2400), getal('diepte', 'Diepte', 500, 750, 600), getal('hoogte', 'Werkhoogte (vleugels)', 850, 950, 900), getal('zaagHoogte', 'Hoogte zaagtafel boven de voet', 60, 150, 100, { hint: 'meet je zaag: voet → tafel' }), getal('zaagBreedte', 'Breedte zaagvak', 450, 800, 600), afw('geen')],
  groepen: () => ['konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, H = p.hoogte, Wz = p.zaagBreedte, X = L / 2, xm = Wz / 2;
    const tb = 45, zp = H - p.zaagHoogte;                  // bovenkant platform
    if ((X - xm) < 400) { b.melding('fout', 'Vleugels te kort: maak de tafel langer of het zaagvak smaller.'); b.afbreken(); return; }
    const poot = '45x70', reg = '45x95', pl = '45x145';
    const yv = -D / 2, ya = D / 2;
    const potenX = [-X, -xm - 45, xm, X - 45];             // linkerkant van elke poot
    for (const x0 of potenX) for (const y0 of [yv, ya - 70]) b.blok({ naam: 'Poot', doorsnede: poot, min: [x0, y0, 0], max: [x0 + 45, y0 + 70, H - tb] });
    // dwarsregels (in de diepte) tussen voor- en achterpoot; bij het zaagvak een extra lagere regel binnen het vak
    for (const [i, x0] of potenX.entries()) {
      for (const [z, naam] of [[H - tb - 95, 'Dwarsregel vleugel'], [150, 'Dwarsregel onder']]) {
        b.blok({ naam, doorsnede: reg, min: [x0, yv + 70, z], max: [x0 + 45, ya - 70, z + 95] });
        for (const [y, d] of [[yv, 1], [ya, -1]]) b.schroef({ pos: [x0 + 22.5, y, z + 47.5], dir: [0, d, 0], door: 70, ontvang: D - 140, inslag: 80, type: 'konstruktionsskruv6', label: 'poot–dwarsregel' });
      }
      if (i === 1 || i === 2) {
        const xx = i === 1 ? x0 + 45 : x0 - 45, z = zp - tb - 95;
        b.blok({ naam: 'Dwarsregel zaagvak', doorsnede: reg, min: [xx, yv, z], max: [xx + 45, ya, z + 95] });
        for (const y of [yv + 35, ya - 35]) b.schroef({ paar: true, pos: [i === 1 ? xx + 45 : xx, y, z + 47.5], dir: [i === 1 ? -1 : 1, 0, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv5', label: 'dwarsregel zaagvak–poot' });
      }
    }
    // langsregels voor/achter onder de vleugels (stijfheid)
    for (const [a, c] of [[-X + 45, -xm - 45], [xm + 45, X - 45]]) for (const y0 of [yv, ya - 45]) {
      b.blok({ naam: 'Langsregel', doorsnede: reg, min: [a, y0, H - tb - 95], max: [c, y0 + 45, H - tb] });
      for (const [x, d] of [[a - 45, 1], [c + 45, -1]]) for (const z of [H - tb - 70, H - tb - 25]) b.schroef({ pos: [x, y0 + 22.5, z], dir: [d, 0, 0], door: 45, ontvang: c - a, inslag: 80, type: 'konstruktionsskruv6', label: 'poot–langsregel' });
    }
    // bladen: vleugels en verlaagd platform, planken 45×145 in de lengte
    for (const [a, c, z, naam] of [[-X, -xm, H - tb, 'Vleugelplank'], [xm, X, H - tb, 'Vleugelplank'], [-xm, xm, zp - tb, 'Platformplank']]) {
      for (const [y0, y1] of plankjes(yv, ya, 145, 3)) {
        b.blok({ naam, doorsnede: pl, min: [a, y0, z], max: [c, y1, z + tb], rip: rip(y1 - y0, 145), ripSneden: 1 });
        const xsch = naam === 'Platformplank' ? [a + 22.5, c - 22.5] : a < 0 ? [-X + 22.5, -xm - 22.5] : [xm + 22.5, X - 22.5];
        for (const x of xsch) for (const dx of [-11, 11]) b.schroef({ vanAchter: true, pos: [x + dx, Math.min(Math.max((y0 + y1) / 2, yv + 70 + 12), ya - 70 - 12), z + tb], dir: [0, 0, -1], door: tb, ontvang: 95, inslag: 50, type: 'konstruktionsskruv5', label: 'plank–dwarsregel' });
      }
    }
    // onderplank over de hele lengte
    for (const [y0, y1] of plankjes(yv + 70, ya - 70, 145, 10)) {
      // onderplanken liggen op de onderste dwarsregels (tot over de regels heen)
      for (const [a, c] of [[-X, -xm], [xm, X]]) {
        b.blok({ naam: 'Onderplank', doorsnede: pl, min: [a, y0, 245], max: [c, y1, 290], rip: rip(y1 - y0, 145), ripSneden: 1 });
        for (const x of [a + 22.5, c - 22.5]) for (const dy of (y1 - y0 >= 70 ? [-0.25, 0.25] : [0])) b.schroef({ vanAchter: true, pos: [x, (y0 + y1) / 2 + dy * (y1 - y0), 290], dir: [0, 0, -1], door: 45, ontvang: 95, inslag: 50, type: 'konstruktionsskruv5', label: 'onderplank–dwarsregel' });
      }
    }
    b.buiging({ naam: 'Vleugelplank (plank + leunen 40 kg)', L: X - xm - 45, t: tb, w: 145, n: 2, P: 400 });
    b.buiging({ naam: 'Platformplank (zaag 25 kg)', L: Wz, t: tb, w: 145, n: 2, P: 250 });
    b.melding('info', `Zet de zaag op het platform met 4 schroeven; de zaagtafel komt dan precies op ${H} mm, gelijk met de vleugels. Een aanslaglat met maatlint op een vleugel maakt het af.`);
    b.maat('voor', [-X, 0, H], [X, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-xm, 0, zp], [xm, 0, zp], 'h', 'boven', 1);
    b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
    b.maat('voor', [xm, 0, zp], [xm, 0, H], 'v', 'rechts', 0);
    b.infoRegel('Zaagvak', `${Wz} mm breed, ${p.zaagHoogte} mm verlaagd`);
    b.stap('Zaag poten, regels en planken (zaaglijst). Meet eerst je afkortzaag: hoogte van de voet tot de zaagtafel.');
    b.stap('Maak vier potenparen met dwarsregels (bij het zaagvak ook de lagere dwarsregel) en verbind ze met de langsregels.');
    b.stap('Schroef de vleugelplanken en de platformplanken op de dwarsregels; leg de onderplanken.');
    b.stap('Zet de zaag vast, controleer met een rei dat zaagtafel en vleugels gelijk liggen (onderleggen indien nodig).');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [cBijzettafel, wandklaptafel, palletbank, containerberging, afkortzaagtafel];
