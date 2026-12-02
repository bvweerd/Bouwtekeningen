// Bouwstenen – basis: lokaal assenstelsel, vastzetten van planken op wat erachter zit,
// en panelen van planken. De guards uit CLAUDE.md zitten hierin ingebouwd:
//  - planken vullen een vlak exact (volle planken, rest gerept; of allemaal gelijk);
//  - elke plank zit vast op elk onderdeel erachter, met 2 schroeven per kruising waar dat kan;
//  - standaard van binnenuit geschroefd (door het hoekbalkje/de regel/paal heen), dus geen
//    schroefkoppen in het zichtvlak;
//  - schroeflengte zo dat de punt ≥ 6 mm onder het zichtvlak blijft.
import { binnen } from '../controle.js';
import { norm } from '../model.js';
import { parseMaat } from '../catalogus.js';
import { verdeelPlanken } from '../ontwerpen/verdeel.js';

const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];

/**
 * Lokaal assenstelsel: u en v horizontaal (as-parallel), z omhoog.
 *   const A = assen(b, { o: [x, y, z], u: [1, 0, 0], v: [0, 1, 0] });
 *   A.blok('Regel', '45x70', [u0, v0, z0], [u1, v1, z1]);
 */
export function assen(b, { o = [0, 0, 0], u = [1, 0, 0], v = [0, 1, 0] } = {}) {
  const Z = [0, 0, 1];
  const p = (a, c, z) => [0, 1, 2].map((i) => o[i] + a * u[i] + c * v[i] + z * Z[i]);
  const d = (a, c, z) => [0, 1, 2].map((i) => a * u[i] + c * v[i] + z * Z[i]);
  const rel = (w) => [w[0] - o[0], w[1] - o[1], w[2] - o[2]];
  const A = {
    b, p, d,
    uOf: (w) => dot(rel(w), u), vOf: (w) => dot(rel(w), v), zOf: (w) => w[2] - o[2],
    blok(naam, maat, a, c, extra = {}) {
      const P1 = p(...a), P2 = p(...c);
      return b.blok({ naam, doorsnede: maat, min: P1.map((x, i) => Math.min(x, P2[i])), max: P1.map((x, i) => Math.max(x, P2[i])), ...extra });
    },
    deel(naam, maat, poly, n, as, extra = {}) {
      return b.deel({ naam, doorsnede: maat, poly: poly.map((q) => p(...q)), n: d(...n), as: norm(d(...as)), ...extra });
    },
    schroef(pos, dir, o2) { return b.schroef({ pos: p(...pos), dir: norm(d(...dir)), ...o2 }); },
    gat(pos, dir, o2) { return b.gat({ pos: p(...pos), dir: norm(d(...dir)), ...o2 }); },
    /** omvang [min, max] van een onderdeel langs een lokale as ('u' | 'v' | 'z') */
    omvang(deel, as) { const f = A[as + 'Of']; const xs = [...deel.onder, ...deel.boven].map(f); return [Math.min(...xs), Math.max(...xs)]; },
    /** nieuw assenstelsel binnen dit (verschoven en/of met andere u/v-richting) */
    sub({ o: o2 = [0, 0, 0], u: u2 = [1, 0, 0], v: v2 = [0, 1, 0] } = {}) { return assen(b, { o: p(...o2), u: d(...u2), v: d(...v2) }); },
  };
  return A;
}

/** Onderdeel op een punt (wereldcoördinaten), behalve de genoemde. */
export function onderdeelOp(b, pt, behalve = [], filter = null) {
  return b.delen.find((x) => x.soort !== 'bekleding' && !behalve.includes(x) && (!filter || filter.test(x.naam)) && binnen(x, pt, -2));
}

/** Aaneengesloten stukken langs s waar hetzelfde onderdeel achter het punt f(s) zit. */
function stukken(b, f, s0, s1, behalve, filter) {
  const uit = []; let cur = null;
  for (let s = s0 + 5; s <= s1 - 5; s += 2) {
    const d = onderdeelOp(b, f(s), behalve, filter);
    if (d && cur && cur.d === d) cur.c = s;
    else { if (cur) uit.push(cur); cur = d ? { d, a: s, c: s } : null; }
  }
  if (cur) uit.push(cur);
  return uit.filter((r) => r.c - r.a >= 8);
}
const posities = (a, c) => { const L = c - a; if (L < 260) return [(a + c) / 2]; const n = Math.max(2, Math.ceil(L / 500) + 1); return Array.from({ length: n }, (_, i) => a + 40 + (i * (L - 80)) / (n - 1)); };

/**
 * Plank vastzetten op alles wat erachter zit. De plank beslaat [r0, r1] dwars en [s0, s1] in de lengte;
 * achter(s, r) geeft het wereldpunt net achter de plank, rOf(wereldpunt) de r-coördinaat.
 * plaats(s, r, onderdeel) zet de schroef. Per onderdeel 2 schroeven binnen de overlap
 * (boven elkaar als het past, anders naast elkaar), lange overlappen om de ± 50 cm.
 */
export function vastzetten(b, { r0, r1, s0, s1, achter, rOf, plaats, behalve = [], filter = null }) {
  const hw = r1 - r0, mid = (r0 + r1) / 2, per = new Map();
  for (const t of [r0 + 10, mid - hw / 4, mid, mid + hw / 4, r1 - 10]) for (const r of stukken(b, (x) => achter(x, t), s0, s1, behalve, filter)) {
    const e = per.get(r.d) ?? { a: r.a, c: r.c }; e.a = Math.min(e.a, r.a); e.c = Math.max(e.c, r.c); per.set(r.d, e);
  }
  let n = 0;
  for (const [d, r] of per) {
    const ts = [...d.onder, ...d.boven].map(rOf);
    const lo = Math.max(r0, Math.min(...ts)) + 8, hi = Math.min(r1, Math.max(...ts)) - 8;
    if (hi < lo) continue;
    const rijen = hw < 70 ? [(lo + hi) / 2] : hi - lo >= 30 ? [lo + 4, hi - 4] : [(lo + hi) / 2];
    for (const sm of posities(r.a, r.c)) {
      const ss = rijen.length === 1 && hw >= 70 && r.c - r.a >= 40 ? [sm - 12, sm + 12].map((x) => Math.min(Math.max(x, r.a + 8), r.c - 8)) : [sm];
      for (const t of rijen) for (const x of ss) if (binnen(d, achter(x, t), -3)) { plaats(x, t, d); n++; }
    }
  }
  return n;
}

/** Schroeftype bij een totale lengte (houtschroef binnen, terras-/constructieschroef langer). */
export const schroefType = (L, buiten = false) => (L <= 60 ? (buiten ? 'trallskruv' : 'traskruv') : L <= 120 ? 'konstruktionsskruv5' : 'konstruktionsskruv6');

/** Verdeling van planken over [a0, a1]: 'vol' = volle planken + laatste gerept, 'gelijk' = allemaal even breed. */
export function verdeling(a0, a1, w, gap, soort = 'vol') {
  if (soort === 'vol') return verdeelPlanken(a0, a1, w, gap, 60);
  let n = Math.max(1, Math.ceil((a1 - a0 + gap) / (w + gap) - 1e-9));
  let bw = (a1 - a0 - (n - 1) * gap) / n;
  if (bw > w + 1e-6) { n++; bw = (a1 - a0 - (n - 1) * gap) / n; }
  return Array.from({ length: n }, (_, i) => ({ a0: a0 + i * (bw + gap), a1: a0 + i * (bw + gap) + bw, rip: bw < w - 0.01 ? bw : undefined }));
}

/**
 * Paneel van planken in het vlak v = vlak; de planken liggen aan de kant `kant` (+1/−1) van dat vlak,
 * de ondergrond (regels, hoekbalkjes, palen) aan de andere kant.
 *   richting 'liggend': planken lang langs u (s = u), gestapeld langs z (r = z)
 *   richting 'staand' : planken lang langs z (s = z), naast elkaar langs u (r = u)
 * bevestiging 'binnen' (standaard): van achteren door de ondergrond in de plank; 'buiten': door de plank.
 */
export function paneel(A, { naam, maat, s: [s0, s1], r: [r0, r1], vlak, kant = 1, richting = 'liggend', verdeling: soort = 'vol', spleet = 3, bevestiging = 'binnen', label, filter = null, extra = {}, buiten = false }) {
  const { t, w } = parseMaat(maat);
  const [va, vc] = kant > 0 ? [vlak, vlak + t] : [vlak - t, vlak];
  const pl = verdeling(r0, r1, w, spleet, soort).map((q) => ({
    q,
    d: richting === 'liggend'
      ? A.blok(naam, maat, [s0, va, q.a0], [s1, vc, q.a1], { rip: q.rip, ripSneden: q.rip ? 1 : 0, ...extra })
      : A.blok(naam, maat, [q.a0, va, s0], [q.a1, vc, s1], { rip: q.rip, ripSneden: q.rip ? 1 : 0, ...extra }),
  }));
  const alle = pl.map((x) => x.d);
  if (!bevestiging) return alle;
  const vAchter = vlak - kant * 6;
  const pt = (s, r) => (richting === 'liggend' ? A.p(s, vAchter, r) : A.p(r, vAchter, s));
  const rOf = richting === 'liggend' ? A.zOf : A.uOf;
  for (const { q } of pl) vastzetten(A.b, {
    r0: q.a0, r1: q.a1, s0, s1, achter: pt, rOf, behalve: alle, filter,
    plaats: (s, r, d) => {
      const loc = (vv) => (richting === 'liggend' ? [s, vv, r] : [r, vv, s]);
      if (bevestiging === 'binnen') {
        const [a, c] = A.omvang(d, 'v'), ver = kant > 0 ? a : c, door = Math.abs(vlak - ver), ins = Math.max(9, t - 6);
        if (door + ins > 160) return;
        A.schroef(loc(ver), [0, kant, 0], { door, ontvang: t, inslag: ins, type: schroefType(door + ins, buiten), label: `${label ?? naam.toLowerCase()} (van binnenuit)` });
      } else {
        A.schroef(loc(vlak + kant * t), [0, -kant, 0], { door: t, ontvang: 45, inslag: 30, type: schroefType(t + 30, buiten), label: label ?? naam.toLowerCase() });
      }
    },
  });
  return alle;
}

/**
 * Horizontale laag planken (bodem, legplank, bovenblad, zitting) in het vlak z = vlak; planken lang
 * langs u, naast elkaar langs v; kant +1 = de planken liggen bovenop het vlak.
 * bevestiging 'binnen': van onderaf door de ondergrond (regel, lat, balkje) omhoog in de plank.
 */
export function laag(A, { naam, maat, s: [s0, s1], r: [r0, r1], vlak, kant = 1, verdeling: soort = 'vol', spleet = 3, bevestiging = 'binnen', label, filter = null, extra = {}, verlijmd = false, buiten = false }) {
  const { t, w } = parseMaat(maat);
  const [za, zc] = kant > 0 ? [vlak, vlak + t] : [vlak - t, vlak];
  const pl = verdeling(r0, r1, w, verlijmd ? 0 : spleet, soort).map((q) => {
    const d = A.blok(naam, maat, [s0, q.a0, za], [s1, q.a1, zc], { rip: q.rip, ripSneden: q.rip ? 1 : 0, ...extra });
    if (verlijmd) d.verlijmd = true;
    return { q, d };
  });
  const alle = pl.map((x) => x.d);
  if (bevestiging) for (const { q } of pl) vastzetten(A.b, {
    r0: q.a0, r1: q.a1, s0, s1, achter: (s, r) => A.p(s, r, vlak - kant * 6), rOf: A.vOf, behalve: alle, filter,
    plaats: (s, r, d) => {
      if (bevestiging === 'binnen') {
        const [a, c] = A.omvang(d, 'z'), ver = kant > 0 ? a : c, door = Math.abs(vlak - ver), ins = Math.max(9, t - 6);
        if (door + ins > 160) return;                   // ondergrond te hoog (bv. een paal tot de vloer): daar niet
        A.schroef([s, r, ver], [0, 0, kant], { door, ontvang: t, inslag: ins, type: schroefType(door + ins, buiten), label: `${label ?? naam.toLowerCase()} (van onderaf)` });
      } else A.schroef([s, r, vlak + kant * t], [0, 0, -kant], { door: t, ontvang: 45, inslag: 30, type: schroefType(t + 30, buiten), label: label ?? naam.toLowerCase() });
    },
  });
  return { planken: alle, verdeling: pl.map((x) => x.q) };
}

/** Pocket-hole schroeven aan het eind van een regel, in het naastliggende onderdeel (onzichtbaar aan de binnenkant). */
export function pocket(A, { pos, dir, n = 2, dz = 20, label, door = 12, ontvangDikte = 45 }) {
  const inslag = Math.max(10, Math.min(25, ontvangDikte - 7));   // punt blijft binnen het ontvangende deel
  for (let i = 0; i < n; i++) A.schroef([pos[0], pos[1], pos[2] + (n > 1 ? (i - (n - 1) / 2) * dz : 0)], dir, { door, ontvang: ontvangDikte, inslag, type: 'snedskruv', label: `${label} (pocket hole, binnenkant)` });
}

/**
 * Hoekklos (hoekbalkje): een balkje in de binnenhoek van twee (of meer) onderdelen, van binnenuit
 * in elk onderdeel geschroefd – in plaats van pocket holes of schroeven door een zichtvlak.
 *   hoekklos(A, { van: [u0, v0, z0], tot: [u1, v1, z1], doelen: [{ dir: [-1, 0, 0], dikte: 45, label }] })
 * dir = richting van de klos naar het onderdeel; dikte = dikte van dat onderdeel in die richting.
 * Per doel twee schroeven (verdeeld over de langste zijde van het contactvlak), + lijm.
 */
export function hoekklos(A, { van, tot, doelen, naam = 'Hoekklos', maat = '45x45', opmerking = 'lijmen en schroeven', extra = {} }) {
  const k = A.blok(naam, maat, van, tot, { opmerking, ...extra });
  const lo = van.map((x, i) => Math.min(x, tot[i])), hi = van.map((x, i) => Math.max(x, tot[i]));
  for (const { dir, dikte = 45, label } of doelen) {
    const as = dir.findIndex((x) => x !== 0), sgn = Math.sign(dir[as]);
    const door = hi[as] - lo[as], inslag = Math.max(10, Math.min(30, dikte - 7));
    const vrij = [0, 1, 2].filter((i) => i !== as), lang = hi[vrij[0]] - lo[vrij[0]] >= hi[vrij[1]] - lo[vrij[1]] ? vrij[0] : vrij[1];
    for (const f of [0.28, 0.72]) {
      const pos = [0, 1, 2].map((i) => (i === as ? (sgn > 0 ? lo[i] : hi[i]) : i === lang ? lo[i] + f * (hi[i] - lo[i]) : (lo[i] + hi[i]) / 2));
      A.schroef(pos, dir, { door, ontvang: dikte, inslag, type: door + inslag <= 60 ? 'traskruv' : 'konstruktionsskruv5', label: `${label} (hoekklos + lijm)` });
    }
  }
  A.b.lijm += 1;
  return k;
}

/** Convexe veelhoek (2D) knippen met het halfvlak n·p <= c (Sutherland–Hodgman). */
export function knip(poly, n, c) {
  const uit = [], f = (p) => n[0] * p[0] + n[1] * p[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa <= 1e-9) uit.push(a);
    if ((fa < -1e-9 && fb > 1e-9) || (fa > 1e-9 && fb < -1e-9)) { const t = fa / (fa - fb); uit.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return uit;
}

/**
 * Schoor tussen twee klampen/regels in een vlak (Z-deur, staldeur, hek): de hartlijn loopt van de binnenhoek
 * onder (u0, v0) naar de binnenhoek boven (u1, v1); de uiteinden zijn zó afgezaagd dat de schoor met een vlakke
 * snede óp de klamp drukt (geen puntcontact) en met een korte haakse neus gelijk ligt met het eind van de klamp.
 *   A: assen (u = langs de klamp, v = dikte-richting, z = omhoog); (u0, v0)/(u1, v1) = (u, z) van de binnenhoeken
 *   vlak: v van de achterkant van de schoor (hij wordt in +v geëxtrudeerd); maat: doorsnede (bv. '22x95')
 * Geeft { deel, hart(u) → v } terug (hart: hartlijn, voor de schroefposities).
 */
export function schoor(A, { naam = 'Schoor', maat, u0, v0, u1, v1, vlak = 0, opmerking, extra = {} }) {
  const { t, w } = parseMaat(maat);
  const L = Math.hypot(u1 - u0, v1 - v0), d = [(u1 - u0) / L, (v1 - v0) / L], m = [-d[1], d[0]], e = 2 * w;
  const P = (p, s, r) => [p[0] + d[0] * s + m[0] * r, p[1] + d[1] * s + m[1] * r];
  let poly = [P([u0, v0], -e, -w / 2), P([u1, v1], e, -w / 2), P([u1, v1], e, w / 2), P([u0, v0], -e, w / 2)];
  const ua = Math.min(u0, u1), ub = Math.max(u0, u1);
  poly = knip(poly, [0, -1], -v0); poly = knip(poly, [0, 1], v1); poly = knip(poly, [-1, 0], -ua); poly = knip(poly, [1, 0], ub);
  const s = poly.map((p) => (p[0] - u0) * d[0] + (p[1] - v0) * d[1]);
  const hoek = Math.atan2(Math.abs(v1 - v0), Math.abs(u1 - u0));
  const deel = A.b.deel({
    naam, doorsnede: maat, poly: poly.map(([u, z]) => A.p(u, vlak, z)), n: norm(A.d(0, 1, 0)), as: norm(A.d(d[0], 0, d[1])),
    lengte: Math.max(...s) - Math.min(...s), hoekA: +(90 - (hoek * 180) / Math.PI).toFixed(1), hoekB: +(90 - (hoek * 180) / Math.PI).toFixed(1),
    opmerking: opmerking ?? 'uiteinden: vlakke snede die op de klamp drukt + korte haakse neus gelijk met het eind van de klamp', ...extra,
  });
  return { deel, t, w, hart: (u) => v0 + ((u - u0) / (u1 - u0)) * (v1 - v0) };
}
