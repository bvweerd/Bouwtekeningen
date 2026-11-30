// Wijnrek: ladderconstructie zonder inkepingen. Per rij een hoge voorlat (hals)
// en lage achterlat (buik), verticale scheidingslatten tussen de kolommen zodat
// flessen niet wegrollen, zijlatten voor stijfheid in de diepte.
import { parseMaat } from '../catalogus.js';

const FLES = { d: 82, lengte: 300, kg: 1.5 };

export default {
  id: 'wijnrek',
  naam: 'Wijnrek',
  sv: 'Vinställ',
  buiten: false,
  beschrijving: 'Staand wijnrek voor liggende flessen (kurk blijft nat). Zonder inkepingen: per rij twee latten op verschillende hoogte en scheidingslatjes tussen de kolommen.',
  parameters: [
    { id: 'kolommen', label: 'Flessen per rij', groep: 'Afmetingen', type: 'getal', min: 2, max: 12, stap: 1, standaard: 6 },
    { id: 'rijen', label: 'Aantal rijen', groep: 'Afmetingen', type: 'getal', min: 2, max: 12, stap: 1, standaard: 5 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 200, max: 320, stap: 10, standaard: 250, hint: 'fles ± 300 mm: de hals steekt iets voor' },
    { id: 'staander', label: 'Staanders', groep: 'Materiaal', type: 'keuze', standaard: '45x45', opties: [{ waarde: '45x45', label: '45 × 45 mm (vuren)' }, { waarde: '34x70', label: '34 × 70 mm (vuren)' }] },
    { id: 'lat', label: 'Latten', groep: 'Materiaal', type: 'keuze', standaard: '21x43', opties: [{ waarde: '21x43', label: '21 × 43 mm geschaafd grenen' }, { waarde: '21x69', label: '21 × 69 mm geschaafd grenen' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'mobelolja' },
  ],
  groepen: () => ['planhyvlat', 'konstruktionsvirke'],
  bevMat: () => 'forzinkad',

  bouw(p, b) {
    const { t: pw, w: pt } = parseMaat(p.staander);   // smalle kant naar voren: pt langs X (breed), pw langs Y
    const { t: lt, w: lw } = parseMaat(p.lat);          // lat: lt dik (Y), lw hoog (Z)
    const sch = { t: 15, w: 27, maat: '15x27' };        // scheidingslat
    const k = p.kolommen, R = p.rijen, D = p.diepte;
    const vak = FLES.d + 3;
    const Wi = k * vak + (k - 1) * sch.w;               // tussen de staanders
    const X = Wi / 2 + pt;
    const pitchZ = lw + FLES.d + 12;
    const hoogteVerschil = 15;                          // voorlat hoger: hals iets omhoog, kurk blijft nat
    const z0 = 60;
    if (D - 2 * pw - 2 * lt - 2 * sch.t < 20) { b.melding('fout', `Diepte ${D} mm te klein voor deze staanders en latten.`); b.afgebroken = true; return; }
    const topRail = z0 + (R - 1) * pitchZ + hoogteVerschil + lw;
    const Hp = topRail + 25;

    // ---- staanders ----
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const x0 = sx > 0 ? X - pt : -X, y0 = sy > 0 ? D / 2 - pw : -D / 2;
      b.blok({ naam: 'Staander', doorsnede: p.staander, min: [x0, y0, 0], max: [x0 + pt, y0 + pw, Hp] });
    }
    // ---- dragende latten per rij ----
    const yVoorBinnen = -D / 2 + pw, yAchterBinnen = D / 2 - pw;
    for (let r = 0; r < R; r++) {
      const zA = z0 + r * pitchZ, zV = zA + hoogteVerschil;
      b.blok({ naam: 'Voorlat', doorsnede: p.lat, min: [-X, yVoorBinnen, zV], max: [X, yVoorBinnen + lt, zV + lw] });
      b.blok({ naam: 'Achterlat', doorsnede: p.lat, min: [-X, yAchterBinnen - lt, zA], max: [X, yAchterBinnen, zA + lw] });
      for (const sx of [1, -1]) {
        b.schroef({ pos: [sx * (X - pt / 2), yVoorBinnen + lt, zV + lw / 2], dir: [0, -1, 0], door: lt, ontvang: pw, type: 'traskruv', label: 'lat–staander' });
        b.schroef({ pos: [sx * (X - pt / 2), yAchterBinnen - lt, zA + lw / 2], dir: [0, 1, 0], door: lt, ontvang: pw, type: 'traskruv', label: 'lat–staander' });
      }
      b.lijm += 4;
    }
    // ---- scheidingslatten (voorkomen wegrollen) ----
    const zS0 = z0, zS1 = topRail;
    for (let i = 1; i < k; i++) {
      const x0 = -Wi / 2 + i * vak + (i - 1) * sch.w;
      b.blok({ naam: 'Scheidingslat', doorsnede: sch.maat, min: [x0, yVoorBinnen + lt, zS0], max: [x0 + sch.w, yVoorBinnen + lt + sch.t, zS1] });
      b.blok({ naam: 'Scheidingslat', doorsnede: sch.maat, min: [x0, yAchterBinnen - lt - sch.t, zS0], max: [x0 + sch.w, yAchterBinnen - lt, zS1] });
      for (let r = 0; r < R; r++) {
        const zA = z0 + r * pitchZ, zV = zA + hoogteVerschil;
        b.schroef({ pos: [x0 + sch.w / 2, yVoorBinnen + lt + sch.t, zV + lw / 2], dir: [0, -1, 0], door: sch.t, ontvang: lt, type: 'traskruv', label: 'scheidingslat–lat' });
        b.schroef({ pos: [x0 + sch.w / 2, yAchterBinnen - lt - sch.t, zA + lw / 2], dir: [0, 1, 0], door: sch.t, ontvang: lt, type: 'traskruv', label: 'scheidingslat–lat' });
      }
    }
    // ---- zijlatten (stijfheid in de diepte) ----
    const zZij = [20, Hp - lw - 5];
    if (Hp > 900) zZij.splice(1, 0, Hp / 2 - lw / 2);
    for (const sx of [1, -1]) for (const z of zZij) {
      const x0 = sx > 0 ? X : -X - lt;
      b.blok({ naam: 'Zijlat', doorsnede: p.lat, min: [x0, -D / 2, z], max: [x0 + lt, D / 2, z + lw] });
      for (const sy of [1, -1]) b.schroef({ pos: [sx * (X + lt), sy * (D / 2 - pw / 2), z + lw / 2], dir: [-sx, 0, 0], door: lt, ontvang: pt, type: 'traskruv', label: 'zijlat–staander' });
      b.lijm += 2;
    }

    // ---- sterkte en stabiliteit ----
    b.buiging({ naam: 'Lat met volle rij flessen', L: Wi + pt, t: lw, w: lt, n: 1, P: k * FLES.kg * 10 * 0.6 * 2 });
    const breedte = 2 * X + 2 * lt;
    if (Hp > 3 * D) {
      b.melding('let op', `Hoog en ondiep (${Hp} mm hoog, ${D} mm diep): zet het rek met 2 hoekijzers vast aan de muur.`);
      b.artikel('vinkel70', 2, 'rek aan de muur zetten');
    }

    b.maat('voor', [-X - lt, 0, Hp], [X + lt, 0, Hp], 'h', 'boven', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, Hp], 'v', 'links', 0);
    b.maat('voor', [-X, 0, z0], [-X, 0, z0 + pitchZ], 'v', 'links', 1);
    b.maat('zij', [0, -D / 2, Hp], [0, D / 2, Hp], 'h', 'boven', 0);
    b.maat('zij', [0, D / 2, z0], [0, D / 2, z0 + hoogteVerschil + lw], 'v', 'rechts', 0);

    b.infoRegel('Buitenmaat (B × D × H)', `${Math.round(breedte)} × ${D} × ${Math.round(Hp)} mm`);
    b.infoRegel('Flessen', `${k * R} (${R} rijen × ${k})`);
    b.infoRegel('Gewicht vol', `± ${Math.round(k * R * FLES.kg)} kg wijn`);

    b.stap('Zaag staanders, latten en scheidingslatjes op lengte (zaaglijst). Schuur alles vóór montage – later kom je er moeilijk bij.');
    b.stap('Leg de twee voorste staanders plat neer en schroef de voorlatten erop (lijm + 1 schroef per kruising, voorboren Ø2,5). Gebruik een afstandsklosje van ' + Math.round(pitchZ - lw) + ' mm tussen de latten.');
    b.stap(`Doe hetzelfde met de achterste staanders en achterlatten – deze zitten ${hoogteVerschil} mm lager dan de voorlatten.`);
    b.stap('Verbind voor- en achterframe met de zijlatten aan de buitenkant. Controleer haaksheid.');
    b.stap('Schroef de scheidingslatjes aan de binnenkant tegen de latten, op de afstand uit de tekening (vak ' + vak + ' mm). Een fles als mal helpt.');
  },
};
