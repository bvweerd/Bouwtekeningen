// Standaardkussens bij banken: een rij zitkussens (+ rugkussens) in 3D en in de bestellijst.
// Werkt met een afbeelding van lokale coördinaten naar de wereld, zodat ook gedraaide zitvlakken
// (hoekbank) en schuine ruggen (tuinbank, schommelbank) kunnen.
import { norm } from '../kern/geo.js';

export const MERKEN = {
  ikea: { naam: 'IKEA FRÖSÖN/DUVHOLMEN', zit: [620, 620, 100], rug: [620, 440, 140], idZit: 'ikea_zitkussen', idRug: 'ikea_rugkussen' },
};

export const kussenParameter = (standaard = 'geen') => ({
  id: 'kussens', label: 'Kussens', groep: 'Afmetingen', type: 'keuze', standaard,
  opties: [{ waarde: 'geen', label: 'geen' }, ...Object.entries(MERKEN).map(([waarde, m]) => ({ waarde, label: `${m.naam} ${m.zit[0] / 10} × ${m.zit[1] / 10} (+ rug ${m.rug[0] / 10} × ${m.rug[1] / 10})` }))],
});

/**
 * Rij kussens langs een zitting.
 *   lengte: beschikbare lengte (mm) langs u · diepte: beschikbare zitdiepte vanaf de voorkant
 *   zit(u, v): wereldpunt op de bovenkant zitting (u langs de bank vanaf het begin, v vanaf de voorkant naar achter)
 *   rug(u, s): wereldpunt op de voorkant van de rug, s langs de rug omhoog vanaf de zitting (optioneel)
 *   nRug: normaal van de rug naar voren (wereld) · as: lengterichting (wereld)
 * Geeft het aantal kussens terug.
 */
export function kussenRij(b, { merk = 'ikea', lengte, diepte, zit, rug = null, nRug = null, as, label = '' }) {
  const m = MERKEN[merk];
  if (!m) return 0;
  // kussens mogen samen 40 mm breder zijn dan de zitting (ze drukken iets in); dan worden ze 1–2 cm smaller getekend
  const [kb0, kd, kh] = m.zit, n = Math.floor((lengte + 40) / kb0);
  if (n < 1) return 0;
  const kb = Math.min(kb0, (lengte - 4) / n);
  if (diepte < kd - 40) b.melding('let op', `Zitting ${Math.round(diepte)} mm diep: de kussens van ${kd / 10} cm steken ${Math.round(kd - diepte)} mm voor uit.`);
  const u0 = (lengte - n * kb) / 2, d = Math.min(kd, Math.max(diepte, kd - 40));
  for (let i = 0; i < n; i++) {
    const a = u0 + i * kb + 3, c = a + kb - 6;
    b.bekleding({ naam: 'Zitkussen', poly: [zit(a, 0), zit(c, 0), zit(c, d), zit(a, d)], n: [0, 0, 1], as, t: kh, kleur: '#c9c1ad', kg: 1.5 });
    if (rug) {
      const s0 = kh + 20, s1 = s0 + m.rug[1];
      b.bekleding({ naam: 'Rugkussen', poly: [rug(a, s0), rug(c, s0), rug(c, s1), rug(a, s1)], n: norm(nRug), as, t: m.rug[2], kleur: '#bfb7a2', kg: 1.0 });
    }
  }
  b.artikel(m.idZit, n, `${m.naam}${label ? ' – ' + label : ''}`);
  if (rug) b.artikel(m.idRug, n, `${m.naam}${label ? ' – ' + label : ''}`);
  return n;
}
