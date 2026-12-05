// Parameters die in veel ontwerpen terugkomen: één definitie, zodat labels, volgorde en groepen overal gelijk zijn.
//   getal('hoogte', 'Hoogte', 400, 1200, 750)          → schuifje in mm (groep Afmetingen, stap 10)
//   houtsoortParameter(HOUT_BUITEN)                     → keuze 'materiaal' (tabel: waarde → {label, groepen})
//   bevMatParameter('varmforzinkad')                    → keuze 'bevMat' (RVS A2 / C4 thermisch verzinkt [/ RVS A4])
//   afwerkingParameter('traolja')                       → keuze 'afwerking' (opties uit de catalogus)

/** Getal in mm (schuifje), standaard in de groep Afmetingen met stap 10. */
export const getal = (id, label, min, max, standaard, extra = {}) => ({ id, label, groep: 'Afmetingen', type: 'getal', eenheid: 'mm', min, max, stap: 10, standaard, ...extra });

/** Keuze uit doorsneden ('22x95' → label '22 × 95 mm'), standaard in de groep Materiaal. */
export const maatKeuze = (/** @type {string} */ id, /** @type {string} */ label, /** @type {string} */ standaard, /** @type {string[]} */ opties, groep = 'Materiaal') =>
  ({ id, label, groep, type: 'keuze', standaard, opties: opties.map((m) => ({ waarde: m, label: m.replace('x', ' × ') + ' mm' })) });

/** Houtsoorten voor buiten: geïmpregneerd of onbehandeld vuren (de groepen in volgorde van voorkeur). */
export const HOUT_BUITEN = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall'] },
  gran: { label: 'Onbehandeld vuren (verven/oliën)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};

/** Buiten met bekleding (ytterpanel): geïmpregneerd of onbehandeld, panel in beide (zandbak, spaljé, insectenhotel, kanorek). */
export const HOUT_BUITEN_PANEL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['konstruktionsvirke', 'panel', 'trall_gran', 'lakt'] },
};

/** Als HOUT_BUITEN_PANEL, maar onbehandeld ook met trall (palletbank, containerberging, kleine tafels, afkortzaagtafel). */
export const HOUT_BUITEN_TRALL = {
  tryck: { label: 'Geïmpregneerd (tryckimpregnerat)', groepen: ['tryckimpregnerat', 'trall', 'panel'] },
  gran: { label: 'Onbehandeld vuren (verven)', groepen: ['konstruktionsvirke', 'panel', 'trall', 'trall_gran', 'lakt'] },
};

/** Keuze van de houtsoort uit een tabel {waarde: {label, groepen}}; het ontwerp leest de groepen met tabel[p.materiaal]. */
export function houtsoortParameter(tabel = HOUT_BUITEN, standaard = 'tryck', extra = {}) {
  return { id: 'materiaal', label: 'Houtsoort', groep: 'Materiaal', type: 'keuze', standaard, opties: Object.entries(tabel).map(([waarde, m]) => ({ waarde, label: m.label })), ...extra };
}

/**
 * Materiaal van schroeven en bouten. De standaard staat bovenaan; `a4`: ook RVS A4 (kust); `rvs`: eigen label voor
 * RVS A2 (bv. de reden waarom het aanbevolen is).
 */
export function bevMatParameter(standaard = 'rvs_a2', { a4 = false, rvs = 'RVS A2' } = {}) {
  const opties = [{ waarde: 'rvs_a2', label: rvs }, ...(a4 ? [{ waarde: 'rvs_a4', label: 'RVS A4 (kust)' }] : []), { waarde: 'varmforzinkad', label: 'C4 / thermisch verzinkt' }];
  const i = opties.findIndex((o) => o.waarde === standaard);
  return { id: 'bevMat', label: 'Bevestiging', groep: 'Materiaal', type: 'keuze', standaard, opties: [opties[i], ...opties.filter((_, j) => j !== i)] };
}

/** Afwerking (olie, lak, beits …; de opties komen uit catalogus/afwerking_se.yaml). */
export const afwerkingParameter = (standaard = 'mobelolja', extra = {}) => ({ id: 'afwerking', label: 'Afwerking', groep: 'Materiaal', type: 'afwerking', standaard, ...extra });

/** Schroefsoort bij een lengte: houtschroef (buiten: trallskruv) tot 60 mm, daarboven konstruktionsskruv 5 of 6. */
export const schroefType = (L, buiten = false) => (L <= 60 ? (buiten ? 'trallskruv' : 'traskruv') : L <= 120 ? 'konstruktionsskruv5' : 'konstruktionsskruv6');

/** Sneeuwlast op de grond sk in kN/m² (kas, tunnelkas): waarde als tekst ('2.5'). */
export const sneeuwParameter = (standaard = '2.5') => ({ id: 'sneeuw', label: 'Sneeuwlast op de grond (sk)', groep: 'Belasting', type: 'keuze', standaard, opties: [{ waarde: '2.5', label: 'Värmland: Karlstad, Hagfors e.o. (2,5 kN/m²)' }, { waarde: '3.0', label: 'Värmland noord / hoger gelegen (3,0 kN/m²)' }, { waarde: '2.0', label: 'Zweden 2,0 kN/m²' }, { waarde: '1.5', label: 'Zweden zuid/kust (1,5 kN/m²)' }, { waarde: '0.7', label: 'Nederland / België (0,7 kN/m²)' }], hint: 'kaart van Boverket (EKS) – controleer bij je kommun' });

/** Ligging voor de wind: 'tuin' (qp 0,55 kN/m²) of 'open' (qp 0,75 kN/m²). */
/** Stuwdruk qp (kN/m²) per ligging. */
export const WIND_QP = { beschut: 0.4, tuin: 0.55, open: 0.75 };
/** Ligging (wind); met beschut ook 'beschut' (bos, dicht bebouwd rondom). */
export const windParameter = ({ beschut = false, standaard = 'tuin' } = {}) => ({ id: 'wind', label: 'Ligging (wind)', groep: 'Belasting', type: 'keuze', standaard, opties: [...(beschut ? [{ waarde: 'beschut', label: 'beschut: in het bos of rondom bebouwd (qp 0,40 kN/m²)' }] : []), { waarde: 'tuin', label: 'tuin, tussen bebouwing/bomen (qp 0,55 kN/m²)' }, { waarde: 'open', label: 'open veld of aan het water (qp 0,75 kN/m²)' }] });
