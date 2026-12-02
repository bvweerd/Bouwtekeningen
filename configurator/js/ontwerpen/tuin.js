// Tuinconstructies: fietsenrek, houtopslag (vedförråd), pergola, vogelhuisje.
import { verdeelPlanken } from '../bouwstenen/verdeel.js';
import { druiprand } from '../bouwstenen/dak.js';
import { parseMaat } from '../catalogus.js';
import { rad, norm } from '../kern/geo.js';
import { assen, hoekklos } from '../bouwstenen/basis.js';

const MAT = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};
const matParam = { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MAT).map(([waarde, m]) => ({ waarde, label: m.label })) };
const bevParam = { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'varmforzinkad', opties: [{ waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }, { waarde: 'rvs_a2', label: 'RVS A2' }] };

// ===================================================================== fietsenrek
export const fietsenrek = { // #37
  id: 'fietsenrek', naam: 'Fietsenrek', sv: 'Cykelställ', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Vrijstaand rek: wielgleuven op de vloer en een achterregel op ± 40 cm waar het voorwiel tegenaan rust, op palen met schoren.',
  parameters: [
    { id: 'fietsen', label: 'Aantal fietsen', groep: 'Afmetingen', type: 'getal', min: 1, max: 8, stap: 1, standaard: 3 },
    { id: 'afstand', label: 'Hart-op-hart', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 600, stap: 10, standaard: 400, hint: 'met stuur naast elkaar: ± 400; afwisselend hoog/laag: 350' },
    { id: 'gleuf', label: 'Breedte wielgleuf', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 45, max: 80, stap: 5, standaard: 60, hint: 'mountainbike 70–80' },
    { id: 'hoogte', label: 'Hoogte achterregel', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 550, stap: 10, standaard: 400, hint: 'kinderfietsen ± 300' },
    matParam, bevParam,
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'geen' },
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const n = p.fietsen, a = p.afstand, g = p.gleuf, H = p.hoogte;
    const L = (n - 1) * a + 2 * (g / 2 + 45) + 2 * 160;   // buitenkant eindregels
    const rail = '45x95', wang = '45x145';
    const yF = -180, yB = 180;                             // hart onderregels
    const R = 220, h45 = 95 * Math.SQRT2;                  // schoor achter de paal
    const yP0 = yB - 47.5, yP1 = yB + 47.5;                // paal staat op de achterste onderregel-lijn
    // eindregels (dwars) met de onderregels ertussen
    for (const s of [1, -1]) {
      const x0 = s > 0 ? L / 2 - 45 : -L / 2;
      b.blok({ naam: 'Eindregel', doorsnede: rail, afschuin: { richting: [0, 0, 1], maat: 30 },  min: [x0, yF - 47.5, 0], max: [x0 + 45, yP1 + R, 95], opmerking: 'achterste hoek schuin of rond afwerken' });
      // hoekklos naast elke onderregel, tegen de binnenkant van de eindregel (geen koppen aan de kopse kant)
      for (const [y, e] of [[yF, 1], [yB, -1]]) hoekklos(assen(b), { van: [s * (L / 2 - 90), y + e * 47.5, 0], tot: [s * (L / 2 - 45), y + e * 92.5, 45], doelen: [{ dir: [s, 0, 0], dikte: 45, label: 'klos–eindregel' }, { dir: [0, -e, 0], dikte: 95, label: 'klos–onderregel' }] });
      // paal op de eindregel
      b.blok({ naam: 'Paal', doorsnede: rail, min: [x0, yP0, 95], max: [x0 + 45, yP1, H] });
      for (const dy of [-25, 25]) b.schroef({ pos: [x0 + 22.5, yB + dy, 0], dir: [0, 0, 1], door: 95, ontvang: H - 95, inslag: 70, type: 'konstruktionsskruv6', label: 'eindregel–paal (van onderaf)' });
      b.hoekijzer({ c: [x0 + 22.5, yP0, 95], nA: [0, 0, 1], nB: [0, -1, 0], toelichting: 'paal op de eindregel' });
      // schoor 45° achter de paal
      const P = (dy, z) => [x0, yP1 + dy, z];
      b.deel({ naam: 'Schoor', doorsnede: rail, poly: [P(0, 95 + R), P(0, 95 + R - h45), P(R - h45, 95), P(R, 95)], n: [1, 0, 0], as: norm([0, 1, -1]), lengte: R * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking: 'één uiteinde verticaal, één horizontaal' });
      b.schroef({ pos: [x0 + 22.5, yP1 + R - h45 / 2 - 10, 95 + 20], dir: [0, 0, -1], door: 30, ontvang: 95, inslag: 60, type: 'konstruktionsskruv6', label: 'schoor–eindregel' });
      b.schroef({ pos: [x0 + 22.5, yP1 + 20, 95 + R - h45 / 2 - 10], dir: [0, -1, 0], door: 30, ontvang: 95, inslag: 50, type: 'konstruktionsskruv6', label: 'schoor–paal' });
    }
    // onderregels (langs) tussen de eindregels, plat
    for (const y of [yF, yB]) b.blok({ naam: 'Onderregel', doorsnede: rail, min: [-L / 2 + 45, y - 47.5, 0], max: [L / 2 - 45, y + 47.5, 45], opmerking: 'plat' });
    // achterregel tegen de voorkant van de palen
    const yR0 = yP0 - 45;
    b.blok({ naam: 'Achterregel', doorsnede: rail, min: [-L / 2, yR0, H - 95], max: [L / 2, yP0, H], opmerking: 'bovenkanten afronden' });
    for (const s of [1, -1]) for (const dz of [-25, 25]) b.schroef({ pos: [s * (L / 2 - 22.5), yR0, H - 47.5 + dz], dir: [0, 1, 0], door: 45, ontvang: 95, inslag: 70, type: 'konstruktionsskruv6', label: 'achterregel–paal' });
    // wangen (wielgleuven) op de onderregels
    for (let i = 0; i < n; i++) {
      const xc = -((n - 1) * a) / 2 + i * a;
      for (const e of [1, -1]) {
        const x0 = e > 0 ? xc + g / 2 : xc - g / 2 - 45;
        b.blok({ naam: 'Wang', doorsnede: wang, min: [x0, -260, 45], max: [x0 + 45, 220, 190], opmerking: 'voorste bovenhoek ruim afronden (R 60)' });
        for (const y of [yF, yB]) b.schroef({ paar: true, pos: [x0 + 22.5, y, 0], dir: [0, 0, 1], door: 45, ontvang: 145, inslag: 60, type: 'konstruktionsskruv6', label: 'onderregel–wang (van onderaf)' });
      }
    }
    b.buiging({ naam: 'Achterregel (fiets leunt, 30 kg)', L: L - 45, t: 45, w: 95, n: 1, P: 300 });
    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
    b.maat('zij', [0, yF - 47.5, 0], [0, yP1 + R, 0], 'h', 'onder', 0);
    b.maat('zij', [0, -260, 190], [0, 220, 190], 'h', 'boven', 0);
    b.infoRegel('Buitenmaat', `${Math.round(L)} × ${Math.round(yP1 + R - (yF - 47.5))} × ${H} mm`);
    b.infoRegel('Plaatsen', `${n} fietsen, hart-op-hart ${a} mm, gleuf ${g} mm`);
    b.stap('Zaag eindregels, onderregels, palen, schoren, achterregel en wangen; rond de voorste bovenhoek van de wangen ruim af (decoupeerzaag) en schuur alle randen.');
    b.stap('Schroef de onderregels tussen de eindregels (2 constructieschroeven per eind) en controleer de diagonalen.');
    b.stap('Zet de palen op de eindregels (schroef van onderaf + hoekbeslag) en schroef de schoren erachter.');
    b.stap('Schroef de achterregel tegen de voorkant van de palen.');
    b.stap(`Teken de gleuven af (${g} mm, hart-op-hart ${a} mm) en schroef de wangen van onderaf door de onderregels.`);
  },
};


// ===================================================================== houtopslag
export const houtopslag = { // #27
  id: 'houtopslag', naam: 'Houtopslag (vedförråd)', sv: 'Vedförråd', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Overdekte opslag voor haardhout met lessenaarsdak, open voorkant, latten achter en aan de zijkanten voor ventilatie, en een vloer met spleten. Sneeuwlast instelbaar per regio.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1000, max: 3600, stap: 50, standaard: 2000 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 500, max: 1200, stap: 10, standaard: 800, hint: 'haardhout 30–50 cm: diepte 600–900' },
    { id: 'hoogte', label: 'Hoogte voorkant', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1200, max: 2200, stap: 10, standaard: 1800 },
    { id: 'helling', label: 'Dakhelling', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 5, max: 20, stap: 1, standaard: 10 },
    { id: 'sneeuw', label: 'Sneeuwlast', groep: 'Afmetingen', type: 'getal', eenheid: 'kN/m²', min: 1, max: 5.5, stap: 0.5, standaard: 2.5, hint: 'Zuid-Zweden 1,5–2,5 · Midden 2,5–3,5 · Noorden 3,5–5,5 (Boverket)' },
    { id: 'zijwanden', label: 'Zijwanden van latten', groep: 'Afmetingen', type: 'vink', standaard: true },
    matParam, bevParam,
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'geen' },
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, Hv = p.hoogte;
    const paal = '70x70', pw = 70, bovenbalk = '45x145', spoor = '45x95', vloerbalk = '45x95';
    const th = rad(p.helling), tt = Math.tan(th), ct = Math.cos(th), st = Math.sin(th);
    const y0 = -D / 2, y1 = D / 2;
    const zBV = Hv - 95 / ct - 22;                          // bovenkant voorste bovenbalk (onder spoor + dakbeschot)
    const zBA = zBV - (D - 45) * tt;                         // bovenkant achterste bovenbalk
    if (zBA - 145 < 600) { b.melding('fout', 'Te laag voor deze diepte en dakhelling.'); b.afgebroken = true; return; }
    const nVeld = Math.max(1, Math.ceil((L - 2 * pw) / 1600));
    const xs = Array.from({ length: nVeld + 1 }, (_, i) => -L / 2 + (i * (L - pw)) / nVeld); // linkerkant palen
    // palen
    for (const x0 of xs) for (const [ya, zTop, naam] of [[y0, zBV - 145, 'Paal voor'], [y1 - pw, zBA - 145, 'Paal achter']]) {
      b.blok({ naam, doorsnede: paal, min: [x0, ya, 0], max: [x0 + pw, ya + pw, zTop] });
    }
    // bovenbalken op de palen (staand), voor en achter, uitgelijnd met de buitenkant
    for (const [ya, zTop, naam] of [[y0, zBV, 'Bovenbalk voor'], [y1 - 45, zBA, 'Bovenbalk achter']]) {
      b.blok({ naam, doorsnede: bovenbalk, min: [-L / 2, ya, zTop - 145], max: [L / 2, ya + 45, zTop] });
      for (const x0 of xs) b.schroef({ pos: [x0 + pw / 2, ya + 22.5, zTop], dir: [0, 0, -1], door: 145, ontvang: 300, inslag: 50, type: 'konstruktionsskruv6', label: 'bovenbalk–paal' });
      const voorRij = ya === y0;
      for (const x0 of xs) b.hoekijzer({ c: [x0 + pw / 2, voorRij ? ya + 45 : ya, zTop - 145], nA: [0, 0, 1], nB: [0, voorRij ? 1 : -1, 0], toelichting: 'bovenbalk–paal (binnenzijde)' });
    }
    // vloer: vloerbalken tussen de palen (per veld) + latten met ventilatiespleet
    for (let v = 0; v < nVeld; v++) {
      const xa = xs[v] + pw, xb = xs[v + 1];
      for (const [ya, s] of [[y0, 1], [y1 - 45, -1]]) {
        b.blok({ naam: 'Vloerbalk', doorsnede: vloerbalk, min: [xa, ya, 0], max: [xb, ya + 45, 95] });
        for (const [x, d] of [[xa - pw, 1], [xb + pw, -1]]) b.schroef({ pos: [x, ya + 22.5, 47.5], dir: [d, 0, 0], door: pw, ontvang: 80, inslag: 60, type: 'konstruktionsskruv6', label: 'paal–vloerbalk' });
        void s;
      }
      const lat = '28x120', w = 120, gap = 15;
      for (const q of verdeelPlanken(xa, xb, w, gap)) {
        const x0 = q.a0, wq = q.a1 - q.a0;
        b.blok({ naam: 'Vloerlat', doorsnede: lat, groepen: ['trall', 'tryckimpregnerat', 'panel'], rip: q.rip, ripSneden: 1, min: [x0, y0, 95], max: [x0 + wq, y1, 123] });
        for (const yy of [y0 + 22.5, y1 - 22.5]) b.schroef({ vanAchter: true, pos: [x0 + wq / 2, yy, 123], dir: [0, 0, -1], door: 28, ontvang: 95, type: 'trallskruv', label: 'vloerlat–vloerbalk' });
      }
    }
    // sporen: schuin, rusten op binnenhoek voorbalk en buitenhoek achterbalk
    const zOnder = (y) => zBV - (y - (y0 + 45)) * tt;        // onderkant spoor
    const yv = y0 - 150, ya = y1 + 100, hv = 95 / ct;
    const nSp = Math.max(2, Math.ceil(L / 600) + 1);
    const spX = Array.from({ length: nSp }, (_, i) => -L / 2 + (i * (L - 45)) / (nSp - 1));
    for (const x0 of spX) {
      const poly = [[x0, yv, zOnder(yv)], [x0, ya, zOnder(ya)], [x0, ya, zOnder(ya) + hv], [x0, yv, zOnder(yv) + hv]];
      b.deel({ naam: 'Spoor (dakbalk)', doorsnede: spoor, poly, n: [1, 0, 0], as: norm([0, 1, -tt]), lengte: (ya - yv) / ct + 95 * tt, hoekA: p.helling, hoekB: p.helling, opmerking: 'uiteinden verticaal in het werk (parallel)' });
      for (const [yy, zz] of [[y0 + 38, zOnder(y0 + 38)], [y1 - 10, zOnder(y1 - 10)]]) b.schroef({ pos: [x0 + 22.5, yy, zz + hv], dir: [0, 0, -1], door: hv, ontvang: 145, inslag: 45, type: 'konstruktionsskruv6', label: 'spoor–bovenbalk' });
    }
    // dakbeschot (råspont/panel) langs X op de sporen, in het schuine vlak
    const dak = '22x120', { t: td, w: wd } = parseMaat(dak);
    const dir = [0, ct, -st], nrm = [0, st, ct];              // langs de helling omlaag-naar-achter, normaal omhoog
    const sLen = (ya - yv) / ct;
    const nD = Math.ceil(sLen / wd);
    const P0 = [0, yv, zOnder(yv) + hv];                      // bovenkant spoor aan de voorkant
    for (let i = 0; i < nD; i++) {
      const sa = i * wd, se = Math.min(sLen, sa + wd);
      const Q = (s2, x) => [x, P0[1] + s2 * dir[1], P0[2] + s2 * dir[2]];
      const rip = se - sa < wd - 0.01 ? se - sa : undefined;
      if (rip !== undefined && rip < 20) continue;
      b.deel({ naam: 'Dakbeschot', doorsnede: dak, groepen: ['panel', 'trall', 'tryckimpregnerat'], poly: [Q(sa, -L / 2 - 100), Q(sa, L / 2 + 100), Q(se, L / 2 + 100), Q(se, -L / 2 - 100)], n: nrm, as: [1, 0, 0], lengte: L + 200, rip, ripSneden: rip ? 1 : 0 });
      const sm = (sa + se) / 2;
      for (const x0 of spX) b.schroef({ paar: true, pos: [x0 + 22.5, P0[1] + sm * dir[1] + td * nrm[1], P0[2] + sm * dir[2] + td * nrm[2]], dir: [0, -st, -ct], door: td, ontvang: 95, type: 'konstruktionsskruv5', label: 'dakbeschot–spoor' });
    }
    const dakM2 = ((L + 200) * sLen) / 1e6;
    // dakleer (ytpapp) over het beschot en een druiprand rondom (water druipt vrij van het hout af)
    const Qh = (s2, x, h = 0) => [x, P0[1] + s2 * dir[1] + h * nrm[1], P0[2] + s2 * dir[2] + h * nrm[2]];
    b.bekleding({ naam: 'Dakleer (ytpapp)', poly: [Qh(-10, -L / 2 - 110, td), Qh(-10, L / 2 + 110, td), Qh(sLen + 10, L / 2 + 110, td), Qh(sLen + 10, -L / 2 - 110, td)], n: nrm, as: [1, 0, 0], t: 3, kleur: '#2f3033', kg: dakM2 * 4 });
    druiprand(b, Qh, { s0: 0, s1: sLen, x0: -L / 2 - 100, x1: L / 2 + 100, hTop: td + 3, flap: 45, randen: ['begin', 'eind', 'links', 'rechts'], dir });
    b.artikel('ytpapp', Math.ceil((dakM2 * 1.15) / 8), `${dakM2.toFixed(1).replace('.', ',')} m² + overlap, banen evenwijdig aan de lage rand`);
    b.artikel('takpappspik', 1, 'dakleer en druiprand vastnagelen');
    b.infoRegel('Dakbedekking', `± ${dakM2.toFixed(1).replace('.', ',')} m² dakleer (ytpapp) met druiprand rondom`);
    // achterwand en zijwanden: liggende latten 28×70 met 25 mm spleet
    const latW = '28x70', gapW = 25;
    const wand = (naam, maak) => { for (let z = 150; z + 70 < zBA - 160; z += 70 + gapW) maak(z); void naam; };
    wand('achter', (z) => {
      b.blok({ naam: 'Wandlat achter', doorsnede: latW, groepen: ['tryckimpregnerat', 'trall', 'panel'], min: [-L / 2, y1, z], max: [L / 2, y1 + 28, z + 70] });
      for (const x0 of xs) b.schroef({ paar: true, pos: [x0 + pw / 2, y1 + 28, z + 35], dir: [0, -1, 0], door: 28, ontvang: pw, type: 'trallskruv', label: 'wandlat–paal' });
    });
    if (p.zijwanden) for (const s of [1, -1]) wand('zij', (z) => {
      const x0 = s > 0 ? L / 2 : -L / 2 - 28;
      b.blok({ naam: 'Wandlat zij', doorsnede: latW, groepen: ['tryckimpregnerat', 'trall', 'panel'], min: [x0, y0, z], max: [x0 + 28, y1, z + 70] });
      for (const yy of [y0 + pw / 2, y1 - pw / 2]) b.schroef({ paar: true, pos: [s > 0 ? x0 + 28 : x0, yy, z + 35], dir: [-s, 0, 0], door: 28, ontvang: pw, type: 'trallskruv', label: 'wandlat–paal' });
    });
    // sterkte met sneeuwlast
    const q = p.sneeuw * 1000 / 1e6;                         // N/mm²
    const sSp = (L - 45) / (nSp - 1);
    const spanSp = D - 45;
    b.buiging({ naam: `Spoor (sneeuw ${p.sneeuw} kN/m²)`, L: spanSp, t: 95, w: 45, n: 1, P: 0.625 * q * sSp * spanSp * 1.5 / 1.5 });
    b.buiging({ naam: `Dakbeschot (sneeuw, tussen sporen)`, L: sSp, t: td, w: wd, n: 1, P: 0.625 * q * wd * sSp });
    const veld = (L - pw) / nVeld;
    b.buiging({ naam: 'Bovenbalk voor (halve dak + sneeuw)', L: veld, t: 145, w: 45, n: 1, P: 0.625 * q * (D / 2 + 150) * veld });
    b.melding('info', 'Zet de palen op betonpoeren of grondschroeven (niet direct in de grond) en schoor de voorkant tijdelijk tot het dak erop zit.');

    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.maat('zij', [0, yv, 0], [0, ya, 0], 'h', 'onder', 0);
    b.maat('zij', [0, yv, 0], [0, yv, zOnder(yv) + hv + td], 'v', 'links', 0);
    b.tekst('zij', [0, 0, zBV + 150], `${p.helling}°`);
    b.infoRegel('Buitenmaat (L × D × H)', `${L + 200} × ${Math.round(ya - yv)} × ${Math.round(zOnder(yv) + hv + td)} mm`);
    b.infoRegel('Inhoud', `± ${(((L - 2 * pw) * (D - 90) * (zBA - 300)) / 1e9).toFixed(1).replace('.', ',')} m³ gestapeld hout`);
    b.stap('Zet de palen waterpas op poeren of grondschroeven; voorpalen hoger dan achterpalen (zie tekening).');
    b.stap('Schroef de bovenbalken op de palen en zet ze extra vast met hoekbeslag.');
    b.stap('Schroef de vloerbalken tussen de palen en leg de vloerlatten met 15 mm spleet.');
    b.stap('Zaag de sporen met verticale uiteinden onder de dakhelling en schroef ze op de bovenbalken (om de ± 600 mm).');
    b.stap('Schroef het dakbeschot op de sporen. Spijker eerst de druiprand langs de randen, leg dan het dakleer (vanaf de lage kant, 10 cm overlap) erover en nagel het vast.');
    b.stap('Schroef de wandlatten met 25 mm spleet aan de achter- (en zij)kant – ventilatie houdt het hout droog.');
  },
};

// ===================================================================== pergola
export const pergola = { // #35
  id: 'pergola', naam: 'Pergola', sv: 'Pergola', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Vrijstaande pergola: palen 95×95, twee bovenbalken 45×195, liggers 45×145 erop, korbelen (schoren) van 45° tegen scheefstand.',
  parameters: [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2000, max: 5000, stap: 50, standaard: 3000 },
    { id: 'diepte', label: 'Diepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 1800, max: 3600, stap: 50, standaard: 2800 },
    { id: 'hoogte', label: 'Vrije hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 2100, max: 2700, stap: 10, standaard: 2300 },
    { id: 'liggerAfstand', label: 'Afstand liggers', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 800, stap: 10, standaard: 500 },
    matParam, bevParam,
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'geen' },
  ],
  groepen: (p) => MAT[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, Hv = p.hoogte;
    const paal = '95x95', pw = 95, balk = '45x195', ligger = '45x145', schoor = '45x95';
    const zP = Hv;                                           // bovenkant palen = onderkant balk
    const nVeld = Math.max(1, Math.ceil((L - 2 * pw) / 3200));
    const xs = Array.from({ length: nVeld + 1 }, (_, i) => -L / 2 + 300 + (i * (L - 600 - pw)) / nVeld);
    const ys = [-D / 2 + 300, D / 2 - 300 - pw];
    for (const x0 of xs) for (const y0 of ys) b.blok({ naam: 'Paal', doorsnede: paal, min: [x0, y0, 0], max: [x0 + pw, y0 + pw, zP] });
    for (const y0 of ys) {
      const yb = y0 + (pw - 45) / 2;
      b.blok({ naam: 'Bovenbalk', doorsnede: balk, afschuin: { richting: [0, 0, -1], maat: 60 },  min: [-L / 2, yb, zP], max: [L / 2, yb + 45, zP + 195], opmerking: 'uiteinden schuin of rond afwerken' });
      for (const x0 of xs) b.schroef({ pos: [x0 + pw / 2, yb + 22.5, zP + 195], dir: [0, 0, -1], door: 195, ontvang: 300, inslag: 5, type: 'konstruktionsskruv6', label: 'balk–paal' });
      for (const x0 of xs) for (const [yy, e] of [[yb, -1], [yb + 45, 1]]) b.hoekijzer({ c: [x0 + pw / 2, yy, zP], nA: [0, 0, 1], nB: [0, e, 0], toelichting: 'balk–paal (2 per paal)' });
      // korbelen in het XZ-vlak naar beide kanten van elke paal (waar de balk doorloopt)
      for (const x0 of xs) for (const kant of [-1, 1]) {
        const xFace = kant > 0 ? x0 + pw : x0;
        if ((kant < 0 && xFace - 600 < -L / 2) || (kant > 0 && xFace + 600 > L / 2)) continue;
        const reach = 500, bs = 95, h45 = bs * Math.SQRT2;
        const zt = zP;                                        // onderkant balk
        const P = (dx, z) => [xFace + kant * dx, yb, z];
        const poly = [P(0, zt - reach), P(0, zt - reach + h45), P(reach - h45, zt), P(reach, zt)];
        b.deel({ naam: 'Korbeel (schoor)', doorsnede: schoor, poly, n: [0, 1, 0], as: norm([kant, 0, 1]), lengte: reach * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking: 'één uiteinde verticaal, één horizontaal' });
        b.schroef({ pos: [kant > 0 ? x0 : x0 + pw, yb + 22.5, zt - reach + h45 / 2], dir: [kant, 0, 0], door: pw, ontvang: 80, inslag: 45, type: 'konstruktionsskruv6', label: 'paal–korbeel' });
        b.beslag({ id: 'vinkel70', pos: [xFace + kant * (reach - h45 / 2), yb + 45, zt - 10], n: [0, 1, 0], as: [kant, 0, 0], maat: [70, 40, 3], label: 'hoekijzer 70 (plat)', toelichting: 'korbeel bovenaan aan de balk' });
      }
    }
    // dwarsregel per palenrij (portaal) + korbelen in het dwarsvlak: stijfheid in de diepte
    const yi0 = ys[0] + pw, yi1 = ys[1];
    for (const x0 of xs) {
      const xr = x0 + (pw - 45) / 2, zd = zP - 145;
      b.blok({ naam: 'Dwarsregel', doorsnede: ligger, min: [xr, yi0, zd], max: [xr + 45, yi1, zP] });
      for (const [yy, d] of [[ys[0], 1], [ys[1] + pw, -1]]) for (const dz of [-35, 35]) b.schroef({ pos: [x0 + pw / 2, yy, zd + 72.5 + dz], dir: [0, d, 0], door: pw, ontvang: 80, inslag: 45, type: 'konstruktionsskruv6', label: 'paal–dwarsregel' });
      for (const kant of [1, -1]) {
        const yFace = kant > 0 ? yi0 : yi1;
        const reach = 450, bs = 95, h45 = bs * Math.SQRT2;
        const Q = (dy, z) => [xr, yFace + kant * dy, z];
        const poly = [Q(0, zd - reach), Q(0, zd - reach + h45), Q(reach - h45, zd), Q(reach, zd)];
        b.deel({ naam: 'Korbeel dwars', doorsnede: schoor, poly, n: [1, 0, 0], as: norm([0, kant, 1]), lengte: reach * Math.SQRT2, hoekA: 45, hoekB: 45, opmerking: 'één uiteinde verticaal, één horizontaal' });
        b.schroef({ pos: [xr + 22.5, kant > 0 ? ys[0] : ys[1] + pw, zd - reach + h45 / 2], dir: [0, kant, 0], door: pw, ontvang: 80, inslag: 45, type: 'konstruktionsskruv6', label: 'paal–korbeel' });
        b.beslag({ id: 'vinkel70', pos: [xr + 45, yFace + kant * (reach - h45 / 2), zd - 10], n: [1, 0, 0], as: [0, kant, 0], maat: [70, 40, 3], label: 'hoekijzer 70 (plat)', toelichting: 'korbeel bovenaan aan de dwarsregel' });
      }
    }
    // liggers dwars op de balken
    const nL = Math.max(2, Math.floor((L - 45) / p.liggerAfstand) + 1);
    for (let i = 0; i < nL; i++) {
      const x0 = -L / 2 + (i * (L - 45)) / (nL - 1);
      b.blok({ naam: 'Ligger', doorsnede: ligger, afschuin: { richting: [0, 0, -1], maat: 45 },  min: [x0, -D / 2, zP + 195], max: [x0 + 45, D / 2, zP + 195 + 145], opmerking: 'uiteinden schuin of rond afwerken' });
      for (const y0 of ys) b.schroef({ pos: [x0 + 22.5, y0 + pw / 2, zP + 340], dir: [0, 0, -1], door: 145, ontvang: 195, inslag: 50, type: 'konstruktionsskruv6', label: 'ligger–balk' });
    }
    const veld = (L - 600 - pw) / nVeld;
    b.buiging({ naam: 'Bovenbalk (liggers + 1 persoon onderhoud)', L: veld, t: 195, w: 45, n: 1, P: 1000 });
    b.buiging({ naam: 'Ligger (overspanning + uitkraging)', L: D - 600 - pw, t: 145, w: 45, n: 1, P: 1000 });
    b.melding('info', 'Palen op betonpoeren of grondschroeven met paalvoet (stolpsko). Een pergola vangt veel wind als er klimplanten of doek op komen – korbelen niet weglaten.');
    b.maat('voor', [-L / 2, 0, 0], [L / 2, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, zP + 340], 'v', 'links', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, zP], 'v', 'links', 1);
    b.maat('zij', [0, -D / 2, 0], [0, D / 2, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat (L × D × H)', `${L} × ${D} × ${zP + 340} mm`);
    b.stap('Zet de palen waterpas en in lijn op poeren of grondschroeven.');
    b.stap('Leg de bovenbalken op de palen, schroef vast en zet extra vast met hoekbeslag.');
    b.stap('Schroef de dwarsregels tussen de palen en monteer de korbelen (45°) tussen paal en balk/dwarsregel – in beide richtingen.');
    b.stap('Leg de liggers op gelijke afstand en schroef ze van bovenaf op de balken.');
  },
};

// ===================================================================== vogelhuisje
export const vogelhuisje = { // #33
  id: 'vogelhuisje', naam: 'Vogelhuisje / nestkast', sv: 'Fågelholk', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Nestkast met schuin dak voor mezen, van onbehandelde planken. Gat volgens vogelsoort.',
  parameters: [
    { id: 'soort', label: 'Vogel', groep: 'Afmetingen', type: 'keuze', standaard: 'talgoxe', opties: [{ waarde: 'blames', label: 'Pimpelmees (gat ø28)' }, { waarde: 'talgoxe', label: 'Koolmees (gat ø32)' }, { waarde: 'sparv', label: 'Huismus / spreeuw (gat ø45)' }] },
    { id: 'dakhelling', label: 'Dakhelling', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 8, max: 25, stap: 1, standaard: 15 },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'geen' },
  ],
  groepen: () => ['panel', 'konstruktionsvirke'],
  bevMat: () => 'rvs_a2',
  bouw(p, b) {
    const t = 22, w = 145, plank = '22x145';
    const gat = p.soort === 'blames' ? 28 : p.soort === 'talgoxe' ? 32 : 45;
    const D = p.soort === 'sparv' ? 140 : 120;               // binnendiepte
    const Bi = w - 2 * t;                                     // binnenbreedte 101
    const hf = p.soort === 'sparv' ? 300 : 250;               // hoogte voorkant (bovenkant)
    const a = rad(p.dakhelling), tan = Math.tan(a), ct = Math.cos(a), st = Math.sin(a);
    const yF = -D / 2 - t, yB = D / 2 + t;
    // onderkant dak: rust op de voorbovenkant van de voorkant en loopt op naar achter
    const r = (y) => hf + (y - yF) * tan;
    // voorkant en achterkant over de volle breedte; bovenkant schuin zodat het dak sluit
    b.deel({ naam: 'Voorkant', doorsnede: plank, poly: [[-w / 2, yF, 0], [w / 2, yF, 0], [w / 2, yF, hf], [-w / 2, yF, hf]], n: [0, 1, 0], as: [0, 0, 1], lengte: hf, opmerking: `invlieggat ø${gat} op ${hf - 70} mm (hart); binnenkant onder het gat opkrassen` });
    b.deel({ naam: 'Achterkant', doorsnede: plank, poly: [[-w / 2, D / 2, 0], [w / 2, D / 2, 0], [w / 2, D / 2, r(D / 2)], [-w / 2, D / 2, r(D / 2)]], n: [0, 1, 0], as: [0, 0, 1], lengte: r(D / 2), opmerking: 'bovenkant schuin onder de dakhelling' });
    for (const s of [1, -1]) {
      const x0 = s > 0 ? Bi / 2 : -Bi / 2 - t;
      const poly = [[x0, -D / 2, 0], [x0, D / 2, 0], [x0, D / 2, r(D / 2)], [x0, -D / 2, r(-D / 2)]];
      b.deel({ naam: s > 0 ? 'Zijkant' : 'Zijkant (opent, schoonmaken)', doorsnede: plank, poly, n: [1, 0, 0], as: [0, 0, 1], lengte: r(D / 2), hoekA: p.dakhelling, hoekB: 0, opmerking: s > 0 ? 'bovenkant schuin onder de dakhelling' : 'draait om 2 spijkers bovenaan, onderaan een haakje', rip: D, ripSneden: 1 });
      for (const [y, d] of [[yF, 1], [yB, -1]]) for (const z of [40, r(-D / 2) - 40]) {
        if (s < 0 && z === 40) continue;                      // scharnierende zijkant: alleen bovenaan
        b.schroef({ pos: [s * (Bi / 2 + t / 2), y, z], dir: [0, d, 0], door: t, ontvang: D, inslag: 20, type: 'traskruv', label: s > 0 ? 'voor/achter–zijkant' : 'scharnierspijker (zijkant opent)' });
      }
    }
    b.blok({ naam: 'Bodem', doorsnede: plank, min: [-Bi / 2, -D / 2, 5], max: [Bi / 2, D / 2, 5 + t], opmerking: '5 mm hoger (druiprand), 4 afwateringsgaatjes ø6', rip: Bi, ripSneden: 1 });
    b.schroef({ paar: true, pos: [Bi / 2 + t, 0, 5 + t / 2], dir: [-1, 0, 0], door: t, ontvang: Bi, inslag: 20, type: 'traskruv', label: 'zijkant–bodem' });
    for (const y of [yF, yB]) b.schroef({ paar: true, pos: [0, y, 5 + t / 2], dir: [0, y < 0 ? 1 : -1, 0], door: t, ontvang: D, inslag: 20, type: 'traskruv', label: 'voor/achter–bodem' });
    // dak: twee planken 22×95 naast elkaar (30 mm overstek opzij), 60 mm overstek voor, met een strook dakleer
    const ya = yF - 60, ye = D / 2 + t;
    const d = [0, ct, st], nrm = [0, -st, ct];
    const P0 = [0, ya, r(ya)], Ls = (ye - ya) / ct, xd = w / 2 + 30;
    const Q = (s2, x, h = 0) => [x, P0[1] + s2 * d[1] + h * nrm[1], P0[2] + s2 * d[2] + h * nrm[2]];
    for (const [x0, x1] of [[-xd, 0], [0, xd]]) b.deel({ naam: 'Dakplank', doorsnede: '22x95', poly: [Q(0, x0), Q(0, x1), Q(Ls, x1), Q(Ls, x0)], n: nrm, as: [0, ct, st], lengte: Ls, hoekA: p.dakhelling, hoekB: p.dakhelling, rip: xd < 94.99 ? xd : undefined, ripSneden: 1, opmerking: 'naad wordt afgedekt met dakleer' });
    b.bekleding({ naam: 'Dakleer', poly: [Q(-5, -xd - 5, t), Q(-5, xd + 5, t), Q(Ls, xd + 5, t), Q(Ls, -xd - 5, t)], n: nrm, as: [1, 0, 0], t: 2, kleur: '#2f3033' });
    // dakleer rondom 15 mm omgevouwen over de kopse kanten (werkt als druiprand)
    druiprand(b, Q, { s0: -5, s1: Ls, x0: -xd - 5, x1: xd + 5, hTop: t + 2, flap: 17, randen: ['begin', 'eind', 'links', 'rechts'], dir: d, artikel: false, label: 'Dakleer (omgevouwen rand)' });
    for (const x of [-w / 2 + t / 2, -w / 4, w / 4, w / 2 - t / 2]) for (const y of [yF + t / 2, D / 2 + t / 2]) b.schroef({ pos: Q((y - ya) / ct, x, t), dir: [0, st, -ct], door: t, ontvang: 40, inslag: 20, type: 'traskruv', label: 'dak–voor/achterkant' });
    // invlieggat (zichtbaar in 3D) en ophanglat achter
    const zg = hf - 70, R = gat / 2;
    b.bekleding({ naam: 'Invlieggat', poly: Array.from({ length: 16 }, (_, i) => [R * Math.cos((i * Math.PI) / 8), yF, zg + R * Math.sin((i * Math.PI) / 8)]), n: [0, -1, 0], as: [1, 0, 0], t: 1, kleur: '#1d1a17' });
    const zl0 = -100, zl1 = r(ye) + 100;
    b.blok({ naam: 'Ophanglat', doorsnede: '22x95', min: [-47.5, ye, zl0], max: [47.5, ye + t, zl1], opmerking: 'boven en onder een gat voor een RVS-schroef of boomband' });
    for (const z of [40, r(D / 2) - 40]) b.schroef({ pos: [0, ye + t, z], dir: [0, -1, 0], door: t, ontvang: t, inslag: 18, type: 'traskruv', label: 'ophanglat–achterkant' });
    b.melding('info', 'Hang de nestkast op 2–4 m hoogte, met de opening naar het oosten/zuidoosten, uit de volle zon en wat voorover hellend. Geen zitstokje (helpt rovers). Maak hem elk najaar schoon via de draaiende zijkant. Niet impregneren of verven aan de binnenkant.');
    b.maat('zij', [0, ya, 0], [0, ye + t, 0], 'h', 'onder', 0);
    b.maat('voor', [-xd, 0, 0], [xd, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-w / 2, 0, 0], [-w / 2, 0, hf], 'v', 'links', 0);
    b.maat('voor', [w / 2, 0, 0], [w / 2, 0, zg], 'v', 'rechts', 0);
    b.infoRegel('Buitenmaat (B × D × H)', `${2 * xd} × ${Math.round(ye + t - ya)} × ${Math.round(r(ye) + t * ct)} mm`);
    b.infoRegel('Binnenmaat', `${Bi} × ${D} mm (bodem), gat ø${gat} op ${zg} mm`);
    b.stap('Zaag voor- en achterkant, zijkanten (bovenkant schuin), bodem en dakplanken uit onbehandelde planken.');
    b.stap(`Boor het invlieggat ø${gat} met een gatenzaag; kras de binnenkant onder het gat op zodat de jongen eruit kunnen klimmen.`);
    b.stap('Schroef voor- en achterkant op de vaste zijkant en de bodem (5 mm hoger, afwateringsgaatjes). Zet de andere zijkant met 2 spijkers bovenaan vast zodat hij kan draaien; onderaan een haakje.');
    b.stap('Schroef de dakplanken erop en leg er een strook dakleer over (naad afdekken, omvouwen en vastnieten). Schroef de ophanglat op de achterkant.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [fietsenrek, houtopslag, pergola, vogelhuisje];
