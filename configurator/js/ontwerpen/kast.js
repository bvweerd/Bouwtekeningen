// Generieke kast: raster van kolommen × rijen, in twee uitvoeringen.
//  - massief (standaard): staanders 45×45 met draaglatten, legplanken van vuren
//    planken (los of verlijmd), achterwand en evt. zijkanten van verticale planken.
//  - plaat: limfog/multiplex met doorlopende legplanken, tussenwanden, achterwand
//    (multiplex 12), plint of poten. Pocket holes, onzichtbaar.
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
      { id: 'constructie', label: 'Constructie', groep: 'Materiaal', type: 'keuze', standaard: s.constructie ?? 'massief', opties: [{ waarde: 'massief', label: 'Massief vuren: staanders + planken' }, { waarde: 'plaat', label: 'Plaatmateriaal (limfog / multiplex)' }] },
      { id: 'staander', label: 'Staanders', groep: 'Materiaal', type: 'keuze', standaard: '45x45', zichtbaar: (p) => p.constructie === 'massief', opties: [{ waarde: '45x45', label: '45 × 45 mm' }, { waarde: '45x70', label: '45 × 70 mm (70 in de diepte)' }] },
      { id: 'legplank', label: 'Legplanken', groep: 'Materiaal', type: 'keuze', standaard: s.legplank ?? '21x118', zichtbaar: (p) => p.constructie === 'massief', opties: ['21x95', '21x118', '45x95', '45x120'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' + (m.startsWith('45') ? ' (constructiehout, robuust)' : ' (geschaafd grenen)') })) },
      { id: 'verlijmd', label: 'Legplanken verlijmen', groep: 'Materiaal', type: 'vink', standaard: false, zichtbaar: (p) => p.constructie === 'massief', hint: 'uit: losse planken met 3 mm spleet' },
      { id: 'deuren', label: 'Deuren (klampdeur per kolom)', groep: 'Indeling', type: 'vink', standaard: !!s.deuren, zichtbaar: (p) => p.constructie === 'massief' },
      { id: 'zijkant', label: 'Zijkanten', groep: 'Indeling', type: 'keuze', standaard: s.zijkant ?? 'dicht', zichtbaar: (p) => p.constructie === 'massief', opties: [{ waarde: 'dicht', label: 'Dicht (verticale planken)' }, { waarde: 'open', label: 'Open (alleen staanders en latten)' }] },
      { id: 'kolommen', label: 'Kolommen', groep: 'Indeling', type: 'getal', min: 1, max: r.kolommen ?? 6, stap: 1, standaard: s.kolommen },
      { id: 'rijen', label: 'Rijen', groep: 'Indeling', type: 'getal', min: 1, max: r.rijen ?? 10, stap: 1, standaard: s.rijen },
      { id: 'achterwand', label: 'Achterwand', hint: 'massief: verticale planken 15 × 95; plaat: multiplex 12 mm', groep: 'Indeling', type: 'vink', standaard: s.achterwand ?? true },
      { id: 'plaat', label: 'Plaatmateriaal', groep: 'Materiaal', type: 'keuze', standaard: s.plaat ?? 'limfog18', zichtbaar: (p) => p.constructie === 'plaat', opties: Object.entries(PLAAT).map(([waarde, x]) => ({ waarde, label: x.label })) },
      { id: 'onderkant', label: 'Onderkant', groep: 'Materiaal', type: 'keuze', standaard: s.onderkant ?? 'plint', opties: [{ waarde: 'plint', label: 'Plint' }, { waarde: 'poten', label: 'Poten 45×45' }, { waarde: 'geen', label: 'Direct op de vloer' }] },
      { id: 'pootHoogte', label: 'Pootlengte', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 60, max: 300, stap: 10, standaard: s.pootHoogte ?? 150, zichtbaar: (p) => p.onderkant === 'poten' },
      { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'mobelolja' },
    ],
    groepen: () => ['konstruktionsvirke', 'planhyvlat'],
    bevMat: () => 'forzinkad',
    bouw(p, b) { if (p.constructie === 'massief') bouwMassief(p, b, preset); else bouwKast(p, b, preset); },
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

// ---------------------------------------------------------------------------
// Massief: frame van staanders, draaglatten onder elke plank, planken.
function plankjesGelijk(a0, a1) {                    // deur: alle planken even breed (geen smalle reep aan de rand)
  const n = Math.max(1, Math.ceil((a1 - a0 + 2) / 97 - 1e-6)), w = (a1 - a0 - (n - 1) * 2) / n;
  return Array.from({ length: n }, (_, i) => ({ a0: a0 + i * (w + 2), a1: a0 + i * (w + 2) + w, rip: w < 94.99 ? w : undefined }));
}
function plankjesV(a0, a1) {                          // planken 95 breed, 2 mm spleet, laatste gerept
  const n = Math.max(1, Math.ceil((a1 - a0 + 2) / 97 - 1e-6)), w = (a1 - a0 - (n - 1) * 2) / n;
  return Array.from({ length: n }, (_, i) => ({ a0: a0 + i * (w + 2), a1: a0 + i * (w + 2) + w, rip: w < 94.99 ? w : undefined }));
}

function bouwMassief(p, b, preset) {
  const { t: ps, w: pd } = parseMaat(p.staander);      // ps langs X, pd langs Y
  const { t: tp, w: wp } = parseMaat(p.legplank);
  const dl = { maat: '21x43', t: 21, h: 43 };           // draaglat op zijn kant
  const B = p.breedte, D = p.diepte, H = p.hoogte, k = p.kolommen, R = p.rijen, X = B / 2;
  const tb = 15, rd = '15x95';                          // planken achterwand / zijkant
  const ov = 15;                                        // overstek bovenblad
  const zbot = p.onderkant === 'poten' ? Math.max(60, p.pootHoogte) : p.onderkant === 'plint' ? 120 : 60;   // plint: 77 mm hoog onder de draaglatten
  const cw = (B - (k + 1) * ps) / k;                    // tussen de staanders
  const zTop = H - tp;                                  // onderkant bovenblad
  const hr = (zTop - zbot - R * tp) / R;                // vrije hoogte per vak (incl. draaglat bovenin)
  if (cw < 150 || hr - dl.h < 100) { b.melding('fout', `Vakken te klein (${Math.round(cw)} × ${Math.round(hr - dl.h)} mm): minder rijen/kolommen of een grotere kast.`); b.afgebroken = true; return; }
  const xL = (j) => -X + ps + j * (cw + ps);            // linkerkant kolom j (binnenkant staander)
  const zPlank = (i) => zbot + i * (tp + hr);           // onderkant legplank i (0 = onderste)
  const yv = -D / 2, ya = D / 2;

  // staanders (front + achter) op elke kolomgrens
  for (let j = 0; j <= k; j++) {
    const x0 = j === 0 ? -X : xL(j - 1) + cw;
    for (const y0 of [yv, ya - pd]) b.blok({ naam: 'Staander', doorsnede: p.staander, min: [x0, y0, 0], max: [x0 + ps, y0 + pd, zTop] });
  }
  // legplanken: planken langs X, verdeeld over de diepte (exact op maat gerept)
  const gap = p.verlijmd ? 0 : 3;
  const n = Math.max(1, Math.ceil((D + gap) / (wp + gap) - 1e-6));
  const bw = (D - (n - 1) * gap) / n;
  const legLaag = (z, x0, x1, naam) => {
    for (let i = 0; i < n; i++) {
      const y0 = yv + i * (bw + gap);
      const dl = b.blok({ naam, doorsnede: p.legplank, rip: bw < wp - 0.01 ? bw : undefined, ripSneden: 1, min: [x0, y0, z], max: [x1, y0 + bw, z + tp] });
      if (p.verlijmd && n > 1) dl.verlijmd = true;
    }
  };
  for (let j = 0; j < k; j++) {
    const a = xL(j), c = a + cw;
    for (let i = 0; i < R; i++) {
      const z = zPlank(i);
      legLaag(z, a, c, 'Legplank');
      // draaglatten onder de plank, tegen de staanders
      for (const [x0, sx] of [[a, -1], [c - dl.t, 1]]) {
        b.blok({ naam: 'Draaglat', doorsnede: dl.maat, min: [x0, yv, z - dl.h], max: [x0 + dl.t, ya, z] });
        for (const y of [yv + pd / 2, ya - pd / 2]) b.schroef({ pos: [sx > 0 ? x0 : x0 + dl.t, y, z - dl.h / 2], dir: [sx, 0, 0], door: dl.t, ontvang: ps, inslag: 25, type: 'traskruv', label: 'draaglat–staander (+ lijm)' });
        for (let q = 0; q < n; q++) b.schroef({ pos: [x0 + dl.t / 2, yv + q * (bw + gap) + bw / 2, z + tp], dir: [0, 0, -1], door: tp, ontvang: dl.h, inslag: 20, type: tp > 30 ? 'konstruktionsskruv5' : 'traskruv', label: 'legplank–draaglat' });
      }
      b.lijm += 2;
    }
    // draaglatten onder het bovenblad
    for (const [x0, sx] of [[a, -1], [c - dl.t, 1]]) {
      b.blok({ naam: 'Draaglat', doorsnede: dl.maat, min: [x0, yv, zTop - dl.h], max: [x0 + dl.t, ya, zTop] });
      for (const y of [yv + pd / 2, ya - pd / 2]) b.schroef({ pos: [sx > 0 ? x0 : x0 + dl.t, y, zTop - dl.h / 2], dir: [sx, 0, 0], door: dl.t, ontvang: ps, inslag: 25, type: 'traskruv', label: 'draaglat–staander (+ lijm)' });
    }
  }
  // bovenblad over de hele breedte, met overstek
  const yTa = ya + (p.achterwand ? tb : 0), xT = X + (p.zijkant === 'dicht' ? tb : 0) + ov;
  const nT = Math.max(1, Math.ceil((yTa - (yv - ov) + gap) / (wp + gap) - 1e-6)), bT = (yTa - (yv - ov) - (nT - 1) * gap) / nT;
  for (let i = 0; i < nT; i++) {
    const y0 = yv - ov + i * (bT + gap);
    b.blok({ naam: 'Bovenblad', doorsnede: p.legplank, rip: bT < wp - 0.01 ? bT : undefined, ripSneden: 1, min: [-xT, y0, zTop], max: [xT, y0 + bT, H] });
    for (let j = 0; j <= k; j++) {
      const xs = j === 0 ? -X + ps / 2 : xL(j - 1) + cw + ps / 2;
      const yc = y0 + bT / 2;
      if (yc > yv + 5 && yc < yv + pd - 5 || yc > ya - pd + 5 && yc < ya - 5) b.schroef({ pos: [xs, yc, H], dir: [0, 0, -1], door: tp, ontvang: 200, inslag: 50, type: 'konstruktionsskruv5', label: 'bovenblad–staander (verzinken, stoppen)' });
    }
    // ook in de draaglatten onder het bovenblad (die lopen over de hele diepte): elke plank zit vast
    const yc = y0 + bT / 2;
    if (yc > yv + 10 && yc < ya - 10) for (let j = 0; j < k; j++) for (const x0 of [xL(j), xL(j) + cw - dl.t])
      b.schroef({ pos: [x0 + dl.t / 2, yc, H], dir: [0, 0, -1], door: tp, ontvang: dl.h, inslag: 20, type: tp > 30 ? 'konstruktionsskruv5' : 'traskruv', label: 'bovenblad–draaglat' });
  }
  if (p.verlijmd && n > 1) {
    b.lijm += Math.ceil(((n - 1) * tp * cw * 1e-6 * 200 * (R * k + 1)) / 5);
    b.extraTijd.push({ label: `Legplanken verlijmen (${R * k + 1} panelen)`, min: (R * k + 1) * (10 + (n - 1) * 5) });
    b.stap(`Verlijm per legplank ${n} planken tot een paneel (rip de randen recht), laat 24 uur drogen en schuur vlak.`);
  }
  // achterwand: verticale planken op de achterkant, geschroefd in staanders, draaglatten-niveau's en legplanken
  if (p.achterwand) {
    const z0 = zbot - dl.h, z1 = zTop;
    // achterregels boven en onder tussen de draaglatten (in het vlak van de achterste staanders)
    for (let j = 0; j < k; j++) {
      const a = xL(j) + dl.t, c = xL(j) + cw - dl.t;
      b.blok({ naam: 'Achterregel', doorsnede: '21x69', min: [a, ya - dl.t, z1 - 69], max: [c, ya, z1] });
      b.blok({ naam: 'Achterregel', doorsnede: '21x43', min: [a, ya - dl.t, z0], max: [c, ya, zbot] });
    }
    if (preset.kabelgat) for (let j = 0; j < k; j++) b.gat({ pos: [xL(j) + cw / 2, ya + tb, zPlank(0) + tp + hr / 2], dir: [0, -1, 0], d: 60, L: tb, label: 'kabelgat' });
    const nb = Math.max(1, Math.ceil((2 * X + 3) / (95 + 3) - 1e-6)), bb = (2 * X - (nb - 1) * 3) / nb;
    for (let i = 0; i < nb; i++) {
      const x0 = -X + i * (bb + 3);
      b.blok({ naam: 'Achterwandplank', doorsnede: rd, rip: bb < 94.99 ? bb : undefined, ripSneden: 1, min: [x0, ya, z0], max: [x0 + bb, ya + tb, z1] });
      // schroef in de steun met de grootste overlap: achterregel of achterste staander (nooit in de kopse kant van een draaglat)
      const steunen = [];
      for (let j = 0; j < k; j++) steunen.push([xL(j) + dl.t, xL(j) + cw - dl.t, 'achterregel']);
      for (let j = 0; j <= k; j++) { const xs0 = j === 0 ? -X : xL(j - 1) + cw; steunen.push([xs0, xs0 + ps, 'staander']); }
      for (const [a2, c2, nm] of steunen) {
        const lo = Math.max(a2, x0), hi = Math.min(c2, x0 + bb);
        if (hi - lo < 20) continue;
        const xm = (lo + hi) / 2, xsS = hi - lo >= 40 ? [xm - 11, xm + 11] : [xm];
        for (const z of [z1 - 30, z0 + 21]) for (const xx of xsS) b.schroef({ pos: [xx, ya + tb, z], dir: [0, -1, 0], door: tb, ontvang: 21, inslag: 18, type: 'traskruv', label: `achterwand–${nm}` });
      }
      // in de legplanken: alleen boven een vak (niet boven een staander), 2 naast elkaar
      for (let r = 1; r < R; r++) for (let j = 0; j < k; j++) {
        const a = Math.max(x0, xL(j) + 15), c = Math.min(x0 + bb, xL(j) + cw - 15);
        if (c - a < 40) continue;                       // te weinig overlap: plank zit al vast op de regels boven en onder
        const xx = [(a + c) / 2 - 11, (a + c) / 2 + 11];
        for (const x of xx) b.schroef({ pos: [x, ya + tb, zPlank(r) + tp / 2], dir: [0, -1, 0], door: tb, ontvang: 60, inslag: 20, type: 'traskruv', label: 'achterwand–legplank' });
      }
    }
  }
  // dichte zijkanten: zijregels boven en onder, verticale planken buitenom
  if (p.zijkant === 'dicht') {
    const z0 = zbot - dl.h, z1 = zTop;
    const zs = [z0, z1 - 69];
    if (z1 - z0 > 1200) zs.push(Math.round((z0 + z1) / 2 - 34));
    const ns = Math.max(1, Math.ceil((D + (p.achterwand ? tb : 0) + 3) / (95 + 3) - 1e-6)), Ds = D + (p.achterwand ? tb : 0), bs = (Ds - (ns - 1) * 3) / ns;
    for (const sx of [1, -1]) {
      const xr = sx > 0 ? X - 21 : -X;
      for (const z of zs) {
        b.blok({ naam: 'Zijregel', doorsnede: '21x69', min: [xr, yv + pd, z], max: [xr + 21, ya - pd, z + 69] });
        for (const [y, d] of [[yv + pd + 15, -1], [ya - pd - 15, 1]]) b.schroef({ pos: [sx > 0 ? X - 10.5 : -X + 10.5, y, z + 34.5], dir: [0, d, 0], door: 15, inslag: 20, ontvang: pd, type: 'snedskruv', label: 'zijregel–staander (pocket)' });
      }
      for (let i = 0; i < ns; i++) {
        const y0 = yv + i * (bs + 3);
        b.blok({ naam: 'Zijplank', doorsnede: rd, rip: bs < 94.99 ? bs : undefined, ripSneden: 1, min: [sx > 0 ? X : -X - tb, y0, z0], max: [sx > 0 ? X + tb : -X, y0 + bs, z1] });
        // steun met de grootste overlap: voorste staander, zijregel of achterste staander
        const st3 = [[yv, yv + pd], [yv + pd, ya - pd], [ya - pd, ya]];
        const [, a3, c3] = st3.map(([a, c]) => [Math.min(c, y0 + bs) - Math.max(a, y0), a, c]).sort((p1, p2) => p2[0] - p1[0])[0];
        const ym = (Math.max(a3, y0) + Math.min(c3, y0 + bs)) / 2;
        for (const z of zs) b.schroef({ pos: [sx * (X + tb), ym, z + 34.5], dir: [-sx, 0, 0], door: tb, ontvang: 21, inslag: 18, type: 'traskruv', label: 'zijplank–staander/zijregel' });
      }
    }
  }
  // klampdeuren per kolom: verticale planken, twee klampen binnen, scharnieren op de staander
  if (p.deuren) {
    const zd0 = zPlank(0), zd1 = zTop - 3, yd = yv - 21;
    for (let j = 0; j < k; j++) {
      const xa = (j === 0 ? -X : xL(j) - ps / 2) + 1.5, xb = (j === k - 1 ? X : xL(j) + cw + ps / 2) - 1.5;
      const links = j % 2 === 0;
      b.begin(`Deur (${Math.round(xb - xa)} × ${Math.round(zd1 - zd0)})`, 'verticale planken op twee klampen aan de binnenkant');
      // klampen liggen binnen de kolom; een randplank die er te weinig overheen valt wordt aan zijn buurman verlijmd
      const pl = plankjesGelijk(xa, xb), lijmRand = new Set();
      const ka0 = xL(j) + 21 + 5, kb0 = xL(j) + cw - 21 - 5;
      for (const [r, nb] of [[0, 1], [pl.length - 1, pl.length - 2]]) if (pl.length > 2 && Math.min(pl[r].a1, kb0) - Math.max(pl[r].a0, ka0) < 30) {
        if (r === 0) pl[0].a1 = pl[1].a0; else pl[r].a0 = pl[nb].a1;
        lijmRand.add(r); lijmRand.add(nb);
      }
      for (const [qi, q] of pl.entries()) { const d = b.blok({ naam: 'Deurplank', doorsnede: '21x95', rip: q.a1 - q.a0 < 94.99 ? q.a1 - q.a0 : undefined, ripSneden: 1, min: [q.a0, yd, zd0], max: [q.a1, yv, zd1], opmerking: lijmRand.has(qi) ? 'met de buurplank verlijmd (randplank valt buiten de klampen)' : 'randen licht afschuinen (V-groef)' }); if (lijmRand.has(qi)) d.verlijmd = true; }
      if (lijmRand.size) b.lijm += 1;
      // klampen binnen de kolom, tussen de legplanken (niet tegen een plank)
      const ka = xL(j) + 21 + 5, kb = xL(j) + cw - 21 - 5;   // binnen de draaglatten
      // onderste klamp in het onderste vak, bovenste klamp in het bovenste vak (nooit ter hoogte van een legplank)
      const zk0 = zPlank(0) + tp + 25, zk1 = zTop - dl.h - 25 - 69;
      let zk = zk1 >= zk0 + 69 + 15 ? [zk0, zk1] : null;
      if (!zk) {                                    // laag vak: twee klampen dicht bij elkaar in hetzelfde vak, anders melden
        const zt = zPlank(0) + tp + 10, ze = (R > 1 ? zPlank(1) : zTop - dl.h) - 10;
        zk = ze - zt >= 2 * 69 + 10 ? [zt, ze - 69] : [zk0];
        if (zk.length === 1) b.melding('let op', 'Deur te laag voor twee klampen: één klamp + de schoor erop lijmen, of kies een hogere kast/minder rijen.');
      }
      for (const z of zk) {
        b.blok({ naam: 'Deurklamp', doorsnede: '21x69', min: [ka, yv, z], max: [kb, yv + 21, z + 69] });
        for (const [qi, q] of pl.entries()) { if (lijmRand.has(qi) && (qi === 0 || qi === pl.length - 1)) continue; const lo = Math.max(q.a0, ka) + 9, hi = Math.min(q.a1, kb) - 9; if (hi >= lo) for (const xm of hi - lo >= 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) b.schroef({ pos: [xm, yv + 21, z + 34.5], dir: [0, -1, 0], door: 21, ontvang: 21, inslag: 16, type: 'traskruv', label: 'klamp–deurplank (van binnen)' }); }
      }
      b.eind();
      b.artikel('gangjarn75', 2, `deur ${j + 1}: scharnier ${links ? 'links' : 'rechts'} op de staander`);
      b.artikel('dorrgrepp', 1, 'knop/greep');
    }
    b.melding('info', 'Klampdeuren: de klampen houden de planken recht. Een magneetsnapper bovenin houdt de deur dicht.');
  }
  // plint: tussen de staanders (die als pootjes doorlopen), 15 mm terugliggend, voor en aan beide zijkanten;
  // met pocket-schroeven aan de binnenkant in de staanders (onzichtbaar)
  if (p.onderkant === 'plint') {
    const hP = zbot - dl.h, terug = 15, tP = 21;
    const pocket = (pos, dir, naam) => { for (const dz of [hP * 0.3, hP * 0.7]) b.schroef({ pos: [pos[0], pos[1], dz], dir, door: 12, inslag: 25, ontvang: 45, type: 'snedskruv', label: `${naam}–staander (pocket, binnenkant)` }); };
    for (let j = 0; j < k; j++) {
      const a = xL(j), c = a + cw;
      b.blok({ naam: 'Plint voor', doorsnede: '21x95', rip: hP < 94.99 ? hP : undefined, ripSneden: 1, min: [a, yv + terug, 0], max: [c, yv + terug + tP, hP], opmerking: `tussen de staanders, ${terug} mm terug` });
      pocket([a + 12, yv + terug + tP / 2], [-1, 0, 0], 'plint');
      pocket([c - 12, yv + terug + tP / 2], [1, 0, 0], 'plint');
    }
    for (const sx of [1, -1]) {
      const x0 = sx > 0 ? X - terug - tP : -X + terug;
      b.blok({ naam: 'Plint zij', doorsnede: '21x95', rip: hP < 94.99 ? hP : undefined, ripSneden: 1, min: [x0, yv + pd, 0], max: [x0 + tP, ya - pd, hP], opmerking: `tussen voor- en achterstaander, ${terug} mm terug` });
      pocket([x0 + tP / 2, yv + pd + 12], [0, -1, 0], 'plint zij');
      pocket([x0 + tP / 2, ya - pd - 12], [0, 1, 0], 'plint zij');
    }
  }

  // sterkte
  const q = preset.lastPerM ?? 0.25;
  b.buiging({ naam: `Legplank vol ${preset.lastNaam ?? 'boeken'}`, L: cw, t: tp, w: p.verlijmd ? D : bw, n: 1, P: 0.625 * q * cw * ((p.verlijmd ? D : bw) / 300) });
  if (H > 1000 || H > 3 * D) {
    b.melding('let op', 'Hoge kast: zet hem met 2 hoekijzers aan de muur vast (kantelgevaar, zeker met kinderen).');
    b.artikel('vinkel70', 2, 'kast aan de muur verankeren');
  }
  if (p.zijkant === 'open' && !p.achterwand && H > 600) b.melding('let op', 'Zonder achterwand en zijkanten is de kast niet stijf (schranken): zet hem aan de muur vast of kies een achterwand.');

  const Bo = 2 * xT, Do = yTa - (yv - ov);
  b.maat('voor', [-xT, 0, H], [xT, 0, H], 'h', 'boven', 0);
  b.maat('voor', [xL(0), 0, zbot], [xL(0) + cw, 0, zbot], 'h', 'onder', 0);
  b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
  b.maat('voor', [-X, 0, zPlank(0) + tp], [-X, 0, zPlank(0) + tp + hr], 'v', 'links', 1);
  b.maat('zij', [0, yv - ov, H], [0, yTa, H], 'h', 'boven', 0);

  b.infoRegel('Buitenmaat (B × D × H)', `${Math.round(Bo)} × ${Math.round(Do)} × ${H} mm`);
  b.infoRegel('Vakken', `${k} × ${R}, elk ${Math.round(cw)} × ${Math.round(hr)} mm (b × h), ${D} mm diep`);
  b.infoRegel('Legplank', `${n} × ${p.legplank.replace('x', ' × ')}${bw < wp - 0.5 ? ` gerept op ${Math.round(bw)}` : ''}, ${p.verlijmd ? 'verlijmd' : 'losse planken'}`);
  if (preset.info) for (const [a, c] of preset.info(p, cw, hr - dl.h, D)) b.infoRegel(a, c);

  b.stap('Zaag staanders, draaglatten, planken en regels op lengte (zaaglijst). Rip de planken op breedte waar nodig. Schuur alles vóór montage (K120 → K180) en rond de zichtkanten licht af.');
  b.stap(`Maak de zijframes: leg per kolomgrens twee staanders plat, lijm en schroef de draaglatten erop (onderkant draaglat = onderkant vak; gebruik een afstandsklosje van ${Math.round(hr)} mm).`);
  b.stap('Zet de frames rechtop, leg de legplanken op de draaglatten en schroef ze vast (voorboren, koppen verzinken). Controleer haaksheid met de diagonalen.');
  if (p.achterwand) b.stap('Schroef de achterregels tussen de draaglatten en zet de achterwandplanken erop (3 mm spleet, schroef in regels en legplanken) – dit maakt de kast stijf.');
  if (p.zijkant === 'dicht') b.stap('Plaats de zijregels (pocket-schroeven of lijm + schroef schuin) en schroef de zijplanken erop.');
  b.stap(`Schroef het bovenblad op de staanders (${ov} mm overstek), verzink de koppen en stop ze met houtplugjes.` + (p.onderkant === 'plint' ? ' Zet de plinten tussen de staanders (voor per vak en aan de zijkanten), 15 mm terug, met pocket-schroeven aan de binnenkant.' : ''));
}
