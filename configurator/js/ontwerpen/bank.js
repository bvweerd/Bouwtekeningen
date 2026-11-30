// Gedeelde constructie voor banken met rugleuning (tuinbank, loungebank).
//  - achterpoot loopt schuin (rughoek) van de vloer tot boven de rugleuning
//  - zitregel met slotbouten aan voor- en achterpoot
//  - zitplanken op de zitregels, rugplanken in het schuine vlak van de achterpoten
//  - langsregels onder de zitting (voor/achter) en een lage regel tussen de voorpoten
//  - optioneel armleuningen op verlengde voorpoten
import { parseMaat } from '../catalogus.js';
import { rad, norm } from '../model.js';

const MATERIAAL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren (verven/oliën)', groepen: ['konstruktionsvirke', 'panel'] },
};

export function bankParameters(std) {
  return [
    { id: 'lengte', label: 'Lengte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 800, max: 2400, stap: 50, standaard: std.lengte },
    { id: 'zithoogte', label: 'Zithoogte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 480, stap: 10, standaard: std.zithoogte },
    { id: 'zitdiepte', label: 'Zitdiepte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 380, max: 700, stap: 10, standaard: std.zitdiepte },
    { id: 'rughoek', label: 'Rughoek', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 95, max: 120, stap: 1, standaard: std.rughoek, hint: 'hoek tussen zitting en rug; lounge ± 110°' },
    { id: 'rughoogte', label: 'Hoogte rugleuning', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 250, max: 650, stap: 10, standaard: std.rughoogte, hint: 'gemeten langs de rug, vanaf de zitting' },
    { id: 'armleuning', label: 'Armleuningen', groep: 'Afmetingen', type: 'vink', standaard: std.armleuning },
    { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard: 'tryck', opties: Object.entries(MATERIAAL).map(([waarde, m]) => ({ waarde, label: m.label })) },
    { id: 'zitplank', label: 'Zit- en rugplanken', groep: 'Materiaal', type: 'keuze', standaard: std.zitplank, opties: ['28x120', '28x145', '34x145', '45x95', '45x120', '45x145'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'spleet', label: 'Spleet tussen planken', groep: 'Materiaal', type: 'getal', eenheid: 'mm', min: 4, max: 15, stap: 1, standaard: 8 },
    { id: 'frame', label: 'Poten en regels', groep: 'Materiaal', type: 'keuze', standaard: '45x95', opties: ['45x95', '45x120'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'armplank', label: 'Armleuning', groep: 'Materiaal', type: 'keuze', standaard: std.armplank, zichtbaar: (p) => p.armleuning, opties: ['45x95', '45x145', '28x145', '34x145'].map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) },
    { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard: 'rvs_a2', opties: [{ waarde: 'rvs_a2', label: 'RVS A2' }, { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }] },
    { id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard: 'traolja' },
  ];
}

export const bankGroepen = (p) => MATERIAAL[p.materiaal].groepen;

export function bouwBank(b, p) {
  const { t: tz, w: wz } = parseMaat(p.zitplank);
  const { t: tf, w: wf } = parseMaat(p.frame);
  const L = p.lengte, Hs = p.zithoogte, sp = p.spleet;
  const beta = rad(p.rughoek - 90);                 // helling rug t.o.v. verticaal
  const tb = Math.tan(beta), cb = Math.cos(beta), sb = Math.sin(beta);
  const X = L / 2;                                   // buitenkant poten
  const xPoot = X - tf, xRegel = X - 2 * tf;         // x-lagen: poot | zitregel
  const zRegelTop = Hs - tz, zRegelBot = zRegelTop - wf;
  if (zRegelBot < 150) { b.melding('fout', 'Zithoogte te laag voor deze planken en regels.'); b.afgebroken = true; return; }

  // ---- zitting (planken over de volle lengte) ----
  const nz = Math.max(2, Math.round((p.zitdiepte + sp) / (wz + sp)));
  const Dz = nz * wz + (nz - 1) * sp;
  const yV = -Dz / 2;                                // voorkant zitting
  const yA = yV + Dz;                                // achterkant zitting
  // achterpoot: voorvlak blijft (met 10 mm speling) achter de zitting, gemeten aan de onderkant van de zitplank
  const voorvlak = (z) => yA + 10 + (z - zRegelTop) * tb;   // y van het voorvlak van de achterpoot op hoogte z
  const wh = wf / cb;                                // horizontale breedte schuine poot
  const rugTop = Hs + 40 + p.rughoogte * cb;
  const yPootV = yV + 30;                            // voorpoot 30 mm terug
  if (voorvlak(0) < yPootV + wf + 40) { b.melding('fout', `Zitting te ondiep (${Math.round(Dz)} mm) voor rughoek ${p.rughoek}°: de voet van de schuine achterpoot komt tegen de voorpoot. Diepere zitting of kleinere rughoek.`); b.afgebroken = true; return; }

  for (const s of [1, -1]) {
    const xp = s > 0 ? xPoot : -X;                    // voorpoot / achterpoot (buitenlaag)
    const hVoor = p.armleuning ? Hs + 220 : zRegelTop;
    b.blok({ naam: p.armleuning ? 'Voorpoot (met armsteun)' : 'Voorpoot', doorsnede: p.frame, min: [xp, yPootV, 0], max: [xp + tf, yPootV + wf, hVoor] });
    // schuine achterpoot als parallellogram in het YZ-vlak
    const poly = [[xp, voorvlak(0), 0], [xp, voorvlak(0) + wh, 0], [xp, voorvlak(rugTop) + wh, rugTop], [xp, voorvlak(rugTop), rugTop]];
    b.deel({ naam: 'Achterpoot / rugsteun', doorsnede: p.frame, poly, n: [1, 0, 0], as: norm([0, tb, 1]), lengte: rugTop / cb + wf * tb, hoekA: +(p.rughoek - 90).toFixed(1), hoekB: +(p.rughoek - 90).toFixed(1), opmerking: 'beide uiteinden parallel, horizontaal in het werk' });
    // zitregel aan de binnenkant van de poten
    const xr = s > 0 ? xRegel : -xRegel - tf;
    const zMid = (zRegelTop + zRegelBot) / 2;
    const yRegelA = voorvlak(zMid) + wh;             // tot achterkant achterpoot
    b.blok({ naam: 'Zitregel', doorsnede: p.frame, min: [xr, yPootV, zRegelBot], max: [xr + tf, yRegelA, zRegelTop] });
    // slotbouten: kop buitenkant poot
    const xKop = s > 0 ? X : -X;
    b.bout({ pos: [xKop, yPootV + wf / 2, zMid], dir: [-s, 0, 0], klem: 2 * tf, label: 'voorpoot–zitregel' });
    b.bout({ pos: [xKop, voorvlak(zMid) + wh / 2, zMid], dir: [-s, 0, 0], klem: 2 * tf, label: 'achterpoot–zitregel' });
  }

  // ---- langsregels ----
  const xi = xRegel;                                   // binnenkant zitregels
  const yLV = yPootV + wf;                             // voorste langsregel direct achter de voorpoot
  const yLA = voorvlak(zRegelBot) - tf - 2;            // achterste langsregel vlak voor de achterpoot
  b.blok({ naam: 'Langsregel voor', doorsnede: p.frame, min: [-xi, yLV, zRegelBot], max: [xi, yLV + tf, zRegelTop] });
  b.blok({ naam: 'Langsregel achter', doorsnede: p.frame, min: [-xi, yLA, zRegelBot], max: [xi, yLA + tf, zRegelTop] });
  for (const s of [1, -1]) for (const y of [yLV + tf / 2, yLA + tf / 2]) for (const dz of [-0.22, 0.22])
    b.schroef({ pos: [s * (xi + tf), y, (zRegelTop + zRegelBot) / 2 + dz * wf], dir: [-s, 0, 0], door: tf, ontvang: 80, type: 'konstruktionsskruv6', label: 'zitregel–langsregel' });
  // lage regel tussen de voorpoten
  const zLaag = Math.min(120, zRegelBot - wf - 40);
  if (zLaag >= 40) {
  b.blok({ naam: 'Onderregel', doorsnede: p.frame, min: [-xPoot, yPootV + (wf - tf) / 2, zLaag], max: [xPoot, yPootV + (wf + tf) / 2, zLaag + wf] });
  for (const s of [1, -1]) for (const dz of [-0.22, 0.22])
    b.schroef({ pos: [s * X, yPootV + wf / 2, zLaag + wf / 2 + dz * wf], dir: [-s, 0, 0], door: tf, ontvang: 80, type: 'konstruktionsskruv6', label: 'voorpoot–onderregel' });
  }
  // middenregel onder de zitting bij lange banken
  const midden = L > 1400;
  if (midden) {
    b.blok({ naam: 'Middenregel zitting', doorsnede: p.frame, min: [-tf / 2, yLV + tf, zRegelBot], max: [tf / 2, yLA, zRegelTop] });
    for (const [y, d] of [[yLV, 1], [yLA + tf, -1]]) for (const dz of [-0.22, 0.22])
      b.schroef({ pos: [0, y, (zRegelTop + zRegelBot) / 2 + dz * wf], dir: [0, d, 0], door: tf, ontvang: 80, type: 'konstruktionsskruv6', label: 'langsregel–middenregel' });
  }

  // ---- zitplanken (met armleuningen: tussen de doorlopende voorpoten) ----
  const Xz = p.armleuning ? X - tf : X;
  const steunen = [[xRegel + tf / 2, yPootV, null], [-(xRegel + tf / 2), yPootV, null], ...(midden ? [[0, yLV, yLA + tf]] : [])];
  for (let i = 0; i < nz; i++) {
    const y0 = yV + i * (wz + sp);
    b.blok({ naam: 'Zitplank', doorsnede: p.zitplank, min: [-Xz, y0, zRegelTop], max: [Xz, y0 + wz, Hs] });
    for (const [x, ya, yb] of steunen) for (const f of wz >= 95 ? [0.28, 0.72] : [0.5])
      if (y0 + wz * f > ya + 8 && y0 + wz * f < (yb ?? yRegelEind()) - 8) b.schroef({ pos: [x, y0 + wz * f, Hs], dir: [0, 0, -1], door: tz, ontvang: wf, type: tz <= 28 ? 'trallskruv' : 'konstruktionsskruv5', label: 'zitplank–regel' });
  }
  function yRegelEind() { return voorvlak((zRegelTop + zRegelBot) / 2) + wh; }

  // ---- rugplanken in het schuine vlak (voorvlak achterpoten) ----
  const d = [0, sb, cb];                                // omhoog langs de rug
  const nVoor = [0, -cb, sb];                           // normaal naar voren
  const sStart = (40 + 0) / cb;                         // 40 mm boven de zitting beginnen
  const nr = Math.max(1, Math.floor((p.rughoogte - 40 + sp) / (wz + sp)));
  const z0 = Hs;
  for (let i = 0; i < nr; i++) {
    const sa = sStart + i * (wz + sp), sbE = sa + wz;
    const P = (s2, x) => [x, voorvlak(z0) + s2 * d[1], z0 + s2 * d[2]];
    const poly = [P(sa, -X), P(sa, X), P(sbE, X), P(sbE, -X)].map((q) => [q[0], q[1] - tz * nVoor[1] * 0, q[2]]);
    // plank ligt vóór het vlak: verschuif de onderkant van het profiel naar voren met de dikte
    const polyV = poly.map((q) => [q[0], q[1] + nVoor[1] * tz, q[2] + nVoor[2] * tz]);
    b.deel({ naam: 'Rugplank', doorsnede: p.zitplank, poly: polyV, n: [0, -nVoor[1], -nVoor[2]], as: [1, 0, 0], lengte: L });
    const sm = (sa + sbE) / 2;
    for (const s of [1, -1]) for (const f of wz >= 95 ? [-0.22, 0.22] : [0]) {
      const ss = sm + f * wz;
      const pos = [s * (X - tf / 2), voorvlak(z0) + ss * d[1] + nVoor[1] * tz, z0 + ss * d[2] + nVoor[2] * tz];
      b.schroef({ pos, dir: [0, -nVoor[1], -nVoor[2]], door: tz, ontvang: wf, type: tz <= 28 ? 'trallskruv' : 'konstruktionsskruv5', label: 'rugplank–achterpoot' });
    }
  }
  const rugBoven = z0 + (sStart + nr * (wz + sp) - sp) * cb;
  if (rugBoven > rugTop + 1) b.melding('fout', 'Rugplanken steken boven de achterpoten uit.');

  // ---- armleuningen ----
  if (p.armleuning) {
    const { t: ta, w: wa } = parseMaat(p.armplank);
    const zA0 = Hs + 220;
    const yA0 = yPootV - 40;
    const yA1 = voorvlak(zA0) - tz / cb - 3; // stopt tegen de voorkant van de rugplanken
    for (const s of [1, -1]) {
      const xc = s * (X - tf / 2);
      const x0 = Math.max(-X - 30, Math.min(X + 30 - wa, xc - wa / 2));
      b.blok({ naam: 'Armleuning', doorsnede: p.armplank, min: [x0, yA0, zA0], max: [x0 + wa, yA1, zA0 + ta] });
      for (const dy of [0.3, 0.7]) b.schroef({ pos: [xc, yPootV + wf * dy, zA0 + ta], dir: [0, 0, -1], door: ta, ontvang: 100, inslag: 70, type: 'konstruktionsskruv6', label: 'armleuning–voorpoot' });
      b.artikel('vinkel70', 1, 'armleuning achter vastzetten (onderzijde, aan rugplank)');
    }
    b.infoRegel('Armleuning', `${zA0 + ta - Hs} mm boven de zitting`);
  }

  // ---- sterkte & stabiliteit ----
  const veld = midden ? xRegel + tf / 2 : 2 * (xRegel + tf / 2);
  b.buiging({ naam: 'Zitplanken (1 persoon midden)', L: veld, t: tz, w: wz, n: 2, P: 1000 });
  if (!p.armleuning) b.buiging({ naam: 'Zitplank uiteinde (persoon op rand)', L: X - xRegel - tf / 2, t: tz, w: wz, n: 2, P: 1000, soort: 'uitkraging' });
  b.buiging({ naam: 'Rugplank (achterover leunen)', L: 2 * (X - tf / 2), t: tz, w: wz, n: 2, P: 400 });
  const yVoet = voorvlak(0) + wh;                    // achterkant achterpoot op de vloer
  const yRugTop = voorvlak(rugTop);
  (b.kantel ??= []).push({ naam: 'achterover leunen (20 kg horizontaal tegen de rug, met persoon van 80 kg)', P: 200, armLast: rugTop, armGewicht: Math.max(1, yVoet), extraKg: 80, advies: 'Kleinere rughoek, lagere rug of diepere zitting (achterpoten verder naar achter).' });

  // ---- maten ----
  const yMin = Math.min(yV, yPootV, p.armleuning ? yPootV - 40 : yV), yMax = Math.max(voorvlak(rugTop) + wh, voorvlak(0) + wh);
  b.maat('voor', [-X, 0, Hs], [X, 0, Hs], 'h', 'onder', 0);
  b.maat('voor', [-X, 0, 0], [-X, 0, Hs], 'v', 'links', 0);
  b.maat('zij', [0, yV, Hs], [0, yA, Hs], 'h', 'boven', 0);
  b.maat('zij', [0, yMin, 0], [0, yMax, 0], 'h', 'onder', 0);
  b.maat('zij', [0, yMax, 0], [0, yMax, rugTop], 'v', 'rechts', 0);
  b.maat('zij', [0, yMax, 0], [0, yMax, Hs], 'v', 'rechts', 1);
  b.tekst('zij', [0, voorvlak(Hs) + 60, Hs + 90], `${p.rughoek}°`);

  b.infoRegel('Buitenmaat (L × D × H)', `${L} × ${Math.round(yMax - yMin)} × ${Math.round(rugTop)} mm`);
  b.infoRegel('Zitplaatsen', `${Math.max(1, Math.floor(L / 550))}`);
  b.infoRegel('Zitting', `${nz} planken, ${Math.round(Dz)} mm diep · rug ${nr} planken`);

  b.stap('Zaag alle delen (zaaglijst). Achterpoten: beide uiteinden parallel afkorten onder de rughoek – zaag eerst één, gebruik die als mal voor de rest.');
  b.stap('Maak per zijkant een frame: voorpoot + schuine achterpoot op de vloer, zitregel aan de binnenkant. Controleer de zithoogte en boor Ø11 voor de slotbouten.');
  b.stap('Zet beide zijframes rechtop en verbind ze met de langsregels voor en achter (2 constructieschroeven per einde) en de onderregel tussen de voorpoten.' + (midden ? ' Plaats de middenregel onder de zitting.' : ''));
  b.stap(`Schroef de zitplanken op de regels (spleet ${sp} mm, begin vooraan met een overstek die gelijk loopt).`);
  b.stap('Schroef de rugplanken op de achterpoten, van onder naar boven, met afstandhouders voor de spleet.');
  if (p.armleuning) b.stap('Schroef de armleuningen op de verlengde voorpoten en zet ze achter vast met een hoekbeslag aan de achterpoot.');
  b.stap('Rond alle randen af, schuur en werk af. Bouten na een paar weken natrekken.');
}
