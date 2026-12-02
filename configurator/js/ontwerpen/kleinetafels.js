// Kleine tafels: C-bijzettafel (schuift over de bank) en wandklaptafel (balkon).
import { assen, hoekklos } from '../bouwstenen/basis.js';
import { HOUT_BUITEN_TRALL, afwerkingParameter, bevMatParameter, getal, houtsoortParameter } from '../bouwstenen/parameters.js';
import { gelijkePlanken, ripMaat } from '../bouwstenen/verdeel.js';

// ===================================================================== C-bijzettafel
export const cBijzettafel = { // #42
  id: 'cbijzettafel', naam: 'Bijzettafel C-vorm', sv: 'Soffbord C-format', categorie: 'Woonkamer', buiten: false,
  beschrijving: 'C-vormig tafeltje van verlijmde planken: de voet schuift onder de bank, het blad hangt boven de zitting – voor laptop of koffie.',
  parameters: [getal('lengte', 'Diepte (reikwijdte)', 300, 600, 420, { hint: 'hoe ver het blad boven de bank komt' }), getal('breedte', 'Breedte', 250, 500, 330), getal('hoogte', 'Hoogte', 500, 750, 620, { hint: 'armleuning + ± 5 cm' }), afwerkingParameter()],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, W = p.breedte, H = p.hoogte, t = 21, pl = '21x118';
    const xs = L / 2 - t;                                  // staander aan de +x-kant
    const paneel = (naam, x0, x1, z0, z1, langsX, zicht = undefined) => {
      for (const [y0, y1] of gelijkePlanken(-W / 2, W / 2, 118, 0)) b.blok({ naam, zicht, doorsnede: pl, verlijmd: true, min: [x0, y0, z0], max: [x1, y1, z1], rip: ripMaat(y1 - y0, 118), ripSneden: 2, opmerking: langsX ? 'verlijmd paneel' : 'verlijmd paneel, nerf verticaal' });
    };
    paneel('Blad', -L / 2, L / 2, H - t, H, true, 'boven');
    paneel('Staander', xs, L / 2, t, H - t, false);
    paneel('Voet', -L / 2, L / 2, 0, t, true, 'boven');
    const ys = gelijkePlanken(-W / 2, W / 2, 118, 0).map(([a, c]) => (a + c) / 2);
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
  parameters: [getal('lengte', 'Lengte', 500, 1400, 800), getal('diepte', 'Diepte', 250, 500, 400), getal('hoogte', 'Hoogte blad', 700, 1100, 750, { hint: 'tafel 750, bar 1050' }), houtsoortParameter(HOUT_BUITEN_TRALL), bevMatParameter('varmforzinkad'), afwerkingParameter('traolja')],
  groepen: (p) => HOUT_BUITEN_TRALL[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, H = p.hoogte, tb = 28;
    b.blok({ naam: 'Muurregel', doorsnede: '45x70', min: [-L / 2, -45, H - tb - 70], max: [L / 2, 0, H - tb], opmerking: 'bovenkant 2° afschuinen naar voren' });
    // blad: planken in de lengte, met twee klampen eronder
    const kl = [-L / 2 + 60, L / 2 - 60 - 28];
    for (const x of kl) b.blok({ naam: 'Klamp', doorsnede: '28x70', min: [x, -D + 20, H - tb - 70], max: [x + 28, -45, H - tb] });
    for (const [y0, y1] of gelijkePlanken(-D, 0, 120, 5)) {
      b.blok({ naam: 'Bladplank', zicht: 'boven', doorsnede: '28x120', min: [-L / 2, y0, H - tb], max: [L / 2, y1, H], rip: ripMaat(y1 - y0, 120), ripSneden: 1, opmerking: 'randen afronden' });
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

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [cBijzettafel, wandklaptafel];
