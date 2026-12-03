// Palletbank: lage bank op een frame, met kussens.
import { HOUT_BUITEN_TRALL, afwerkingParameter, bevMatParameter, getal, houtsoortParameter } from '../bouwstenen/parameters.js';
import { kussenParameter, kussenRij } from '../bouwstenen/kussens.js';
import { gelijkePlanken, ripMaat } from '../bouwstenen/verdeel.js';

// ===================================================================== palletbank
export const palletbank = { // #14
  id: 'palletbank', naam: 'Palletbank (pallet-stijl)', sv: 'Pallsoffa', categorie: 'Tuin & terras', buiten: true, zitten: true,
  beschrijving: 'Loungebank in pallet-stijl, maar van nieuw geschaafd hout: gestapelde "pallets" als zitting en een staande pallet als rug. Met kussens erop.',
  parameters: [getal('lengte', 'Lengte', 1000, 2000, 1200), getal('diepte', 'Diepte zitting', 600, 900, 800), kussenParameter(), { id: 'lagen', label: 'Lagen (zithoogte)', groep: 'Afmetingen', type: 'getal', min: 1, max: 3, stap: 1, standaard: 2, hint: '± 140 mm per laag, + kussen' }, { id: 'rug', label: 'Rugleuning', groep: 'Afmetingen', type: 'vink', standaard: true }, houtsoortParameter(HOUT_BUITEN_TRALL), bevMatParameter('varmforzinkad'), afwerkingParameter('traolja')],
  groepen: (p) => HOUT_BUITEN_TRALL[p.materiaal].groepen,
  bouw(p, b) {
    const L = p.lengte, D = p.diepte, X = L / 2, ld = '22x95', reg = '45x95';
    const ns = 4, xs = Array.from({ length: ns }, (_, i) => -X + (i * (L - 45)) / (ns - 1));   // 4 liggers
    // met rug lopen de liggers achter door tot achter de rug: de rugliggers staan ernaast, met slotbouten
    const yAchter = p.rug ? D / 2 + 22 + 95 : D / 2;
    const pallet = (z0, label) => {
      for (const x0 of xs) b.blok({ naam: 'Ligger', doorsnede: reg, afschuin: { richting: [0, 0, -1], maat: 15 },  min: [x0, -D / 2, z0 + 22], max: [x0 + 45, yAchter, z0 + 117], opmerking: p.rug ? 'loopt achter door tot achter de rug; kopse kanten afronden' : 'kopse kanten afronden' });
      // onderdek: 3 planken in de lengte
      for (const y of [-D / 2, -47.5, D / 2 - 95]) {
        b.blok({ naam: 'Onderdekplank', doorsnede: ld, min: [-X, y, z0], max: [X, y + 95, z0 + 22] });
        for (const x0 of xs) b.schroef({ paar: true, pos: [x0 + 22.5, y + 47.5, z0], dir: [0, 0, 1], door: 22, ontvang: 95, inslag: 30, type: 'trallskruv', label: `onderdek–ligger (${label})` });
      }
      // bovendek: planken met spleet
      for (const [y0, y1] of gelijkePlanken(-D / 2, D / 2, 95, 25)) {
        b.blok({ naam: 'Dekplank', zicht: 'boven', doorsnede: ld, min: [-X, y0, z0 + 117], max: [X, y1, z0 + 139], rip: ripMaat(y1 - y0, 95), ripSneden: 1, opmerking: 'randen afronden' });
        for (const x0 of xs) b.schroef({ vanAchter: true, pos: [x0 + 22.5, (y0 + y1) / 2, z0 + 139], dir: [0, 0, -1], door: 22, ontvang: 95, inslag: 30, type: 'trallskruv', label: `dekplank–ligger (${label})` });
      }
    };
    for (let i = 0; i < p.lagen; i++) pallet(i * 139, `laag ${i + 1}`);
    const Hs = p.lagen * 139;
    for (let i = 1; i < p.lagen; i++) for (const x of [-X + 200, X - 200]) for (const sy of [1, -1]) b.hoekijzer({ c: [x, sy * 47.5, i * 139], nA: [0, 0, 1], nB: [0, sy, 0], been: [35, 20], toelichting: 'lagen aan elkaar (binnenkant)' });
    if (p.rug) {
      // staande pallet achter de zitting: liggers verticaal, dekplanken naar voren
      const ya = D / 2, Hr = Math.max(Hs + 400, 750);
      // rugliggers naast de liggers van de zitting (binnenkant), per laag 2 slotbouten M10 – geen hoekijzers
      const xr = xs.map((x0) => (x0 < 0 ? x0 + 45 : x0 - 45));
      for (const x0 of xr) b.blok({ naam: 'Rugligger', doorsnede: reg, min: [x0, ya + 22, 0], max: [x0 + 45, ya + 117, Hr], opmerking: 'naast de ligger van de zitting, gebout; bovenkant afronden' });
      for (const [i, x0] of xs.entries()) for (let l = 0; l < p.lagen; l++) for (const dz of [30, 65]) {
        const naarBinnen = x0 < 0 ? 1 : -1;
        b.bout({ pos: [naarBinnen > 0 ? x0 : x0 + 45, ya + 22 + 47.5, l * 139 + 22 + dz], dir: [naarBinnen, 0, 0], klem: 90, d: 10, label: 'ligger–rugligger' });
        void i;
      }
      // rugplanken boven de zitting (eronder vormen de liggerkoppen de achterkant)
      for (const [z0, z1] of gelijkePlanken(Hs, Hr, 95, 25)) {
        b.blok({ naam: 'Rugplank', zicht: 'voor', doorsnede: ld, min: [-X, ya, z0], max: [X, ya + 22, z1], rip: ripMaat(z1 - z0, 95), ripSneden: 1, opmerking: 'randen afronden' });
        for (const x0 of xr) b.schroef({ vanAchter: true, pos: [x0 + 22.5, ya, (z0 + z1) / 2], dir: [0, 1, 0], door: 22, ontvang: 95, inslag: 30, type: 'trallskruv', label: 'rugplank–rugligger' });
      }
      b.melding('info', `Rug ${Hr - Hs} mm boven de dekplanken; met een zitkussen van 10 cm en een rugkussen zit het als een loungebank.`);
      b.buiging({ naam: 'Rugplank (achterover leunen)', L: (L - 45) / (ns - 1), t: 22, w: 95, n: 2, P: 400 });
    }
    if (p.kussens && p.kussens !== 'geen') kussenRij(b, { merk: p.kussens, lengte: L, diepte: D - (p.rug ? 140 : 0), as: [1, 0, 0],
      zit: (u, v) => [-X + u, -D / 2 + v, Hs], ...(p.rug ? { nRug: [0, -1, 0], rug: (u, s2) => [-X + u, D / 2, Hs + s2] } : {}) });
    b.buiging({ naam: 'Dekplank (1 persoon)', L: (L - 45) / (ns - 1), t: 22, w: 95, n: 3, P: 1000 });
    b.maat('voor', [-X, 0, 0], [X, 0, 0], 'h', 'onder', 0);
    b.maat('voor', [-X, 0, 0], [-X, 0, Hs], 'v', 'links', 0);
    b.maat('zij', [0, -D / 2, 0], [0, D / 2 + (p.rug ? 117 : 0), 0], 'h', 'onder', 0);
    b.infoRegel('Zithoogte', `${Hs} mm + kussen`);
    b.stap('Zaag liggers en planken; rond alle randen en kopse kanten af (dat maakt het verschil met een echte pallet).');
    b.stap(`Bouw ${p.lagen} "pallets": onderdek, 4 liggers op hun kant, bovendek met 25 mm spleet.`);
    b.stap('Stapel de lagen en zet ze aan de binnenkant aan elkaar met kleine hoekijzers (onzichtbaar). Werk af en leg er kussens op.');
    if (p.rug) b.stap('Zet de rugliggers rechtop naast de achter doorlopende liggers van de zitting en bout ze vast (2 slotbouten M10 per laag). Schroef de rugplanken van voren op de rugliggers, boven de zitting.');
  },
};

export default palletbank;
