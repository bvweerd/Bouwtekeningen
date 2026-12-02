// Overkapping: dakvlakken (beschot, PIR, EPDM), dakranden (boeideel, sierlijst), daktrim en vogelschroten.
import { norm } from '../../kern/geo.js';
import { verdeelPlanken } from '../../bouwstenen/verdeel.js';
import { BESCHOT, SIER, MAXL, kskr } from './maten.js';

/** Dakbeschot in stukken (naden op een balk, om en om verspringend), PIR en EPDM per dakvlak. */
export function dakvlakken(c) {
  const { b, p, L, D, ov, wing, inWingX, balkX, bw, hR, yK, fMain, fWing, zTopF } = c;
  const tPir = p.isolatie ? 30 : 0, tEpdm = 2;
  const vlakken = [];   // {x0, x1, y0, y1, f}
  vlakken.push({ x0: -ov, x1: L + ov, y0: wing ? yK : -ov, y1: D + ov, f: fMain, naam: 'hoofddak' });
  if (wing) {
    if (wing.xa - ov > -ov + 1) vlakken.push({ x0: -ov, x1: wing.xa - ov, y0: -ov, y1: yK, f: fMain, naam: 'hoek' });
    if (wing.xb + ov < L + ov - 1) vlakken.push({ x0: wing.xb + ov, x1: L + ov, y0: -ov, y1: yK, f: fMain, naam: 'hoek' });
    vlakken.push({ x0: wing.xa - ov, x1: wing.xb + ov, y0: -wing.L2 - ov, y1: yK, f: fWing, naam: 'vleugel' });
  }
  const normaal = (f, y) => { const g = (f(y + 1) - f(y - 1)) / 2; return norm([0, -g, 1]); };
  let dakM2 = 0, rij = 0;
  for (const v of vlakken) {
    const cs = balkX.filter((x) => x >= v.x0 - 1 && x + bw <= v.x1 + 1 && (v.naam !== 'vleugel' || inWingX(x, x + bw))).map((x) => x + bw / 2);
    for (const q of verdeelPlanken(v.y0, v.y1, 150, 0, 60)) {
      const ya = q.a0, yb = q.a1, n = normaal(v.f, (ya + yb) / 2);
      // lengte in stukken tot 5,4 m, naad op het hart van een balk, om en om verspringend
      const lim = rij++ % 2 ? MAXL - 1100 : MAXL;
      const delen = [];
      let s = v.x0;
      while (v.x1 - s > lim) { const c2 = cs.filter((c3) => c3 > s + 600 && c3 - s <= lim).pop(); if (c2 === undefined) break; delen.push([s, c2]); s = c2; }
      delen.push([s, v.x1]);
      for (const [xa, xb] of delen) {
        const Z = (y) => zTopF(v.f(y));
        b.deel({ naam: 'Dakbeschot', doorsnede: BESCHOT, poly: [[xa, ya, Z(ya)], [xb, ya, Z(ya)], [xb, yb, Z(yb)], [xa, yb, Z(yb)]], n, as: [1, 0, 0], lengte: xb - xa, rip: q.rip, ripSneden: q.rip ? 1 : 0, opmerking: 'messing en groef, messing naar de hoge kant' });
        const ym = (ya + yb) / 2;
        for (const c2 of cs) {
          if (c2 < xa - 1 || c2 > xb + 1) continue;
          const x = Math.abs(c2 - xa) < 1 ? c2 + 12 : Math.abs(c2 - xb) < 1 ? c2 - 12 : c2;
          const dy = Math.min(35, (yb - ya) / 2 - 15);
          for (const y of [ym - dy, ym + dy]) { const ins = v.f(y) + 30; b.schroef({ pos: [x, y, Z(y) + 18 / n[2]], dir: n.map((u) => -u), door: 18, ontvang: hR + v.f(y), inslag: ins, type: 18 + ins <= 75 ? 'trallskruv' : kskr(18 + ins), label: 'dakbeschot–balk' }); }
        }
      }
    }
    // PIR en EPDM als bekleding
    const Zt = (y, h) => zTopF(v.f(y)) + h;
    const n = normaal(v.f, (v.y0 + v.y1) / 2);
    const vlak = (h) => [[v.x0, v.y0, Zt(v.y0, h)], [v.x1, v.y0, Zt(v.y0, h)], [v.x1, v.y1, Zt(v.y1, h)], [v.x0, v.y1, Zt(v.y1, h)]];
    if (tPir) b.bekleding({ naam: 'PIR 30 mm', poly: vlak(18), n, as: [1, 0, 0], t: tPir, kleur: '#e9e3c9', kg: ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6 * 1.1 });
    b.bekleding({ naam: 'EPDM-dakbedekking', poly: vlak(18 + tPir), n, as: [1, 0, 0], t: tEpdm, kleur: '#26272a', kg: ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6 * 1.3 });
    dakM2 += ((v.x1 - v.x0) * (v.y1 - v.y0)) / 1e6;
  }
  const zS = (f, y) => zTopF(f(y)) + 18 + tPir + tEpdm;   // bovenkant dak
  Object.assign(c, { tPir, tEpdm, dakM2, zS });
}

/** Omtrek van het dak (rechthoek of L), de randen met hun hoeken, en het afschot per plek. */
export function dakOmtrek(c) {
  const { L, D, ov, wing: W, yK, fMain, fWing } = c;
  const omtrek = !W ? [[-ov, -ov], [L + ov, -ov], [L + ov, D + ov], [-ov, D + ov]]
    : W.kant === 'rechts' ? [[-ov, -ov], [W.xa - ov, -ov], [W.xa - ov, -W.L2 - ov], [L + ov, -W.L2 - ov], [L + ov, D + ov], [-ov, D + ov]]
      : [[-ov, -W.L2 - ov], [W.xb + ov, -W.L2 - ov], [W.xb + ov, -ov], [L + ov, -ov], [L + ov, D + ov], [-ov, D + ov]];
  for (let k = omtrek.length - 1; k >= 0 && omtrek.length > 4; k--) {
    const a = omtrek[(k - 1 + omtrek.length) % omtrek.length], c2 = omtrek[k], d = omtrek[(k + 1) % omtrek.length];
    const cr = (c2[0] - a[0]) * (d[1] - c2[1]) - (c2[1] - a[1]) * (d[0] - c2[0]);
    if (Math.hypot(c2[0] - a[0], c2[1] - a[1]) < 1 || Math.abs(cr) < 1e-6) omtrek.splice(k, 1);
  }
  const nV = omtrek.length;
  const randen = [];
  for (let k = 0; k < nV; k++) {
    const A0 = omtrek[(k - 1 + nV) % nV], a = omtrek[k], c2 = omtrek[(k + 1) % nV], C2 = omtrek[(k + 2) % nV];
    const dir = norm([c2[0] - a[0], c2[1] - a[1], 0]), out = [dir[1], -dir[0], 0];
    const cr = (p1, p2, p3) => (p2[0] - p1[0]) * (p3[1] - p2[1]) - (p2[1] - p1[1]) * (p3[0] - p2[0]);
    const vexA = cr(A0, a, c2) > 0, vexB = cr(a, c2, C2) > 0;
    // y-randen die door de vleugel én het hoofddak lopen: splitsen bij de voorlijn (knik in het afschot)
    if (W && Math.abs(dir[0]) < 0.5 && Math.min(a[1], c2[1]) < yK - 1 && Math.max(a[1], c2[1]) > yK + 1) {
      const m = [a[0], yK];
      randen.push({ a, c: m, dir, out, vexA, vexB: null }, { a: m, c: c2, dir, out, vexA: null, vexB });
    } else randen.push({ a, c: c2, dir, out, vexA, vexB });
  }
  const fOp = (x, y) => (W && y < yK - 0.5 && x > W.xa - ov - 0.5 && x < W.xb + ov + 0.5 ? fWing : fMain);
  Object.assign(c, { omtrek, nV, randen, fOp });
}

/** Boeideel tegen de balkkoppen en randbalken, met een sierlijst erover (hoeken in verstek). */
export function boeideelEnSierlijst(c) {
  const { b, ov, wing: W, zR, zt, balkX, bw, fMain, zS, randen, fOp } = c;
  let omtrekL = 0;
  const boeiStock = (h) => (h <= 250 ? '25x250' : '25x300');
  const laagRand = (r, o0, o1, maak) => {
    const langsX = Math.abs(r.dir[0]) > 0.5;
    const ext = (vex) => (vex === null ? 0 : langsX ? (vex ? o1 : -o0) : (vex ? o0 : -o1));
    const eA = ext(r.vexA), eB = ext(r.vexB);
    const mid = [(r.a[0] + r.c[0]) / 2, (r.a[1] + r.c[1]) / 2], f = fOp(mid[0], mid[1]);
    const pt = (q, e, o) => [q[0] + r.dir[0] * e + r.out[0] * o, q[1] + r.dir[1] * e + r.out[1] * o];
    const pA = pt(r.a, -eA, o0), pB = pt(r.c, eB, o0);
    const zA = zS(f, pA[1]), zB = zS(f, pB[1]);
    maak({ pA, pB, zA, zB, langsX, f });
  };
  const zOnder = zR + 20;
  let boeiMax = 0;
  for (const r of randen) laagRand(r, 0, 0, ({ zA, zB }) => { boeiMax = Math.max(boeiMax, zA - zOnder, zB - zOnder); });
  const boei = boeiStock(boeiMax), boeiH = +boei.split('x')[1];
  const zBoeiOnder = Math.max(zOnder, Math.max(...randen.map(() => 0)) + zOnder, (zS(fMain, -ov) + (W ? 0 : 0)) - boeiH);
  const splitsLangs = (pA, pB, dir, centra, verschuif) => {
    const Ltot = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
    const s0 = 0, uit = []; let s = s0;
    // naad op het hart van een balk (rand langs x) of vrij te kiezen (rand langs y, op de randbalk); nooit een stompje < 600
    const sc = Math.abs(dir[0]) > 0.5
      ? centra.map((c2) => (c2 - pA[0]) * dir[0]).filter((x) => x > 0 && x < Ltot).sort((a2, c2) => a2 - c2)
      : Array.from({ length: Math.floor(Ltot / 50) }, (_, q) => q * 50).filter((x) => x > 0);
    const lim = MAXL - verschuif - 60;                 // 60: ruimte voor verstek en afkorten
    while (Ltot - s > lim) {
      const c2 = sc.filter((x) => x > s + 600 && x - s <= lim && Ltot - x >= 600).pop() ?? sc.filter((x) => x > s + 600 && x - s <= lim).pop();
      if (c2 === undefined) break; uit.push([s, c2]); s = c2;
    }
    uit.push([s, Ltot]);
    return uit.map(([a2, c2]) => [[pA[0] + dir[0] * a2, pA[1] + dir[1] * a2], [pA[0] + dir[0] * c2, pA[1] + dir[1] * c2]]);
  };
  const balkC = balkX.map((x) => x + bw / 2);
  if (zBoeiOnder > zR + 30) b.melding('let op', `Het boeideel (max. ${boei.replace('x', ' × ')}) dekt de balkkoppen niet helemaal: de onderste ${Math.round(zBoeiOnder - zR)} mm van de balk blijft zichtbaar. Minder afschot of een lagere balk helpt; of zet er een tweede plank onder.`);
  for (const r of randen) {
    // boeideel (25 dik) tegen de balkkoppen / de randbalk
    laagRand(r, 0, 25, ({ pA, pB, langsX, f }) => {
      for (const [qa, qb] of splitsLangs(pA, pB, r.dir, balkC, 0)) {
        const za = zS(f, qa[1]), zb = zS(f, qb[1]);
        const Ls = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]);
        const h = Math.max(za, zb) - zBoeiOnder;
        b.deel({ naam: 'Boeideel', doorsnede: boei, poly: [[qa[0], qa[1], zBoeiOnder], [qb[0], qb[1], zBoeiOnder], [qb[0], qb[1], zb], [qa[0], qa[1], za]], n: r.out, as: r.dir, lengte: Ls, rip: h < boeiH - 0.5 ? Math.ceil(h) : undefined, ripSneden: h < boeiH - 0.5 ? 1 : 0, opmerking: Math.abs(za - zb) > 1 ? `bovenkant onder het afschot: ${Math.round(za - zBoeiOnder)} → ${Math.round(zb - zBoeiOnder)} mm` : undefined });
        omtrekL += Ls;
        // schroeven: in de balkkoppen (rand langs x) of in de randbalk (rand langs y)
        // schroeven boven elkaar op het hart van de balk(kop), verdeeld over de hoogte die boeideel en balk delen
        const zLo = Math.max(zR, zBoeiOnder), zHo = zt, zMid = (zLo + zHo) / 2, zOff = Math.min(45, (zHo - zLo) / 4);
        const posOp = (s2, dz = 0) => [qa[0] + r.dir[0] * s2 + r.out[0] * 25, qa[1] + r.dir[1] * s2 + r.out[1] * 25, zMid + dz];
        if (langsX) {
          for (const c2 of balkC) {
            const s2 = (c2 - qa[0]) * r.dir[0];
            if (s2 > 20 && s2 < Ls - 20) for (const dz of [-zOff, zOff]) b.schroef({ pos: posOp(s2, dz), dir: r.out.map((u) => -u), door: 25, ontvang: 200, inslag: 50, type: 'konstruktionsskruv5', label: 'boeideel–balkkop' });
            else if (s2 > 5 && s2 <= 20) b.schroef({ pos: posOp(s2 + 6), dir: r.out.map((u) => -u), door: 25, ontvang: 200, inslag: 50, type: 'konstruktionsskruv5', label: 'boeideel–balkkop' });
            else if (s2 >= Ls - 20 && s2 < Ls - 5) b.schroef({ pos: posOp(s2 - 6), dir: r.out.map((u) => -u), door: 25, ontvang: 200, inslag: 50, type: 'konstruktionsskruv5', label: 'boeideel–balkkop' });
          }
        } else {
          const n = Math.max(2, Math.ceil(Ls / 600));
          for (let j = 0; j < n; j++) b.schroef({ pos: posOp(100 + (j * (Ls - 200)) / (n - 1), j % 2 ? zOff : -zOff), dir: r.out.map((u) => -u), door: 25, ontvang: bw, inslag: 40, type: 'konstruktionsskruv5', label: 'boeideel–randbalk (om en om hoog/laag)' });
        }
      }
    });
    sierlijst(c, r, splitsLangs, balkC);
  }
  Object.assign(c, { omtrekL, boei });
}

/** Sierlijst over de bovenkant van het boeideel langs één rand. */
function sierlijst(c, r, splitsLangs, balkC) {
  const { b, zS, fOp } = c;
  // binnenkant (tegen het boeideel, 25 uit de rand) en buitenkant (50) met een verstek van 45° op de hoeken
  const f = fOp((r.a[0] + r.c[0]) / 2, (r.a[1] + r.c[1]) / 2);
  const eI = (vex) => (vex === null ? 0 : vex ? 25 : -25);        // binnenkant: uitwendige hoek +25, inwendige −25
  const eV = (vex) => (vex === null ? 0 : vex ? 25 : -25);        // buitenkant steekt daar nog 25 verder (of minder)
  const pt = (q, e) => [q[0] + r.dir[0] * e + r.out[0] * 25, q[1] + r.dir[1] * e + r.out[1] * 25];
  const pA = pt(r.a, -eI(r.vexA)), pB = pt(r.c, eI(r.vexB));
  const stukken = splitsLangs(pA, pB, r.dir, balkC, 900);
  for (const [qa, qb] of stukken) {
    const za = zS(f, qa[1]), zb = zS(f, qb[1]);
    const Ls = Math.hypot(qb[0] - qa[0], qb[1] - qa[1]);
    const o = [r.out[0] * 25, r.out[1] * 25];
    const begin = Math.hypot(qa[0] - pA[0], qa[1] - pA[1]) < 1, eind = Math.hypot(qb[0] - pB[0], qb[1] - pB[1]) < 1;
    const vA = begin ? eV(r.vexA) : 0, vB = eind ? eV(r.vexB) : 0;
    const sch = (e, sgn) => [r.dir[0] * e * sgn, r.dir[1] * e * sgn, 0];
    b.deel({ naam: 'Sierlijst', doorsnede: SIER, poly: [[qa[0], qa[1], za - 82], [qb[0], qb[1], zb - 82], [qb[0], qb[1], zb], [qa[0], qa[1], za]], n: r.out, as: norm([qb[0] - qa[0], qb[1] - qa[1], zb - za]), lengte: Ls + Math.max(0, vA) + Math.max(0, vB), hoekA: vA ? 45 : 0, hoekB: vB ? 45 : 0, verschuif: [sch(vA, -1), sch(vB, 1), sch(vB, 1), sch(vA, -1)], opmerking: vA || vB ? 'hoeken in verstek (45°)' : 'stuik op het hart van een balk' });
    const n = Math.max(2, Math.ceil(Ls / 600));
    for (let j = 0; j < n; j++) {
      const s2 = 60 + (j * (Ls - 120)) / (n - 1), z = za + ((zb - za) * s2) / Ls - 41 + (j % 2 ? 18 : -18);
      b.schroef({ pos: [qa[0] + r.dir[0] * s2 + o[0], qa[1] + r.dir[1] * s2 + o[1], z], dir: r.out.map((u) => -u), door: 25, ontvang: 25, inslag: 18, type: 'trallskruv', label: 'sierlijst–boeideel (om en om hoog/laag)' });
    }
  }
}

/**
 * Daktrim (aluminium): hoekstuk op elke hoek (benen 400), rechte stukken van 2,5 m, het restant als tussenstuk op
 * maat; koppelplaatje op elke naad. Tussenstukken worden uit hele lengtes gezaagd. Daarna de dakartikelen.
 */
export function daktrim(c) {
  const { b, wing: W, yK, zS, omtrek, nV, fOp, dakM2, omtrekL, tPir } = c;
  const TRIM = 2500, BEEN = 400, VOEG = 2;
  const tussen = [];
  let nVol = 0, nKoppel = 0, nHoekUit = 0, nHoekIn = 0;
  const vexOp = omtrek.map((v, k) => {
    const a0 = omtrek[(k - 1 + nV) % nV], c0 = omtrek[(k + 1) % nV];
    return (v[0] - a0[0]) * (c0[1] - v[1]) - (v[1] - a0[1]) * (c0[0] - v[0]) > 0;
  });
  // één stuk daktrim tussen s0 en s1 langs de rand; aan een hoek (mA/mB = 'uit' | 'in') in verstek op de hoeklijn
  const TI = -60, TU = 55;                               // binnen- en buitenrand van de daktrim t.o.v. de dakrand
  const trimStuk = (a, dir, out, f, s0, s1, hoek, mA = null, mB = null) => {
    const knik = Math.abs(dir[1]) > 0.5 ? (yK - a[1]) / dir[1] : null;
    const grenzen = [s0, ...(knik !== null && knik > s0 + 1 && knik < s1 - 1 ? [knik] : []), s1];
    const Z = (s2) => zS(f, a[1] + dir[1] * s2);
    const Q = (s2, o, z) => [a[0] + dir[0] * s2 + out[0] * o, a[1] + dir[1] * s2 + out[1] * o, z];
    for (let q = 0; q + 1 < grenzen.length; q++) {
      const sa = grenzen[q], sb = grenzen[q + 1], za = Z(sa), zb = Z(sb);
      // verstek: uitwendige hoek → buitenrand langer, binnenrand korter; inwendige hoek andersom
      const iA = q === 0 && mA ? (mA === 'uit' ? -TI : TI) : 0, uA = q === 0 && mA ? (mA === 'uit' ? -TU : TU) : 0;
      const last = q + 2 === grenzen.length;
      const iB = last && mB ? (mB === 'uit' ? TI : -TI) : 0, uB = last && mB ? (mB === 'uit' ? TU : -TU) : 0;
      b.bekleding({ naam: hoek ? 'Daktrim hoekstuk' : 'Daktrim', poly: [Q(sa + iA, TI, za), Q(sb + iB, TI, zb), Q(sb + uB, TU, zb), Q(sa + uA, TU, za)], n: [0, 0, 1], as: dir, t: 20, kleur: hoek ? '#a7abb0' : '#b9bdc1', kg: 0.4 });
    }
  };
  for (let k = 0; k < nV; k++) {
    const a = omtrek[k], c2 = omtrek[(k + 1) % nV];
    const len = Math.hypot(c2[0] - a[0], c2[1] - a[1]), dir = [(c2[0] - a[0]) / len, (c2[1] - a[1]) / len], out = [dir[1], -dir[0]];
    if (vexOp[k]) nHoekUit++; else nHoekIn++;
    const f = fOp((a[0] + c2[0]) / 2 - out[0] * 5, (a[1] + c2[1]) / 2 - out[1] * 5);
    const bA = Math.min(BEEN, len / 2), bC = Math.min(BEEN, len / 2);
    // hoekbenen: langs x tot de buitenhoek doortrekken (over de rand van het boeideel)
    trimStuk(a, dir, out, f, 0, bA - VOEG / 2, true, vexOp[k] ? 'uit' : 'in', null);
    trimStuk(a, dir, out, f, len - bC + VOEG / 2, len, true, null, vexOp[(k + 1) % nV] ? 'uit' : 'in');
    const mid = len - bA - bC;
    let lengtes = [];
    if (mid > 1) {
      const n = Math.floor(mid / TRIM), rest = mid - n * TRIM;
      lengtes = Array(n).fill(TRIM);
      if (rest > 1) {
        if (rest < 400 && n >= 1) { lengtes.pop(); const h = (TRIM + rest) / 2; lengtes.unshift(h, h); }
        else lengtes.unshift(rest);
      }
    }
    let s2 = bA;
    for (const l of lengtes) {
      trimStuk(a, dir, out, f, s2 + VOEG / 2, s2 + l - VOEG / 2, false);
      s2 += l;
      if (Math.abs(l - TRIM) < 0.5) nVol++; else tussen.push(l);
    }
    nKoppel += lengtes.length + 1;
  }
  const staven = [];
  for (const t of [...tussen].sort((x, y) => y - x)) { const st = staven.find((r2) => r2 >= t + 5); if (st !== undefined) staven[staven.indexOf(st)] -= t + 5; else staven.push(TRIM - t - 5); }
  b.artikel('daktrim', nVol + staven.length, `${nVol} hele lengtes${tussen.length ? ` + ${tussen.length} tussenstuk${tussen.length > 1 ? 'ken' : ''} op maat (${tussen.map((t) => Math.round(t)).join(', ')} mm) uit ${staven.length} lengte${staven.length > 1 ? 's' : ''}` : ''}`);
  b.artikel('daktrimhoek', nHoekUit + nHoekIn, `kant-en-klaar L-stuk, niet zagen: ${nHoekUit} uitwendig${nHoekIn ? `, ${nHoekIn} inwendig` : ''} (benen ± ${BEEN} mm)`);
  b.artikel('daktrimkoppel', nKoppel, 'één per naad tussen hoekstukken, hele lengtes en tussenstukken');
  const laag = W ? 2 : 1;
  b.artikel('stadsuitloop', laag, `${laag === 1 ? 'aan de lage (achter)kant' : 'aan de lage kant van hoofddak én vleugel'}, naar een regenpijp`);
  b.artikel('epdm', Math.ceil(dakM2 + (omtrekL / 1000) * 0.3), `${dakM2.toFixed(1).replace('.', ',')} m² dak + 15 cm rondom over de daktrim`);
  b.artikel('epdmlijm', Math.ceil(dakM2 / 5), 'vlak verlijmen, randen met contactlijm');
  if (tPir) { b.artikel('pir30', Math.ceil(dakM2 * 1.05), `${dakM2.toFixed(1).replace('.', ',')} m² + 5 % snijverlies`); b.artikel('pirtape', 1, 'naden van de PIR-platen afplakken'); }
  c.laag = laag;
}

/** Vogelschroten op de ringbalken, tussen de balken (bovenkant mee onder het afschot). */
export function vogelschroten(c) {
  const { b, L, D, ov, i, wing: W, zR, balkX, bw, fMain, fWing, zTopF } = c;
  const vogel = (yBuiten, sgn, x0, x1, f, naamV) => {
    // ringbalk langs x; buitenkant op y = yBuiten, plank 25 dik naar binnen (sgn = +1: naar +y)
    const cs = balkX.filter((x) => x + bw > x0 - 1 && x < x1 + 1).sort((a2, c2) => a2 - c2);
    for (let k = 0; k + 1 < cs.length; k++) {
      const a = cs[k] + bw, c2 = cs[k + 1];
      const xm = (a + c2) / 2;
      if (c2 - a < 30) continue;
      if (W && naamV === 'Vogelschroot voor' && xm > W.xa - ov && xm < W.xb + ov) continue;
      const yi = yBuiten + sgn * 25, ym = (yBuiten + yi) / 2;
      const h = zTopF(f(ym)) - zR, st = h <= 250 ? '25x250' : '25x300';
      const ya = Math.min(yBuiten, yi);
      b.deel({ naam: 'Vogelschroot', doorsnede: st, poly: [[a, ya, zR], [c2, ya, zR], [c2, ya, zR + h], [a, ya, zR + h]], n: [0, 1, 0], as: [1, 0, 0], lengte: c2 - a, rip: Math.ceil(h), ripSneden: 1, opmerking: i > 0 ? 'bovenkant mee onder het afschot zagen' : undefined });
      for (const dx of [-(c2 - a) / 4, (c2 - a) / 4]) b.schroef({ pos: [xm + dx, yBuiten, zR + 22], dir: norm([0, sgn, -1]), door: 36, ontvang: 70, inslag: 40, type: 'konstruktionsskruv5', label: 'vogelschroot–ringbalk (schuin)' });
    }
  };
  vogel(0, 1, -ov, L + ov, fMain, 'Vogelschroot voor');
  vogel(D, -1, -ov, L + ov, fMain, 'Vogelschroot achter');
  if (W) vogel(-W.L2, 1, W.xa - ov, W.xb + ov, fWing, 'Vogelschroot vleugel');
}
