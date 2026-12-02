// Overkapping: vaste maten, doorsneden en de sterkteregels voor balklaag en ringbalk.
export const P = 150;                         // staander 150 × 150
export const RB = '70x200', RBT = 70, RBH = 200;
export const REGEL = '45x75';
export const RABAT = '25x195', RAB_W = 175, RAB_DIK = 25, RAB_WIG = 14;   // 25/11: 14 mm wig over de werkende breedte
export const BESCHOT = '18x150';
export const KORBEEL = '50x150';
export const SIER = '25x82';
export const BALKEN = ['50x150', '50x175', '50x200', '50x225'];
export const MAXL = 5390;   // langste koopbare lengte 5400 min afkortverlies
const E = 9000, FMD = 12;
export const kskr = (L) => (L <= 120 ? 'konstruktionsskruv5' : L <= 200 ? 'konstruktionsskruv6' : 'konstruktionsskruv8');

/** Puntlast-equivalent van een gelijkmatige last zoals b.buiging hem rekent: past de doorsnede? */
export function past(t, w, L, q) {
  const Pq = 0.625 * q * L, M = (Pq * L) / 4, sig = (1.5 * M) / ((w * t * t) / 6);
  const d = (Pq * L ** 3) / (48 * E * ((w * t ** 3) / 12));
  return sig <= FMD && d <= Math.max(2, L / 200);
}
/** Grootste veld voor een balk (t hoog, w breed) bij lijnlast q (N/mm). */
export function maxVeld(t, w, q) {
  let L = 600;
  while (L < 8000 && past(t, w, L + 50, q)) L += 50;
  return L;
}
