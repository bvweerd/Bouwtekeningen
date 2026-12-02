// Koppelt een ontwerp + parameters aan model, lijsten, controle en kosten.
import { Bouwer } from './model.js';
import { grenzen, volume } from './kern/geo.js';
import { maakStuklijst, maakZaagplan, maakBevestigingslijst, maakAfwerking, maakKosten, parseVoorraad } from './lijsten.js';
import { controleer, verdubbelSchroeven, verbergSchroeven, lijmnaden } from './controle.js';
import { maakVerkoop } from './verkoop.js';

export function standaardParams(ontwerp) {
  return Object.fromEntries(ontwerp.parameters.map((p) => [p.id, p.standaard]));
}

/**
 * @param {import('./typen').Ontwerp} ontwerp
 * @param {Record<string, any>} params   instellingen (ontbrekende krijgen de standaardwaarde)
 * @param {import('./catalogus.js').Catalogus} cat
 * @param {object} [opties]
 * @param {string} [opties.voorraad]  tekst met eigen reststukken, bv. "45x95 1200, 800"
 * @param {any} [opties.verkoop]   {uurtarief, opslag, slijtage, efficientie} (zie verkoop.js)
 */
export function bereken(ontwerp, params, cat, opties = {}) {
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
  b.sluitOpbouw();
  b.verdubbeld = verdubbelSchroeven(b);                // regel: min. 2 schroeven per kruising bij brede planken (vangnet)
  b.verborgen = verbergSchroeven(b);                   // regel: geen schroefkoppen in zichtvlakken
  b.leidSamenstellingenAf();                           // deeltekeningen, na de correcties (met hun schroeven)
  b.lijmnaden = lijmnaden(b);                          // voor de tekeningen
  const stuklijst = maakStuklijst(b.delen);
  const zaagplan = maakZaagplan(stuklijst, cat, parseVoorraad(opties.voorraad));
  for (const s of zaagplan.secties) for (const pl of s.planken) if (pl.te_lang) b.melding('fout', `Stuk ${s.doorsnede} past niet in een koopbare lengte.`);
  const bevestiging = maakBevestigingslijst(b.bevestiging, cat, { lijm: b.lijm ?? 0, buiten: ontwerp.buiten, overig: b.overig });
  const afwerking = maakAfwerking(b.delen, cat, p.afwerking);
  const kosten = maakKosten({ zaagplan, bevestiging, afwerking });
  const res = { ontwerp, params: p, cat, model: b, stuklijst, zaagplan, bevestiging, afwerking, kosten, grenzen: grenzen(b.delen) };
  // gewicht: volume × dichtheid (vuren/grenen ~480 kg/m³, geïmpregneerd vochtig ~600)
  const dichtheid = (g) => (/tryck|trall/.test(g) ? 600 : 480);
  res.gewicht = b.delen.reduce((t, d) => {
    if (d.soort === 'bekleding') return t + (d.kg ?? 0);   // bekleding: eigen gewicht (shingles), wielen/kaarsen/haken verwaarloosbaar
    return t + volume(d) * 1e-9 * dichtheid(d.groep);
  }, 0);
  if (b.delen.length) b.infoRegel('Gewicht', `ca. ${Math.round(res.gewicht)} kg`);
  for (const k of b.kantelgevallen ?? []) {
    const G = (res.gewicht + (k.extraKg ?? 0)) * 9.81;
    const veiligheid = (G * k.armGewicht) / (k.P * k.armLast);
    if (veiligheid < 1) b.melding('fout', `Kantelgevaar bij ${k.naam}: het meubel (${Math.round(res.gewicht)} kg) kantelt. ${k.advies ?? 'Kleinere overstek of poten verder naar buiten.'}`);
    else if (veiligheid < 1.5) b.melding('let op', `Kantelen: ${k.naam} – veiligheid ${veiligheid.toFixed(2).replace('.', ',')} (gewenst ≥ 1,5).`);
  }
  res.controle = controleer(res);
  for (const m of res.controle.meldingen) b.melding(m.type, m.tekst);
  res.verkoop = maakVerkoop(res, opties.verkoop);
  return res;
}
