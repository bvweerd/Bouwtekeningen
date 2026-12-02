// Presets van rekken, stellingen en ladders (zie stelling.js en ladder.js).
import { maakStelling } from './stelling.js';
import { maakLadder } from './ladder.js';

export const voorraadstelling = maakStelling({ // #80
  id: 'voorraadstelling', naam: 'Voorraadstelling (schuur/kelder)', sv: 'Förrådshylla', categorie: 'Werkplaats',
  beschrijving: 'Stevige stelling voor dozen, verf en gereedschap. Middenframe bij brede stellingen.',
  std: { breedte: 1200, hoogte: 1800, diepte: 500, legborden: 5, plank: '22x145', staander: '45x70', onderste: 100 },
  bereik: { breedte: [500, 3000], hoogte: [600, 2400], diepte: [300, 700] }, lastPerM: 0.5, lastNaam: '50 kg per meter',
});

export const schoenenrekBuiten = maakStelling({ // #30
  id: 'laarzenrek', naam: 'Laarzen-/schoenenrek buiten', sv: 'Skohylla utomhus', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Laag rek bij de voordeur voor laarzen en schoenen; legborden met spleten zodat water wegloopt.',
  std: { breedte: 800, hoogte: 500, diepte: 300, legborden: 2, plank: '28x70', staander: '45x45', onderste: 60 },
  bereik: { breedte: [400, 1600], hoogte: [300, 900], diepte: [250, 400], legborden: 4 }, lastPerM: 0.1, lastNaam: 'laarzen',
});

export const haardhoutrek = maakStelling({ // #28
  id: 'haardhoutrek', naam: 'Haardhoutrek binnen', sv: 'Vedställ', categorie: 'Woonkamer',
  beschrijving: 'Rek naast de kachel voor haardhout: zijkanten met regels zodat er niets uitvalt, bovenblad voor aanmaakhout en lucifers.', zijRegels: true,
  std: { breedte: 600, hoogte: 900, diepte: 350, legborden: 2, plank: '21x95', staander: '45x45', onderste: 60, afwerking: 'mobelolja' },
  bereik: { breedte: [400, 1200], hoogte: [500, 1400], diepte: [250, 450], legborden: 3 }, lastPerM: 1.0, lastNaam: 'haardhout 100 kg/m',
});

export const houtrek = maakStelling({ // #82
  id: 'restenrek', naam: 'Rek voor restmateriaal', sv: 'Virkesställ', categorie: 'Werkplaats',
  beschrijving: 'Lange stelling voor planken en reststukken in de werkplaats.',
  std: { breedte: 2400, hoogte: 1500, diepte: 450, legborden: 4, plank: '45x95', staander: '45x95', onderste: 100 },
  bereik: { breedte: [1200, 3600], hoogte: [800, 2400], diepte: [300, 600] }, lastPerM: 1.0, lastNaam: 'hout 100 kg/m', maxVeld: 900,
});

export const ladderrek = maakLadder({ // #48
  id: 'ladderrek', naam: 'Ladderrek', sv: 'Stegehylla', categorie: 'Woonkamer', soort: 'legplank',
  beschrijving: 'Leunend rek tegen de muur, met legplanken die naar boven toe ondieper worden.',
  std: { hoogte: 1800, breedte: 600, hoek: 15, treden: 5, stijl: '45x70', plank: '21x118' },
  bereik: { hoogte: [1000, 2200], breedte: [400, 900] },
});

export const handdoekenladder = maakLadder({ // #88
  id: 'handdoekenladder', naam: 'Handdoekenladder', sv: 'Handdukssteg', categorie: 'Badkamer & sauna', soort: 'sport',
  beschrijving: 'Decoratieve ladder met sporten van rondhout voor handdoeken of dekens. Afwerken met lak (vocht).',
  std: { hoogte: 1700, breedte: 450, hoek: 10, treden: 5, stijl: '21x69' },
  bereik: { hoogte: [1000, 2000], breedte: [300, 700], treden: 8 },
});

export const plantentrap = maakLadder({ // #23
  id: 'plantentrap', naam: 'Plantentrap / etagère', sv: 'Blomtrappa', categorie: 'Tuin & terras', soort: 'legplank', buiten: true,
  beschrijving: 'Trapvormig rek tegen een muur of schutting voor potplanten; onderste legplank het diepst.',
  std: { hoogte: 1200, breedte: 800, hoek: 22, treden: 4, stijl: '45x95', plank: '28x120' },
  bereik: { hoogte: [800, 1800], breedte: [500, 1400], treden: 6 },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [voorraadstelling, schoenenrekBuiten, haardhoutrek, houtrek, ladderrek, handdoekenladder, plantentrap];
