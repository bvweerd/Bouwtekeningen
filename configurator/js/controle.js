// Automatische controle van het model (de "review" die bij elke wijziging draait):
//  1. onderdelen mogen elkaar niet doordringen
//  2. elke bout moet over zijn hele klemlengte door hout gaan
//  3. elke schroef moet met zijn punt in een ander onderdeel eindigen en mag
//     er niet uitsteken
//  4. boutgaten niet te dicht bij de rand
//  5. alle onderdelen vormen één geheel (raken elkaar of zijn verbonden)
//  6. een plank van ≥ 70 mm breed zit per kruising met minstens 2 schroeven vast
//  7. elk onderdeel zit ergens aan vast (schroef, bout, lijm of muurgat)
//  8. een schroef loopt niet deels door de lucht
//     (anders draait hij om de schroef en splijt hij); bouten tellen mee

import { dot, sub, add, mul, cross, norm, len } from './model.js';

const TOL = 0.6;

export function binnen(d, p, tol = TOL) {
  return d.vlakken.every((v) => dot(sub(p, v.c), v.n) <= tol);
}

function assen(d) {
  const r = d.vlakken.map((v) => v.n);
  const k = d.onder.length;
  for (let i = 0; i < k; i++) r.push(norm(sub(d.onder[(i + 1) % k], d.onder[i])));
  r.push(d.n);
  return r;
}

/** Diepste doordringing langs de scheidende assen (0 = raken of los). */
export function doordringing(a, b) {
  const pa = [...a.onder, ...a.boven], pb = [...b.onder, ...b.boven];
  const kand = [...a.vlakken.map((v) => v.n), ...b.vlakken.map((v) => v.n)];
  const ea = assen(a), eb = assen(b);
  for (const x of ea) for (const y of eb) { const c = cross(x, y); if (len(c) > 1e-3) kand.push(norm(c)); }
  let min = Infinity;
  for (const ax of kand) {
    const A = pa.map((p) => dot(p, ax)), B = pb.map((p) => dot(p, ax));
    const o = Math.min(Math.max(...A), Math.max(...B)) - Math.max(Math.min(...A), Math.min(...B));
    if (o < min) min = o;
    if (min <= TOL) return Math.max(0, min);
  }
  return min;
}

function bboxOverlap(a, b, marge = 1) {
  const bb = (d) => { const pts = [...d.onder, ...d.boven]; return [0, 1, 2].map((i) => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))]); };
  const A = a._bb ??= bb(a), B = b._bb ??= bb(b);
  return A.every(([lo, hi], i) => lo <= B[i][1] + marge && B[i][0] <= hi + marge);
}

export function controleer(res) {
  const delen = res.model.delen.filter((d) => d.soort !== 'bekleding');   // dakbedekking, haken, wielen: alleen 3D/tekening
  const fouten = [];
  const melding = (type, tekst) => { if (!fouten.some((f) => f.tekst === tekst)) fouten.push({ type, tekst }); };
  const naam = (d) => `${d.naam} (pos ${d.pos})`;

  // 1. doordringing + 5. samenhang
  const buren = delen.map(() => new Set());
  for (let i = 0; i < delen.length; i++) for (let j = i + 1; j < delen.length; j++) {
    const a = delen[i], b = delen[j];
    if (!bboxOverlap(a, b)) continue;
    const d = doordringing(a, b);
    if (d > 1) melding('fout', `Controle: ${naam(a)} en ${naam(b)} overlappen ${Math.round(d)} mm.`);
    buren[i].add(j); buren[j].add(i); // raken of overlappen
  }
  // kettingen verbinden de onderdelen bij hun eindpunten (ketting-netwerk als één verbinding)
  const kettingen = res.model.kettingen ?? [];
  if (kettingen.length) {
    const sleutel = (q) => q.map((v) => Math.round(v)).join(',');
    const ouder = new Map();
    const zoek = (k) => { while (ouder.get(k) !== k) k = ouder.get(k); return k; };
    const voeg = (a, c) => { for (const k of [a, c]) if (!ouder.has(k)) ouder.set(k, k); ouder.set(zoek(a), zoek(c)); };
    for (const k of kettingen) for (let i = 1; i < k.length; i++) voeg(sleutel(k[i - 1]), sleutel(k[i]));
    const perNet = new Map();
    for (const k of kettingen) for (const q of k) {
      const net = zoek(sleutel(q));
      const i = delen.findIndex((d) => binnen(d, q, 25));
      if (i >= 0) { if (!perNet.has(net)) perNet.set(net, new Set()); perNet.get(net).add(i); }
    }
    for (const set of perNet.values()) { const lijst = [...set]; for (const i of lijst) for (const j of lijst) if (i !== j) buren[i].add(j); }
  }
  // meerdere losse eenheden (bv. twee banken): zoek vanaf het eerste deel van elke eenheid
  const starts = [0, ...(res.model.eenheden ?? []).map((d) => delen.indexOf(d)).filter((i) => i > 0)];
  const gezien = new Set(delen.length ? starts : []), stapel = delen.length ? [...starts] : [];
  while (stapel.length) for (const j of buren[stapel.pop()]) if (!gezien.has(j)) { gezien.add(j); stapel.push(j); }
  if (!res.model.afgebroken && delen.length && gezien.size < delen.length) {
    const los = delen.filter((_, i) => !gezien.has(i)).map(naam);
    melding('fout', `Controle: ${los.length} onderdeel/onderdelen raken de rest niet: ${[...new Set(los)].slice(0, 4).join(', ')}.`);
  }

  // 2-4. bevestiging
  let nB = 0, nS = 0;
  const paren = new Map();   // 'i|j' → aantal verbindingsmiddelen tussen kop-deel i en ontvangend deel j
  for (const f of res.model.bevestiging) {
    if (f.soort === 'bout') {
      nB++;
      const stappen = Math.max(4, Math.ceil(f.klem / 5));
      const delenOpPad = new Set();
      let lucht = 0;
      for (let k = 0; k <= stappen; k++) {
        const p = add(f.pos, mul(f.dir, (f.klem * (k + 0.5)) / (stappen + 1)));
        const d = delen.find((x) => binnen(x, p));
        if (d) delenOpPad.add(d); else lucht++;
      }
      if (lucht > 1 || delenOpPad.size < 2) melding('fout', `Controle: bout (${f.label}) gaat niet volledig door hout.`);
      // regel 6: een bout telt als verbindingsmiddel tussen elk paar opeenvolgende delen op zijn pad
      const pad = [...delenOpPad];
      for (let i = 0; i + 1 < pad.length; i++) for (const [a, c] of [[pad[i], pad[i + 1]], [pad[i + 1], pad[i]]]) {
        const k = `${delen.indexOf(a)}|${delen.indexOf(c)}`;
        const e = paren.get(k);
        if (e) e.n++; else paren.set(k, { kop: a, ontvanger: c, n: 1, ruimte: false, bout: true });
      }
      for (const d of delenOpPad) {
        const q = sub(f.pos, d.oorsprong);
        if (Math.abs(dot(f.dir, d.n)) > 0.98) {
          // afstand tot elke rand van de contour: zijkant (∥ lengte) en kopse kant
          const P = [dot(q, d.U) - dot(sub(d.oorsprong, d.oorsprong), d.U), dot(q, d.V)];
          const pr = d.profiel;
          // afstanden langs de vezel (kopse kant) en haaks erop (zijkant): straal vanaf het boutgat tot de contour
          const straal = (dx, dy) => {
            let best = Infinity;
            for (let i = 0; i < pr.length; i++) {
              const a = pr[i], b2 = pr[(i + 1) % pr.length], ex = b2[0] - a[0], ey = b2[1] - a[1];
              const den = dx * ey - dy * ex;
              if (Math.abs(den) < 1e-9) continue;
              const t = ((a[0] - P[0]) * ey - (a[1] - P[1]) * ex) / den, u2 = ((a[0] - P[0]) * dy - (a[1] - P[1]) * dx) / den;
              if (t >= 0 && u2 >= -1e-6 && u2 <= 1 + 1e-6) best = Math.min(best, t);
            }
            return best;
          };
          const kop = Math.min(straal(1, 0), straal(-1, 0)), zij = Math.min(straal(0, 1), straal(0, -1));
          if (zij < 2 * f.d) melding('let op', `Controle: boutgat in ${naam(d)} ligt ${Math.round(zij)} mm van de zijkant (min. ${2 * f.d}).`);
          if (kop < 4 * f.d) melding('fout', `Controle: boutgat in ${naam(d)} ligt ${Math.round(kop)} mm van de kopse kant (min. ${4 * f.d}) – splijtgevaar.`);
        }
      }
    } else {
      nS++;
      const kop = delen.find((x) => binnen(x, add(f.pos, mul(f.dir, 1))));
      const punt = add(f.pos, mul(f.dir, f.L - 1));
      const ontvanger = delen.find((x) => x !== kop && binnen(x, punt));
      // regel 6: de plank kan het kop-deel zijn (schroef van boven) of het ontvangende deel (van onderaf, onzichtbaar)
      const isPlank = (x) => Math.abs(dot(f.dir, x.n)) > 0.9 && x.soort === 'balk' && x.t <= 45 && (x.rip ?? x.w) >= 70 && !x.verlijmd;
      const plank = kop && ontvanger && f.type !== 'snedskruv' && !/scharnier/i.test(f.label) ? (isPlank(kop) ? kop : f.verborgen && isPlank(ontvanger) ? ontvanger : null) : null;
      if (plank) {
        const ander = plank === kop ? ontvanger : kop;
        const k = `${delen.indexOf(plank)}|${delen.indexOf(ander)}`;
        // past er een tweede schroef in het contactvlak? (± 20 mm opzij, kop en punt nog in hout)
        const ruimte = [mul(plank.U, 20), mul(plank.U, -20), mul(plank.V, 20), mul(plank.V, -20)].some((o) => binnen(ontvanger, add(add(f.pos, o), mul(f.dir, f.L - 1))) && binnen(kop, add(add(f.pos, o), mul(f.dir, 1))));
        paren.set(k, { kop: plank, ontvanger: ander, n: (paren.get(k)?.n ?? 0) + 1, ruimte: (paren.get(k)?.ruimte ?? false) || ruimte });
      }
      // de schacht moet over de hele lengte in hout zitten (geen stuk door de lucht, langs een vlak of door een spleet)
      if (kop && ontvanger) { let lucht = 0; for (let k = 1; k < f.L - 1; k += 2) if (!delen.some((x) => binnen(x, add(f.pos, mul(f.dir, k))))) lucht++; if (lucht >= 3) melding('fout', `Controle: schroef (${f.label}) loopt deels door de lucht (± ${lucht * 2} mm).`); }
      if (!kop) melding('fout', `Controle: schroef (${f.label}) begint niet in hout.`);
      else if (!ontvanger) {
        const inKop = binnen(kop, punt);
        melding(inKop ? 'let op' : 'fout', inKop ? `Controle: schroef (${f.label}) komt niet in het tweede onderdeel.` : `Controle: schroef (${f.label}) steekt uit of mist het tweede onderdeel.`);
      }
    }
  }
  // 6. minstens 2 schroeven per kruising bij brede planken
  const enkel = [...paren.values()].filter(({ kop, n, ruimte }) => n < 2 && ruimte && !kop.verlijmd && !kop.werkt && kop.soort === 'balk' && kop.t <= 45 && (kop.rip ?? kop.w) >= 70);
  if (enkel.length) {
    const voorbeelden = [...new Set(enkel.map(({ kop, ontvanger }) => `${naam(kop)} op ${naam(ontvanger)}`))];
    melding('fout', `Controle: ${enkel.length} kruising(en) met maar 1 schroef bij een plank ≥ 70 mm breed (min. 2, anders draait/splijt de plank): ${voorbeelden.slice(0, 3).join(', ')}${voorbeelden.length > 3 ? ' …' : ''}.`);
  }
  // 8. scharnieren van één deur/deksel/raam: zelfde vlak en op één draaias (anders draait het niet)
  {
    const groepen = new Map();
    for (const e of res.model.beslagen ?? []) if (e.draaias) (groepen.get(e.groep) ?? groepen.set(e.groep, []).get(e.groep)).push(e);
    for (const [g, l] of groepen) {
      if (l.length < 2) continue;
      const a = l[0].draaias, p0 = l[0].pen, n0 = l[0].n;
      const fout = l.some((e) => {
        const d = sub(e.pen, p0), dl = dot(d, a), loodrecht = len(sub(d, mul(a, dl)));
        return Math.abs(dot(e.n, n0)) < 0.999 || loodrecht > 2;
      });
      if (fout) melding('fout', `Controle: scharnieren (${l[0].label}, ${l.length}×, ${g}) liggen niet op één draaias – zelfde vlak en lijn nodig (opvulklos onder het afwijkende scharnier).`);
    }
  }
  // 9. wat open moet (deur, deksel, klep, la, raam) heeft een greep, kruk, knop of handgat
  {
    const BEWEEG = /deur|deksel|klep|\bla\b|lade|vleugel|uitzetraam|openslaand raam|stolp/i, GREEP = /greep|kruk|knop|sluiting|slot|overval|handgat|uitzetter|schuif|grendel/i;
    const gezienNaam = new Set();
    for (const g of res.model.bouwGroepen ?? []) {
      if (!BEWEEG.test(g.naam) || /karm|vast raam|vaste/i.test(g.naam) || gezienNaam.has(g.naam)) continue;
      const delenG = res.model.delen.slice(g.start, g.eind).filter((d) => d.soort !== 'bekleding');
      if (!delenG.length) continue;
      const bij = (p) => delenG.some((d) => d.vlakken.every((v) => dot(sub(p, v.c), v.n) <= 6));
      const ok = (res.model.beslagen ?? []).some((e) => GREEP.test(e.label) && bij(e.pos)) || (res.model.gaten ?? []).some((q) => GREEP.test(q.label ?? '') && bij(q.pos));
      if (!ok) { gezienNaam.add(g.naam); melding('fout', `Controle: ${g.naam} heeft geen greep, knop of handgat (wat open moet, moet je kunnen vastpakken).`); }
    }
  }
  // 10. ijzerwaren steken niet buiten het meubel uit (een hoekijzer of scharnierblad in de lucht naast het
  //     meubel is fout); uitgezonderd: wat tegen een muur/gevel komt, voetplaten en klapconsoles
  if (!res.model.afgebroken && delen.length) {
    // omhulling: hout én bekleding (plaat, dakleer, glas) – geen ijzerwaren zelf
    const P = res.model.delen.filter((d) => !d.beslag).flatMap((d) => [...d.onder, ...d.boven]);
    const lo = [0, 1, 2].map((i) => Math.min(...P.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...P.map((p) => p[i])));
    const uit = new Set();
    for (const e of res.model.beslagen ?? []) {
      if (/muur|gevel|wand/i.test(`${e.toelichting ?? ''} ${e.label}`) || ['fotplatta', 'klapkonsol', 'hjul'].includes(e.id)) continue;
      const W = [e.n[1] * e.as[2] - e.n[2] * e.as[1], e.n[2] * e.as[0] - e.n[0] * e.as[2], e.n[0] * e.as[1] - e.n[1] * e.as[0]], [l, w] = e.maat;
      const ver = Math.max(...[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].flatMap(([a, c]) => { const p = add(add(e.pos, mul(e.as, a * l)), mul(W, c * w)); return [0, 1, 2].map((i) => Math.max(lo[i] - p[i], p[i] - hi[i])); }));
      if (ver > 3) uit.add(e.label);
    }
    if (uit.size) melding('fout', `Controle: ijzerwaren steken buiten het meubel uit (${[...uit].slice(0, 3).join(', ')}): verplaats ze naar de binnenkant of naar een onderdeel waar ze op passen.`);
  }
  // 7. elk onderdeel zit ergens aan vast: schroef/bout erdoor, verlijmd, lijmnaad of (muur)gat
  if (!res.model.afgebroken && delen.length > 1) {
    const vast = new Set(delen.filter((d) => d.verlijmd));
    const markeer = (p, tol) => { for (const d of delen) if (!vast.has(d) && binnen(d, p, tol)) vast.add(d); };
    const pad = (p0, dir, L, tol = 0) => { for (let k = 0.5; k <= L; k += 3) markeer(add(p0, mul(dir, k)), tol); };
    for (const f of res.model.bevestiging) if (f.pos && f.dir) pad(f.pos, f.dir, f.L ?? f.klem ?? 0);
    for (const g of res.model.gaten ?? []) pad(g.pos, g.dir, g.L ?? 0);
    for (const [p1, p2] of res.model.lijmLijnen ?? []) { const d = sub(p2, p1), L = len(d); for (let k = 0; k <= L; k += 3) markeer(add(p1, mul(d, k / (L || 1))), 3); }
    const los = delen.filter((d) => !vast.has(d));
    if (los.length) melding('fout', `Controle: ${los.length} onderdeel/onderdelen zitten nergens aan vast (geen schroef, bout, lijm of gat): ${[...new Set(los.map(naam))].slice(0, 4).join(', ')}${los.length > 4 ? ' …' : ''}.`);
  }
  return { meldingen: fouten, telling: { delen: delen.length, bouten: nB, schroeven: nS } };
}

/**
 * Regel 6 automatisch toepassen: elke kruising waar een plank ≥ 70 mm breed met maar
 * één schroef vastzit, krijgt een tweede schroef ernaast – dwars over de plank
 * (± 22 % van de breedte), of anders in de lengte (± 35 mm) – als beide schroeven
 * met kop en punt goed in hout vallen. Pocket-schroeven en bouten blijven ongemoeid.
 */
export function verdubbelSchroeven(model) {
  const delen = model.delen.filter((d) => d.soort !== 'bekleding');
  const ok = (f, pos, kop, ontv) => {
    const p1 = add(pos, mul(f.dir, 1)), pE = add(pos, mul(f.dir, f.L - 1));
    if (!binnen(kop, p1) || !binnen(ontv, pE)) return false;
    // zijwaarts min. 4 mm van elke rand (geen schroef op een naad tussen twee delen)
    for (const o of [kop.U, kop.V]) for (const s of [4, -4]) if (!binnen(kop, add(p1, mul(o, s))) || !binnen(ontv, add(pE, mul(o, s)))) return false;
    // niet door een derde onderdeel heen
    for (let k = 2; k < f.L - 1; k += 3) { const p = add(pos, mul(f.dir, k)); if (delen.some((x) => x !== kop && x !== ontv && binnen(x, p, -0.5))) return false; }
    // geen 2 schroeven op dezelfde plek en niet in een boorgat (oogbout, doorvoer)
    if (model.bevestiging.some((g) => g !== f && len(sub(g.pos, pos)) < 12)) return false;
    return !(model.gaten ?? []).some((g) => { const q = sub(pos, g.pos), a = dot(q, g.dir), r = len(sub(q, mul(g.dir, a))); return a > -f.L && a < g.L + f.L && r < g.d / 2 + 6; });
  };
  const groepen = new Map();
  const info = [];
  for (const f of model.bevestiging) {
    if (f.soort !== 'schroef' || f.type === 'snedskruv' || /scharnier/i.test(f.label)) continue;   // scharnierpen: bewust één
    const kop = delen.find((x) => binnen(x, add(f.pos, mul(f.dir, 1))));
    const ontv = kop && delen.find((x) => x !== kop && binnen(x, add(f.pos, mul(f.dir, f.L - 1))));
    if (!kop || !ontv || Math.abs(dot(f.dir, kop.n)) < 0.9) continue;
    if (kop.soort !== 'balk' || kop.verlijmd || kop.werkt || kop.t > 45 || (kop.rip ?? kop.w) < 70) continue;
    const k = `${delen.indexOf(kop)}|${delen.indexOf(ontv)}`;
    if (!groepen.has(k)) groepen.set(k, []);
    groepen.get(k).push(f);
    info.push([f, kop, ontv]);
  }
  let toegevoegd = 0;
  for (const lijst of groepen.values()) {
    if (lijst.length !== 1) continue;
    const f = lijst[0];
    const [, kop, ontv] = info.find((x) => x[0] === f);
    const w = kop.rip ?? kop.w;
    const kandidaten = [];
    for (const fr of [0.22, 0.18, 0.28]) kandidaten.push([mul(kop.V, -fr * w), mul(kop.V, fr * w)]);
    for (const d of [35, 25, 50]) kandidaten.push([mul(kop.U, -d), mul(kop.U, d)]);
    for (const d of [30, 45]) kandidaten.push([[0, 0, 0], mul(kop.V, d)], [[0, 0, 0], mul(kop.V, -d)], [[0, 0, 0], mul(kop.U, d)], [[0, 0, 0], mul(kop.U, -d)]);
    // krappe contactvlakken (paal 45×45, regel 43 hoog): dichter bij elkaar en diagonaal, min. 4·d uit elkaar
    for (const d of [20, 15, 12]) kandidaten.push([mul(kop.U, -d), mul(kop.U, d)], [mul(kop.V, -d), mul(kop.V, d)]);
    for (const d of [10, 8]) kandidaten.push([add(mul(kop.U, -d), mul(kop.V, -d)), add(mul(kop.U, d), mul(kop.V, d))], [add(mul(kop.U, -d), mul(kop.V, d)), add(mul(kop.U, d), mul(kop.V, -d))]);
    for (const d of [20, 15]) kandidaten.push([[0, 0, 0], mul(kop.U, d)], [[0, 0, 0], mul(kop.U, -d)], [[0, 0, 0], mul(kop.V, d)], [[0, 0, 0], mul(kop.V, -d)]);
    for (const [a, c2] of kandidaten) {
      const pa = add(f.pos, a), pc = add(f.pos, c2);
      if (!ok(f, pa, kop, ontv) || !ok(f, pc, kop, ontv) || len(sub(pa, pc)) < 4 * (f.d ?? 5)) continue;
      f.pos = pa;
      const kopie = { ...f, pos: pc, verdubbeld: true };
      model.bevestiging.push(kopie);
      for (const s of model.samenstellingen ?? []) if (s.bev.includes(f)) s.bev.push(kopie);   // ook op de deeltekening
      toegevoegd++;
      break;
    }
  }
  return toegevoegd;
}

/**
 * Lijmnaden bepalen: (1) planken van een verlijmd paneel die tegen elkaar liggen,
 * (2) verbindingen waarvan een schroef/label "lijm" noemt. Geeft [{a, b, min, max}]
 * met het contactvlak als (platte) doos in wereldcoördinaten.
 */
export function lijmnaden(model) {
  const delen = model.delen.filter((d) => d.soort !== 'bekleding');
  const bb = (d) => { const pts = [...d.onder, ...d.boven]; return [0, 1, 2].map((i) => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))]); };
  const contact = (a, b2) => {
    const A = bb(a), B = bb(b2);
    for (let k = 0; k < 3; k++) {
      const vlak = Math.abs(A[k][1] - B[k][0]) < 0.8 ? A[k][1] : Math.abs(B[k][1] - A[k][0]) < 0.8 ? A[k][0] : null;
      if (vlak === null) continue;
      const lo = [0, 0, 0], hi = [0, 0, 0]; let ok = true;
      for (let i = 0; i < 3; i++) {
        if (i === k) { lo[i] = hi[i] = vlak; continue; }
        lo[i] = Math.max(A[i][0], B[i][0]); hi[i] = Math.min(A[i][1], B[i][1]);
        if (hi[i] - lo[i] < 5) ok = false;
      }
      if (ok) return { min: lo, max: hi };
    }
    return null;
  };
  const uit = [], gezien = new Set();
  const voeg = (a, b2) => {
    const k = [delen.indexOf(a), delen.indexOf(b2)].sort((x, y) => x - y).join('|');
    if (gezien.has(k)) return; const c2 = contact(a, b2); if (!c2) return;
    gezien.add(k); uit.push({ a, b: b2, ...c2 });
  };
  const vl = delen.filter((d) => d.verlijmd);
  for (let i = 0; i < vl.length; i++) for (let j = i + 1; j < vl.length; j++) voeg(vl[i], vl[j]);
  for (const f of model.bevestiging) {
    if (!/lijm/i.test(f.label ?? '')) continue;
    const kop = delen.find((x) => binnen(x, add(f.pos, mul(f.dir, 1))));
    const ontv = kop && delen.find((x) => x !== kop && binnen(x, add(f.pos, mul(f.dir, (f.L ?? 20) - 1))));
    if (kop && ontv) voeg(kop, ontv);
  }
  return uit;
}

/**
 * Geen schroefkoppen in zichtvlakken (bovenkant blad/zitting/deksel/legplank,
 * voorkant rugleuning, buitenkant zijpanelen). Zo'n schroef wordt vervangen door:
 *  1. dezelfde verbinding van de andere kant: door de regel heen in de plank
 *     (punt blijft 6 mm onder het zichtvlak), of – als dat niet kan –
 *  2. een klos (45×45) tegen de regel onder de plank: klos aan de regel geschroefd,
 *     plank van onderaf door de klos vastgezet.
 */
const ZICHT = /^(Zitplank|Bladplank|Rugplank|Ruglat|Zitlat|Dekselplank|Bovenblad|Bovenplank|Legplank|Legbordplank|Armleuning|Afdekrand|Zitrand|Hoedenplank|Plank|Plank hoofdeinde|Paneel|Zijplank|Afdekplank|Onderplank|Onderplank lat|Vleugelplank|Platformplank|Dekplank|Blad|Voet|Vloerplank)/;
const RUG = /^(Rugplank|Ruglat|Paneel|Plank hoofdeinde|Zijplank)/;   // zichtzijde is de voorkant/buitenkant
export function verbergSchroeven(model) {
  const inDeel = (d, p) => binnen(d, p, -0.3);
  const diepte = (d, p0, dir) => { let k = 0; while (k < 400 && inDeel(d, add(p0, mul(dir, k + 0.5)))) k += 0.5; return k; };
  const actueel = () => model.delen.filter((d) => d.soort !== 'bekleding');
  const vrij = (p, ...behalve) => !actueel().some((x) => !behalve.includes(x) && binnen(x, p, -0.5));
  // 1. schroeven met de kop in een zichtvlak, gegroepeerd per kruising (plank + regel)
  const groepen = new Map();
  for (const f of model.bevestiging) {
    if (f.soort !== 'schroef' || f.type === 'snedskruv' || f.verborgen) continue;
    const delen = actueel();
    const kop = delen.find((x) => binnen(x, add(f.pos, mul(f.dir, 1))));
    if (!kop || kop.soort !== 'balk' || !ZICHT.test(kop.naam)) continue;
    const kopVoor = mul(f.dir, -1);
    if (!RUG.test(kop.naam) && kopVoor[2] < 0.7) continue;
    if (Math.abs(dot(f.dir, kop.n)) < 0.9) continue;
    const kopT = diepte(kop, add(f.pos, mul(f.dir, 0.5)), f.dir) + 0.5;
    const C = add(f.pos, mul(f.dir, kopT));
    const ontv = delen.find((x) => x !== kop && binnen(x, add(C, mul(f.dir, 2))) && !binnen(x, add(C, mul(f.dir, -2))));   // echt eronder, niet een buurplank
    if (!ontv) continue;
    const k = `${delen.indexOf(kop)}|${delen.indexOf(ontv)}`;
    if (!groepen.has(k)) groepen.set(k, { kop, ontv, kopT, lijst: [] });
    groepen.get(k).lijst.push({ f, C });
  }
  const weg = new Set(), nieuw = [];
  let omgedraaid = 0, klossen = 0, pockets = 0;
  const klosMaat = ['45x45', '45x70', '34x70', '21x69', '21x43'].find((m) => model.cat.zoekDoorsnede?.(m, model.groepen)) ?? '45x45';
  const { t: kt, w: kw } = (() => { const [a1, b1] = klosMaat.split('x').map(Number); return { t: a1, w: b1 }; })();
  for (const { kop, ontv, kopT, lijst } of groepen.values()) {
    const f0 = lijst[0].f, dir = f0.dir, kopVoor = mul(dir, -1);
    const inslag = Math.max(10, Math.min(kopT - 6, 30));
    // a. omdraaien: elke schroef door de regel heen (van onderaf / van achteren)
    const plannen = lijst.map(({ f, C }) => {
      const T = diepte(ontv, add(C, mul(dir, 0.5)), dir) + 0.5;
      const E = add(C, mul(dir, T));
      const pad = Array.from({ length: Math.ceil(T / 4) }, (_, i) => add(C, mul(dir, (i + 0.5) * 4)));
      const ok = T >= 15 && pad.every((p) => vrij(p, ontv)) && vrij(add(E, mul(dir, 3))) && T + inslag <= 160 && binnen(kop, add(C, mul(kopVoor, inslag - 1)));
      // kies een schroef die echt in de zichtplank grijpt (≥ 8 mm) maar er niet doorheen komt (≥ 6 mm eronder)
      const types = [...(['traskruv', 'trallskruv'].includes(f.type) ? [f.type] : []), 'konstruktionsskruv5', 'konstruktionsskruv6'];
      let keuze = null;
      const gMin = Math.min(inslag, 15), gMax = kopT - 6;
      for (const ty of types) { const l = (model.cat.bev.schroeven[ty]?.lengtes ?? []).find((x) => x >= T + gMin && x <= T + gMax); if (l) { keuze = { ty, l, cb: 0 }; break; } }
      // past geen lengte precies: kop verzinken (verzinkgat van onderaf), zodat de punt toch goed in de plank grijpt
      if (!keuze) for (const ty of types) {
        const l = [...(model.cat.bev.schroeven[ty]?.lengtes ?? [])].reverse().find((x) => x <= T + gMax && x >= T + gMin - Math.min(40, T / 2));
        if (l) { keuze = { ty, l, cb: Math.max(0, T + Math.min(gMax, Math.max(gMin, 15)) - l) }; break; }
      }
      const P = keuze ? add(E, mul(kopVoor, keuze.cb)) : E, Tb = T - (keuze?.cb ?? 0);
      return { ok: ok && !!keuze, s: keuze && { pos: P, dir: kopVoor, door: Tb, ontvang: kopT, inslag: keuze.l - Tb, type: keuze.ty, label: `${f.label} – van onderaf${keuze.cb ? ` (kop ${Math.round(keuze.cb)} mm verzonken, gat Ø10)` : ''} (onzichtbaar)`, bron: f } };
    });
    for (const { f } of lijst) weg.add(f);
    if (plannen.every((p) => p.ok)) { for (const p of plannen) nieuw.push(p.s); omgedraaid += plannen.length; continue; }
    // b. één klos naast de regel, onder de plank, over alle schroeven van deze kruising
    const U = Math.abs(dot(ontv.U, dir)) < 0.9 ? ontv.U : ontv.V;
    const e = norm(cross(dir, U));
    const proj = lijst.map(({ C }) => dot(C, U));
    const Cm = lijst[0].C, u0 = Math.min(...proj) - dot(Cm, U), u1 = Math.max(...proj) - dot(Cm, U);
    const Lk = Math.max(70, u1 - u0 + 50), um = (u0 + u1) / 2;
    let gelukt = false;
    // eerst de kant naar het midden van het meubel proberen (klos uit het zicht, niet onder een overstek)
    const mid = (() => { const ds = actueel(); const m = [0, 0, 0]; for (const d of ds) for (let i = 0; i < 3; i++) m[i] += d.oorsprong[i] / ds.length; return m; })();
    const kanten = dot(sub(mid, lijst[0].C), e) >= 0 ? [1, -1] : [-1, 1];
    for (const s of kanten) {
      const es = mul(e, s);
      const w1 = diepte(ontv, add(Cm, mul(dir, 5)), es);
      const S = add(add(Cm, mul(es, w1)), mul(U, um));      // midden van de klos op het zijvlak van de regel, in het contactvlak
      const hoeken = [add(S, mul(U, -Lk / 2)), add(add(S, mul(U, -Lk / 2)), mul(es, kw)), add(add(S, mul(U, Lk / 2)), mul(es, kw)), add(S, mul(U, Lk / 2))];
      if (!binnen(kop, add(add(S, mul(es, kw / 2)), mul(dir, -2)))) continue;   // de plank moet boven de klos liggen
      let k;
      try { k = model.deel({ naam: 'Klos (onzichtbare bevestiging)', doorsnede: klosMaat, poly: hoeken, n: dir, as: U, lengte: Lk, opmerking: 'lijmen en schroeven tegen de regel; plank van onderaf vastschroeven' }); } catch { continue; }
      // botst de klos ergens mee? dan weer weghalen en de andere kant proberen
      if (actueel().some((x) => x !== k && doordringing(x, k) > 0.6)) { model.delen.splice(model.delen.indexOf(k), 1); continue; }
      // klos–regel: twee schroeven waarvan de punt in de regel eindigt (de regel kan korter zijn dan de klos)
      const kPos = (d2) => add(add(add(S, mul(es, kw)), mul(U, d2)), mul(dir, kt / 2));
      const raak = (d2) => binnen(ontv, add(kPos(d2), mul(es, -(kw + Math.min(30, w1) - 1))));
      const kand = [-20, 20, -10, 10, 0, -30, 30].filter((d2) => Math.abs(d2) <= Lk / 2 - 12 && raak(d2));
      const d2s = kand.length >= 2 ? [kand[0], kand.find((x) => Math.abs(x - kand[0]) >= 16) ?? null] : [];
      if (d2s.length < 2 || d2s[1] == null) { model.delen.splice(model.delen.indexOf(k), 1); continue; }
      for (const d2 of d2s) nieuw.push({ pos: kPos(d2), dir: mul(es, -1), door: kw, ontvang: w1 * 2, inslag: Math.min(30, w1), type: 'konstruktionsskruv5', label: 'klos–regel (+ lijm)' });
      for (const { f, C } of lijst) nieuw.push({ pos: add(add(C, mul(es, w1 + kw / 2 - dot(sub(C, Cm), es))), mul(dir, kt)), dir: kopVoor, door: kt, ontvang: kopT, inslag, type: kt + inslag <= 60 ? 'traskruv' : 'konstruktionsskruv5', label: `${f.label} – door klos (onzichtbaar)`, bron: f });
      klossen++; gelukt = true; break;
    }
    if (gelukt) continue;
    // c. laatste redmiddel: pocket holes vanuit de regel
    for (const { f, C } of lijst) { const ins = Math.max(9, Math.min(kopT - 6, 20)), dr = Math.max(15, 25 - ins); nieuw.push({ pos: add(C, mul(dir, dr)), dir: kopVoor, door: dr, ontvang: kopT, inslag: ins, type: 'snedskruv', label: `${f.label} – pocket hole (onzichtbaar)`, bron: f }); }
    pockets += lijst.length;
  }
  if (!weg.size) return { omgedraaid, klossen, pockets };
  model.bevestiging = model.bevestiging.filter((g) => !weg.has(g));
  for (const n of nieuw) {
    const voor = model.bevestiging.length;
    model.schroef(n);
    const g = model.bevestiging[voor]; if (!g) continue;
    g.verborgen = true;
    for (const s of model.samenstellingen ?? []) if (n.bron && s.bev.includes(n.bron)) s.bev.push(g);
  }
  for (const s of model.samenstellingen ?? []) s.bev = s.bev.filter((g) => !weg.has(g));
  if (klossen) model.melding('info', `Onzichtbare bevestiging: ${klossen} klos(sen) (${klosMaat.replace('x', '×')}) onder zichtvlakken waar schroeven door de regel heen niet konden.`);
  return { omgedraaid, klossen, pockets };
}
