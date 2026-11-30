// Presets van de tafelfamilie (zie tafel.js). Ideeën-nummers uit IDEEEN.md tussen haakjes.
import { maakTafel } from './tafel.js';

const zit = { P: 1000, naam: 'persoon van 100 kg' };

export const salontafel = maakTafel({ // #43
  id: 'salontafel', naam: 'Salontafel', sv: 'Soffbord', categorie: 'Woonkamer',
  beschrijving: 'Lage tafel voor bij de bank, met onderplank voor tijdschriften en spellen.',
  std: { lengte: 1100, breedte: 600, hoogte: 420, overstek: 25, poot: '70x70', zarge: '21x95', onderplank: true },
  bereik: { lengte: [700, 1600], breedte: [400, 900], hoogte: [300, 550] },
});

export const eettafel = maakTafel({ // #61
  id: 'eettafel', naam: 'Eettafel', sv: 'Matbord', categorie: 'Keuken & eetkamer',
  beschrijving: 'Robuuste eettafel met verlijmd blad van 45 mm constructiehout en een zware zarge.',
  std: { lengte: 1800, breedte: 900, hoogte: 750, overstek: 60, poot: '95x95', zarge: '45x95', bladType: 'verlijmd', bladDoorsnede: '45x145', bladRichting: 'lengte' },
  bereik: { lengte: [1000, 2700], breedte: [700, 1100], hoogte: [700, 780] },
  maxOverstek: 150, last: { P: 1000, naam: 'leunen / zitten op de rand' },
  info: (p, L) => [['Zitplaatsen', `${2 * Math.max(1, Math.floor((L - 200) / 600)) + (p.breedte >= 850 ? 2 : 0)} personen`]],
});

export const kindertafel = maakTafel({ // #76
  id: 'kindertafel', naam: 'Kindertafel', sv: 'Barnbord', categorie: 'Slaapkamer & kinderkamer',
  beschrijving: 'Lage tafel voor kinderen (3–8 jaar). Gebruik een kindvriendelijke afwerking (bv. hardwax-olie EN 71-3).',
  std: { lengte: 800, breedte: 550, hoogte: 500, overstek: 20, poot: '45x45', zarge: '21x69' },
  bereik: { lengte: [500, 1200], breedte: [400, 800], hoogte: [400, 600] },
  hoogteHint: '3–5 jaar ± 460, 6–8 jaar ± 550', last: { P: 500, naam: 'kind van 50 kg' },
});

export const bartafel = maakTafel({ // #17
  id: 'bartafel', naam: 'Bar-/statafel buiten', sv: 'Barbord utomhus', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Hoge statafel voor het terras, met onderplank als voetsteun of voor flessen.',
  std: { lengte: 1200, breedte: 600, hoogte: 1050, overstek: 40, poot: '70x70', zarge: '45x95', onderplank: true },
  bereik: { lengte: [600, 2000], breedte: [400, 800], hoogte: [900, 1150] },
  onderplankLabel: 'Onderplank (voetsteun)', onderplankHoogte: 300, last: { P: 800, naam: 'leunen met 80 kg' },
});

export const tuintafel = maakTafel({ // #4
  id: 'tuintafel', naam: 'Tuintafel', sv: 'Trädgårdsbord', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Losse tuintafel voor bij stoelen of banken, met een blad van terrasplanken met spleet.',
  std: { lengte: 1600, breedte: 800, hoogte: 740, overstek: 40, poot: '70x70', zarge: '45x95', bladType: 'planken', bladDoorsnede: '28x145', bladRichting: 'breedte' },
  bereik: { lengte: [900, 2600], breedte: [600, 1000], hoogte: [700, 780] },
  last: { P: 1000, naam: 'leunen / zitten op het blad' },
});

export const krukBinnen = maakTafel({ // #53
  id: 'kruk', naam: 'Kruk / opstapje', sv: 'Pall', categorie: 'Woonkamer',
  beschrijving: 'Stevige kruk om op te zitten of te staan (keuken, badkamer).', zitten: true,
  std: { lengte: 400, breedte: 300, hoogte: 450, overstek: 15, poot: '45x45', zarge: '21x69', bladDoorsnede: '21x95' },
  bereik: { lengte: [300, 600], breedte: [250, 450], hoogte: [200, 650] }, last: zit,
});

export const krukBuiten = maakTafel({ // #19
  id: 'krukbuiten', naam: 'Kruk / voetenbank buiten', sv: 'Pall utomhus', categorie: 'Tuin & terras', buiten: true, zitten: true,
  beschrijving: 'Krukje of voetenbank voor het terras, van terrasplanken.',
  std: { lengte: 500, breedte: 400, hoogte: 400, overstek: 20, poot: '45x45', zarge: '45x70', bladType: 'planken', bladDoorsnede: '28x120', bladRichting: 'lengte' },
  bereik: { lengte: [350, 800], breedte: [300, 600], hoogte: [250, 480] }, last: zit,
});

export const voetenbank = maakTafel({ // #54
  id: 'voetenbank', naam: 'Voetenbank', sv: 'Fotpall', categorie: 'Woonkamer', zitten: true,
  beschrijving: 'Lage voetenbank; eventueel met een los zitkussen erop.',
  std: { lengte: 550, breedte: 380, hoogte: 380, overstek: 15, poot: '45x45', zarge: '21x69', bladType: 'verlijmd', bladDoorsnede: '21x118', bladRichting: 'lengte' },
  bereik: { lengte: [350, 900], breedte: [300, 600], hoogte: [250, 450] }, last: zit,
});

export const bankZonderRug = maakTafel({ // #5
  id: 'tuinbankzonderrug', naam: 'Tuinbank zonder leuning', sv: 'Bänk utan ryggstöd', categorie: 'Tuin & terras', buiten: true, zitten: true,
  beschrijving: 'Eenvoudige bank zonder leuning, bv. bij een tuintafel of langs een muur.',
  std: { lengte: 1500, breedte: 445, hoogte: 440, overstek: 30, poot: '70x70', zarge: '45x95', bladType: 'planken', bladDoorsnede: '45x145', bladRichting: 'lengte' },
  bereik: { lengte: [800, 2400], breedte: [280, 450], hoogte: [400, 480] }, last: zit,
});

export const eetbank = maakTafel({ // #62
  id: 'eetbank', naam: 'Eetbank', sv: 'Matbänk', categorie: 'Keuken & eetkamer', zitten: true,
  beschrijving: 'Bank zonder leuning voor aan de eettafel: lengte ± tafellengte − 200 mm.',
  std: { lengte: 1600, breedte: 340, hoogte: 450, overstek: 25, poot: '70x70', zarge: '45x95', bladType: 'verlijmd', bladDoorsnede: '45x145', bladRichting: 'lengte' },
  bereik: { lengte: [800, 2500], breedte: [280, 420], hoogte: [420, 480] }, last: zit,
});

export const halbankje = maakTafel({ // #56
  id: 'halbankje', naam: 'Halbankje met schoenenrek', sv: 'Hallbänk med skohylla', categorie: 'Opbergen',
  beschrijving: 'Bankje in de hal om op te zitten bij het aantrekken van schoenen, met schoenenrek eronder.', zitten: true,
  std: { lengte: 900, breedte: 350, hoogte: 460, overstek: 15, poot: '45x45', zarge: '21x69', onderplank: true, bladDoorsnede: '21x118' },
  bereik: { lengte: [600, 1600], breedte: [280, 420], hoogte: [420, 500] }, onderplankLabel: 'Schoenenrek eronder', onderplankHoogte: 60, last: zit,
});

export const plantentafel = maakTafel({ // #52
  id: 'plantentafel', naam: 'Plantentafel binnen', sv: 'Blombord', categorie: 'Woonkamer',
  beschrijving: 'Hoge smalle tafel voor planten voor het raam. Afwerken met lak tegen waterkringen.',
  std: { lengte: 700, breedte: 350, hoogte: 700, overstek: 15, poot: '45x45', zarge: '21x69', onderplank: true, afwerking: 'lack' },
  bereik: { lengte: [400, 1400], breedte: [250, 500], hoogte: [500, 900] },
});

export const pottafel = maakTafel({ // #24
  id: 'pottafel', naam: 'Pottafel / planteringsbord', sv: 'Planteringsbord', categorie: 'Tuin & terras', buiten: true,
  beschrijving: 'Werktafel voor het oppotten van planten, op werkhoogte, met onderplank voor potten en zakken aarde.',
  std: { lengte: 1200, breedte: 600, hoogte: 900, overstek: 30, poot: '70x70', zarge: '45x95', onderplank: true, bladType: 'planken', bladDoorsnede: '28x120', bladRichting: 'breedte' },
  bereik: { lengte: [800, 2000], breedte: [450, 800], hoogte: [800, 1000] }, last: { P: 800, naam: 'zak aarde 40 kg ×2' },
});
