// Overkapping: indeling (berging, L-vleugel), sterkte van de balklaag en de posities van de staanders.
// Alles komt in één object `c` dat de andere bouwdelen lezen en aanvullen.
import { P, RBT, RBH, BALKEN, past, maxVeld } from './maten.js';

/** Berging: breedte begrensd zodat er een open deel overblijft. */
function bergingVorm(p, b, L) {
  if (p.schuur === 'geen') return null;
  let Bs = p.schuurBreedte;
  if (L - Bs < 1800) { Bs = L - 1800; b.aangepast(`Berging ${p.schuurBreedte} mm laat te weinig open overkapping over: berging ${Bs} mm breed gemaakt (open deel ≥ 1800 mm).`); }
  if (Bs < 1200) { b.aangepast('Geen berging: de overkapping is te kort voor een berging van minstens 1200 mm plus een open deel.'); return null; }
  return { kant: p.schuur, Bs, x0: p.schuur === 'links' ? 0 : L - Bs, x1: p.schuur === 'links' ? Bs : L, xp: p.schuur === 'links' ? Bs - P : L - Bs };
}

/** L-vleugel: breedte begrensd, en de aansluitpaal op een bestaande paal geschoven als hij er vlak naast valt. */
function vleugelVorm(p, b, L, schuur) {
  if (p.lvorm === 'geen') return null;
  let B2 = Math.min(p.lBreedte, L);
  if (B2 < p.lBreedte) b.aangepast(`Vleugel ${p.lBreedte} mm is breder dan de overkapping: ${B2} mm gebruikt.`);
  const L2 = p.lLengte;
  // aansluitpaal van de vleugel op de voorlijn; ligt hij vlak naast een andere paal, schuif de vleugel erop
  const xa0 = p.lvorm === 'rechts' ? L - B2 : 0;
  const xj0 = p.lvorm === 'rechts' ? xa0 : B2 - P;
  const vast = [0, L - P, ...(schuur ? [schuur.xp] : [])];
  const dicht = vast.find((x) => Math.abs(x - xj0) > 0.5 && Math.abs(x - xj0) < 300);
  if (dicht !== undefined) {
    B2 = p.lvorm === 'rechts' ? L - dicht : dicht + P;
    b.aangepast(`Vleugel ${Math.round(Math.min(p.lBreedte, L))} mm zou een paal vlak naast een andere paal geven: vleugel ${B2} mm breed gemaakt (aansluiting op dezelfde paal).`);
  }
  const xa = p.lvorm === 'rechts' ? L - B2 : 0, xb = xa + B2;
  return { xa, xb, L2, xj: p.lvorm === 'rechts' ? xa : xb - P, kant: p.lvorm };
}

/** Balklaag: de lichtste balk bij de grootste h.o.h. die de overspanning haalt; ringbalk-lasten per lijn. */
function sterkteBalklaag(c) {
  const { p, b, D, ov, qA, wing, zR } = c;
  const spanMain = D - RBT, spanWing = wing ? wing.L2 : 0;
  let hoh = p.balkAfstand, balk = null;
  for (; hoh >= 300 && !balk; hoh -= 25) balk = BALKEN.find((m) => { const [w, t] = m.split('x').map(Number); return past(t, w, Math.max(spanMain, spanWing), qA * hoh); });
  hoh += 25;
  if (!balk) { balk = BALKEN[BALKEN.length - 1]; hoh = 300; b.melding('fout', 'Sterkte: de balklaag haalt de overspanning niet, ook niet met 50 × 225 om de 300 mm. Maak de overkapping minder diep of zet een middenbalk.'); }
  else if (hoh < p.balkAfstand) b.aangepast(`Balklaag om de ${hoh} mm (i.p.v. ${p.balkAfstand}) – met ${balk.replace('x', ' × ')} haalt de balklaag anders de overspanning niet bij deze sneeuwlast.`);
  const [bw, hR] = balk.split('x').map(Number);
  const zt = zR + hR;                                    // bovenkant balklaag
  // ringbalk: lijnlast = halve overspanning + overstek
  const tribMain = spanMain / 2 + ov, tribFront = tribMain + (wing ? spanWing / 2 : 0), tribWing = spanWing / 2 + ov;
  Object.assign(c, { spanMain, spanWing, hoh, balk, bw, hR, zt, tribMain, tribFront, tribWing });
}

/** Palen: vaste posities + tussenpalen zodat het veld (hart op hart) de ringbalk niet overbelast. */
const vulPalen = (vast, vmax, x0, x1) => {
  const s = [...new Set(vast.map((x) => Math.round(x)))].filter((x) => x >= x0 - 0.5 && x <= x1 + 0.5).sort((a, c) => a - c);
  const uit = [s[0]];
  for (let k = 1; k < s.length; k++) {
    const a = s[k - 1], c = s[k], n = Math.ceil((c - a) / vmax - 1e-9);
    for (let j = 1; j < n; j++) uit.push(Math.round(a + (j * (c - a)) / n));
    uit.push(c);
  }
  return uit;
};

function paalPosities(c) {
  const { L, D, qA, schuur, wing, tribFront, tribMain, tribWing } = c;
  const veldMax = (trib) => maxVeld(RBH, RBT, qA * trib);
  const vFront = veldMax(tribFront), vBack = veldMax(tribMain), vWing = veldMax(tribWing);
  const frontX = vulPalen([0, L - P, ...(schuur ? [schuur.xp] : []), ...(wing ? [wing.xj, wing.xa, wing.xb - P] : [])], vFront, 0, L - P);
  const backX = vulPalen([0, L - P, ...(schuur ? [schuur.xp] : [])], vBack, 0, L - P);
  const wingX = wing ? vulPalen([wing.xa, wing.xb - P], vWing, wing.xa, wing.xb - P) : [];
  // aansluitpaal in de binnenhoek van de L: 80 mm naar voren, zodat ringbalk voor (y 0…70) én zijbalk van de vleugel
  // (y −80…0) er allebei op rusten. Valt de aansluiting op een hoekpaal (vleugel over de volle breedte), dan niet.
  const jSchuif = wing && wing.xj > 1 && wing.xj < L - P - 1 && !(schuur && Math.abs(wing.xj - schuur.xp) < 1) ? -80 : 0;
  const wingY = wing ? vulPalen([-wing.L2, 0], 3600, -wing.L2, 0) : [];   // zijlijnen vleugel (alleen koppeling + korbelen)
  const wingYzijde = (xLijn) => wingY.map((y) => (Math.abs(y) < 1 && Math.abs(xLijn - wing.xj) < 1 ? jSchuif : y));
  const palen = new Map();
  const paal = (x0, y0) => palen.set(`${Math.round(x0)}|${Math.round(y0)}`, [x0, y0]);
  for (const x of frontX) paal(x, wing && Math.abs(x - wing.xj) < 1 ? jSchuif : 0);
  for (const x of backX) paal(x, D - P);
  if (wing) {
    for (const x of wingX) paal(x, -wing.L2);
    for (const y of wingY) if (y > -wing.L2 + 1 && y < -1) { paal(wing.xa, y); paal(wing.xb - P, y); }
  }
  Object.assign(c, { frontX, backX, wingX, jSchuif, wingY, wingYzijde, palen });
}

/** Maakt het gedeelde object `c` met de maten, de vorm, de balklaag en de palen. */
export function indeling(p, b) {
  const L = p.lengte, D = p.diepte, hP = p.hoogte, ov = p.overstek;
  const zR = hP + RBH;                                   // bovenkant ringbalk = onderkant balklaag
  const gk = 0.35e-3, sk = +p.sneeuw * 1e-3, qA = gk + sk; // N/mm²
  const i = p.afschot / 1000, hMin = i > 0 ? 10 : 0;
  const schuur = bergingVorm(p, b, L);
  const wing = vleugelVorm(p, b, L, schuur);
  const inWingX = (x0, x1) => wing && x0 >= wing.xa - ov - 1 && x1 <= wing.xb + ov + 1;
  const c = { p, b, L, D, hP, ov, zR, qA, i, hMin, schuur, wing, inWingX };
  sterkteBalklaag(c);
  paalPosities(c);
  return c;
}
