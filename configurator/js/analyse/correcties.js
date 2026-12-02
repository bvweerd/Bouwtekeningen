// Correcties op het model na de opbouw (muteren het model; draaien vóór de controle):
//  - verdubbelSchroeven: regel 6 (min. 2 schroeven per kruising bij planken ≥ 70 mm) als vangnet;
//  - verbergSchroeven: geen schroefkoppen in zichtvlakken (omdraaien, klos of pocket hole).

import { dot, sub, add, mul, cross, norm, len, binnen, doordringing } from '../kern/geo.js';
import { houtDelen } from '../model.js';

/**
 * Regel 6 automatisch toepassen: elke kruising waar een plank ≥ 70 mm breed met maar
 * één schroef vastzit, krijgt een tweede schroef ernaast – dwars over de plank
 * (± 22 % van de breedte), of anders in de lengte (± 35 mm) – als beide schroeven
 * met kop en punt goed in hout vallen. Pocket-schroeven en bouten blijven ongemoeid.
 */
export function verdubbelSchroeven(model) {
  const delen = houtDelen(model);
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
      toegevoegd++;
      break;
    }
  }
  return toegevoegd;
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
  const actueel = () => houtDelen(model);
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
      if (actueel().some((x) => x !== k && doordringing(x, k) > 0.6)) { model.verwijder(k); continue; }
      // klos–regel: twee schroeven waarvan de punt in de regel eindigt (de regel kan korter zijn dan de klos)
      const kPos = (d2) => add(add(add(S, mul(es, kw)), mul(U, d2)), mul(dir, kt / 2));
      const raak = (d2) => binnen(ontv, add(kPos(d2), mul(es, -(kw + Math.min(30, w1) - 1))));
      const kand = [-20, 20, -10, 10, 0, -30, 30].filter((d2) => Math.abs(d2) <= Lk / 2 - 12 && raak(d2));
      const d2s = kand.length >= 2 ? [kand[0], kand.find((x) => Math.abs(x - kand[0]) >= 16) ?? null] : [];
      if (d2s.length < 2 || d2s[1] == null) { model.verwijder(k); continue; }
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
    if (n.bron?.samenstelling) g.samenstelling = n.bron.samenstelling;   // ook op de deeltekening
  }
  if (klossen) model.melding('info', `Onzichtbare bevestiging: ${klossen} klos(sen) (${klosMaat.replace('x', '×')}) onder zichtvlakken waar schroeven door de regel heen niet konden.`, 'correctie.klossen');
  return { omgedraaid, klossen, pockets };
}
