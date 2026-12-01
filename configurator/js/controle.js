// Automatische controle van het model (de "review" die bij elke wijziging draait):
//  1. onderdelen mogen elkaar niet doordringen
//  2. elke bout moet over zijn hele klemlengte door hout gaan
//  3. elke schroef moet met zijn punt in een ander onderdeel eindigen en mag
//     er niet uitsteken
//  4. boutgaten niet te dicht bij de rand
//  5. alle onderdelen vormen één geheel (raken elkaar of zijn verbonden)
//  6. een plank van ≥ 70 mm breed zit per kruising met minstens 2 schroeven vast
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
  const gezien = new Set(delen.length ? [0] : []), stapel = delen.length ? [0] : [];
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
          let zij = Infinity, kop = Infinity;
          for (let i = 0; i < pr.length; i++) {
            const a = pr[i], b2 = pr[(i + 1) % pr.length];
            const e = [b2[0] - a[0], b2[1] - a[1]], L = Math.hypot(...e) || 1;
            const afst = Math.abs((P[0] - a[0]) * e[1] - (P[1] - a[1]) * e[0]) / L;
            if (Math.abs(e[0] / L) > 0.9) zij = Math.min(zij, afst); else kop = Math.min(kop, afst);
          }
          if (zij < 2 * f.d) melding('let op', `Controle: boutgat in ${naam(d)} ligt ${Math.round(zij)} mm van de zijkant (min. ${2 * f.d}).`);
          if (kop < 4 * f.d) melding('fout', `Controle: boutgat in ${naam(d)} ligt ${Math.round(kop)} mm van de kopse kant (min. ${4 * f.d}) – splijtgevaar.`);
        }
      }
    } else {
      nS++;
      const kop = delen.find((x) => binnen(x, add(f.pos, mul(f.dir, 1))));
      const punt = add(f.pos, mul(f.dir, f.L - 1));
      const ontvanger = delen.find((x) => x !== kop && binnen(x, punt));
      if (kop && ontvanger && f.type !== 'snedskruv' && Math.abs(dot(f.dir, kop.n)) > 0.9) {
        const k = `${delen.indexOf(kop)}|${delen.indexOf(ontvanger)}`;
        // past er een tweede schroef in het contactvlak? (± 20 mm opzij, punt nog in het ontvangende deel)
        const ruimte = [mul(kop.U, 20), mul(kop.U, -20), mul(kop.V, 20), mul(kop.V, -20)].some((o) => binnen(ontvanger, add(add(f.pos, o), mul(f.dir, f.L - 1))) && binnen(kop, add(add(f.pos, o), mul(f.dir, 1))));
        paren.set(k, { kop, ontvanger, n: (paren.get(k)?.n ?? 0) + 1, ruimte: (paren.get(k)?.ruimte ?? false) || ruimte });
      }
      if (!kop) melding('fout', `Controle: schroef (${f.label}) begint niet in hout.`);
      else if (!ontvanger) {
        const inKop = binnen(kop, punt);
        melding(inKop ? 'let op' : 'fout', inKop ? `Controle: schroef (${f.label}) komt niet in het tweede onderdeel.` : `Controle: schroef (${f.label}) steekt uit of mist het tweede onderdeel.`);
      }
    }
  }
  // 6. minstens 2 schroeven per kruising bij brede planken
  const enkel = [...paren.values()].filter(({ kop, n, ruimte }) => n < 2 && ruimte && !kop.verlijmd && kop.soort === 'balk' && kop.t <= 45 && (kop.rip ?? kop.w) >= 70);
  if (enkel.length) {
    const voorbeelden = [...new Set(enkel.map(({ kop, ontvanger }) => `${naam(kop)} op ${naam(ontvanger)}`))];
    melding('fout', `Controle: ${enkel.length} kruising(en) met maar 1 schroef bij een plank ≥ 70 mm breed (min. 2, anders draait/splijt de plank): ${voorbeelden.slice(0, 3).join(', ')}${voorbeelden.length > 3 ? ' …' : ''}.`);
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
    if (f.soort !== 'schroef' || f.type === 'snedskruv') continue;
    const kop = delen.find((x) => binnen(x, add(f.pos, mul(f.dir, 1))));
    const ontv = kop && delen.find((x) => x !== kop && binnen(x, add(f.pos, mul(f.dir, f.L - 1))));
    if (!kop || !ontv || Math.abs(dot(f.dir, kop.n)) < 0.9) continue;
    if (kop.soort !== 'balk' || kop.verlijmd || kop.t > 45 || (kop.rip ?? kop.w) < 70) continue;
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
      const kopie = { ...f, pos: pc };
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
