// TV-meubel: kast van plaatmateriaal met verticale tussenwanden, legplanken,
// achterwand en optionele poten. Verbindingen met pocket holes (onzichtbaar).
import { parseMaat } from '../catalogus.js';

const PLAAT = {
  limfog18: { label: 'Limfog grenen 18 mm', soort: 'limfog_furu', t: 18 },
  limfog28: { label: 'Limfog grenen 28 mm', soort: 'limfog_furu', t: 28 },
  plywood15: { label: 'Multiplex 15 mm', soort: 'plywood', t: 15 },
};

export default {
  id: 'tvmeubel',
  naam: 'TV-meubel',
  sv: 'TV-bänk',
  buiten: false,
  beschrijving: 'Lage kast van verlijmd grenen (limfog) of multiplex, met open vakken, legplanken en achterwand met kabelgat. Montage met pocket holes, dus geen zichtbare schroeven.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 800, max: 2400, stap: 10, standaard: 1600 },
    { id: 'hoogte', label: 'Hoogte (incl. poten)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 750, stap: 10, standaard: 480 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 250, max: 600, stap: 10, standaard: 400, hint: 'limfog is max 600 breed' },
    { id: 'vakken', label: 'Aantal vakken', groep: 'Indeling', type: 'getal', min: 1, max: 6, stap: 1, standaard: 3 },
    { id: 'legplank', label: 'Legplank in elk vak', groep: 'Indeling', type: 'vink', standaard: true },
    { id: 'achterwand', label: 'Achterwand (multiplex 12 mm)', groep: 'Indeling', type: 'vink', standaard: true },
    { id: 'plaat', label: 'Plaatmateriaal', groep: 'Materiaal', type: 'keuze', standaard: 'limfog18', opties: Object.entries(PLAAT).map(([waarde, x]) => ({ waarde, label: x.label })) },
    { id: 'poten', label: 'Poten', groep: 'Materiaal', type: 'keuze', standaard: '70x70', opties: [{ waarde: 'geen', label: 'Geen (op de vloer)' }, { waarde: '45x45', label: '45 × 45 mm' }, { waarde: '70x70', label: '70 × 70 mm' }] },
    { id: 'pootHoogte', label: 'Pootlengte', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 50, max: 250, stap: 10, standaard: 120, zichtbaar: (p) => p.poten !== 'geen' },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'mobelolja' },
  ],
  groepen: () => ['konstruktionsvirke', 'planhyvlat'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const pl = PLAAT[p.plaat];
    const t = pl.t, L = p.lengte, D = p.diepte;
    const hp = p.poten === 'geen' ? 0 : p.pootHoogte;
    const H = p.hoogte;
    const n = p.vakken;
    const Hc = H - hp;
    if (Hc < 150) { b.melding('fout', 'Kast te laag voor deze poten.'); b.afgebroken = true; return; }
    const tAchter = p.achterwand ? 12 : 0;
    const Dk = D - tAchter;                                 // diepte kast zonder achterwand
    const y0 = -D / 2, y1 = y0 + Dk;
    const plaat = (naam, min, max, dikte = t, soort = pl.soort) => b.plaat({ naam, soort, dikte, min, max });
    const inslag = Math.min(t - 6, 20);
    const pocket = (pos, dir, label) => b.schroef({ pos, dir, door: 15, inslag, ontvang: t, type: 'snedskruv', label });
    const nP = Math.max(2, Math.round(Dk / 150));
    const ysP = Array.from({ length: nP }, (_, i) => y0 + (Dk * (i + 0.5)) / nP);

    // ---- kast ----
    plaat('Bodem', [-L / 2, y0, hp], [L / 2, y1, hp + t]);
    plaat('Blad', [-L / 2, y0, H - t], [L / 2, y1, H]);
    const wanden = [];                                       // x-midden van alle verticale panelen
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - t : -L / 2;
      plaat('Zijwand', [x0, y0, hp + t], [x0 + t, y1, H - t]);
      wanden.push(x0 + t / 2);
    }
    const Wi = L - 2 * t;
    const wv = (Wi - (n - 1) * t) / n;
    if (wv < 200) b.melding('let op', `Vakken zijn smal (${Math.round(wv)} mm).`);
    for (let i = 1; i < n; i++) {
      const x0 = -L / 2 + t + i * wv + (i - 1) * t;
      plaat('Tussenwand', [x0, y0, hp + t], [x0 + t, y1, H - t]);
      wanden.push(x0 + t / 2);
    }
    for (const xw of wanden) for (const y of ysP) {
      pocket([xw, y, H - t - 15], [0, 0, 1], 'wand–blad (pocket hole)');
      pocket([xw, y, hp + t + 15], [0, 0, -1], 'wand–bodem (pocket hole)');
      b.lijm += 2;
    }

    // ---- legplanken ----
    if (p.legplank) {
      const zl = hp + t + (Hc - 2 * t) / 2 - t / 2;
      for (let i = 0; i < n; i++) {
        const xa = -L / 2 + t + i * (wv + t), xb = xa + wv;
        plaat('Legplank', [xa, y0 + 20, zl], [xb, y1, zl + t]);
        for (const [x, d] of [[xa + 15, -1], [xb - 15, 1]]) for (const y of ysP.filter((yy) => yy > y0 + 35)) {
          b.schroef({ pos: [x, y, zl + t / 2], dir: [d, 0, 0], door: 15, inslag: Math.min(t - 6, 20), ontvang: t, type: 'snedskruv', label: 'legplank–wand (pocket hole)' });
        }
        b.lijm += 2;
      }
      b.buiging({ naam: 'Legplank (15 kg spelcomputer/boeken)', L: wv, t, w: Dk - 20, n: 1, P: 150 });
    }

    // ---- achterwand ----
    if (p.achterwand) {
      b.plaat({ naam: 'Achterwand', soort: 'plywood', dikte: 12, min: [-L / 2, y1, hp], max: [L / 2, D / 2, H] });
      const randen = [];
      const nx = Math.max(2, Math.round(L / 250));
      for (let i = 0; i < nx; i++) { const x = -L / 2 + 40 + (i * (L - 80)) / (nx - 1); randen.push([x, H - t / 2], [x, hp + t / 2]); }
      for (const xw of wanden) for (const f of [0.3, 0.7]) randen.push([xw, hp + t + f * (Hc - 2 * t)]);
      for (const [x, z] of randen) b.schroef({ pos: [x, D / 2, z], dir: [0, -1, 0], door: 12, ontvang: 40, type: 'traskruv', label: 'achterwand' });
      b.melding('info', 'Kabelgat: boor met een gatenzaag Ø60 een gat in de achterwand achter elk vak (na montage, op de juiste hoogte voor je apparaten).');
    }

    // ---- poten ----
    if (p.poten !== 'geen') {
      const { t: pt, w: pw } = parseMaat(p.poten);
      // middenpoten onder het midden van het middelste vak (niet onder een tussenwand)
      const vakMidden = Array.from({ length: n }, (_, i) => -L / 2 + t + i * (wv + t) + wv / 2);
      const xm = vakMidden.reduce((a, c) => (Math.abs(c) < Math.abs(a) ? c : a));
      const xs = [L / 2 - 40 - pw, -L / 2 + 40, ...(L > 1400 ? [xm - pw / 2] : [])];
      for (const x0 of xs) for (const s of [1, -1]) {
        const ya = s > 0 ? y1 - 40 - pt : y0 + 40;
        b.blok({ naam: 'Poot', doorsnede: p.poten, groepen: ['konstruktionsvirke'], min: [x0, ya, 0], max: [x0 + pw, ya + pt, hp] });
        for (const f of [0.3, 0.7]) b.schroef({ pos: [x0 + pw * f, ya + pt / 2, hp + t], dir: [0, 0, -1], door: t, ontvang: hp, type: 'konstruktionsskruv5', label: 'bodem–poot' });
      }
    }

    // ---- sterkte ----
    b.buiging({ naam: 'Blad (TV 30 kg midden op een vak)', L: wv + t, t, w: Dk, n: 1, P: 300 });

    // ---- maten ----
    b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-L / 2 + t, 0, hp], [-L / 2 + t + wv, 0, hp], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
    if (hp) b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, hp], 'v', 'links', 1);
    b.maat('zij', [0, -D / 2, H], [0, D / 2, H], 'h', 'boven', 0);

    const tvMax = L - 100;
    b.infoRegel('Buitenmaat (L × D × H)', `${L} × ${D} × ${H} mm`);
    b.infoRegel('Vakken', `${n} × ${Math.round(wv)} mm breed, ${Math.round(Hc - 2 * t)} mm hoog`);
    b.infoRegel('Geschikt voor tv', `tot ± ${Math.floor(tvMax / 22.2)}″ (${tvMax} mm breed)`);

    b.stap('Laat de platen op maat zagen in de winkel of zaag ze met een geleiderail/tafelzaag. Schuur de zichtkanten (K120 → K180) vóór montage.');
    b.stap('Boor pocket holes: in de boven- en onderkant van zijwanden en tussenwanden (aan de binnenkant), en in de uiteinden van de legplanken (onderkant).');
    b.stap('Leg de bodem op een vlakke ondergrond, zet zijwanden en tussenwanden erop (lijm + pocket-schroeven). Gebruik een afstandsklosje zodat alle vakken even breed worden.');
    b.stap('Zet het blad erop en schroef van binnenuit vast. Meet de diagonalen van de voorkant: gelijk = haaks.');
    if (p.legplank) b.stap('Plaats de legplanken (afstandsklosjes van gelijke hoogte eronder) en schroef ze vast.');
    if (p.achterwand) b.stap('Leg de kast op de voorkant, schroef de achterwand erop – die maakt de kast stijf. Boor daarna de kabelgaten.');
    if (p.poten !== 'geen') b.stap('Schroef de poten van binnenuit door de bodem vast (voorboren).');
  },
};
