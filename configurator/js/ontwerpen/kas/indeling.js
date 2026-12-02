// Kas: belastingen, spantafstand en -doorsnede, dakgeometrie en de posities van de spanten.
// Alles komt in één object `c` dat de andere bouwdelen lezen en aanvullen.
import { rad } from '../../kern/geo.js';
import { KLEM, SPANT, past, plaatMag, MAXL } from './maten.js';

/** Spantafstand (kanaalplaat) en spantdoorsnede (sneeuw); meldingen als het niet past. */
function spantKeuze(p, b, sD, gD, qp, ca, B) {
  // spantafstand: de kanaalplaat moet de sneeuw (of winddruk) tussen de spanten dragen
  let hohMax = p.spantAfstand;
  const lastPlaat = Math.max(sD, qp * 0.9);
  while (hohMax > 500 && plaatMag(hohMax - 45) < lastPlaat) hohMax -= 10;
  if (hohMax < p.spantAfstand) b.aangepast(`Spanten om de ≤ ${hohMax} mm (i.p.v. ${p.spantAfstand}): kanaalplaat 16 mm draagt ${lastPlaat.toFixed(2).replace('.', ',')} kN/m² (sneeuw ${sD.toFixed(2).replace('.', ',')}) maar over ± ${hohMax - 45} mm vrij.`);
  if (plaatMag(hohMax - 45) < lastPlaat) b.melding('fout', `Kanaalplaat 16 mm draagt ${lastPlaat.toFixed(2).replace('.', ',')} kN/m² ook niet bij spanten om de 500 mm: kies een steiler dak of 25 mm plaat.`);
  // spantdoorsnede: kleinste die de sneeuw draagt over de lengte van de spant
  const Lsp = (B / 2) / ca;
  let S = null, hohS = hohMax;
  for (; hohS >= 450 && !S; hohS -= 50) S = SPANT.find((m) => past(+m.split('x')[1], 45, Lsp, ((sD * ca + gD) * ca * hohS) / 1000));
  hohS += 50;
  if (!S) { S = SPANT[SPANT.length - 1]; b.melding('fout', 'Sterkte: de dakspant haalt de sneeuwlast niet, ook niet met 45 × 195 om de 450 mm. Maak de kas smaller of steiler.'); }
  else if (hohS < hohMax) { b.aangepast(`Spanten om de ≤ ${hohS} mm: met ${S.replace('x', ' × ')} haalt de spant anders de sneeuwlast (${sD.toFixed(2).replace('.', ',')} kN/m² op het dak) niet.`); hohMax = hohS; }
  return { hohMax, lastPlaat, Lsp, S };
}

/** Maakt het gedeelde object `c`: belastingen, doorsneden, dakgeometrie, spantposities en de windschoren-eis. */
export function indeling(p, b) {
  const L = p.lengte, B = p.breedte, H = p.wandhoogte;
  const a = rad(p.dakhelling), ta = Math.tan(a), ca = Math.cos(a), sa = Math.sin(a);
  // ---- belastingen (Eurocode 1, vereenvoudigd) ----
  const sk = +p.sneeuw, mu = p.dakhelling <= 30 ? 0.8 : (0.8 * (60 - p.dakhelling)) / 30;
  const sD = mu * sk;                                    // sneeuw op het dak, kN/m² (Ce = Ct = 1, onverwarmd)
  const gD = 0.15;                                       // eigen gewicht dak (kanaalplaat + latten), kN/m²
  const qp = p.wind === 'open' ? 0.75 : 0.55;            // stuwdruk wind, kN/m² (vb ± 24 m/s, h ± 4 m)
  const { hohMax, lastPlaat, Lsp, S } = spantKeuze(p, b, sD, gD, qp, ca, B);
  const SD = +S.split('x')[1];
  const KL = KLEM[p.materiaal], KLT = +KL.lat.split('x')[0];
  const bS = 50;                                         // vogelbek: zitvlak van de spant op de bovenregel
  const yr = B / 2 - 22.5;                               // zijvlak nokbalk
  const dV = SD / ca;                                    // verticale hoogte van de spant
  const Ztop = H + dV + (yr - bS) * ta;                  // bovenkant nok
  const ztL = (y) => Ztop - (yr - y) * ta;               // bovenkant spant (links, y ≤ yr)
  const zt = (y) => (y <= B / 2 ? ztL(Math.min(y, yr)) : ztL(Math.min(B - y, yr)));
  const zu = (y) => zt(y) - dV;
  const ovR = 100;                                       // dakplaat steekt 100 mm over de wand (goot)

  // ================= spanten (x-posities) =================
  const nV = Math.max(2, Math.ceil((L - 45) / hohMax - 1e-9));
  const hoh = (L - 45) / nV;
  const xs = Array.from({ length: nV + 1 }, (_, i) => i * hoh);   // linkerkant van elk spant
  const cs = xs.map((x) => x + 22.5);

  // stukken tot 5,4 m met de naad op het hart van een stijl, verspringend
  const delen = (x0, x1, verschuif = 0) => {
    const uit = []; let s = x0;
    while (x1 - s > MAXL - verschuif) { const c = cs.filter((c2) => c2 > s + 600 && c2 - s <= MAXL - verschuif).pop(); if (c === undefined) break; uit.push([s, c]); s = c; }
    uit.push([s, x1]);
    return uit;
  };

  // ---- stabiliteit in de lengte: windschoren in de langswanden ----
  const Agevel = (B * H + (B * (Ztop - H)) / 2) / 1e6;   // m²
  const Fgevel = 1.5 * qp * 0.85 * Agevel;               // kN, wind op de kopgevel (rekenwaarde)
  const schoorKap = 2 * 1.0 * Math.SQRT1_2;              // kN horizontaal per windschoor (2 schroeven 5 mm per eind)
  const vakkenNodig = Math.max(1, Math.ceil(Fgevel / 2 / (2 * schoorKap) - 1e-9));   // per langswand; 2 schoren (onder + boven) per vak
  return {
    p, b, L, B, H, ta, ca, sa, mu, sD, gD, qp, lastPlaat, Lsp, S, SD, KL, KLT, bS, yr, dV, Ztop, zt, zu, ovR,
    nV, hoh, xs, cs, delen, Fgevel, schoorKap, vakkenNodig,
  };
}
