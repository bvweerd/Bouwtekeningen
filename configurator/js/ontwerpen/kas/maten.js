// Kas: vaste maten, doorsneden en de sterkteregels voor spant en kanaalplaat.
export const KLEM = { douglas: { lat: '22x45', tussen: '18x150', tt: 18 }, tryck: { lat: '28x45', tussen: '17x95', tt: 17 } };
export const SPANT = ['45x145', '45x170', '45x195'];
export { MAXL, kskr, past } from '../../bouwstenen/balk.js';
// kanaalplaat 16 mm: toelaatbare gelijkmatige last (kN/m²) bij een vrije overspanning (indicatief, tabel fabrikant)
const PLAATTABEL = [[500, 3.5], [600, 3.0], [800, 2.2], [1000, 1.5], [1200, 1.0]];
export const plaatMag = (L) => { for (let k = 1; k < PLAATTABEL.length; k++) { const [a1, q1] = PLAATTABEL[k - 1], [a2, q2] = PLAATTABEL[k]; if (L <= a2) return q1 + ((Math.max(L, a1) - a1) * (q2 - q1)) / (a2 - a1); } return 0.8; };
export const PLAAT = 16;                      // kanaalplaat
