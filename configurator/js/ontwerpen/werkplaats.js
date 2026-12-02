// Werkplaats: zaagbok (schragen-paar).
import { parseMaat } from '../kern/catalogus.js';
import { rad, norm } from '../kern/geo.js';
import { afwerkingParameter } from '../bouwstenen/parameters.js';

export const zaagbok = { // #29 / #83
  id: 'zaagbok', naam: 'Zaagbok / schraag', sv: 'Sågbock', categorie: 'Werkplaats', buiten: false,
  beschrijving: 'Stevige zaagbok: twee A-frames met kopregel en dwarsregel, balk erop. Maak er twee voor een werkblad of om planken te zagen.',
  parameters: [
    { id: 'hoogte', label: 'Hoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 500, max: 900, stap: 10, standaard: 700 },
    { id: 'lengte', label: 'Lengte balk', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 700, max: 1500, stap: 50, standaard: 1000 },
    { id: 'spreiding', label: 'Spreiding poten', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 10, max: 25, stap: 1, standaard: 15 },
    { id: 'aantal', label: 'Aantal zaagbokken', groep: 'Afmetingen', type: 'getal', min: 1, max: 2, stap: 1, standaard: 1, hint: 'zaaglijst en inkoop gelden voor 1 stuk; ×2 bij inkoop' },
    afwerkingParameter('geen'),
  ],
  groepen: () => ['konstruktionsvirke'],
  bevMat: () => 'forzinkad',
  bouw(p, b) {
    const balk = '45x95', poot = '45x70', regel = '45x95';
    const { w: wp } = parseMaat(poot);
    const H = p.hoogte, L = p.lengte, a = rad(p.spreiding), ta = Math.tan(a), ca = Math.cos(a);
    const Hk = H - 95;                                      // bovenkant poten / kopregel
    const d = wp / (2 * ca), yT = d, yF = yT + Hk * ta;
    const yc = (z) => yF + (yT - yF) * (z / Hk);
    const xf = L / 2 - 120;
    for (const s of [1, -1]) {
      b.begin('A-frame', '2 poten met kopregel en dwarsregel');
      const x0 = s > 0 ? xf - 45 : -xf;                      // poten (buitenlaag)
      const xr = s > 0 ? xf - 90 : -xf + 45;                 // regels binnen
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), Hk], [x0, sy * (yT + d), Hk]];
        b.deel({ naam: 'Poot', doorsnede: poot, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), Hk]), lengte: Hk / ca + wp * ta, hoekA: p.spreiding, hoekB: p.spreiding, opmerking: 'uiteinden parallel' });
      }
      for (const [naam, z0] of [['Kopregel', Hk - 95], ['Dwarsregel', 0.3 * Hk]]) {
        const ext = yc(z0) + d;
        b.blok({ naam, doorsnede: regel, min: [xr, -ext, z0], max: [xr + 45, ext, z0 + 95] });
        for (const sy of [1, -1]) for (const dz of [-22, 22]) b.schroef({ pos: [s * xf, sy * yc(z0 + 47.5 + dz), z0 + 47.5 + dz], dir: [-s, 0, 0], door: 45, ontvang: 45, inslag: 40, type: 'konstruktionsskruv5', label: 'poot–regel' });
      }
      b.eind();
    }
    b.blok({ naam: 'Balk', doorsnede: balk, afschuin: { richting: [0, 0, -1], maat: 25 },  min: [-L / 2, -22.5, Hk], max: [L / 2, 22.5, H] });
    for (const s of [1, -1]) for (const dy of [0]) b.schroef({ pos: [s * (xf - 67.5), dy, H], dir: [0, 0, -1], door: 95, ontvang: 95, inslag: 45, type: 'konstruktionsskruv6', label: 'balk–kopregel' });
    b.buiging({ naam: 'Balk (100 kg midden)', L: 2 * (xf - 67.5), t: 95, w: 45, n: 1, P: 1000 });
    b.maat('voor', [-L / 2, 0, H], [L / 2, 0, H], 'h', 'boven', 0);
    b.maat('voor', [-L / 2, 0, 0], [-L / 2, 0, H], 'v', 'links', 0);
    b.maat('zij', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'onder', 0);
    b.tekst('zij', [0, -(yF + d) - 30, 100], `${p.spreiding}°`);
    b.infoRegel('Buitenmaat', `${L} × ${Math.round(2 * (yF + d))} × ${H} mm`);
    if (p.aantal > 1) b.infoRegel('Let op', 'koop alles ×2 voor 2 zaagbokken');
    b.stap('Zaag de poten met beide uiteinden parallel onder de spreidingshoek (zaag één, gebruik die als mal).');
    b.stap('Maak per kant een A-frame: 2 poten + kopregel + dwarsregel (lijm + 2 schroeven per kruising).');
    b.stap('Zet de balk op de kopregels en schroef hem van bovenaf vast (constructieschroef 6×140, verzonken zodat de zaag hem niet raakt).');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [zaagbok];
