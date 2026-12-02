// Salontafel met opbergvak: vier poten met een diepe zarge (twee planken verlijmd), een bodem van planken op
// bodemlatten en het blad als klep op klampen, aan de achterkant met scharnieren en twee dekselhouders (gasveer) –
// zoals de gangbare "soffbord med förvaring" met een opklapbaar blad. Massief vuren, geen plaatmateriaal.
//  - zijframes: 2 poten + korte zarge met hoekklossen (bouwsteen hoekklos), dan de lange zarges;
//  - bodem: bodemlatten 21 × 33 tegen de onderkant van de zarges, planken dwars erop; tussen de poten een
//    gerepte eindstrook, zodat de bodem helemaal dicht is (plantentrap-les);
//  - klep: bouwsteen deksel (planken van onderaf door de klampen), greepgat, scharnier.
import { parseMaat } from '../kern/catalogus.js';
import { assen, hoekklos, verdeling } from '../bouwstenen/basis.js';
import { deksel, greepgat, scharnier } from '../bouwstenen/deksel.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

const ZARGE = { '2x95': { planken: [95, 95], label: '2 × 21 × 95 verlijmd (190 mm, vak ± 135 mm hoog)' }, '95+69': { planken: [95, 69], label: '21 × 95 + 21 × 69 verlijmd (164 mm, vak ± 110 mm hoog)' } };

export default {
  id: 'salontafelklep',
  categorie: 'Woonkamer',
  naam: 'Salontafel met opbergvak (klep)',
  sv: 'Soffbord med förvaring',
  buiten: false,
  beschrijving: 'Salontafel met een opbergvak onder het blad: het blad is een klep die aan de achterkant scharniert en door twee gasveren open blijft staan. Voor plaids, spellen en afstandsbedieningen; massief vuren, poten 70 × 70.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 800, max: 1400, stap: 10, standaard: 1100 },
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 500, max: 800, stap: 10, standaard: 600 },
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 380, max: 500, stap: 10, standaard: 430, hint: 'zitbank ± 420–450: blad even hoog of iets lager' },
    { id: 'overstek', label: 'Overstek klep', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 10, max: 40, stap: 5, standaard: 25 },
    { id: 'zarge', label: 'Zarge (diepte vak)', groep: 'Materiaal', type: 'keuze', standaard: '2x95', opties: Object.entries(ZARGE).map(([waarde, z]) => ({ waarde, label: z.label })) },
    { id: 'plank', label: 'Planken klep', groep: 'Materiaal', type: 'keuze', standaard: '21x118', opties: [{ waarde: '21x118', label: '21 × 118 geschaafd grenen' }, { waarde: '21x95', label: '21 × 95 geschaafd grenen' }] },
    { id: 'poot', label: 'Poten', groep: 'Materiaal', type: 'keuze', standaard: '70x70', opties: [{ waarde: '70x70', label: '70 × 70 mm' }, { waarde: '95x95', label: '95 × 95 mm' }] },
    afwerkingParameter('mobelolja'),
  ],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const A = assen(b);
    const { t, w } = parseMaat(p.plank);              // klepplank
    const { t: pp } = parseMaat(p.poot);
    const tz = 21, terug = 5;                         // zarge 21 dik, 5 mm terug van de buitenkant poot (schaduwvoeg)
    const zp = ZARGE[p.zarge].planken, hz = zp[0] + zp[1];
    const hl = 33, tb = 21;                           // bodemlat 21 × 33 rechtop, bodemplank 21 dik
    // overstek: de buitenste klepplank moet ≥ 32 mm op de klamp liggen (die valt 8 mm binnen de zarge)
    // (de planken worden gelijk verdeeld over de breedte, dus de echte plankbreedte telt)
    const L = p.lengte, B = p.breedte;
    const planken = verdeling(-B / 2, B / 2, w, 2, 'gelijk'), bw = planken[0].a1 - planken[0].a0;
    let ov = p.overstek;
    const maxOv = Math.floor((bw - terug - tz - 8 - 32) / 5) * 5;
    if (ov > maxOv) { ov = Math.max(10, maxOv); b.aangepast(`Overstek klep begrensd op ${ov} mm: de voorste en achterste plank (${Math.round(bw)} mm breed) moeten nog ≥ 32 mm op de klampen liggen.`); }
    const X = L / 2 - ov, Y = B / 2 - ov;
    const hp = p.hoogte - t;                          // bovenkant poten en zarge = onderkant klep
    const z0 = hp - hz;                               // onderkant zarge
    if (z0 < 120) { b.melding('fout', `Te laag voor deze zarge: onder de zarge blijft ${Math.round(z0)} mm over (minstens 120).`); b.afbreken(); return; }
    const xIn = X - terug - tz, yIn = Y - terug - tz; // binnenkant zarges
    const lx = 2 * (X - pp), ly = 2 * (Y - pp);       // tussen de poten
    const kd = pp - tz - terug;                       // diepte hoekklos (binnen de schaduw van de poot)
    const zb = z0 + hl + tb;                          // bovenkant bodem: de hoekklossen beginnen daar
    const klosExtra = kd < 44.99 ? { rip: Math.min(45, kd), ripSneden: 1 } : {};
    const kdk = Math.min(45, kd);

    // ---- zarge: twee planken op elkaar verlijmd, met hoekklossen aan de poten ----
    const zarge = (naam, min, max) => {
      let z = min[2];
      zp.forEach((hw, i) => {
        b.blok({ naam, doorsnede: `21x${hw}`, verlijmd: true, min: [min[0], min[1], z], max: [max[0], max[1], z + hw], opmerking: i === 0 ? 'onderste plank van de zarge; verlijmd met de bovenste' : 'bovenste plank van de zarge, bovenkant gelijk met de poten' });
        z += hw;
      });
      b.lijmLijn([min[0], (min[1] + max[1]) / 2, min[2] + zp[0]], [max[0], (min[1] + max[1]) / 2, min[2] + zp[0]]);
    };
    const poten = (sx) => {
      for (const sy of [1, -1]) {
        const x0 = sx > 0 ? X - pp : -X, y0 = sy > 0 ? Y - pp : -Y;
        b.blok({ naam: 'Poot', doorsnede: p.poot, min: [x0, y0, 0], max: [x0 + pp, y0 + pp, hp], afschuin: { richting: [0, 0, -1], maat: 3 }, opmerking: 'onderkant rondom 3 mm afgeschuind, randen licht afgerond' });
      }
    };
    for (const sx of [1, -1]) {
      b.begin('Zijframe', '2 poten + korte zarge (2 planken verlijmd), hoekklossen gelijmd en geschroefd');
      poten(sx);
      const x0 = sx > 0 ? xIn : -xIn - tz;
      zarge('Zarge kort', [x0, -ly / 2, z0], [x0 + tz, ly / 2, hp]);
      for (const e of [1, -1]) {
        const xa = sx > 0 ? xIn - kdk : -xIn, ya = e > 0 ? ly / 2 - 45 : -ly / 2;
        hoekklos(A, { van: [xa, ya, zb], tot: [xa + kdk, ya + 45, hp], extra: klosExtra, doelen: [{ dir: [sx, 0, 0], dikte: tz, label: 'klos–zarge' }, { dir: [0, e, 0], dikte: pp, label: 'klos–poot' }] });
      }
      b.eind();
    }
    for (const sy of [1, -1]) {
      const y0 = sy > 0 ? yIn : -yIn - tz;
      zarge('Zarge lang', [-lx / 2, y0, z0], [lx / 2, y0 + tz, hp]);
      for (const e of [1, -1]) {
        const xa = e > 0 ? lx / 2 - 45 : -lx / 2, ya = sy > 0 ? yIn - kdk : -yIn;
        hoekklos(A, { van: [xa, ya, zb], tot: [xa + 45, ya + kdk, hp], extra: klosExtra, doelen: [{ dir: [0, sy, 0], dikte: tz, label: 'klos–zarge' }, { dir: [e, 0, 0], dikte: pp, label: 'klos–poot' }] });
      }
    }

    // ---- bodem: latten tegen de zarges, planken dwars erop; eindstroken tussen de poten ----
    b.begin('Bodem', 'bodemlatten tegen de zarges, planken dwars erop, van onderaf geschroefd');
    const lat = (min, max, dir, n, lang) => {
      b.blok({ naam: 'Bodemlat', doorsnede: '21x33', min, max, opmerking: 'onderkant gelijk met de zarge; lijmen en schroeven' });
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        const pos = lang ? [min[0] + f * (max[0] - min[0]), dir[1] > 0 ? min[1] : max[1], z0 + hl / 2] : [dir[0] > 0 ? min[0] : max[0], min[1] + f * (max[1] - min[1]), z0 + hl / 2];
        b.schroef({ pos, dir, door: 21, inslag: 14, type: 'traskruv', label: 'bodemlat–zarge (+ lijm)' });
      }
    };
    for (const sy of [1, -1]) {
      const y0 = sy > 0 ? yIn - 21 : -yIn;
      lat([-lx / 2, y0, z0], [lx / 2, y0 + 21, z0 + hl], [0, sy, 0], Math.max(2, Math.ceil(lx / 250)), true);
    }
    for (const sx of [1, -1]) {
      const x0 = sx > 0 ? xIn - 21 : -xIn;
      lat([x0, -ly / 2, z0], [x0 + 21, ly / 2, z0 + hl], [sx, 0, 0], Math.max(2, Math.ceil(ly / 250)), false);
    }
    const zBo = z0 + hl;
    const bodem = verdeling(-lx / 2, lx / 2, 95, 2, 'vol');
    for (const q of bodem) {
      b.blok({ naam: 'Bodemplank', doorsnede: '21x95', rip: q.rip, ripSneden: q.rip ? 1 : 0, min: [q.a0, -yIn, zBo], max: [q.a1, yIn, zBo + tb] });
      const xm = (q.a0 + q.a1) / 2, dx = (q.a1 - q.a0) >= 70 ? [-(q.a1 - q.a0) / 4, (q.a1 - q.a0) / 4] : [0];
      for (const sy of [1, -1]) for (const d of dx) b.schroef({ pos: [xm + d, sy * (yIn - 10.5), z0], dir: [0, 0, 1], door: hl, inslag: 12, type: 'traskruv', label: 'bodemlat–bodemplank (van onderaf)' });
    }
    for (const sx of [1, -1]) {
      const x0 = sx > 0 ? lx / 2 : -xIn;
      b.blok({ naam: 'Bodemstrook', doorsnede: '21x95', rip: kd, ripSneden: 1, min: [x0, -ly / 2, zBo], max: [x0 + kd, ly / 2, zBo + tb], opmerking: `geript op ${kd} mm: vult de bodem tussen de poten` });
      const n = Math.max(2, Math.ceil(ly / 250));
      for (let i = 0; i < n; i++) b.schroef({ pos: [sx * (xIn - 10.5), -ly / 2 + ((i + 0.5) * ly) / n, z0], dir: [0, 0, 1], door: hl, inslag: 12, type: 'traskruv', label: 'bodemlat–bodemstrook (van onderaf)' });
    }
    b.lijmen(2);
    b.eind();

    // ---- klep: planken op klampen, scharnieren achter, dekselhouders, greepgat ----
    const kx = X - pp - 45 - 40;                      // klampen vrij van de hoekklossen
    const latX = L > 1150 ? [-kx, 0, kx] : [-kx, kx];
    const { t: tk, w: hk } = parseMaat('21x69');
    if (hp - hk < zb + 20) { b.melding('fout', 'Vak te ondiep voor de klampen van de klep.'); b.afbreken(); return; }
    b.begin('Klep', 'planken op klampen (van onderaf geschroefd); scharnieren aan de achterkant');
    deksel(A, { naam: 'Klepplank', maat: p.plank, s: [-L / 2, L / 2], planken, vlak: hp, klampen: latX.map((x) => x - tk / 2), kv: [-(yIn - 8), yIn - 8], klampNaam: 'Klepklamp', klampMaat: '21x69', label: 'klepplank–klamp (van onderaf)', extra: { opmerking: 'randen afronden; voorkant van de voorste plank afgerond' } });
    greepgat(A, { pos: [0, (planken[0].a0 + planken[0].a1) / 2, hp + t], L: t });
    b.eind();
    const xsch = L > 1000 ? [-(lx / 2 - 100), 0, lx / 2 - 100] : [-(lx / 2 - 100), lx / 2 - 100];
    for (const x of xsch) scharnier(b, { soort: 'gangjarn75', pos: [x, Y - terug, hp - 40], n: [0, 1, 0], as: [0, 0, 1], draaias: [1, 0, 0], groep: 'klep', toelichting: 'klep aan de achterste zarge: blad op de zarge, het andere blad onder de klep' });
    for (const sx of [1, -1]) b.beslag({ id: 'lockstod', aantal: sx > 0 ? 1 : 0, pos: [sx * xIn, yIn - kdk - 120, hp - 30], n: [-sx, 0, 0], as: [0, 1, 0], maat: [140, 25, 4], label: 'klephouder (gasveer)', toelichting: 'houdt de klep open en remt het dichtvallen (soft-close)' });
    b.buiging({ naam: 'Klepplank (leunen, voeten erop)', L: latX.length === 3 ? kx : 2 * kx, t, w: bw, n: 2, P: 500 });

    // ---- maten en info ----
    const liter = Math.round((2 * xIn * 2 * yIn * (hp - hk - zb)) / 1e6);
    b.infoRegel('Buitenmaat (L × B × H)', `${L} × ${B} × ${p.hoogte} mm`);
    b.infoRegel('Opbergvak', `± ${liter} liter, ${Math.round(hp - zb)} mm hoog (onder de klampen ${Math.round(hp - hk - zb)} mm)`);
    b.maat('voor', [-L / 2, 0, p.hoogte], [L / 2, 0, p.hoogte], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, p.hoogte], 'v', 'links', 0);
    b.maat('voor', [X, 0, z0], [X, 0, hp], 'v', 'rechts', 0);
    b.maat('zij', [0, -B / 2, 0], [0, B / 2, 0], 'h', 'onder', 0);
    b.melding('info', 'Zet de klep niet open met kopjes erop; de gasveren houden hem in elke stand vast. Kinderen: kies soft-close-houders, zodat de klep niet op vingers valt.');

    b.stap(`Zaag poten, zargeplanken, hoekklossen (45 × 45${kd < 45 ? `, geript op ${kd}` : ''}), bodemlatten en -planken en de klepdelen op lengte. Lijm per zarge de twee planken op elkaar (lijmklemmen, een nacht laten drogen) en schaaf de naad vlak.`);
    b.stap(`Maak twee zijframes: 2 poten + korte zarge, ${terug} mm terug van de buitenkant van de poot (afstandsklosje), bovenkant gelijk. Lijm en schroef in elke hoek een hoekklos aan de binnenkant (2 schroeven in de zarge, 2 in de poot).`);
    b.stap('Zet de lange zarges tussen de zijframes, ook met hoekklossen. Controleer de diagonalen.');
    b.stap('Lijm en schroef de bodemlatten tegen de onderkant van de zarges; leg de bodemplanken dwars erop (de laatste geript) en de gerepte bodemstroken tussen de poten, en schroef ze van onderaf door de latten vast.');
    b.stap('Klep: schroef de planken van onderaf door de klampen (die precies binnen de zarges vallen). Boor het greepgat (2 × Ø30, ertussen uitzagen, randen afronden). Monteer de scharnieren aan de achterkant en de twee gasveren tussen korte zarge en klamp.');
  },
};
