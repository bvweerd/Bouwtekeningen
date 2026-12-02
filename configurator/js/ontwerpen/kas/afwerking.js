// Kas: constructieve controle (sterkte, spatkracht, wind, opwaaien), windverband, maten, info en bouwstappen.
import { norm, volume } from '../../kern/geo.js';
import { PLAAT, plaatMag } from './maten.js';

const kN = (v) => v.toFixed(1).replace('.', ',');

/** Sterkte (spant, bovenregel, stijlen), spatkracht op de dwarsverbinding en grondankers tegen opwaaien. */
export function constructie(c) {
  const { b, L, B, H, S, SD, ca, sD, gD, qp, Lsp, Ztop, hoh, tieEvery, m2, ovR } = c;
  // 1. dakspant op sneeuw (loodrecht op de spant), overspanning = lengte van de spant
  const qSp = ((sD * ca + gD) * ca * hoh) / 1000;
  b.buiging({ naam: `Dakspant ${S.replace('x', ' × ')} om de ${Math.round(hoh)} mm (sneeuw ${sD.toFixed(2).replace('.', ',')} kN/m² op het dak)`, L: Lsp, t: SD, w: 45, n: 1, P: 0.625 * qSp * Lsp });
  // 2. spatkracht: per spant H = q·B²/(8·f); spanten zonder dwarsverbinding duwen de bovenregel (plat) opzij
  const qH = ((sD + gD / ca) * hoh) / 1000, fH = Ztop - H;
  const Hsp = (qH * B * B) / (8 * fH);                   // N per spant
  b.buiging({ naam: `Bovenregel plat (spatkracht ${kN(Hsp / 1000)} kN van een spant tussen twee dwarsverbindingen)`, L: tieEvery * hoh, t: SD, w: 45, n: 1, P: 1.5 * Hsp });
  const boutKap = 2 * 3.0;                               // kN: 2 bouten M10 in enkelsnede, 45 mm hout (indicatief)
  if ((1.5 * Hsp * tieEvery) / 1000 > boutKap) b.melding('fout', `Dwarsverbinding: spatkracht ${kN((1.5 * Hsp * tieEvery) / 1000)} kN per eind, 2 bouten M10 houden ± ${boutKap} kN. Zet een dwarsverbinding op elk spant.`);
  // 3. stijlen op wind (wand), gevelstijlen op wind (gevel)
  b.buiging({ naam: `Stijl langswand ${S.replace('x', ' × ')} op wind (qp ${qp.toFixed(2).replace(".", ",")} kN/m²)`, L: H - 90, t: SD, w: 45, n: 1, P: 0.625 * ((1.5 * qp * 0.85 * hoh) / 1000) * (H - 90) });
  b.buiging({ naam: `Gevelstijl ${S.replace('x', ' × ')} op wind`, L: H - 90, t: SD, w: 45, n: 1, P: 0.625 * ((1.5 * qp * 0.85 * 500) / 1000) * (H - 90) });
  // 4. stabiliteit dwars: wind op de langswand → dakvlak → kopgevels (windverband)
  const Alang = (L * (H + (Ztop - H) / 2)) / 1e6;
  const Fdwars = (1.5 * qp * 0.85 * Alang) / 2;          // kN per kopgevel
  // 5. opwaaien: zuiging op het dak tegen het eigen gewicht → grondankers
  let G = 0;
  for (const d of b.delen) G += (volume(d) * 1e-9 * b.cat.dichtheid(d.groep) * 9.81) / 1000;   // kN (dichtheid uit de catalogus)
  G += (m2 * 2.7 * 9.81) / 1000;
  const Aplan = ((L + 2 * PLAAT) * (B + 2 * ovR)) / 1e6;
  const Up = Math.max(0, 1.5 * qp * 0.6 * Aplan - 0.9 * G);   // kN netto opwaarts (cp,net ± 0,6)
  const ankerKap = 2.0;                                  // kN per grondanker (indicatief, afhankelijk van de fundering)
  const perWand = Math.max(2, Math.ceil(Up / ankerKap / 2), Math.ceil(L / 2000) + 1);
  for (const kant of [-1, 1]) for (let k = 0; k < perWand; k++) {
    const x = 300 + (k * (L - 600)) / Math.max(1, perWand - 1), yi = kant < 0 ? SD : B - SD;
    b.beslag({ id: 'fotplatta', pos: [x, yi, 22.5], n: [0, -kant, 0], as: [1, 0, 0], maat: [90, 40, 3], label: 'grondanker', toelichting: 'voetregel op de fundering / betonband verankeren' });
  }
  Object.assign(c, { Hsp, Fdwars, G, Aplan, ankerKap, perWand });
}

/**
 * Windverband: geperforeerde stalen strip, kruislings aan de binnenkant van de kopgevels (naast de deur) en op de
 * spanten van de eindvakken van het dak (onder de plaat). Daarna de info over belasting en stabiliteit.
 */
export function windverband(c) {
  const { p, b, L, B, H, SD, ca, mu, sD, qp, lastPlaat, yr, hoh, xs, nV, tieEvery, Fgevel, schoorKap, vakkenNodig, gevels, deurIn, dl, dr, P, nD, Hsp, Fdwars, G, Aplan, ankerKap, perWand } = c;
  const stripKap = 8.0;                                  // kN trek per strip (40 × 2 mm, ± 10 kamnagels per eind; indicatief)
  let stripM = 0, nStrip = 0, gevelKap = Infinity;
  const strip = (pa, pc, nrm, label) => {
    const d = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], Ls = Math.hypot(...d);
    b.beslag({ id: 'windverband', aantal: 0, pos: pa.map((v, i) => (v + pc[i]) / 2), n: nrm, as: norm(d), maat: [Ls, 40, 2], label, toelichting: 'over stijlen en regels genageld met kamnagels' });
    stripM += Ls / 1000; nStrip++;
  };
  const zones = (metDeur) => (metDeur ? [[SD + 45, dl - 45], [dr + 45, B - SD - 45]] : [[SD + 45, B - SD - 45]]);
  for (const [k, g] of gevels.entries()) {
    const zs = zones(deurIn(k)).filter(([y0, y1]) => y1 - y0 >= 300);
    let kap = 0;
    for (const [y0, y1] of zs) {
      const hor = (y1 - y0) / Math.hypot(y1 - y0, H - 90);
      const nPer = Math.min(3, Math.max(1, Math.ceil(Fdwars / (zs.length * stripKap * hor) - 1e-9)));
      const xb = g.nx < 0 ? SD : L - SD, nrm = [-g.nx, 0, 0];
      for (let q = 0; q < nPer; q++) {
        strip([xb, y0 + 20, 60 + q * 70], [xb, y1 - 20, H - 60 - (nPer - 1 - q) * 70], nrm, 'windverbandstrip gevel');
        strip([xb, y1 - 20, 60 + q * 70], [xb, y0 + 20, H - 60 - (nPer - 1 - q) * 70], nrm, 'windverbandstrip gevel');
      }
      kap += nPer * hor * stripKap;
    }
    gevelKap = Math.min(gevelKap, kap);
  }
  if (gevelKap < Fdwars) b.melding('let op', `Stabiliteit dwars: de kopgevel moet ${kN(Fdwars)} kN opnemen, de windverbandstrips halen ± ${kN(gevelKap)} kN. Zet een multiplex windplaat (12 mm, rondom genageld) in de gevelvakken naast de deur.`);
  for (const rechts of [false, true]) for (const k of [0, nV - 1]) {
    const xa2 = xs[k] + 22.5, xb2 = xs[k + 1] + 22.5;
    strip(P(rechts, xa2, 80, 0), P(rechts, xb2, yr / ca - 80, 0), nD(rechts), 'windverbandstrip dak');
    strip(P(rechts, xb2, 80, 0), P(rechts, xa2, yr / ca - 80, 0), nD(rechts), 'windverbandstrip dak');
  }
  b.artikel('windverband', Math.ceil(stripM / 10), `${nStrip} strips, ${kN(stripM)} m: kruislings in de kopgevels en in de eindvakken van beide dakvlakken`);
  b.artikel('kamnagel', Math.ceil((nStrip * 2 * 10 + 50) / 250), '± 10 kamnagels per stripeind');
  b.infoRegel('Belasting', `sneeuw sk ${String(p.sneeuw).replace('.', ',')} kN/m² × μ ${mu.toFixed(2).replace('.', ',')} = ${sD.toFixed(2).replace('.', ',')} kN/m² op het dak; wind qp ${qp.toFixed(2).replace(".", ",")} kN/m²`);
  b.infoRegel('Kanaalplaat', `${Math.round(hoh - 45)} mm vrij tussen de spanten: draagt ± ${plaatMag(hoh - 45).toFixed(2).replace('.', ',')} kN/m², nodig ${lastPlaat.toFixed(2).replace('.', ',')} kN/m²`);
  b.infoRegel('Spatkracht', `${kN(Hsp / 1000)} kN per spant; dwarsverbinding om de ${tieEvery} spanten met 2 × 2 bouten M10`);
  b.infoRegel('Stabiliteit lengte', `wind op de kopgevel ${kN(Fgevel)} kN → ${Math.min(vakkenNodig, nV)} vak(ken) met windschoren per langswand (± ${kN(2 * schoorKap * Math.min(vakkenNodig, nV))} kN per wand)`);
  b.infoRegel('Stabiliteit dwars', `wind op de langswand ${kN(2 * Fdwars)} kN → ${kN(Fdwars)} kN per kopgevel via windverbandstrips (± ${kN(gevelKap)} kN) en het dakverband`);
  b.infoRegel('Verankering', `eigen gewicht ± ${kN(G)} kN, opwaartse wind ${kN(1.5 * qp * 0.6 * Aplan)} kN → ${2 * perWand} grondankers (± ${ankerKap} kN per stuk)`);
  b.melding('info', 'Doorrekening is vereenvoudigd (Eurocode-achtig, indicatief) – laat bij een bygglov of bij twijfel een constructeur meekijken. Sneeuwzone: kaart van Boverket (EKS).');
}

/** Afwerking, maten, info, meldingen en bouwstappen. */
export function matenEnInfo(c) {
  const { p, b, L, B, H, S, Ztop, hoh, xs, cs, tieEvery, Lv, nRamen, m2 } = c;
  for (const d of b.delen) d.afwerkFactor = 1;
  b.maat('voor', [0, 0, 0], [0, B, 0], 'h', 'onder', 0);
  b.maat('voor', [0, 0, 0], [0, 0, H], 'v', 'links', 0);
  b.maat('voor', [0, B, 0], [0, B, Ztop], 'v', 'rechts', 0);
  b.maat('zij', [0, 0, 0], [L, 0, 0], 'h', 'onder', 0);
  for (let k = 1; k < xs.length; k++) b.maat('boven', [cs[k - 1], -150, 0], [cs[k], -150, 0], 'h', 'onder', 0);
  b.tekst('voor', [0, B * 0.25, (H + Ztop) / 2 + 150], `${p.dakhelling}°`);
  const vloer = (L * B) / 1e6, raamM2 = (nRamen * (Lv * (hoh - 4))) / 1e6;
  b.infoRegel('Buitenmaat', `${Math.round(L)} × ${Math.round(B)} mm, nok ${Math.round(Ztop + PLAAT)} mm, wand ${H} mm`);
  b.infoRegel('Spanten', `${xs.length} × om de ${Math.round(hoh)} mm, ${S.replace('x', ' × ')}, hanenbalken en ${xs.filter((_, i) => i > 0 && i < xs.length - 1 && i % tieEvery === 0).length} dwarsverbindingen`);
  b.infoRegel('Beplating', `kanaalplaat 16 mm, ± ${m2.toFixed(1).replace('.', ',')} m²`);
  b.infoRegel('Uitzetramen', nRamen ? `${nRamen} × ${Math.round(hoh - 4)} × ${Lv} mm (${raamM2.toFixed(1).replace('.', ',')} m² = ${Math.round((raamM2 / vloer) * 100)} % van de vloer), ${p.opener === 'automatisch' ? 'automatische openers' : 'stormhaken'}` : 'geen');
  if (nRamen && raamM2 / vloer < 0.1) b.melding('info', `Ventilatie: de uitzetramen zijn samen ${Math.round((raamM2 / vloer) * 100)} % van het vloeroppervlak. Voor een koele kas in de zomer is ± 15–20 % gangbaar (ramen + deuren open).`);
  b.melding('info', 'Fundering: zet de voetregels op een betonband, stoeptegels op zandbed of een houten fundering van geïmpregneerde balken, waterpas en haaks (diagonalen gelijk), en veranker ze met grondankers. Kas op een open plek, nok bij voorkeur oost-west.');
  b.melding('info', 'Kanaalplaat: UV-zijde naar buiten, kanalen in de afloop (verticaal); bovenkant dichtplakken met anti-stoftape, onderkant met geperforeerde tape. Gaten 2 mm groter voorboren.');

  b.stap('Leg de fundering waterpas en haaks. Maak de langswanden plat op de grond: voet- en bovenregel, stijlen op elk spant, windschoren in de eindvakken. Zet ze overeind en veranker de voetregels.');
  b.stap('Maak de kopgevels: voet- en bovenregel, gevelstijlen, deurstijlen. Zet ze tussen de langswanden en schroef de hoekstijlen aan de eindstijlen.');
  b.stap('Zet de nokbalk tijdelijk op twee stempels. Plaats per spant de twee dakspanten (vogelbek op de bovenregel, schuin in bovenregel en nok geschroefd – houtskeletbouw, geen hoekijzers) en bout de hanenbalken eraan.');
  b.stap('Bout de dwarsverbindingen op de bovenregels naast de spanten. Zet de korte gevelstijlen en de middenstijl onder de nok, en de dakvoetregels tussen de spanten op de bovenregels.');
  b.stap('Nagel de windverbandstrips kruislings aan de binnenkant van de kopgevels en op de spanten van de eindvakken (strak gespannen, ± 10 kamnagels per eind).');
  if (nRamen) b.stap('Uitzetramen: zet de raveelregels tussen de spanten, de vaste kopregel erboven, en maak het raamkader 45 × 45 met kanaalplaat. Hang het raam met twee raamscharnieren aan de kopregel en monteer de ' + (p.opener === 'automatisch' ? 'automatische opener.' : 'stormhaak.'));
  b.stap('Beplaat wanden, gevels en dak met kanaalplaat 16 mm (U-profiel en anti-stoftape aan de randen). Leg op elke naad boven een spant of stijl een tussenlat tussen de plaatranden en schroef er een klemlat op met EPDM-band eronder. Nokprofiel erover.');
  b.stap(`Maak de deur${p.deuren === 'beide' ? 'en' : ''}: raamwerk 45 × 70 met Z-schoren, kanaalplaat erop; hang met drie T-scharnieren en zet greep en overvalsluiting erop.`);
}
