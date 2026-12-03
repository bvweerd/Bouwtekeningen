// Keuken: snijplank-/pannendekselrek en dienblad met handgrepen.
import { gelijkePlanken, ripMaat } from '../bouwstenen/verdeel.js';
import { afwerkingParameter, getal } from '../bouwstenen/parameters.js';

// ===================================================================== snijplankrek
export const snijplankrek = { // #66
  id: 'snijplankrek', naam: 'Snijplank-/pannendekselrek', sv: 'Skärbräda- och lockställ', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Rekje voor op het aanrecht of in een kastje: rechtopstaande schotjes op een voetplank.',
  parameters: [{ id: 'vakken', label: 'Aantal vakken', groep: 'Afmetingen', type: 'getal', min: 2, max: 8, stap: 1, standaard: 4 }, getal('vak', 'Breedte vak', 25, 80, 40, { hint: 'snijplanken ± 30, deksels ± 50' }), afwerkingParameter('mobelolja')],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const n = p.vakken, v = p.vak, ts = 15, D = 118;
    const L = n * v + (n + 1) * ts;
    b.blok({ naam: 'Voetplank', zicht: 'boven', doorsnede: '21x118', min: [-L / 2, -D / 2, 0], max: [L / 2, D / 2, 21], opmerking: 'randen afronden, viltjes eronder' });
    for (let i = 0; i <= n; i++) {
      const x0 = -L / 2 + i * (v + ts);
      const hoog = i === 0 || i === n;
      b.blok({ naam: hoog ? 'Eindschot' : 'Schot', doorsnede: '15x95', min: [x0, -47.5, 21], max: [x0 + ts, 47.5, 21 + (hoog ? 160 : 120)], opmerking: 'bovenhoeken afronden' });
      b.schroef({ paar: true, pos: [x0 + ts / 2, 0, 0], dir: [0, 0, 1], door: 21, ontvang: 95, inslag: 20, type: 'traskruv', label: 'voetplank–schot (van onderaf, + lijm)' });
      b.lijmen(1);
    }
    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, 181], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${L} × ${D} × 181 mm, ${n} vakken van ${v} mm`);
    b.stap('Zaag voetplank en schotten; rond de bovenhoeken van de schotten af (R 20) en schuur alles glad.');
    b.stap('Teken de schotten af op de voetplank, lijm ze en schroef van onderaf (voorboren, koppen verzinken).');
    b.stap('Werk af met spijsolie of houtolie (voedselveilig) en plak viltjes onder de voetplank.');
  },
};

// ===================================================================== dienblad
export const dienblad = { // #69
  id: 'dienblad', naam: 'Dienblad met handgrepen', sv: 'Serveringsbricka', categorie: 'Keuken & eetkamer', buiten: false,
  beschrijving: 'Dienblad met bodem van verlijmde latten, lage zijranden en hogere kopse kanten met een greepgat.',
  parameters: [getal('lengte', 'Lengte', 300, 700, 500), getal('breedte', 'Breedte', 200, 450, 330), afwerkingParameter('mobelolja')],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const L = p.lengte, W = p.breedte, tk = 15;
    // kopse kanten (hoog, greepgat) en zijranden (laag)
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - tk : -L / 2;
      b.blok({ naam: 'Kopstuk met greep', doorsnede: '15x95', min: [x0, -W / 2, 0], max: [x0 + tk, W / 2, 95], opmerking: 'greepgat 25 × 110 mm (2 gaten Ø25 + decoupeerzaag), bovenkant afronden', rip: undefined });
      b.gat({ pos: [s > 0 ? L / 2 : -L / 2, -42.5, 65], tot: [s > 0 ? L / 2 : -L / 2, 42.5, 65], dir: [-s, 0, 0], d: 25, L: tk, label: 'greepgat 25 × 110 (2× Ø25 hart op hart 85, ertussen uitzagen)' });
      const y0 = s > 0 ? W / 2 - tk : -W / 2;
      b.blok({ naam: 'Zijrand', doorsnede: '15x69', min: [-L / 2 + tk, y0, 0], max: [L / 2 - tk, y0 + tk, 50], rip: 50, opmerking: 'gerept op 50 mm' });
      for (const sy of [1, -1]) for (const dz of [-8, 8]) b.gat({ pos: [s * (L / 2 - 4), sy * (W / 2 - tk / 2), 25 + dz], dir: [-s, 0, 0], d: 6, L: tk - 4 + 18, label: 'blinde deuvel Ø6 + lijm (kopstuk–zijrand)' });
    }
    // bodem: latten 15×69 in de lengte, ingelijmd tussen de randen
    for (const [y0, y1] of gelijkePlanken(-W / 2 + tk, W / 2 - tk, 69, 0)) {
      b.blok({ naam: 'Bodemlat', doorsnede: '15x69', verlijmd: true, min: [-L / 2 + tk, y0, 0], max: [L / 2 - tk, y1, 15], rip: ripMaat(y1 - y0, 69), ripSneden: 1 });
      for (const s of [1, -1]) b.gat({ pos: [s * (L / 2 - 4), (y0 + y1) / 2, 7.5], dir: [-s, 0, 0], d: 6, L: tk - 4 + 18, label: 'blinde deuvel Ø6 + lijm (kopstuk–bodem)' });
    }
    b.lijmen(6);
    b.maat('voor', [-L / 2, 0, 95], [L / 2, 0, 95], 'h', 'boven', 0);
    b.maat('zij', [0, -W / 2, 95], [0, W / 2, 95], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${L} × ${W} × 95 mm`);
    b.stap('Zaag kopstukken, zijranden (rippen op 50 mm) en bodemlatten. Boor in elk kopstuk twee gaten Ø25 en zaag het greepgat ertussen uit; schuur rond.');
    b.stap('Verlijm de bodemlatten tot een paneel en laat drogen; schuur vlak.');
    b.stap('Lijm en schroef de kopstukken en zijranden om de bodem (voorboren, koppen verzinken en stoppen).');
    b.stap('Werk af met voedselveilige olie of lak.');
  },
};

export const ontwerpen = [snijplankrek, dienblad];
