// Voor dieren in de tuin: vogelhuisje (nestkast) en insectenhotel.
import { dakbedekking, dakbeschot, druiprand } from '../bouwstenen/dak.js';
import { rad } from '../kern/geo.js';
import { schuinVlak } from '../bouwstenen/basis.js';
import { HOUT_BUITEN_PANEL, afwerkingParameter, bevMatParameter, getal, houtsoortParameter } from '../bouwstenen/parameters.js';

// ===================================================================== vogelhuisje
export const vogelhuisje = { // #33
  id: 'vogelhuisje', naam: 'Vogelhuisje / nestkast', sv: 'Fågelholk', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Nestkast met schuin dak voor mezen, van onbehandelde planken. Gat volgens vogelsoort.',
  parameters: [
    { id: 'soort', label: 'Vogel', groep: 'Afmetingen', type: 'keuze', standaard: 'talgoxe', opties: [{ waarde: 'blames', label: 'Pimpelmees (gat ø28)' }, { waarde: 'talgoxe', label: 'Koolmees (gat ø32)' }, { waarde: 'sparv', label: 'Huismus / spreeuw (gat ø45)' }] },
    { id: 'dakhelling', label: 'Dakhelling', groep: 'Afmetingen', type: 'getal', eenheid: '°', min: 8, max: 25, stap: 1, standaard: 15 },
    afwerkingParameter('geen'),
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
      b.deel({ naam: s > 0 ? 'Zijkant' : 'Zijkant (opent, schoonmaken)', doorsnede: plank, poly, n: [1, 0, 0], as: [0, 0, 1], lengte: r(D / 2), hoekA: p.dakhelling, hoekB: 0, opmerking: s > 0 ? 'bovenkant schuin onder de dakhelling' : 'draait om 2 spijkers bovenaan, onderaan een borgschroef voor en achter', rip: D, ripSneden: 1 });
      for (const [y, d] of [[yF, 1], [yB, -1]]) for (const z of [40, r(-D / 2) - 40]) {
        // scharnierende zijkant: bovenaan de draaipunten, onderaan een borgschroef die je eruit draait om te openen
        const label = s > 0 ? 'voor/achter–zijkant' : z === 40 ? 'borgschroef (eruit draaien om de zijkant te openen)' : 'scharnierspijker (zijkant opent)';
        b.schroef({ pos: [s * (Bi / 2 + t / 2), y, z], dir: [0, d, 0], door: t, ontvang: D, inslag: 20, type: 'traskruv', label });
      }
    }
    b.blok({ naam: 'Bodem', doorsnede: plank, min: [-Bi / 2, -D / 2, 5], max: [Bi / 2, D / 2, 5 + t], opmerking: '5 mm hoger (druiprand), 4 afwateringsgaatjes ø6', rip: Bi, ripSneden: 1 });
    b.schroef({ paar: true, pos: [Bi / 2 + t, 0, 5 + t / 2], dir: [-1, 0, 0], door: t, ontvang: Bi, inslag: 20, type: 'traskruv', label: 'zijkant–bodem' });
    for (const y of [yF, yB]) b.schroef({ paar: true, pos: [0, y, 5 + t / 2], dir: [0, y < 0 ? 1 : -1, 0], door: t, ontvang: D, inslag: 20, type: 'traskruv', label: 'voor/achter–bodem' });
    // dak: twee planken 22×95 naast elkaar (30 mm overstek opzij), 60 mm overstek voor, met een strook dakleer
    const ya = yF - 60, ye = D / 2 + t;
    const d = [0, ct, st], nrm = [0, -st, ct];
    const P0 = [0, ya, r(ya)], Ls = (ye - ya) / ct, xd = w / 2 + 30;
    const Q = schuinVlak(P0, d, nrm);
    for (const [x0, x1] of [[-xd, 0], [0, xd]]) b.deel({ naam: 'Dakplank', doorsnede: '22x95', poly: [Q(0, x0), Q(0, x1), Q(Ls, x1), Q(Ls, x0)], n: nrm, as: [0, ct, st], lengte: Ls, hoekA: p.dakhelling, hoekB: p.dakhelling, rip: xd < 94.99 ? xd : undefined, ripSneden: 1, opmerking: 'naad wordt afgedekt met dakleer' });
    dakbedekking(b, Q, { soort: 'dakleer', s0: -5, s1: Ls, x0: -xd - 5, x1: xd + 5, h: t, n: nrm });
    // dakleer rondom 15 mm omgevouwen over de kopse kanten (werkt als druiprand)
    druiprand(b, Q, { s0: -5, s1: Ls, x0: -xd - 5, x1: xd + 5, hTop: t + 2, flap: 17, randen: ['begin', 'eind', 'links', 'rechts'], dir: d, artikel: false, label: 'Dakleer (omgevouwen rand)' });
    for (const x of [-w / 2 + t / 2, -w / 4, w / 4, w / 2 - t / 2]) for (const y of [yF + t / 2, D / 2 + t / 2]) b.schroef({ pos: Q((y - ya) / ct, x, t), dir: [0, st, -ct], door: t, ontvang: 40, inslag: 20, type: 'traskruv', label: 'dak–voor/achterkant' });
    // invlieggat (zichtbaar in 3D) en ophanglat achter
    const zg = hf - 70;
    b.gat({ pos: [0, yF, zg], dir: [0, 1, 0], d: gat, L: t, label: `invlieggat Ø${gat} (gatenzaag)` });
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
    b.stap('Schroef voor- en achterkant op de vaste zijkant en de bodem (5 mm hoger, afwateringsgaatjes). Zet de andere zijkant met 2 spijkers bovenaan vast zodat hij kan draaien; onderaan voor en achter een borgschroef, die je eruit draait om de kast schoon te maken.');
    b.stap('Schroef de dakplanken erop en leg er een strook dakleer over (naad afdekken, omvouwen en vastnieten). Schroef de ophanglat op de achterkant.');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
// ===================================================================== insectenhotel
export const insectenhotel = { // #34
  id: 'insectenhotel', naam: 'Insectenhotel', sv: 'Insektshotell', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Kast met vakken voor bijen en andere insecten, met schuin dak dat ver overstekt. Vullen met holle stengels, geboorde blokken en dennenappels.',
  parameters: [
    { id: 'breedte', label: 'Breedte', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 300, max: 800, stap: 10, standaard: 450 },
    { id: 'hoogte', label: 'Hoogte (voorkant)', groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min: 350, max: 1000, stap: 10, standaard: 600 },
    { id: 'rijen', label: 'Rijen vakken', groep: 'Afmetingen', type: 'getal', min: 2, max: 6, stap: 1, standaard: 3 },
    houtsoortParameter(HOUT_BUITEN_PANEL), bevMatParameter('varmforzinkad'),
    afwerkingParameter('geen'),
  ],
  groepen: (p) => HOUT_BUITEN_PANEL[p.materiaal].groepen,
  bouw(p, b) {
    const W = p.breedte, Hf = p.hoogte, t = 22, D = 145, pl = '22x145', achter = '22x95';
    const helling = rad(15), tg = Math.tan(helling), cs = Math.cos(helling), sn = Math.sin(helling);
    const yv = -D / 2, ya = D / 2;
    const zTop = (y) => Hf - (y - yv) * tg;                 // bovenkant zijwand (aflopend naar achter)
    const Hb = zTop(ya);
    const zBodem = 0;
    const R = p.rijen, hr = (Hb - t - (R - 1) * t - 20) / R; // vrije hoogte per rij (onder de schuine kant 20 mm extra)
    if (hr < 90) { b.melding('fout', 'Te veel rijen voor deze hoogte (min. 90 mm per vak).'); b.afbreken(); return; }
    // zijwanden (trapezium)
    for (const s of [1, -1]) {
      const x0 = s > 0 ? W / 2 - t : -W / 2;
      b.deel({ naam: 'Zijwand', doorsnede: pl, poly: [[x0, yv, 0], [x0, ya, 0], [x0, ya, Hb], [x0, yv, Hf]], n: [1, 0, 0], as: [0, 0, 1], lengte: Hf, hoekB: 15, opmerking: 'bovenkant 15° schuin' });
    }
    const xi = W / 2 - t;
    // bodem en tussenbodems, achterwand
    const zs = Array.from({ length: R }, (_, i) => zBodem + i * (hr + t));
    for (const [i, z] of zs.entries()) {
      b.blok({ naam: i === 0 ? 'Bodem' : 'Tussenbodem', doorsnede: pl, min: [-xi, yv, z], max: [xi, ya, z + t] });
      for (const s of [1, -1]) for (const y of [yv + 35, ya - 35]) b.schroef({ pos: [s * W / 2, y, z + t / 2], dir: [-s, 0, 0], door: t, ontvang: W / 2, inslag: 30, type: 'trallskruv', label: 'zijwand–bodem' });
      // verticale scheiding in elke tweede rij
      if (i % 2 === 1 || R === 2 && i === 0) {
        b.blok({ naam: 'Scheidingsplankje', doorsnede: pl, rip: D - 10, ripSneden: 1, min: [-t / 2, yv + 10, z + t], max: [t / 2, ya, z + t + hr] });
        if (i < R - 1) for (const dy of [-30, 30]) b.schroef({ pos: [0, (yv + ya) / 2 + dy, z + t + hr + t], dir: [0, 0, -1], door: t, ontvang: hr, inslag: 30, type: 'trallskruv', label: 'tussenbodem–scheiding' });
        else b.schroef({ pos: [0, (yv + ya) / 2, z], dir: [0, 0, 1], door: t, ontvang: hr, inslag: 30, type: 'trallskruv', label: 'bodem–scheiding (van onderaf)' });
      }
    }
    // achterwand: verticale planken achter de zijwanden
    const nA = Math.ceil((W + 3) / (95 + 3) - 1e-6), bA = (W - (nA - 1) * 3) / nA;
    for (let i = 0; i < nA; i++) {
      const x0 = -W / 2 + i * (bA + 3);
      b.blok({ naam: 'Achterwandplank', doorsnede: achter, rip: bA < 94.99 ? bA : undefined, ripSneden: 1, min: [x0, ya, 0], max: [x0 + bA, ya + t, zTop(ya + t)], opmerking: 'bovenkant 15° schuin' });
      for (const z of zs) for (const xs of bA >= 50 ? [x0 + bA / 2 - 12, x0 + bA / 2 + 12] : [x0 + bA / 2]) b.schroef({ pos: [xs, ya + t, z + t / 2], dir: [0, -1, 0], door: t, ontvang: 100, inslag: 25, type: 'trallskruv', label: 'achterwand–bodem' });
    }
    // dak: planken in het schuine vlak, 60 mm overstek voor en opzij, 30 mm achter
    const ov = 60, yA = yv - ov * cs, yB = ya + t + 30;
    const d = [0, cs, -sn];                                  // langs de helling (naar achter, omlaag)
    const nrm = [0, sn, cs];                                 // normaal naar boven
    const P0 = [0, yA, zTop(yA)];
    const Ls = (yB - yA) / cs;
    const nD = Math.ceil((Ls + 3) / (145 + 3) - 1e-6), bD = (Ls - (nD - 1) * 3) / nD;
    const rijen = Array.from({ length: nD }, (_, i) => ({ a0: i * (bD + 3), a1: i * (bD + 3) + bD, rip: bD < 144.99 ? bD : undefined }));
    dakbeschot(b, schuinVlak(P0, d), { rijen, x0: -W / 2 - ov, x1: W / 2 + ov, n: nrm, deel: { naam: 'Dakplank', doorsnede: pl }, bevestig: (_, { a0: s0, a1: s1 }) => {
      // elke dakplank vast: in de zijwanden waar de plank erboven ligt, anders in de achterwandplanken
      const y0p = P0[1] + s0 * d[1], y1p = P0[1] + s1 * d[1];
      const lo = Math.max(y0p, yv) + 12, hi = Math.min(y1p, ya) - 12;
      const opPlank = (y, x, label) => { const sm = (y - P0[1]) / d[1]; b.schroef({ pos: [x, y + nrm[1] * t, P0[2] + sm * d[2] + nrm[2] * t], dir: [0, -nrm[1], -nrm[2]], door: t, ontvang: 100, inslag: 30, type: 'trallskruv', label }); };
      if (hi - lo >= 0) for (const sx of [1, -1]) for (const y of hi - lo >= 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) opPlank(y, sx * (W / 2 - t / 2), 'dakplank–zijwand');
      else if (y1p > ya + 5) for (let k = 0; k < nA; k++) opPlank(ya + t / 2, -W / 2 + k * (bA + 3) + bA / 2, 'dakplank–achterwand');
    } });
    // dakleer over de dakplanken (de spleten lekken anders), rondom omgevouwen als druiprand
    { const Qh = schuinVlak(P0, d, nrm);
      dakbedekking(b, Qh, { soort: 'dakleer', s0: -5, s1: Ls + 5, x0: -W / 2 - ov - 5, x1: W / 2 + ov + 5, h: t, n: nrm });
      druiprand(b, Qh, { s0: -5, s1: Ls + 5, x0: -W / 2 - ov - 5, x1: W / 2 + ov + 5, hTop: t + 2, flap: 17, randen: ['begin', 'eind', 'links', 'rechts'], dir: d, artikel: false, label: 'Dakleer (omgevouwen rand)' });
      b.artikel('takpappspik', 1, 'dakleer vastnieten/-nagelen aan de kopse kanten'); }
    b.melding('info', 'Vullen: holle stengels (bamboe, riet) van 10–20 cm, blokken hardhout met gaten Ø 3–9 mm (8–10 cm diep, niet doorboren), dennenappels en stro. Hang het op 1–2 m hoogte, open kant naar het zuiden/zuidoosten, uit de wind.');
    b.maat('voor', [-W / 2 - ov, 0, Hf + 40], [W / 2 + ov, 0, Hf + 40], 'h', 'boven', 0);
    b.maat('voor', [-W / 2, 0, 0], [-W / 2, 0, Hf], 'v', 'links', 0);
    b.maat('zij', [0, yv, 0], [0, ya + t, 0], 'h', 'onder', 0);
    b.infoRegel('Buitenmaat', `${W + 2 * ov} × ${Math.round(yB - yA)} × ${Math.round(Hf + 40)} mm`);
    b.infoRegel('Vakken', `${R} rijen, ${Math.round(hr)} mm hoog, ${D} mm diep`);
    b.stap('Zaag zijwanden (bovenkant 15° schuin), bodems, scheidingsplankjes, achterwand- en dakplanken.');
    b.stap('Schroef de bodems tussen de zijwanden (van buitenaf, voorboren), dan de scheidingsplankjes en de achterwand.');
    b.stap('Schroef het dak op de zijwanden; rond de overstekken af. Leg er een stuk dakleer over, vouw het rondom om de kopse kanten en nagel het vast.');
    b.stap('Vul de vakken en hang het hotel op aan een muur of paal (2 schroeven door de achterwand).');
  },
};

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [vogelhuisje, insectenhotel];
