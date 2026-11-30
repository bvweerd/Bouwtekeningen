// Generieke kast van plaatmateriaal: raster van kolommen × rijen.
// Doorlopende legplanken tussen de zijwanden, tussenwanden per rij,
// achterwand (multiplex 12), plint (45×70) of poten. Pocket holes, onzichtbaar.
import { parseMaat } from '../catalogus.js';

const PLAAT = {
  limfog18: { label: 'Limfog grenen 18 mm', soort: 'limfog_furu', t: 18 },
  limfog28: { label: 'Limfog grenen 28 mm', soort: 'limfog_furu', t: 28 },
  plywood15: { label: 'Multiplex 15 mm', soort: 'plywood', t: 15 },
};

/** preset: {id, naam, sv, categorie, beschrijving, std:{breedte,hoogte,diepte,kolommen,rijen,onderkant,achterwand,plaat}, bereik:{...}, lastPerM (N/mm), lastNaam} */
export function maakKast(preset) {
  const s = preset.std, r = preset.bereik;
  return {
    id: preset.id, naam: preset.naam, sv: preset.sv, categorie: preset.categorie, buiten: false, beschrijving: preset.beschrijving,
    parameters: [
      { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.breedte[0], max: r.breedte[1], stap: 10, standaard: s.breedte },
      { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.hoogte[0], max: r.hoogte[1], stap: 10, standaard: s.hoogte },
      { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: r.diepte[0], max: r.diepte[1], stap: 10, standaard: s.diepte, hint: 'limfog is max 600 breed' },
      { id: 'kolommen', label: 'Kolommen', groep: 'Indeling', type: 'getal', min: 1, max: r.kolommen ?? 6, stap: 1, standaard: s.kolommen },
      { id: 'rijen', label: 'Rijen', groep: 'Indeling', type: 'getal', min: 1, max: r.rijen ?? 10, stap: 1, standaard: s.rijen },
      { id: 'achterwand', label: 'Achterwand (multiplex 12 mm)', groep: 'Indeling', type: 'vink', standaard: s.achterwand ?? true },
      { id: 'plaat', label: 'Plaatmateriaal', groep: 'Materiaal', type: 'keuze', standaard: s.plaat ?? 'limfog18', opties: Object.entries(PLAAT).map(([waarde, x]) => ({ waarde, label: x.label })) },
      { id: 'onderkant', label: 'Onderkant', groep: 'Materiaal', type: 'keuze', standaard: s.onderkant ?? 'plint', opties: [{ waarde: 'plint', label: 'Plint 70 mm (45×70)' }, { waarde: 'poten', label: 'Poten 45×45' }, { waarde: 'geen', label: 'Direct op de vloer' }] },
      { id: 'pootHoogte', label: 'Pootlengte', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 60, max: 300, stap: 10, standaard: s.pootHoogte ?? 150, zichtbaar: (p) => p.onderkant === 'poten' },
      { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'mobelolja' },
    ],
    groepen: () => ['konstruktionsvirke', 'planhyvlat'],
    bevMat: () => 'forzinkad',
    bouw(p, b) { bouwKast(p, b, preset); },
  };
}

function bouwKast(p, b, preset) {
  const pl = PLAAT[p.plaat], t = pl.t;
  const B = p.breedte, D = p.diepte, H = p.hoogte, k = p.kolommen, R = p.rijen;
  const hs = p.onderkant === 'plint' ? 70 : p.onderkant === 'poten' ? p.pootHoogte : 0;
  const tA = p.achterwand ? 12 : 0, Dk = D - tA;
  const y0 = -D / 2, y1 = y0 + Dk;
  const Hi = H - hs - 2 * t;
  const hr = (Hi - (R - 1) * t) / R;
  const Wi = B - 2 * t;
  const wc = (Wi - (k - 1) * t) / k;
  if (hr < 120 || wc < 120) { b.melding('fout', `Vakken te klein (${Math.round(wc)} × ${Math.round(hr)} mm): minder rijen/kolommen of een grotere kast.`); b.afgebroken = true; return; }
  const plaat = (naam, min, max) => b.plaat({ naam, soort: pl.soort, dikte: t, min, max });
  const ins = Math.min(t - 6, 20);
  const nP = Math.max(2, Math.round(Dk / 150));
  const ysP = Array.from({ length: nP }, (_, i) => y0 + (Dk * (i + 0.5)) / nP);
  const pocket = (pos, dir, label) => b.schroef({ pos, dir, door: 15, inslag: ins, ontvang: t, type: 'snedskruv', label });
  const zb = hs;                                         // onderkant bodem

  plaat('Bodem', [-B / 2, y0, zb], [B / 2, y1, zb + t]);
  plaat('Bovenblad', [-B / 2, y0, H - t], [B / 2, y1, H]);
  for (const s of [1, -1]) {
    const x0 = s > 0 ? B / 2 - t : -B / 2;
    plaat('Zijwand', [x0, y0, zb + t], [x0 + t, y1, H - t]);
    for (const y of ysP) { pocket([x0 + t / 2, y, H - t - 15], [0, 0, 1], 'zijwand–bovenblad (pocket)'); pocket([x0 + t / 2, y, zb + t + 15], [0, 0, -1], 'zijwand–bodem (pocket)'); b.lijm += 2; }
  }
  // legplanken (doorlopend)
  const zRij = (i) => zb + t + i * (hr + t);           // onderkant vak i (= bovenkant plank eronder)
  for (let i = 1; i < R; i++) {
    const z = zRij(i) - t;
    plaat('Legplank', [-B / 2 + t, y0, z], [B / 2 - t, y1, z + t]);
    for (const s of [1, -1]) for (const y of ysP) pocket([s * (B / 2 - t - 15), y, z + t / 2], [s, 0, 0], 'legplank–zijwand (pocket)');
    b.lijm += 2;
  }
  // tussenwanden per rij
  for (let i = 0; i < R; i++) for (let j = 1; j < k; j++) {
    const x0 = -B / 2 + t + j * wc + (j - 1) * t;
    const za = zRij(i), ze = za + hr;
    plaat('Tussenwand', [x0, y0, za], [x0 + t, y1, ze]);
    for (const y of ysP) { pocket([x0 + t / 2, y, ze - 15], [0, 0, 1], 'tussenwand (pocket)'); pocket([x0 + t / 2, y, za + 15], [0, 0, -1], 'tussenwand (pocket)'); b.lijm += 2; }
  }
  // achterwand
  if (p.achterwand) {
    b.plaat({ naam: 'Achterwand', soort: 'plywood', dikte: 12, min: [-B / 2, y1, zb], max: [B / 2, D / 2, H] });
    const nx = Math.max(2, Math.round(B / 250));
    const punten = [];
    for (let i = 0; i < nx; i++) { const x = -B / 2 + 40 + (i * (B - 80)) / (nx - 1); punten.push([x, H - t / 2], [x, zb + t / 2]); }
    const nz = Math.max(2, Math.round((H - zb) / 300));
    for (const s of [1, -1]) for (let i = 0; i < nz; i++) punten.push([s * (B / 2 - t / 2), zb + t + 40 + (i * (H - zb - 2 * t - 80)) / (nz - 1)]);
    for (let i = 1; i < R; i++) punten.push([0 + (k % 2 === 1 ? 0 : wc / 2 + t / 2), zRij(i) - t / 2]);
    for (const [x, z] of punten) b.schroef({ pos: [x, D / 2, z], dir: [0, -1, 0], door: 12, ontvang: 40, type: 'traskruv', label: 'achterwand' });
  }
  // onderkant
  if (p.onderkant === 'plint') {
    const pm = '45x70';
    for (const [naam, ya] of [['Plint voor', y0 + 20], ['Plint achter', y1 - 65]]) {
      b.blok({ naam, doorsnede: pm, min: [-B / 2 + 20, ya, 0], max: [B / 2 - 20, ya + 45, 70] });
      for (const x of [-B / 2 + 80, 0, B / 2 - 80]) b.schroef({ pos: [x, ya + 22.5, zb + t], dir: [0, 0, -1], door: t, ontvang: 70, type: 'konstruktionsskruv5', label: 'bodem–plint' });
    }
    for (const s of [1, -1]) {
      const x0 = s > 0 ? B / 2 - 65 : -B / 2 + 20;
      b.blok({ naam: 'Plint zij', doorsnede: pm, min: [x0, y0 + 65, 0], max: [x0 + 45, y1 - 65, 70] });
      b.schroef({ pos: [x0 + 22.5, (y0 + y1) / 2, zb + t], dir: [0, 0, -1], door: t, ontvang: 70, type: 'konstruktionsskruv5', label: 'bodem–plint' });
    }
  } else if (p.onderkant === 'poten') {
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? B / 2 - 30 - 45 : -B / 2 + 30, ya = sy > 0 ? y1 - 30 - 45 : y0 + 30;
      b.blok({ naam: 'Poot', doorsnede: '45x45', min: [x0, ya, 0], max: [x0 + 45, ya + 45, hs] });
      b.schroef({ pos: [x0 + 22.5, ya + 22.5, zb + t], dir: [0, 0, -1], door: t, ontvang: hs, type: 'konstruktionsskruv5', label: 'bodem–poot' });
    }
  }

  // sterkte: verdeelde last (boeken) → equivalente puntlast 0,625·q·L
  const q = preset.lastPerM ?? 0.25;
  b.buiging({ naam: `Legplank vol ${preset.lastNaam ?? 'boeken'}`, L: wc + t, t, w: Dk, n: 1, P: 0.625 * q * (wc + t) * (Dk / 300) });
  if (H > 1000 || H > 3 * D) {
    b.melding('let op', 'Hoge kast: zet hem met 2 hoekijzers aan de muur vast (kantelgevaar, zeker met kinderen).');
    b.artikel('vinkel70', 2, 'kast aan de muur verankeren');
  }

  b.maat('voor', [-B / 2, 0, H], [B / 2, 0, H], 'h', 'boven', 0);
  b.maat('voor', [-B / 2 + t, 0, zb], [-B / 2 + t + wc, 0, zb], 'h', 'onder', 0);
  b.maat('voor', [-B / 2, 0, 0], [-B / 2, 0, H], 'v', 'links', 0);
  b.maat('voor', [-B / 2, 0, zb + t], [-B / 2, 0, zb + t + hr], 'v', 'links', 1);
  b.maat('zij', [0, -D / 2, H], [0, D / 2, H], 'h', 'boven', 0);

  b.infoRegel('Buitenmaat (B × D × H)', `${B} × ${D} × ${H} mm`);
  b.infoRegel('Vakken', `${k} × ${R}, elk ${Math.round(wc)} × ${Math.round(hr)} mm (b × h), ${Dk} mm diep`);
  if (preset.info) for (const [a, c] of preset.info(p, wc, hr, Dk)) b.infoRegel(a, c);

  b.stap('Laat de platen op maat zagen (zaaglijst) of zaag ze met een geleiderail. Schuur de zichtkanten vóór montage.');
  b.stap('Boor pocket holes: zij- en tussenwanden boven en onder (binnenkant), legplanken aan beide uiteinden (onderkant).');
  b.stap('Monteer bodem, zijwanden en bovenblad (lijm + pocket-schroeven). Plaats daarna van onder naar boven de legplanken en tussenwanden; gebruik afstandsklosjes zodat alle vakken gelijk worden.');
  if (p.achterwand) b.stap('Leg de kast op de voorkant en schroef de achterwand erop – dat maakt hem haaks en stijf.');
  if (p.onderkant !== 'geen') b.stap(`Schroef de ${p.onderkant === 'plint' ? 'plint' : 'poten'} van binnenuit door de bodem vast.`);
}
