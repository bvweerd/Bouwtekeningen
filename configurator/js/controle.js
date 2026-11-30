// Automatische controle van het model (de "review" die bij elke wijziging draait):
//  1. onderdelen mogen elkaar niet doordringen
//  2. elke bout moet over zijn hele klemlengte door hout gaan
//  3. elke schroef moet met zijn punt in een ander onderdeel eindigen en mag
//     er niet uitsteken
//  4. boutgaten niet te dicht bij de rand
//  5. alle onderdelen vormen één geheel (raken elkaar of zijn verbonden)

import { dot, sub, add, mul, cross, norm, len } from './model.js';

const TOL = 0.6;

function binnen(d, p, tol = TOL) {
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
  const delen = res.model.delen;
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
      if (!kop) melding('fout', `Controle: schroef (${f.label}) begint niet in hout.`);
      else if (!ontvanger) {
        const inKop = binnen(kop, punt);
        melding(inKop ? 'let op' : 'fout', inKop ? `Controle: schroef (${f.label}) komt niet in het tweede onderdeel.` : `Controle: schroef (${f.label}) steekt uit of mist het tweede onderdeel.`);
      }
    }
  }
  return { meldingen: fouten, telling: { delen: delen.length, bouten: nB, schroeven: nS } };
}
