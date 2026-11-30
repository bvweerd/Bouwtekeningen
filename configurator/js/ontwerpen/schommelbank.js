// Schommelbank: vrijstaand A-frame met bovenbalk, en een hangende bank met
// rugleuning aan kettingen (oogbouten + karabijnhaken).
import { parseMaat } from '../catalogus.js';
import { rad, norm } from '../model.js';

const MATERIAAL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren (verven) – frame niet in de grond', groepen: ['konstruktionsvirke', 'panel'] },
};

export default {
  id: 'schommelbank',
  naam: 'Schommelbank',
  sv: 'Hammock / gungställning med bänk',
  buiten: true,
  marktprijs: { omschrijving: 'Hammock Pelle utan tak (Baltic Garden)', prijs: 4829, bron: 'Byggmax 2026-11-30' },
  beschrijving: 'Vrijstaand A-frame van palen 95×95 met een dubbele bovenbalk, en een bank met rugleuning die aan kettingen hangt. Voor 2–3 personen.',
  parameters: [
    { id: 'banklengte', label: 'Lengte bank', groep: 'Bank', type: 'getal', eenheid: 'mm', min: 1000, max: 1800, stap: 50, standaard: 1400 },
    { id: 'zitdiepte', label: 'Zitdiepte', groep: 'Bank', type: 'getal', eenheid: 'mm', min: 400, max: 600, stap: 10, standaard: 480 },
    { id: 'zithoogte', label: 'Zithoogte (hangend)', groep: 'Bank', type: 'getal', eenheid: 'mm', min: 380, max: 520, stap: 10, standaard: 450 },
    { id: 'rughoek', label: 'Rughoek', groep: 'Bank', type: 'getal', eenheid: '°', min: 100, max: 115, stap: 1, standaard: 106 },
    { id: 'rughoogte', label: 'Hoogte rugleuning', groep: 'Bank', type: 'getal', eenheid: 'mm', min: 300, max: 600, stap: 10, standaard: 450 },
    { id: 'metFrame', label: 'Met A-frame', groep: 'Frame', type: 'vink', standaard: true, hint: 'uit: ophangen aan veranda/pergola' },
    { id: 'balkhoogte', label: 'Hoogte bovenbalk', groep: 'Frame', type: 'getal', eenheid: 'mm', min: 1900, max: 2500, stap: 50, standaard: 2150 },
    { id: 'pootHoek', label: 'Spreiding poten', groep: 'Frame', type: 'getal', eenheid: '°', min: 15, max: 28, stap: 1, standaard: 20, hint: 'groter = stabieler, maar meer ruimte nodig', zichtbaar: (p) => p.metFrame },
    { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MATERIAAL).map(([waarde, m]) => ({ waarde, label: m.label })) },
    { id: 'plank', label: 'Zit- en rugplanken', groep: 'Materiaal', type: 'keuze', standaard: '28x120', opties: ['28x120', '28x145', '34x145', '45x95'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'varmforzinkad', opties: [{ waarde: 'varmforzinkad', label: 'Thermisch verzinkt' }, { waarde: 'rvs_a2', label: 'RVS A2' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'traolja' },
  ],
  groepen: (p) => MATERIAAL[p.materiaal].groepen,

  bouw(p, b) {
    const paal = '95x95', regel = '45x145', balk = '45x195', fr = '45x95';
    const { t: tz, w: wz } = parseMaat(p.plank);
    const Lb = p.banklengte, Hb = p.balkhoogte, Hs = p.zithoogte;
    const a = rad(p.pootHoek), ta = Math.tan(a), ca = Math.cos(a);
    const pw = 95, d = pw / (2 * ca);                    // halve horizontale paalbreedte
    const vrij = 250;                                     // zijdelingse ruimte bank–frame
    const Xp = Lb / 2 + vrij + 45 + pw;                   // buitenkant palen
    const Xbalk = Xp + 150;                               // balk steekt 150 mm uit
    const yT = d, yF = yT + Hb * ta;                      // hart paal boven / onder
    const yc = (z) => yF + (yT - yF) * (z / Hb);

    // ================= A-frames =================
    if (p.metFrame) for (const s of [1, -1]) {
      const x0 = s > 0 ? Xp - pw : -Xp;                    // paal
      const xr = s > 0 ? Xp - pw - 45 : -Xp + pw;          // regels aan de binnenkant
      for (const sy of [1, -1]) {
        const poly = [[x0, sy * (yF + d), 0], [x0, sy * (yF - d), 0], [x0, sy * (yT - d), Hb], [x0, sy * (yT + d), Hb]];
        b.deel({ naam: 'Paal A-frame', doorsnede: paal, poly, n: [1, 0, 0], as: norm([0, sy * (yT - yF), Hb]), lengte: Hb / ca + pw * ta, hoekA: p.pootHoek, hoekB: p.pootHoek, opmerking: 'beide uiteinden parallel, horizontaal in het werk' });
      }
      // dwarsregel (A-regel) op ± 40 % hoogte en kopregel net onder de balk
      for (const [naam, z0] of [['Dwarsregel A-frame', 0.4 * Hb], ['Kopregel A-frame', Hb - 145]]) {
        const ext = yc(z0) + d;
        b.blok({ naam, doorsnede: regel, min: [xr, -ext, z0], max: [xr + 45, ext, z0 + 145] });
        for (const sy of [1, -1]) {
          const zz = z0 + 72.5;
          const bz = naam.startsWith('Kop') ? [zz] : [z0 + 40, z0 + 105];
          for (const z of bz) b.bout({ pos: [s * Xp, sy * yc(z), z], dir: [-s, 0, 0], klem: pw + 45, d: 10, label: naam.startsWith('Kop') ? 'paal–kopregel' : 'paal–dwarsregel' });
        }
      }
      b.artikel('vinkel70', 4, 'bovenbalk aan kopregel en palen (2 per zijde)');
    }
    // ================= bovenbalk (dubbel) =================
    if (p.metFrame) for (const sy of [1, -1]) {
      const y0 = sy > 0 ? 0 : -45;
      b.blok({ naam: 'Bovenbalk', doorsnede: balk, min: [-Xbalk, y0, Hb], max: [Xbalk, y0 + 45, Hb + 195] });
    }
    const nb = p.metFrame ? Math.max(4, Math.round((2 * Xbalk) / 400)) : 0;
    for (let i = 0; i < nb; i++) {
      const x = -Xbalk + 100 + (i * (2 * Xbalk - 200)) / (nb - 1);
      for (const z of [Hb + 50, Hb + 145]) b.schroef({ pos: [x, -45, z], dir: [0, 1, 0], door: 45, ontvang: 45, inslag: 35, type: 'konstruktionsskruv6', label: 'balkdelen aan elkaar' });
    }

    // ================= hangende bank =================
    const nz = Math.max(3, Math.round((p.zitdiepte + 8) / (wz + 8)));
    const Dz = nz * wz + (nz - 1) * 8;
    const yV = -Dz / 2, yA = yV + Dz;
    const zRt = Hs - tz, zRb = zRt - 95;
    const beta = rad(p.rughoek - 90), tb = Math.tan(beta), cb = Math.cos(beta), sbb = Math.sin(beta);
    const xR = Lb / 2 - 140;                               // zitregels iets naar binnen
    const voorvlak = (z) => yA + 8 + (z - zRt) * tb;
    const wh = 95 / cb;
    const rugTop = Hs + 40 + p.rughoogte * cb;
    for (const s of [1, -1]) {
      const xr0 = s > 0 ? xR - 45 : -xR;
      const yEind = voorvlak((zRt + zRb) / 2) + wh;
      b.blok({ naam: 'Zitregel', doorsnede: fr, min: [xr0, yV, zRb], max: [xr0 + 45, yEind, zRt] });
      // rugsteun aan de buitenkant van de zitregel
      const xs0 = s > 0 ? xR : -xR - 45;
      const zOnder = zRb;
      const poly = [[xs0, voorvlak(zOnder), zOnder], [xs0, voorvlak(zOnder) + wh, zOnder], [xs0, voorvlak(rugTop) + wh, rugTop], [xs0, voorvlak(rugTop), rugTop]];
      b.deel({ naam: 'Rugsteun', doorsnede: fr, poly, n: [1, 0, 0], as: norm([0, tb, 1]), lengte: (rugTop - zOnder) / cb + 95 * tb, hoekA: +(p.rughoek - 90).toFixed(1), hoekB: +(p.rughoek - 90).toFixed(1), opmerking: 'beide uiteinden parallel' });
      const zm = (zRt + zRb) / 2;
      b.bout({ pos: [s * (xR + 45), voorvlak(zm) + wh / 2, zm], dir: [-s, 0, 0], klem: 90, label: 'rugsteun–zitregel' });
    }
    // langsregels onder de zitting
    for (const [naam, y0] of [['Langsregel voor', yV + 20], ['Langsregel achter', voorvlak(zRb) - 47]]) {
      b.blok({ naam, doorsnede: fr, min: [-(xR - 45), y0, zRb], max: [xR - 45, y0 + 45, zRt] });
      for (const s of [1, -1]) for (const dz of [-20, 20]) b.schroef({ pos: [s * xR, y0 + 22.5, (zRt + zRb) / 2 + dz], dir: [-s, 0, 0], door: 45, ontvang: 80, type: 'konstruktionsskruv6', label: 'zitregel–langsregel' });
    }
    // middenregel onder de zitting
    const midden = 2 * xR > 800;
    if (midden) {
      const yMv = yV + 65, yMa = voorvlak(zRb) - 47;
      b.blok({ naam: 'Middenregel zitting', doorsnede: fr, min: [-22.5, yMv, zRb], max: [22.5, yMa, zRt] });
      for (const [y, dd] of [[yV + 20, 1], [yMa + 45, -1]]) for (const dz of [-20, 20]) b.schroef({ pos: [0, y, (zRt + zRb) / 2 + dz], dir: [0, dd, 0], door: 45, ontvang: 80, type: 'konstruktionsskruv6', label: 'langsregel–middenregel' });
    }
    // zitplanken
    for (let i = 0; i < nz; i++) {
      const y0 = yV + i * (wz + 8);
      b.blok({ naam: 'Zitplank', doorsnede: p.plank, min: [-Lb / 2, y0, zRt], max: [Lb / 2, y0 + wz, Hs] });
      for (const x of [xR - 22.5, -(xR - 22.5), ...(midden ? [0] : [])]) for (const f of wz >= 95 ? [0.28, 0.72] : [0.5]) {
        const y = y0 + wz * f;
        if (x === 0 && (y < yV + 65 + 8 || y > voorvlak(zRb) - 47 - 8)) continue;
        b.schroef({ pos: [x, y, Hs], dir: [0, 0, -1], door: tz, ontvang: 95, type: tz <= 28 ? 'trallskruv' : 'konstruktionsskruv5', label: 'zitplank–regel' });
      }
    }
    // rugplanken
    const dR = [0, sbb, cb], nV = [0, -cb, sbb];
    const nr = Math.max(1, Math.floor((p.rughoogte - 40 + 8) / (wz + 8)));
    for (let i = 0; i < nr; i++) {
      const sa = 40 / cb + i * (wz + 8), se = sa + wz;
      const P = (s2, x) => [x, voorvlak(Hs) + s2 * dR[1] + nV[1] * tz, Hs + s2 * dR[2] + nV[2] * tz];
      b.deel({ naam: 'Rugplank', doorsnede: p.plank, poly: [P(sa, -Lb / 2), P(sa, Lb / 2), P(se, Lb / 2), P(se, -Lb / 2)], n: [0, -nV[1], -nV[2]], as: [1, 0, 0], lengte: Lb });
      for (const s of [1, -1]) {
        const sm = (sa + se) / 2;
        b.schroef({ pos: [s * (xR + 22.5), voorvlak(Hs) + sm * dR[1] + nV[1] * tz, Hs + sm * dR[2] + nV[2] * tz], dir: [0, -nV[1], -nV[2]], door: tz, ontvang: 95, type: tz <= 28 ? 'trallskruv' : 'konstruktionsskruv5', label: 'rugplank–rugsteun' });
      }
    }

    // ================= ophanging =================
    const ogen = [];
    for (const s of [1, -1]) {
      const x = s * (xR - 22.5);
      const voor = [x, yV + 60, zRt], achter = [x, voorvlak(zRb) - 70, zRt];
      const knoop = [x, (voor[1] + achter[1]) / 2 + 30, Hs + 650];
      const haak = [x, 0, Hb];
      b.ketting([voor, knoop, achter]);
      b.ketting([knoop, haak]);
      ogen.push(voor, achter);
    }
    const kettingLengte = ogen.reduce((t, o, i) => t, 0);
    const lengteZijde = (q) => Math.hypot(...q);
    let totaal = 0;
    for (const s of [1, -1]) {
      const x = s * (xR - 22.5), voor = [x, yV + 60, zRt], achter = [x, voorvlak(zRb) - 70, zRt];
      const knoop = [x, (voor[1] + achter[1]) / 2 + 30, Hs + 650];
      totaal += lengteZijde([0, voor[1] - knoop[1], voor[2] - knoop[2]]) + lengteZijde([0, achter[1] - knoop[1], achter[2] - knoop[2]]) + (Hb - knoop[2]);
    }
    const nKetting = Math.ceil((totaal * 1.1) / 2000);
    b.artikel('lyftogla', 6, '4 in de zitregels (verticaal, met ring + moer), 2 door de (boven)balk');
    b.artikel('karbinhake', 4, 'bij de bovenbalk en bij de knoop (V-splitsing)');
    b.artikel('katting8', nKetting, `± ${(totaal / 1000).toFixed(1).replace('.', ',')} m nodig, 8 mm, max 320 kg per ketting`);
    void kettingLengte;

    // ================= sterkte =================
    if (p.metFrame) b.buiging({ naam: 'Bovenbalk (2 personen + bank, schommelen ×1,5)', L: 2 * (Xp - pw / 2), t: 195, w: 45, n: 2, P: 1.5 * (1600 + 400) * 0.75 });
    b.buiging({ naam: 'Zitplanken (1 persoon midden)', L: midden ? xR : 2 * xR, t: tz, w: wz, n: 2, P: 1000 });
    b.buiging({ naam: 'Zitplank uiteinde (persoon op rand)', L: Lb / 2 - xR + 22, t: tz, w: wz, n: 2, P: 1000, soort: 'uitkraging' });
    b.buiging({ naam: 'Rugplank (achterover leunen)', L: 2 * xR, t: tz, w: wz, n: 2, P: 400 });
    const perKetting = ((1600 + 400) * 2) / 4 / 10;
    b.infoRegel('Belasting per ketting', `± ${Math.round(perKetting)} kg (2 personen, dynamisch ×2) – ketting max 320 kg`);
    if (!p.metFrame) b.melding('let op', `Ophangen aan een bestaande balk: die moet ± ${Math.round(perKetting * 4)} kg (dynamisch) kunnen dragen. Twee oogbouten M12 dóór de balk (niet erin geschroefd), ${Math.round(2 * (xR - 22.5))} mm uit elkaar.`);
    if (p.metFrame) b.melding('let op', 'Veiligheid: veranker de palen (grondpennen of op poeren), controleer kettingen en oogbouten elk voorjaar, en houd 2 m vrije ruimte voor en achter de schommel.');

    // ================= maten =================
    if (p.metFrame) b.maat('voor', [-Xbalk, 0, Hb + 195], [Xbalk, 0, Hb + 195], 'h', 'boven', 0);
    if (p.metFrame) b.maat('voor', [-Xp, 0, 0], [Xp, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-Lb / 2, 0, Hs], [Lb / 2, 0, Hs], 'h', 'onder', 1);
    if (p.metFrame) {
      b.maat('voor', [-Xbalk, 0, 0], [-Xbalk, 0, Hb + 195], 'v', 'links', 0);
      b.maat('voor', [-Xbalk, 0, 0], [-Xbalk, 0, Hs], 'v', 'links', 1);
      b.maat('zij', [0, -(yF + d), 0], [0, yF + d, 0], 'h', 'onder', 0);
      b.tekst('zij', [0, -(yF + d) - 60, 150], `${p.pootHoek}°`);
      b.infoRegel('Buitenmaat (L × D × H)', `${Math.round(2 * Xbalk)} × ${Math.round(2 * (yF + d))} × ${Hb + 195} mm`);
    } else b.maat('voor', [-Lb / 2, 0, 0], [-Lb / 2, 0, Hs], 'v', 'links', 0);
    b.infoRegel('Bank', `${Lb} × ${Math.round(yA - yV)} mm, ${nz} zitplanken, ${nr} rugplanken`);

    b.stap('Zaag de palen: beide uiteinden parallel onder de spreidingshoek. Zaag er één, controleer die, en gebruik hem als mal.');
    b.stap('Leg per A-frame twee palen op de grond, zet dwarsregel en kopregel erop (maten uit de tekening) en boor Ø11 voor de slotbouten.');
    b.stap('Schroef de twee bovenbalk-delen tegen elkaar (constructieschroeven, versprongen). Zet de A-frames rechtop (met hulp!) en leg de balk erop; vastzetten met hoekbeslag aan kopregel en palen.');
    b.stap('Veranker de palen. Boor Ø13 door de bovenbalk voor de oogbouten, recht boven de zitregels.');
    b.stap('Bouw de bank: zitregels, rugsteunen met slotbouten, langsregels, dan zit- en rugplanken.');
    b.stap('Oogbouten in de zitregels (voor en achter), kettingen in V-vorm naar een karabijn, en één ketting naar de balk. Stel de zithoogte en de hoek af met de kettinglengte.');
  },
};
