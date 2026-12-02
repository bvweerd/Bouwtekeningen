// Montagehandleiding in de stijl van een IKEA-handleiding (A4 staand, SVG).
//  - voorblad: totaalbeeld, gereedschap, aantal personen
//  - onderdelen: elke positie uit de stuklijst met een klein beeld, aantal en maat; bevestigingsmiddelen
//  - stappen: afgeleid uit de bouwvolgorde van het model (samenstellingen via b.begin/b.eind, losse
//    delen per soort); per stap een isometrie (eerdere delen grijs, nieuwe in houtkleur met
//    positienummer) en de bevestigingsmiddelen van die stap met aantallen.
import { dot, sub, add, mul } from './model.js';
import { VIEWS, tekenVolgorde } from './tekening2d.js';

const W = 210, H = 297, MAX_STAPPEN = 14;
const FONT = "font-family='Helvetica, Arial, sans-serif'";
const f = (x) => (Math.round(x * 100) / 100).toString();
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (x, y, s, { size = 3, anchor = 'start', weight = 'normal', fill = '#111' } = {}) => `<text x='${f(x)}' y='${f(y)}' font-size='${size}' text-anchor='${anchor}' font-weight='${weight}' fill='${fill}' ${FONT}>${esc(s)}</text>`;
const V = VIEWS.iso;
const proj = (p) => [dot(p, V.r), dot(p, V.u)];
const binnen = (d, p, tol = -0.3) => d.vlakken.every((v) => dot(sub(p, v.c), v.n) <= tol);

// ---------- stappen ----------
const basis = (naam) => naam.replace(/\s*\(.*\)\s*$/, '').trim();   // "Deur (450 × 700)" → "Deur"

export function maakStappen(res) {
  const m = res.model, delen = m.delen.filter((d) => d.soort !== 'bekleding');
  const idx = new Map(m.delen.map((d, i) => [d, i]));
  const groepen = (m.bouwGroepen ?? []).filter((g) => g.diepte === 0 && g.eind > g.start);
  const groepVan = (i) => groepen.find((g) => i >= g.start && i < g.eind);
  const stappen = [];
  for (const d of delen) {
    const i = idx.get(d), g = groepVan(i), laatst = stappen[stappen.length - 1];
    if (g) {
      if (laatst?.groep === g) laatst.delen.push(d);
      else if (laatst?.soort === 'groep' && basis(laatst.naam) === basis(g.naam) && m.delen.slice(laatst.groep.eind, g.start).every((x) => x.soort === 'bekleding')) { laatst.groep = g; laatst.aantal++; laatst.delen.push(d); if (laatst.naam !== g.naam) laatst.naam = basis(g.naam); }
      else stappen.push({ soort: 'groep', naam: g.naam, groep: g, aantal: 1, delen: [d] });
    } else if (laatst?.soort === 'los' && laatst.namen.has(d.naam) && laatst.namen.size === 1) laatst.delen.push(d);
    else stappen.push({ soort: 'los', naam: d.naam, namen: new Set([d.naam]), delen: [d] });
  }
  // herhalende reeksen losse stappen (A, B, C, A, B, C) samenvoegen tot één stap per soort
  for (let i = 0; i < stappen.length; i++) {
    if (stappen[i].soort !== 'los') continue;
    let j = i; while (j + 1 < stappen.length && stappen[j + 1].soort === 'los') j++;
    const blok = stappen.slice(i, j + 1), telling = new Map();
    for (const x of blok) for (const n of new Set(x.delen.map((d) => d.naam))) telling.set(n, (telling.get(n) ?? 0) + 1);
    if ([...telling.values()].some((v) => v > 1)) {
      // per onderdeelsoort één stap (volgorde van eerste verschijnen)
      const per = new Map();
      for (const x of blok) for (const d of x.delen) { const t = per.get(d.naam); if (t) t.delen.push(d); else per.set(d.naam, { soort: 'los', naam: d.naam, namen: new Set([d.naam]), delen: [d] }); }
      stappen.splice(i, blok.length, ...per.values());
    }
  }
  // herhaling "losse delen – samenstelling – losse delen – zelfde samenstelling" (bv. draaglatten + legplank per
  // vak): de losse delen samen vóór de samenstelling, en de samenstellingen samen (n×)
  for (let k = 0; k < stappen.length; k++) {
    const g = stappen[k];
    if (g.soort !== 'groep') continue;
    let k2 = k + 1;
    while (k2 < stappen.length && stappen[k2].soort === 'los') k2++;
    if (k2 >= stappen.length || k2 === k + 1 || stappen[k2].soort !== 'groep' || basis(stappen[k2].naam) !== basis(g.naam)) continue;
    const tussen = stappen.splice(k + 1, k2 - k - 1), g2 = stappen.splice(k + 1, 1)[0];
    g.aantal += g2.aantal; g.delen.push(...g2.delen); g.naam = basis(g.naam);
    const voor = stappen[k - 1];
    if (voor?.soort === 'los') { for (const t of tussen) { voor.delen.push(...t.delen); for (const n of t.namen) voor.namen.add(n); } voor.naam = [...voor.namen].join(' + '); }
    else stappen.splice(k, 0, ...tussen);
    k = -1;                                              // opnieuw beginnen (er kan meer samen)
  }
  // een blad/zitting dat eerst gemaakt is maar bovenop komt, gaat als laatste stap
  if (stappen.length > 1 && stappen[0].soort === 'los') {
    const zMin = Math.min(...stappen[0].delen.flatMap((d) => [...d.onder, ...d.boven].map((p) => p[2])));
    const rest = stappen.slice(1).flatMap((x) => x.delen);
    if (rest.length && rest.every((d) => d.midden[2] < zMin)) stappen.push(stappen.shift());
  } else if (stappen.length > 1 && stappen[0].soort === 'groep') {
    // samenstelling die eerst gemaakt wordt (bv. verlijmd blad: lijm laten drogen) maar bovenop komt:
    // apart houden en aan het eind plaatsen
    const zMin = Math.min(...stappen[0].delen.flatMap((d) => [...d.onder, ...d.boven].map((p) => p[2])));
    const rest = stappen.slice(1).flatMap((x) => x.delen);
    if (rest.length && rest.every((d) => d.midden[2] < zMin)) { stappen[0].apart = true; stappen.push({ soort: 'plaats', naam: `${stappen[0].naam} plaatsen`, delen: stappen[0].delen, namen: new Set() }); }
  }
  // te veel stappen: het kleinste paar aangrenzende losse stappen samenvoegen
  while (stappen.length > MAX_STAPPEN) {
    let best = -1, bestN = Infinity;
    for (let k = 0; k < stappen.length - 1; k++) {
      const a = stappen[k], c = stappen[k + 1];
      if (a.soort !== 'los' || c.soort !== 'los') continue;
      if (a.delen.length + c.delen.length < bestN) { bestN = a.delen.length + c.delen.length; best = k; }
    }
    if (best < 0) break;
    const a = stappen[best], c = stappen.splice(best + 1, 1)[0];
    a.delen.push(...c.delen); for (const n of c.namen) a.namen.add(n); a.naam = [...a.namen].join(' + ');
  }
  const stapVan = new Map();
  stappen.forEach((s, k) => { if (s.soort !== 'plaats') s.delen.forEach((d) => stapVan.set(d, k)); });
  // bevestiging toewijzen aan de stap van het laatst geplaatste onderdeel waar hij doorheen gaat
  for (const s of stappen) { s.bev = new Map(); s.lijm = false; s.items = []; }
  const sleutel = (b) => b.soort === 'bout' ? { k: `bout M${b.d}×${b.L}`, soort: 'bout', d: b.d, L: b.L }
    : b.soort === 'schroef' ? { k: `schroef ${String(b.d).replace('.', ',')}×${b.L}`, soort: 'schroef', d: b.d, L: b.L }
      : /deuvel/i.test(b.label ?? '') ? { k: `deuvel Ø${b.d}`, soort: 'deuvel', d: b.d, L: Math.min(120, b.L ?? 40) } : null;
  const items = [...m.bevestiging, ...(m.gaten ?? []).map((g) => ({ ...g, soort: 'gat' }))];
  for (const b of items) {
    const sl = sleutel(b);
    if (!sl || !b.pos || !b.dir) continue;
    const L = b.L ?? b.klem ?? 0;
    let k = -1, apart = false;
    for (let t = 1; t < L; t += 4) { const p = add(b.pos, mul(b.dir, t)); for (const d of delen) if (stapVan.has(d) && binnen(d, p)) { const sk = stapVan.get(d); k = Math.max(k, sk); if (stappen[sk].apart) apart = true; } }
    if (k < 0) continue;
    // verbindt hij de apart gemaakte samenstelling met de rest, dan hoort hij bij het plaatsen
    if (apart && k !== stappen.findIndex((x) => x.apart)) k = stappen.findIndex((x) => x.soort === 'plaats');
    const s = stappen[k], e = s.bev.get(sl.k) ?? { ...sl, n: 0 };
    e.n++; s.bev.set(sl.k, e); s.items.push({ ...sl, pos: b.pos, dir: b.dir, Lw: L });
    if (/lijm/i.test(b.label ?? '')) s.lijm = true;
  }
  for (const n of m.lijmnaden ?? []) { const k = Math.max(stapVan.get(n.a) ?? -1, stapVan.get(n.b) ?? -1); if (k >= 0) stappen[k].lijm = true; }
  return stappen;
}

// ---------- tekenen ----------
function iso(delen, nieuw, { x, y, w, h }, { ballonnen = true, kleur = '#e6c48c', na = null, schaal = null, centrum = null } = {}) {
  const pts = delen.flatMap((d) => [...d.onder, ...d.boven]).map(proj);
  const a0 = Math.min(...pts.map((p) => p[0])), a1 = Math.max(...pts.map((p) => p[0])), b0 = Math.min(...pts.map((p) => p[1])), b1 = Math.max(...pts.map((p) => p[1]));
  const s = schaal ?? Math.min((w - 16) / Math.max(1, a1 - a0), (h - 14) / Math.max(1, b1 - b0));
  const [ca, cb] = centrum ? proj(centrum) : [(a0 + a1) / 2, (b0 + b1) / 2];
  const ox = x + w / 2 - ca * s, oy = y + h / 2 + cb * s;
  const map = (p) => { const [a, b] = proj(p); return [ox + a * s, oy - b * s]; };
  const isNieuw = new Set(nieuw);
  let out = '';
  for (const d of tekenVolgorde(delen, V)) for (const v of d.vlakken) {
    if (dot(v.n, V.d) > -1e-6) continue;
    const licht = 1 - 0.22 * (1 - Math.abs(dot(v.n, V.d)));
    const pp = v.pts.map(map).map(([px, py]) => `${f(px)},${f(py)}`).join(' ');
    if (isNieuw.has(d)) {
      const [r, g, b] = [parseInt(kleur.slice(1, 3), 16), parseInt(kleur.slice(3, 5), 16), parseInt(kleur.slice(5, 7), 16)].map((c) => Math.round(c * licht));
      out += `<polygon points='${pp}' fill='rgb(${r},${g},${b})' stroke='#222' stroke-width='0.25' stroke-linejoin='round'/>`;
    } else {
      const c = Math.round(244 * licht + 8);
      out += `<polygon points='${pp}' fill='rgb(${c},${c},${c})' stroke='#b5b5b5' stroke-width='0.18' stroke-linejoin='round'/>`;
    }
  }
  if (ballonnen) {
    const geplaatst = [], cx = x + w / 2, cy = y + h / 2;
    const perPos = new Map();
    for (const d of nieuw) if (d.pos && !perPos.has(d.pos)) perPos.set(d.pos, d);
    for (const [pos, d] of perPos) {
      const [px, py] = map(d.midden);
      let dx = px - cx, dy = py - cy; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
      let bx = px + dx * 9, by = py + dy * 7;
      for (let k = 0; k < 14 && geplaatst.some(([gx, gy]) => Math.hypot(gx - bx, gy - by) < 6.5); k++) { bx += Math.cos(k) * 3.5; by += Math.sin(k) * 3.5; }
      bx = Math.min(Math.max(bx, x + 4), x + w - 4); by = Math.min(Math.max(by, y + 4), y + h - 4);
      geplaatst.push([bx, by]);
      out += `<line x1='${f(px)}' y1='${f(py)}' x2='${f(bx)}' y2='${f(by)}' stroke='#111' stroke-width='0.15'/><circle cx='${f(px)}' cy='${f(py)}' r='0.45' fill='#111'/>`;
      out += `<circle cx='${f(bx)}' cy='${f(by)}' r='2.6' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(bx, by + 1, pos, { size: 2.6, anchor: 'middle', weight: 'bold' });
    }
  }
  if (na) out += na(map, s);
  return out;
}

const midden = (ds) => { const p = ds.flatMap((d) => [...d.onder, ...d.boven]); return [0, 1, 2].map((i) => (Math.min(...p.map((q) => q[i])) + Math.max(...p.map((q) => q[i]))) / 2); };

/** Pijlen: de nieuwe delen komen van buitenaf (langs de hoofdas van "weg van wat er al staat") op hun plek. */
function pijlen(map, oud, nieuw) {
  if (!oud.length || !nieuw.length) return '';
  const mo = midden(oud), uit = [], perNaam = new Map();
  for (const d of nieuw) if (!perNaam.has(d.pos ?? d.naam)) perNaam.set(d.pos ?? d.naam, d);
  for (const d of [...perNaam.values()].slice(0, 4)) {
    // langs de dikte van het deel (plank van boven, rugplank van achteren), weg van wat er al staat
    const r = sub(d.midden, mo);
    let as = d.n ? [...d.n] : null;
    if (!as) { const i = [0, 1, 2].reduce((a, c) => (Math.abs(r[c]) > Math.abs(r[a]) ? c : a), 2); as = [0, 0, 0]; as[i] = 1; }
    if (dot(as, r) < 0 || (Math.abs(as[2]) > 0.7 && as[2] < 0)) as = mul(as, -1);
    const [px, py] = map(d.midden), [qx, qy] = map(add(d.midden, mul(as, 400)));
    let dx = qx - px, dy = qy - py; const n = Math.hypot(dx, dy); if (n < 1) continue; dx /= n; dy /= n;
    const a = [px + dx * 7, py + dy * 7], b = [px + dx * 17, py + dy * 17];
    uit.push(`<line x1='${f(b[0])}' y1='${f(b[1])}' x2='${f(a[0] + dx * 2)}' y2='${f(a[1] + dy * 2)}' stroke='#111' stroke-width='0.6'/>`
      + `<polygon points='${f(a[0])},${f(a[1])} ${f(a[0] + dx * 3.2 - dy * 1.5)},${f(a[1] + dy * 3.2 + dx * 1.5)} ${f(a[0] + dx * 3.2 + dy * 1.5)},${f(a[1] + dy * 3.2 - dx * 1.5)}' fill='#111'/>`);
  }
  return uit.join('');
}

/** Detailcirkel: één verbinding van deze stap uitvergroot (delen rond de schroef/bout, middel als lijn). */
let clipNr = 0;
function detailCirkel(delen, e, map, { cx, cy, R = 15 }) {
  const [px, py] = map(e.pos);
  const dicht = delen.filter((d) => [...d.onder, ...d.boven].some((q) => Math.hypot(...sub(q, e.pos)) < 400) || Math.hypot(...sub(d.midden, e.pos)) < 300);
  if (!dicht.length) return '';
  const id = `dc${++clipNr}`, s = (2 * R) / 140;          // 140 mm in de cirkel
  let o = `<line x1='${f(px)}' y1='${f(py)}' x2='${f(cx)}' y2='${f(cy)}' stroke='#111' stroke-width='0.2' stroke-dasharray='0.8 0.6'/><circle cx='${f(px)}' cy='${f(py)}' r='2.2' fill='none' stroke='#111' stroke-width='0.35'/>`;
  o += `<defs><clipPath id='${id}'><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}'/></clipPath></defs><circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='#fff'/>`;
  o += `<g clip-path='url(#${id})'>` + iso(dicht, dicht, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, { ballonnen: false, schaal: s, centrum: e.pos, kleur: '#ead2a6',
    na: (m) => { const a = m(e.pos), b = m(add(e.pos, mul(e.dir, Math.min(e.Lw || e.L || 40, 120)))); return `<line x1='${f(a[0])}' y1='${f(a[1])}' x2='${f(b[0])}' y2='${f(b[1])}' stroke='#c0392b' stroke-width='0.9' stroke-linecap='round'/><circle cx='${f(a[0])}' cy='${f(a[1])}' r='0.9' fill='#c0392b'/>`; } }) + '</g>';
  o += `<circle cx='${f(cx)}' cy='${f(cy)}' r='${f(R)}' fill='none' stroke='#111' stroke-width='0.5'/>`;
  return o;
}

/** "Omdraaien"-icoon: blokje met een gebogen pijl eromheen. */
function omdraaien(x, y) {
  return `<rect x='${f(x - 4)}' y='${f(y - 2.5)}' width='8' height='5' fill='#eee' stroke='#111' stroke-width='0.3'/>`
    + `<path d='M${f(x - 6)} ${f(y + 3)} A 7 6 0 1 1 ${f(x + 6.5)} ${f(y + 2)}' fill='none' stroke='#111' stroke-width='0.6'/>`
    + `<polygon points='${f(x + 6.5)},${f(y + 4.6)} ${f(x + 4.4)},${f(y + 1.2)} ${f(x + 8.4)},${f(y + 1.4)}' fill='#111'/>`;
}

/** Icoon van een bevestigingsmiddel op halve ware grootte, linksboven op (x, y). */
function icoon(e, x, y) {
  const L = Math.min(70, e.L / 2), r = Math.max(0.6, e.d / 4);
  if (e.soort === 'schroef') {
    return `<rect x='${f(x)}' y='${f(y - r * 1.4)}' width='1.2' height='${f(r * 2.8)}' fill='#555'/>`
      + `<polygon points='${f(x + 1.2)},${f(y - r)} ${f(x + L - 2)},${f(y - r)} ${f(x + L)},${f(y)} ${f(x + L - 2)},${f(y + r)} ${f(x + 1.2)},${f(y + r)}' fill='#888' stroke='#333' stroke-width='0.15'/>`
      + Array.from({ length: Math.floor((L - 6) / 1.6) }, (_, i) => `<line x1='${f(x + 4 + i * 1.6)}' y1='${f(y - r)}' x2='${f(x + 4.8 + i * 1.6)}' y2='${f(y + r)}' stroke='#333' stroke-width='0.12'/>`).join('');
  }
  if (e.soort === 'bout') {
    return `<path d='M${f(x)} ${f(y - r * 1.8)} A ${f(r * 1.8)} ${f(r * 1.8)} 0 0 0 ${f(x)} ${f(y + r * 1.8)} Z' fill='#777'/>`
      + `<rect x='${f(x)}' y='${f(y - r)}' width='${f(L)}' height='${f(2 * r)}' fill='#999' stroke='#333' stroke-width='0.15'/>`
      + `<rect x='${f(x + L - 3)}' y='${f(y - r * 1.6)}' width='2' height='${f(r * 3.2)}' fill='#666'/>`;
  }
  return `<rect x='${f(x)}' y='${f(y - r)}' width='${f(Math.min(25, L))}' height='${f(2 * r)}' rx='${f(r)}' fill='#d9b77e' stroke='#333' stroke-width='0.15'/>`;
}

const lijmIcoon = (x, y) => `<rect x='${f(x)}' y='${f(y - 5)}' width='5' height='8' rx='1' fill='#f3f3f3' stroke='#333' stroke-width='0.25'/><polygon points='${f(x + 1.5)},${f(y - 5)} ${f(x + 2.5)},${f(y - 8)} ${f(x + 3.5)},${f(y - 5)}' fill='#333'/>` + txt(x + 2.5, y + 1.5, 'D3', { size: 1.8, anchor: 'middle' });

function kop(nr, totaal) {
  return `<rect x='0' y='0' width='${W}' height='${H}' fill='#fff'/>` + txt(W - 10, H - 8, `${nr}/${totaal}`, { size: 3, anchor: 'end', fill: '#666' });
}

// ---------- bladen ----------
export function maakHandleiding(res) {
  const m = res.model, delen = m.delen.filter((d) => d.soort !== 'bekleding');
  if (!delen.length) return [];
  const stappen = maakStappen(res);
  const bladen = [];
  const totaalBev = new Map();
  for (const s of stappen) for (const [k, e] of s.bev) { const t = totaalBev.get(k) ?? { ...e, n: 0 }; t.n += e.n; totaalBev.set(k, t); }

  // voorblad
  {
    let o = txt(14, 26, res.ontwerp.naam, { size: 9, weight: 'bold' }) + txt(14, 34, res.ontwerp.sv ?? '', { size: 4.5, fill: '#666' });
    o += iso(delen, delen, { x: 10, y: 45, w: 190, h: 150 }, { ballonnen: false });
    // gereedschap
    const gs = [['zaag', (x, y) => `<polygon points='${x},${y + 10} ${x + 22},${y + 3} ${x + 22},${y + 8} ${x},${y + 14}' fill='#ddd' stroke='#333' stroke-width='0.3'/><rect x='${x + 20}' y='${y}' width='7' height='11' rx='2' fill='#c0392b'/>`],
      ['boor/schroefmachine', (x, y) => `<rect x='${x}' y='${y}' width='18' height='8' rx='2' fill='#2c6fbb'/><rect x='${x + 5}' y='${y + 8}' width='6' height='9' rx='1' fill='#2c6fbb'/><rect x='${x + 18}' y='${y + 3}' width='8' height='2' fill='#888'/>`],
      ['winkelhaak', (x, y) => `<path d='M${x} ${y} h4 v14 h16 v4 h-20 z' fill='#bbb' stroke='#333' stroke-width='0.3'/>`],
      ['meetlint', (x, y) => `<rect x='${x}' y='${y}' width='14' height='14' rx='3' fill='#f1c40f' stroke='#333' stroke-width='0.3'/><rect x='${x + 14}' y='${y + 10}' width='10' height='3' fill='#f7dc6f' stroke='#333' stroke-width='0.2'/>`],
      ['klemmen', (x, y) => `<path d='M${x} ${y} h16 v4 h-12 v10 h12 v4 h-16 z' fill='#555'/><rect x='${x + 10}' y='${y + 4}' width='2' height='10' fill='#999'/>`],
      ['schuurpapier', (x, y) => `<rect x='${x}' y='${y + 3}' width='20' height='12' fill='#e8d3a5' stroke='#333' stroke-width='0.3'/>`],
    ];
    gs.forEach(([naam, teken], i) => {
      const x = 16 + (i % 3) * 62, y = 210 + Math.floor(i / 3) * 30;
      o += teken(x, y) + txt(x, y + 24, naam, { size: 2.6, fill: '#444' });
    });
    if (stappen.some((s) => s.lijm)) o += lijmIcoon(16 + 3 * 62 - 50, 270);
    // 2 personen
    const persoon = (x, y) => `<circle cx='${x}' cy='${y}' r='3' fill='#333'/><path d='M${x - 5} ${y + 16} q0 -11 5 -11 q5 0 5 11 z' fill='#333'/>`;
    const zwaar = (res.gewicht ?? 0) > 25 || delen.some((d) => d.lengte > 1800);
    o += persoon(170, 266) + (zwaar ? persoon(184, 266) : '') + txt(177, 289, zwaar ? '2×' : '1×', { size: 3.2, anchor: 'middle', weight: 'bold' });
    bladen.push(o);
  }

  // onderdelen (posities uit de stuklijst)
  {
    const rijen = res.stuklijst.filter((r) => r.soort !== 'bekleding');
    const perBlad = 24, kol = 4, cw = (W - 20) / kol, ch = 50;
    for (let b0 = 0; b0 < rijen.length; b0 += perBlad) {
      let o = txt(10, 14, `Onderdelen${rijen.length > perBlad ? ` (${b0 / perBlad + 1})` : ''}`, { size: 5, weight: 'bold' });
      rijen.slice(b0, b0 + perBlad).forEach((r, i) => {
        const x = 10 + (i % kol) * cw, y = 20 + Math.floor(i / kol) * ch;
        o += `<rect x='${f(x + 1)}' y='${f(y)}' width='${f(cw - 2)}' height='${f(ch - 2)}' rx='2' fill='#fafafa' stroke='#ddd' stroke-width='0.3'/>`;
        o += iso([r.delen[0]], [r.delen[0]], { x: x + 2, y: y + 6, w: cw - 4, h: ch - 18 }, { ballonnen: false });
        o += `<circle cx='${f(x + 6)}' cy='${f(y + 6)}' r='3.2' fill='#fff' stroke='#111' stroke-width='0.3'/>` + txt(x + 6, y + 7.1, r.pos, { size: 3, anchor: 'middle', weight: 'bold' });
        o += txt(x + cw - 4, y + 7, `${r.aantal}×`, { size: 4, anchor: 'end', weight: 'bold' });
        const maat = r.plaat ? `${r.plaat.dikte} × ${Math.round(r.plaat.b)} × ${Math.round(r.plaat.l)}` : `${r.doorsnede.replace('x', ' × ')} × ${Math.round(r.lengte)}${r.rip ? ` (${Math.round(r.rip)})` : ''}`;
        o += txt(x + cw / 2, y + ch - 5, maat, { size: 2.6, anchor: 'middle' });
      });
      bladen.push(o);
    }
    // bevestigingsmiddelen
    if (totaalBev.size) {
      let o = txt(10, 14, 'Bevestigingsmiddelen', { size: 5, weight: 'bold' }), y = 30;
      for (const e of [...totaalBev.values()].sort((a, c) => a.soort.localeCompare(c.soort) || a.L - c.L)) {
        if (y > H - 20) break;
        o += icoon(e, 30, y) + txt(14, y + 1.2, `${e.n}×`, { size: 4, weight: 'bold' }) + txt(30 + Math.min(70, e.L / 2) + 6, y + 1.2, e.k, { size: 3, fill: '#444' });
        y += 14;
      }
      o += txt(10, H - 14, 'Schroeven en bouten op halve ware grootte. Altijd voorboren in hardhout en dicht bij een kopse kant.', { size: 2.4, fill: '#666' });
      bladen.push(o);
    }
  }

  // stappen: 4 per blad
  const cel = [[10, 12], [107, 12], [10, 152], [107, 152]], cw = 93, chh = 136;
  let geplaatst = [];
  for (let k = 0; k < stappen.length; k += 4) {
    let o = '';
    stappen.slice(k, k + 4).forEach((s, j) => {
      const [x, y] = cel[j], nr = k + j + 1;
      const nu = [...new Set([...geplaatst, ...s.delen])];
      o += `<rect x='${x}' y='${y}' width='${cw}' height='${chh}' fill='none' stroke='#ddd' stroke-width='0.3'/>`;
      o += txt(x + 3, y + 11, nr, { size: 10, weight: 'bold' });
      if (s.soort === 'groep' && s.aantal > 1) o += txt(x + cw - 3, y + 10, `${s.aantal}×`, { size: 6, anchor: 'end', weight: 'bold' });
      o += txt(x + 3, y + 16, s.naam.slice(0, 48), { size: 2.3, fill: '#888' });
      // samenstelling: los getekend; anders in het geheel
      const tekenDelen = s.soort === 'groep' && geplaatst.length ? s.delen : nu;
      if (tekenDelen !== nu) {
        // samenstelling los opgebouwd (groot) + klein: waar hij in het geheel komt
        o += iso(tekenDelen, s.delen, { x: x + 2, y: y + 18, w: cw - 4, h: chh - 78 });
        o += `<rect x='${f(x + cw * 0.45)}' y='${f(y + chh - 60)}' width='${f(cw * 0.53)}' height='32' rx='1.5' fill='#fafafa' stroke='#ccc' stroke-width='0.25'/>`;
        o += iso(nu, s.delen, { x: x + cw * 0.45, y: y + chh - 60, w: cw * 0.53, h: 32 }, { ballonnen: false });
        o += `<path d='M${f(x + cw * 0.3)} ${f(y + chh - 62)} q 4 10 ${f(cw * 0.13)} 14' fill='none' stroke='#111' stroke-width='0.5'/><polygon points='${f(x + cw * 0.43)},${f(y + chh - 48)} ${f(x + cw * 0.43 - 2.6)},${f(y + chh - 50.2)} ${f(x + cw * 0.43 - 1.2)},${f(y + chh - 46.6)}' fill='#111'/>`;
      } else {
        const rep = s.items.find((e) => e.soort === 'bout') ?? s.items[0];
        o += iso(tekenDelen, s.delen, { x: x + 2, y: y + 18, w: cw - 4, h: chh - 48 }, {
          na: (map) => pijlen(map, geplaatst, s.delen) + (rep ? detailCirkel(nu, rep, map, { cx: x + cw - 18, cy: y + 33 }) : ''),
        });
      }
      // van onderaf schroeven: eerst omdraaien
      const omhoog = s.items.filter((e) => e.dir?.[2] > 0.7).length;
      if (s.items.length && omhoog > s.items.length / 2) o += omdraaien(x + 30, y + 8);
      // bevestiging van deze stap
      let by = y + chh - 26;
      const lijst = [...s.bev.values()].sort((a, c) => c.n - a.n).slice(0, 4);
      lijst.forEach((e, i) => {
        const bx = x + 4 + (i % 2) * 46, yy = by + Math.floor(i / 2) * 10;
        o += txt(bx, yy + 1.2, `${e.n}×`, { size: 3.2, weight: 'bold' }) + icoon({ ...e, L: Math.min(e.L, 64) }, bx + 9, yy);
      });
      if (s.lijm) o += lijmIcoon(x + cw - 9, y + chh - 8);
      if (!s.apart) geplaatst = nu;
    });
    bladen.push(o);
  }
  const T = bladen.length;
  return bladen.map((inner, i) => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' width='${W}mm' height='${H}mm'>${kop(i + 1, T)}${inner}</svg>`);
}
