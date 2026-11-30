// Koppelt een ontwerp + parameters aan model, lijsten en kosten.
import { Bouwer, grenzen } from './model.js';
import { maakStuklijst, maakZaagplan, maakBevestigingslijst, maakAfwerking, maakKosten } from './lijsten.js';

export function standaardParams(ontwerp) {
  return Object.fromEntries(ontwerp.parameters.map((p) => [p.id, p.standaard]));
}

export function bereken(ontwerp, params, cat) {
  const p = { ...standaardParams(ontwerp), ...params };
  const b = new Bouwer(cat, {
    groepen: ontwerp.groepen(p),
    bevMat: p.bevMat ?? ontwerp.bevMat?.(p) ?? 'rvs_a2',
  });
  try {
    ontwerp.bouw(p, b);
  } catch (e) {
    b.melding('fout', `Ontwerp kon niet worden opgebouwd: ${e.message}`);
    console.error(e);
  }
  const stuklijst = maakStuklijst(b.delen);
  const zaagplan = maakZaagplan(stuklijst, cat);
  for (const s of zaagplan.secties) for (const pl of s.planken) if (pl.te_lang) b.melding('fout', `Stuk ${s.doorsnede} past niet in een standaardlengte.`);
  const bevestiging = maakBevestigingslijst(b.bevestiging, cat, { lijm: b.lijm ?? 0, buiten: ontwerp.buiten });
  const afwerking = maakAfwerking(b.delen, cat, p.afwerking);
  const kosten = maakKosten({ zaagplan, bevestiging, afwerking });
  return { ontwerp, params: p, cat, model: b, stuklijst, zaagplan, bevestiging, afwerking, kosten, grenzen: grenzen(b.delen) };
}
