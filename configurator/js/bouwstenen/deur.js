// Deuren voor schuren, bergingen en kassen (zie de guards in CLAUDE.md: berghokdeur-, berghok-scharnier-,
// schuine-verbinding- en rabat-les):
//  - kaderdeur:    staande planken met een kader van planken (stijlen over de volle hoogte, regels ertussen,
//                  schoren van hoek tot hoek), van binnenuit geschroefd; T-scharnieren op elke regel.
//  - raamwerkdeur: raamwerk van regels (stijlen, drie regels, Z-schoren) waar de bekleding op komt (rabat,
//                  kanaalplaat); paumelles op de kant van de deurstijl doet het ontwerp.
// Beide werken in een assenstelsel A (assen in basis.js): u langs de breedte, v de diepte (naar binnen), z omhoog.
// Greep, sluiting en grendels verschillen per ontwerp en blijven daar; de bouwsteen geeft de maten terug.
import { parseMaat } from '../kern/catalogus.js';
import { assen } from './basis.js';
import { schoor } from './schoor.js';

/**
 * Kaderdeur (Z-deur met kader): planken van v − t tot v (t = dikte van `maat`), het kader ervóór (kader 'buiten',
 * zichtbaar, v − 2t … v − t) of erachter ('binnen', v … v + t).
 *   u0/u1, z0/z1: het blad (planken); planken: [[u0, u1], …] de verdeling (de laatste gerept als hij smaller is)
 *   kaderU / kaderZ: omvang van het kader (standaard het blad; 'binnen' vaak kleiner, vrij van aanslagen en vloer)
 *   ks: breedte van stijlen en regels; boven 1600 mm kaderhoogte komt er een middenregel (drie scharnieren)
 *   scharnierLinks: scharnierkant (de schoor loopt van onder aan de scharnierkant naar boven aan de slotkant)
 *   scharnier: T-scharnieren op elke regel (lang blad over stijl en regel); toelichting voor de bestellijst
 * Geeft { zK (onderkant van elke regel), ks, xi0, xi1 (binnenkant stijlen), yF (voorvlak voor beslag), yk } terug.
 */
export function kaderdeur(A, {
  u0: xa, u1: xb, z0: zD0, z1: zD1, v: yv, maat, planken, plankNaam = 'Deurplank', kader = 'buiten',
  kaderU = [xa, xb], kaderZ = [zD0, zD1], ks = 95, scharnierLinks = true, scharnier = true, scharnierToelichting,
}) {
  const b = A.b, { t, w } = parseMaat(maat), kBinnen = kader === 'binnen', pl = plankNaam.toLowerCase();
  for (const [x0, x1] of planken) A.blok(plankNaam, maat, [x0, yv - t, zD0], [x1, yv, zD1], { rip: x1 - x0 < w - 0.01 ? x1 - x0 : undefined, ripSneden: 1 });
  const [kx0, kx1] = kaderU, [kz0, kz1] = kaderZ;
  const yk = kBinnen ? yv : yv - 2 * t, xi0 = kx0 + ks, xi1 = kx1 - ks, yF = kBinnen ? yv - t : yk;   // yF: voorvlak voor het beslag
  const ySchroef = kBinnen ? yv + t : yv, wat = kBinnen ? `kader–${pl} (van binnen)` : `${pl}–kader (van binnen)`;
  const hoog = kz1 - kz0 > 1600;
  const zK = hoog ? [kz0, Math.round((kz0 + kz1 - ks) / 2), kz1 - ks] : [kz0, kz1 - ks];
  const schroef = (u, z, inslag, label) => b.schroef({ paar: true, pos: A.p(u, ySchroef, z), dir: A.d(0, -1, 0), door: t, ontvang: t, inslag, type: 'traskruv', label });
  // kader door elke plank vastzetten: twee schroeven per kruising waar de plank breed genoeg is
  const vastDoorPlanken = (lo0, hi0, zs) => {
    for (const [x0, x1] of planken) {
      const lo = Math.max(x0, lo0) + 12, hi = Math.min(x1, hi0) - 12;
      if (hi >= lo) for (const z of zs) for (const xm of hi - lo >= 30 ? [lo + 5, hi - 5] : [(lo + hi) / 2]) schroef(xm, z, 13, wat);
    }
  };
  for (const [x0, x1] of [[kx0, xi0], [xi1, kx1]]) {
    A.blok('Deurstijl', maat, [x0, yk, kz0], [x1, yk + t, kz1], { opmerking: 'kader: over de volle hoogte, randen afronden' });
    const n = Math.max(2, Math.ceil((kz1 - kz0 - 200) / 450) + 1);
    vastDoorPlanken(x0, x1, Array.from({ length: n }, (_, i) => kz0 + 120 + (i * (kz1 - kz0 - 240)) / (n - 1)));
  }
  for (const z of zK) {
    A.blok('Deurregel', maat, [xi0, yk, z], [xi1, yk + t, z + ks], { opmerking: 'kader: tussen de stijlen, randen afronden' });
    vastDoorPlanken(xi0, xi1, [z + ks / 2]);
  }
  // schoren: elk van onder aan de scharnierkant naar boven aan de slotkant (drukstaaf), in de hoeken van het vak
  const xl = scharnierLinks ? xi0 : xi1, xr = scharnierLinks ? xi1 : xi0;
  for (let i = 0; i + 1 < zK.length; i++) {
    const z0 = zK[i] + ks, z1 = zK[i + 1];
    const { hart } = schoor(A, { naam: 'Deurschoor', maat, u0: xl, v0: z0, u1: xr, v1: z1, vlak: yk, opmerking: 'elk eind twee zaagsneden: langs de regel en langs de stijl – past precies in de hoek' });
    // van binnenuit door elke plank in de schoor
    for (const [x0, x1] of planken) {
      const mg = Math.min(70, Math.abs(xr - xl) / 3), xm = Math.min(Math.max((x0 + x1) / 2, Math.min(xl, xr) + mg), Math.max(xl, xr) - mg), zc = hart(xm);
      if (xm > x0 + 10 && xm < x1 - 10) for (const dz of [-22, 22]) b.schroef({ pos: A.p(xm, ySchroef, zc + dz), dir: A.d(0, -1, 0), door: t, ontvang: t, inslag: kBinnen ? 13 : 16, type: 'traskruv', label: kBinnen ? `schoor–${pl} (van binnen)` : `${pl}–schoor (van binnen)` });
    }
  }
  // T-scharnieren op elke regel: lang blad over stijl en regel, kort blad op de vaste stijl naast de deur
  if (scharnier) {
    const xe = scharnierLinks ? xa : xb, sgn = scharnierLinks ? 1 : -1;
    for (const z of zK) b.beslag({ id: 'tgangjarn', pos: A.p(xe + sgn * 150, yF, z + ks / 2), n: A.d(0, -1, 0), as: A.d(1, 0, 0), draaias: A.d(0, 0, 1), pen: A.p(xe, yF, z + ks / 2), maat: [300, 40, 3], label: 'T-scharnier', toelichting: scharnierToelichting ?? (hoog ? 'op de drie regels, op stijl of tussenstijl' : 'op de regels, op stijl of tussenstijl') });
  }
  return { zK, ks, xi0, xi1, yF, yk, hoog };
}

/**
 * Raamwerkdeur: deurstijlen over de volle hoogte, drie regels ertussen (onder, midden, boven) met twee schroeven
 * + lijm per kruising, en in elk vak een Z-schoor van onder aan de scharnierkant naar boven aan de slotkant, aan
 * beide uiteinden met twee schroeven door de stijl (halverwege het contactvlak, ook bij een vlakke schoor). De bekleding (rabat, kanaalplaat) doet het ontwerp.
 *   u0/u1, z0/z1: het blad; v: achterkant van het raamwerk (het raamwerk ligt van v tot v + t); maat: '45x70' …
 * Geeft { regels: [[z0, z1], …], w (breedte stijl/regel), t } terug (de scharnieren horen ter hoogte van de regels).
 */
export function raamwerkdeur(A, { u0: ua, u1: ub, z0, z1, v = 0, maat, scharnierLinks = true }) {
  const b = A.b, { t, w } = parseMaat(maat), db = ub - ua, vm = v + t / 2;
  for (const [a, c] of [[ua, ua + w], [ub - w, ub]]) A.blok('Deurstijl', maat, [a, v, z0], [c, v + t, z1]);
  const zm = Math.round((z0 + z1) / 2 - w / 2);
  const regels = [[z0, z0 + w], [zm, zm + w], [z1 - w, z1]];
  for (const [a, c] of regels) {
    A.blok('Deurregel', maat, [ua + w, v, a], [ub - w, v + t, c], { opmerking: 'over de volle breedte tussen de deurstijlen' });
    for (const [s, d] of [[ua, 1], [ub, -1]]) b.schroef({ paar: true, pos: A.p(s, vm, (a + c) / 2), dir: A.d(d, 0, 0), door: w, ontvang: db - 2 * w, inslag: 60, type: 'konstruktionsskruv6', label: 'deurstijl–deurregel (+ lijm)' });
    b.lijmen(2);
  }
  const xl = scharnierLinks ? ua + w : ub - w, xr = scharnierLinks ? ub - w : ua + w;
  for (let j = 0; j + 1 < regels.length; j++) {
    schoor(A, { naam: 'Deurschoor', maat, u0: xl, v0: regels[j][1], u1: xr, v1: regels[j + 1][0], vlak: v });
    // de schoor ligt tegen de stijl over (w/2)/cos φ boven de regel: de schroef in het midden daarvan
    const phi = Math.atan2(regels[j + 1][0] - regels[j][1], Math.abs(xr - xl)), dz = (w / 4) / Math.cos(phi);
    const zc1 = regels[j][1] + dz, zc2 = regels[j + 1][0] - dz;
    b.schroef({ paar: true, pos: A.p(scharnierLinks ? ua : ub, vm, zc1), dir: A.d(scharnierLinks ? 1 : -1, 0, 0), door: w, ontvang: 60, inslag: 50, type: 'konstruktionsskruv6', label: 'deurstijl–schoor' });
    b.schroef({ paar: true, pos: A.p(scharnierLinks ? ub : ua, vm, zc2), dir: A.d(scharnierLinks ? -1 : 1, 0, 0), door: w, ontvang: 60, inslag: 50, type: 'konstruktionsskruv6', label: 'deurstijl–schoor' });
  }
  return { regels, w, t };
}

export { assen };
