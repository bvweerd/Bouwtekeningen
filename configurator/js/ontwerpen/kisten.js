// Presets van de kistfamilie (zie kist.js).
import { maakKist } from './kist.js';

export const kussenkist = maakKist({ // #25
  id: 'kussenkist', naam: 'Kussenkist / tuinkist', sv: 'Dynbox', categorie: 'Tuin & terras', buiten: true, zitten: true,
  beschrijving: 'Opbergkist voor tuinkussens; het deksel is sterk genoeg om op te zitten. Bodem met spleten voor ventilatie.',
  std: { lengte: 1200, breedte: 600, hoogte: 600, plank: '28x120', grepen: 'greep' },
  bereik: { lengte: [600, 2000], breedte: [400, 800], hoogte: [300, 800] },
});

export const speelgoedkist = maakKist({ // #75
  id: 'speelgoedkist', naam: 'Speelgoedkist', sv: 'Leksakslåda', categorie: 'Slaapkamer & kinderkamer',
  beschrijving: 'Speelgoedkist met deksel, ook als bankje te gebruiken.', zitten: true,
  std: { lengte: 800, breedte: 450, hoogte: 450, plank: '21x118', grepen: 'handgat' },
  bereik: { lengte: [500, 1200], breedte: [300, 600], hoogte: [250, 600] },
  veiligheid: 'Kinderen: monteer een deksel-rem (lockstöd / soft-close) zodat het deksel niet op vingers valt, en laat een kier of boor ventilatiegaten.',
});

export const houtkist = maakKist({ // #27-klein / #84
  id: 'opbergkist', naam: 'Opbergkist (schuur/terras)', sv: 'Förvaringslåda', categorie: 'Opbergen', buiten: true,
  beschrijving: 'Eenvoudige kist voor haardhout, speelgoed buiten of gereedschap.',
  std: { lengte: 900, breedte: 500, hoogte: 500, plank: '22x95', grepen: 'greep' },
  bereik: { lengte: [400, 1600], breedte: [300, 800], hoogte: [200, 800] },
});

export const opbergbank = maakKist({ // #16
  id: 'opbergbank', naam: 'Bank met opbergruimte', sv: 'Förvaringsbänk', categorie: 'Tuin & terras', buiten: true, zitten: true,
  beschrijving: 'Zitbank op zithoogte met klepdeksel: kussens en tuinspullen eronder. Tegen een muur zetten en kussens erop als rugleuning.',
  std: { lengte: 1400, breedte: 450, hoogte: 450, plank: '28x120', grepen: 'geen' },
  bereik: { lengte: [800, 2000], breedte: [380, 550], hoogte: [400, 480] },
});

export const opbergkistje = maakKist({ // #68
  id: 'opbergkistje', naam: 'Opbergkistje / broodtrommel', sv: 'Förvaringslåda / brödlåda', categorie: 'Keuken & eetkamer',
  beschrijving: 'Klein kistje met klepdeksel voor brood, sjaals of speelgoed. Geschaafd grenen.',
  std: { lengte: 450, breedte: 320, hoogte: 240, plank: '21x118', grepen: 'handgat' },
  bereik: { lengte: [360, 700], breedte: [300, 450], hoogte: [200, 400] },
});

/** De ontwerpen in dit bestand (voor het register in index.js). */
export const ontwerpen = [kussenkist, speelgoedkist, houtkist, opbergbank, opbergkistje];
