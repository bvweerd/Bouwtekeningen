// Frames: regels tussen poten (zitframe, onderstel, bodemregels) en een lattenbodem met spleten.
//  - regel:       horizontale regel als blok, per eind schroeven door de poot/regel ervoor in de kopse kant;
//  - lattenbodem: latten naast elkaar op twee (of meer) regels, van boven op elke regel geschroefd.
import { parseMaat } from '../kern/catalogus.js';
import { verdeelPlanken } from './verdeel.js';

/**
 * Regel langs u of v (lokaal assenstelsel A uit basis.js) van van = [u, v, z] tot tot = [u, v, z]. Per eind een rij
 * schroeven op de hoogtes zs, midden op de regel: `eindes` = [[a, richting], …] met a de buitenkant van het stuk
 * waar de schroef doorheen gaat (langs de regel) en richting ±1 naar de regel toe; door = dikte van dat stuk.
 *   regel(A, { naam: 'Langsregel', maat: '45x95', van: [70, 0, 305], tot: [1130, 45, 400], langs: 'u',
 *              eindes: [[0, 1], [1200, -1]], door: 70, zs: [328, 376], label: 'poot–langsregel' })
 */
export function regel(A, { naam, maat, van, tot, langs = 'u', eindes = [], door, zs, ontvang = 300, inslag = 60, type = 'konstruktionsskruv6', label, extra = {} }) {
  const d = A.blok(naam, maat, van, tot, extra);
  const i = langs === 'u' ? 1 : 0, mid = (van[i] + tot[i]) / 2;
  for (const [a, r] of eindes) for (const z of zs) {
    A.schroef(langs === 'u' ? [a, mid, z] : [mid, a, z], langs === 'u' ? [r, 0, 0] : [0, r, 0], { door, ontvang, inslag, type, label });
  }
  return d;
}

/**
 * Lattenbodem (opslagvak, kist): latten naast elkaar langs u over [a0, a1] (volle latten, de laatste gerept; spleet
 * voor afwatering), elk over v = [v0, v1], onderkant in z. Elke lat wordt van boven op elke regel geschroefd
 * (regels = v van het midden van elke regel): 2 schroeven naast elkaar als de lat ≥ 70 breed is (perRegel 2), anders 1.
 * Geeft de latten terug.
 */
export function lattenbodem(A, { naam = 'Bodemlat', maat, u: [a0, a1], v: [v0, v1], z, spleet = 15, regels, perRegel = 2, ontvang = 45, inslag = 25, type = 'konstruktionsskruv5', label }) {
  const { t, w } = parseMaat(maat);
  return verdeelPlanken(a0, a1, w, spleet).map((q) => {
    const d = A.blok(naam, maat, [q.a0, v0, z], [q.a1, v1, z + t], { rip: q.rip, ripSneden: 1 });
    const um = (q.a0 + q.a1) / 2, b = q.a1 - q.a0, dus = perRegel > 1 && b >= 70 ? [-b / 4, b / 4] : [0];
    for (const vv of regels) for (const du of dus) A.schroef([um + du, vv, z + t], [0, 0, -1], { door: t, ontvang, inslag, type, label });
    return d;
  });
}
