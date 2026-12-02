// Decoratie: fotolijst (verstek 45°) en houten kerstboom.
import { parseMaat } from '../kern/catalogus.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

export const fotolijst = { // #57
  id: 'fotolijst', naam: 'Fotolijst / spiegellijst', sv: 'Tavelram', categorie: 'Seizoen & decoratie', buiten: false,
  beschrijving: 'Lijst met verstekhoeken van 45°. Sponning aan de achterkant met de bovenfrees voor glas/spiegel en achterplaat.',
  parameters: [
    { id: 'binnenB', label: 'Binnenmaat breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 900, stap: 5, standaard: 300, hint: 'zichtmaat foto/spiegel' },
    { id: 'binnenH', label: 'Binnenmaat hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 100, max: 1500, stap: 5, standaard: 400 },
    { id: 'lijst', label: 'Lijst', groep: 'Materiaal', type: 'keuze', standaard: '21x43', opties: ['15x27', '15x69', '21x43', '21x69'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const { t, w } = parseMaat(p.lijst);
    const B = p.binnenB, H = p.binnenH;
    const Bo = B + 2 * w, Ho = H + 2 * w;
    // lijst staat rechtop in het XZ-vlak, dikte langs Y
    const stuk = (naam, pts, as, L) => b.deel({ naam, doorsnede: p.lijst, poly: pts.map(([x, z]) => [x, 0, z]), n: [0, 1, 0], as, lengte: L, hoekA: 45, hoekB: 45, opmerking: 'verstek 45° (trapezium)' });
    stuk('Onderlat', [[-Bo / 2, 0], [Bo / 2, 0], [B / 2, w], [-B / 2, w]], [1, 0, 0], Bo);
    stuk('Bovenlat', [[-B / 2, Ho - w], [B / 2, Ho - w], [Bo / 2, Ho], [-Bo / 2, Ho]], [1, 0, 0], Bo);
    stuk('Zijlat', [[-Bo / 2, 0], [-B / 2, w], [-B / 2, Ho - w], [-Bo / 2, Ho]], [0, 0, 1], Ho);
    stuk('Zijlat', [[Bo / 2, 0], [Bo / 2, Ho], [B / 2, Ho - w], [B / 2, w]], [0, 0, 1], Ho);
    for (const [sx, sz] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) b.lijmLijn([sx * B / 2, 0, sz ? Ho - w : w], [sx * Bo / 2, 0, sz ? Ho : 0]);   // verstekken
    b.lijmen(4);
    b.melding('info', `Frees aan de achterkant een sponning van 8 × ${Math.min(10, t - 6)} mm (bovenfrees, sponningfrees). Glas/spiegel en achterplaat (bv. multiplex 4 mm) op maat ${B + 16} × ${H + 16} mm laten snijden.`);
    b.maat('voor', [-Bo / 2, 0, Ho], [Bo / 2, 0, Ho], 'h', 'boven', 0);
    b.maat('voor', [-B / 2, 0, 0], [B / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-Bo / 2, 0, 0], [-Bo / 2, 0, Ho], 'v', 'links', 0);
    b.infoRegel('Buitenmaat', `${Bo} × ${Ho} mm, zichtmaat ${B} × ${H} mm`);
    b.stap('Zaag de verstekken op de afkortzaag (45°) – zaag eerst een proefhoek en controleer met een winkelhaak.');
    b.stap('Frees de sponning aan de achterkant (vóór het verlijmen, op de hele lat).');
    b.stap('Lijm de hoeken en klem met een spanband; zet de hoeken extra vast met V-spijkers of een spline (zaagsnede + fineerstrookje).');
    b.stap('Schuur, werk af, plaats glas/spiegel en achterplaat (vastzetten met lijstspijkertjes).');
  },
};

export const kerstboom = { // #91
  id: 'kerstboom', naam: 'Houten kerstboom', sv: 'Julgran i trä', categorie: 'Seizoen & decoratie', buiten: false,
  beschrijving: 'Scandinavische houten kerstboom: latten van afnemende lengte op een middenpaal, om en om gedraaid, op een kruisvoet.',
  parameters: [
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 600, max: 2000, stap: 10, standaard: 1500 },
    { id: 'breedte', label: 'Breedte onderste lat', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 1000, stap: 10, standaard: 700 },
    { id: 'latten', label: 'Aantal latten', groep: 'Afmetingen', type: 'getal', min: 4, max: 20, stap: 1, standaard: 10 },
    afwerkingParameter('geen'),
  ],
  groepen: () => ['konstruktionsvirke', 'planhyvlat'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const H = p.hoogte, Bmax = p.breedte, n = p.latten;
    const voet = '45x45', paal = '45x45', lat = '21x43';
    const Lv = Math.max(400, Bmax * 0.6);
    // kruisvoet: doorlopend stuk langs X, twee halve stukken langs Y er tegenaan (zelfde niveau)
    b.begin('Kruisvoet', 'doorlopend stuk met twee halve stukken ertegen');
    b.blok({ naam: 'Voet lang', doorsnede: voet, min: [-Lv / 2, -22.5, 0], max: [Lv / 2, 22.5, 45] });
    b.blok({ naam: 'Voet half', doorsnede: voet, min: [-22.5, -Lv / 2, 0], max: [22.5, -22.5, 45] });
    b.blok({ naam: 'Voet half', doorsnede: voet, min: [-22.5, 22.5, 0], max: [22.5, Lv / 2, 45] });
    b.eind();
    b.blok({ naam: 'Middenpaal', doorsnede: paal, min: [-22.5, -22.5, 45], max: [22.5, 22.5, H] });
    b.schroef({ pos: [0, 0, 0], dir: [0, 0, 1], door: 45, ontvang: 200, inslag: 60, type: 'konstruktionsskruv6', label: 'voet–paal (van onderaf)' });
    for (const s of [1, -1]) b.schroef({ vanAchter: true, pos: [12, -s * 22.5, 22.5], dir: [0, s, 0], door: 45, ontvang: 100, inslag: 40, type: 'konstruktionsskruv5', label: 'voet lang–voet half' });
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) b.hoekijzer({ c: [d[0] * 22.5, d[1] * 22.5, 45], nA: [0, 0, 1], nB: d, toelichting: 'paal op de kruisvoet' });
    const z0 = 250, z1 = H - 80;
    if ((z1 - z0) / Math.max(1, n - 1) < 50) { b.melding('fout', `Te veel latten voor deze hoogte (min. 50 mm tussen de latten): max. ${Math.floor((z1 - z0) / 50) + 1}.`); b.afbreken(); return; }
    const vlakken = [[0, -1], [1, 0], [0, 1], [-1, 0]];     // lat tegen voorkant, rechts, achter, links van de paal
    for (let i = 0; i < n; i++) {
      const z = z0 + (i * (z1 - z0)) / Math.max(1, n - 1);
      const L = Bmax * (1 - (i / n) * 0.9);
      const [fx, fy] = vlakken[i % 4];
      if (fy !== 0) {
        const y0 = fy < 0 ? -22.5 - 21 : 22.5;
        b.blok({ naam: 'Lat', doorsnede: lat, min: [-L / 2, y0, z - 21.5], max: [L / 2, y0 + 21, z + 21.5] });
        b.schroef({ vanAchter: true, pos: [0, fy < 0 ? y0 : y0 + 21, z], dir: [0, -fy, 0], door: 21, ontvang: 45, type: 'traskruv', label: 'lat–paal' });
      } else {
        const x0 = fx < 0 ? -22.5 - 21 : 22.5;
        b.blok({ naam: 'Lat', doorsnede: lat, min: [x0, -L / 2, z - 21.5], max: [x0 + 21, L / 2, z + 21.5] });
        b.schroef({ vanAchter: true, pos: [fx < 0 ? x0 : x0 + 21, 0, z], dir: [-fx, 0, 0], door: 21, ontvang: 45, type: 'traskruv', label: 'lat–paal' });
      }
    }
    b.melding('info', 'Tip: zaag de latten iets korter dan berekend als je een smallere, slankere boom wilt; de lattenlengtes staan in de stuklijst.');
    b.maat('voor', [-Bmax / 2, 0, z0], [Bmax / 2, 0, z0], 'h', 'onder', 0);
    b.maat('voor', [-Bmax / 2, 0, 0], [-Bmax / 2, 0, H], 'v', 'links', 0);
    b.infoRegel('Afmeting', `${Bmax} breed × ${H} hoog`);
    b.stap('Zaag de voet (3 delen), de middenpaal en de latten (elke lat korter, zie stuklijst).');
    b.stap('Maak de kruisvoet: schroef de halve stukken tegen het doorlopende stuk, zet de paal erop (schroef van onderaf + 4 hoekbeslagen).');
    b.stap('Schroef de latten om en om (voor, rechts, achter, links) op de paal, van groot naar klein.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [fotolijst, kerstboom];
