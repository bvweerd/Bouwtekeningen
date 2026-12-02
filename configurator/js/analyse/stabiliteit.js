// Stabiliteit na de opbouw: gewicht van het meubel en de kantelgevallen die het ontwerp met b.kantel() opgaf.
import { volume } from '../kern/geo.js';
import { isHout, alleVormen } from '../kern/model.js';

/**
 * Gewicht in kg: hout en plaat als volume × dichtheid uit de catalogus; bekleding met haar eigen gewicht (shingles,
 * glas, kussens), ijzerwaren verwaarloosbaar.
 * @param {import('../kern/model.js').Bouwer} model
 */
export function gewicht(model) {
  return alleVormen(model).reduce((t, d) => (isHout(d) ? t + volume(d) * 1e-9 * model.cat.dichtheid(d.groep) : t + (d.kg ?? 0)), 0);
}

/**
 * Kantelgevallen toetsen: G · armGewicht ≥ 1,5 · P · armLast. Meldt een fout onder 1 en een waarschuwing onder 1,5.
 * @param {import('../kern/model.js').Bouwer} model
 * @param {number} kg  gewicht van het meubel
 */
export function toetsKantelen(model, kg) {
  for (const k of model.kantelgevallen ?? []) {
    const G = (kg + (k.extraKg ?? 0)) * 9.81;
    const veiligheid = (G * k.armGewicht) / (k.P * k.armLast);
    if (veiligheid < 1) model.melding('fout', `Kantelgevaar bij ${k.naam}: het meubel (${Math.round(kg)} kg) kantelt. ${k.advies ?? 'Kleinere overstek of poten verder naar buiten.'}`, 'stabiliteit.kantelen');
    else if (veiligheid < 1.5) model.melding('let op', `Kantelen: ${k.naam} – veiligheid ${veiligheid.toFixed(2).replace('.', ',')} (gewenst ≥ 1,5).`, 'stabiliteit.kantelen');
  }
}
