// Inklapbare zaagbokken (set): per bok twee gelijke helften – bovenregel, twee poten aan de buitenkant en een
// onderregel – die bovenop met twee scharnieren op de nok draaien. Open staan de helften onder 2 × 15°; een lijn
// door de onderregels begrenst de spreiding. Dicht liggen de binnenvlakken plat tegen elkaar (± 180 mm dik).
// Bovenkant van regels en poten afgeschuind, zodat de bok open een vlakke bovenkant heeft.
import { add, mul } from '../kern/geo.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';
import { scharnier } from '../bouwstenen/deksel.js';

export default {
  id: 'klapzaagbok',
  categorie: 'Werkplaats',
  naam: 'Zaagbokken, inklapbaar (set)',
  sv: 'Fällbara sågbockar',
  buiten: false,
  beschrijving: 'Set inklapbare zaagbokken van 45 × 95: twee helften per bok, bovenop met scharnieren verbonden, poten aan de buitenkant en een lijn als spreidbegrenzing. Plat op te bergen tegen de muur.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 1500, stap: 50, standaard: 900 },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 900, stap: 10, standaard: 750, hint: 'zaaghoogte ± handpalm net onder de heup' },
    { id: 'aantal', label: 'Aantal bokken', groep: 'Afmetingen', type: 'getal', min: 1, max: 2, stap: 1, standaard: 2 },
    afwerkingParameter('geen'),
  ],
  groepen: () => ['konstruktionsvirke'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const L = p.lengte, H = p.hoogte, phi = (15 * Math.PI) / 180, sf = Math.sin(phi), cf = Math.cos(phi), tf = Math.tan(phi);
    const T = 45, W = 95;                                // alles 45 × 95
    const kop = 80;                                      // bovenregel steekt 80 mm voorbij de poten (afgeschuinde koppen)
    if (L - 2 * kop - 2 * W < 250) { b.melding('fout', 'Te kort voor twee poten met een onderregel ertussen.'); b.afbreken(); return; }
    const xPoot = [-L / 2 + kop, L / 2 - kop - W];      // linkerkant van elke poot
    const vOnder = (H - 220) / cf;                       // onderregel: onderkant ± 220 mm boven de vloer (langs de poot)
    const yBok = (k) => (k - (p.aantal - 1) / 2) * 900;

    for (let k = 0; k < p.aantal; k++) {
      if (k > 0) b.nieuweEenheid();                      // tweede bok: eigen samenhang
      const y0 = yBok(k);
      const nPunten = [];
      b.begin('Bok', 'twee helften bovenop met 2 scharnieren op de nok, spreidlijn door de onderregels');
      for (const s of [-1, 1]) {
        // lokaal: u langs x, v langs de helft omlaag vanaf de nok, w naar buiten (loodrecht op de helft)
        const d = [0, s * sf, -cf], n = [0, s * cf, s * sf];
        const P = (u, v, w) => add(add([u, y0, H], mul(d, v)), mul(n, w));
        const lager = (v) => mul(d, v);                  // verschuiving van de buitenste hoekpunten (horizontale snede)
        b.begin('Helft', 'bovenregel + 2 poten aan de buitenkant + onderregel, van binnenuit geschroefd (2 per kruising)');
        // bovenregel: binnenvlak door de nok, bovenkant horizontaal afgeschuind, koppen onder 45° afgeschuind
        const kr = 25;
        const rPoly = [P(-L / 2, 0, 0), P(L / 2, 0, 0), P(L / 2, W - kr, 0), P(L / 2 - kr, W, 0), P(-L / 2 + kr, W, 0), P(-L / 2, W - kr, 0)];
        b.deel({ naam: 'Bovenregel', zicht: 'boven', doorsnede: '45x95', poly: rPoly, n, as: [1, 0, 0], lengte: L, verschuif: [lager(T * tf), lager(T * tf), [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], opmerking: 'bovenkant 15° afschuinen (cirkelzaag schuin); onderhoeken van de koppen 45° afgeschuind' });
        // poten aan de buitenkant van de bovenregel, boven en onder horizontaal afgezaagd (15°)
        const vt = T * tf, vb = (H + T * sf) / cf;
        for (const x0 of xPoot) {
          const poly = [P(x0, vt, T), P(x0 + W, vt, T), P(x0 + W, vb, T), P(x0, vb, T)];
          b.deel({ naam: 'Poot', doorsnede: '45x95', poly, n, as: d, lengte: vb - vt + T * tf, hoekA: 15, hoekB: 15, verschuif: [lager(T * tf), lager(T * tf), lager(T * tf), lager(T * tf)], opmerking: 'beide uiteinden evenwijdig onder 15° (horizontaal in het werk)' });
          for (const v of [30, 70]) b.schroef({ pos: P(x0 + W / 2, v, 0), dir: n, door: T, ontvang: T, inslag: 35, type: 'konstruktionsskruv6', label: 'bovenregel–poot (van binnenuit)' });
        }
        // onderregel tegen de binnenkant van de poten, in het vlak van de bovenregel
        const xa = xPoot[0], xb = xPoot[1] + W;
        b.deel({ naam: 'Onderregel', doorsnede: '45x95', poly: [P(xa, vOnder - W, 0), P(xb, vOnder - W, 0), P(xb, vOnder, 0), P(xa, vOnder, 0)], n, as: [1, 0, 0], lengte: xb - xa });
        for (const x0 of xPoot) for (const v of [vOnder - 70, vOnder - 25]) b.schroef({ pos: P(x0 + W / 2, v, 0), dir: n, door: T, ontvang: T, inslag: 35, type: 'konstruktionsskruv6', label: 'onderregel–poot (van binnenuit)' });
        b.eind();
        // gat voor de spreidlijn midden in de onderregel
        const g = P(0, vOnder - W / 2, 0);
        b.gat({ pos: g, dir: n, d: 10, L: T, label: 'gat Ø10 voor de spreidlijn (knoop aan de buitenkant)' });
        nPunten.push(add(g, mul(n, T)));
      }
      // scharnieren op de vlakke bovenkant, pen op de nok
      for (const x of [xPoot[0] + W / 2, xPoot[1] + W / 2]) scharnier(b, { pos: [x, y0, H], n: [0, 0, 1], as: [0, 1, 0], draaias: [1, 0, 0], groep: `bok ${k + 1}`, toelichting: 'pen precies op de nok; bladen op de afgeschuinde bovenkant' });
      b.ketting(nPunten);                                // spreidlijn tussen de onderregels
      b.eind();
    }
    const spreid = 2 * ((H - 220) * tf + T / cf);
    b.artikel('lina6', 1, `spreidlijn per bok ± ${Math.round((spreid + 300) / 10)} cm (met knopen); rest als reserve`);

    // ---- sterkte ----
    const span = xPoot[1] - xPoot[0] - W;
    b.buiging({ naam: 'Bovenregels (2 × 45 × 95, 150 kg in het midden)', L: span + W, t: W, w: T, n: 2, P: 1500 });

    // ---- maten en info ----
    const y0 = yBok(0), yb = (H + T * sf) * tf + 2 * T / cf;
    b.maat('voor', [-L / 2, y0, H], [L / 2, y0, H], 'h', 'boven', 0);
    b.maat('voor', [xPoot[0], y0, 0], [xPoot[1] + W, y0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, y0, 0], [-L / 2, y0, H], 'v', 'links', 0);
    b.maat('zij', [0, y0 - yb, 0], [0, y0 + yb, 0], 'h', 'onder', 0);
    b.infoRegel('Open', `${L} × ${Math.round(2 * yb)} × ${H} mm (helften onder 2 × 15°)`);
    b.infoRegel('Ingeklapt', `${L} × ± ${2 * 2 * T} × ${H + 20} mm`);
    b.melding('info', 'Belast de bok niet met meer dan ± 150 kg en zet hem op een vlakke vloer. Knoop de lijn zó dat de poten onderaan precies even ver uit elkaar staan als op de tekening.');

    b.stap('Zaag per helft de bovenregel, 2 poten en de onderregel (zaaglijst). Zaag de poten aan beide uiteinden evenwijdig onder 15°, schuin de bovenkant van de bovenregel 15° af en de onderhoeken van de koppen 45°.');
    b.stap('Leg de bovenregel en de onderregel met het binnenvlak naar beneden, leg de poten erop en schroef van binnenuit door de regels in de poten (2 schroeven per kruising, voorboren). Controleer haaksheid met de diagonalen.');
    b.stap('Zet twee helften met de binnenvlakken tegen elkaar en de bovenkanten gelijk; schroef de scharnieren bovenop, met de pen precies op de nok.');
    b.stap('Klap de bok open tot de poten onderaan de juiste spreiding hebben, haal de lijn door de gaten in de onderregels en knoop hem aan de buitenkant vast.');
  },
};
