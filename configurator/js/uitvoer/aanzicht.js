// Aanzichten en zichtbaarheid, gedeeld door de werktekeningen en de handleiding:
//  - VIEWS (voor, zij, boven, iso) en de projectie op het papier;
//  - tekenVolgorde: schildersalgoritme met scheidingsvlakken;
//  - verborgen: ligt er hout tussen een punt (schroefkop, lijmnaad) en de kijker (ray-marching langs de kijkrichting).
//
// Wat per onderdeel en per aanzicht vastligt, wordt één keer berekend en onthouden: de projectie en omhulling per
// deel, de onderlinge volgorde per paar delen, en per punt en deel of het deel de zichtlijn blokkeert. Tekening en
// handleiding vragen dat voor verschillende deelverzamelingen (hele model, samenstelling, stap) en delen het zo.
// De caches zijn WeakMaps op de (onveranderlijke) onderdelen en punten: ze verdwijnen met het model en veranderen
// de uitvoer niet – het resultaat is bit voor bit hetzelfde als zonder cache.
import { dot, sub, add, mul, norm, binnenStrikt } from '../kern/geo.js';

export const VIEWS = {
  voor: { d: [0, 1, 0], r: [1, 0, 0], u: [0, 0, 1], titel: 'VOORAANZICHT' },
  zij: { d: [1, 0, 0], r: [0, -1, 0], u: [0, 0, 1], titel: 'ZIJAANZICHT (LINKS)' },
  boven: { d: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], titel: 'BOVENAANZICHT' },
  iso: { d: norm([-1, 1, -1]), r: norm([1, 1, 0]), u: norm([-1, 1, 2]), titel: 'ISOMETRIE' },
};

/** Projectie op het papiervlak van aanzicht V: [rechts, omhoog]. */
export const proj = (p, V) => [dot(p, V.r), dot(p, V.u)];

/** Cache per sleutelobject, per aanzicht: WeakMap(obj) → Map(V) → waarde. */
function perAanzicht() {
  const wm = new WeakMap();
  return {
    get: (obj, V) => wm.get(obj)?.get(V),
    set: (obj, V, w) => { let m = wm.get(obj); if (!m) wm.set(obj, (m = new Map())); m.set(V, w); return w; },
  };
}

// ---------- tekenvolgorde (schildersalgoritme met scheidingsvlakken) ----------
// Voor twee convexe, niet-overlappende delen bestaat er een vlak (een zijvlak
// van een van beide) dat ze scheidt. Het deel aan de kant van de kijker wordt
// later getekend. Daarna topologisch sorteren; bij een cyclus valt het terug op diepte.
function omhulling(pts) { // convexe omhulling 2D (monotone chain)
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && kr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (hi.length >= 2 && kr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

function overlap2D(A, B, eps = 0.5) { // scheidende-as-test; geeft overlapdiepte (0 = los)
  let min = Infinity;
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length];
    const n = [a[1] - b[1], b[0] - a[0]]; const l = Math.hypot(...n) || 1;
    const pa = A.map((q) => (q[0] * n[0] + q[1] * n[1]) / l), pb = B.map((q) => (q[0] * n[0] + q[1] * n[1]) / l);
    const o = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
    if (o <= eps) return 0;
    min = Math.min(min, o);
  }
  return min;
}

const infoCache = perAanzicht();
/** Projectie, omhulling en diepte van één deel in aanzicht V. */
function info(d, V) {
  const c = infoCache.get(d, V);
  if (c) return c;
  const pts = [...d.onder, ...d.boven];
  const pr = pts.map((p) => proj(p, V));
  return infoCache.set(d, V, {
    pts, diepte: dot(d.midden, V.d), hull: omhulling(pr),
    a0: Math.min(...pr.map((q) => q[0])), a1: Math.max(...pr.map((q) => q[0])),
    b0: Math.min(...pr.map((q) => q[1])), b1: Math.max(...pr.map((q) => q[1])),
  });
}

/** 1: B ligt vóór A (B later tekenen), -1: andersom, 0: onbekend. */
function voor(A, B, V) {
  for (const [P, Q, sg] of [[A, B, 1], [B, A, -1]]) {
    const qPts = info(Q, V).pts;
    for (const fv of P.vlakken) {
      if (qPts.every((p) => dot(sub(p, fv.c), fv.n) >= -0.5)) {
        const kijkerBuiten = dot(fv.n, V.d) < 0;
        return (kijkerBuiten ? 1 : -1) * sg;
      }
    }
  }
  return 0;
}

const paarCache = perAanzicht();
/** Overlap op het papier en volgorde van het geordende paar (A, B); null als de omhullende rechthoeken los liggen. */
function paar(A, B, V) {
  let m = paarCache.get(A, V);
  if (!m) m = paarCache.set(A, V, new WeakMap());
  if (m.has(B)) return m.get(B);
  const a = info(A, V), b = info(B, V);
  let uit = null;
  if (!(a.a1 <= b.a0 + 1e-6 || b.a1 <= a.a0 + 1e-6 || a.b1 <= b.b0 + 1e-6 || b.b1 <= a.b0 + 1e-6)) {
    const w = overlap2D(a.hull, b.hull);
    uit = w ? { w, r: voor(A, B, V) } : null;
  }
  m.set(B, uit);
  return uit;
}

/** Statistiek: hoe vaak de volgorde een kring had die op overlap werd gebroken (alleen ter informatie). */
export const statistiek = { cycli: 0 };

/** Tekenvolgorde (achter → voor) van `delen` in aanzicht V. */
export function tekenVolgorde(delen, V) {
  const n = delen.length;
  const inf = delen.map((d) => info(d, V));
  const na = Array.from({ length: n }, () => []);
  const inGraad = new Array(n).fill(0);
  const gewicht = Array.from({ length: n }, () => []); // inkomende eisen met overlapdiepte
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const p = paar(delen[i], delen[j], V);
    if (!p) continue;
    const { w, r } = p;
    if (r > 0) { na[i].push(j); inGraad[j]++; gewicht[j].push([i, w]); } else if (r < 0) { na[j].push(i); inGraad[i]++; gewicht[i].push([j, w]); }
  }
  const klaar = new Array(n).fill(false), volg = [];
  for (let k = 0; k < n; k++) {
    let kies = -1;
    for (let i = 0; i < n; i++) if (!klaar[i] && inGraad[i] === 0 && (kies < 0 || inf[i].diepte > inf[kies].diepte)) kies = i;
    if (kies < 0) { // kring: breek de zwakste eisen (kleinste zichtbare overlap)
      statistiek.cycli++;
      let beste = Infinity;
      for (let i = 0; i < n; i++) if (!klaar[i]) {
        const g = gewicht[i].filter(([k]) => !klaar[k]).reduce((t, [, w]) => t + w, 0);
        if (g < beste - 1e-9 || (Math.abs(g - beste) < 1e-9 && inf[i].diepte > inf[kies].diepte)) { beste = g; kies = i; }
      }
    }
    klaar[kies] = true; volg.push(delen[kies]);
    for (const j of na[kies]) inGraad[j]--;
  }
  return volg;
}

// ---------- zichtbaarheid (ray-marching) ----------
// Een punt is verborgen als een monsterpunt op de zichtlijn naar de kijker (p − k·V.d, k = start, start + stap, …
// < 1500 mm) strikt in een deel ligt. Per (punt, aanzicht, monstering) en per deel wordt dat één keer bepaald.
// Snel en toch exact: per zijvlak is "monsterpunt binnen" lineair in k; dat geeft een k-interval waarbuiten geen
// monster kan liggen (met ruime marge voor afronding). Alleen de monsters binnen dat interval worden echt getoetst,
// met precies dezelfde berekening als voorheen.
const TOL = -0.5, MARGE = 1e-3, BEREIK = 1500;

const blokCache = perAanzicht();
/** Blokkeert deel d de zichtlijn vanaf `pos` (sleutel: het object `item`) in aanzicht V? */
function blokkeert(item, pos, V, start, stap, d) {
  const sleutel = `${start}/${stap}`;
  let per = blokCache.get(item, V);
  if (!per) per = blokCache.set(item, V, new Map());
  let m = per.get(sleutel);
  if (!m) per.set(sleutel, (m = new WeakMap()));
  if (m.has(d)) return m.get(d);
  // k-interval waarin het punt binnen alle zijvlakken kan liggen: a + b·k < TOL (+ marge)
  let lo = -Infinity, hi = Infinity;
  for (const v of d.vlakken) {
    const a = dot(sub(pos, v.c), v.n), b = -dot(V.d, v.n), grens = TOL + MARGE - a;
    if (Math.abs(b) < 1e-12) { if (grens <= 0) { lo = Infinity; break; } continue; }
    if (b > 0) hi = Math.min(hi, grens / b); else lo = Math.max(lo, grens / b);
  }
  let uit = false;
  if (lo < hi) {
    const k0 = Math.max(start, start + Math.ceil((lo - MARGE - start) / stap) * stap);
    for (let k = k0; k < BEREIK && k <= hi + MARGE && !uit; k += stap) uit = binnenStrikt(d, add(pos, mul(V.d, -k)), TOL);
  }
  m.set(d, uit);
  return uit;
}

/**
 * Ligt er een deel uit `delen` (dat door `filter` komt) tussen `pos` en de kijker? `item` is het object waar het
 * punt bij hoort (bevestiging, lijmnaad) en dient als cachesleutel.
 * @param {object} item @param {number[]} pos @param {any} V @param {any[]} delen
 * @param {{ start: number, stap: number, filter?: (d: any) => boolean }} monstering
 */
export function verborgen(item, pos, V, delen, { start, stap, filter }) {
  return delen.some((d) => (!filter || filter(d)) && blokkeert(item, pos, V, start, stap, d));
}
