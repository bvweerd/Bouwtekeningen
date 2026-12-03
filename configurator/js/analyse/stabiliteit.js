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

// Scharnierschroeven per blad (aantal × Ø × lengte); rekenwaarde uittrekken f_ax,d ≈ 3 N/mm² × d × l (vuren,
// permanente last: f_ax,k ± 10 × k_mod 0,6 / γ_M 1,3 en wat reserve voor schroeven dicht bij de kopse kant).
const SCHARNIER_SCHROEVEN = {
  gangjarn75: { n: 3, d: 3.5, l: 16, extra: 100 },          // meubeldeur 21 mm: korte schroefjes; 10 kg aan de open deur
  fonstergangjarn: { n: 3, d: 4, l: 30, extra: 0 },          // raam: alleen eigen gewicht
  dorrgangjarn: { n: 4, d: 4, l: 40, extra: 400 },           // gebouwdeur: EN 1192 klasse 1, 40 kg aan de vrije hoek
  tgangjarn: { n: 4, d: 5, l: 40, extra: 400 },
};
const FAX = 3;

/**
 * Uitzakken van deuren en ramen (scharnieren met een verticale draaias): het blad hangt aan het bovenste scharnier,
 * dat naar buiten getrokken wordt met H = G · e / a (e = afstand zwaartepunt–draaias, a = afstand tussen het hoogste en
 * het laagste scharnier); het onderste drukt. Aan de vrije hoek komt er een last bij (gebouwdeur 40 kg, EN 1192
 * klasse 1: iemand hangt aan de open deur; meubeldeur 10 kg; raam niets). Getoetst tegen het uittrekken van de schroeven van het bovenste scharnier.
 * Het blad = de samenstelling waarin de scharnieren gezet zijn (deur, raam).
 * @param {import('../kern/model.js').Bouwer} model
 */
export function toetsScharnieren(model) {
  const groepen = new Map();
  for (const s of model.beslagen ?? []) {
    if (!s.draaias || Math.abs(s.draaias[2]) < 0.95 || !SCHARNIER_SCHROEVEN[s.id]) continue;
    const sam = s.blad ?? s.deel.samenstelling?.at(-1);   // blad: samenstelling van het blad als het scharnier erbuiten gezet is
    if (sam == null) continue;
    (groepen.get(s.groep) ?? groepen.set(s.groep, { sam, lijst: [] }).get(s.groep)).lijst.push(s);
  }
  const uit = [];
  for (const { sam, lijst } of groepen.values()) {
    if (lijst.length < 2) continue;
    const vormen = alleVormen(model).filter((d) => d.samenstelling?.includes(sam) && !d.beslag);
    let m = 0, mx = 0, my = 0, xmax = 0;
    const pen = lijst[0].pen;
    const afstand = (p) => { const v = [p[0] - pen[0], p[1] - pen[1]]; return Math.hypot(v[0], v[1]); };
    for (const d of vormen) {
      const kg = isHout(d) ? volume(d) * 1e-9 * model.cat.dichtheid(d.groep) : d.kg ?? 0;
      const pts = [...d.onder, ...d.boven], c = [0, 1].map((i) => pts.reduce((t, p) => t + p[i], 0) / pts.length);
      m += kg; mx += kg * c[0]; my += kg * c[1];
      for (const p of pts) xmax = Math.max(xmax, afstand(p));
    }
    if (!(m > 0)) continue;
    const e = afstand([mx / m, my / m, 0]), zs = lijst.map((s) => s.pos[2]), a = Math.max(...zs) - Math.min(...zs);
    if (a < 50) continue;
    const deur = lijst[0].id !== 'fonstergangjarn';
    const sch = SCHARNIER_SCHROEVEN[lijst[0].id], extra = sch.extra, Rd = sch.n * FAX * sch.d * sch.l;
    const H = (1.35 * m * 9.81 * e + 1.5 * extra * xmax) / a;
    const naam = model.bouwGroepen?.find((g) => g.id === sam)?.naam ?? (deur ? 'deur' : 'raam');
    const r = { naam, kg: m, e, a, breed: xmax, extra, H, Rd, schroeven: `${sch.n} × ${sch.d} × ${sch.l}`, deur, ok: H <= Rd };
    uit.push(r);
    const tekst = `${deur ? 'Deur' : 'Raam'} (${Math.round(m)} kg, ${Math.round(xmax)} breed, scharnieren ${Math.round(a)} uit elkaar)`;
    if (H > Rd) model.melding('fout', `Uitzakken: ${tekst} trekt met ${Math.round(H)} N aan het bovenste scharnier, de schroeven (${sch.n} × ${sch.d} × ${sch.l}) houden ${Math.round(Rd)} N. Kies smallere deuren (meer kolommen of vakken), zet de scharnieren verder uit elkaar of neem zwaardere scharnieren.`, 'sterkte.scharnier');
    else if (H > 0.8 * Rd) model.melding('let op', `Uitzakken: ${tekst} belast het bovenste scharnier tot ${Math.round((100 * H) / Rd)} % – gebruik de langste schroeven die bij het scharnier passen.`, 'sterkte.scharnier');
  }
  if (uit.length) model.scharnierToets = uit;
}
