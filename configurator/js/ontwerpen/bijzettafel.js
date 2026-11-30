// Bijzettafel / salontafel voor binnen: vier poten, zarge met pocket holes,
// blad van limfog of van planken, optioneel een onderplank.
import { parseMaat } from '../catalogus.js';

const pocketTekst = (w, blad) => `pocket holes binnenzijde: ${w >= 60 ? 2 : 1}× per uiteinde${blad ? ' + gaten voor blad in bovenkant' : ''}`;

const BLAD = {
  limfog18: { label: 'Limfog grenen 18 mm', soort: 'plaat', dikte: 18 },
  limfog28: { label: 'Limfog grenen 28 mm', soort: 'plaat', dikte: 28 },
  '21x95': { label: 'Planken geschaafd grenen 21 × 95', soort: 'planken' },
  '21x118': { label: 'Planken geschaafd grenen 21 × 118', soort: 'planken' },
  '45x145': { label: 'Balken 45 × 145 (robuust)', soort: 'planken' },
};

export default {
  id: 'bijzettafel',
  naam: 'Bijzettafel / salontafel',
  sv: 'Sidobord / soffbord',
  buiten: false,
  beschrijving: 'Eenvoudige tafel met vier poten en een zarge, verbonden met pocket-hole schroeven en lijm. Van bijzettafeltje tot salontafel.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 1400, stap: 10, standaard: 500 },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 800, stap: 10, standaard: 500 },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 800, stap: 10, standaard: 500 },
    { id: 'overstek', label: 'Overstek blad', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 0, max: 80, stap: 5, standaard: 20 },
    { id: 'blad', label: 'Blad', groep: 'Materiaal', type: 'keuze', standaard: 'limfog18', opties: Object.entries(BLAD).map(([waarde, x]) => ({ waarde, label: x.label })) },
    { id: 'poot', label: 'Poten', groep: 'Materiaal', type: 'keuze', standaard: '45x45', opties: [{ waarde: '45x45', label: '45 × 45 mm' }, { waarde: '45x70', label: '45 × 70 mm' }, { waarde: '70x70', label: '70 × 70 mm' }] },
    { id: 'zarge', label: 'Zarge (randregel)', groep: 'Materiaal', type: 'keuze', standaard: '21x69', opties: [{ waarde: '21x43', label: '21 × 43 mm' }, { waarde: '21x69', label: '21 × 69 mm' }, { waarde: '21x95', label: '21 × 95 mm' }] },
    { id: 'onderplank', label: 'Onderplank', groep: 'Opties', type: 'vink', standaard: true },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'mobelolja' },
  ],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const bl = BLAD[p.blad];
    const { t: tp, w: wp } = parseMaat(p.poot);
    const { t: tz, w: wz } = parseMaat(p.zarge);
    const ov = p.overstek, H = p.hoogte;
    let L = p.lengte; const B = p.breedte;
    let tt;
    const plankMidden = []; // bij een blad van planken: pocket-schroeven per plank
    let plankW = 0;
    // schuif een x-positie zo nodig van een spleet tussen planken naar de dichtstbijzijnde plank
    const opPlank = (x) => {
      if (!plankMidden.length) return x;
      const m = plankMidden.reduce((a, c) => (Math.abs(c - x) < Math.abs(a - x) ? c : a));
      return Math.abs(x - m) <= plankW / 2 - 4 ? x : m + Math.sign(x - m) * (plankW / 2 - 4);
    };
    const terug = 5; // zarge ligt 5 mm terug t.o.v. buitenkant poot
    const lijm = { n: 0 };

    // ---- blad ----
    if (bl.soort === 'plaat') {
      tt = bl.dikte;
      b.plaat({ naam: 'Blad', soort: 'limfog_furu', dikte: tt, min: [-L / 2, -B / 2, H - tt], max: [L / 2, B / 2, H] });
    } else {
      const { t, w } = parseMaat(p.blad);
      tt = t;
      const spleet = 2;
      const n = Math.max(2, Math.round((L + spleet) / (w + spleet)));
      const Lw = n * w + (n - 1) * spleet;
      if (Math.abs(Lw - L) > 1) b.melding('info', `Lengte afgerond op ${n} planken: ${Lw} mm (ingesteld ${L} mm).`);
      L = Lw;
      for (let i = 0; i < n; i++) {
        const x0 = -L / 2 + i * (w + spleet);
        plankMidden.push(x0 + w / 2); plankW = w;
        b.blok({ naam: 'Bladplank', doorsnede: p.blad, min: [x0, -B / 2, H - tt], max: [x0 + w, B / 2, H] });
      }
    }
    const xo = L / 2 - ov, yo = B / 2 - ov; // buitenkant poten
    const [pxx, pyy] = p.poot === '45x45' ? [tp, tp] : [wp, tp];
    if (xo * 2 < 2 * pxx + 100 || yo * 2 < 2 * pyy + 100) {
      b.melding('fout', 'Tafel te klein voor deze poten en overstek: verklein de overstek of kies dunnere poten.');
      return; // geen zinvolle geometrie mogelijk
    }
    const hp = H - tt;

    // ---- poten ----
    const pootMaat = (ax) => (p.poot === '45x45' ? [tp, tp] : ax === 'x' ? [wp, tp] : [wp, tp]);
    const [px, py] = pootMaat('x');
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? xo - px : -xo, y0 = sy > 0 ? yo - py : -yo;
      b.blok({ naam: 'Poot', doorsnede: p.poot, min: [x0, y0, 0], max: [x0 + px, y0 + py, hp] });
    }

    // ---- zarge ----
    const lx = 2 * xo - 2 * px, ly = 2 * yo - 2 * py;
    const zarge = (z0, maat, naam, metPocketBlad) => {
      const { t, w } = parseMaat(maat);
      for (const s of [1, -1]) {
        // lange zijden (langs X)
        const y0 = s > 0 ? yo - terug - t : -yo + terug;
        b.blok({ naam, doorsnede: maat, min: [-lx / 2, y0, z0], max: [lx / 2, y0 + t, z0 + w], opmerking: pocketTekst(w, metPocketBlad) });
        // korte zijden (langs Y)
        const x0 = s > 0 ? xo - terug - t : -xo + terug;
        b.blok({ naam: naam + ' kort', doorsnede: maat, min: [x0, -ly / 2, z0], max: [x0 + t, ly / 2, z0 + w], opmerking: pocketTekst(w, metPocketBlad) });
        // pocket holes: 2 per kopse kant (in de lengterichting de poot in)
        const yIn = s > 0 ? y0 : y0 + t, xIn = s > 0 ? x0 : x0 + t;
        const dz = w >= 60 ? [w * 0.3, w * 0.7] : [w / 2];
        for (const e of [1, -1]) for (const zz of dz) {
          b.schroef({ pos: [e * (lx / 2 - 25), yIn, z0 + zz], dir: [e, 0, 0], door: 10, inslag: 22, ontvang: tp, type: 'snedskruv', label: 'zarge–poot (pocket hole)' });
          b.schroef({ pos: [xIn, e * (ly / 2 - 25), z0 + zz], dir: [0, e, 0], door: 10, inslag: 22, ontvang: tp, type: 'snedskruv', label: 'zarge–poot (pocket hole)' });
          lijm.n += 2;
        }
        if (metPocketBlad) {
          const inslagBlad = Math.min(tt - 6, 20);
          const nl = Math.max(2, Math.round(lx / 200));
          const xs = plankMidden.length ? plankMidden.filter((x) => Math.abs(x) < lx / 2 - 30) : Array.from({ length: nl }, (_, i) => -lx / 2 + (lx * (i + 0.5)) / nl);
          for (const x of xs) {
            b.schroef({ pos: [x, y0 + t / 2, z0 + w - 15], dir: [0, 0, 1], door: 12, inslag: inslagBlad, ontvang: tt, type: 'snedskruv', label: 'zarge–blad (pocket hole)' });
          }
          const nk = Math.max(1, Math.round(ly / 250));
          for (let i = 0; i < nk; i++) {
            const y = -ly / 2 + (ly * (i + 0.5)) / nk;
            b.schroef({ pos: [opPlank(x0 + t / 2), y, z0 + w - 15], dir: [0, 0, 1], door: 12, inslag: inslagBlad, ontvang: tt, type: 'snedskruv', label: 'zarge–blad (pocket hole)' });
          }
        }
      }
    };
    zarge(hp - wz, p.zarge, 'Zarge', true);

    // ---- onderplank ----
    if (p.onderplank) {
      const zr = Math.min(120, hp * 0.25);
      zarge(zr, '21x43', 'Onderregel', false);
      const { t: ts, w: ws } = parseMaat('21x95');
      const zTop = zr + 43;
      const binnenX = 2 * xo - 2 * px; // tussen de poten
      const n = Math.floor((binnenX + 5) / (ws + 5));
      if (n < 1) { b.melding('let op', 'Geen ruimte voor een onderplank tussen de poten – onderplank weggelaten.'); }
      const sp = n > 1 ? (binnenX - n * ws) / (n - 1) : 0;
      const ly2 = 2 * yo - 2 * terug;
      for (let i = 0; i < n && n >= 1; i++) {
        const x0 = -binnenX / 2 + i * (ws + sp) + (n === 1 ? (binnenX - ws) / 2 : 0);
        b.blok({ naam: 'Onderplank lat', doorsnede: '21x95', min: [x0, -ly2 / 2, zTop], max: [x0 + ws, ly2 / 2, zTop + ts] });
        for (const s of [1, -1]) b.schroef({ pos: [x0 + ws / 2, s * (ly2 / 2 - 11), zTop + ts], dir: [0, 0, -1], door: ts, ontvang: 43, type: 'traskruv', label: 'onderplank–onderregel' });
      }
      if (n > 1 && sp > 40) b.melding('info', `Ruimte tussen onderplank-latten is ${Math.round(sp)} mm.`);
    }

    // ---- sterkte ----
    if (bl.soort === 'planken') b.buiging({ naam: 'Bladplank (zittend kind / zware pot)', L: ly + 2 * tz, t: tt, w: parseMaat(p.blad).w, n: 1, P: 500 });
    if (p.onderplank) b.buiging({ naam: 'Onderplank-lat (stapel boeken)', L: ly, t: 21, w: 95, n: 1, P: 300 });

    // ---- maatvoering ----
    b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-xo, 0, 0], [xo, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
    b.maat('voor', [-L / 2, 0, hp - wz], [-L / 2, 0, hp], 'v', 'links', 1);
    b.maat('zij', [0, -B / 2, H], [0, B / 2, H], 'h', 'boven', 0);
    b.maat('zij', [0, -yo, 0], [0, yo, 0], 'h', 'onder', 0);
    b.maat('boven', [-L / 2, -B / 2, H], [-L / 2, B / 2, H], 'v', 'links', 0);

    b.infoRegel('Buitenmaat (L × B × H)', `${Math.round(L)} × ${B} × ${H} mm`);
    b.infoRegel('Verbinding', 'pocket holes + houtlijm D2');
    b.lijm = lijm.n;

    b.stap('Zaag poten, zarge en (indien gekozen) onderregels en latten volgens de zaaglijst. Schuur alles vóór montage (K120).');
    b.stap('Boor met de pocket-hole mal 2 gaten (1 bij smalle regels) aan beide uiteinden van elke zarge- en onderregel, aan de binnenkant. Boor in de bovenste zarge ook gaten voor het blad.');
    b.stap(`Maak twee zijframes: 2 poten + korte zarge (+ korte onderregel). Lijm + pocket-schroeven; zarge ${terug} mm terug van de buitenkant poot (gebruik een afstandsklosje).`);
    b.stap('Verbind beide zijframes met de lange zargen. Controleer haaksheid (diagonalen gelijk) voordat de lijm droogt.');
    if (p.onderplank) b.stap('Schroef de latten van de onderplank op de onderregels (voorboren Ø2,5).');
    b.stap('Leg het blad met de goede kant naar beneden op een deken, zet het onderstel ondersteboven erop, centreer en schroef vast via de pocket holes in de zarge.');
    b.stap('Afwerken volgens de afwerkingslijst.');
  },
};
