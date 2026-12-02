// Vrijstaand skirek (skistandaard) voor buiten of in de garage.
//  - twee eindframes: staander 70x70 op een voetbalk 45x145, korbelen in de breedte (y)
//  - bovenregel 45x95 op de staanders met korbelen in de lengte (x) en een afdekplank
//  - pennen 45x45 aan beide kanten van de bovenregel (paren met een gleuf voor een paar ski's),
//    van de andere kant door de regel geschroefd; kanten verspringen zodat de schroeven vrij zijn
//  - staartlatten met opstaande rand op de voetbalken: de skistaarten staan erop

export default {
  id: 'skistandaard', naam: 'Skirek (vrijstaand)', sv: 'Fristående skidställ', categorie: 'Opbergen', buiten: true,
  beschrijving: 'Vrijstaand rek voor ski\'s en stokken: ski\'s leunen aan beide kanten tussen pennen tegen de bovenregel, met de staart op een lat. Voor het terras, de carport of de garage.',
  parameters: [
    { id: 'paren', label: 'Paar ski\'s per kant', groep: 'Afmetingen', type: 'getal', min: 2, max: 8, stap: 1, standaard: 4 },
    { id: 'tweezijdig', label: 'Aan beide kanten', groep: 'Afmetingen', type: 'vink', standaard: true },
    { id: 'gleuf', label: 'Ruimte tussen de pennen', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 40, max: 90, stap: 5, standaard: 60, hint: 'langlauf ± 50, alpine ± 80' },
    { id: 'hoogte', label: 'Hoogte bovenregel', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1300, max: 1900, stap: 10, standaard: 1550, hint: '± borsthoogte; ski\'s van 1,6–2 m' },
    { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'varmforzinkad', opties: [{ waarde: 'rvs_a2', label: 'RVS A2' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'traolja' },
  ],
  groepen: () => ['tryckimpregnerat', 'trall'],
  bouw(p, b) { bouw(p, b); },
};

function bouw(p, b) {
  const n = p.paren, g = p.gleuf, a = g + 45 + 110, H = p.hoogte;
  const kanten = p.tweezijdig ? [1, -1] : [1];
  const X = (n * a + (p.tweezijdig ? a / 2 : 0)) / 2 + 70 + 20;   // halve lengte (buitenkant staanders)
  const zV = 145, zR = H - 95;                          // bovenkant voetbalk, onderkant bovenregel
  const hoek = 12 * Math.PI / 180;                      // ski's leunen ± 12°
  const ys = Math.max(22.5 + (H - zV - 45) * Math.tan(hoek), 35 + 220 + 15 + 47.5);   // hart staartlat, vrij van de korbelen
  const D = 2 * (ys + 47.5 + 60);                      // lengte voetbalk
  const k = 220;                                        // korbeel: 220 mm langs beide benen, 45°
  const w = 70 * Math.SQRT2;
  const xs = (s) => s * (X - 35);                       // hart staander

  for (const s of [1, -1]) {
    b.begin('Eindframe', 'voetbalk, staander en twee korbelen');
    const xc = xs(s);
    b.blok({ naam: 'Voetbalk', doorsnede: '45x145', min: [xc - 22.5, -D / 2, 0], max: [xc + 22.5, D / 2, zV], afschuin: { richting: [0, 0, 1], maat: 40 } });
    b.blok({ naam: 'Staander', doorsnede: '70x70', min: [xc - 35, -35, zV], max: [xc + 35, 35, zR] });
    b.gat({ pos: [xc, 0, zV + 60], dir: [0, 0, -1], d: 16, L: 120, label: 'deuvel Ø16 × 120 + lijm (staander–voetbalk)' });
    b.lijmLijn([xc - 35, 0, zV], [xc + 35, 0, zV]);
    for (const e of [1, -1]) {
      const Y = (d) => e * (35 + d);
      b.deel({ naam: 'Korbeel voet', doorsnede: '45x70', poly: [[xc - 22.5, Y(0), zV + k], [xc - 22.5, Y(0), zV + k - w], [xc - 22.5, Y(k - w), zV], [xc - 22.5, Y(k), zV]], n: [1, 0, 0], as: [0, e * Math.SQRT1_2, -Math.SQRT1_2], lengte: k * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking: 'beide uiteinden 45°' });
      b.schroef({ pos: [xc, Y(45), zV + k - 55], dir: [0, -e, 0], door: 45, ontvang: 70, inslag: 40, type: 'konstruktionsskruv5', label: 'korbeel–staander' });
      b.schroef({ pos: [xc, Y(k - 55), zV + 45], dir: [0, 0, -1], door: 45, ontvang: 145, inslag: 45, type: 'konstruktionsskruv5', label: 'korbeel–voetbalk' });
      b.lijm += 1;
    }
    b.eind();
  }

  // ---- bovenregel met afdekplank en korbelen in de lengte ----
  b.blok({ naam: 'Bovenregel', doorsnede: '45x95', min: [-X, -22.5, zR], max: [X, 22.5, H] });
  for (const s of [1, -1]) {
    b.gat({ pos: [xs(s), 0, zR + 60], dir: [0, 0, -1], d: 16, L: 120, label: 'deuvel Ø16 × 120 + lijm (bovenregel–staander)' });
    b.lijmLijn([xs(s) - 35, 0, zR], [xs(s) + 35, 0, zR]);
    const Xk = (d) => s * (X - 70 - d), k = Math.min(220, X - 70 - 25);
    b.deel({ naam: 'Korbeel boven', doorsnede: '45x70', poly: [[Xk(0), -22.5, zR - k], [Xk(0), -22.5, zR - k + w], [Xk(k - w), -22.5, zR], [Xk(k), -22.5, zR]], n: [0, 1, 0], as: [-s * Math.SQRT1_2, 0, Math.SQRT1_2], lengte: k * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking: 'beide uiteinden 45°' });
    b.schroef({ pos: [Xk(45), 0, zR - k + 55], dir: [s, 0, 0], door: 45, ontvang: 70, inslag: 40, type: 'konstruktionsskruv5', label: 'korbeel–staander' });
    b.schroef({ pos: [Xk(k - 55), 0, zR - 45], dir: [0, 0, 1], door: 45, ontvang: 95, inslag: 45, type: 'konstruktionsskruv5', label: 'korbeel–bovenregel' });
    b.lijm += 1;
  }
  b.blok({ naam: 'Afdekplank', doorsnede: '28x120', groepen: ['trall'], min: [-X - 30, -60, H], max: [X + 30, 60, H + 28], afschuin: { richting: [0, 0, 1], maat: 6 } });
  const nA = Math.max(3, Math.round((2 * X) / 400));
  for (let i = 0; i < nA; i++) b.schroef({ vanAchter: true, pos: [-X + 60 + (i * (2 * X - 120)) / (nA - 1), 0, H + 28], dir: [0, 0, -1], door: 28, ontvang: 95, type: 'trallskruv', label: 'afdekplank–bovenregel (van onderaf)' });

  // ---- pennen: per paar ski's twee pennen met een gleuf ertussen ----
  const x0 = -X + 70 + 20;
  for (const kant of kanten) {
    const off = kant < 0 ? a / 2 : 0;
    for (let i = 0; i < n; i++) {
      const xc = x0 + off + a / 2 + i * a;
      for (const e of [-1, 1]) {
        const xp = e > 0 ? xc + g / 2 : xc - g / 2 - 45;
        b.blok({ naam: 'Pen', doorsnede: '45x45', min: [xp, kant > 0 ? 22.5 : -22.5 - 120, H - 45], max: [xp + 45, kant > 0 ? 22.5 + 120 : -22.5, H], afschuin: { richting: [0, kant, 0], maat: 8 }, opmerking: 'voorkant afgeschuind' });
        b.schroef({ paar: true, pos: [xp + 22.5, -kant * 22.5, H - 22.5], dir: [0, kant, 0], door: 45, ontvang: 120, inslag: 60, type: 'konstruktionsskruv5', label: 'bovenregel–pen (van de andere kant, + lijm)' });
        b.lijm += 1;
      }
    }
  }

  // ---- staartlatten met opstaande rand ----
  for (const kant of kanten) {
    const y0 = kant * ys - 47.5;
    b.blok({ naam: 'Staartlat', doorsnede: '45x95', min: [-X, y0, zV], max: [X, y0 + 95, zV + 45] });
    for (const s of [1, -1]) b.schroef({ vanAchter: true, paar: true, pos: [xs(s), kant * ys, zV + 45], dir: [0, 0, -1], door: 45, ontvang: 145, type: 'konstruktionsskruv5', label: 'staartlat–voetbalk (van onderaf)' });
    const yr = kant > 0 ? y0 + 95 - 21 : y0;
    b.blok({ naam: 'Opstaande rand', doorsnede: '21x43', min: [-X, yr, zV + 45], max: [X, yr + 21, zV + 45 + 43] });
    const nR = Math.max(3, Math.round((2 * X) / 400));
    for (let i = 0; i < nR; i++) b.schroef({ vanAchter: true, pos: [-X + 50 + (i * (2 * X - 100)) / (nR - 1), yr + 10.5, zV + 88], dir: [0, 0, -1], door: 43, ontvang: 45, type: 'konstruktionsskruv5', label: 'rand–staartlat (van onderaf)' });
  }

  // ---- sterkte & stabiliteit ----
  b.buiging({ naam: 'Bovenregel (ski\'s leunen ertegen)', L: 2 * X - 140, t: 95, w: 45, n: 1, P: kanten.length * n * 2 * 40 });
  b.buiging({ naam: 'Pen (paar ski\'s)', L: 120, t: 45, w: 45, n: 1, P: 80, soort: 'uitkraging' });
  (b.kantel ??= []).push({ naam: 'ski\'s aan één kant + 15 kg duw tegen de bovenregel', P: 150, armLast: H, armGewicht: D / 2, advies: 'Langere voetbalken of het rek verankeren.' });

  b.maat('voor', [-X, 0, H + 28], [X, 0, H + 28], 'h', 'boven', 0);
  b.maat('voor', [-X, 0, 0], [-X, 0, H], 'v', 'links', 0);
  b.maat('zij', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'onder', 0);
  b.infoRegel('Plaatsen', `${n * kanten.length} paar ski's (${kanten.length === 2 ? 'beide kanten' : 'één kant'}), gleuf ${g} mm`);
  b.infoRegel('Buitenmaat (L × D × H)', `${Math.round(2 * X + 60)} × ${Math.round(D)} × ${H + 28} mm`);
  b.stap('Zaag alle delen (zaaglijst). Korbelen met 45° aan beide uiteinden; voetbalken boven aan de kop afschuinen, pennen voor afschuinen.');
  b.stap('Eindframes: boor Ø16 in staander en voetbalk, lijm de deuvel erin en zet de staander erop; schroef de twee korbelen vast. Meet haaks.');
  b.stap('Zet de bovenregel op de staanders (deuvel + lijm) en schroef de korbelen in de lengte vast.');
  b.stap('Schroef de pennen van de andere kant door de bovenregel (lijm + 2 schroeven), de afdekplank van onderaf.');
  b.stap('Staartlatten van onderaf door de voetbalken, opstaande rand van onderaf door de staartlat. Stokken kunnen tussen de pennen meehangen.');
}
